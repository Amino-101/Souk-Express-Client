import { useEffect, useRef, useState } from "react";
import { Copy, Upload } from "lucide-react";
import useGeneralSettings from "../../hooks/useGeneralSettings";
import { useI18n } from "../../i18n/context";
import { LANGS, type Lang } from "../../i18n/dictionaries";
import { useToast } from "../../components/toastContext";
import { Card, ErrorBanner, Field, PageHeader, Spinner, Toggle } from "../../components/ui";
import shopService from "../../services/Shop/shopService";
import { GOVERNORATES, normalizeTnPhone } from "../../lib/tunisia";
import type { ShopPatch } from "../../models/ShopModels";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

const StoreSettings = () => {
  const { shop, loading, error, updateShop, refresh } = useGeneralSettings();
  const { t, lang } = useI18n();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ShopPatch>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (shop) {
      setForm({
        name: shop.name, slug: shop.slug, tagline: shop.tagline, about: shop.about, logo_url: shop.logo_url,
        primary_color: shop.primary_color, language: shop.language, phone: shop.phone, whatsapp: shop.whatsapp,
        email: shop.email, facebook_url: shop.facebook_url, instagram_url: shop.instagram_url, tiktok_url: shop.tiktok_url,
        address: shop.address, city: shop.city, governorate: shop.governorate, published: shop.published,
      });
    }
  }, [shop]);

  if (!shop) return loading ? <Spinner /> : <ErrorBanner error={error} onRetry={refresh} />;

  const set = <K extends keyof ShopPatch>(k: K, v: ShopPatch[K]) => setForm((f) => ({ ...f, [k]: v }));
  const slugOk = SLUG_RE.test(form.slug ?? "");
  const phoneOk = !form.phone || normalizeTnPhone(form.phone) !== null;
  const waOk = !form.whatsapp || normalizeTnPhone(form.whatsapp) !== null;
  const storeUrl = `${window.location.origin}/s/${form.slug ?? shop.slug}`;

  const save = async () => {
    setSaving(true);
    try {
      await updateShop({
        ...form,
        phone: form.phone ? normalizeTnPhone(form.phone) ?? form.phone : "",
        whatsapp: form.whatsapp ? normalizeTnPhone(form.whatsapp) ?? form.whatsapp : "",
      });
      toast.show(t("common.saved"));
    } catch (e) {
      toast.show(e instanceof Error ? e.message : t("common.error"), "error");
    } finally {
      setSaving(false);
    }
  };

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await shopService.uploadImage(file, "branding");
      set("logo_url", url);
    } catch (e) {
      toast.show(e instanceof Error ? e.message : t("common.error"), "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div>
      <PageHeader
        title={t("store.title")}
        subtitle={t("store.subtitle")}
        actions={
          <button className="main-button btn-disabled" disabled={saving || !slugOk || !phoneOk || !waOk || !form.name?.trim()} onClick={save}>
            {saving ? t("common.saving") : t("common.save")}
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title={t("store.identity")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("store.name")} htmlFor="name">
                <input id="name" className="main-input" maxLength={120} value={form.name ?? ""} onChange={(e) => set("name", e.target.value)} />
              </Field>
              <Field label={t("store.slug")} htmlFor="slug" hint={slugOk ? storeUrl : t("store.slugHint")}>
                <input
                  id="slug"
                  dir="ltr"
                  className={`main-input ${slugOk ? "" : "border-rose-400"}`}
                  value={form.slug ?? ""}
                  onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                />
              </Field>
              <Field label={t("store.tagline")} htmlFor="tagline" className="sm:col-span-2">
                <input id="tagline" className="main-input" maxLength={160} value={form.tagline ?? ""} onChange={(e) => set("tagline", e.target.value)} />
              </Field>
              <Field label={t("store.about")} htmlFor="about" className="sm:col-span-2">
                <textarea id="about" rows={4} className="main-input" value={form.about ?? ""} onChange={(e) => set("about", e.target.value)} />
              </Field>
              <Field label={t("common.language")} htmlFor="lang">
                <select id="lang" className="main-input" value={form.language ?? "fr"} onChange={(e) => set("language", e.target.value as Lang)}>
                  {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
                </select>
              </Field>
              <Field label={t("store.color")} htmlFor="color">
                <div className="flex items-center gap-2">
                  <input id="color" type="color" className="h-9 w-12 cursor-pointer rounded border border-gray-300" value={form.primary_color ?? "#0f766e"} onChange={(e) => set("primary_color", e.target.value)} />
                  <span className="font-mono text-sm text-gray-500">{form.primary_color}</span>
                </div>
              </Field>
            </div>
          </Card>

          <Card title={t("store.contact")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("store.whatsapp")} htmlFor="wa" hint={waOk ? t("sf.phoneHint") : "✗ " + t("sf.phoneHint")}>
                <input id="wa" dir="ltr" inputMode="tel" className={`main-input ${waOk ? "" : "border-rose-400"}`} value={form.whatsapp ?? ""} onChange={(e) => set("whatsapp", e.target.value)} />
              </Field>
              <Field label={t("common.phone")} htmlFor="ph">
                <input id="ph" dir="ltr" inputMode="tel" className={`main-input ${phoneOk ? "" : "border-rose-400"}`} value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
              </Field>
              <Field label={t("common.email")} htmlFor="em">
                <input id="em" type="email" className="main-input" value={form.email ?? ""} onChange={(e) => set("email", e.target.value)} />
              </Field>
              <Field label={t("store.facebook")} htmlFor="fb">
                <input id="fb" dir="ltr" className="main-input" placeholder="https://facebook.com/…" value={form.facebook_url ?? ""} onChange={(e) => set("facebook_url", e.target.value)} />
              </Field>
              <Field label={t("store.instagram")} htmlFor="ig">
                <input id="ig" dir="ltr" className="main-input" placeholder="https://instagram.com/…" value={form.instagram_url ?? ""} onChange={(e) => set("instagram_url", e.target.value)} />
              </Field>
              <Field label={t("store.tiktok")} htmlFor="tt">
                <input id="tt" dir="ltr" className="main-input" placeholder="https://tiktok.com/@…" value={form.tiktok_url ?? ""} onChange={(e) => set("tiktok_url", e.target.value)} />
              </Field>
            </div>
          </Card>

          <Card title={t("store.location")}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={t("common.address")} htmlFor="addr" className="sm:col-span-3">
                <input id="addr" className="main-input" value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} />
              </Field>
              <Field label={t("common.city")} htmlFor="city">
                <input id="city" className="main-input" value={form.city ?? ""} onChange={(e) => set("city", e.target.value)} />
              </Field>
              <Field label={t("common.governorate")} htmlFor="gov">
                <select id="gov" className="main-input" value={form.governorate ?? ""} onChange={(e) => set("governorate", e.target.value || null)}>
                  <option value="">—</option>
                  {GOVERNORATES.map((g) => <option key={g.code} value={g.code}>{lang === "ar" ? g.ar : g.fr}</option>)}
                </select>
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title={t("store.publishTitle")}>
            <Toggle
              checked={Boolean(form.published)}
              onChange={(v) => set("published", v)}
              label={form.published ? t("nav.published") : t("nav.unpublished")}
              hint={t("store.publishHint")}
            />
            <div className="mt-4 flex gap-2">
              <input readOnly dir="ltr" className="main-input text-xs" value={storeUrl} />
              <button className="icon-button" aria-label={t("common.copy")} onClick={() => { void navigator.clipboard.writeText(storeUrl); toast.show(t("common.copied")); }}>
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </Card>

          <Card title={t("store.logo")}>
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50" style={{ backgroundColor: form.logo_url ? undefined : form.primary_color }}>
                {form.logo_url ? <img src={form.logo_url} alt="" className="h-full w-full object-contain" /> : <span className="text-2xl font-bold text-white">{(form.name ?? "S").slice(0, 1).toUpperCase()}</span>}
              </div>
              <div className="flex flex-col gap-2">
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => onLogo(e.target.files?.[0])} />
                <button className="secondary-button btn-sm inline-flex items-center gap-1" disabled={uploading} onClick={() => fileRef.current?.click()}>
                  {uploading ? <Spinner /> : <Upload className="h-4 w-4" />} {t("store.upload")}
                </button>
                {form.logo_url ? <button className="ghost-button btn-sm" onClick={() => set("logo_url", "")}>{t("store.remove")}</button> : null}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StoreSettings;
