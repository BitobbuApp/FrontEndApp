import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
    Check,
    ArrowRight,
    Building2,
    Store,
    Repeat,
    Loader2,
    Eye,
    EyeOff,
    ChevronRight,
    ChevronDown,
    WifiOff,
    RotateCw,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useAuth } from '../AuthContext';
import useAppMetadata from '../../appMetadata/hooks/useAppMetadata';
import {
    DEFAULT_AREA_CODE,
    sanitizePhoneDigits,
    validateRegistrationPhone,
} from '../utils/phoneValidation';
import {
    validateRegisterPassword,
    validateStep2,
    validateStep3,
    isNetworkConnectionError,
    saveRegisterDraft,
    loadRegisterDraft,
    clearRegisterDraft,
} from '../utils/registerValidation';

const variants = {
    initial: (direction) => ({
        x: direction > 0 ? 36 : -36,
        opacity: 0,
    }),
    animate: {
        x: 0,
        opacity: 1,
        transition: {
            duration: 0.22,
            ease: 'easeOut',
        },
    },
    exit: (direction) => ({
        x: direction > 0 ? -36 : 36,
        opacity: 0,
        transition: {
            duration: 0.18,
            ease: 'easeIn',
        },
    }),
};

const ROLE_OPTIONS = [
    {
        value: 'buyer_only',
        title: 'Comprar para mi negocio',
        description: 'Compara proveedores y consigue mejores precios.',
        Icon: Building2,
    },
    {
        value: 'seller_only',
        title: 'Vender como proveedor',
        description: 'Recibe solicitudes y cotiza directo a empresas.',
        Icon: Store,
    },
    {
        value: 'both',
        title: 'Comprar y vender',
        description: 'Consigue mejores precios y vende a empresas.',
        Icon: Repeat,
    },
];

const INITIAL_FORM = {
    roleType: '',
    first_name: '',
    last_name: '',
    trade_name: '',
    sector_id: '',
    state_id: '',
    email: '',
    area_code: DEFAULT_AREA_CODE,
    phone_number: '',
    password: '',
};

