/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Index from "./frontend/Index";
import NotFound from "./frontend/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { Toaster as ToastToaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { ScrollProgressBar } from "@/components/ScrollProgressBar";
import { StoreProvider } from "./frontend/context/StoreContext";
import { ScrollToTop } from "@/components/ScrollToTop";
import { ScrollToTopOnMount } from "@/components/ScrollToTopOnMount";
import { lazy, Suspense, useEffect } from "react";
import { PageLoader } from "@/components/PageLoader";
import { useAuth, AuthProvider } from "@/context/AuthContext";
import { useTracking } from "@/hooks/useTracking";
import { useLiveContent } from "@/lib/liveContent";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/components/ThemeProvider";
import { customerService } from "@/api/customerService";

// Fades out the first-load splash in index.html. It sits inside <Suspense>, so it only
// mounts once the first page's code has loaded and that page is on screen.
const HideBootSplash = () => {
  useEffect(() => {
    (window as Window & { __hideBootSplash?: () => void }).__hideBootSplash?.();
  }, []);
  return null;
};

const BrandPage = lazy(() => import("./frontend/BrandPage"));
const CategoryPage = lazy(() => import("./frontend/CategoryPage"));
const ProductDetailPage = lazy(() => import("./frontend/ProductDetailPage"));
const CatalogPage = lazy(() => import("./frontend/CatalogPage"));
const CheckoutPage = lazy(() => import("./frontend/CheckoutPage"));
const ComparePage = lazy(() => import("./frontend/ComparePage"));
const SearchPage = lazy(() => import("./frontend/SearchPage"));
const SignInPage = lazy(() => import("./login/SignInPage"));
const SignUpPage = lazy(() => import("./login/SignUpPage"));
const StoreLocationsPage = lazy(() => import("./frontend/StoreLocationsPage"));
const WishlistPage = lazy(() => import("./frontend/WishlistPage"));
const RequirementFinder = lazy(() => import("./frontend/RequirementFinder"));
const EMIPage = lazy(() => import("./frontend/EMIPage"));
const FeedbackPage = lazy(() => import("./frontend/FeedbackPage"));
const AdminDashboard = lazy(() => import("./admin/Dashboard"));
const AddProduct = lazy(() => import("./admin/AddProduct"));
const EditProduct = lazy(() => import("./admin/EditProduct"));
const CategoryFeatures = lazy(() => import("./admin/CategoryFeatures"));
const NewOrders = lazy(() => import("./admin/orders/NewOrders"));
const PendingOrders = lazy(() => import("./admin/orders/PendingOrders"));
const ProcessingOrders = lazy(() => import("./admin/orders/ProcessingOrders"));
const ShippedOrders = lazy(() => import("./admin/orders/ShippedOrders"));
const DeliveredOrders = lazy(() => import("./admin/orders/DeliveredOrders"));
const CancelledOrders = lazy(() => import("./admin/orders/CancelledOrders"));
const ProcessConformOrders = lazy(() => import("./admin/orders/ProcessConformOrders"));
const ProcessDontConformOrders = lazy(() => import("./admin/orders/ProcessDontConformOrders"));
const AdminCustomers = lazy(() => import("./admin/Customers"));
const AdminProducts = lazy(() => import("./admin/Products"));
const AdminCategories = lazy(() => import("./admin/Categories"));
const AdminBrands = lazy(() => import("./admin/Brands"));
const AdminThemeColors = lazy(() => import("./admin/ThemeColors"));
const AdminSiteContent = lazy(() => import("./admin/SiteContent"));
const AdminActivity = lazy(() => import("./admin/UserActivity"));
const UserActivityDetail = lazy(() => import("./admin/UserActivityDetail"));
const AdminPOS = lazy(() => import("./admin/POS"));
const AdminPOSHistory = lazy(() => import("./admin/POSHistory"));
const CustomerReports = lazy(() => import("./admin/reports/CustomerReports"));
const SalesReport = lazy(() => import("./admin/reports/SalesReport"));
const SalesProductReport = lazy(() => import("./admin/reports/SalesProductReport"));
const SalesCategoryReport = lazy(() => import("./admin/reports/SalesCategoryReport"));
const SalesBrandReport = lazy(() => import("./admin/reports/SalesBrandReport"));
const OutOfStockReport = lazy(() => import("./admin/reports/OutOfStockReport"));
const CountryOrderReport = lazy(() => import("./admin/reports/CountryOrderReport"));
const OrderStatusReport = lazy(() => import("./admin/reports/OrderStatusReport"));
const TopSalesReports = lazy(() => import("./admin/reports/TopSalesReports"));
const StockReport = lazy(() => import("./admin/reports/StockReport"));
const AdminUsers = lazy(() => import("./admin/staff/Users"));
const AdminRoles = lazy(() => import("./admin/staff/Roles"));
const AdminServiceTickets = lazy(() => import("./admin/ServiceTickets"));
const ServiceTicketDetail = lazy(() => import("./admin/ServiceTicketDetail"));
const ServiceCategories = lazy(() => import("./admin/ServiceCategories"));
const ServiceCategoryForm = lazy(() => import("./admin/ServiceCategoryForm"));
const ServiceSubmissions = lazy(() => import("./admin/ServiceSubmissions"));
const Repairs = lazy(() => import("./admin/Repairs"));
const AdminMessages = lazy(() => import("./admin/Messages"));
const HeroSettings = lazy(() => import("./admin/HeroSettings"));
const ServiceCenterSettings = lazy(() => import("./admin/ServiceCenterSettings"));
const RepairProducts = lazy(() => import("./admin/pages/RepairProducts"));
const RepairProductForm = lazy(() => import("./admin/pages/RepairProductForm"));
const FooterSettings = lazy(() => import("./admin/FooterSettings"));
const AdminCompanySettings = lazy(() => import("./admin/CompanySettings"));
const AdminLayout = lazy(() => import("./admin/components/AdminLayout"));
const OrderSuccessPage = lazy(() => import("./frontend/OrderSuccessPage"));
const ServiceCenterPage = lazy(() => import("./frontend/ServiceCenterPage"));
const ServiceCenterDetailPage = lazy(() => import("./frontend/ServiceCenterDetailPage"));
const HistoryPage = lazy(() => import("./frontend/customer/History"));
const SolutionsPage = lazy(() => import("./frontend/SolutionsPage"));
const SolutionDetailPage = lazy(() => import("./frontend/SolutionDetailPage"));
const ServiceDetailPage = lazy(() => import("./frontend/ServiceDetailPage"));
const CorporatePage = lazy(() => import("./frontend/CorporatePage"));
const SolutionsManagement = lazy(() => import("./admin/SolutionsManagement"));
const CorporatePagesManagement = lazy(() => import("./admin/CorporatePagesManagement"));
const OfferPage = lazy(() => import("./frontend/OfferPage"));
const OfferSettings = lazy(() => import("./admin/OfferSettings"));
const ContactPage = lazy(() => import("./frontend/ContactPage"));
const PolicyPage = lazy(() => import("./frontend/PolicyPage"));
const HomePageSettings = lazy(() => import("./admin/HomePageSettings"));
// Chat (with its markdown renderer) loads after the first paint
const FloatingContact = lazy(() => import("@/dealers/FloatingContact").then((m) => ({ default: m.FloatingContact })));
const SalesPortal = lazy(() => import("./dealers/SalesPortal"));
const SupportDesk = lazy(() => import("./dealers/SupportDesk"));
const DealerNetwork = lazy(() => import("./admin/DealerNetwork"));
const CustomerQueries = lazy(() => import("./admin/CustomerQueries"));

