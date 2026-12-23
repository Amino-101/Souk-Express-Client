import { useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import clsx from "clsx";
import useGeneralSettings from "../../hooks/useGeneralSettings";
import { useI18n } from "../../i18n/context";
import { useToast } from "../../components/toastContext";
import { Card, ErrorBanner, Field, PageHeader, Spinner, Toggle } from "../../components/ui";
import type { WorkingDays } from "../../models/GeneralSettingsModels";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
const MAPS_EMBED_KEY = import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY;

const PRESETS: { key: string; days: (typeof DAYS)[number][] }[] = [
  { key: "hours.presetWeek", days: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] },
  { key: "hours.presetWeekdays", days: ["monday", "tuesday", "wednesday", "thursday", "friday"] },
  { key: "hours.presetAll", days: [...DAYS] },
];

function mapSrc(location: string, address: string): string | null {
  const q = (location || address).trim();
  if (!q) return null;
  if (/google\.[a-z.]+\/maps\/embed/i.test(q)) return q;
  if (MAPS_EMBED_KEY) {
    return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(MAPS_EMBED_KEY)}&q=${encodeURIComponent(q)}`;
  }
  return null;
}

/** Opening hours and map location of the shop. */
const GeneralSettings = () => {
  const { shop, loading, error, updateShop, refresh } = useGeneralSettings();
  const { t, lang } = useI18n();
  const toast = useToast();

  const [days, setDays] = useState<WorkingDays>({ monday: true, tuesday: true, wednesday: true, thursday: true, friday: true, saturday: true, sunday: false });
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("19:00");
  const [is247, setIs247] = useState(false);
  const [online, setOnline] = useState(false);
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!shop) return;
    setDays({ ...shop.working_days });
    setFrom(shop.working_hours?.from || "09:00");
    setTo(shop.working_hours?.to || "19:00");
    setIs247(shop.works_24_7);
    setOnline(shop.online);
    setLocation(shop.location);
  }, [shop]);

  const locale = lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN";
  const dayName = useMemo(
    () => (d: (typeof DAYS)[number]) =>
      new Date(2024, 0, 1 + DAYS.indexOf(d)).toLocaleDateString(locale, { weekday: "long" }),
    [locale]
  );

  if (!shop) return loading ? <Spinner /> : <ErrorBanner error={error} onRetry={refresh} />;

  const noDay = !is247 && !DAYS.some((d) => days[d]);
  const badTime = !is247 && from >= to;
  const preview = online ? null : mapSrc(location, [shop.address, shop.city].filter(Boolean).join(", "));

  const save = async () => {
    setSaving(true);
    try {
      await updateShop({
        working_days: days,
        working_hours: is247 ? { from: "00:00", to: "23:59" } : { from, to },
        works_24_7: is247,
        online,
        location: online ? "" : location.trim(),
      });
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
        title={t("hours.title")}
        subtitle={t("hours.subtitle")}
        actions={
          <button className="main-button btn-disabled" disabled={saving || noDay || badTime} onClick={save}>
            {saving ? t("common.saving") : t("common.save")}
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("hours.openingHours")}>
          <div className="space-y-5">
            <Toggle checked={is247} onChange={setIs247} label={t("hours.open247")} />

            {!is247 ? (
              <>
                <div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        className="ghost-button btn-sm border border-gray-200"
                        onClick={() => setDays(Object.fromEntries(DAYS.map((d) => [d, p.days.includes(d)])) as WorkingDays)}
                      >
                        {t(p.key)}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {DAYS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={days[d]}
                        onClick={() => setDays((x) => ({ ...x, [d]: !x[d] }))}
                        className={clsx(
                          "rounded-full border px-3 py-1.5 text-sm capitalize",
                          days[d] ? "border-main bg-main text-white" : "border-gray-200 bg-white text-gray-600"
                        )}
                      >
                        {dayName(d)}
                      </button>
                    ))}
                  </div>
                  {noDay ? <p className="mt-2 text-sm text-rose-600">{t("hours.pickDay")}</p> : null}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Field label={t("hours.from")} htmlFor="from">
                    <input id="from" type="time" className="main-input" value={from} onChange={(e) => setFrom(e.target.value)} />
                  </Field>
                  <Field label={t("hours.to")} htmlFor="to">
                    <input id="to" type="time" className={`main-input ${badTime ? "border-rose-400" : ""}`} value={to} onChange={(e) => setTo(e.target.value)} />
                  </Field>
                </div>
                {badTime ? <p className="text-sm text-rose-600">{t("hours.badTime")}</p> : null}
              </>
            ) : null}
          </div>
        </Card>

        <Card title={t("hours.location")}>
          <div className="space-y-4">
            <Toggle checked={online} onChange={setOnline} label={t("hours.onlineOnly")} hint={t("hours.onlineHint")} />
            {!online ? (
              <>
                <Field label={t("hours.mapLink")} htmlFor="loc" hint={t("hours.mapHint")}>
                  <input id="loc" dir="ltr" className="main-input" placeholder="https://maps.app.goo.gl/…" value={location} onChange={(e) => setLocation(e.target.value)} />
                </Field>
                {preview ? (
                  <iframe title="map" src={preview} className="h-64 w-full rounded-lg border border-gray-200" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                ) : location.trim().startsWith("http") ? (
                  <a href={location.trim()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-main hover:underline">
                    <ExternalLink className="h-4 w-4" /> {t("hours.openMap")}
                  </a>
                ) : null}
                <p className="text-xs text-gray-500">{t("hours.addressInStore")}</p>
              </>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default GeneralSettings;
