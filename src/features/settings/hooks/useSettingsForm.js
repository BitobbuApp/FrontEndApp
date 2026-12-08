import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import useAppMetadata, {
    findOptionValueById,
    findOptionValueByLabel,
    toNumberIdList,
} from '@/features/appMetadata/hooks/useAppMetadata';
import { useAuth } from '@/features/auth/AuthContext';
import { companyApi } from '../services/companyApi';
import { useMyCompany } from './useMyCompany';

const INTEREST_TO_FLAGS = {
    Comprar: { can_buy: true, can_sell: false },
    Vender: { can_buy: false, can_sell: true },
    Ambos: { can_buy: true, can_sell: true },
};

const INITIAL_FORM_DATA = {
    trade_name: '',
    logo_url: '',
    sector_id: '',
    company_type_id: '',
    location_country_id: '',
    location_state_id: '',
    location_city_id: '',
    location_state: '',
    location_city: '',
    national_coverage: false,
    bio: '',
    legal_name: '',
    tax_id: '',
    founding_year: '',
    tax_address: '',
    contact_person: '',
    contact_role: '',
    area_code: '+58',
    phone_number: '',
    whatsapp: '',
    corporate_email: '',
    interest: 'Ambos',
    interest_category_ids: [],
    interest_subcategory_ids: [],
    retention_agent: false,
    works_with_credit: false,
    payment_method_ids: [],
    email_notifications: true,
    web_notifications: true,
    whatsapp_notifications: false,
    company_size_id: '',
    monthly_transactions_id: '',
    social_media_links: [
        { platform: 'instagram', url: '' },
        { platform: 'tiktok', url: '' },
        { platform: 'facebook', url: '' },
        { platform: 'website', url: '' },
        { platform: 'google_business', url: '' },
        { platform: 'linkedin', url: '' },
        { platform: 'twitter', url: '' },
    ],
};

function getInterestFromCompany(company) {
    if (company?.can_buy && company?.can_sell) {
        return 'Ambos';
    }

    if (company?.can_buy) {
        return 'Comprar';
    }

    if (company?.can_sell) {
        return 'Vender';
    }

    return company?.interest || company?.interes || 'Ambos';
}

