import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { useI18n } from "../../i18n/context";
import { Field } from "../../components/ui";

/** Landing page of the password reset email (Supabase opens a recovery session). */
const ResetPassword = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError(t("auth.passwordShort"));
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (err) return setError(err.message);
    navigate("/", { replace: true });
  };

  return (
    <>
      <h2 className="mb-6 text-center text-xl font-semibold text-title">{t("auth.password")}</h2>
      <form onSubmit={submit} className="space-y-4">
        {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
        <Field label={t("auth.password")} htmlFor="password">
          <input id="password" type="password" autoComplete="new-password" minLength={8} required className="main-input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <button className="main-button btn-disabled w-full py-2.5" disabled={loading}>
          {loading ? t("common.saving") : t("common.save")}
        </button>
      </form>
    </>
  );
};

export default ResetPassword;
