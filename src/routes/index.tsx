import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./protectedRoute";
import PublicRoute from "./publicRoute";
import { Spinner } from "../components/ui";

import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import NotFound from "../pages/NotFound";

// Back office pages are split from the storefront bundle
const Dashboard = lazy(() => import("../pages/manage/Dashboard"));
const Orders = lazy(() => import("../pages/manage/Orders"));
const Facturation = lazy(() => import("../pages/manage/Facturation"));
const InvoiceView = lazy(() => import("../pages/manage/InvoiceView"));
const Listings = lazy(() => import("../pages/manage/Listings"));
const Categories = lazy(() => import("../pages/build/listings/Categories"));
const Fields = lazy(() => import("../pages/build/listings/Fields"));
const CodePromo = lazy(() => import("../pages/build/monetization/CodePromo"));
const StoreSettings = lazy(() => import("../pages/settings/StoreSettings"));
const Delivery = lazy(() => import("../pages/settings/Delivery"));
const PaymentSettings = lazy(() => import("../pages/settings/PaymentSettings"));
const GeneralSettings = lazy(() => import("../pages/build/GeneralSettings"));
const OutgoingEmail = lazy(() => import("../pages/build/OutGoingEmail"));

// Public storefront
const StorefrontLayout = lazy(() => import("../storefront/StorefrontLayout"));
const StoreHome = lazy(() => import("../storefront/StoreHome"));
const ProductPage = lazy(() => import("../storefront/ProductPage"));
const CartCheckout = lazy(() => import("../storefront/CartCheckout"));
const OrderReceipt = lazy(() => import("../storefront/OrderReceipt"));

const Loading = () => (
  <div className="flex min-h-[40vh] items-center justify-center">
    <Spinner className="h-6 w-6 text-gray-400" />
  </div>
);

const AppRoutes = () => (
  <Suspense fallback={<Loading />}>
    <Routes>
      {/* Public storefront: /s/<shop-slug> */}
      <Route path="/s/:slug" element={<StorefrontLayout />}>
        <Route index element={<StoreHome />} />
        <Route path="p/:id" element={<ProductPage />} />
        <Route path="cart" element={<CartCheckout />} />
        <Route path="order/:orderId" element={<OrderReceipt />} />
      </Route>

      {/* Auth */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* Back office */}
      <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="invoices" element={<Facturation />} />
        <Route path="invoices/:id" element={<InvoiceView />} />
        <Route path="products" element={<Listings />} />
        <Route path="catalog/categories" element={<Categories />} />
        <Route path="catalog/fields" element={<Fields />} />
        <Route path="marketing/promo-codes" element={<CodePromo />} />
        <Route path="settings/store" element={<StoreSettings />} />
        <Route path="settings/delivery" element={<Delivery />} />
        <Route path="settings/payments" element={<PaymentSettings />} />
        <Route path="settings/general" element={<GeneralSettings />} />
        <Route path="settings/email" element={<OutgoingEmail />} />

        {/* old paths */}
        <Route path="dashboard" element={<Navigate to="/" replace />} />
        <Route path="manage/listings" element={<Navigate to="/products" replace />} />
        <Route path="manage/orders" element={<Navigate to="/orders" replace />} />
        <Route path="manage/facturation" element={<Navigate to="/invoices" replace />} />
        <Route path="build/general-settings" element={<Navigate to="/settings/general" replace />} />
        <Route path="build/listings/categories" element={<Navigate to="/catalog/categories" replace />} />
        <Route path="build/listings/fields" element={<Navigate to="/catalog/fields" replace />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  </Suspense>
);

export default AppRoutes;
