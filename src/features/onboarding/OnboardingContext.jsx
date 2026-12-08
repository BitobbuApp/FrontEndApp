import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './styles/driverTheme.css';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthContext';
import { onboardingApi } from './services/onboardingApi';
import {
    MODULE_METADATA,
    ONBOARDING_MODULES,
    computeProfileChecklist,
    getEligibleModules,
    resolveCompanyRole,
    shouldAutoStartTour,
} from './utils/onboardingRoles';
import { getTourSteps, resolveAvailableSteps } from './tours/tourDefinitions';

export const ONBOARDING_QUERY_KEY = ['onboardingStatus'];
const CHECKLIST_MINIMIZED_KEY = 'bitobbu_onboarding_checklist_minimized';

const OnboardingContext = createContext(null);

function resolveTargetElement(target) {
    if (!target || typeof document === 'undefined') return null;
    if (typeof target === 'function') {
        try {
            return target() || null;
        } catch {
            return null;
        }
    }
    if (typeof target === 'string') {
        return document.querySelector(target);
    }
    return target;
}

function waitForElement(target, timeoutMs = 800) {
    if (!target || typeof document === 'undefined') {
        return Promise.resolve(true);
    }
    if (resolveTargetElement(target)) {
        return Promise.resolve(true);
    }
    return new Promise((resolve) => {
        const start = Date.now();
        const check = () => {
            if (resolveTargetElement(target)) {
                resolve(true);
                return;
            }
            if (Date.now() - start >= timeoutMs) {
                resolve(false);
                return;
            }
            setTimeout(check, 35);
        };
        setTimeout(check, 35);
    });
}

function splitRoute(route = '') {
    const [pathname, search = ''] = route.split('?');
    return {
        pathname: pathname || '/',
        search: search ? `?${search}` : '',
    };
}

