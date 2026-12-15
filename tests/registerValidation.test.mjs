import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    REGISTER_DRAFT_STORAGE_KEY,
    validateRegisterPassword,
    validateStep2,
    validateStep3,
    isNetworkConnectionError,
    saveRegisterDraft,
    loadRegisterDraft,
    clearRegisterDraft,
} from '../src/features/auth/utils/registerValidation.js';

function createMemoryStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k),
    };
}

describe('registerValidation utilities (Ticket #65)', () => {
    test('validateRegisterPassword accepts simple 8+ char + 1 number AND passwords with special chars', () => {
        assert.equal(validateRegisterPassword('').valid, false);
        assert.equal(validateRegisterPassword('corto1').valid, false);
        assert.equal(validateRegisterPassword('sinnumeros').valid, false);

        // Simple mobile-friendly password
        const simple = validateRegisterPassword('bitobbu1');
        assert.equal(simple.valid, true);
        assert.equal(simple.minLength, true);
        assert.equal(simple.hasNumber, true);

        // Retro-compatible complex password with special characters & uppercase
        const complex = validateRegisterPassword('MiEmpresa#2026!@$%*?&._-');
        assert.equal(complex.valid, true);
    });

    test('validateStep2 validates separate first_name and last_name plus company, sector, state, and +58 phone', () => {
        const emptyResult = validateStep2({});
        assert.equal(emptyResult.valid, false);
        assert.equal(emptyResult.firstErrorField, 'first_name');
        assert.ok(emptyResult.errors.first_name);
        assert.ok(emptyResult.errors.last_name);
        assert.ok(emptyResult.errors.trade_name);
        assert.ok(emptyResult.errors.sector_id);
        assert.ok(emptyResult.errors.state_id);
        assert.ok(emptyResult.errors.phone_number);

        const validResult = validateStep2({
            first_name: 'Carlos',
            last_name: 'Galeano',
            trade_name: 'Distribuidora El Sol',
            sector_id: '3',
            state_id: '14',
            phone_number: '04141234567',
        });
        assert.equal(validResult.valid, true);
        assert.equal(validResult.firstErrorField, null);
        assert.deepEqual(validResult.errors, {});
    });

    test('validateStep3 validates email and simplified password without confirm_password', () => {
        const invalidEmail = validateStep3({ email: 'correo-invalido', password: 'password1' });
        assert.equal(invalidEmail.valid, false);
        assert.equal(invalidEmail.firstErrorField, 'email');

        const invalidPwd = validateStep3({ email: 'carlos@empresa.com', password: 'abcdefgh' });
        assert.equal(invalidPwd.valid, false);
        assert.equal(invalidPwd.firstErrorField, 'password');

        const ok = validateStep3({ email: 'carlos@empresa.com', password: 'empresa8' });
        assert.equal(ok.valid, true);
        assert.equal(ok.firstErrorField, null);
    });

    test('isNetworkConnectionError distinguishes offline/network errors from HTTP API responses', () => {
        assert.equal(isNetworkConnectionError({ code: 'ERR_NETWORK', message: 'Network Error' }), true);
        assert.equal(isNetworkConnectionError({ request: {} }), true);
        assert.equal(
            isNetworkConnectionError({ response: { status: 409, data: { message: 'User exists' } } }),
            false
        );
    });

    test('saveRegisterDraft / loadRegisterDraft / clearRegisterDraft persist progress without password', () => {
        const storage = createMemoryStorage();

        saveRegisterDraft(
            {
                step: 3,
                form: {
                    roleType: 'buyer_only',
                    first_name: 'Carlos',
                    last_name: 'Pérez',
                    trade_name: 'Inversiones CP',
                    sector_id: '2',
                    state_id: '5',
                    phone_number: '04141234567',
                    email: 'carlos@cp.com',
                    password: 'SuperSecret123!',
                },
            },
            storage
        );

        const rawJson = storage.getItem(REGISTER_DRAFT_STORAGE_KEY);
        assert.ok(!rawJson.includes('SuperSecret123!'));

        const loaded = loadRegisterDraft(storage);
        assert.equal(loaded.step, 3);
        assert.equal(loaded.form.first_name, 'Carlos');
        assert.equal(loaded.form.last_name, 'Pérez');
        assert.equal(loaded.form.email, 'carlos@cp.com');
        assert.equal(loaded.form.password, undefined);

        clearRegisterDraft(storage);
        assert.equal(loadRegisterDraft(storage), null);
    });
});

