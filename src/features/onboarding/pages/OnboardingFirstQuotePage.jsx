import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    ArrowRight,
    CalendarIcon,
    ChevronDown,
    ChevronUp,
    Loader2,
    Paperclip,
    SlidersHorizontal,
    Sparkles,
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
import { useMyCompany } from '@/features/settings/hooks/useMyCompany';
import useAppMetadata from '@/features/appMetadata/hooks/useAppMetadata';
import SubcategorySelect from '@/features/appMetadata/components/SubcategorySelect';
import { useCategorySubcategoryHandlers } from '@/features/appMetadata/hooks/useCategorySubcategoryHandlers';
import FileUpload from '@/features/requests/components/FileUpload';
import { requestsApi } from '@/features/requests/services/requestsApi';
import { InfoTooltip } from '@/components/shared/InfoTooltip';

const VENEZUELA_ID = '1';

export default function OnboardingFirstQuotePage() {
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();
    const { data: myCompany } = useMyCompany();
    const {
        states,
        isLoading: isLoadingStates,
        categoryOptions,
        unitOptions,
        defaultUnitOption,
        paymentConditionOptions,
    } = useAppMetadata();

    const state = location.state || {};
    const [showOptional, setShowOptional] = useState(false);
    const [files, setFiles] = useState([]);
    const [form, setForm] = useState({
        product_service: '',
        category_id: state.sectorId ? String(state.sectorId) : '',
        quantity: '',
        unit_id: '',
        country_id: VENEZUELA_ID,
        state_id: state.stateId ? String(state.stateId) : '',
        subcategory_id: '',
        payment_condition_id: '',
        expiration_date: '',
        description: '',
    });

    const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
    const { onCategoryChange, onSubcategoryChange } = useCategorySubcategoryHandlers(setForm);

    // Preselect default unit (Unidad)
    useEffect(() => {
        if (!defaultUnitOption?.value) return;
        setForm((prev) => (prev.unit_id ? prev : { ...prev, unit_id: defaultUnitOption.value }));
    }, [defaultUnitOption?.value]);

    // Nota: NO preseleccionamos la categoría con el sector de la empresa porque una empresa
    // puede cotizar productos de un rubro distinto al suyo (ej. empresa de alimentos cotizando IT).

    const handleFileChange = (e) => {
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
        const selected = Array.from(e.target.files || []);
        const valid = selected.filter((f) => allowedTypes.includes(f.type));
        if (valid.length < selected.length) {
            toast.error('Algunos archivos fueron ignorados. Solo se admite PDF, JPG y PNG.');
        }
        if (valid.length > 0) {
            setFiles((prev) => [...prev, ...valid]);
        }
    };

    const removeFile = (index) => {
        setFiles((prev) => prev.filter((_, idx) => idx !== index));
    };

    const createMutation = useMutation({
        mutationFn: async (payload) => {
            const formData = new FormData();
            formData.append('payload', JSON.stringify(payload));
            files.forEach((file) => {
                formData.append('files', file);
            });
            return requestsApi.createRequest(formData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['requests'] });
            queryClient.invalidateQueries({ queryKey: ['layoutRequestsCount'] });
            toast.success('¡Tu primera cotización fue publicada! Pronto recibirás ofertas.');
            navigate('/Requests', { replace: true });
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || 'Error al publicar tu cotización');
        },
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.product_service.trim()) {
            toast.error('Indica qué necesitas cotizar');
            return;
        }
        if (!form.category_id) {
            toast.error('Selecciona una categoría para conectar con proveedores');
            return;
        }
        if (!form.quantity || Number(form.quantity) <= 0) {
            toast.error('Ingresa una cantidad mayor a 0');
            return;
        }
        if (!form.state_id) {
            toast.error('Selecciona el estado de entrega');
            return;
        }

        const payload = {
            product_service: form.product_service.trim(),
            type: 1,
            category_id: Number(form.category_id),
            quantity: Number(form.quantity),
            unit_id: form.unit_id ? Number(form.unit_id) : Number(defaultUnitOption?.id) || 1,
            country_id: 1,
            state_id: Number(form.state_id),
            ...(form.subcategory_id ? { subcategory_id: Number(form.subcategory_id) } : {}),
            ...(form.payment_condition_id ? { payment_condition_id: form.payment_condition_id } : {}),
            ...(form.expiration_date ? { expiration_date: form.expiration_date } : {}),
            ...(form.description.trim() ? { description: form.description.trim() } : {}),
        };

        createMutation.mutate(payload);
    };

    const handleSkip = () => {
        navigate('/Marketplace', { replace: true });
    };

    const completedOptionalCount = [
        files.length > 0,
        Boolean(form.subcategory_id),
        Boolean(form.payment_condition_id),
        Boolean(form.expiration_date),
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
                            Cuenta creada · Empieza en 30 segundos
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2046]">
                            Haz tu primera cotización
                        </h1>
                        <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
                            Completa estos datos básicos para empezar a recibir ofertas de proveedores verificados.
                        </p>
                    </div>

                    {/* Clean card */}
                    <form
                        onSubmit={handleSubmit}
                        className="bg-white rounded-3xl shadow-lg border border-slate-100 p-6 sm:p-8 space-y-5"
                    >
                        {/* 1. ¿Qué necesitas? */}
                        <div className="space-y-2">
                            <Label className="flex items-center text-sm font-semibold text-slate-800">
                                <span>¿Qué necesitas? <span className="text-red-500">*</span></span>
                                <InfoTooltip content="Escribe el producto o insumo que buscas cotizar. Mientras más específico seas (marca, medida o presentación), mejores ofertas recibirás." />
                            </Label>
                            <Input
                                value={form.product_service}
                                onChange={(e) => set('product_service', e.target.value)}
                                placeholder="Ej: Papel Bond A4, Cemento Portland, Cabillas 3/8..."
                                className="h-11"
                            />
                        </div>

                        {/* 2. Categoría / Rubro (obligatoria, elegida por el usuario) */}
                        <div className="space-y-2">
                            <Label className="flex items-center text-sm font-semibold text-slate-800">
                                <span>Categoría de lo que buscas <span className="text-red-500">*</span></span>
                                <InfoTooltip content="Selecciona la categoría del producto que necesitas comprar (puede ser distinta al rubro de tu empresa). Así conectamos tu solicitud con los proveedores indicados." />
                            </Label>
                            <Select value={form.category_id} onValueChange={onCategoryChange}>
                                <SelectTrigger className="h-11">
                                    <SelectValue placeholder="Seleccionar categoría del producto" />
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

                        {/* 3. Cantidad + Unidad de medida */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="flex items-center text-sm font-semibold text-slate-800">
                                    <span>Cantidad <span className="text-red-500">*</span></span>
                                    <InfoTooltip content="Indica el volumen aproximado que necesitas comprar. Los proveedores usan este dato para cotizarte precios por volumen." />
                                </Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={form.quantity}
                                    onChange={(e) => set('quantity', e.target.value)}
                                    placeholder="Ej: 500"
                                    className="h-11"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="flex items-center text-sm font-semibold text-slate-800">
                                    <span>Unidad de medida</span>
                                    <InfoTooltip content="Elige cómo se mide o empaqueta el producto (unidades, cajas, kg, litros, etc.)." />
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

                        {/* 4. ¿Dónde entregar? */}
                        <div className="space-y-2">
                            <Label className="flex items-center text-sm font-semibold text-slate-800">
                                <span>¿Dónde entregar? <span className="text-red-500">*</span></span>
                                <InfoTooltip content="Selecciona el estado de Venezuela donde necesitas recibir el pedido para encontrar proveedores con cobertura en tu zona." />
                            </Label>
                            <Select
                                disabled={isLoadingStates}
                                value={form.state_id}
                                onValueChange={(v) => set('state_id', v)}
                            >
                                <SelectTrigger className="h-11">
                                    <SelectValue placeholder="Selecciona el estado de entrega (Venezuela)" />
                                </SelectTrigger>
                                <SelectContent>
                                    {states.map((estado) => (
                                        <SelectItem key={estado.id} value={estado.id.toString()}>
                                            {estado.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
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
                                            Foto de referencia, subcategoría, condición de pago, fecha límite o notas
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
                                    <div className="space-y-1">
                                        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                                            <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                                            <span>Foto o archivo de referencia (opcional)</span>
                                            <InfoTooltip content="Sube una foto, ficha técnica o lista en PDF para que los proveedores coticen con mayor precisión." />
                                        </p>
                                        <FileUpload
                                            files={files}
                                            existingFiles={[]}
                                            onAdd={handleFileChange}
                                            onRemove={removeFile}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="flex items-center text-xs font-semibold text-slate-700">
                                            <span>Subcategoría</span>
                                            <InfoTooltip content="Opcional: afina aún más el tipo de producto dentro de la categoría elegida." />
                                        </Label>
                                        <SubcategorySelect
                                            categoryValue={form.category_id}
                                            value={form.subcategory_id}
                                            onChange={onSubcategoryChange}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label className="flex items-center text-xs font-semibold text-slate-700">
                                                <span>Condición de pago preferida</span>
                                                <InfoTooltip content="Indica cómo prefieres pagar (contado, crédito, transferencia, etc.) para filtrar ofertas compatibles." />
                                            </Label>
                                            <Select
                                                value={form.payment_condition_id}
                                                onValueChange={(v) => set('payment_condition_id', v)}
                                            >
                                                <SelectTrigger className="h-10">
                                                    <SelectValue placeholder="Seleccionar condición" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {paymentConditionOptions.map((option) => (
                                                        <SelectItem key={option.id} value={option.value}>
                                                            {option.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="flex items-center text-xs font-semibold text-slate-700">
                                                <span>Fecha límite de cotizaciones</span>
                                                <InfoTooltip content="Fecha máxima hasta la que deseas recibir propuestas de proveedores para esta solicitud." />
                                            </Label>
                                            <div className="relative">
                                                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none text-slate-400" />
                                                <Input
                                                    type="date"
                                                    value={form.expiration_date}
                                                    onChange={(e) => set('expiration_date', e.target.value)}
                                                    className="h-10 pl-9 text-slate-600"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="flex items-center text-xs font-semibold text-slate-700">
                                            <span>Descripción adicional</span>
                                            <InfoTooltip content="Agrega detalles útiles como marcas preferidas, normas de calidad o condiciones especiales de entrega." />
                                        </Label>
                                        <Textarea
                                            value={form.description}
                                            onChange={(e) => set('description', e.target.value)}
                                            placeholder="Marca, especificaciones técnicas, presentación preferida..."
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
                                Publicar mi primera cotización
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>

                            <div className="text-center">
                                <button
                                    type="button"
                                    onClick={handleSkip}
                                    className="text-xs font-medium text-slate-500 hover:text-[#0B2046] underline underline-offset-2"
                                >
                                    Explorar la plataforma primero (saltar)
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}

