export const ONBOARDING_MODULES = {
    WELCOME_NAV: 'welcome_nav',
    SETTINGS_PROFILE: 'settings_profile',
    VITRINA_PRODUCTS: 'vitrina_products',
    BUYER_MARKETPLACE: 'buyer_marketplace',
};

export const MODULE_METADATA = {
    [ONBOARDING_MODULES.WELCOME_NAV]: {
        key: ONBOARDING_MODULES.WELCOME_NAV,
        title: 'Bienvenida y navegación',
        description: 'Conoce las secciones principales de Bitobbu según tu perfil.',
        route: '/Dashboard',
        roles: ['buyer', 'supplier', 'both'],
    },
    [ONBOARDING_MODULES.SETTINGS_PROFILE]: {
        key: ONBOARDING_MODULES.SETTINGS_PROFILE,
        title: 'Completa el perfil de tu empresa',
        description: 'Aprende a configurar datos fiscales, contacto, pagos y verificación.',
        route: '/Configuracion',
        roles: ['buyer', 'supplier', 'both'],
    },
    [ONBOARDING_MODULES.VITRINA_PRODUCTS]: {
        key: ONBOARDING_MODULES.VITRINA_PRODUCTS,
        title: 'Gestión de productos en Mi Vitrina',
        description: 'Cómo publicar, editar precios por volumen y mantener tu catálogo al día.',
        route: '/Perfil',
        roles: ['supplier', 'both'],
    },
    [ONBOARDING_MODULES.BUYER_MARKETPLACE]: {
        key: ONBOARDING_MODULES.BUYER_MARKETPLACE,
        title: 'Marketplace y solicitudes de cotización',
        description: 'Cómo buscar productos, filtrar proveedores y enviar solicitudes.',
        route: '/Marketplace',
        roles: ['buyer', 'both'],
    },
};

/**
 * Resolves the company's operational role from can_buy / can_sell flags.
 */
export function resolveCompanyRole(company) {
    if (!company) return 'none';
    const canBuy = Boolean(company.can_buy);
    const canSell = Boolean(company.can_sell);
    if (canBuy && canSell) return 'both';
    if (canSell) return 'supplier';
    if (canBuy) return 'buyer';
    return 'none';
}

/**
 * Returns the list of onboarding module keys eligible for the given role.
 */
export function getEligibleModules(role) {
    if (!role || role === 'none') return [];
    return Object.values(MODULE_METADATA)
        .filter((mod) => mod.roles.includes(role))
        .map((mod) => mod.key);
}

/**
 * Determines whether a module tour should auto-start on first visit.
 * Auto-starts ONLY when eligible for the role AND never started/skipped/completed before.
 */
export function shouldAutoStartTour(statusMap, role, moduleName) {
    const eligible = getEligibleModules(role);
    if (!eligible.includes(moduleName)) return false;

    const record = statusMap?.[moduleName];
    if (!record) return true;
    if (record.has_completed_tutorial) return false;
    return record.status === 'not_started';
}

/**
 * Computes the dynamic profile setup checklist items based on real company data + role.
 */
export function computeProfileChecklist(company, { productsCount = 0, requestsCount = 0, statusMap = {} } = {}) {
    const role = resolveCompanyRole(company);
    if (!company || role === 'none') {
        return {
            role,
            items: [],
            completedCount: 0,
            totalCount: 0,
            percentage: 0,
            isComplete: true,
        };
    }

    const mainLocation = company.locations?.[0] || {};
    const primaryContact = company.contacts?.find((c) => c.is_primary) || company.contacts?.[0] || {};
    const verifStatus = company.verification_info?.status;
    const hasVerifDocs = (company.verification_info?.documents?.length || 0) > 0;

    const items = [
        {
            id: 'identity',
            label: 'Logo y descripción de tu empresa',
            completed: Boolean(company.logo_url && company.bio),
            route: '/Configuracion?tab=empresa',
            tourModule: ONBOARDING_MODULES.SETTINGS_PROFILE,
            tourStepId: company.logo_url ? 'company-bio' : 'company-logo',
        },
        {
            id: 'legal_location',
            label: 'RIF y dirección fiscal',
            completed: Boolean(company.tax_id && mainLocation.tax_address),
            route: company.tax_id ? '/Configuracion?tab=ubicacion' : '/Configuracion?tab=empresa',
            tourModule: ONBOARDING_MODULES.SETTINGS_PROFILE,
            tourStepId: company.tax_id ? 'location-address' : 'company-core',
        },
        {
            id: 'contact',
            label: 'Teléfono principal y WhatsApp',
            completed: Boolean((primaryContact.phone_number || primaryContact.whatsapp) && primaryContact.contact_person),
            route: '/Configuracion?tab=contacto',
            tourModule: ONBOARDING_MODULES.SETTINGS_PROFILE,
            tourStepId: 'contact-main',
        },
        {
            id: 'commercial',
            label: 'Métodos de pago y categorías de interés',
            completed: Boolean(
                (company.payment_methods?.length || 0) > 0 &&
                (company.categories_of_interest?.length || 0) > 0
            ),
            route: '/Configuracion?tab=comercial',
            tourModule: ONBOARDING_MODULES.SETTINGS_PROFILE,
            tourStepId: (company.categories_of_interest?.length || 0) > 0
                ? 'commercial-payments'
                : 'commercial-categories',
        },
    ];

    if (role === 'supplier' || role === 'both') {
        items.push({
            id: 'first_product',
            label: 'Publica o actualiza tu catálogo en Mi Vitrina',
            completed: (productsCount || company.product_count || company.products_count || 0) > 0,
            route: '/Perfil',
            tourModule: ONBOARDING_MODULES.VITRINA_PRODUCTS,
            tourStepId: 'product-photos',
        });
    }

    if (role === 'buyer' || role === 'both') {
        const hasCreatedRequest =
            (requestsCount || company.requests_count || company.request_count || 0) > 0;
        items.push({
            id: 'explore_marketplace',
            label: 'Crea tu primera solicitud de cotización',
            completed:
                hasCreatedRequest ||
                Boolean(statusMap?.[ONBOARDING_MODULES.BUYER_MARKETPLACE]?.has_completed_tutorial),
            route: '/Requests/new',
        });
    }

    items.push({
        id: 'verification',
        label: 'Sube tus documentos de verificación',
        completed: verifStatus === 'verified' || verifStatus === 'under_review' || hasVerifDocs,
        route: '/Configuracion?tab=verificacion',
        tourModule: ONBOARDING_MODULES.SETTINGS_PROFILE,
        tourStepId: 'verification-reminder',
    });

    const completedCount = items.filter((item) => item.completed).length;
    const totalCount = items.length;
    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;

    return {
        role,
        items,
        completedCount,
        totalCount,
        percentage,
        isComplete: completedCount === totalCount,
    };
}

