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
                    id: 'settings-welcome',
                    popover: {
                        title: 'Completa el perfil de tu empresa paso a paso',
                        description:
                            'Te guiaremos por los campos críticos de Empresa, Ubicación, Contacto y Comercial para que guardes tu perfil y luego te recordaremos subir tus documentos de verificación. Puedes saltar en cualquier momento.',
                        side: 'over',
                        align: 'center',
                    },
                },
                {
                    id: 'company-logo',
                    tab: 'empresa',
                    element: '[data-tour="field-company-logo"]',
                    popover: {
                        title: '1. Sube el logo de tu empresa',
                        description:
                            'Tu logo aparece en tu perfil público, cotizaciones y vitrina. Haz clic en "Cambiar logo" para cargarlo ahora o continúa al siguiente paso.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    id: 'company-core',
                    tab: 'empresa',
                    element: '[data-tour="field-company-core"]',
                    popover: {
                        title: '2. Datos legales, RIF y Sector',
                        description:
                            'Completa o verifica tu Nombre comercial, Nombre legal, RIF y Sector principal. Puedes escribir directamente aquí antes de avanzar.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    id: 'company-bio',
                    tab: 'empresa',
                    element: '[data-tour="field-company-bio"]',
                    popover: {
                        title: '3. Descripción de tu empresa',
                        description:
                            'Resume qué productos o servicios ofrece o busca tu empresa. Esta descripción genera confianza en tu perfil público.',
                        side: 'top',
                        align: 'start',
                    },
                },
                {
                    id: 'location-address',
                    tab: 'ubicacion',
                    element: '[data-tour="field-location-address"]',
                    popover: {
                        title: '4. Dirección fiscal y ubicación',
                        description:
                            'Indica tu dirección fiscal, estado y ciudad para que compradores y proveedores conozcan dónde operas.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    id: 'contact-main',
                    tab: 'contacto',
                    element: '[data-tour="field-contact-main"]',
                    popover: {
                        title: '5. Contacto principal y WhatsApp',
                        description:
                            'Agrega la persona encargada, cargo, teléfono principal, WhatsApp y correo corporativo para recibir propuestas y comunicarte rápido.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    id: 'commercial-categories',
                    tab: 'comercial',
                    element: '[data-tour="field-commercial-categories"]',
                    popover: {
                        title: '6. Categorías, subcategorías y perfil comercial',
                        description:
                            'Selecciona tus categorías y subcategorías de interés, tamaño de empresa y volumen mensual para recibir oportunidades relevantes.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    id: 'commercial-payments',
                    tab: 'comercial',
                    element: '[data-tour="field-commercial-payments"]',
                    popover: {
                        title: '7. Confianza y métodos de pago',
                        description:
                            'Indica si eres agente de retención, si trabajas con crédito y marca los métodos de pago que aceptas.',
                        side: 'top',
                        align: 'start',
                    },
                },
                {
                    id: 'settings-save',
                    tab: 'comercial',
                    element: '[data-tour="settings-save-btn"]',
                    popover: {
                        title: '8. ¡Guarda tu información!',
                        description:
                            'Haz clic en "Guardar cambios" para registrar todo lo que completaste en Empresa, Ubicación, Contacto y Comercial. Al guardar te mostraremos el último recordatorio.',
                        side: 'top',
                        align: 'end',
                    },
                },
                {
                    id: 'verification-reminder',
                    tab: 'verificacion',
                    element: '[data-tour="verification-docs"]',
                    popover: {
                        title: 'Recordatorio: Verifica tu empresa',
                        description:
                            '¡Excelente trabajo! Cuando tengas a la mano tu RIF, cédula del representante y fotos del local, súbelos aquí para obtener el sello verificado y destacar en Bitobbu. Puedes hacerlo ahora o luego desde "Primeros pasos".',
                        side: 'top',
                        align: 'start',
                    },
                },
            ];

        case ONBOARDING_MODULES.VITRINA_PRODUCTS:
            return [
                {
                    id: 'vitrina-welcome',
                    popover: {
                        title: 'Publica tus productos en Mi Vitrina',
                        description:
                            'Te guiaremos campo por campo para agregar un producto y publicarlo en el Marketplace de Bitobbu. Puedes saltar en cualquier momento.',
                        side: 'over',
                        align: 'center',
                    },
                },
                {
                    id: 'vitrina-add-btn',
                    element: '[data-tour="vitrina-add-product-btn"]',
                    popover: {
                        title: 'Agregar un nuevo producto',
                        description:
                            'Desde este botón abres el formulario de publicación. Pulsa "Siguiente →" para abrirlo ahora y completar los campos paso a paso.',
                        side: 'bottom',
                        align: 'end',
                    },
                },
                {
                    id: 'product-photos',
                    modal: 'add-product',
                    element: '[data-tour="product-field-photos"]',
                    popover: {
                        title: '1. Sube fotos del producto',
                        description:
                            'Carga entre 1 y 4 imágenes claras (JPG, PNG o WEBP). Una buena foto aumenta los clics y cotizaciones en el Marketplace.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    id: 'product-name-category',
                    modal: 'add-product',
                    element: '[data-tour="product-field-name-category"]',
                    popover: {
                        title: '2. Nombre, Categoría y Subcategoría',
                        description:
                            'Escribe un nombre descriptivo y elige su categoría y subcategoría para que los compradores encuentren tu producto fácilmente.',
                        side: 'bottom',
                        align: 'start',
                    },
                },
                {
                    id: 'product-pricing',
                    modal: 'add-product',
                    element: '[data-tour="product-field-pricing"]',
                    popover: {
                        title: '3. Precio, Unidad, MOQ y Disponibilidad',
                        description:
                            'Define el precio unitario referencial en USD, la unidad de medida, la cantidad mínima de pedido (MOQ) y tu disponibilidad.',
                        side: 'top',
                        align: 'start',
                    },
                },
                {
                    id: 'product-tiers',
                    modal: 'add-product',
                    element: '[data-tour="product-field-tiers"]',
                    popover: {
                        title: '4. Precios por volumen (Opcional)',
                        description:
                            'Si ofreces descuentos al mayor por rangos de cantidad, agrégalos aquí para atraer compras más grandes.',
                        side: 'top',
                        align: 'start',
                    },
                },
                {
                    id: 'product-description',
                    modal: 'add-product',
                    element: '[data-tour="product-field-description"]',
                    popover: {
                        title: '5. Descripción detallada',
                        description:
                            'Incluye marca, presentación, empaque, tiempos de entrega o especificaciones clave del producto.',
                        side: 'top',
                        align: 'start',
                    },
                },
                {
                    id: 'product-submit',
                    modal: 'add-product',
                    element: '[data-tour="product-submit-btn"]',
                    popover: {
                        title: '6. ¡Publica tu producto en el Marketplace!',
                        description:
                            'Haz clic en "Agregar Producto" para guardarlo y mostrarlo en tu vitrina y en el Marketplace de Bitobbu.',
                        side: 'top',
                        align: 'end',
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
 * Steps declaring `tab` or `modal` are preserved because their target element mounts dynamically.
 */
export function resolveAvailableSteps(rawSteps) {
    if (typeof document === 'undefined') return rawSteps;
    return rawSteps.filter(
        (step) => !step.element || Boolean(step.tab) || Boolean(step.modal) || Boolean(document.querySelector(step.element))
    );
}
