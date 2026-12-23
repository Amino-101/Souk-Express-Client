import { useEffect, useState } from "react";
import useGeneralSettings from "../../hooks/useGeneralSettings";
import { usePaymentSettings, useSavePaymentSettings } from "../../hooks/useCommerce";
import { useI18n } from "../../i18n/context";
import { useToast } from "../../components/toastContext";
import { Card, ErrorBanner, Field, PageHeader, Spinner, Toggle } from "../../components/ui";
import { parseMoney } from "../../lib/money";
import { VAT_RATES } from "../../lib/tunisia";
import { PAYMENT_API_URL } from "../../lib/supabase";

// Tunisian matricule fiscal, e.g. 1234567/A/M/000 (separators optional)
const MF_RE = /^\d{7}\s*\/?\s*[A-Z]\s*\/?\s*[A-Z]\s*\/?\s*[A-Z]?\s*\/?\s*\d{3}$/i;

const PaymentSettings = () => {
  const { shop, loading, error, updateShop, refresh } = useGeneralSettings();
  const { t } = useI18n();
  const toast = useToast();
  const pay = usePaymentSettings();
  const savePay = useSavePaymentSettings();

  const [cod, setCod] = useState(true);
  const [bank, setBank] = useState(false);
  const [rib, setRib] = useState("");
  const [online, setOnline] = useState(false);
  const [minOrder, setMinOrder] = useState("0");
  const [legalName, setLegalName] = useState("");
  const [mf, setMf] = useState("");
  const [vatRegistered, setVatRegistered] = useState(false);
  const [vatRate, setVatRate] = useState(19);
  const [ttc, setTtc] = useState(true);
  const [timbre, setTimbre] = useState("1.000");
  const [prefix, setPrefix] = useState("FAC");
  const [wallet, setWallet] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [sandbox, setSandbox] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!shop) return;
    setCod(shop.cod_enabled); setBank(shop.bank_transfer_enabled); setRib(shop.bank_rib); setOnline(shop.online_payment_enabled);
    setMinOrder(shop.min_order_amount.toFixed(3)); setLegalName(shop.legal_name); setMf(shop.matricule_fiscal);
    setVatRegistered(shop.vat_registered); setVatRate(shop.default_vat_rate); setTtc(shop.prices_include_vat);
    setTimbre(shop.timbre_fiscal.toFixed(3)); setPrefix(shop.invoice_prefix);
  }, [shop]);

  useEffect(() => {
    if (pay.data) { setWallet(pay.data.konnect_wallet_id); setSandbox(pay.data.konnect_sandbox); }
  }, [pay.data]);

  if (!shop) return loading ? <Spinner /> : <ErrorBanner error={error} onRetry={refresh} />;

  const ribDigits = rib.replace(/\D/g, "");
  const ribOk = !bank || ribDigits.length === 20;
  const mfOk = !mf || MF_RE.test(mf.trim());
  const minOk = parseMoney(minOrder) !== null;
  const timbreOk = parseMoney(timbre) !== null;
  const prefixOk = /^[A-Z0-9-]{1,10}$/.test(prefix);
  const atLeastOne = cod || bank || online;
  const valid = ribOk && mfOk && minOk && timbreOk && prefixOk && atLeastOne;

  const save = async () => {
    setSaving(true);
    try {
      await updateShop({
        cod_enabled: cod,
        bank_transfer_enabled: bank,
        bank_rib: ribDigits,
        online_payment_enabled: online,
        min_order_amount: parseMoney(minOrder) ?? 0,
        legal_name: legalName.trim(),
        matricule_fiscal: mf.trim().toUpperCase(),
        vat_registered: vatRegistered,
        default_vat_rate: vatRate,
        prices_include_vat: ttc,
        timbre_fiscal: parseMoney(timbre) ?? 0,
        invoice_prefix: prefix,
      });
      if (online || wallet || apiKey) {
        await savePay.mutateAsync({ walletId: wallet.trim(), apiKey: apiKey.trim() || undefined, sandbox });
        setApiKey("");
      }
      toast.show(t("common.saved"));
    } catch (e) {
      toast.show(e instanceof Error ? e.message : t("common.error"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t("pay.title")}
        subtitle={t("pay.subtitle")}
        actions={
          <button className="main-button btn-disabled" disabled={saving || !valid} onClick={save}>
            {saving ? t("common.saving") : t("common.save")}
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("pay.methods")}>
          <div className="space-y-5">
            <Toggle checked={cod} onChange={setCod} label={t("pay.cod")} hint={t("pay.codHint")} />

            <div>
              <Toggle checked={bank} onChange={setBank} label={t("pay.bank")} />
              {bank ? (
                <Field label={t("pay.rib")} htmlFor="rib" className="mt-3 ps-12" hint={ribOk ? `${ribDigits.length}/20` : `✗ ${ribDigits.length}/20`}>
                  <input id="rib" dir="ltr" inputMode="numeric" className={`main-input font-mono ${ribOk ? "" : "border-rose-400"}`} value={rib} onChange={(e) => setRib(e.target.value)} />
                </Field>
              ) : null}
            </div>

            <div>
              <Toggle checked={online} onChange={setOnline} label={t("pay.online")} hint={t("pay.onlineHint")} />
              {online ? (
                <div className="mt-3 space-y-3 ps-12">
                  {!PAYMENT_API_URL ? <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-800">{t("pay.serverMissing")}</p> : null}
                  <Field label={t("pay.wallet")} htmlFor="wallet">
                    <input id="wallet" dir="ltr" className="main-input font-mono" value={wallet} onChange={(e) => setWallet(e.target.value)} />
                  </Field>
                  <Field label={t("pay.apiKey")} htmlFor="key" hint={pay.data?.has_konnect_api_key ? t("pay.apiKeySet") : undefined}>
                    <input id="key" dir="ltr" type="password" autoComplete="off" className="main-input font-mono" placeholder={pay.data?.has_konnect_api_key ? "••••••••" : ""} value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
                  </Field>
                  <Toggle checked={sandbox} onChange={setSandbox} label={t("pay.sandbox")} />
                </div>
              ) : null}
            </div>

            {!atLeastOne ? <p className="text-sm text-rose-600">{t("pay.methods")} ?</p> : null}

            <Field label={t("pay.minOrder")} htmlFor="min" hint="DT">
              <input id="min" inputMode="decimal" className={`main-input w-40 ${minOk ? "" : "border-rose-400"}`} value={minOrder} onChange={(e) => setMinOrder(e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title={t("pay.tax")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("pay.legalName")} htmlFor="legal" className="sm:col-span-2">
              <input id="legal" className="main-input" value={legalName} onChange={(e) => setLegalName(e.target.value)} />
            </Field>
            <Field label={t("pay.mf")} htmlFor="mf" className="sm:col-span-2" hint="1234567/A/M/000">
              <input id="mf" dir="ltr" className={`main-input font-mono uppercase ${mfOk ? "" : "border-rose-400"}`} value={mf} onChange={(e) => setMf(e.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <Toggle checked={vatRegistered} onChange={setVatRegistered} label={t("pay.vatRegistered")} />
            </div>
            {vatRegistered ? (
              <>
                <Field label={t("pay.vatRate")} htmlFor="vat">
                  <select id="vat" className="main-input" value={vatRate} onChange={(e) => setVatRate(Number(e.target.value))}>
                    {VAT_RATES.map((r) => <option key={r} value={r}>{r} %</option>)}
                  </select>
                </Field>
                <div className="flex items-end pb-2">
                  <Toggle checked={ttc} onChange={setTtc} label={t("pay.pricesIncludeVat")} />
                </div>
              </>
            ) : null}
            <Field label={t("pay.timbre")} htmlFor="timbre" hint="DT">
              <input id="timbre" inputMode="decimal" className={`main-input ${timbreOk ? "" : "border-rose-400"}`} value={timbre} onChange={(e) => setTimbre(e.target.value)} />
            </Field>
            <Field label={t("pay.invoicePrefix")} htmlFor="prefix" hint={`${prefix}-${new Date().getFullYear()}-00001`}>
              <input id="prefix" dir="ltr" className={`main-input uppercase ${prefixOk ? "" : "border-rose-400"}`} value={prefix} onChange={(e) => setPrefix(e.target.value.toUpperCase())} />
            </Field>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default PaymentSettings;
