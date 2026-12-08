import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    validatePricingTiers,
    getNextTierMinQuantity,
} from '../src/features/profile/utils/pricingTiersValidation.js';

describe('pricingTiersValidation utilities', () => {
    test('accepts strictly ascending non-overlapping ranges', () => {
        const result = validatePricingTiers([
            { min_quantity: '10', max_quantity: '20', price_usd: '14' },
            { min_quantity: '21', max_quantity: '35', price_usd: '12' },
            { min_quantity: '36', max_quantity: '', price_usd: '10.5' },
        ]);
        assert.equal(result.valid, true);
        assert.equal(result.firstError, null);
    });

    test('rejects overlapping or repeated quantities from previous range even before price is filled', () => {
        const result = validatePricingTiers(
            [
                { min_quantity: '10', max_quantity: '20', price_usd: '14' },
                { min_quantity: '18', max_quantity: '30', price_usd: '' },
            ],
            { strict: false }
        );
        assert.equal(result.valid, false);
        assert.match(result.errorsByIndex[1], /21/);
    });

    test('rejects adding another tier after an open-ended tier', () => {
        const result = validatePricingTiers([
            { min_quantity: '10', max_quantity: '', price_usd: '14' },
            { min_quantity: '25', max_quantity: '50', price_usd: '12' },
        ]);
        assert.equal(result.valid, false);
        assert.match(result.errorsByIndex[1], /cantidad máxima en el Rango #1/i);
    });

    test('rejects max_quantity smaller than min_quantity', () => {
        const result = validatePricingTiers([
            { min_quantity: '20', max_quantity: '10', price_usd: '14' },
        ]);
        assert.equal(result.valid, false);
        assert.match(result.errorsByIndex[0], /mayor o igual a 20/i);
    });

    test('getNextTierMinQuantity suggests last max + 1', () => {
        assert.equal(
            getNextTierMinQuantity([{ min_quantity: '10', max_quantity: '20', price_usd: '14' }]),
            '21'
        );
        assert.equal(
            getNextTierMinQuantity([{ min_quantity: '10', max_quantity: '', price_usd: '14' }]),
            ''
        );
    });
});

