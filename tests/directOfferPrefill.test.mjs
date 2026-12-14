import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    buildDirectOffer,
    resolveDirectOfferPrefill,
} from '../src/features/marketplace/utils/directOffer.js';

describe('directOffer prefill & inheritance (Ticket #61 / #57)', () => {
    const categoryOptions = [
        { id: 3, value: '3', label: 'Mobiliario', raw: { name: 'Mobiliario' } },
        { id: 7, value: '7', label: 'IT', raw: { name: 'IT' } },
    ];
    const subcategoryOptions = [
        { id: 21, value: '21', label: 'Sillas de oficina', raw: { name: 'Sillas de oficina' } },
    ];
    const unitOptions = [
        { id: 1, value: '1', label: 'Unidad', raw: { name: 'Unidad', abbreviation: 'u' } },
        { id: 4, value: '4', label: 'Cajas', raw: { name: 'Cajas', abbreviation: 'cj' } },
    ];

    test('buildDirectOffer preserves category, subcategory, unit, and moq metadata', () => {
        const offer = buildDirectOffer(
            {
                id: 'prod-1',
                name: 'Silla ergonómica ejecutiva',
                company_id: 'comp-1',
                category_id: 3,
                category: 'Mobiliario',
                subcategory_id: 21,
                subcategory: 'Sillas de oficina',
                unit_id: 1,
                unit_of_measure: 'Unidad',
                moq: 5,
                base_price_usd: 110,
                pricing_tiers: [],
            },
            'Muebles C.A.'
        );

        assert.equal(offer.name, 'Silla ergonómica ejecutiva');
        assert.equal(offer.category_id, 3);
        assert.equal(offer.category, 'Mobiliario');
        assert.equal(offer.subcategory_id, 21);
        assert.equal(offer.subcategory, 'Sillas de oficina');
        assert.equal(offer.unit_id, 1);
        assert.equal(offer.unit_of_measure, 'Unidad');
        assert.equal(offer.moq, 5);
        assert.equal(offer.trade_name, 'Muebles C.A.');
    });

    test('resolveDirectOfferPrefill resolves IDs directly and falls back to labels when IDs are absent', () => {
        const byId = resolveDirectOfferPrefill(
            {
                name: 'Silla ergonómica ejecutiva',
                category_id: 3,
                subcategory_id: 21,
                unit_id: 1,
                moq: 5,
            },
            { product_service: '', category_id: '', subcategory_id: '', unit_id: '', quantity: '' },
            { categoryOptions, subcategoryOptions, unitOptions }
        );

        assert.deepEqual(byId, {
            product_service: 'Silla ergonómica ejecutiva',
            category_id: '3',
            subcategory_id: '21',
            unit_id: '1',
            quantity: '5',
        });

        const byLabelFallback = resolveDirectOfferPrefill(
            {
                name: 'Silla ergonómica ejecutiva',
                category: 'mobiliario',
                subcategory: 'Sillas de oficina',
                unit_of_measure: 'Cajas',
                moq: 10,
            },
            { product_service: '', category_id: '', subcategory_id: '', unit_id: '', quantity: '' },
            { categoryOptions, subcategoryOptions, unitOptions }
        );

        assert.deepEqual(byLabelFallback, {
            product_service: 'Silla ergonómica ejecutiva',
            category_id: '3',
            subcategory_id: '21',
            unit_id: '4',
            quantity: '10',
        });
    });
});

