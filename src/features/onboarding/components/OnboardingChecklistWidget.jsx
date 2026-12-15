import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, ChevronDown, ChevronUp, Sparkles, ArrowRight, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useOnboarding } from '../OnboardingContext';

function ChecklistContent({ checklist, onItemClick, onClose, closeIcon = 'chevron' }) {
    return (
        <>
            {/* Header */}
            <div className="bg-[#0B2046] text-white px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-[#D2FC31] shrink-0" />
                    <div>
                        <p className="text-base font-extrabold leading-tight">Primeros pasos</p>
                        <p className="text-xs text-slate-300 mt-0.5">
                            {checklist.completedCount} de {checklist.totalCount} completados ({checklist.percentage}%)
                        </p>
                    </div>
                </div>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Minimizar lista de primeros pasos"
                        className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                    >
                        {closeIcon === 'x' ? <X className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                )}
            </div>

            {/* Progress bar */}
            <div className="h-2 w-full bg-slate-100 shrink-0">
                <div
                    className="h-full bg-[#D2FC31] transition-all duration-300"
                    style={{ width: `${checklist.percentage}%` }}
                />
            </div>

            {/* Checklist items */}
            <ul className="divide-y divide-slate-100 max-h-96 overflow-y-auto flex-1">
                {checklist.items.map((item) => (
                    <li key={item.id}>
                        <button
                            type="button"
                            onClick={() => onItemClick(item)}
                            className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-slate-50 transition-colors flex items-center gap-3.5 group"
                        >
                            {item.completed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                            ) : (
                                <Circle className="w-5 h-5 text-slate-300 group-hover:text-[#0B2046] shrink-0" />
                            )}
                            <span
                                className={`text-sm flex-1 leading-snug ${
                                    item.completed
                                        ? 'line-through text-slate-400'
                                        : 'font-medium text-slate-700 group-hover:text-[#0B2046]'
                                }`}
                            >
                                {item.label}
                            </span>
                            {!item.completed && (
                                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#0B2046] shrink-0" />
                            )}
                        </button>
                    </li>
                ))}
            </ul>
        </>
    );
}

/**
 * Mobile TopNavbar trigger for "Primeros pasos" (< lg).
 * Keeps the bottom viewport and forms 100% clear on mobile devices.
 */
export function MobileOnboardingChecklistButton() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const { checklist, isTourActive, navigateAndStartTour, isLoadingStatus } = useOnboarding();

    if (isLoadingStatus || isTourActive || checklist.totalCount === 0) {
        return null;
    }

    const handleItemClick = (item) => {
        setOpen(false);
        if (item.tourModule) {
            navigateAndStartTour(item.tourModule, {
                resume: false,
                route: item.route,
                stepId: item.tourStepId || null,
            });
        } else if (item.route) {
            navigate(item.route);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    data-tour="onboarding-checklist-mobile"
                    title="Primeros pasos"
                    aria-label={`Primeros pasos: ${checklist.completedCount} de ${checklist.totalCount} completados`}
                    className="lg:hidden inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl bg-[#0B2046] hover:bg-[#132d5e] text-white text-xs font-bold shadow-sm transition-colors shrink-0"
                >
                    <Sparkles className="w-3.5 h-3.5 text-[#D2FC31] shrink-0" />
                    <span>
                        {checklist.isComplete
                            ? `✓ ${checklist.completedCount}/${checklist.totalCount}`
                            : `${checklist.completedCount}/${checklist.totalCount}`}
                    </span>
                </button>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                collisionPadding={12}
                className="w-[min(calc(100vw-1.5rem),380px)] max-h-[75vh] flex flex-col p-0 rounded-2xl overflow-hidden shadow-2xl border-slate-200 bg-white"
            >
                <ChecklistContent
                    checklist={checklist}
                    onItemClick={handleItemClick}
                    onClose={() => setOpen(false)}
                    closeIcon="x"
                />
            </PopoverContent>
        </Popover>
    );
}

/**
 * Sidebar "Primeros pasos" trigger + popover for desktop (and drawer).
 * Lives alongside SupportWhatsAppLink in the Sidebar so nothing floats over Chat or forms.
 */
