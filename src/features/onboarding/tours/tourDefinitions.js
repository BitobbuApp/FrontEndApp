import { ONBOARDING_MODULES } from '../utils/onboardingRoles.js';

/**
 * Returns raw step definitions for each module, tailored to the company's role.
 * Any step whose DOM `element` selector is not currently mounted is automatically skipped
 * (except modal/centered steps where `element` is omitted).
 */
export function getTourSteps(moduleName, role) {
    const canBuy = role === 'buyer' || role === 'both';
    const canSell = role === 'supplier' || role === 'both';

    switch (moduleName) {
        case ONBOARDING_MODULES.WELCOME_NAV: {
            const steps = [
                {
                    popover: {
                        title: '¡Bienvenido a Bitobbu!',
                        description:
                            'Te mostraremos rápidamente las secciones principales para tu cuenta. Puedes salir cuando quieras y retomar exactamente donde quedaste.',
                        side: 'over',
                        align: 'center',
                    },
                },
                {
                    element: '[data-tour="nav-Marketplace"]',
                    popover: {
                        title: 'Marketplace B2B',
                        description: canSell
                            ? 'Aquí los compradores descubren tus productos y servicios publicados.'
                            : 'Explora productos y servicios mayoristas de proveedores verificados.',
                        side: 'right',
                        align: 'center',
                    },
                },
            ];

            if (canSell) {
                steps.push({
                    element: '[data-tour="nav-Perfil"]',
                    popover: {
                        title: 'Mi Vitrina (Tus Productos)',
                        description:
                            'Desde aquí publicas, editas precios por volumen, fotos y disponibilidad de tus productos.',
                        side: 'right',
                        align: 'center',
                    },
                });
                steps.push({
                    element: '[data-tour="nav-PosiblesClientes"]',
                    popover: {
                        title: 'Posibles Clientes',
                        description:
                            'Recibe solicitudes de cotización compatibles con tus categorías y responde directamente.',
                        side: 'right',
                        align: 'center',
                    },
                });
            }

            if (canBuy) {
                steps.push({
                    element: '[data-tour="nav-Requests"]',
                    popover: {
                        title: 'Mis Solicitudes',
                        description:
                            'Publica lo que necesita tu empresa y compara cotizaciones de múltiples proveedores.',
                        side: 'right',
                        align: 'center',
                    },
                });
            }

            steps.push(
                {
                    element: '[data-tour="nav-Configuracion"]',
                    popover: {
                        title: 'Configuración de tu Empresa',
                        description:
                            'Completa tu perfil, datos fiscales, teléfono principal y verificación para aumentar tu confianza.',
                        side: 'right',
                        align: 'center',
                    },
                },
                {
                    element: '[data-tour="tutorial-menu-button"]',
                    popover: {
                        title: 'Repite cualquier tutorial cuando quieras',
                        description:
                            'Desde este botón podrás retomar tutoriales pausados o repetir cualquier guía las veces que necesites.',
                        side: 'bottom',
                        align: 'end',
                    },
                }
            );

            return steps;
        }

        case ONBOARDING_MODULES.SETTINGS_PROFILE:
            return [
                {
                    popover: {
                        title: 'Completa el perfil de tu empresa',
                        description:
                            'Un perfil completo aumenta tu visibilidad y tu puntuación de confianza en Bitobbu.',
                        side: 'over',
                        align: 'center',
                    },
                },
                {
                    element: '[data-tour="settings-tabs"]',
                    popover: {
                        title: 'Secciones de tu perfil',
                        description:
                            'Navega por Empresa, Ubicación, Contacto, Comercial y Verificación para completar tu información.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    element: '[data-tour="settings-save-btn"]',
                    popover: {
                        title: 'Guarda tus cambios',
                        description:
                            'Recuerda presionar Guardar al finalizar cada sección para actualizar tu perfil al instante.',
                        side: 'top',
                        align: 'end',
                    },
                },
            ];

        case ONBOARDING_MODULES.VITRINA_PRODUCTS:
            return [
                {
                    popover: {
                        title: 'Gestiona tus productos en Mi Vitrina',
                        description:
                            'Te mostramos cómo publicar, editar precios por volumen, fotos y subcategorías de tus productos.',
                        side: 'over',
                        align: 'center',
                    },
                },
                {
                    element: '[data-tour="vitrina-trust-card"]',
                    popover: {
                        title: 'Nivel de confianza de tu vitrina',
                        description:
                            'Mientras más completa esté tu información comercial y de contacto, más confianza generarás ante compradores.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    element: '[data-tour="vitrina-add-product-btn"]',
                    popover: {
                        title: 'Agregar un nuevo producto',
                        description:
                            'Haz clic aquí para cargar nombre, categoría, subcategoría, fotos, unidad, MOQ y precios por volumen.',
                        side: 'bottom',
                        align: 'end',
                    },
                },
                {
                    element: '[data-tour="vitrina-products-grid"]',
                    popover: {
                        title: 'Edita y actualiza tus productos',
                        description:
                            'Sobre cada producto publicado puedes editar sus datos, actualizar precios, cambiar imágenes o eliminarlo cuando lo necesites.',
                        side: 'top',
                        align: 'center',
                    },
                },
            ];

        case ONBOARDING_MODULES.BUYER_MARKETPLACE:
            return [
                {
                    popover: {
                        title: 'Explora el Marketplace B2B',
                        description:
                            'Encuentra productos mayoristas, compara proveedores verificados y envía solicitudes de cotización.',
                        side: 'over',
                        align: 'center',
                    },
                },
                {
                    element: '[data-tour="marketplace-search"]',
                    popover: {
                        title: 'Busca y filtra por categoría',
                        description:
                            'Usa el buscador y los filtros por categoría, subcategoría y ubicación para encontrar exactamente lo que buscas.',
                        side: 'bottom',
                        align: 'center',
                    },
                },
                {
                    element: '[data-tour="marketplace-new-request-btn"]',
                    popover: {
                        title: '¿No encuentras lo que buscas? Crea una solicitud',
                        description:
                            'Publica una solicitud de cotización y recibe ofertas directas de proveedores compatibles.',
                        side: 'bottom',
                        align: 'end',
                    },
                },
            ];

        default:
            return [];
    }
}

/**
 * Minimal 2-step quick-start tour for first-time RFQ creation (Ticket #60).
 */
export function getRfqQuickStartSteps() {
    return [
        {
            element: '[data-tour="rfq-product-input"]',
            popover: {
                title: '¿Qué necesitas cotizar?',
                description:
                    'Indica el producto o insumo, su categoría, la cantidad y el estado de entrega. Los demás detalles son opcionales.',
                side: 'bottom',
                align: 'start',
            },
        },
        {
            element: '[data-tour="rfq-submit-btn"]',
            popover: {
                title: 'Publica tu cotización',
                description:
                    'Al pulsar aquí enviaremos tu solicitud a proveedores compatibles para que recibas ofertas rápido.',
                side: 'top',
                align: 'end',
            },
        },
    ];
}

/**
 * Filters steps so any DOM element not currently present in the viewport/DOM is skipped cleanly.
 */
export function resolveAvailableSteps(rawSteps) {
    if (typeof document === 'undefined') return rawSteps;
    return rawSteps.filter((step) => !step.element || Boolean(document.querySelector(step.element)));
}