export function OnboardingProvider({ myCompany, productsCount = 0, requestsCount = 0, children }) {
    const { isAuthenticated, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();

    const activeDriverRef = useRef(null);
    const activeSessionRef = useRef(null);
    const suppressDestroyRef = useRef(false);
    const autoAttemptedRef = useRef(new Set());
    const [isTourActive, setIsTourActive] = useState(false);
    const [pendingTour, setPendingTour] = useState(null);
    const [isChecklistMinimized, setIsChecklistMinimized] = useState(() => {
        try {
            return localStorage.getItem(CHECKLIST_MINIMIZED_KEY) === 'true';
        } catch {
            return false;
        }
    });

    const role = useMemo(() => resolveCompanyRole(myCompany), [myCompany]);
    const eligibleModules = useMemo(() => getEligibleModules(role), [role]);

    const { data: statusList = [], isLoading: isLoadingStatus } = useQuery({
        queryKey: [...ONBOARDING_QUERY_KEY, user?.id, myCompany?.id],
        queryFn: () => onboardingApi.getStatus(),
        enabled: Boolean(isAuthenticated && user?.id && myCompany?.id),
        staleTime: 5 * 60 * 1000,
    });

    const statusMap = useMemo(() => {
        const map = {};
        for (const item of statusList) {
            if (item?.module_name) {
                map[item.module_name] = item;
            }
        }
        return map;
    }, [statusList]);

    const saveProgressMutation = useMutation({
        mutationFn: (payload) => onboardingApi.saveProgress(payload),
        onSuccess: (updatedRecord) => {
            if (!updatedRecord?.module_name) return;
            queryClient.setQueryData([...ONBOARDING_QUERY_KEY, user?.id, myCompany?.id], (prev = []) => {
                const exists = prev.some((item) => item.module_name === updatedRecord.module_name);
                if (exists) {
                    return prev.map((item) =>
                        item.module_name === updatedRecord.module_name ? updatedRecord : item
                    );
                }
                return [...prev, updatedRecord];
            });
        },
    });

    const setChecklistMinimized = useCallback((minimized) => {
        setIsChecklistMinimized(minimized);
        try {
            localStorage.setItem(CHECKLIST_MINIMIZED_KEY, String(minimized));
        } catch {
            // ignore storage errors
        }
    }, []);

    const toggleChecklistMinimized = useCallback(() => {
        setIsChecklistMinimized((prev) => {
            const next = !prev;
            try {
                localStorage.setItem(CHECKLIST_MINIMIZED_KEY, String(next));
            } catch {
                // ignore storage errors
            }
            return next;
        });
    }, []);

    const destroyActiveTour = useCallback(() => {
        if (activeDriverRef.current) {
            suppressDestroyRef.current = true;
            try {
                activeDriverRef.current.destroy();
            } catch {
                // ignore
            }
            activeDriverRef.current = null;
            activeSessionRef.current = null;
            setIsTourActive(false);
            suppressDestroyRef.current = false;
        }
    }, []);

    useEffect(() => () => destroyActiveTour(), [destroyActiveTour]);

    // Re-resolve active driver.js step when viewport crosses mobile <-> desktop (lg: 1024px)
    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;
        const mq = window.matchMedia('(min-width: 1024px)');
        const handleBreakpointChange = () => {
            const driverObj = activeDriverRef.current;
            if (!driverObj) return;
            const currentIdx = driverObj.getActiveIndex?.() ?? 0;
            setTimeout(() => {
                if (activeDriverRef.current === driverObj) {
                    driverObj.moveTo(currentIdx);
                }
            }, 80);
        };
        mq.addEventListener?.('change', handleBreakpointChange);
        return () => mq.removeEventListener?.('change', handleBreakpointChange);
    }, []);

    const startTour = useCallback(
        (moduleName, { resume = false, isAuto = false, stepId = null } = {}) => {
            if (!eligibleModules.includes(moduleName)) return false;

            const rawSteps = getTourSteps(moduleName, role);
            const steps = resolveAvailableSteps(rawSteps);
            if (steps.length === 0) return false;

            const existingRecord = statusMap[moduleName];
            const isReplay = !isAuto && Boolean(existingRecord && (existingRecord.status === 'skipped' || existingRecord.has_completed_tutorial));

            const savedStep = existingRecord?.last_step ?? 0;
            let startIndex = 0;
            if (stepId) {
                const foundIdx = steps.findIndex((s) => s.id === stepId);
                startIndex = foundIdx >= 0 ? foundIdx : 0;
            } else if (resume) {
                startIndex = Math.min(Math.max(savedStep, 0), steps.length - 1);
            }

            destroyActiveTour();

            const moduleBaseRoute = MODULE_METADATA[moduleName]?.route || '/Configuracion';
            let completedNormally = false;
            let transitioning = false;

            const ensureStepTabReady = async (step) => {
                if (step?.tab) {
                    const desiredSearch = `?tab=${step.tab}`;
                    if (window.location.search !== desiredSearch) {
                        navigate(`${moduleBaseRoute}${desiredSearch}`, { replace: true });
                    }
                    await waitForElement(step.element, 800);
                } else if (step?.modal === 'add-product') {
                    if (!step.element || !resolveTargetElement(step.element)) {
                        window.dispatchEvent(new CustomEvent('bitobbu:open-add-product-modal'));
                    }
                    await waitForElement(step.element, 900);
                } else if (step?.element) {
                    await waitForElement(step.element, 400);
                }
            };

            const driverObj = driver({
                showProgress: true,
                animate: true,
                allowClose: true,
                allowKeyboardControl: false,
                overlayClickBehavior: 'none',
                allowedElements: [
                    '[data-radix-popper-content-wrapper]',
                    '[role="listbox"]',
                    '[data-radix-select-viewport]',
                ],
                overlayOpacity: 0.55,
                stagePadding: 8,
                popoverClass: 'bitobbu-driver-popover',
                progressText: 'Paso {{current}} de {{total}}',
                nextBtnText: 'Siguiente →',
                prevBtnText: '← Anterior',
                doneBtnText: 'Finalizar ✓',
                steps,
                onPopoverRender: (popover) => {
                    if (!popover?.footerButtons) return;
                    if (popover.footerButtons.querySelector('.bitobbu-driver-skip-btn')) return;

                    const skipBtn = document.createElement('button');
                    skipBtn.type = 'button';
                    skipBtn.className = 'bitobbu-driver-skip-btn';
                    skipBtn.textContent = 'Saltar';
                    skipBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        driverObj.destroy();
                    });
                    popover.footerButtons.prepend(skipBtn);
                },
                onNextClick: async (_el, _step, { state }) => {
                    if (transitioning) return;
                    const currentIdx = state.activeIndex ?? 0;
                    if (!driverObj.hasNextStep()) {
                        completedNormally = true;
                        saveProgressMutation.mutate({
                            module_name: moduleName,
                            status: 'completed',
                            last_step: currentIdx,
                            is_replay: isReplay,
                        });
                        toast.success('¡Tutorial completado! Puedes repetirlo cuando quieras desde Tutoriales.');
                        driverObj.destroy();
                        return;
                    }

                    const nextStep = steps[currentIdx + 1];
                    transitioning = true;
                    try {
                        await ensureStepTabReady(nextStep);
                        if (activeDriverRef.current === driverObj) {
                            driverObj.moveNext();
                        }
                    } finally {
                        transitioning = false;
                    }
                },
                onPrevClick: async (_el, _step, { state }) => {
                    if (transitioning) return;
                    const currentIdx = state.activeIndex ?? 0;
                    if (!driverObj.hasPreviousStep()) return;

                    const prevStep = steps[currentIdx - 1];
                    transitioning = true;
                    try {
                        await ensureStepTabReady(prevStep);
                        if (activeDriverRef.current === driverObj) {
                            driverObj.movePrevious();
                        }
                    } finally {
                        transitioning = false;
                    }
                },
                onDestroyStarted: (_el, _step, { state }) => {
                    if (suppressDestroyRef.current || completedNormally) {
                        driverObj.destroy();
                        return;
                    }
                    const currentIdx = state.activeIndex ?? 0;
                    saveProgressMutation.mutate({
                        module_name: moduleName,
                        status: 'skipped',
                        last_step: currentIdx,
                        is_replay: isReplay,
                    });
                    toast.info(
                        `Tutorial pausado en el paso ${currentIdx + 1}. Puedes retomarlo cuando quieras desde el menú de Tutoriales.`
                    );
                    driverObj.destroy();
                },
                onDestroyed: () => {
                    if (activeDriverRef.current === driverObj) {
                        activeDriverRef.current = null;
                        activeSessionRef.current = null;
                        setIsTourActive(false);
                    }
                },
            });

            const jumpToStepIndex = async (targetIdx) => {
                if (transitioning || targetIdx < 0 || targetIdx >= steps.length) return false;
                transitioning = true;
                try {
                    await ensureStepTabReady(steps[targetIdx]);
                    if (activeDriverRef.current === driverObj) {
                        driverObj.moveTo(targetIdx);
                        return true;
                    }
                    return false;
                } finally {
                    transitioning = false;
                }
            };

            activeDriverRef.current = driverObj;
            activeSessionRef.current = {
                driverObj,
                moduleName,
                steps,
                isReplay,
                jumpToStepIndex,
                completeTour: () => {
                    completedNormally = true;
                    const lastIdx = Math.max(steps.length - 1, 0);
                    saveProgressMutation.mutate({
                        module_name: moduleName,
                        status: 'completed',
                        last_step: lastIdx,
                        is_replay: isReplay,
                    });
                    driverObj.destroy();
                },
            };

            const initialStep = steps[startIndex];
            setIsTourActive(true);
            ensureStepTabReady(initialStep).then(() => {
                if (activeDriverRef.current === driverObj) {
                    driverObj.drive(startIndex);
                }
            });

            return true;
        },
        [destroyActiveTour, eligibleModules, navigate, role, saveProgressMutation, statusMap]
    );

    const notifySettingsSaved = useCallback(() => {
        const session = activeSessionRef.current;
        if (!session || session.moduleName !== ONBOARDING_MODULES.SETTINGS_PROFILE) {
            return false;
        }
        const verificationIdx = session.steps.findIndex((s) => s.id === 'verification-reminder');
        if (verificationIdx < 0) return false;

        session.jumpToStepIndex(verificationIdx);
        return true;
    }, []);

    const notifyProductCreated = useCallback(() => {
        const session = activeSessionRef.current;
        if (!session || session.moduleName !== ONBOARDING_MODULES.VITRINA_PRODUCTS) {
            return false;
        }
        session.completeTour();
        toast.success('¡Producto publicado en el Marketplace! Tutorial completado.');
        return true;
    }, []);

    const navigateAndStartTour = useCallback(
        (moduleName, { resume = false, route = null, stepId = null } = {}) => {
            const meta = MODULE_METADATA[moduleName];
            if (!meta) return;

            const destination = route || meta.route;
            const target = splitRoute(destination);
            const samePath = location.pathname.toLowerCase() === target.pathname.toLowerCase();
            const sameSearch = !target.search || location.search === target.search;

            if ((samePath && sameSearch) || (moduleName === ONBOARDING_MODULES.WELCOME_NAV && !route)) {
                startTour(moduleName, { resume, isAuto: false, stepId });
            } else {
                setPendingTour({ moduleName, resume, route: destination, stepId });
                navigate(destination);
            }
        },
        [location.pathname, location.search, navigate, startTour]
    );

    // Execute queued tour after navigating to target route (and optional ?tab=...)
    useEffect(() => {
        if (!pendingTour || isLoadingStatus) return;
        const meta = MODULE_METADATA[pendingTour.moduleName];
        if (!meta) {
            setPendingTour(null);
            return;
        }
        const target = splitRoute(pendingTour.route || meta.route);
        if (location.pathname.toLowerCase() !== target.pathname.toLowerCase()) return;
        if (target.search && location.search !== target.search) return;

        const timer = setTimeout(() => {
            startTour(pendingTour.moduleName, {
                resume: pendingTour.resume,
                isAuto: false,
                stepId: pendingTour.stepId || null,
            });
            setPendingTour(null);
        }, 300);

        return () => clearTimeout(timer);
    }, [isLoadingStatus, location.pathname, location.search, pendingTour, startTour]);

    const autoStartIfEligible = useCallback(
        (moduleName) => {
            if (isLoadingStatus || !myCompany?.id || activeDriverRef.current || pendingTour) return;
            if (autoAttemptedRef.current.has(moduleName)) return;
            if (!shouldAutoStartTour(statusMap, role, moduleName)) return;

            autoAttemptedRef.current.add(moduleName);
            setTimeout(() => {
                if (!activeDriverRef.current) {
                    startTour(moduleName, { resume: false, isAuto: true });
                }
            }, 600);
        },
        [isLoadingStatus, myCompany?.id, pendingTour, role, startTour, statusMap]
    );

    const checklist = useMemo(
        () => computeProfileChecklist(myCompany, { productsCount, requestsCount, statusMap }),
        [myCompany, productsCount, requestsCount, statusMap]
    );

    const value = useMemo(
        () => ({
            role,
            eligibleModules,
            statusMap,
            isLoadingStatus,
            checklist,
            isTourActive,
            isChecklistMinimized,
            setChecklistMinimized,
            toggleChecklistMinimized,
            startTour,
            navigateAndStartTour,
            autoStartIfEligible,
            notifySettingsSaved,
            notifyProductCreated,
            getModuleStatus: (moduleName) => statusMap[moduleName] || null,
        }),
        [
            role,
            eligibleModules,
            statusMap,
            isLoadingStatus,
            checklist,
            isTourActive,
            isChecklistMinimized,
            setChecklistMinimized,
            toggleChecklistMinimized,
            startTour,
            navigateAndStartTour,
            autoStartIfEligible,
            notifySettingsSaved,
            notifyProductCreated,
        ]
    );

    return (
        <OnboardingContext.Provider value={value}>
            {children}
        </OnboardingContext.Provider>
    );
}

export function useOnboarding() {
    const ctx = useContext(OnboardingContext);
    if (!ctx) {
        return {
            role: 'none',
            eligibleModules: [],
            statusMap: {},
            isLoadingStatus: false,
            checklist: { items: [], completedCount: 0, totalCount: 0, percentage: 100, isComplete: true },
            isTourActive: false,
            isChecklistMinimized: true,
            setChecklistMinimized: () => {},
            toggleChecklistMinimized: () => {},
            startTour: () => false,
            navigateAndStartTour: () => {},
            autoStartIfEligible: () => {},
            notifySettingsSaved: () => false,
            notifyProductCreated: () => false,
            getModuleStatus: () => null,
        };
    }
    return ctx;
}

/**
 * Convenience hook for pages to auto-start their module tour on first visit.
 */
export function useAutoOnboardingTour(moduleName, ready = true) {
    const { autoStartIfEligible, isLoadingStatus } = useOnboarding();

    useEffect(() => {
        if (ready && !isLoadingStatus && moduleName) {
            autoStartIfEligible(moduleName);
        }
    }, [ready, isLoadingStatus, moduleName, autoStartIfEligible]);
}
