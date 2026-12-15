import { Toaster as RadixToaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import NavigationTracker from '@/lib/NavigationTracker'
import ScrollToTop from '@/lib/ScrollToTop'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import LoginPage from '@/features/auth/LoginPage';
import RegisterPage from '@/features/auth/RegisterPage';
import { useState, useEffect, lazy, Suspense } from 'react';
import { ThemeProvider } from '@/components/theme-provider';
import AppMetadataBootstrap from '@/features/appMetadata/AppMetadataBootstrap';
import { useMyCompany } from '@/features/settings/hooks/useMyCompany';
import ErrorBoundary from '@/components/shared/ErrorBoundary';
import RoleGuard from '@/components/shared/RoleGuard';
import ProtectedRoute from '@/components/shared/ProtectedRoute';

const ForgotPasswordPage = lazy(() => import('@/features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage'));
const OnboardingPreparingPage = lazy(() => import('@/features/onboarding/pages/OnboardingPreparingPage'));
const OnboardingFirstQuotePage = lazy(() => import('@/features/onboarding/pages/OnboardingFirstQuotePage'));
const OnboardingFirstProductPage = lazy(() => import('@/features/onboarding/pages/OnboardingFirstProductPage'));
const PublicLayout = lazy(() => import('@/layouts/PublicLayout/PublicLayout'));
const GlobalSocketManager = lazy(() => import('@/features/chat/components/GlobalSocketManager'));

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : () => null;

const LoginRedirect = ({ fallback }) => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const rawRedirect = params.get('redirect') || location.state?.from || '';
  const safeRedirect =
    typeof rawRedirect === 'string' && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
      ? rawRedirect
      : fallback;
  return <Navigate to={safeRedirect} replace />;
};

const AppSplashLoader = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-background z-[9999]">
    <div className="flex flex-col items-center gap-6">
      <div className="w-20 h-20 flex items-center justify-center animate-pulse">
        <img src="/favicon.svg" alt="Bitobbu" className="w-full h-full object-contain" />
      </div>
      <div className="w-10 h-1 border-2 border-muted overflow-hidden rounded-full relative">
        <div className="absolute inset-0 bg-[#D2FC31] animate-[loading_1.5s_ease-in-out_infinite]"></div>
      </div>
    </div>
    <style dangerouslySetInnerHTML={{ __html: `
      @keyframes loading {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }
    `}} />
  </div>
);

const AuthenticatedSocketMount = () => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return null;
  return (
    <Suspense fallback={null}>
      <GlobalSocketManager />
    </Suspense>
  );
};

const LayoutWrapper = ({ children, currentPageName }) => {
  const { isAuthenticated } = useAuth();
  
  // Use PublicLayout only if on a public route AND not authenticated
  if (PUBLIC_ROUTES.includes(currentPageName) && !isAuthenticated) {
    return <PublicLayout currentPageName={currentPageName}>{children}</PublicLayout>;
  }
  
  // Otherwise use the standard MainLayout (which includes the Sidebar)
  return Layout ? <Layout currentPageName={currentPageName}>{children}</Layout> : <>{children}</>;
};

const PUBLIC_ROUTES = [
  "Marketplace",
  "Marketplace/producto/:id"
];

const BUYER_ROUTES = [
  "Requests",
  "Requests/new",
  "Requests/:id/edit",
  "Requests/:id/summary",
  "Proveedores",
  "Quotes/:id"
];

const SELLER_ROUTES = [
  "PosiblesClientes",
  "prospects/:id"
];

