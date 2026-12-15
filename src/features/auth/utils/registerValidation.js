import { DEFAULT_AREA_CODE, validateRegistrationPhone } from './phoneValidation.js';

export const REGISTER_DRAFT_STORAGE_KEY = 'bitobbu_register_draft_v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const VALID_ROLES = new Set(['buyer_only', 'seller_only', 'both']);

const DRAFT_FORM_FIELDS = [
    'roleType',
    'first_name',
    'last_name',
    'trade_name',
    'sector_id',
    'state_id',
    'phone_number',
    'email',
];

/**
 * Simplified registration password validation (Ticket #65):
 * - Minimum 8 characters
 * - At least 1 numeric digit
 * - Fully retro-compatible: allows uppercase, lowercase, spaces, and any special character.
 */
export function validateRegisterPassword(password) {
    const value = typeof password === 'string' ? password : '';
    const minLength = value.length >= 8;
    const hasNumber = /\d/.test(value);
    const valid = minLength && hasNumber;

    let error = '';
    if (!value) {
        error = 'Por favor ingresa una contraseña.';
    } else if (!minLength && !hasNumber) {
        error = 'La contraseña debe tener mínimo 8 caracteres y al menos 1 número.';
    } else if (!minLength) {
        error = 'La contraseña debe tener mínimo 8 caracteres.';
    } else if (!hasNumber) {
        error = 'La contraseña debe incluir al menos 1 número.';
    }

    return {
        valid,
        minLength,
        hasNumber,
        error,
    };
}

/**
 * Field-level validation for Step 2 (Business & contact details).
 * Keeps first_name and last_name separate to match BackendApp register.dto.ts.
 */
export function validateStep2(form = {}) {
    const errors = {};
    const orderedFields = [
        'first_name',
        'last_name',
        'trade_name',
        'sector_id',
        'state_id',
        'phone_number',
    ];

    const firstName = String(form.first_name ?? '').trim();
    if (!firstName) {
        errors.first_name = 'Ingresa tu nombre.';
    } else if (firstName.length < 2) {
        errors.first_name = 'El nombre debe tener al menos 2 caracteres.';
    } else if (firstName.length > 50) {
        errors.first_name = 'El nombre no puede superar 50 caracteres.';
    }

    const lastName = String(form.last_name ?? '').trim();
    if (!lastName) {
        errors.last_name = 'Ingresa tu apellido.';
    } else if (lastName.length < 2) {
        errors.last_name = 'El apellido debe tener al menos 2 caracteres.';
    } else if (lastName.length > 50) {
        errors.last_name = 'El apellido no puede superar 50 caracteres.';
    }

    const tradeName = String(form.trade_name ?? '').trim();
    if (!tradeName) {
        errors.trade_name = 'Ingresa el nombre de tu empresa.';
    } else if (tradeName.length < 2) {
        errors.trade_name = 'El nombre de la empresa debe tener al menos 2 caracteres.';
    } else if (tradeName.length > 200) {
        errors.trade_name = 'El nombre de la empresa es demasiado largo.';
    }

    if (!String(form.sector_id ?? '').trim()) {
        errors.sector_id = 'Selecciona el sector principal de tu empresa.';
    }

    if (!String(form.state_id ?? '').trim()) {
        errors.state_id = 'Selecciona el estado donde opera tu empresa.';
    }

    const phoneCheck = validateRegistrationPhone(DEFAULT_AREA_CODE, form.phone_number);
    if (!phoneCheck.valid) {
        errors.phone_number = phoneCheck.error;
    }

    const firstErrorField = orderedFields.find((field) => Boolean(errors[field])) || null;

    return {
        valid: firstErrorField === null,
        errors,
        firstErrorField,
    };
}

/**
 * Field-level validation for Step 3 (Account access: email + password).
 */
export function validateStep3(form = {}) {
    const errors = {};
    const orderedFields = ['email', 'password'];

    const email = String(form.email ?? '').trim();
    if (!email) {
        errors.email = 'Ingresa tu correo electrónico.';
    } else if (!EMAIL_REGEX.test(email)) {
        errors.email = 'Ingresa un correo electrónico válido (ej. tu@empresa.com).';
    }

    const pwdCheck = validateRegisterPassword(form.password);
    if (!pwdCheck.valid) {
        errors.password = pwdCheck.error;
    }

    const firstErrorField = orderedFields.find((field) => Boolean(errors[field])) || null;

    return {
        valid: firstErrorField === null,
        errors,
        firstErrorField,
    };
}

/**
 * Detects offline / network-level request failures (as opposed to HTTP 4xx/5xx responses).
 */
export function isNetworkConnectionError(err) {
    if (!err || typeof err !== 'object') return false;
    if (err.response) return false;
    if (err.code === 'ERR_NETWORK' || err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
        return true;
    }
    if (err.request) return true;
    const msg = String(err.message || '');
    return /network error|failed to fetch|load failed|no se pudo conectar/i.test(msg);
}

function getDefaultStorage() {
    try {
        return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
    } catch {
        return null;
    }
}

/**
 * Persists registration draft to localStorage while explicitly stripping `password`.
 */
export function saveRegisterDraft({ step = 1, form = {} } = {}, storage = getDefaultStorage()) {
    if (!storage) return;
    try {
        const safeForm = {};
        for (const key of DRAFT_FORM_FIELDS) {
            safeForm[key] = typeof form[key] === 'string' ? form[key] : '';
        }
        const safeStep = [1, 2, 3].includes(Number(step)) ? Number(step) : 1;
        storage.setItem(
            REGISTER_DRAFT_STORAGE_KEY,
            JSON.stringify({
                step: safeStep,
                form: safeForm,
                updatedAt: Date.now(),
            })
        );
    } catch {
        // Ignore quota / private browsing errors
    }
}

/**
 * Loads saved registration draft from localStorage, falling back safely if missing or corrupt.
 */
export function loadRegisterDraft(storage = getDefaultStorage()) {
    if (!storage) return null;
    try {
        const raw = storage.getItem(REGISTER_DRAFT_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || typeof parsed.form !== 'object') {
            return null;
        }
        const restoredForm = {};
        for (const key of DRAFT_FORM_FIELDS) {
            restoredForm[key] = typeof parsed.form[key] === 'string' ? parsed.form[key] : '';
        }
        if (restoredForm.roleType && !VALID_ROLES.has(restoredForm.roleType)) {
            restoredForm.roleType = '';
        }
        let restoredStep = [1, 2, 3].includes(Number(parsed.step)) ? Number(parsed.step) : 1;
        if (restoredStep > 1 && !restoredForm.roleType) {
            restoredStep = 1;
        }
        return {
            step: restoredStep,
            form: restoredForm,
        };
    } catch {
        return null;
    }
}

/**
 * Removes registration draft from localStorage once signup succeeds.
 */
export function clearRegisterDraft(storage = getDefaultStorage()) {
    if (!storage) return;
    try {
        storage.removeItem(REGISTER_DRAFT_STORAGE_KEY);
    } catch {
        // Ignore storage errors
    }
}

