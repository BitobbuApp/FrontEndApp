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
    computeProfileChecklist,
    getEligibleModules,
    resolveCompanyRole,
    shouldAutoStartTour,
} from './utils/onboardingRoles';
import { getTourSteps, resolveAvailableSteps } from './tours/tourDefinitions';

export const ONBOARDING_QUERY_KEY = ['onboardingStatus'];
const CHECKLIST_MINIMIZED_KEY = 'bitobbu_onboarding_checklist_minimized';

const OnboardingContext = createContext(null);

export function OnboardingProvider({ myCompany, productsCount = 0, children }) {
    const { isAuthenticated, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();

    const activeDriverRef = useRef(null);
    const suppressDestroyRef = useRef(false);
    const autoAttemptedRef = useRef(new Set());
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
            suppressDestroyRef.current = false;
        }
    }, []);

    useEffect(() => () => destroyActiveTour(), [destroyActiveTour]);

    const startTour = useCallback(
        (moduleName, { resume = false, isAuto = false } = {}) => {
            if (!eligibleModules.includes(moduleName)) return false;

            const rawSteps = getTourSteps(moduleName, role);
            const steps = resolveAvailableSteps(rawSteps);
            if (steps.length === 0) return false;

            const existingRecord = statusMap[moduleName];
            const isReplay = !isAuto && Boolean(existingRecord && (existingRecord.status === 'skipped' || existingRecord.has_completed_tutorial));

            const savedStep = existingRecord?.last_step ?? 0;
            const startIndex = resume
                ? Math.min(Math.max(savedStep, 0), steps.length - 1)
                : 0;

            destroyActiveTour();

            let completedNormally = false;

            const driverObj = driver({
                showProgress: true,
                animate: true,
                allowClose: true,
                overlayOpacity: 0.55,
                stagePadding: 8,
                popoverClass: 'bitobbu-driver-popover',
                progressText: 'Paso {{current}} de {{total}}',
                nextBtnText: 'Siguiente →',
                prevBtnText: '← Anterior',
                doneBtnText: 'Finalizar ✓',
                steps,
                onNextClick: (_el, _step, { state }) => {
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
                    driverObj.moveNext();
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
                    }
                },
            });

            activeDriverRef.current = driverObj;
            driverObj.drive(startIndex);
            return true;
        },
        [destroyActiveTour, eligibleModules, role, saveProgressMutation, statusMap]
    );

    const navigateAndStartTour = useCallback(
        (moduleName, { resume = false } = {}) => {
            const meta = MODULE_METADATA[moduleName];
            if (!meta) return;

            const currentPath = location.pathname.toLowerCase();
            const targetPath = meta.route.toLowerCase();

            if (currentPath === targetPath || moduleName === 'welcome_nav') {
                startTour(moduleName, { resume, isAuto: false });
            } else {
                setPendingTour({ moduleName, resume });
                navigate(meta.route);
            }
        },
        [location.pathname, navigate, startTour]
    );

    // Execute queued tour after navigating to target route
    useEffect(() => {
        if (!pendingTour || isLoadingStatus) return;
        const meta = MODULE_METADATA[pendingTour.moduleName];
        if (!meta) {
            setPendingTour(null);
            return;
        }
        if (location.pathname.toLowerCase() !== meta.route.toLowerCase()) return;

        const timer = setTimeout(() => {
            startTour(pendingTour.moduleName, { resume: pendingTour.resume, isAuto: false });
            setPendingTour(null);
        }, 450);

        return () => clearTimeout(timer);
    }, [isLoadingStatus, location.pathname, pendingTour, startTour]);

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
        () => computeProfileChecklist(myCompany, { productsCount, statusMap }),
        [myCompany, productsCount, statusMap]
    );

    const value = useMemo(
        () => ({
            role,
            eligibleModules,
            statusMap,
            isLoadingStatus,
            checklist,
            isChecklistMinimized,
            toggleChecklistMinimized,
            startTour,
            navigateAndStartTour,
            autoStartIfEligible,
            getModuleStatus: (moduleName) => statusMap[moduleName] || null,
        }),
        [
            role,
            eligibleModules,
            statusMap,
            isLoadingStatus,
            checklist,
            isChecklistMinimized,
            toggleChecklistMinimized,
            startTour,
            navigateAndStartTour,
            autoStartIfEligible,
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
            isChecklistMinimized: true,
            toggleChecklistMinimized: () => {},
            startTour: () => false,
            navigateAndStartTour: () => {},
            autoStartIfEligible: () => {},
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

