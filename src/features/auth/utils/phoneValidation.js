export const DEFAULT_AREA_CODE = '+58';

/**
 * Normalizes a phone/country area code (e.g. "58" -> "+58", "+58" -> "+58").
 */
export function normalizeAreaCode(raw) {
    if (raw == null) return '';
    const trimmed = String(raw).trim().replace(/\s+/g, '');
    if (!trimmed) return '';
    if (trimmed.startsWith('+')) {
        const digits = trimmed.slice(1).replace(/\D/g, '');
        return digits ? `+${digits}` : '';
    }
    const digits = trimmed.replace(/\D/g, '');
    if (!digits) return '';
    // Keep national area codes starting with 0 as-is (e.g. "0412"), prefix international codes with '+'
    return digits.startsWith('0') ? digits : `+${digits}`;
}

/**
 * Keeps only numeric digits up to 15 characters for phone_number input.
 */
export function sanitizePhoneDigits(raw) {
    if (raw == null) return '';
    return String(raw).replace(/\D/g, '').slice(0, 15);
}

/**
 * Builds deduplicated Select options for area/country phone codes from metadata countries,
 * always guaranteeing +58 (Venezuela) is available.
 */
export function buildAreaCodeOptions(countries = []) {
    const seen = new Set();
    const options = [];

    if (Array.isArray(countries)) {
        for (const country of countries) {
            if (!country?.phone_code) continue;
            const code = normalizeAreaCode(country.phone_code);
            if (!code || seen.has(code)) continue;
            seen.add(code);
            const iso = country.iso_code ? String(country.iso_code).trim().toUpperCase() : '';
            options.push({
                value: code,
                label: iso ? `${iso} (${code})` : code,
            });
        }
    }

    if (!seen.has(DEFAULT_AREA_CODE)) {
        options.unshift({
            value: DEFAULT_AREA_CODE,
            label: `VE (${DEFAULT_AREA_CODE})`,
        });
    }

    return options;
}

/**
 * Validates area_code and phone_number for Step 2 of user registration.
 */
export function validateRegistrationPhone(areaCode, phoneNumber) {
    const normalizedArea = normalizeAreaCode(areaCode);
    const cleanPhone = sanitizePhoneDigits(phoneNumber);

    if (!normalizedArea || !/^\+?\d{1,6}$/.test(normalizedArea)) {
        return {
            valid: false,
            error: 'Por favor selecciona o ingresa un código de área válido.',
            area_code: normalizedArea,
            phone_number: cleanPhone,
        };
    }

    if (!cleanPhone) {
        return {
            valid: false,
            error: 'Por favor ingresa el número de teléfono de contacto.',
            area_code: normalizedArea,
            phone_number: cleanPhone,
        };
    }

    if (cleanPhone.length < 7 || cleanPhone.length > 15) {
        return {
            valid: false,
            error: 'El número de teléfono debe tener entre 7 y 15 dígitos.',
            area_code: normalizedArea,
            phone_number: cleanPhone,
        };
    }

    return {
        valid: true,
        area_code: normalizedArea,
        phone_number: cleanPhone,
    };
}

