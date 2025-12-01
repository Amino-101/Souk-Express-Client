import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight } from "lucide-react";
import clsx from "clsx";
import { useAuth } from "../hooks/useAuth"; // adjust the import path as needed

const menu = [
  {
    title: "Manage",
    links: [
      { label: "Listings", to: "/manage/listings" },
      { label: "Orders", to: "/manage/orders" },
      { label: "Services", to: "/manage/services" },
      { label: "Facturation", to: "/manage/facturation" },
      { label: "Reviews", to: "/manage/reviews" },
      { label: "Social Media Campaigns", to: "/manage/social-media-campaigns" },
    ],
  },
  {
    title: "Build",
    links: [
      { label: "General Settings", to: "/build/general-settings" },
      { label: "Marketplace", to: "/build/marketplace" },
      { label: "Outgoing Email Address", to: "/build/outgoing-email" },
      {
        label: "Content",
        subLinks: [
          { label: "Landing Page", to: "/build/content/pages/landing" },
          { label: "About", to: "/build/content/pages/about" },
          { label: "Listings", to: "/build/content/pages/listings" },
          {
            label: "Listing Details",
            to: "/build/content/pages/listing-details",
          },
          {
            label: "Privacy Policy",
            to: "/build/content/pages/privacy-policy",
          },
          {
            label: "Terms of Service",
            to: "/build/content/pages/terms-of-service",
          },
          { label: "Cart", to: "/build/content/pages/cart" },
        ],
      },
      { label: "NavBar", to: "/build/content/navbar" },
      { label: "Footer", to: "/build/content/footer" },
      { label: "MarketPlace Texts", to: "/build/content/marketplace-texts" },
      { label: "Email Texts", to: "/build/content/email-texts" },
      {
        label: "Design",
        subLinks: [{ label: "Branding", to: "/build/design/branding" }],
      },
      {
        label: "Manage Organization",
        subLinks: [
          { label: "Organization Members", to: "/build/members/organization" },
        ],
      },
      {
        label: "Listings",
        subLinks: [
          { label: "Categories", to: "/build/listings/categories" },
          { label: "Fields", to: "/build/listings/fields" },
          { label: "Filters", to: "/build/listings/filters" },
        ],
      },
      {
        label: "Transactions",
        subLinks: [
          {
            label: "Minimum Transaction Size",
            to: "/build/transactions/minimum-size",
          },
        ],
      },
      {
        label: "Monetization",
        subLinks: [
          {
            label: "Customize Listings Fees",
            to: "/build/monetization/customize-fees",
          },
          { label: "Code Promo", to: "/build/monetization/code-promo" },
        ],
      },
      {
        label: "Integrations",
        subLinks: [
          { label: "Payments", to: "/build/integrations/payments" },
          { label: "Analytics", to: "/build/integrations/analytics" },
          {
            label: "Google Search Console",
            to: "/build/integrations/google-search-console",
          },
          {
            label: "Email Notifications",
            to: "/build/integrations/email-notifications",
          },
        ],
      },
    ],
  },
  {
    title: "General",
    links: [
      { label: "FAQ", to: "/faq" },
      { label: "Contact Support", to: "/contact-support" },
      { label: "Manage Subscription", to: "/manage-subscription" },
      { label: "Logout", to: "/logout" }, // We'll intercept this
    ],
  },
];

const SideBar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  const toggleMenu = (label: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  // Handle logout click: call context logout and redirect to login
  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      // Optionally show error toast/alert here
    }
  };

  return (
    <div className="w-64 h-screen bg-bg-main shadow-lg px-4 pt-18 overflow-y-auto">
      {menu.map((section) => (
        <div key={section.title} className="mb-4">
          <h2 className="text-xs text-secondary-text font-semibold uppercase mb-2">
            {section.title}
          </h2>

          {section.links.map((link) =>
            link.subLinks ? (
              <div key={link.label} className="ml-1 mb-1">
                <button
                  onClick={() => toggleMenu(link.label)}
                  className="flex items-center justify-between w-full text-sm font-medium text-secondary-text px-2 py-1 hover:bg-secondary-text hover:text-bg-main rounded"
                >
                  {link.label}
                  {openMenus[link.label] ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
                <div
                  className={clsx(
                    "ml-4 transition-all duration-300 overflow-hidden",
                    openMenus[link.label] ? "max-h-[500px] mt-1" : "max-h-0"
                  )}
                >
                  {link.subLinks.map((sub) => (
                    <Link
                      key={sub.to}
                      to={sub.to}
                      className={clsx(
                        "block text-sm px-2 py-1 rounded hover:bg-secondary-text hover:text-bg-main",
                        location.pathname === sub.to
                          ? "bg-secondary-text text-bg-main font-semibold"
                          : "text-secondary-text"
                      )}
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : link.label === "Logout" ? (
              // Replace Logout link with button
              <button
                key="logout-button"
                onClick={handleLogout}
                className="w-full text-left text-sm px-2 py-1 rounded hover:bg-secondary-text hover:text-bg-main text-secondary-text"
              >
                Logout
              </button>
            ) : (
              <Link
                key={link.to}
                to={link.to}
                className={clsx(
                  "block text-sm px-2 py-1 rounded hover:bg-secondary-text hover:text-bg-main",
                  location.pathname === link.to
                    ? "bg-secondary-text text-bg-main font-semibold"
                    : "text-secondary-text"
                )}
              >
                {link.label}
              </Link>
            )
          )}
        </div>
      ))}
    </div>
  );
};

export default SideBar;
