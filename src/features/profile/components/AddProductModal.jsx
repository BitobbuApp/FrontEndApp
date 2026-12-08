import React, { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthContext';
import useAppMetadata from '@/features/appMetadata/hooks/useAppMetadata';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { productsApi } from '../services/productsApi';
import SubcategorySelect from '@/features/appMetadata/components/SubcategorySelect';
import { useCategorySubcategoryHandlers } from '@/features/appMetadata/hooks/useCategorySubcategoryHandlers';
import { useOnboarding } from '@/features/onboarding/OnboardingContext';
import {
    validatePricingTiers,
    getNextTierMinQuantity,
} from '../utils/pricingTiersValidation';

const DISPONIBILIDAD = ['Disponible', 'Bajo Pedido', 'Agotado'];
const DEFAULT_FORM = {
    name: '',
    category_id: '',
    subcategory_id: '',
    base_price_usd: '',
    unit_id: '',
    moq: '1',
    availability: 'Disponible',
    description: '',
};

export default function AddProductModal({ open, onOpenChange, initialData = null }) {
    const { user } = useAuth();
    const { notifyProductCreated } = useOnboarding();
    const queryClient = useQueryClient();
    const [form, setForm] = useState(DEFAULT_FORM);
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
    const removeTier = (idx) => setPricingTiers((prev) => prev.filter((_, i) => i !== idx));
    const updateTier = (idx, field, value) =>
        setPricingTiers((prev) =>
            prev.map((tier, i) => (i === idx ? { ...tier, [field]: value } : tier))
        );

    const {
        categoryOptions,
        unitOptions,
        defaultUnitOption,
    } = useAppMetadata();

    useEffect(() => {
        if (!defaultUnitOption?.value) {
            return;
        }

        setForm((prev) => (
            prev.unit_id
                ? prev
                : { ...prev, unit_id: defaultUnitOption.value }
        ));
    }, [defaultUnitOption?.value]);

    const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
    const { onCategoryChange, onSubcategoryChange } = useCategorySubcategoryHandlers(setForm);

    useEffect(() => {
        if (initialData && open) {
            setForm({
                name: initialData.name || '',
                category_id: initialData.category_id?.toString() || '',
                subcategory_id: initialData.subcategory_id?.toString() || '',
                base_price_usd: initialData.base_price_usd?.toString() || '',
                unit_id: initialData.unit_id?.toString() || defaultUnitOption?.value || '',
                moq: initialData.moq?.toString() || '1',
                availability: initialData.is_active ? 'Disponible' : 'Agotado',
                description: initialData.description || '',
            });

            if (initialData.pricing_tiers) {
                setPricingTiers(initialData.pricing_tiers.map(t => ({
                    min_quantity: t.min_quantity?.toString() || '',
                    max_quantity: t.max_quantity?.toString() || '',
                    price_usd: t.price_usd?.toString() || ''
                })));
            }

            if (initialData.photos && initialData.photos.length > 0) {
                setSelectedFiles(initialData.photos.map(p => ({
                    file: null,
                    preview: p.url,
                    type: 'image',
                    existing: true
                })));
            }
        } else if (!open) {
            // Limpiar al cerrar
            setForm(DEFAULT_FORM);
            setPricingTiers([]);
            setSelectedFiles([]);
        }
    }, [initialData, open, defaultUnitOption]);

    const mutation = useMutation({
        mutationFn: (data) => initialData 
            ? productsApi.updateProduct(initialData.id, data) 
            : productsApi.createProduct(data),
        onSuccess: () => {
            toast.success(initialData ? 'Producto actualizado' : 'Producto agregado exitosamente');
            queryClient.invalidateQueries({ queryKey: ['companyProducts'] });
            setForm({
                ...DEFAULT_FORM,
                unit_id: defaultUnitOption?.value || '',
            });
            setPricingTiers([]);
            setSelectedFiles([]);
            onOpenChange(false);
            if (!initialData) {
                notifyProductCreated();
            }
        },
        onError: (err) => {
            toast.error(err?.response?.data?.message || 'Error al guardar');
        },
    });

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files || []);
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        const maxBytes = 5 * 1024 * 1024;

        const validFiles = [];
        for (const file of files) {
            if (!allowedTypes.includes(file.type)) {
                toast.error(`Formato no permitido (${file.name}). Solo se admiten JPG, JPEG, PNG o WEBP.`);
                continue;
            }
            if (file.size > maxBytes) {
                toast.error(`El archivo ${file.name} supera el límite de 5 MB.`);
                continue;
            }
            validFiles.push(file);
        }

        if (selectedFiles.length + validFiles.length > 4) {
            toast.error('Solo puedes subir hasta 4 imágenes por producto');
            e.target.value = null;
            return;
        }

        const newFiles = validFiles.map(file => ({
            file,
            preview: URL.createObjectURL(file),
            type: 'image'
        }));

        if (newFiles.length > 0) {
            setSelectedFiles(prev => [...prev, ...newFiles]);
        }
        e.target.value = null;
    };

    const removeFile = (idx) => {
        setSelectedFiles(prev => {
            const copy = [...prev];
            URL.revokeObjectURL(copy[idx].preview);
            copy.splice(idx, 1);
            return copy;
        });
    };

    const handleSubmit = () => {
        if (!form.name.trim()) {
            toast.error('El nombre es requerido');
            return;
        }

        if (!form.base_price_usd || Number(form.base_price_usd) < 0) {
            toast.error('Ingresa un precio valido');
            return;
        }

        if (!initialData && selectedFiles.length === 0) {
            toast.error('Debes subir al menos un archivo multimedia');
            return;
        }

        if (pricingTiers.length > 0 && !strictTierValidation.valid) {
            toast.error(strictTierValidation.firstError);
            return;
        }

        const isUpdating = !!initialData;

        if (isUpdating) {
            const payload = {
                name: form.name.trim(),
                description: form.description?.trim() || '',
                category_id: form.category_id ? Number(form.category_id) : null,
                subcategory_id: form.subcategory_id ? Number(form.subcategory_id) : null,
                base_price_usd: Number(form.base_price_usd),
                unit_id: form.unit_id ? Number(form.unit_id) : (Number(defaultUnitOption?.id) || null),
                moq: Number(form.moq) || 1,
                is_active: form.availability !== 'Agotado'
            };

            if (pricingTiers.length > 0) {
                payload.pricing_tiers = pricingTiers
                    .filter(t => t.min_quantity && t.price_usd)
                    .map(t => ({
                        min_quantity: Number(t.min_quantity),
                        max_quantity: t.max_quantity ? Number(t.max_quantity) : null,
                        price_usd: Number(t.price_usd)
                    }));
            } else {
                payload.pricing_tiers = [];
            }
            mutation.mutate(payload);
            return;
        }

        const formData = new FormData();
        formData.append('name', form.name.trim());
        formData.append('description', form.description?.trim() || '');
        if (form.category_id) formData.append('category_id', Number(form.category_id));
        if (form.subcategory_id) formData.append('subcategory_id', Number(form.subcategory_id));
        formData.append('base_price_usd', Number(form.base_price_usd));
        formData.append('unit_id', form.unit_id ? Number(form.unit_id) : Number(defaultUnitOption?.id) || '');
        formData.append('moq', Number(form.moq) || 1);
        formData.append('is_active', form.availability !== 'Agotado');
        formData.append('company_id', user?.company_id);
        
        if (pricingTiers.length > 0) {
            const formattedTiers = pricingTiers
                .filter(t => t.min_quantity && t.price_usd)
                .map(t => ({
                    min_quantity: Number(t.min_quantity),
                    max_quantity: t.max_quantity ? Number(t.max_quantity) : null,
                    price_usd: Number(t.price_usd)
                }));
            if (formattedTiers.length > 0) {
                formData.append('pricing_tiers', JSON.stringify(formattedTiers));
            }
        }
        
        if (selectedFiles.length > 0) {
            selectedFiles.forEach(f => {
                formData.append('files', f.file);
            });
        }

        mutation.mutate(formData);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-h-[90vh] max-w-2xl overflow-y-auto"
                onPointerDownOutside={(e) => {
                    if (e.target?.closest?.('.driver-popover')) {
                        e.preventDefault();
                    }
                }}
                onInteractOutside={(e) => {
                    if (e.target?.closest?.('.driver-popover')) {
                        e.preventDefault();
                    }
                }}
            >
                <DialogHeader>
                    <DialogTitle className="text-lg font-bold text-foreground">
                        {initialData ? 'Editar Producto' : 'Agregar Producto'}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-5 pt-2">
                    {!initialData && (
                        <div data-tour="product-field-photos">
                            <Label className="mb-1 block text-xs uppercase tracking-wider font-bold text-slate-500">Imágenes del Producto (Máx 4) *</Label>
                            <p className="mb-2 text-xs text-slate-500">Formatos permitidos: JPG, JPEG, PNG o WEBP (máx. 5 MB c/u)</p>
                            <div className="flex gap-3 overflow-x-auto pb-2">
                            {selectedFiles.map((f, idx) => (
                                <div key={idx} className="relative h-28 w-28 flex-shrink-0 rounded-xl overflow-hidden border border-border group">
                                    {f.type === 'video' ? (
                                        <video src={f.preview} className="w-full h-full object-cover" />
                                    ) : (
                                        <img src={f.preview} alt="Preview" className="w-full h-full object-cover" />
                                    )}
                                    <button
                                        type="button"
                                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={() => removeFile(idx)}
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                            
                            {selectedFiles.length < 4 && (
                                <div 
                                    className="flex h-28 w-28 flex-shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-muted/50 transition-colors hover:bg-slate-100"
                                    onClick={() => document.getElementById('product-image-upload').click()}
                                >
                                    <Upload className="h-6 w-6 text-slate-400" />
                                    <span className="text-[10px] text-slate-400 text-center px-1">Subir imagen</span>
                                </div>
                            )}
                            
                            <input 
                                id="product-image-upload"
                                type="file" 
                                accept=".jpg,.jpeg,.png,.webp"
                                multiple
                                className="hidden" 
                                onChange={handleFileChange}
                            />
                        </div>
                    </div>
                    )}

                    <div data-tour="product-field-name-category" className="space-y-4">
                        <div className="space-y-2">
                            <Label>Nombre del Producto *</Label>
                            <Input
                                value={form.name}
                                onChange={(e) => set('name', e.target.value)}
                                placeholder="Ej: Aceite de Motor 5W30"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Categoría</Label>
                            <Select value={form.category_id} onValueChange={onCategoryChange}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Seleccionar" />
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

                        <div className="space-y-2">
                            <Label>Subcategoría</Label>
                            <SubcategorySelect
                                categoryValue={form.category_id}
                                value={form.subcategory_id}
                                onChange={onSubcategoryChange}
                            />
                        </div>
                    </div>

                    <div data-tour="product-field-pricing" className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Precio Unitario ($) *</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={form.base_price_usd}
                                    onChange={(e) => set('base_price_usd', e.target.value)}
                                    placeholder="0.00"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Unidad de Medida</Label>
                                <Select value={form.unit_id} onValueChange={(value) => set('unit_id', value)}>
                                    <SelectTrigger>
                                        <SelectValue />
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

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Cantidad Minima (MOQ) *</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={form.moq}
                                    onChange={(e) => set('moq', e.target.value)}
                                    placeholder="1"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Disponibilidad</Label>
                                <Select value={form.availability} onValueChange={(value) => set('availability', value)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DISPONIBILIDAD.map((availability) => (
                                            <SelectItem key={availability} value={availability}>
                                                {availability}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    <div data-tour="product-field-tiers" className="space-y-3 border-t border-border pt-4">
                        <div className="flex items-center justify-between">
                            <Label className="text-sm font-bold text-slate-700">Precios por volumen (Opcional)</Label>
                            <Button type="button" variant="outline" size="sm" onClick={addTier}>
                                + Añadir Rango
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

                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                                                <div className="space-y-1 col-span-2 sm:col-span-1">
                                                    <Label className="text-[11px] font-semibold text-slate-600">
                                                        Precio (USD) *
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

                    <div data-tour="product-field-description" className="space-y-2 border-t border-border pt-4">
                        <Label>Descripción</Label>
                        <Textarea
                            value={form.description}
                            onChange={(e) => set('description', e.target.value)}
                            placeholder="Descripción detallada del producto..."
                            className="min-h-[120px]"
                        />
                    </div>

                    <div className="flex justify-end gap-3 border-t border-border pt-2">
                        <Button
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={mutation.isPending}
                        >
                            Cancelar
                        </Button>
                        <Button
                            data-tour="product-submit-btn"
                            className="bg-[#D2FC31] text-slate-900 hover:bg-[#c4ed2d] font-bold"
                            onClick={handleSubmit}
                            disabled={mutation.isPending}
                        >
                            {mutation.isPending ? 'Guardando...' : (initialData ? 'Guardar Cambios' : 'Agregar Producto')}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