function getSafeLocalStorage() {
  try {
    const test = "__storage_test__";
    window.localStorage.setItem(test, test);
    window.localStorage.removeItem(test);
    return window.localStorage;
  } catch (e) {
    console.warn("localStorage not available, using mock storage");
    return {
      getItem: () => null,
      setItem: () => null,
      removeItem: () => null,
      clear: () => null,
      key: () => null,
      length: 0,
    } as unknown as Storage;
  }
}

const safeStorage = getSafeLocalStorage();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data shown from the browser cache is checked again within a minute; admin changes arrive
      // sooner through useLiveContent (content-version check every 30 s, on focus, and across tabs)
      staleTime: 1000 * 60,
      gcTime: 1000 * 60 * 30, // 30 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const persister = createSyncStoragePersister({
  storage: safeStorage,
});

// Public pages people usually open next: download their code in the background once the site is idle,
// so moving between pages is instant instead of showing a loader.
const PUBLIC_PAGE_CHUNKS = [
  () => import("./frontend/CategoryPage"),
  () => import("./frontend/ProductDetailPage"),
  () => import("./frontend/BrandPage"),
  () => import("./frontend/CatalogPage"),
  () => import("./frontend/CorporatePage"),
  () => import("./frontend/ContactPage"),
  () => import("./frontend/ServiceDetailPage"),
  () => import("./frontend/SolutionsPage"),
  () => import("./frontend/SolutionDetailPage"),
  () => import("./frontend/ServiceCenterPage"),
  () => import("./frontend/SearchPage"),
  () => import("./frontend/StoreLocationsPage"),
  () => import("./frontend/OfferPage"),
  () => import("./login/SignInPage"),
];

