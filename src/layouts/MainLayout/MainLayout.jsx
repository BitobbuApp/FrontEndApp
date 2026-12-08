import React, { useState } from 'react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import useLayoutData from './useLayoutData';
import Sidebar from './Sidebar';
import TopNavbar from './TopNavbar';
import MobileBottomNav from './MobileBottomNav';
import { OnboardingProvider, useAutoOnboardingTour } from '@/features/onboarding/OnboardingContext';
import OnboardingChecklistWidget from '@/features/onboarding/components/OnboardingChecklistWidget';
import SupportWhatsAppLink from '@/components/shared/SupportWhatsAppLink';
import { ONBOARDING_MODULES } from '@/features/onboarding/utils/onboardingRoles';
import useCompanyProducts from '@/features/profile/hooks/useCompanyProducts';

const SIDEBAR_EXPANDED_W = 'w-[220px]';
const SIDEBAR_COLLAPSED_W = 'w-[64px]';

function OnboardingWelcomeTrigger({ ready }) {
    useAutoOnboardingTour(ONBOARDING_MODULES.WELCOME_NAV, ready);
    return null;
}

export default function MainLayout({ children, currentPageName }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);

    const {
        user,
        myCompany,
        notifications,
        unreadCount,
        solicitudesCount,
        ofertasCount,
        mensajesCount,
    } = useLayoutData();

    const { data: companyProducts = [] } = useCompanyProducts(
        myCompany?.can_sell ? myCompany?.id : null
    );
    const liveProductsCount = Math.max(
        Array.isArray(companyProducts) ? companyProducts.length : 0,
        myCompany?.product_count ?? myCompany?.products_count ?? 0
    );

    const sidebarProps = {
        currentPageName,
        solicitudesCount,
        ofertasCount,
        mensajesCount,
        myCompany,
    };

    const sidebarWidth = collapsed ? SIDEBAR_COLLAPSED_W : SIDEBAR_EXPANDED_W;
    const contentPadding = collapsed ? 'lg:pl-[64px]' : 'lg:pl-[220px]';

    return (
        <OnboardingProvider
            myCompany={myCompany}
            productsCount={liveProductsCount}
            requestsCount={solicitudesCount}
        >
            <OnboardingWelcomeTrigger ready={Boolean(myCompany?.id)} />
            <div className="min-h-screen bg-muted/50 dark:bg-slate-950">
                {/* Desktop Sidebar */}
                <aside
                    className={`hidden lg:fixed lg:inset-y-0 lg:flex lg:flex-col bg-background border-r border-border transition-all duration-300 overflow-visible z-50 ${sidebarWidth}`}
                >
                    <Sidebar
                        {...sidebarProps}
                        onClose={() => { }}
                        collapsed={collapsed}
                        onToggleCollapse={() => setCollapsed((c) => !c)}
                    />
                </aside>

                {/* Mobile Sidebar (Sheet) */}
                <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                    <SheetContent side="left" className="p-0 w-[220px]">
                        <Sidebar {...sidebarProps} onClose={() => setSidebarOpen(false)} />
                    </SheetContent>
                </Sheet>

                {/* Main Content */}
                <div className={`transition-all duration-300 ${contentPadding}`}>
                    <TopNavbar
                        currentPageName={currentPageName}
                        notifications={notifications}
                        unreadCount={unreadCount}
                        user={user}
                        myCompany={myCompany}
                        onOpenSidebar={() => setSidebarOpen(true)}
                    />

                    {/* Page Content */}
                    <main className="p-4 lg:p-8 pb-20 lg:pb-8">{children}</main>
                </div>

                {/* Mobile Bottom Navigation */}
                <MobileBottomNav 
                    currentPageName={currentPageName}
                    myCompany={myCompany}
                    mensajesCount={mensajesCount}
                    onOpenSidebar={() => setSidebarOpen(true)}
                />

                {/* Floating Profile Onboarding Checklist */}
                <OnboardingChecklistWidget />

                {/* Floating WhatsApp Support Button (desktop only) */}
                <SupportWhatsAppLink variant="floating" />
            </div>
        </OnboardingProvider>
    );
}
