import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    ONBOARDING_MODULES,
    resolveCompanyRole,
    getEligibleModules,
    shouldAutoStartTour,
    computeProfileChecklist,
} from '../src/features/onboarding/utils/onboardingRoles.js';
import { getTourSteps } from '../src/features/onboarding/tours/tourDefinitions.js';

describe('Onboarding role segmentation & state rules', () => {
    test('resolveCompanyRole classifies buyer, supplier, both and none', () => {
        assert.equal(resolveCompanyRole({ can_buy: true, can_sell: false }), 'buyer');
        assert.equal(resolveCompanyRole({ can_buy: false, can_sell: true }), 'supplier');
        assert.equal(resolveCompanyRole({ can_buy: true, can_sell: true }), 'both');
        assert.equal(resolveCompanyRole({ can_buy: false, can_sell: false }), 'none');
        assert.equal(resolveCompanyRole(null), 'none');
    });

    test('getEligibleModules strictly isolates buyer and supplier tutorials', () => {
        const buyerModules = getEligibleModules('buyer');
        assert.ok(buyerModules.includes(ONBOARDING_MODULES.WELCOME_NAV));
        assert.ok(buyerModules.includes(ONBOARDING_MODULES.SETTINGS_PROFILE));
        assert.ok(buyerModules.includes(ONBOARDING_MODULES.BUYER_MARKETPLACE));
        assert.ok(!buyerModules.includes(ONBOARDING_MODULES.VITRINA_PRODUCTS));

        const supplierModules = getEligibleModules('supplier');
        assert.ok(supplierModules.includes(ONBOARDING_MODULES.WELCOME_NAV));
        assert.ok(supplierModules.includes(ONBOARDING_MODULES.SETTINGS_PROFILE));
        assert.ok(supplierModules.includes(ONBOARDING_MODULES.VITRINA_PRODUCTS));
        assert.ok(!supplierModules.includes(ONBOARDING_MODULES.BUYER_MARKETPLACE));

        const bothModules = getEligibleModules('both');
        assert.equal(bothModules.length, 4);
    });

    test('shouldAutoStartTour only auto-starts first time for eligible roles', () => {
        assert.equal(shouldAutoStartTour({}, 'supplier', ONBOARDING_MODULES.VITRINA_PRODUCTS), true);
        assert.equal(shouldAutoStartTour({}, 'buyer', ONBOARDING_MODULES.VITRINA_PRODUCTS), false);
        assert.equal(
            shouldAutoStartTour(
                { [ONBOARDING_MODULES.VITRINA_PRODUCTS]: { status: 'skipped', has_completed_tutorial: false, last_step: 1 } },
                'supplier',
                ONBOARDING_MODULES.VITRINA_PRODUCTS
            ),
            false
        );
        assert.equal(
            shouldAutoStartTour(
                { [ONBOARDING_MODULES.VITRINA_PRODUCTS]: { status: 'completed', has_completed_tutorial: true, last_step: 3 } },
                'supplier',
                ONBOARDING_MODULES.VITRINA_PRODUCTS
            ),
            false
        );
    });

    test('computeProfileChecklist adapts items by role and marks isComplete at 100%', () => {
        const incompleteSupplier = {
            can_buy: false,
            can_sell: true,
            logo_url: 'https://cdn.example.com/logo.png',
            bio: 'Distribuidora',
            tax_id: null,
            locations: [],
            contacts: [{ is_primary: true, contact_person: 'Carlos', phone_number: '4121234567' }],
            payment_methods: [],
            categories_of_interest: [],
        };

        const checklist = computeProfileChecklist(incompleteSupplier, { productsCount: 0 });
        assert.equal(checklist.role, 'supplier');
        assert.ok(checklist.items.some((i) => i.id === 'first_product'));
        assert.ok(!checklist.items.some((i) => i.id === 'explore_marketplace'));
        assert.equal(checklist.isComplete, false);
        assert.equal(checklist.completedCount, 2);

        const completeBuyer = {
            can_buy: true,
            can_sell: false,
            logo_url: 'https://cdn.example.com/logo.png',
            bio: 'Comprador',
            tax_id: 'J-12345678-9',
            locations: [{ tax_address: 'Caracas' }],
            contacts: [{ is_primary: true, contact_person: 'Ana', phone_number: '4141234567' }],
            payment_methods: [{ id: 1 }],
            categories_of_interest: [{ id: 2 }],
            verification_info: { status: 'verified', documents: [] },
        };

        const buyerChecklist = computeProfileChecklist(completeBuyer, {
            statusMap: { [ONBOARDING_MODULES.BUYER_MARKETPLACE]: { has_completed_tutorial: true } },
        });
        assert.equal(buyerChecklist.role, 'buyer');
        assert.equal(buyerChecklist.percentage, 100);
        assert.equal(buyerChecklist.isComplete, true);

        const buyerChecklistByRequest = computeProfileChecklist(completeBuyer, {
            requestsCount: 1,
        });
        assert.equal(buyerChecklistByRequest.percentage, 100);
        assert.equal(buyerChecklistByRequest.isComplete, true);
    });

    test('getTourSteps tailors welcome_nav steps by role and provides mobile targets', () => {
        const buyerSteps = getTourSteps(ONBOARDING_MODULES.WELCOME_NAV, 'buyer');
        const buyerMarketplace = buyerSteps.find((s) => s.element === '[data-tour="nav-Marketplace"]');
        const buyerRequests = buyerSteps.find((s) => s.element === '[data-tour="nav-Requests"]');
        const buyerConfig = buyerSteps.find((s) => s.element === '[data-tour="nav-Configuracion"]');
        assert.ok(buyerRequests);
        assert.equal(buyerMarketplace?.mobileElement, '[data-tour="mobile-nav-Marketplace"]');
        assert.equal(buyerRequests?.mobileElement, '[data-tour="mobile-nav-Requests"]');
        assert.equal(buyerConfig?.mobileElement, '[data-tour="user-menu-trigger"]');
        assert.ok(!buyerSteps.some((s) => s.element === '[data-tour="nav-Perfil"]'));

        const supplierSteps = getTourSteps(ONBOARDING_MODULES.WELCOME_NAV, 'supplier');
        const supplierProspects = supplierSteps.find((s) => s.element === '[data-tour="nav-PosiblesClientes"]');
        assert.ok(supplierSteps.some((s) => s.element === '[data-tour="nav-Perfil"]'));
        assert.equal(supplierProspects?.mobileElement, '[data-tour="mobile-nav-PosiblesClientes"]');
        assert.ok(!supplierSteps.some((s) => s.element === '[data-tour="nav-Requests"]'));
    });

    test('computeProfileChecklist routes directly to exact tab and stepId per item', () => {
        const companyMissingTaxId = {
            can_buy: true,
            can_sell: false,
            logo_url: null,
            bio: '',
            tax_id: '',
            locations: [],
            contacts: [],
            payment_methods: [],
            categories_of_interest: [],
        };

        const cl1 = computeProfileChecklist(companyMissingTaxId);
        const byId1 = Object.fromEntries(cl1.items.map((i) => [i.id, i]));
        assert.equal(byId1.identity.route, '/Configuracion?tab=empresa');
        assert.equal(byId1.identity.tourStepId, 'company-logo');
        assert.equal(byId1.legal_location.route, '/Configuracion?tab=empresa');
        assert.equal(byId1.legal_location.tourStepId, 'company-core');
        assert.equal(byId1.contact.route, '/Configuracion?tab=contacto');
        assert.equal(byId1.contact.tourStepId, 'contact-main');
        assert.equal(byId1.commercial.route, '/Configuracion?tab=comercial');
        assert.equal(byId1.commercial.tourStepId, 'commercial-categories');
        assert.equal(byId1.verification.route, '/Configuracion?tab=verificacion');
        assert.equal(byId1.verification.tourStepId, 'verification-reminder');

        const companyHasTaxIdMissingAddress = {
            ...companyMissingTaxId,
            logo_url: 'https://cdn.example.com/logo.png',
            tax_id: 'J-12345678-9',
            categories_of_interest: [{ id: 1 }],
        };

        const cl2 = computeProfileChecklist(companyHasTaxIdMissingAddress);
        const byId2 = Object.fromEntries(cl2.items.map((i) => [i.id, i]));
        assert.equal(byId2.identity.tourStepId, 'company-bio');
        assert.equal(byId2.legal_location.route, '/Configuracion?tab=ubicacion');
        assert.equal(byId2.legal_location.tourStepId, 'location-address');
        assert.equal(byId2.commercial.tourStepId, 'commercial-payments');
    });

    test('SETTINGS_PROFILE tour guides Empresa -> Ubicacion -> Contacto -> Comercial -> Guardar -> Verificacion', () => {
        const steps = getTourSteps(ONBOARDING_MODULES.SETTINGS_PROFILE, 'both');
        const ids = steps.map((s) => s.id);
        assert.deepEqual(ids, [
            'settings-welcome',
            'company-logo',
            'company-core',
            'company-bio',
            'location-address',
            'contact-main',
            'commercial-categories',
            'commercial-payments',
            'settings-save',
            'verification-reminder',
        ]);
        const tabs = steps.filter((s) => s.tab).map((s) => s.tab);
        assert.deepEqual(tabs, [
            'empresa',
            'empresa',
            'empresa',
            'ubicacion',
            'contacto',
            'comercial',
            'comercial',
            'comercial',
            'verificacion',
        ]);
    });

    test('VITRINA_PRODUCTS tour guides product creation fields inside AddProductModal', () => {
        const steps = getTourSteps(ONBOARDING_MODULES.VITRINA_PRODUCTS, 'supplier');
        assert.deepEqual(
            steps.map((s) => s.id),
            [
                'vitrina-welcome',
                'vitrina-add-btn',
                'product-photos',
                'product-name-category',
                'product-pricing',
                'product-tiers',
                'product-description',
                'product-submit',
            ]
        );
        const modalSteps = steps.filter((s) => s.modal === 'add-product');
        assert.equal(modalSteps.length, 6);
    });
});

