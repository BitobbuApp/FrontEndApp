import React from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InfoTooltip } from '@/components/shared/InfoTooltip';
import tooltips from '@/constants/tooltips.json';
import useAppMetadata from '@/features/appMetadata/hooks/useAppMetadata';
import { buildAreaCodeOptions, sanitizePhoneDigits } from '@/features/auth/utils/phoneValidation';

export default function ContactTab({ formData, setFormData }) {
    const { countries } = useAppMetadata();
    const areaCodeOptions = buildAreaCodeOptions(countries);

    return (
        <Card className="border-0 shadow-sm">
            <CardHeader>
                <CardTitle>Información de Contacto</CardTitle>
                <CardDescription>Persona y datos de contacto principal de la empresa</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div data-tour="field-contact-main" className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                        <Label className="flex items-center">
                            Persona Encargada *
                            <InfoTooltip content={tooltips.settings.contact.person} />
                        </Label>
                        <Input
                            value={formData.contact_person}
                            onChange={(e) =>
                                setFormData((prev) => ({ ...prev, contact_person: e.target.value }))
                            }
                            placeholder="Juan Pérez"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Cargo *</Label>
                        <Input
                            value={formData.contact_role}
                            onChange={(e) => setFormData((prev) => ({ ...prev, contact_role: e.target.value }))}
                            placeholder="Gerente de Compras"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Teléfono Principal *</Label>
                        <div className="flex gap-2">
                            <div className="w-32 shrink-0">
                                <Select
                                    value={formData.area_code || '+58'}
                                    onValueChange={(val) =>
                                        setFormData((prev) => ({ ...prev, area_code: val }))
                                    }
                                >
                                    <SelectTrigger aria-label="Código de área">
                                        <SelectValue placeholder="+58" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {areaCodeOptions.map((opt) => (
                                            <SelectItem key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Input
                                type="tel"
                                inputMode="numeric"
                                className="flex-1"
                                value={formData.phone_number || ''}
                                onChange={(e) =>
                                    setFormData((prev) => ({
                                        ...prev,
                                        phone_number: sanitizePhoneDigits(e.target.value),
                                    }))
                                }
                                placeholder="4121234567"
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label className="flex items-center">
                            WhatsApp *
                            <InfoTooltip content={tooltips.settings.contact.whatsapp} />
                        </Label>
                        <Input
                            value={formData.whatsapp}
                            onChange={(e) => setFormData((prev) => ({ ...prev, whatsapp: e.target.value }))}
                            placeholder="+58 412 1234567"
                        />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                        <Label>Email Corporativo *</Label>
                        <Input
                            type="email"
                            value={formData.corporate_email}
                            onChange={(e) =>
                                setFormData((prev) => ({ ...prev, corporate_email: e.target.value }))
                            }
                            placeholder="contacto@empresa.com"
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