function usePrefetchPublicPages() {
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    let cancelled = false;
    const run = async () => {
      for (const load of PUBLIC_PAGE_CHUNKS) {
        if (cancelled) return;
        await load().catch(() => undefined);
      }
    };
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const handle = idle(() => void run());
    return () => {
      cancelled = true;
      window.cancelIdleCallback?.(handle as number);
    };
  }, []);
}

function AppContent() {
  useTracking();
  useLiveContent(queryClient);
  usePrefetchPublicPages();
  const { user } = useAuth();
  
  useEffect(() => {
    const trackVisit = async () => {
      if (user) {
        try {
          // This will create the customer if they don't exist, or update their last visit
          await customerService.getById(user.id, user.email);
        } catch (error) {
          console.error("Error tracking user visit:", error);
        }
      }
    };
    trackVisit();
  }, [user]);

  return (
    <>
      <ScrollToTopOnMount />
      <Suspense fallback={<PageLoader />}>
      <HideBootSplash />
      <Routes>
        <Route path="/" element={<Index />} />
      <Route path="/category/:slug" element={<CategoryPage />} />
      <Route path="/brand/:slug" element={<BrandPage />} />
      <Route path="/product/:slug" element={<ProductDetailPage />} />
      <Route path="/products/*" element={<CatalogPage />} />
      {/* Removed multi-vendor routes */}
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/order-success" element={<OrderSuccessPage />} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/stores" element={<StoreLocationsPage />} />
      <Route path="/store-locations" element={<StoreLocationsPage />} />
      <Route path="/privacy" element={<PolicyPage policyType="privacy" />} />
      <Route path="/return-policy" element={<PolicyPage policyType="return-policy" />} />
      <Route path="/terms" element={<PolicyPage policyType="terms" />} />
      <Route path="/wishlist" element={<WishlistPage />} />
      <Route path="/requirement-finder" element={<RequirementFinder />} />
      <Route path="/emi" element={<EMIPage />} />
      <Route path="/feedback" element={<FeedbackPage />} />
      <Route path="/solutions" element={<SolutionsPage />} />
      <Route path="/channel-partner" element={<SolutionsPage />} />
      <Route path="/solutions/:slug" element={<SolutionDetailPage />} />
      <Route path="/services/:slug" element={<ServiceDetailPage />} />
      <Route path="/corporate/:slug" element={<CorporatePage />} />
      <Route path="/offers" element={<OfferPage />} />
      <Route path="/about" element={<CorporatePage defaultSlug="about-us" />} />
      <Route path="/who-we-are" element={<CorporatePage defaultSlug="about-us" />} />
      <Route path="/blog" element={<CorporatePage defaultSlug="blogs" />} />
      <Route path="/blogs" element={<CorporatePage defaultSlug="blogs" />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/service-center" element={<ServiceCenterPage />} />
      <Route path="/service-center/:slug" element={<ServiceCenterDetailPage />} />
      <Route path="/customer/history" element={<HistoryPage />} />
      {/* Workspaces for sales people and customer service (role checked inside) */}
      <Route path="/sales" element={<SalesPortal />} />
      <Route path="/support" element={<SupportDesk />} />
      
      {/* Admin Routes */}
      <Route element={<AdminLayout />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/solutions" element={<SolutionsManagement />} />
        <Route path="/admin/corporate" element={<CorporatePagesManagement />} />
        <Route path="/admin/corporate/:slug" element={<CorporatePagesManagement />} />
        <Route path="/admin/home-settings" element={<HomePageSettings />} />
        <Route path="/admin/orders" element={<NewOrders />} />
        <Route path="/admin/orders/pending" element={<PendingOrders />} />
        <Route path="/admin/orders/processing" element={<ProcessingOrders />} />
        <Route path="/admin/orders/shipped" element={<ShippedOrders />} />
        <Route path="/admin/orders/delivered" element={<DeliveredOrders />} />
        <Route path="/admin/orders/cancelled" element={<CancelledOrders />} />
        <Route path="/admin/orders/process-conform" element={<ProcessConformOrders />} />
        <Route path="/admin/orders/process-dont-conform" element={<ProcessDontConformOrders />} />
        <Route path="/admin/products" element={<AdminProducts />} />
        <Route path="/admin/products/add" element={<AddProduct />} />
        <Route path="/admin/products/edit/:id" element={<EditProduct />} />
        <Route path="/admin/categories" element={<AdminCategories />} />
        <Route path="/admin/brands" element={<AdminBrands />} />
        <Route path="/admin/customers" element={<AdminCustomers />} />
        <Route path="/admin/service-submissions" element={<ServiceSubmissions />} />
        <Route path="/admin/service-submissions/new" element={<ServiceSubmissions title="New Requests" defaultStatus="new" />} />
        <Route path="/admin/service-submissions/active" element={<ServiceSubmissions title="Repair Process" defaultStatus="in_progress" />} />
        <Route path="/admin/service-submissions/done" element={<ServiceSubmissions title="Completed Repaired" defaultStatus="completed" />} />
        <Route path="/admin/service-submissions/rejected" element={<ServiceSubmissions title="Rejected Applications" defaultStatus="cancelled" />} />
        <Route path="/admin/service-categories" element={<ServiceCategories />} />
        <Route path="/admin/service-categories/add" element={<ServiceCategoryForm />} />
        <Route path="/admin/service-categories/:id/edit" element={<ServiceCategoryForm />} />
        <Route path="/admin/service-tickets" element={<AdminServiceTickets />} />
        <Route path="/admin/service-tickets/:id" element={<ServiceTicketDetail />} />
        <Route path="/admin/repairs" element={<Repairs />} />
        <Route path="/admin/repair-products" element={<RepairProducts />} />
        <Route path="/admin/repair-products/add" element={<RepairProductForm />} />
        <Route path="/admin/repair-products/:id/edit" element={<RepairProductForm />} />
        <Route path="/admin/messages" element={<AdminMessages />} />
        <Route path="/admin/dealers" element={<DealerNetwork />} />
        <Route path="/admin/queries" element={<CustomerQueries />} />
        <Route path="/admin/hero-settings" element={<HeroSettings />} />
        <Route path="/admin/offers" element={<OfferSettings />} />
        <Route path="/admin/service-center-settings" element={<ServiceCenterSettings />} />
        <Route path="/admin/footer" element={<FooterSettings />} />
        <Route path="/admin/company-settings" element={<AdminCompanySettings />} />
        <Route path="/admin/theme" element={<AdminThemeColors />} />
        <Route path="/admin/site-content" element={<AdminSiteContent />} />
        <Route path="/admin/activity" element={<AdminActivity />} />
        <Route path="/admin/activity/user/:uid" element={<UserActivityDetail />} />
        <Route path="/admin/category-features" element={<CategoryFeatures />} />
        <Route path="/admin/pos" element={<AdminPOS />} />
        <Route path="/admin/pos/history" element={<AdminPOSHistory />} />
        
        {/* Report Routes */}
        <Route path="/admin/reports/customers" element={<CustomerReports />} />
        <Route path="/admin/reports/orders/sales" element={<SalesReport />} />
        <Route path="/admin/reports/orders/products" element={<SalesProductReport />} />
        <Route path="/admin/reports/orders/categories" element={<SalesCategoryReport />} />
        <Route path="/admin/reports/orders/brands" element={<SalesBrandReport />} />
        <Route path="/admin/reports/orders/out-of-stock" element={<OutOfStockReport />} />
        <Route path="/admin/reports/orders/countries" element={<CountryOrderReport />} />
        <Route path="/admin/reports/orders/status" element={<OrderStatusReport />} />
        <Route path="/admin/reports/top-sales" element={<TopSalesReports />} />
        <Route path="/admin/reports/stock" element={<StockReport />} />
        
        {/* Staff Routes */}
        <Route path="/admin/staff/users" element={<AdminUsers />} />
        <Route path="/admin/staff/roles" element={<AdminRoles />} />
      </Route>
      
      <Route path="/admin/add-product" element={<Navigate to="/admin/products/add" replace />} />
      
      <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  console.log("App component rendering...");
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <ThemeProvider defaultTheme="light" storageKey="eon-theme-light">
          <AuthProvider>
            <PersistQueryClientProvider
              client={queryClient}
              persistOptions={{
                persister,
                buster: "eon-catalog-v2",
                dehydrateOptions: {
                  shouldDehydrateQuery: (query) => {
                    if (query.state.status !== "success") return false;
                    const key = query.queryKey[0];
                    if (
                      (key === "categories" ||
                        key === "category-tree" ||
                        key === "brands" ||
                        key === "products") &&
                      Array.isArray(query.state.data) &&
                      query.state.data.length === 0
                    ) {
                      return false;
                    }
                    return true;
                  },
                },
              }}
            >
              <TooltipProvider>
                <Toaster />
                <ToastToaster />
                <ScrollProgressBar />
                <ScrollToTop />
                {/* Page changes run as transitions: the current page stays on screen until the next one is ready */}
                <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                  <Suspense fallback={null}>
                    <FloatingContact />
                  </Suspense>
                  <StoreProvider>
                    <AppContent />
                  </StoreProvider>
                </Router>
              </TooltipProvider>
            </PersistQueryClientProvider>
          </AuthProvider>
        </ThemeProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
}
