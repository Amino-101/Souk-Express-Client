import { Outlet } from "react-router-dom";
import Logo from "../assets/logo.svg";
import { useI18n } from "../i18n/context";
import { LANGS, type Lang } from "../i18n/dictionaries";

const AuthLayout = () => {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-teal-50 via-white to-amber-50">
      <header className="flex items-center justify-between px-6 py-4">
        <img src={Logo} alt="Souk Express" className="h-8" />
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
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-lg">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AuthLayout;