export function useSettingsForm({ onSaveSuccess } = {}) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { user, updateSession } = useAuth();
    const [formData, setFormData] = useState(INITIAL_FORM_DATA);
    const [foundingYearError, setFoundingYearError] = useState('');
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);

    const {
        categoryOptions,
        subcategoryOptions,
        getSubcategoryOptions,
        companyTypeOptions,
        paymentMethodOptions,
        companySizeOptions,
        estimatedMonthlyTransactionOptions,
    } = useAppMetadata();

    const { data: companyData, isLoading } = useMyCompany();
    const company = companyData;

    useEffect(() => {
        if (!company) {
            return;
        }

        const mainLocation = company.locations?.[0] || {};
        const primaryContact = company.contacts?.find((c) => c.is_primary) || company.contacts?.[0] || {};
        const commercial = company.commercial_profile || {};
        const settings = company.settings || {};

        setFormData((prev) => ({
            ...prev,
            trade_name: company.trade_name || company.nombre_comercial || '',
            logo_url: company.logo_url || '',
            sector_id: findOptionValueByLabel(categoryOptions, company.sector),
            company_type_id: findOptionValueByLabel(companyTypeOptions, company.company_type),
            bio: company.bio || '',
            legal_name: company.legal_name || company.nombre_legal || '',
            tax_id: company.tax_id || company.rif || '',
            founding_year: company.founding_year || company.ano_fundacion || '',
            interest: getInterestFromCompany(company),
            location_country_id: mainLocation.country_id ? String(mainLocation.country_id) : '',
            location_state_id: mainLocation.state_id ? String(mainLocation.state_id) : '',
            location_city_id: mainLocation.city_id ? String(mainLocation.city_id) : '',
            location_state: mainLocation.state?.name || mainLocation.location_state || company.ubicacion_estado || '',
            location_city: mainLocation.city?.name || mainLocation.location_city || company.ubicacion_ciudad || '',
            tax_address: mainLocation.tax_address || company.direccion_fiscal || '',
            national_coverage: mainLocation.national_coverage ?? company.cobertura_nacional ?? false,
            contact_person: primaryContact.contact_person || company.persona_encargada || '',
            contact_role: primaryContact.position || company.cargo || '',
            area_code: primaryContact.area_code || '+58',
            phone_number: primaryContact.phone_number || '',
            whatsapp: primaryContact.whatsapp || company.whatsapp || '',
            corporate_email: primaryContact.corporate_email || company.email_corporativo || '',
            retention_agent: commercial.retention_agent ?? company.agente_retencion ?? false,
            works_with_credit: commercial.works_with_credit ?? company.trabaja_credito ?? false,
            email_notifications: settings.email_notifications ?? company.notificaciones_email ?? true,
            web_notifications: settings.web_notifications ?? company.notificaciones_web ?? true,
            whatsapp_notifications: settings.whatsapp_notifications ?? company.notificaciones_whatsapp ?? false,
            company_size_id: company.company_size_id ? String(company.company_size_id) : '',
            monthly_transactions_id: company.monthly_transactions_id ? String(company.monthly_transactions_id) : '',
            payment_method_ids: (company.payment_methods || [])
                .map((paymentMethod) => {
                    if (typeof paymentMethod === 'string') {
                        return findOptionValueByLabel(paymentMethodOptions, paymentMethod);
                    }

                    return findOptionValueById(paymentMethodOptions, paymentMethod.id)
                        || findOptionValueByLabel(paymentMethodOptions, paymentMethod.name || paymentMethod.method);
                })
                .filter(Boolean),
            interest_category_ids: (company.categories_of_interest || [])
                .map((category) => {
                    if (typeof category === 'string') {
                        return findOptionValueByLabel(categoryOptions, category);
                    }

                    return findOptionValueById(categoryOptions, category.id)
                        || findOptionValueByLabel(categoryOptions, category.name || category.category);
                })
                .filter(Boolean),
            // Only active subcategories come back from the API (inactive links are kept hidden)
            interest_subcategory_ids: (company.subcategories_of_interest || [])
                .map((subcategory) => findOptionValueById(subcategoryOptions, subcategory.id))
                .filter(Boolean),
            social_media_links: [
                { platform: 'instagram', url: '' },
                { platform: 'tiktok', url: '' },
                { platform: 'facebook', url: '' },
                { platform: 'website', url: '' },
                { platform: 'google_business', url: '' },
                { platform: 'linkedin', url: '' },
                { platform: 'twitter', url: '' },
            ].map(defaultItem => {
                const existing = (company.social_media || []).find(sm => sm.platform === defaultItem.platform);
                return existing ? { platform: existing.platform, url: existing.url } : defaultItem;
            }),
        }));
    }, [
        categoryOptions,
        subcategoryOptions,
        company,
        companyTypeOptions,
        paymentMethodOptions,
    ]);

    const saveMutation = useMutation({
        mutationFn: async (data) => {
            const interestFlags = INTEREST_TO_FLAGS[data.interest] || INTEREST_TO_FLAGS.Ambos;

            const payload = {
                trade_name: data.trade_name,
                legal_name: data.legal_name || null,
                tax_id: data.tax_id || null,
                founding_year: data.founding_year ? Number(data.founding_year) : null,
                bio: data.bio || null,
                sector_id: data.sector_id ? Number(data.sector_id) : null,
                company_type_id: data.company_type_id ? Number(data.company_type_id) : null,
                can_buy: interestFlags.can_buy,
                can_sell: interestFlags.can_sell,
                country_id: data.location_country_id ? Number(data.location_country_id) : null,
                state_id: data.location_state_id ? Number(data.location_state_id) : null,
                city_id: data.location_city_id ? Number(data.location_city_id) : null,
                tax_address: data.tax_address || null,
                national_coverage: !!data.national_coverage,
                contact_person: data.contact_person || null,
                contact_role: data.contact_role || null,
                area_code: data.phone_number ? (data.area_code || '+58') : (data.area_code || null),
                phone_number: data.phone_number || null,
                whatsapp: data.whatsapp || null,
                corporate_email: data.corporate_email || null,
                retention_agent: !!data.retention_agent,
                works_with_credit: !!data.works_with_credit,
                email_notifications: !!data.email_notifications,
                web_notifications: !!data.web_notifications,
                whatsapp_notifications: !!data.whatsapp_notifications,
                company_size_id: data.company_size_id || null,
                monthly_transactions_id: data.monthly_transactions_id || null,
                payment_method_ids: toNumberIdList(data.payment_method_ids),
                interest_category_ids: toNumberIdList(data.interest_category_ids),
                // The backend also adds the parent category of every subcategory
                interest_subcategory_ids: toNumberIdList(data.interest_subcategory_ids),
                social_media_links: (data.social_media_links || []).filter(item => item.url && item.url.trim() !== ''),
            };

            // If there's no logo file, keep the existing logo_url
            if (!logoFile) {
                payload.logo_url = data.logo_url || null;
            }

            if (company?.id) {
                // Use FormData when we have a logo file to upload
                if (logoFile) {
                    const fd = new FormData();
                    fd.append('payload', JSON.stringify(payload));
                    fd.append('files', logoFile);
                    return companyApi.updateCompany(company.id, fd);
                }
                return companyApi.updateCompany(company.id, payload);
            }

            return companyApi.createCompany(payload);
        },
        onSuccess: (response) => {
            queryClient.invalidateQueries({ queryKey: ['myCompany'] });

            if (!company?.id && response?.data?.id) {
                updateSession({
                    has_company: true,
                    companyId: response.data.id,
                });
            }

            // Clean up local preview
            setLogoFile(null);
            if (logoPreview) {
                URL.revokeObjectURL(logoPreview);
                setLogoPreview(null);
            }

            toast.success('Compania guardada con exito');

            const handledByOnboarding = onSaveSuccess?.();
            if (!handledByOnboarding) {
                setTimeout(() => {
                    navigate('/Dashboard');
                }, 1000);
            }
        },
        onError: (error) => {
            const message = error.response?.data?.message || 'Error al guardar';
            toast.error(message);
        },
    });

    const handleLogoChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            toast.error('Solo se admiten imágenes JPG, JPEG, PNG o WEBP.');
            e.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error('El logo no puede superar los 5 MB.');
            e.target.value = '';
            return;
        }

        setLogoFile(file);

        // Create local preview
        if (logoPreview) {
            URL.revokeObjectURL(logoPreview);
        }
        const previewUrl = URL.createObjectURL(file);
        setLogoPreview(previewUrl);
        setFormData((prev) => ({ ...prev, logo_url: previewUrl }));
        toast.success('Logo listo para guardar');
    };

    const handleSave = () => {
        const currentYear = new Date().getFullYear();
        const foundingYearValue = formData.founding_year?.toString().trim();

        if (foundingYearValue) {
            const parsedYear = Number(foundingYearValue);
            if (!Number.isInteger(parsedYear) || parsedYear > currentYear) {
                const message = `El año de fundación no puede ser mayor a ${currentYear}.`;
                setFoundingYearError(message);
                toast.error(message);
                return;
            }
        }

        setFoundingYearError('');
        saveMutation.mutate(formData);
    };

    const toggleCategoria = (categoryId) => {
        const current = formData.interest_category_ids || [];
        if (current.includes(categoryId)) {
            // Removing a category also removes its subcategories
            const childValues = new Set(getSubcategoryOptions(categoryId).map((option) => option.value));
            setFormData((prev) => ({
                ...prev,
                interest_category_ids: current.filter((value) => value !== categoryId),
                interest_subcategory_ids: (prev.interest_subcategory_ids || []).filter((value) => !childValues.has(value)),
            }));
            return;
        }

        setFormData((prev) => ({
            ...prev,
            interest_category_ids: [...current, categoryId],
        }));
    };

    const toggleSubcategoria = (subcategoryValue) => {
        const option = subcategoryOptions.find((item) => item.value === subcategoryValue);
        if (!option) return;

        setFormData((prev) => {
            const subcategories = prev.interest_subcategory_ids || [];
            if (subcategories.includes(subcategoryValue)) {
                return { ...prev, interest_subcategory_ids: subcategories.filter((value) => value !== subcategoryValue) };
            }

            // Choosing a subcategory also selects its parent category
            const categories = prev.interest_category_ids || [];
            return {
                ...prev,
                interest_subcategory_ids: [...subcategories, subcategoryValue],
                interest_category_ids: categories.includes(option.categoryValue)
                    ? categories
                    : [...categories, option.categoryValue],
            };
        });
    };

    const toggleMetodoPago = (paymentMethodId) => {
        const current = formData.payment_method_ids || [];
        if (current.includes(paymentMethodId)) {
            setFormData((prev) => ({
                ...prev,
                payment_method_ids: current.filter((value) => value !== paymentMethodId),
            }));
            return;
        }

        setFormData((prev) => ({
            ...prev,
            payment_method_ids: [...current, paymentMethodId],
        }));
    };

    return {
        company,
        formData,
        setFormData,
        foundingYearError,
        setFoundingYearError,
        isLoading,
        saveMutation,
        logoPreview,
        handleSave,
        handleLogoChange,
        toggleCategoria,
        toggleSubcategoria,
        toggleMetodoPago,
        categoryOptions,
        getSubcategoryOptions,
        companyTypeOptions,
        paymentMethodOptions,
        companySizeOptions,
        estimatedMonthlyTransactionOptions,
    };
}