export default function RegisterWizard({ onGoToLogin }) {
    const navigate = useNavigate();
    const { register } = useAuth();
    const { states, categoryOptions, isLoading: isLoadingMetadata } = useAppMetadata();

    const initialDraftRef = useRef(undefined);
    if (initialDraftRef.current === undefined) {
        initialDraftRef.current = loadRegisterDraft();
    }

    const [step, setStep] = useState(() => initialDraftRef.current?.step ?? 1);
    const [direction, setDirection] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [isConnectionError, setIsConnectionError] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const hasSubmittedRef = useRef(false);

    const [form, setForm] = useState(() => ({
        ...INITIAL_FORM,
        ...(initialDraftRef.current?.form || {}),
        area_code: DEFAULT_AREA_CODE,
        password: '',
    }));

    // Persist progress to localStorage across app switches (never storing password)
    useEffect(() => {
        if (hasSubmittedRef.current) return;
        saveRegisterDraft({ step, form });
    }, [
        step,
        form.roleType,
        form.first_name,
        form.last_name,
        form.trade_name,
        form.sector_id,
        form.state_id,
        form.phone_number,
        form.email,
    ]);

    const scrollToField = (fieldId) => {
        if (!fieldId || typeof document === 'undefined') return;
        requestAnimationFrame(() => {
            const el = document.getElementById(fieldId);
            if (!el) return;
            try {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } catch {
                el.scrollIntoView();
            }
            if (typeof el.focus === 'function') {
                try {
                    el.focus({ preventScroll: true });
                } catch {
                    el.focus();
                }
            }
        });
    };

    const clearFieldError = (name) => {
        setFieldErrors((prev) => {
            if (!prev[name]) return prev;
            const next = { ...prev };
            delete next[name];
            return next;
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        const nextValue = name === 'phone_number' ? sanitizePhoneDigits(value) : value;
        setForm((prev) => ({
            ...prev,
            [name]: nextValue,
        }));
        clearFieldError(name);
        if (error) setError('');
        if (isConnectionError) setIsConnectionError(false);
    };

    const handleRoleSelect = (roleValue) => {
        if (isLoading) return;
        setError('');
        setIsConnectionError(false);
        setFieldErrors({});
        setForm((prev) => ({ ...prev, roleType: roleValue }));
        setDirection(1);
        setStep(2);
    };

    const nextStep = () => {
        setError('');
        setIsConnectionError(false);

        if (step === 2) {
            const check = validateStep2(form);
            if (!check.valid) {
                setFieldErrors(check.errors);
                scrollToField(check.firstErrorField);
                return;
            }
            setFieldErrors({});
            setDirection(1);
            setStep(3);
        }
    };

    const prevStep = () => {
        if (isLoading) return;
        setError('');
        setIsConnectionError(false);
        setFieldErrors({});
        setDirection(-1);
        setStep((prev) => Math.max(1, prev - 1));
    };

    const submitRegistration = async () => {
        if (isLoading) return;
        setError('');
        setIsConnectionError(false);

        // Ensure Step 2 data is still valid (e.g. if restored from draft)
        const step2Check = validateStep2(form);
        if (!step2Check.valid) {
            setFieldErrors(step2Check.errors);
            setDirection(-1);
            setStep(2);
            setTimeout(() => scrollToField(step2Check.firstErrorField), 260);
            return;
        }

        const step3Check = validateStep3(form);
        if (!step3Check.valid) {
            setFieldErrors(step3Check.errors);
            scrollToField(step3Check.firstErrorField);
            return;
        }

        setFieldErrors({});
        setIsLoading(true);

        try {
            const phoneCheck = validateRegistrationPhone(DEFAULT_AREA_CODE, form.phone_number);
            if (!phoneCheck.valid) {
                setFieldErrors({ phone_number: phoneCheck.error });
                setDirection(-1);
                setStep(2);
                setIsLoading(false);
                setTimeout(() => scrollToField('phone_number'), 260);
                return;
            }

            const payload = {
                first_name: form.first_name.trim(),
                last_name: form.last_name.trim(),
                trade_name: form.trade_name.trim(),
                sector_id: form.sector_id,
                state_id: form.state_id,
                email: form.email.trim(),
                password: form.password,
                area_code: phoneCheck.area_code,
                phone_number: phoneCheck.phone_number,
                country_id: '1',
                can_buy: form.roleType === 'buyer_only' || form.roleType === 'both',
                can_sell: form.roleType === 'seller_only' || form.roleType === 'both',
            };

            const onboardingState = {
                tradeName: payload.trade_name,
                canBuy: payload.can_buy,
                canSell: payload.can_sell,
                sectorId: form.sector_id,
                stateId: form.state_id,
            };

            try {
                sessionStorage.setItem('bitobbu_pending_onboarding', JSON.stringify(onboardingState));
            } catch {
                // ignore storage errors
            }

            await register(payload);

            hasSubmittedRef.current = true;
            clearRegisterDraft();

            // Transition smoothly to role-differentiated onboarding (Ticket #63)
            navigate('/onboarding/preparando', {
                replace: true,
                state: onboardingState,
            });
        } catch (err) {
            try {
                sessionStorage.removeItem('bitobbu_pending_onboarding');
            } catch {
                // ignore storage errors
            }

            if (isNetworkConnectionError(err)) {
                setIsConnectionError(true);
                setError('');
            } else {
                const status = err?.response?.status;
                const apiMessage =
                    err?.userMessage ||
                    err?.normalizedError?.message ||
                    err?.message ||
                    'No pudimos completar tu registro. Intenta nuevamente.';

                if (status === 409) {
                    setFieldErrors((prev) => ({
                        ...prev,
                        email: apiMessage,
                    }));
                    scrollToField('email');
                } else {
                    setError(apiMessage);
                }
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (step === 2) {
            nextStep();
            return;
        }
        if (step === 3) {
            await submitRegistration();
        }
    };

    const progress = (step / 3) * 100;
    const pwdStatus = validateRegisterPassword(form.password);

    return (
        <div className="min-h-[100dvh] bg-white lg:bg-slate-50 flex lg:items-center lg:justify-center lg:p-8 relative">
            {isLoading && (
                <div
                    role="status"
                    aria-live="assertive"
                    aria-busy="true"
                    className="fixed inset-0 z-[100] bg-[#0B2046]/50 backdrop-blur-sm flex items-center justify-center p-4"
                >
                    <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-sm w-full p-8 text-center flex flex-col items-center">
                        <div className="w-14 h-14 rounded-2xl bg-[#0B2046] flex items-center justify-center mb-5 shadow-md">
                            <Loader2 className="w-7 h-7 text-[#D2FC31] animate-spin" />
                        </div>
                        <h3 className="text-xl font-extrabold text-[#0B2046]">
                            Creando tu cuenta...
                        </h3>
                        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                            Estamos registrando tu cuenta y preparando tu espacio en Bitobbu. No cierres esta ventana.
                        </p>
                    </div>
                </div>
            )}

            <div className="bg-white w-full lg:rounded-3xl lg:shadow-xl lg:max-w-5xl lg:overflow-hidden flex lg:min-h-[600px] relative z-10">
                {/* Left Sidebar (Desktop only) */}
                <div className="hidden lg:flex lg:w-2/5 bg-[#0B2046] p-10 flex-col relative text-white">
                    <Link
                        to="/"
                        onClick={(e) => {
                            if (isLoading) e.preventDefault();
                        }}
                        aria-label="Ir al inicio de Bitobbu"
                        className={`inline-flex items-center gap-2.5 mb-16 z-10 w-fit min-h-[44px] ${
                            isLoading ? 'pointer-events-none opacity-60' : 'hover:opacity-90 transition-opacity'
                        }`}
                    >
                        <div className="w-10 h-10 bg-[#D2FC31] rounded-lg flex items-center justify-center">
                            <span className="font-extrabold text-2xl text-[#0B2046]">B</span>
                        </div>
                        <span className="font-bold text-2xl tracking-tight">Bitobbu</span>
                    </Link>

                    <div className="flex-1 flex flex-col items-center justify-center z-10 text-center">
                        <div className="relative w-32 h-32 mb-10 flex items-center justify-center">
                            <svg className="absolute inset-0 w-full h-full -rotate-90">
                                <circle
                                    className="text-white/20"
                                    strokeWidth="8"
                                    stroke="currentColor"
                                    fill="transparent"
                                    r="58"
                                    cx="64"
                                    cy="64"
                                />
                                <circle
                                    className="text-[#D2FC31] transition-all duration-500 ease-in-out"
                                    strokeWidth="8"
                                    strokeDasharray={364}
                                    strokeDashoffset={364 - (364 * progress) / 100}
                                    strokeLinecap="round"
                                    stroke="currentColor"
                                    fill="transparent"
                                    r="58"
                                    cx="64"
                                    cy="64"
                                />
                            </svg>
                            <span className="text-4xl font-bold">{step}</span>
                        </div>
                        <h2 className="text-3xl font-extrabold mb-4 leading-tight">
                            Personalicemos tu experiencia en Bitobbu
                        </h2>
                        <p className="text-slate-300 text-lg leading-relaxed">
                            Queremos mostrarte las herramientas que realmente necesitas para hacer crecer tu negocio.
                        </p>
                    </div>

                    <div className="absolute top-0 right-0 w-64 h-64 bg-[#D2FC31]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />
                </div>

                {/* Form Content — Full-bleed white with 16px (px-4) horizontal margin on mobile */}
                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="w-full lg:w-3/5 px-4 py-4 sm:px-8 sm:py-8 lg:p-12 flex flex-col relative bg-white"
                >
                    {/* Mobile Header — Clickable Bitobbu Logo (no back arrow) */}
                    <div className="lg:hidden flex items-center justify-between mb-4">
                        <Link
                            to="/"
                            onClick={(e) => {
                                if (isLoading) e.preventDefault();
                            }}
                            aria-label="Ir al inicio de Bitobbu"
                            className={`inline-flex items-center gap-2 min-h-[44px] ${
                                isLoading ? 'pointer-events-none opacity-60' : ''
                            }`}
                        >
                            <div className="w-8 h-8 bg-[#D2FC31] rounded-lg flex items-center justify-center">
                                <span className="font-extrabold text-xl text-[#0B2046]">B</span>
                            </div>
                            <span className="font-bold text-xl text-[#0B2046] tracking-tight">Bitobbu</span>
                        </Link>
                        <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                            Paso {step} de 3
                        </span>
                    </div>

                    {/* Desktop Step Indicator */}
                    <div className="hidden lg:block mb-6">
                        <span className="text-sm font-semibold text-slate-500">
                            Paso {step} de 3
                        </span>
                    </div>

                    <div className="flex-1 flex flex-col">
                        <AnimatePresence custom={direction} mode="wait">
                            {step === 1 && (
                                <motion.div
                                    key="step1"
                                    custom={direction}
                                    variants={variants}
                                    initial="initial"
                                    animate="animate"
                                    exit="exit"
                                    className="flex-1 flex flex-col"
                                >
                                    <div className="mb-5">
                                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2046] leading-tight">
                                            ¿Qué quieres hacer hoy?
                                        </h1>
                                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                                            Crea tu cuenta gratis en 1 minuto.
                                        </p>
                                    </div>

                                    <div className="space-y-3">
                                        {ROLE_OPTIONS.map(({ value, title, description, Icon }) => {
                                            const isSelected = form.roleType === value;
                                            return (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    onClick={() => handleRoleSelect(value)}
                                                    className={`group w-full p-4 text-left rounded-2xl border-2 transition-all flex items-center gap-3.5 min-h-[72px] active:scale-[0.99] ${
                                                        isSelected
                                                            ? 'border-[#0B2046] bg-slate-50'
                                                            : 'border-slate-200 hover:border-[#0B2046]/40 bg-white'
                                                    }`}
                                                >
                                                    <div
                                                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                                            isSelected
                                                                ? 'bg-[#0B2046] text-[#D2FC31]'
                                                                : 'bg-slate-100 text-[#0B2046] group-hover:bg-[#0B2046]/10'
                                                        }`}
                                                    >
                                                        <Icon className="w-5 h-5" />
                                                    </div>

                                                    <div className="flex-1 min-w-0">
                                                        <h2 className="font-bold text-base text-[#0B2046] leading-snug">
                                                            {title}
                                                        </h2>
                                                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5 leading-snug">
                                                            {description}
                                                        </p>
                                                    </div>

                                                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-[#0B2046] group-hover:translate-x-0.5 transition-all shrink-0" />
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="mt-5 pt-2 flex justify-center">
                                        {onGoToLogin ? (
                                            <button
                                                type="button"
                                                onClick={onGoToLogin}
                                                className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 text-sm text-slate-600"
                                            >
                                                <span>¿Ya tienes cuenta?</span>
                                                <span className="font-bold text-[#012D61] hover:underline">
                                                    Inicia sesión
                                                </span>
                                            </button>
                                        ) : (
                                            <Link
                                                to="/login"
                                                className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 text-sm text-slate-600"
                                            >
                                                <span>¿Ya tienes cuenta?</span>
                                                <span className="font-bold text-[#012D61] hover:underline">
                                                    Inicia sesión
                                                </span>
                                            </Link>
                                        )}
                                    </div>
                                </motion.div>
                            )}

                            {step === 2 && (
                                <motion.div
                                    key="step2"
                                    custom={direction}
                                    variants={variants}
                                    initial="initial"
                                    animate="animate"
                                    exit="exit"
                                    className="flex-1 flex flex-col"
                                >
                                    <div className="mb-5">
                                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2046] leading-tight">
                                            Datos de tu negocio
                                        </h1>
                                        <p className="text-sm text-slate-500 mt-1">
                                            Cuéntanos quién eres y en qué sector operas.
                                        </p>
                                    </div>

                                    <div className="space-y-4 flex-1">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="first_name" className="text-sm font-bold text-[#0B2046]">
                                                    Nombres
                                                </Label>
                                                <Input
                                                    id="first_name"
                                                    name="first_name"
                                                    autoComplete="given-name"
                                                    value={form.first_name}
                                                    onChange={handleChange}
                                                    placeholder="Ej. Carlos"
                                                    aria-invalid={Boolean(fieldErrors.first_name)}
                                                    className={`w-full min-h-[48px] h-12 text-base rounded-xl ${
                                                        fieldErrors.first_name
                                                            ? 'border-red-500 focus-visible:ring-red-500'
                                                            : 'border-slate-200 focus-visible:ring-1 focus-visible:ring-[#0B2046]'
                                                    }`}
                                                />
                                                {fieldErrors.first_name && (
                                                    <p role="alert" className="text-xs font-medium text-red-600">
                                                        {fieldErrors.first_name}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="last_name" className="text-sm font-bold text-[#0B2046]">
                                                    Apellidos
                                                </Label>
                                                <Input
                                                    id="last_name"
                                                    name="last_name"
                                                    autoComplete="family-name"
                                                    value={form.last_name}
                                                    onChange={handleChange}
                                                    placeholder="Ej. Pérez"
                                                    aria-invalid={Boolean(fieldErrors.last_name)}
                                                    className={`w-full min-h-[48px] h-12 text-base rounded-xl ${
                                                        fieldErrors.last_name
                                                            ? 'border-red-500 focus-visible:ring-red-500'
                                                            : 'border-slate-200 focus-visible:ring-1 focus-visible:ring-[#0B2046]'
                                                    }`}
                                                />
                                                {fieldErrors.last_name && (
                                                    <p role="alert" className="text-xs font-medium text-red-600">
                                                        {fieldErrors.last_name}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="trade_name" className="text-sm font-bold text-[#0B2046]">
                                                Nombre de la empresa
                                            </Label>
                                            <Input
                                                id="trade_name"
                                                name="trade_name"
                                                autoComplete="organization"
                                                value={form.trade_name}
                                                onChange={handleChange}
                                                placeholder="Ej. Distribuidora El Sol"
                                                aria-invalid={Boolean(fieldErrors.trade_name)}
                                                className={`w-full min-h-[48px] h-12 text-base rounded-xl ${
                                                    fieldErrors.trade_name
                                                        ? 'border-red-500 focus-visible:ring-red-500'
                                                        : 'border-slate-200 focus-visible:ring-1 focus-visible:ring-[#0B2046]'
                                                }`}
                                            />
                                            {fieldErrors.trade_name && (
                                                <p role="alert" className="text-xs font-medium text-red-600">
                                                    {fieldErrors.trade_name}
                                                </p>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="sector_id" className="text-sm font-bold text-[#0B2046]">
                                                    Sector / Categoría principal
                                                </Label>
                                                <div className="relative">
                                                    <select
                                                        id="sector_id"
                                                        name="sector_id"
                                                        value={form.sector_id?.toString() || ''}
                                                        onChange={handleChange}
                                                        aria-invalid={Boolean(fieldErrors.sector_id)}
                                                        className={`appearance-none w-full min-h-[48px] h-12 rounded-xl border bg-white px-3.5 pr-10 text-base focus:outline-none focus:ring-1 ${
                                                            !form.sector_id ? 'text-slate-400' : 'text-slate-900'
                                                        } ${
                                                            fieldErrors.sector_id
                                                                ? 'border-red-500 focus:ring-red-500'
                                                                : 'border-slate-200 focus:ring-[#0B2046]'
                                                        }`}
                                                    >
                                                        <option value="" disabled>
                                                            {isLoadingMetadata ? 'Cargando sectores...' : 'Selecciona un sector'}
                                                        </option>
                                                        {categoryOptions?.map((cat) => (
                                                            <option key={cat.id} value={cat.id.toString()} className="text-slate-900">
                                                                {cat.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                                </div>
                                                {fieldErrors.sector_id && (
                                                    <p role="alert" className="text-xs font-medium text-red-600">
                                                        {fieldErrors.sector_id}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="state_id" className="text-sm font-bold text-[#0B2046]">
                                                    Estado / Ubicación
                                                </Label>
                                                <div className="relative">
                                                    <select
                                                        id="state_id"
                                                        name="state_id"
                                                        value={form.state_id?.toString() || ''}
                                                        onChange={handleChange}
                                                        aria-invalid={Boolean(fieldErrors.state_id)}
                                                        className={`appearance-none w-full min-h-[48px] h-12 rounded-xl border bg-white px-3.5 pr-10 text-base focus:outline-none focus:ring-1 ${
                                                            !form.state_id ? 'text-slate-400' : 'text-slate-900'
                                                        } ${
                                                            fieldErrors.state_id
                                                                ? 'border-red-500 focus:ring-red-500'
                                                                : 'border-slate-200 focus:ring-[#0B2046]'
                                                        }`}
                                                    >
                                                        <option value="" disabled>
                                                            {isLoadingMetadata ? 'Cargando estados...' : 'Selecciona el estado'}
                                                        </option>
                                                        {states?.map((s) => (
                                                            <option key={s.id} value={s.id.toString()} className="text-slate-900">
                                                                {s.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                                </div>
                                                {fieldErrors.state_id && (
                                                    <p role="alert" className="text-xs font-medium text-red-600">
                                                        {fieldErrors.state_id}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="phone_number" className="text-sm font-bold text-[#0B2046]">
                                                Teléfono de contacto / empresa
                                            </Label>
                                            <div
                                                className={`flex items-center w-full min-h-[48px] h-12 rounded-xl border bg-white overflow-hidden focus-within:ring-1 ${
                                                    fieldErrors.phone_number
                                                        ? 'border-red-500 focus-within:ring-red-500'
                                                        : 'border-slate-200 focus-within:ring-[#0B2046]'
                                                }`}
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="px-3.5 h-full inline-flex items-center bg-slate-100 text-slate-500 font-semibold text-base border-r border-slate-200 select-none shrink-0"
                                                >
                                                    +58
                                                </span>
                                                <input
                                                    id="phone_number"
                                                    name="phone_number"
                                                    type="tel"
                                                    inputMode="tel"
                                                    autoComplete="tel-national"
                                                    value={form.phone_number}
                                                    onChange={handleChange}
                                                    placeholder="0414 1234567"
                                                    aria-invalid={Boolean(fieldErrors.phone_number)}
                                                    className="w-full h-full px-3.5 text-base text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
                                                />
                                            </div>
                                            {fieldErrors.phone_number && (
                                                <p role="alert" className="text-xs font-medium text-red-600">
                                                    {fieldErrors.phone_number}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {step === 3 && (
                                <motion.div
                                    key="step3"
                                    custom={direction}
                                    variants={variants}
                                    initial="initial"
                                    animate="animate"
                                    exit="exit"
                                    className="flex-1 flex flex-col"
                                >
                                    <div className="mb-5">
                                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2046] leading-tight">
                                            Datos de acceso
                                        </h1>
                                        <p className="text-sm text-slate-500 mt-1">
                                            Con estos datos ingresarás a tu cuenta de Bitobbu.
                                        </p>
                                    </div>

                                    <div className="space-y-5 flex-1">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="email" className="text-sm font-bold text-[#0B2046]">
                                                Correo electrónico
                                            </Label>
                                            <Input
                                                id="email"
                                                name="email"
                                                type="email"
                                                inputMode="email"
                                                autoComplete="email"
                                                value={form.email}
                                                onChange={handleChange}
                                                placeholder="tu@empresa.com"
                                                aria-invalid={Boolean(fieldErrors.email)}
                                                className={`w-full min-h-[48px] h-12 text-base rounded-xl ${
                                                    fieldErrors.email
                                                        ? 'border-red-500 focus-visible:ring-red-500'
                                                        : 'border-slate-200 focus-visible:ring-1 focus-visible:ring-[#0B2046]'
                                                }`}
                                            />
                                            {fieldErrors.email && (
                                                <p role="alert" className="text-xs font-medium text-red-600">
                                                    {fieldErrors.email}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="password" className="text-sm font-bold text-[#0B2046]">
                                                Contraseña
                                            </Label>
                                            <div className="relative">
                                                <Input
                                                    id="password"
                                                    name="password"
                                                    type={showPassword ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    value={form.password}
                                                    onChange={handleChange}
                                                    placeholder="Mínimo 8 caracteres"
                                                    aria-invalid={Boolean(fieldErrors.password)}
                                                    className={`w-full min-h-[48px] h-12 text-base rounded-xl pr-12 ${
                                                        fieldErrors.password
                                                            ? 'border-red-500 focus-visible:ring-red-500'
                                                            : 'border-slate-200 focus-visible:ring-1 focus-visible:ring-[#0B2046]'
                                                    }`}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
                                                >
                                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                </button>
                                            </div>
                                            {fieldErrors.password && (
                                                <p role="alert" className="text-xs font-medium text-red-600">
                                                    {fieldErrors.password}
                                                </p>
                                            )}

                                            <div className="pt-1.5 flex flex-wrap gap-x-5 gap-y-1.5">
                                                <div className="flex items-center gap-2 text-xs">
                                                    <div
                                                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                                                            pwdStatus.minLength
                                                                ? 'bg-green-500 text-white'
                                                                : 'bg-slate-200 text-transparent'
                                                        }`}
                                                    >
                                                        <Check className="w-2.5 h-2.5" />
                                                    </div>
                                                    <span className={pwdStatus.minLength ? 'text-slate-700 font-medium' : 'text-slate-500'}>
                                                        Mínimo 8 caracteres
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-2 text-xs">
                                                    <div
                                                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                                                            pwdStatus.hasNumber
                                                                ? 'bg-green-500 text-white'
                                                                : 'bg-slate-200 text-transparent'
                                                        }`}
                                                    >
                                                        <Check className="w-2.5 h-2.5" />
                                                    </div>
                                                    <span className={pwdStatus.hasNumber ? 'text-slate-700 font-medium' : 'text-slate-500'}>
                                                        Al menos 1 número
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Footer Actions — Only rendered on Step 2 and Step 3 */}
                    {step > 1 && (
                        <div className="mt-6 pt-5 border-t border-slate-100">
                            {isConnectionError && (
                                <div
                                    role="alert"
                                    className="mb-4 bg-amber-50 border border-amber-200 text-amber-950 text-sm rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                                >
                                    <div className="flex items-start gap-2.5">
                                        <WifiOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                                        <span className="font-medium leading-snug">
                                            No pudimos conectar. Tus datos siguen guardados.
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={submitRegistration}
                                        disabled={isLoading}
                                        className="min-h-[40px] px-4 rounded-lg bg-[#0B2046] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-[#0B2046]/90 transition-colors shrink-0"
                                    >
                                        <RotateCw className="w-3.5 h-3.5" />
                                        Reintentar
                                    </button>
                                </div>
                            )}

                            {error && !isConnectionError && (
                                <div
                                    role="alert"
                                    className="mb-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl px-4 py-3 font-medium"
                                >
                                    {error}
                                </div>
                            )}

                            {step === 3 && (
                                <p className="text-xs text-slate-500 text-center leading-relaxed mb-3.5">
                                    Al continuar, aceptas los{' '}
                                    <a
                                        href="/terminos"
                                        onClick={(e) => e.preventDefault()}
                                        className="font-semibold text-[#012D61] hover:underline"
                                    >
                                        Términos de Servicio
                                    </a>{' '}
                                    y la{' '}
                                    <a
                                        href="/privacidad"
                                        onClick={(e) => e.preventDefault()}
                                        className="font-semibold text-[#012D61] hover:underline"
                                    >
                                        Política de Privacidad
                                    </a>{' '}
                                    de Bitobbu.
                                </p>
                            )}

                            <div className="flex flex-col items-center gap-2">
                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full min-h-[48px] h-12 px-6 bg-[#D2FC31] hover:bg-[#c4ed2d] text-[#111111] font-extrabold text-base rounded-xl transition-colors shadow-none"
                                >
                                    {isLoading ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Creando tu cuenta...
                                        </span>
                                    ) : (
                                        <span className="flex items-center justify-center gap-2">
                                            {step === 3 ? 'Comenzar ahora' : 'Siguiente'}
                                            <ArrowRight className="w-5 h-5" />
                                        </span>
                                    )}
                                </Button>

                                <button
                                    type="button"
                                    onClick={prevStep}
                                    disabled={isLoading}
                                    className="min-h-[44px] px-6 font-bold text-sm text-slate-500 hover:text-[#0B2046] disabled:opacity-40 disabled:pointer-events-none inline-flex items-center justify-center transition-colors"
                                >
                                    Atrás
                                </button>
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}
