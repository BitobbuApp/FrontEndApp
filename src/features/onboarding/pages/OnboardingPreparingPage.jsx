import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { useMyCompany } from '@/features/settings/hooks/useMyCompany';

const PENDING_ONBOARDING_KEY = 'bitobbu_pending_onboarding';

const SELLER_STEPS = [
    'Creando el perfil de tu empresa...',
    'Preparando tu vitrina de productos...',
    'Buscando compradores activos en tu sector...',
];

const BUYER_STEPS = [
    'Creando el perfil de tu empresa...',
    'Configurando tu espacio de cotizaciones...',
    'Conectando con proveedores verificados...',
];

function readStoredOnboarding() {
    try {
        const raw = sessionStorage.getItem(PENDING_ONBOARDING_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

export default function OnboardingPreparingPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { data: myCompany } = useMyCompany();

    const stored = useMemo(() => readStoredOnboarding(), []);
    const state = { ...stored, ...(location.state || {}) };
    const canBuy = state.canBuy ?? Boolean(myCompany?.can_buy);
    const canSell = state.canSell ?? Boolean(myCompany?.can_sell);
    const isSellerOnly = canSell && !canBuy;
    const tradeName = state.tradeName || myCompany?.trade_name || 'tu empresa';

    const steps = useMemo(() => (isSellerOnly ? SELLER_STEPS : BUYER_STEPS), [isSellerOnly]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [progress, setProgress] = useState(18);

    useEffect(() => {
        const t1 = setTimeout(() => {
            setActiveIndex(1);
            setProgress(56);
        }, 1150);

        const t2 = setTimeout(() => {
            setActiveIndex(2);
            setProgress(86);
        }, 2350);

        const t3 = setTimeout(() => {
            setActiveIndex(3);
            setProgress(100);
        }, 3400);

        const tRedirect = setTimeout(() => {
            try {
                sessionStorage.removeItem(PENDING_ONBOARDING_KEY);
            } catch {
                // ignore storage errors
            }

            const targetRoute = isSellerOnly
                ? '/onboarding/primer-producto'
                : '/onboarding/primera-cotizacion';

            navigate(targetRoute, {
                replace: true,
                state: {
                    tradeName,
                    canBuy,
                    canSell,
                    sectorId: state.sectorId || '',
                    stateId: state.stateId || '',
                },
            });
        }, 3750);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
            clearTimeout(tRedirect);
        };
    }, [canBuy, canSell, isSellerOnly, navigate, state.sectorId, state.stateId, tradeName]);

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 text-center">
                {/* Brand emblem */}
                <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-[#0B2046] flex items-center justify-center shadow-md">
                    <img src="/favicon.svg" alt="Bitobbu" className="w-8 h-8 object-contain" />
                </div>

                <h1 className="text-2xl font-extrabold text-[#0B2046] leading-snug">
                    Preparando {tradeName}
                </h1>
                <p className="text-sm text-slate-500 mt-1.5">
                    {isSellerOnly
                        ? 'Estamos activando tu cuenta de proveedor en Bitobbu.'
                        : 'Estamos activando tu cuenta B2B en Bitobbu.'}
                </p>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden my-6">
                    <div
                        className="h-full bg-[#D2FC31] rounded-full transition-all duration-700 ease-out"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                {/* Sequential steps */}
                <div className="space-y-2.5 text-left">
                    {steps.map((label, idx) => {
                        const isDone = activeIndex > idx;
                        const isCurrent = activeIndex === idx;
                        return (
                            <div
                                key={label}
                                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all duration-300 ${
                                    isDone
                                        ? 'bg-emerald-50/80 text-slate-800 font-medium'
                                        : isCurrent
                                            ? 'bg-slate-50 text-slate-800 font-medium'
                                            : 'text-slate-400'
                                }`}
                            >
                                {isDone ? (
                                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                                    </span>
                                ) : isCurrent ? (
                                    <Loader2 className="w-5 h-5 text-[#0B2046] animate-spin shrink-0" />
                                ) : (
                                    <span className="w-5 h-5 rounded-full border-2 border-slate-200 shrink-0" />
                                )}
                                <span>{label}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

