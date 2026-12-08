/**
 * Validates volume pricing tiers to ensure ascending, non-overlapping quantity ranges.
 *
 * Rules per non-empty tier:
 * 1. `min_quantity` must be a positive integer (>= 1).
 * 2. If `max_quantity` is provided, it must be an integer >= `min_quantity`.
 * 3. `price_usd` must be a valid number > 0.
 * 4. If a previous tier is open-ended (no `max_quantity`), no subsequent tier can follow it.
 * 5. Each tier's `min_quantity` must be strictly greater than the previous tier's `max_quantity`
 *    (e.g., 10-20 followed by 21-35).
 */
export function validatePricingTiers(tiers = [], { strict = true } = {}) {
    const errorsByIndex = {};
    let firstError = null;
    let prevMax = null;
    let prevIndex = null;

    const setError = (idx, message) => {
        if (!errorsByIndex[idx]) {
            errorsByIndex[idx] = message;
        }
        if (!firstError) {
            firstError = message;
        }
    };

    tiers.forEach((tier, idx) => {
        const rawMin = String(tier?.min_quantity ?? '').trim();
        const rawMax = String(tier?.max_quantity ?? '').trim();
        const rawPrice = String(tier?.price_usd ?? '').trim();

        const isCompletelyEmpty = !rawMin && !rawMax && !rawPrice;
        if (isCompletelyEmpty) return;

        const min = Number(rawMin);
        const hasMax = rawMax !== '';
        const max = hasMax ? Number(rawMax) : null;
        const hasPrice = rawPrice !== '';
        const price = Number(rawPrice);

        // 1. Validate min_quantity first
        if (!rawMin || !Number.isInteger(min) || min < 1) {
            setError(idx, `Rango #${idx + 1}: la cantidad mínima debe ser un número entero mayor o igual a 1.`);
            return;
        }

        // 2. Validate ascending / non-overlapping against previous tier immediately (before checking price)
        if (prevIndex !== null) {
            if (prevMax === null) {
                setError(
                    idx,
                    `Define una cantidad máxima en el Rango #${prevIndex + 1} antes de continuar con el Rango #${idx + 1}.`
                );
                return;
            }
            if (min <= prevMax) {
                setError(
                    idx,
                    `Rango #${idx + 1}: debe iniciar desde ${prevMax + 1} unidades o más para no solaparse con el Rango #${prevIndex + 1}.`
                );
                return;
            }
        }

        // 3. Validate max_quantity
        if (hasMax && (!Number.isInteger(max) || max < min)) {
            setError(
                idx,
                `Rango #${idx + 1}: la cantidad máxima debe ser un entero mayor o igual a ${min}.`
            );
            return;
        }

        // 4. Validate price_usd (in live mode, only complain if user typed an invalid price; in strict mode, require it)
        if (hasPrice && (Number.isNaN(price) || price <= 0)) {
            setError(idx, `Rango #${idx + 1}: ingresa un precio unitario válido mayor a 0.`);
            return;
        }
        if (strict && !hasPrice) {
            setError(idx, `Rango #${idx + 1}: ingresa un precio unitario válido mayor a 0.`);
            return;
        }

        prevMax = max;
        prevIndex = idx;
    });

    return {
        valid: !firstError,
        firstError,
        errorsByIndex,
    };
}

/**
 * Returns the suggested next `min_quantity` based on the last tier's `max_quantity`.
 */
export function getNextTierMinQuantity(tiers = []) {
    if (!tiers.length) return '';
    const last = tiers[tiers.length - 1];
    const lastMax = Number(last?.max_quantity);
    if (Number.isInteger(lastMax) && lastMax >= 1) {
        return String(lastMax + 1);
    }
    return '';
}

