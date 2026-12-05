import React, { useState } from 'react';
import { HelpCircle, Play, RotateCcw, CheckCircle2, PauseCircle } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { useOnboarding } from '../OnboardingContext';
import { MODULE_METADATA } from '../utils/onboardingRoles';

export default function TutorialMenuButton() {
    const [open, setOpen] = useState(false);
    const { eligibleModules, getModuleStatus, navigateAndStartTour } = useOnboarding();

    if (!eligibleModules.length) return null;

    const handleLaunch = (moduleKey, resume) => {
        setOpen(false);
        navigateAndStartTour(moduleKey, { resume });
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-tour="tutorial-menu-button"
                    className="h-9 gap-2 text-slate-700 hover:text-[#0B2046] hover:bg-slate-100 rounded-xl px-3.5"
                    title="Tutoriales guiados"
                >
                    <HelpCircle className="w-5 h-5" />
                    <span className="hidden sm:inline text-sm font-semibold">Tutoriales</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                collisionPadding={12}
                className="w-[min(calc(100vw-1.5rem),420px)] max-h-[75vh] flex flex-col p-0 rounded-2xl overflow-hidden shadow-2xl border-slate-200"
            >
                <div className="bg-[#0B2046] text-white px-4 sm:px-5 py-3.5 sm:py-4 shrink-0">
                    <p className="text-base font-extrabold">Guías interactivas</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                        Retoma donde quedaste o repite cualquier tutorial cuando quieras.
                    </p>
                </div>
                <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
                    {eligibleModules.map((moduleKey) => {
                        const meta = MODULE_METADATA[moduleKey];
                        if (!meta) return null;
                        const record = getModuleStatus(moduleKey);
                        const isCompleted = Boolean(record?.has_completed_tutorial);
                        const isPaused = !isCompleted && (record?.status === 'skipped' || record?.status === 'in_progress');
                        const savedStep = (record?.last_step ?? 0) + 1;

                        return (
                            <div key={moduleKey} className="p-3.5 sm:p-4 space-y-2.5">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-[#0B2046]">{meta.title}</p>
                                        <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                                            {meta.description}
                                        </p>
                                    </div>
                                    {isCompleted ? (
                                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                                    ) : isPaused ? (
                                        <PauseCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                    ) : null}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {isPaused ? (
                                        <>
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() => handleLaunch(moduleKey, true)}
                                                className="h-8 px-3 text-xs font-bold bg-[#D2FC31] hover:bg-[#c4ed2d] text-[#0B2046] rounded-lg"
                                            >
                                                <Play className="w-3.5 h-3.5 mr-1.5" />
                                                Continuar (Paso {savedStep})
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleLaunch(moduleKey, false)}
                                                className="h-8 px-3 text-xs rounded-lg"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                                                Reiniciar
                                            </Button>
                                        </>
                                    ) : (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={isCompleted ? 'outline' : 'default'}
                                            onClick={() => handleLaunch(moduleKey, false)}
                                            className={
                                                isCompleted
                                                    ? 'h-8 px-3 text-xs rounded-lg'
                                                    : 'h-8 px-3 text-xs font-bold bg-[#D2FC31] hover:bg-[#c4ed2d] text-[#0B2046] rounded-lg'
                                            }
                                        >
                                            {isCompleted ? (
                                                <>
                                                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                                                    Repetir tutorial
                                                </>
                                            ) : (
                                                <>
                                                    <Play className="w-3.5 h-3.5 mr-1.5" />
                                                    Iniciar tutorial
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </PopoverContent>
        </Popover>
    );
}

