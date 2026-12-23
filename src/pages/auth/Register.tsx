import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useI18n } from "../../i18n/context";
import { Field } from "../../components/ui";

const Register = () => {
  const { signUp } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError(t("auth.passwordShort"));
    if (password !== confirmPassword) return setError(t("auth.passwordsMismatch"));

    try {
      setLoading(true);
      const { signedIn } = await signUp({ email, password, shopName });
      if (signedIn) navigate("/", { replace: true });
      else navigate("/login", { replace: true, state: { notice: t("auth.checkEmail") } });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 className="text-center text-xl font-semibold text-title">{t("auth.registerTitle")}</h2>
      <p className="mb-6 mt-1 text-center text-sm text-gray-500">{t("auth.registerSubtitle")}</p>
      {error ? <p className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <Field label={t("auth.shopName")} htmlFor="shopName">
          <input id="shopName" required maxLength={120} className="main-input" placeholder="Ex. Épicerie Ben Salah" value={shopName} onChange={(e) => setShopName(e.target.value)} />
        </Field>
        <Field label={t("common.email")} htmlFor="email">
          <input id="email" type="email" autoComplete="email" required className="main-input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label={t("auth.password")} htmlFor="password">
          <input id="password" type="password" autoComplete="new-password" required minLength={8} className="main-input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label={t("auth.confirmPassword")} htmlFor="confirmPassword">
          <input id="confirmPassword" type="password" autoComplete="new-password" required className="main-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        </Field>
        <button type="submit" className="main-button btn-disabled w-full py-2.5" disabled={loading}>
          {loading ? t("common.loading") : t("auth.register")}
        </button>
      </form>

      <div className="mt-5 text-center text-sm text-gray-500">
        {t("auth.haveAccount")}{" "}
        <Link to="/login" className="font-medium text-main hover:underline">
          {t("auth.login")}
        </Link>
      </div>
    </>
  );
};

export default Register;
