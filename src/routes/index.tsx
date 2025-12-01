import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./protectedRoute";
import PublicRoute from "./publicRoute"; // new wrapper for public routes

// Layouts
import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";

// Auth Pages
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

// Manage Pages
import Dashboard from "../pages/manage/Dashboard";
import Listings from "../pages/manage/Listings";
import Orders from "../pages/manage/Orders";
import Services from "../pages/manage/Services";
import Facturation from "../pages/manage/Facturation";
import Reviews from "../pages/manage/Reviews";
import SocialMediaCampaigns from "../pages/manage/SocialMediaCampaigns";

// Build Pages
import GeneralSettings from "../pages/build/GeneralSettings";
import Marketplace from "../pages/build/MarketPlace";
import OutgoingEmail from "../pages/build/OutGoingEmail";

// Content Pages and subpages
import ContentPages from "../pages/build/content/contentPages/LandingPage";
import LandingPage from "../pages/build/content/contentPages/LandingPage";
import AboutPage from "../pages/build/content/contentPages/About";
import ListingPage from "../pages/build/content/contentPages/Listings";
import ListingDetailsPage from "../pages/build/content/contentPages/ListingDetails";
import PrivacyPolicy from "../pages/build/content/contentPages/PrivacyPolicy";
import TermsOfService from "../pages/build/content/contentPages/TermsOfService";
import CartPage from "../pages/build/content/contentPages/Cart";

import NavBar from "../pages/build/content/NavBar";
import Footer from "../pages/build/content/Footer";
import MarketPlaceTexts from "../pages/build/content/MarketPlaceTexts";
import EmailTexts from "../pages/build/content/EmailTexts";

// Design
import Branding from "../pages/build/design/Branding";

// Organization Members
import OrganizationMembers from "../pages/build/members/OrganizationMembers";

// Listings (build)
import Categories from "../pages/build/listings/Categories";
import Fields from "../pages/build/listings/Fields";
import Filters from "../pages/build/listings/Filters";

// Transactions & Monetization
import Transactions from "../pages/build/transactions/Transactions";
import Monetization from "../pages/build/monetization/Monetization";
import CodePromo from "../pages/build/monetization/CodePromo";

// Integrations
import Payments from "../pages/build/integrations/Payments";
import Analytics from "../pages/build/integrations/Analytics";
import GoogleSearchConsole from "../pages/build/integrations/GoogleSearchConsole";
import EmailNotifications from "../pages/build/integrations/EmailNotifications";

// Other general pages
import FAQ from "../pages/FAQ";
import ContactSupport from "../pages/ContactSupport";
import ManageSubscription from "../pages/ManageSubscription";
import NotFound from "../pages/NotFound";

const AppRoutes = () => (
  <Routes>
    {/* Public routes wrapped with PublicRoute */}
    <Route element={<AuthLayout />}>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />
    </Route>

    {/* Protected routes wrapped with ProtectedRoute */}
    <Route
      path="/"
      element={
        <ProtectedRoute>
          <MainLayout />
        </ProtectedRoute>
      }
    >
      {/* Dashboard / Home */}
      <Route index element={<Dashboard />} />

      {/* Manage */}
      <Route path="manage/listings" element={<Listings />} />
      <Route path="manage/orders" element={<Orders />} />
      <Route path="manage/services" element={<Services />} />
      <Route path="manage/facturation" element={<Facturation />} />
      <Route path="manage/reviews" element={<Reviews />} />
      <Route
        path="manage/social-media-campaigns"
        element={<SocialMediaCampaigns />}
      />

      {/* Build */}
      <Route path="build/general-settings" element={<GeneralSettings />} />
      <Route path="build/marketplace" element={<Marketplace />} />
      <Route path="build/outgoing-email" element={<OutgoingEmail />} />

      {/* Content & subpages */}
      <Route path="build/content/pages" element={<ContentPages />} />
      <Route path="build/content/pages/landing" element={<LandingPage />} />
      <Route path="build/content/pages/about" element={<AboutPage />} />
      <Route path="build/content/pages/listings" element={<ListingPage />} />
      <Route
        path="build/content/pages/listing-details"
        element={<ListingDetailsPage />}
      />
      <Route
        path="build/content/pages/privacy-policy"
        element={<PrivacyPolicy />}
      />
      <Route
        path="build/content/pages/terms-of-service"
        element={<TermsOfService />}
      />
      <Route path="build/content/pages/cart" element={<CartPage />} />

      <Route path="build/content/navbar" element={<NavBar />} />
      <Route path="build/content/footer" element={<Footer />} />
      <Route
        path="build/content/marketplace-texts"
        element={<MarketPlaceTexts />}
      />
      <Route path="build/content/email-texts" element={<EmailTexts />} />

      {/* Design */}
      <Route path="build/design/branding" element={<Branding />} />

      {/* Organization Members */}
      <Route
        path="build/members/organization"
        element={<OrganizationMembers />}
      />

      {/* Listings (build) */}
      <Route path="build/listings/categories" element={<Categories />} />
      <Route path="build/listings/fields" element={<Fields />} />
      <Route path="build/listings/filters" element={<Filters />} />

      {/* Transactions & Monetization */}
      <Route
        path="build/transactions/minimum-size"
        element={<Transactions />}
      />
      <Route
        path="build/monetization/customize-fees"
        element={<Monetization />}
      />
      <Route path="build/monetization/code-promo" element={<CodePromo />} />

      {/* Integrations */}
      <Route path="build/integrations/payments" element={<Payments />} />
      <Route path="build/integrations/analytics" element={<Analytics />} />
      <Route
        path="build/integrations/google-search-console"
        element={<GoogleSearchConsole />}
      />
      <Route
        path="build/integrations/email-notifications"
        element={<EmailNotifications />}
      />

      {/* General */}
      <Route path="faq" element={<FAQ />} />
      <Route path="contact-support" element={<ContactSupport />} />
      <Route path="manage-subscription" element={<ManageSubscription />} />

      {/* Logout redirects to login */}
      <Route path="logout" element={<Navigate to="/login" replace />} />
    </Route>

    {/* Fallback for unknown routes */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default AppRoutes;
