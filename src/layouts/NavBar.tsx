import { useState } from "react";
import { Menu, ExternalLink } from "lucide-react";
import clsx from "clsx";
import useGeneralSettings from "../hooks/useGeneralSettings";
import { useI18n } from "../i18n/context";
import { LANGS, type Lang } from "../i18n/dictionaries";
import { useToast } from "../components/toastContext";

const NavBar = ({ onMenu }: { onMenu: () => void }) => {
  const { shop, loading, updateShop } = useGeneralSettings();
  const { t, lang, setLang } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const togglePublish = async () => {
    if (!shop) return;
    setBusy(true);
    try {
      await updateShop({ published: !shop.published });
      toast.show(t("common.saved"));
    } catch (e) {
      toast.show(e instanceof Error ? e.message : t("common.error"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <header className="no-print flex h-16 w-full items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button className="icon-button lg:hidden" onClick={onMenu} aria-label={t("nav.menu")}>
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base font-semibold text-title sm:text-lg">
          {loading && !shop ? t("common.loading") : shop?.name ?? "Souk Express"}
        </h1>
        {shop ? (
          <span
            className={clsx(
              "hidden rounded-full px-2 py-0.5 text-xs font-medium sm:inline",
              shop.published ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"
            )}
          >
            {shop.published ? t("nav.published") : t("nav.unpublished")}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <select
          aria-label={t("common.language")}
          className="h-9 rounded-md border border-gray-300 bg-white px-2 text-sm"
          value={lang}
          onChange={(e) => setLang(e.target.value as Lang)}
        >
          {LANGS.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
        {shop ? (
          <>
            <a
              className="secondary-button hidden h-9 items-center gap-2 sm:inline-flex"
              href={`/s/${shop.slug}`}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink className="h-4 w-4" />
              {t("nav.viewStore")}
            </a>
            {!shop.published ? (
              <button className="main-button h-9 btn-disabled" disabled={busy} onClick={togglePublish}>
                {t("nav.publish")}
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </header>
  );
};

export default NavBar;
