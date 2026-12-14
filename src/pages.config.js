/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import { lazy } from 'react';

const Chat = lazy(() => import('./features/chat/ChatPage'));
const Configuracion = lazy(() => import('./features/settings/SettingsPage'));
const Dashboard = lazy(() => import('./features/dashboard/DashboardPage'));
const Marketplace = lazy(() => import('./features/marketplace/MarketplacePage'));
const Requests = lazy(() => import('./features/requests/RequestsPage'));
const RequestFormPage = lazy(() => import('./features/requests/RequestFormPage'));
const RequestSummaryPage = lazy(() => import('./features/requests/RequestSummaryPage'));
const ProfilePage = lazy(() => import('./features/profile/ProfilePage'));
const PublicProfilePage = lazy(() => import('./features/profile/PublicProfilePage'));
// import Offers from './features/offers/OffersPage';
const PosiblesClientes = lazy(() => import('./features/prospects/ProspectsPage'));
const ProspectDetailPage = lazy(() => import('./features/prospects/ProspectDetailPage'));
const Proveedores = lazy(() => import('./features/suppliers/SuppliersPage'));
const QuoteDetailPage = lazy(() => import('./features/requests/QuoteDetailPage'));
const ProductDetailPage = lazy(() => import('./features/marketplace/ProductDetailPage'));
const __Layout = lazy(() => import('./layouts/MainLayout/MainLayout.jsx'));

export const PAGES = {
    "Chat": Chat,
    "Chat/:id": Chat,
    "Configuracion": Configuracion,
    "Dashboard": Dashboard,
    "Marketplace": Marketplace,
    "Requests": Requests,
    "Requests/new": RequestFormPage,
    "Requests/:id/edit": RequestFormPage,
    "Requests/:id/summary": RequestSummaryPage,
    "Perfil": ProfilePage,
    "Perfil/:id": PublicProfilePage,
    // "Offers": Offers,
    "PosiblesClientes": PosiblesClientes,
    "prospects/:id": ProspectDetailPage,
    "Proveedores": Proveedores,
    "Quotes/:id": QuoteDetailPage,
    "Marketplace/producto/:id": ProductDetailPage,
}

export const pagesConfig = {
    mainPage: "Marketplace",
    Pages: PAGES,
    Layout: __Layout,
};
