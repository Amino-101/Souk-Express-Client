import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useI18n } from "../../i18n/context";
import { Field } from "../../components/ui";
import { ApiError } from "../../lib/errors";

const Login = () => {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login({ email, password });
      navigate("/", { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError && err.code === "invalid_credentials" ? t("auth.badCredentials") : err instanceof Error ? err.message : t("common.error");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 className="mb-6 text-center text-xl font-semibold text-title">{t("auth.loginTitle")}</h2>
      {notice ? <p className="mb-4 rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">{notice}</p> : null}
      {error ? <p className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t("common.email")} htmlFor="email">
          <input id="email" type="email" autoComplete="email" required className="main-input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label={t("auth.password")} htmlFor="password">
          <input id="password" type="password" autoComplete="current-password" required className="main-input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button type="submit" disabled={loading} className="main-button btn-disabled w-full py-2.5">
          {loading ? t("common.loading") : t("auth.login")}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-between text-sm">
        <Link to="/forgot-password" className="text-main hover:underline">
          {t("auth.forgot")}
        </Link>
        <span className="text-gray-500">
          {t("auth.noAccount")}{" "}
          <Link to="/register" className="font-medium text-main hover:underline">
            {t("auth.register")}
          </Link>
        </span>
      </div>
    </>
  );
};

export default Login;
