import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, ChevronDown, ChevronUp, Sparkles, ArrowRight } from 'lucide-react';
import { useOnboarding } from '../OnboardingContext';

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
                className="fixed bottom-20 lg:bottom-6 right-4 lg:right-24 z-40 flex items-center gap-3 bg-[#0B2046] hover:bg-[#132d5e] text-white px-5 py-3 rounded-full shadow-xl border border-white/10 transition-all"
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
            className="fixed bottom-20 lg:bottom-6 right-4 lg:right-24 z-40 w-[min(calc(100vw-2rem),420px)] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        >
            {/* Header */}
            <div className="bg-[#0B2046] text-white px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-[#D2FC31]" />
                    <div>
                        <p className="text-base font-extrabold leading-tight">Primeros pasos</p>
                        <p className="text-xs text-slate-300 mt-0.5">
                            {checklist.completedCount} de {checklist.totalCount} completados ({checklist.percentage}%)
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={toggleChecklistMinimized}
                    aria-label="Minimizar lista de primeros pasos"
                    className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                >
                    <ChevronDown className="w-5 h-5" />
                </button>
            </div>

            {/* Progress bar */}
            <div className="h-2 w-full bg-slate-100">
                <div
                    className="h-full bg-[#D2FC31] transition-all duration-300"
                    style={{ width: `${checklist.percentage}%` }}
                />
            </div>

            {/* Checklist items */}
            <ul className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                {checklist.items.map((item) => (
                    <li key={item.id}>
                        <button
                            type="button"
                            onClick={() => handleItemClick(item)}
                            className="w-full text-left px-5 py-3.5 hover:bg-slate-50 transition-colors flex items-center gap-3.5 group"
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
        </div>
    );
}

