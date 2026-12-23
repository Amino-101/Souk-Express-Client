import { NavLink, useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  LayoutDashboard,
  ShoppingBag,
  FileText,
  Package,
  Tags,
  SlidersHorizontal,
  TicketPercent,
  Store,
  Truck,
  CreditCard,
  Clock,
  Mail,
  LogOut,
  ExternalLink,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useI18n } from "../i18n/context";
import useGeneralSettings from "../hooks/useGeneralSettings";
import Logo from "../assets/logo.svg";

type Item = { label: string; to: string; icon: React.ComponentType<{ className?: string }>; end?: boolean };

const SideBar = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { t } = useI18n();
  const { shop } = useGeneralSettings();

  const sections: { title: string; items: Item[] }[] = [
    { title: t("nav.overview"), items: [{ label: t("nav.dashboard"), to: "/", icon: LayoutDashboard, end: true }] },
    {
      title: t("nav.sell"),
      items: [
        { label: t("nav.orders"), to: "/orders", icon: ShoppingBag },
        { label: t("nav.invoices"), to: "/invoices", icon: FileText },
      ],
    },
    {
      title: t("nav.catalog"),
      items: [
        { label: t("nav.products"), to: "/products", icon: Package },
        { label: t("nav.categories"), to: "/catalog/categories", icon: Tags },
        { label: t("nav.fields"), to: "/catalog/fields", icon: SlidersHorizontal },
      ],
    },
    {
      title: t("nav.marketing"),
      items: [{ label: t("nav.promo"), to: "/marketing/promo-codes", icon: TicketPercent }],
    },
    {
      title: t("nav.settings"),
      items: [
        { label: t("nav.store"), to: "/settings/store", icon: Store },
        { label: t("nav.delivery"), to: "/settings/delivery", icon: Truck },
        { label: t("nav.payments"), to: "/settings/payments", icon: CreditCard },
        { label: t("nav.general"), to: "/settings/general", icon: Clock },
        { label: "E-mail", to: "/settings/email", icon: Mail },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <>
      {/* mobile overlay */}
      <div
        className={clsx("fixed inset-0 z-30 bg-black/40 lg:hidden no-print", open ? "block" : "hidden")}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={clsx(
          "no-print fixed inset-y-0 start-0 z-40 flex w-64 flex-col bg-bg-main text-secondary-text transition-transform lg:static lg:translate-x-0",
          open ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full"
        )}
        aria-label={t("nav.menu")}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <img src={Logo} alt="Souk Express" className="h-7 brightness-0 invert" />
          <button className="rounded p-1 hover:bg-white/10 lg:hidden" onClick={onClose} aria-label={t("common.close")}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {sections.map((s) => (
            <div key={s.title} className="mt-4">
              <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{s.title}</div>
              {s.items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    clsx(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive ? "bg-white/10 font-medium text-white" : "hover:bg-white/5 hover:text-white"
                    )
                  }
                >
                  <it.icon className="h-4 w-4 shrink-0" />
                  {it.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          {shop ? (
            <a
              href={`/s/${shop.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/5 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" />
              {t("nav.viewStore")}
            </a>
          ) : null}
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            {t("nav.logout")}
          </button>
        </div>
      </aside>
    </>
  );
};

export default SideBar;
