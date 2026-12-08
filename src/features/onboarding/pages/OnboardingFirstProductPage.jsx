import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    ArrowRight,
    ChevronDown,
    ChevronUp,
    Loader2,
    Paperclip,
    Plus,
    SlidersHorizontal,
    Sparkles,
    Upload,
    X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/features/auth/AuthContext';
import { useMyCompany } from '@/features/settings/hooks/useMyCompany';
import useAppMetadata, { findOptionValueByLabel } from '@/features/appMetadata/hooks/useAppMetadata';
import SubcategorySelect from '@/features/appMetadata/components/SubcategorySelect';
import { useCategorySubcategoryHandlers } from '@/features/appMetadata/hooks/useCategorySubcategoryHandlers';
import { productsApi } from '@/features/profile/services/productsApi';
import { InfoTooltip } from '@/components/shared/InfoTooltip';
import {
    validatePricingTiers,
    getNextTierMinQuantity,
} from '@/features/profile/utils/pricingTiersValidation';

export default function OnboardingFirstProductPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const { data: myCompany } = useMyCompany();
    const { categoryOptions, unitOptions, defaultUnitOption } = useAppMetadata();

    const state = location.state || {};
    const [showOptional, setShowOptional] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [pricingTiers, setPricingTiers] = useState([]);

    const liveTierValidation = validatePricingTiers(pricingTiers, { strict: false });
    const strictTierValidation = validatePricingTiers(pricingTiers, { strict: true });

    const addTier = () => {
        if (pricingTiers.length > 0) {
            const last = pricingTiers[pricingTiers.length - 1];
            if (!String(last.max_quantity ?? '').trim()) {
                toast.error(
                    `Define una cantidad máxima en el Rango #${pricingTiers.length} antes de añadir otro rango.`
                );
                return;
            }
            if (!strictTierValidation.valid) {
                toast.error(strictTierValidation.firstError);
                return;
            }
        }
        const suggestedMin = getNextTierMinQuantity(pricingTiers);
        setPricingTiers((prev) => [
            ...prev,
            { min_quantity: suggestedMin, max_quantity: '', price_usd: '' },
        ]);
    };
    const removeTier = (idx) =>
        setPricingTiers((prev) => prev.filter((_, i) => i !== idx));
    const updateTier = (idx, field, value) =>
        setPricingTiers((prev) =>
            prev.map((tier, i) => (i === idx ? { ...tier, [field]: value } : tier))
        );
    const [form, setForm] = useState({
        name: '',
        category_id: state.sectorId ? String(state.sectorId) : '',
        base_price_usd: '',
        unit_id: '',
        moq: '10',
        subcategory_id: '',
        description: '',
    });

    const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
    const { onCategoryChange, onSubcategoryChange } = useCategorySubcategoryHandlers(setForm);

    // Preselect default unit (Unidad)
    useEffect(() => {
        if (!defaultUnitOption?.value) return;
        setForm((prev) => (prev.unit_id ? prev : { ...prev, unit_id: defaultUnitOption.value }));
    }, [defaultUnitOption?.value]);

    // Inherit category automatically from the company's sector chosen during registration
    useEffect(() => {
        if (form.category_id) return;
        if (state.sectorId) {
            setForm((prev) => ({ ...prev, category_id: String(state.sectorId) }));
            return;
        }
        if (myCompany?.sector && categoryOptions.length > 0) {
            const matched = findOptionValueByLabel(categoryOptions, myCompany.sector);
            if (matched) {
                setForm((prev) => ({ ...prev, category_id: matched }));
            }
        }
    }, [categoryOptions, form.category_id, myCompany?.sector, state.sectorId]);

    const createMutation = useMutation({
        mutationFn: (formData) => productsApi.createProduct(formData),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['companyProducts'] });
            queryClient.invalidateQueries({ queryKey: ['myCompany'] });
            toast.success('¡Tu primer producto ya está publicado en el Marketplace!');
            navigate('/PosiblesClientes', { replace: true });
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || 'Error al publicar tu producto');
        },
    });

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files || []);
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        const maxBytes = 5 * 1024 * 1024;
        const validFiles = [];

        for (const file of files) {
            if (!allowedTypes.includes(file.type)) {
                toast.error(`Formato no permitido (${file.name}). Solo JPG, PNG o WEBP.`);
                continue;
            }
            if (file.size > maxBytes) {
                toast.error(`${file.name} supera el límite de 5 MB.`);
                continue;
            }
            validFiles.push(file);
        }

        if (selectedFiles.length + validFiles.length > 4) {
            toast.error('Puedes subir hasta 4 imágenes por producto.');
            e.target.value = '';
            return;
        }

        const mapped = validFiles.map((file) => ({
            file,
            preview: URL.createObjectURL(file),
        }));
        if (mapped.length > 0) {
            setSelectedFiles((prev) => [...prev, ...mapped]);
        }
        e.target.value = '';
    };

    const removeFile = (idx) => {
        setSelectedFiles((prev) => {
            const copy = [...prev];
            URL.revokeObjectURL(copy[idx].preview);
            copy.splice(idx, 1);
            return copy;
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.name.trim()) {
            toast.error('Indica qué producto vendes');
            return;
        }
        if (!form.category_id) {
            toast.error('Selecciona una categoría para tu producto');
            return;
        }
        if (!form.base_price_usd || Number(form.base_price_usd) < 0) {
            toast.error('Ingresa un precio unitario válido en USD');
            return;
        }
        if (!form.moq || Number(form.moq) < 1) {
            toast.error('Ingresa un pedido mínimo (MOQ) mayor o igual a 1');
            return;
        }
        if (pricingTiers.length > 0 && !strictTierValidation.valid) {
            setShowOptional(true);
            toast.error(strictTierValidation.firstError);
            return;
        }

        const formData = new FormData();
        formData.append('name', form.name.trim());
        formData.append('description', form.description.trim() || '');
        formData.append('category_id', Number(form.category_id));
        if (form.subcategory_id) formData.append('subcategory_id', Number(form.subcategory_id));
        formData.append('base_price_usd', Number(form.base_price_usd));
        formData.append('unit_id', form.unit_id ? Number(form.unit_id) : Number(defaultUnitOption?.id) || 1);
        formData.append('moq', Number(form.moq) || 1);
        formData.append('is_active', true);
        if (myCompany?.id || user?.company_id) {
            formData.append('company_id', myCompany?.id || user?.company_id);
        }
        if (pricingTiers.length > 0) {
            const formattedTiers = pricingTiers
                .filter((t) => t.min_quantity && t.price_usd)
                .map((t) => ({
                    min_quantity: Number(t.min_quantity),
                    max_quantity: t.max_quantity ? Number(t.max_quantity) : null,
                    price_usd: Number(t.price_usd),
                }));
            if (formattedTiers.length > 0) {
                formData.append('pricing_tiers', JSON.stringify(formattedTiers));
            }
        }
        selectedFiles.forEach((item) => {
            formData.append('files', item.file);
        });

        createMutation.mutate(formData);
    };

    const handleSkip = () => {
        navigate('/PosiblesClientes', { replace: true });
    };

    const hasValidPricingTier = pricingTiers.some((t) => t.min_quantity && t.price_usd);

    const completedOptionalCount = [
        selectedFiles.length > 0,
        hasValidPricingTier,
        Boolean(form.subcategory_id),
        Boolean(form.description.trim()),
    ].filter(Boolean).length;

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Minimal top header */}
            <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-2 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <img src="/assets/logo-b.svg" alt="Bitobbu" className="h-8 w-auto object-contain" />
                </div>
                <button
                    type="button"
                    onClick={handleSkip}
                    className="text-sm font-medium text-slate-500 hover:text-[#0B2046] transition-colors"
                >
                    Saltar por ahora →
                </button>
            </header>

            <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
                <div className="w-full max-w-xl">
                    {/* Hero heading */}
                    <div className="text-center mb-6">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#D2FC31]/30 text-[#0B2046] text-xs font-bold mb-3">
                            <Sparkles className="w-3.5 h-3.5" />
                            Cuenta de proveedor lista · Empieza en 30 segundos
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2046]">
                            Publica tu primer producto
                        </h1>
                        <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
                            Completa estos datos básicos para activar tu vitrina y aparecer en el Marketplace.
                        </p>
                    </div>

                    {/* Clean card */}
                    <form
                        onSubmit={handleSubmit}
                        className="bg-white rounded-3xl shadow-lg border border-slate-100 p-6 sm:p-8 space-y-5"
                    >
                        {/* 1. ¿Qué producto vendes? */}
                        <div className="space-y-2">
                            <Label className="flex items-center text-sm font-semibold text-slate-800">
                                <span>¿Qué producto vendes? <span className="text-red-500">*</span></span>
                                <InfoTooltip content="Escribe un nombre comercial claro, tal como los compradores buscarían este producto en el Marketplace." />
                            </Label>
                            <Input
                                value={form.name}
                                onChange={(e) => set('name', e.target.value)}
                                placeholder="Ej: Cemento Portland Tipo I, Resma Papel Bond A4..."
                                className="h-11"
                            />
                        </div>

                        {/* 2. Categoría / Rubro (obligatoria, preseleccionada del sector) */}
                        <div className="space-y-2">
                            <Label className="flex items-center text-sm font-semibold text-slate-800">
                                <span>Categoría / Rubro <span className="text-red-500">*</span></span>
                                <InfoTooltip content="Categoría donde aparecerá tu producto en el Marketplace. La sugerimos según el rubro de tu empresa, pero puedes cambiarla si pertenece a otra categoría." />
                            </Label>
                            <Select value={form.category_id} onValueChange={onCategoryChange}>
                                <SelectTrigger className="h-11">
                                    <SelectValue placeholder="Seleccionar categoría" />
                                </SelectTrigger>
                                <SelectContent>
                                    {categoryOptions.map((category) => (
                                        <SelectItem key={category.id} value={category.value}>
                                            {category.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* 3. Precio unitario + Unidad */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="flex items-center text-sm font-semibold text-slate-800">
                                    <span>Precio unitario (USD) <span className="text-red-500">*</span></span>
                                    <InfoTooltip content="Precio de referencia por unidad en dólares. Luego podrás configurar precios escalonados por volumen desde Mi Vitrina." />
                                </Label>
                                <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.base_price_usd}
                                    onChange={(e) => set('base_price_usd', e.target.value)}
                                    placeholder="Ej: 12.50"
                                    className="h-11"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="flex items-center text-sm font-semibold text-slate-800">
                                    <span>Unidad</span>
                                    <InfoTooltip content="Presentación o unidad de venta a la que corresponde el precio unitario (unidad, caja, saco, kg, etc.)." />
                                </Label>
                                <Select value={form.unit_id} onValueChange={(v) => set('unit_id', v)}>
                                    <SelectTrigger className="h-11">
                                        <SelectValue placeholder="Unidad" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {unitOptions.map((unit) => (
                                            <SelectItem key={unit.id} value={unit.value}>
                                                {unit.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* 4. Pedido mínimo (MOQ) */}
                        <div className="space-y-2">
                            <Label className="flex items-center text-sm font-semibold text-slate-800">
                                <span>Pedido mínimo (MOQ) <span className="text-red-500">*</span></span>
                                <InfoTooltip content="Cantidad mínima que un comprador debe solicitar para acceder a este precio mayorista." />
                            </Label>
                            <Input
                                type="number"
                                min="1"
                                value={form.moq}
                                onChange={(e) => set('moq', e.target.value)}
                                placeholder="10"
                                className="h-11"
                            />
                        </div>

                        {/* Optional collapsible block */}
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setShowOptional((prev) => !prev)}
                                aria-expanded={showOptional}
                                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-100/80 transition-colors"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                                        <SlidersHorizontal className="w-4 h-4 text-slate-600" />
                                    </span>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-[#0B2046]">
                                                Agregar foto y detalles adicionales
                                            </span>
                                            <span className="text-xs text-slate-400">(opcional)</span>
                                            {completedOptionalCount > 0 && (
                                                <Badge className="bg-[#D2FC31] text-[#0B2046] hover:bg-[#D2FC31] text-xs font-bold">
                                                    {completedOptionalCount}
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 truncate">
                                            Fotos, precios por volumen, subcategoría o descripción
                                        </p>
                                    </div>
                                </div>
                                {showOptional ? (
                                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                                ) : (
                                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                                )}
                            </button>

                            {showOptional && (
                                <div className="px-4 pb-5 pt-4 space-y-4 border-t border-slate-200 bg-white">
                                    {/* Optional photos */}
                                    <div className="space-y-2">
                                        <Label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                                            <span>Fotos del producto (opcional)</span>
                                            <InfoTooltip content="Los productos con fotos reales reciben más consultas. Puedes subir hasta 4 imágenes (JPG, PNG o WEBP)." />
                                        </Label>
                                        <div className="flex gap-3 overflow-x-auto pb-1">
                                            {selectedFiles.map((item, idx) => (
                                                <div
                                                    key={idx}
                                                    className="relative h-20 w-20 rounded-xl overflow-hidden border border-slate-200 shrink-0 group"
                                                >
                                                    <img
                                                        src={item.preview}
                                                        alt="Preview"
                                                        className="w-full h-full object-cover"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFile(idx)}
                                                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5"
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            ))}
                                            {selectedFiles.length < 4 && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        document.getElementById('onboarding-product-upload')?.click()
                                                    }
                                                    className="h-20 w-20 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 flex flex-col items-center justify-center gap-1 text-slate-400 shrink-0 transition-colors"
                                                >
                                                    <Upload className="w-4 h-4" />
                                                    <span className="text-[11px] font-medium">Subir</span>
                                                </button>
                                            )}
                                            <input
                                                id="onboarding-product-upload"
                                                type="file"
                                                accept=".jpg,.jpeg,.png,.webp"
                                                multiple
                                                className="hidden"
                                                onChange={handleFileChange}
                                            />
                                        </div>
                                    </div>

                                    {/* Optional volume pricing tiers */}
                                    <div className="space-y-2.5 border-t border-slate-100 pt-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <Label className="flex items-center text-xs font-semibold text-slate-700">
                                                <span>Precios por volumen (opcional)</span>
                                                <InfoTooltip content="Define precios más bajos cuando un comprador pide mayores cantidades (ej: de 50 a 100 unidades a $10.00 c/u)." />
                                            </Label>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={addTier}
                                                className="h-8 rounded-lg px-2.5 text-xs font-semibold text-[#0B2046]"
                                            >
                                                <Plus className="w-3.5 h-3.5 mr-1" />
                                                Añadir rango
                                            </Button>
                                        </div>

                                        {pricingTiers.length > 0 && (
                                            <div className="space-y-3">
                                                {pricingTiers.map((tier, idx) => {
                                                    const tierError = liveTierValidation.errorsByIndex[idx];
                                                    const prevMax =
                                                        idx > 0
                                                            ? Number(pricingTiers[idx - 1]?.max_quantity)
                                                            : null;
                                                    const minAllowed =
                                                        prevMax && Number.isInteger(prevMax)
                                                            ? prevMax + 1
                                                            : 1;
                                                    return (
                                                        <div
                                                            key={idx}
                                                            className={`rounded-xl border p-3 space-y-2.5 ${
                                                                tierError
                                                                    ? 'border-red-300 bg-red-50/40'
                                                                    : 'border-slate-200 bg-slate-50/70'
                                                            }`}
                                                        >
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-xs font-bold text-[#0B2046]">
                                                                    Rango #{idx + 1}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeTier(idx)}
                                                                    className="inline-flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-700"
                                                                >
                                                                    <X className="w-3.5 h-3.5" />
                                                                    Quitar
                                                                </button>
                                                            </div>

                                                            <div className="grid grid-cols-2 gap-2.5">
                                                                <div className="space-y-1">
                                                                    <Label className="text-[11px] font-semibold text-slate-600">
                                                                        Cant. mínima *
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        min={minAllowed}
                                                                        step="1"
                                                                        inputMode="numeric"
                                                                        placeholder={`Ej: ${minAllowed > 1 ? minAllowed : 10}`}
                                                                        value={tier.min_quantity}
                                                                        onChange={(e) =>
                                                                            updateTier(idx, 'min_quantity', e.target.value)
                                                                        }
                                                                        className="h-10 bg-white text-sm"
                                                                    />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-[11px] font-semibold text-slate-600">
                                                                        Cant. máxima (opc.)
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        min={tier.min_quantity || minAllowed}
                                                                        step="1"
                                                                        inputMode="numeric"
                                                                        placeholder="Ej: 20"
                                                                        value={tier.max_quantity}
                                                                        onChange={(e) =>
                                                                            updateTier(idx, 'max_quantity', e.target.value)
                                                                        }
                                                                        className="h-10 bg-white text-sm"
                                                                    />
                                                                </div>
                                                            </div>

                                                            <div className="space-y-1">
                                                                <Label className="text-[11px] font-semibold text-slate-600">
                                                                    Precio unitario en este rango (USD) *
                                                                </Label>
                                                                <div className="relative">
                                                                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                                                                        $
                                                                    </span>
                                                                    <Input
                                                                        type="number"
                                                                        min="0"
                                                                        step="0.01"
                                                                        inputMode="decimal"
                                                                        placeholder="Ej: 12.00"
                                                                        value={tier.price_usd}
                                                                        onChange={(e) =>
                                                                            updateTier(idx, 'price_usd', e.target.value)
                                                                        }
                                                                        className="h-10 bg-white pl-7 text-sm"
                                                                    />
                                                                </div>
                                                            </div>

                                                            {tierError ? (
                                                                <p className="text-[11px] font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                                                                    {tierError}
                                                                </p>
                                                            ) : tier.min_quantity && tier.price_usd ? (
                                                                <p className="text-[11px] font-medium text-[#0B2046] bg-[#D2FC31]/25 rounded-lg px-2.5 py-1.5">
                                                                    {tier.max_quantity
                                                                        ? `De ${tier.min_quantity} a ${tier.max_quantity} unidades → $${Number(tier.price_usd).toFixed(2)} USD c/u`
                                                                        : `Desde ${tier.min_quantity} unidades en adelante → $${Number(tier.price_usd).toFixed(2)} USD c/u`}
                                                                </p>
                                                            ) : null}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Subcategory */}
                                    <div className="space-y-2">
                                        <Label className="flex items-center text-xs font-semibold text-slate-700">
                                            <span>Subcategoría</span>
                                            <InfoTooltip content="Opcional: ayuda a clasificar con mayor precisión tu producto dentro del catálogo." />
                                        </Label>
                                        <SubcategorySelect
                                            categoryValue={form.category_id}
                                            value={form.subcategory_id}
                                            onChange={onSubcategoryChange}
                                        />
                                    </div>

                                    {/* Description */}
                                    <div className="space-y-2">
                                        <Label className="flex items-center text-xs font-semibold text-slate-700">
                                            <span>Descripción breve</span>
                                            <InfoTooltip content="Especifica marca, empaque, disponibilidad o tiempos estimados de despacho." />
                                        </Label>
                                        <Textarea
                                            value={form.description}
                                            onChange={(e) => set('description', e.target.value)}
                                            placeholder="Marca, presentación, tiempos de despacho..."
                                            className="min-h-[84px]"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Submit CTA */}
                        <div className="pt-1 space-y-3">
                            <Button
                                type="submit"
                                disabled={createMutation.isPending}
                                className="w-full h-12 rounded-xl bg-[#D2FC31] hover:bg-[#c4ed2d] text-[#0B2046] font-bold text-base shadow-sm"
                            >
                                {createMutation.isPending ? (
                                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                ) : null}
                                Publicar mi primer producto
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>

                            <div className="text-center">
                                <button
                                    type="button"
                                    onClick={handleSkip}
                                    className="text-xs font-medium text-slate-500 hover:text-[#0B2046] underline underline-offset-2"
                                >
                                    Ver compradores activos primero (saltar)
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}

