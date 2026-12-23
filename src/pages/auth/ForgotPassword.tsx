import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useI18n } from "../../i18n/context";
import { Field } from "../../components/ui";

const ForgotPassword = () => {
  const { resetPassword } = useAuth();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 className="mb-6 text-center text-xl font-semibold text-title">{t("auth.forgot")}</h2>
      {sent ? (
        <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">{t("auth.resetSent")}</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
          <Field label={t("common.email")} htmlFor="email">
            <input id="email" type="email" required className="main-input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <button className="main-button btn-disabled w-full py-2.5" disabled={loading}>
            {loading ? t("common.loading") : t("common.next")}
          </button>
        </form>
      )}
      <div className="mt-5 text-center text-sm">
        <Link to="/login" className="text-main hover:underline">
          {t("common.back")}
        </Link>
      </div>
    </>
  );
};

export default ForgotPassword;
