/**
 * Builds the `offer` passed in router state to /Requests/new so the RFQ is sent
 * directly to the supplier that owns the product (see useRequestForm `directOffer`).
 */
export function buildDirectOffer(product, tradeName) {
    return {
        id: product.id,
        name: product.name,
        company_id: product.company_id,
        category_id: product.category_id,
        category: product.category,
        subcategory_id: product.subcategory_id,
        subcategory: product.subcategory,
        unit_id: product.unit_id,
        unit_of_measure: product.unit_of_measure,
        moq: product.moq,
        base_price_usd: product.base_price_usd,
        pricing_tiers: product.pricing_tiers || [],
        trade_name: tradeName,
    };
}

function defaultFindById(options = [], id) {
    if (id == null || id === '') return '';
    return options.find((opt) => Number(opt.id) === Number(id))?.value || '';
}

function defaultFindByLabel(options = [], label) {
    const target = String(label || '').trim().toLowerCase();
    if (!target) return '';
    return options.find((opt) => {
        const candidates = [
            opt.label,
            opt.raw?.name,
            opt.raw?.abbreviation,
            opt.raw?.name_en,
        ];
        return candidates.some((c) => String(c || '').trim().toLowerCase() === target);
    })?.value || '';
}

/**
 * Resolves prefilled ProductRequestForm fields from a directOffer, matching
 * category, subcategory, and unit first by ID and falling back to label.
 */
export function resolveDirectOfferPrefill(
    directOffer,
    prevForm = {},
    {
        categoryOptions = [],
        subcategoryOptions = [],
        unitOptions = [],
        findById = defaultFindById,
        findByLabel = defaultFindByLabel,
    } = {}
) {
    if (!directOffer) return prevForm;

    const categoryId =
        findById(categoryOptions, directOffer.category_id) ||
        findByLabel(categoryOptions, directOffer.category) ||
        prevForm.category_id ||
        '';

    const subcategoryId =
        findById(subcategoryOptions, directOffer.subcategory_id) ||
        findByLabel(subcategoryOptions, directOffer.subcategory) ||
        prevForm.subcategory_id ||
        '';

    const unitId =
        findById(unitOptions, directOffer.unit_id) ||
        findByLabel(unitOptions, directOffer.unit_of_measure) ||
        prevForm.unit_id ||
        '';

    const moqQuantity =
        directOffer.moq != null && directOffer.moq !== ''
            ? String(directOffer.moq)
            : '';

    return {
        ...prevForm,
        product_service: directOffer.name || prevForm.product_service || '',
        category_id: categoryId,
        subcategory_id: subcategoryId,
        unit_id: unitId,
        quantity: prevForm.quantity || moqQuantity,
    };
}