export function SidebarOnboardingChecklistButton({ collapsed = false, onNavigate }) {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const {
        checklist,
        isTourActive,
        navigateAndStartTour,
        isLoadingStatus,
    } = useOnboarding();

    if (isLoadingStatus || isTourActive || checklist.totalCount === 0) {
        return null;
    }

    const handleItemClick = (item) => {
        setOpen(false);
        if (onNavigate) onNavigate();
        if (item.tourModule) {
            navigateAndStartTour(item.tourModule, {
                resume: false,
                route: item.route,
                stepId: item.tourStepId || null,
            });
        } else if (item.route) {
            navigate(item.route);
        }
    };

    const countLabel = checklist.isComplete
        ? `✓ ${checklist.completedCount}/${checklist.totalCount}`
        : `${checklist.completedCount}/${checklist.totalCount}`;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    data-tour="onboarding-checklist-widget"
                    title={`Primeros pasos (${countLabel})`}
                    className={`w-full flex items-center rounded-xl transition-colors text-sm font-semibold ${
                        collapsed
                            ? 'justify-center p-2.5 bg-[#0B2046] text-[#D2FC31] hover:bg-[#132d5e]'
                            : 'justify-between gap-2 px-3 py-2.5 bg-[#0B2046] text-white hover:bg-[#132d5e]'
                    }`}
                >
                    <span className="flex items-center gap-2.5 min-w-0">
                        <Sparkles className="w-4 h-4 text-[#D2FC31] shrink-0" />
                        {!collapsed && <span className="truncate">Primeros pasos</span>}
                    </span>
                    {!collapsed && (
                        <span className="text-[11px] font-bold bg-white/15 text-[#D2FC31] px-2 py-0.5 rounded-full shrink-0">
                            {countLabel}
                        </span>
                    )}
                </button>
            </PopoverTrigger>
            <PopoverContent
                side="right"
                align="end"
                sideOffset={12}
                collisionPadding={16}
                className="w-[380px] max-w-[calc(100vw-2rem)] max-h-[80vh] flex flex-col p-0 rounded-2xl overflow-hidden shadow-2xl border-slate-200 bg-white z-[60]"
            >
                <ChecklistContent
                    checklist={checklist}
                    onItemClick={handleItemClick}
                    onClose={() => setOpen(false)}
                    closeIcon="x"
                />
            </PopoverContent>
        </Popover>
    );
}

/**
 * Desktop floating "Primeros pasos" widget (>= lg only).
 */
export default function OnboardingChecklistWidget() {
    const navigate = useNavigate();
    const {
        checklist,
        isTourActive,
        isChecklistMinimized,
        setChecklistMinimized,
        toggleChecklistMinimized,
        navigateAndStartTour,
        isLoadingStatus,
    } = useOnboarding();

    if (isLoadingStatus || isTourActive || checklist.totalCount === 0) {
        return null;
    }

    const handleItemClick = (item) => {
        setChecklistMinimized(true);
        if (item.tourModule) {
            navigateAndStartTour(item.tourModule, {
                resume: false,
                route: item.route,
                stepId: item.tourStepId || null,
            });
        } else if (item.route) {
            navigate(item.route);
        }
    };

    if (isChecklistMinimized) {
        return (
            <button
                type="button"
                onClick={toggleChecklistMinimized}
                data-tour="onboarding-checklist-widget"
                className="hidden lg:flex fixed bottom-6 right-24 z-40 items-center gap-3 bg-[#0B2046] hover:bg-[#132d5e] text-white px-5 py-3 rounded-full shadow-xl border border-white/10 transition-all"
            >
                <Sparkles className="w-5 h-5 text-[#D2FC31]" />
                <span className="text-sm font-bold">
                    {checklist.isComplete
                        ? `Primeros pasos · ✓ ${checklist.completedCount}/${checklist.totalCount}`
                        : `Primeros pasos · ${checklist.completedCount}/${checklist.totalCount}`}
                </span>
                <ChevronUp className="w-4 h-4 text-slate-300" />
            </button>
        );
    }

    return (
        <div
            data-tour="onboarding-checklist-widget"
            className="hidden lg:flex lg:flex-col fixed bottom-6 right-24 z-40 w-[420px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        >
            <ChecklistContent
                checklist={checklist}
                onItemClick={handleItemClick}
                onClose={toggleChecklistMinimized}
                closeIcon="chevron"
            />
        </div>
    );
}