const FAST_AUTH_ROUTES = ['/register', '/login', '/forgot-password', '/reset-password'];

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated } = useAuth();
  const [showRegister, setShowRegister] = useState(false);
  const { isLoading: isLoadingCompany } = useMyCompany();

  const hasPendingOnboarding =
    window.location.pathname.startsWith('/onboarding/') ||
    Boolean(sessionStorage.getItem('bitobbu_pending_onboarding'));

  const isFastAuthRoute = FAST_AUTH_ROUTES.some((route) =>
    window.location.pathname.startsWith(route)
  );

  const [minLoading, setMinLoading] = useState(() => !hasPendingOnboarding && !isFastAuthRoute);

  useEffect(() => {
    if (hasPendingOnboarding || (!isAuthenticated && isFastAuthRoute)) {
      setMinLoading(false);
      return;
    }
    if (isAuthenticated) {
      setMinLoading(true);
      const timer = setTimeout(() => {
        setMinLoading(false);
      }, 3000);
      return () => clearTimeout(timer);
    } else {
      // Check for registration action from external landing
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'register') {
        setShowRegister(true);
      }

      // For initial public load, we also want it
      const timer = setTimeout(() => {
        setMinLoading(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, hasPendingOnboarding, isFastAuthRoute]);

  const shouldWaitCompany = isAuthenticated && isLoadingCompany && !hasPendingOnboarding;

  if (minLoading || isLoadingPublicSettings || isLoadingAuth || shouldWaitCompany) {
    return <AppSplashLoader />;
  }

  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  return (
    <Suspense fallback={<AppSplashLoader />}>
    <Routes>
      <Route path="/login" element={
        !isAuthenticated ? (
          <LoginPage />
        ) : (
          <LoginRedirect fallback={`/${mainPageKey}`} />
        )
      } />

      {/* Recovery pages stay reachable while logged in: the link may belong to another account */}
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route path="/register" element={
        !isAuthenticated ? (
          <RegisterPage />
        ) : sessionStorage.getItem('bitobbu_pending_onboarding') ? (
          <Navigate to="/onboarding/preparando" replace />
        ) : (
          <Navigate to={`/${mainPageKey}`} replace />
        )
      } />

      {/* Clean role-based post-registration onboarding routes (no Sidebar / no driver.js) */}
      <Route path="/onboarding/preparando" element={
        <ProtectedRoute>
          <OnboardingPreparingPage />
        </ProtectedRoute>
      } />
      <Route path="/onboarding/primera-cotizacion" element={
        <ProtectedRoute>
          <OnboardingFirstQuotePage />
        </ProtectedRoute>
      } />
      <Route path="/onboarding/primer-producto" element={
        <ProtectedRoute>
          <OnboardingFirstProductPage />
        </ProtectedRoute>
      } />

      <Route path="/" element={
        PUBLIC_ROUTES.includes(mainPageKey) ? (
          <LayoutWrapper currentPageName={mainPageKey}>
            <MainPage />
          </LayoutWrapper>
        ) : (
          <ProtectedRoute>
            <LayoutWrapper currentPageName={mainPageKey}>
              <MainPage />
            </LayoutWrapper>
          </ProtectedRoute>
        )
      } />

      {Object.entries(Pages).map(([path, Page]) => {
        let content = (
          <LayoutWrapper currentPageName={path}>
            <Page />
          </LayoutWrapper>
        );

        // Apply Role Guards for private routes
        if (!PUBLIC_ROUTES.includes(path)) {
            if (BUYER_ROUTES.includes(path)) {
              content = <RoleGuard require="buy">{content}</RoleGuard>;
            } else if (SELLER_ROUTES.includes(path)) {
              content = <RoleGuard require="sell">{content}</RoleGuard>;
            }
            // Wrap in ProtectedRoute
            content = <ProtectedRoute>{content}</ProtectedRoute>;
        }

        return (
          <Route
            key={path}
            path={`/${path}`}
            element={content}
          />
        );
      })}

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to={`/${mainPageKey}`} replace />} />
    </Routes>
    </Suspense>
  );
};



function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
        <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <AppMetadataBootstrap />
            <AuthenticatedSocketMount />
            <ScrollToTop />
            <NavigationTracker />
            <AuthenticatedApp />
          </Router>
          <RadixToaster />
          <SonnerToaster position="top-right" expand={true} richColors />
        </QueryClientProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default App
