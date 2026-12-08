import React, { useEffect, useState } from 'react';
import { CalendarIcon, ChevronDown, ChevronUp, Lock, Paperclip } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import useAppMetadata from '../../appMetadata/hooks/useAppMetadata';
import { InfoTooltip } from '@/components/shared/InfoTooltip';
import tooltips from '@/constants/tooltips.json';
import SubcategorySelect from '@/features/appMetadata/components/SubcategorySelect';
import { useCategorySubcategoryHandlers } from '@/features/appMetadata/hooks/useCategorySubcategoryHandlers';
import FileUpload from './FileUpload';

export default function ProductRequestForm({
    form,
    setForm,
    categoryOptions = [],
    unitOptions = [],
    paymentConditionOptions = [],
    isDirectOffer = false,
    isEditing = false,
    files = [],
    existingFiles = [],
    onAddFiles,
    onRemoveFile,
}) {
    // Venezuela is the only active country — always fixed to ID 1
    const VENEZUELA_ID = '1';
    const { states, isLoading: isLoadingStates } = useAppMetadata();
    const [showOptional, setShowOptional] = useState(Boolean(isEditing));

    useEffect(() => {
        if (isEditing) {
            setShowOptional(true);
        }
    }, [isEditing]);

    const set = (key) => (e) =>
        setForm((prev) => ({ ...prev, [key]: typeof e === 'string' ? e : e.target.value }));
    const { onCategoryChange, onSubcategoryChange } = useCategorySubcategoryHandlers(setForm);

    const completedOptionalCount = [
        Boolean(form.subcategory_id),
        Boolean(form.payment_condition_id),
        Boolean(form.expiration_date),
        Boolean(form.description?.trim()),
        files.length + existingFiles.length > 0,
    ].filter(Boolean).length;

    return (
        <div className="space-y-5">
            {/* 1. ¿Qué necesitas? */}
            <div className="space-y-2" data-tour="rfq-product-input">
                <Label className="flex items-center gap-1.5">
                    <span>¿Qué necesitas? <span className="text-red-500">*</span></span>
                    <InfoTooltip content={tooltips.requests.product.name} />
                </Label>
                <div className="relative">
                    <Input
                        value={form.product_service}
                        onChange={isDirectOffer ? undefined : set('product_service')}
                        readOnly={isDirectOffer}
                        placeholder="Ej: Papel Bond A4, Cabillas 3/8, Aceite 5W30..."
                        className={`h-11 ${isDirectOffer ? 'bg-slate-50 text-slate-600 pr-9 cursor-not-allowed' : ''}`}
                    />
                    {isDirectOffer && (
                        <Lock
                            className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                        />
                    )}
                </div>
                {isDirectOffer && (
                    <p className="text-xs text-slate-500">
                        Producto fijo de la ficha seleccionada. Si deseas editarlo, pulsa &ldquo;Quitar proveedor&rdquo; arriba.
                    </p>
                )}
            </div>

            {/* 2. Categoría / Rubro */}
            <div className="space-y-2">
                <Label className="flex items-center">
                    <span>Categoría / Rubro <span className="text-red-500">*</span></span>
                    <InfoTooltip content={tooltips.requests.product.category} />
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

            {/* 3. Cantidad + Unidad (preseleccionada por defecto) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>
                        Cantidad <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        type="number"
                        min="1"
                        value={form.quantity}
                        onChange={set('quantity')}
                        placeholder="Ej: 500"
                        className="h-11"
                    />
                </div>
                <div className="space-y-2">
                    <Label className="flex items-center">
                        Unidad de medida
                        <InfoTooltip content={tooltips.requests.product.unit} />
                    </Label>
                    <Select value={form.unit_id} onValueChange={set('unit_id')}>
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

            {/* 4. ¿Dónde entregar? (Venezuela fijo por defecto) */}
            <div className="space-y-2">
                <Label className="flex items-center">
                    <span>¿Dónde entregar? <span className="text-red-500">*</span></span>
                    <InfoTooltip content={tooltips.requests.product.location} />
                </Label>
                <Select
                    disabled={isLoadingStates}
                    value={form.state_id?.toString()}
                    onValueChange={(value) => {
                        setForm((prev) => ({
                            ...prev,
                            country_id: VENEZUELA_ID,
                            state_id: value,
                        }));
                    }}
                >
                    <SelectTrigger className="h-11">
                        <SelectValue placeholder="Seleccionar estado (Venezuela)" />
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

            {/* Divulgación progresiva: Foto y detalles adicionales (opcional) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 overflow-hidden">
                <button
                    type="button"
                    onClick={() => setShowOptional((prev) => !prev)}
                    aria-expanded={showOptional}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-100/80 transition-colors"
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <Paperclip className="w-4 h-4 text-[#0B2046] shrink-0" />
                        <span className="text-sm font-semibold text-[#0B2046] truncate">
                            Agregar foto y detalles adicionales (opcional)
                        </span>
                        {completedOptionalCount > 0 && (
                            <Badge className="bg-[#D2FC31] text-[#0B2046] hover:bg-[#D2FC31] text-xs font-bold shrink-0">
                                {completedOptionalCount}
                            </Badge>
                        )}
                    </div>
                    {showOptional ? (
                        <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                </button>

                {showOptional && (
                    <div className="px-4 pb-5 pt-2 space-y-5 border-t border-slate-200 bg-white">
                        {/* Fotos / Archivos adjuntos */}
                        {onAddFiles && onRemoveFile && (
                            <FileUpload
                                files={files}
                                existingFiles={existingFiles}
                                onAdd={onAddFiles}
                                onRemove={onRemoveFile}
                            />
                        )}

                        {/* Subcategoría */}
                        <div className="space-y-2">
                            <Label className="flex items-center">
                                Subcategoría
                                <InfoTooltip content={tooltips.requests.subcategory} />
                            </Label>
                            <SubcategorySelect
                                categoryValue={form.category_id}
                                value={form.subcategory_id}
                                onChange={onSubcategoryChange}
                            />
                        </div>

                        {/* Condición de pago y Fecha límite */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="flex items-center">
                                    Condición de pago preferida
                                    <InfoTooltip content={tooltips.requests.product.payment} />
                                </Label>
                                <Select value={form.payment_condition_id || ''} onValueChange={set('payment_condition_id')}>
                                    <SelectTrigger className="h-11">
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
                                <Label className="flex items-center">
                                    Fecha límite de recepción
                                    <InfoTooltip content={tooltips.requests.product.deadline} />
                                </Label>
                                <div className="relative">
                                    <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none text-slate-400" />
                                    <Input
                                        type="date"
                                        value={form.expiration_date}
                                        onChange={set('expiration_date')}
                                        className="h-11 pl-9 text-slate-600"
                                        placeholder="Seleccionar fecha"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Descripción adicional */}
                        <div className="space-y-2">
                            <Label className="flex items-center">
                                Descripción adicional
                                <InfoTooltip content={tooltips.requests.product.description} />
                            </Label>
                            <Textarea
                                value={form.description}
                                onChange={set('description')}
                                placeholder="Marca, especificaciones técnicas, presentación preferida..."
                                className="min-h-[100px]"
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
