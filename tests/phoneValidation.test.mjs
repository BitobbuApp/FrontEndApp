import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    DEFAULT_AREA_CODE,
    normalizeAreaCode,
    sanitizePhoneDigits,
    buildAreaCodeOptions,
    validateRegistrationPhone,
} from '../src/features/auth/utils/phoneValidation.js';

describe('phoneValidation utilities (RegisterWizard Step 2)', () => {
    test('normalizeAreaCode formats international and local area codes consistently', () => {
        assert.equal(normalizeAreaCode('+58'), '+58');
        assert.equal(normalizeAreaCode('58'), '+58');
        assert.equal(normalizeAreaCode(' + 58 '), '+58');
        assert.equal(normalizeAreaCode('0412'), '0412');
        assert.equal(normalizeAreaCode(''), '');
        assert.equal(normalizeAreaCode(null), '');
    });

    test('sanitizePhoneDigits strips non-numeric characters and caps at 15 digits', () => {
        assert.equal(sanitizePhoneDigits('(412) 123-4567'), '4121234567');
        assert.equal(sanitizePhoneDigits('12345678901234567890'), '123456789012345');
        assert.equal(sanitizePhoneDigits('abc'), '');
    });

    test('buildAreaCodeOptions builds deduplicated options and always includes +58', () => {
        const fallback = buildAreaCodeOptions([]);
        assert.deepEqual(fallback, [{ value: DEFAULT_AREA_CODE, label: 'VE (+58)' }]);

        const fromCountries = buildAreaCodeOptions([
            { id: 1, iso_code: 'VE', phone_code: '58' },
            { id: 2, iso_code: 'CO', phone_code: '+57' },
            { id: 3, iso_code: 'VE', phone_code: '+58' },
        ]);
        assert.deepEqual(fromCountries, [
            { value: '+58', label: 'VE (+58)' },
            { value: '+57', label: 'CO (+57)' },
        ]);
    });

    test('validateRegistrationPhone enforces valid area_code and 7-15 digit phone_number', () => {
        const missingPhone = validateRegistrationPhone('+58', '');
        assert.equal(missingPhone.valid, false);
        assert.match(missingPhone.error, /número de teléfono/i);

        const shortPhone = validateRegistrationPhone('+58', '12345');
        assert.equal(shortPhone.valid, false);
        assert.match(shortPhone.error, /entre 7 y 15 dígitos/i);

        const missingArea = validateRegistrationPhone('', '4121234567');
        assert.equal(missingArea.valid, false);
        assert.match(missingArea.error, /código de área/i);

        const valid = validateRegistrationPhone('58', '412-123 4567');
        assert.deepEqual(valid, {
            valid: true,
            area_code: '+58',
            phone_number: '4121234567',
        });
    });
});

