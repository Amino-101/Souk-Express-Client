import React, { useCallback, useEffect, useMemo, useState } from "react";
import useGeneralSettings from "../../hooks/useGeneralSettings";

type Lang = "ar" | "en" | "fr";
type Days = {
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
};

const LANGUAGE_OPTIONS: ReadonlyArray<{ value: Lang; label: string }> = [
  { value: "ar", label: "Arabic" },
  { value: "en", label: "English" },
  { value: "fr", label: "French" },
];

// Safe, typed read of Vite env
const MAPS_EMBED_KEY: string | undefined = (() => {
  try {
    const meta = import.meta as unknown as {
      env?: Record<string, string | undefined>;
    };
    return meta.env?.VITE_GOOGLE_MAPS_EMBED_KEY;
  } catch {
    return undefined;
  }
})();

function getMapsEmbedSrc(
  location: string | undefined
): { kind: "embed" | "raw" | "link"; src: string } | null {
  const value = (location ?? "").trim();
  if (!value) return null;

  if (MAPS_EMBED_KEY) {
    return {
      kind: "embed",
      src: `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
        MAPS_EMBED_KEY
      )}&q=${encodeURIComponent(value)}`,
    };
  }
  if (/google\.com\/maps\/embed/i.test(value)) {
    return { kind: "raw", src: value };
  }
  return { kind: "link", src: value };
}

type SectionCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};
const SectionCard: React.FC<SectionCardProps> = ({
  title,
  subtitle,
  children,
}) => (
  <div className="section-card">
    <div>
      <h2 className="text-xl font-semibold text-bg-main">{title}</h2>
      {subtitle ? (
        <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
      ) : null}
    </div>
    {children}
  </div>
);

const EMPTY_DAYS: Days = {
  monday: false,
  tuesday: false,
  wednesday: false,
  thursday: false,
  friday: false,
  saturday: false,
  sunday: false,
};

const WEEKDAYS_KEYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
] as const;
const WEEKEND_KEYS = ["saturday", "sunday"] as const;
const ALL_KEYS = [...WEEKDAYS_KEYS, ...WEEKEND_KEYS] as const;

const MarketplacePreferences: React.FC = () => {
  const {
    user,
    loading,
    error,
    clearError,
    updateMarketplaceCurrency,
    updateMarketplaceLanguage,
    updateWorkingHours,
    updateIs24_7,
    updateLocation,
    updateIsOnline,
    updateWorkingDays,
  } = useGeneralSettings();

  // ---------- Local form state ----------
  const [currency, setCurrency] = useState<string>("");
  const [language, setLanguage] = useState<Lang>("en");
  const [fromTime, setFromTime] = useState<string>("09:00");
  const [toTime, setToTime] = useState<string>("17:00");
  const [is247, setIs247] = useState<boolean>(false);
  const [location, setLocation] = useState<string>("");
  const [online, setOnline] = useState<boolean>(false);
  const [days, setDays] = useState<Days>(EMPTY_DAYS);

  // Hydrate when user changes
  useEffect(() => {
    setCurrency(user?.marketplaceCurrency ?? "");
    setLanguage((user?.marketplaceLanguage as Lang | undefined) ?? "en");
    setFromTime(user?.marketplaceWorkingHours?.from ?? "09:00");
    setToTime(user?.marketplaceWorkingHours?.to ?? "17:00");
    setIs247(user?.marketplaceWorks24_7 ?? false);
    setLocation(user?.location ?? "");
    setOnline(user?.online ?? false);
    setDays({
      monday: user?.marketplaceWorkingDays?.monday ?? false,
      tuesday: user?.marketplaceWorkingDays?.tuesday ?? false,
      wednesday: user?.marketplaceWorkingDays?.wednesday ?? false,
      thursday: user?.marketplaceWorkingDays?.thursday ?? false,
      friday: user?.marketplaceWorkingDays?.friday ?? false,
      saturday: user?.marketplaceWorkingDays?.saturday ?? false,
      sunday: user?.marketplaceWorkingDays?.sunday ?? false,
    });
  }, [user]);

  // ---------- Dirty / pristine ----------
  const currencyPristine = useMemo(
    () => (user?.marketplaceCurrency ?? "") === currency.trim(),
    [user, currency]
  );
  const languagePristine = useMemo(
    () => (user?.marketplaceLanguage ?? "en") === language,
    [user, language]
  );
  const hoursPristine = useMemo(() => {
    const uFrom = user?.marketplaceWorkingHours?.from ?? "09:00";
    const uTo = user?.marketplaceWorkingHours?.to ?? "17:00";
    return uFrom === fromTime && uTo === toTime;
  }, [user, fromTime, toTime]);
  const is247Pristine = useMemo(
    () => (user?.marketplaceWorks24_7 ?? false) === is247,
    [user, is247]
  );
  const locationPristine = useMemo(
    () => (user?.location ?? "") === location.trim(),
    [user, location]
  );
  const onlinePristine = useMemo(
    () => (user?.online ?? false) === online,
    [user, online]
  );
  const daysPristine = useMemo(() => {
    const u = user?.marketplaceWorkingDays;
    if (!u) {
      return ALL_KEYS.every((k) => days[k] === false);
    }
    return ALL_KEYS.every((k) => (u[k] ?? false) === days[k]);
  }, [user, days]);

  const somethingChanged = useMemo(() => {
    const hoursChanged = !is247 && !hoursPristine;
    return (
      !currencyPristine ||
      !languagePristine ||
      !is247Pristine ||
      hoursChanged ||
      !onlinePristine ||
      (!online && !locationPristine) ||
      !daysPristine
    );
  }, [
    is247,
    hoursPristine,
    currencyPristine,
    languagePristine,
    is247Pristine,
    onlinePristine,
    online,
    locationPristine,
    daysPristine,
  ]);

  // ---------- Map preview ----------
  const embed = useMemo(
    () => getMapsEmbedSrc(online ? "" : location),
    [online, location]
  );

  // ---------- One-button save ----------
  const [submitting, setSubmitting] = useState(false);

  const onSaveAll = useCallback(async () => {
    if (!somethingChanged) return;
    setSubmitting(true);
    try {
      if (!is247Pristine) {
        await updateIs24_7(is247);
      }
      if (!is247 && !hoursPristine) {
        await updateWorkingHours({ from: fromTime, to: toTime });
      }
      if (!onlinePristine) {
        await updateIsOnline(online);
      }
      if (!online && !locationPristine) {
        await updateLocation(location.trim());
      }
      if (!daysPristine) {
        await updateWorkingDays({ ...days });
      }
      if (!languagePristine) {
        await updateMarketplaceLanguage(language);
      }
      if (!currencyPristine) {
        await updateMarketplaceCurrency(currency.trim());
      }
    } finally {
      setSubmitting(false);
    }
  }, [
    somethingChanged,
    is247Pristine,
    is247,
    updateIs24_7,
    hoursPristine,
    fromTime,
    toTime,
    updateWorkingHours,
    onlinePristine,
    online,
    updateIsOnline,
    locationPristine,
    location,
    updateLocation,
    daysPristine,
    days,
    updateWorkingDays,
    languagePristine,
    language,
    updateMarketplaceLanguage,
    currencyPristine,
    currency,
    updateMarketplaceCurrency,
  ]);

  const canSaveAll = useMemo(
    () =>
      !loading &&
      !submitting &&
      somethingChanged &&
      currency.trim().length > 0 &&
      (online || location.trim().length >= 0),
    [loading, submitting, somethingChanged, currency, online, location]
  );

  // ---------- Working days helpers ----------
  const toggleDay = (key: keyof Days) =>
    setDays((prev) => ({ ...prev, [key]: !prev[key] }));

  const setWeekdays = (checked: boolean) =>
    setDays((prev) => {
      const next: Days = { ...prev };
      WEEKDAYS_KEYS.forEach((k) => {
        next[k] = checked;
      });
      return next;
    });

  const setWeekend = (checked: boolean) =>
    setDays((prev) => {
      const next: Days = { ...prev };
      WEEKEND_KEYS.forEach((k) => {
        next[k] = checked;
      });
      return next;
    });

  const setAllDays = (checked: boolean) =>
    setDays(() => {
      const next: Days = { ...EMPTY_DAYS };
      ALL_KEYS.forEach((k) => {
        next[k] = checked;
      });
      return next;
    });

  return (
    <div className="h-fit flex flex-col items-left px-12 py-8">
      <div className="text-left mb-12">
        <h1 className="text-2xl font-semibold text-bg-main mb-1">
          Preferences
        </h1>
        <p className="text-sm text-gray-500">
          Configure your storefront language, currency, hours, working days, and
          location.
        </p>
        {error ? (
          <div
            className="mt-3 inline-flex items-center gap-2 rounded bg-red-50 px-3 py-1 text-sm text-red-700"
            role="alert"
          >
            <span>{error}</span>
            <button
              onClick={clearError}
              className="underline decoration-red-400 hover:opacity-80"
              type="button"
            >
              dismiss
            </button>
          </div>
        ) : null}
      </div>

      {/* Language & Currency */}
      <SectionCard
        title="Language & Currency"
        subtitle="These settings affect what customers see by default."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {/* Language */}
          <div>
            <label htmlFor="language" className="form-label">
              Language
            </label>
            <select
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Lang)}
              disabled={loading || submitting}
              className="mt-1 main-input w-full disabled:opacity-70"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option value={opt.value} key={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-400">
              Current: {user?.marketplaceLanguage?.toUpperCase() ?? "—"}
            </p>
          </div>

          {/* Currency */}
          <div>
            <label htmlFor="currency" className="form-label">
              Currency
            </label>
            <input
              type="text"
              id="currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              disabled={loading || submitting}
              className="mt-1 main-input w-full disabled:opacity-70"
              placeholder="e.g. USD, EUR, TND"
            />
            <p className="mt-1 text-xs text-gray-400">
              Current: {user?.marketplaceCurrency ?? "—"}
            </p>
          </div>
        </div>
      </SectionCard>

      {/* Working Hours & 24/7 */}
      <div className="mt-12">
        <SectionCard
          title="Working Hours"
          subtitle="Define your opening hours or set your marketplace to 24/7."
        >
          <div className="flex items-center gap-3">
            <input
              id="is247"
              type="checkbox"
              className="w-4 h-4"
              checked={is247}
              onChange={(e) => setIs247(e.target.checked)}
              disabled={loading || submitting}
            />
            <label htmlFor="is247" className="text-sm text-gray-700">
              Open 24/7
            </label>
          </div>

          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-12 mt-6 ${
              is247 ? "opacity-50" : ""
            }`}
          >
            <div>
              <label htmlFor="fromTime" className="form-label">
                From
              </label>
              <input
                type="time"
                id="fromTime"
                value={fromTime}
                onChange={(e) => setFromTime(e.target.value)}
                disabled={loading || submitting || is247}
                className="mt-1 main-input w-full disabled:opacity-70"
              />
            </div>
            <div>
              <label htmlFor="toTime" className="form-label">
                To
              </label>
              <input
                type="time"
                id="toTime"
                value={toTime}
                onChange={(e) => setToTime(e.target.value)}
                disabled={loading || submitting || is247}
                className="mt-1 main-input w-full disabled:opacity-70"
              />
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Working Days */}
      <div className="mt-12">
        <SectionCard
          title="Working Days"
          subtitle="Choose which days your marketplace operates."
        >
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setWeekdays(true)}
              className="px-3 py-1 rounded border hover:bg-gray-50"
              disabled={loading || submitting}
            >
              Weekdays
            </button>
            <button
              type="button"
              onClick={() => setWeekend(true)}
              className="px-3 py-1 rounded border hover:bg-gray-50"
              disabled={loading || submitting}
            >
              Weekend
            </button>
            <button
              type="button"
              onClick={() => setAllDays(true)}
              className="px-3 py-1 rounded border hover:bg-gray-50"
              disabled={loading || submitting}
            >
              All Days
            </button>
            <button
              type="button"
              onClick={() => setAllDays(false)}
              className="px-3 py-1 rounded border hover:bg-gray-50"
              disabled={loading || submitting}
            >
              Clear
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mt-6">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={days.monday}
                onChange={() => toggleDay("monday")}
                disabled={loading || submitting}
              />
              <span>Monday</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={days.tuesday}
                onChange={() => toggleDay("tuesday")}
                disabled={loading || submitting}
              />
              <span>Tuesday</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={days.wednesday}
                onChange={() => toggleDay("wednesday")}
                disabled={loading || submitting}
              />
              <span>Wednesday</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={days.thursday}
                onChange={() => toggleDay("thursday")}
                disabled={loading || submitting}
              />
              <span>Thursday</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={days.friday}
                onChange={() => toggleDay("friday")}
                disabled={loading || submitting}
              />
              <span>Friday</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={days.saturday}
                onChange={() => toggleDay("saturday")}
                disabled={loading || submitting}
              />
              <span>Saturday</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="w-4 h-4"
                checked={days.sunday}
                onChange={() => toggleDay("sunday")}
                disabled={loading || submitting}
              />
              <span>Sunday</span>
            </label>
          </div>
        </SectionCard>
      </div>

      {/* Location & Online */}
      <div className="mt-12">
        <SectionCard
          title="Location"
          subtitle="Provide an address/place name or a Google Maps link. Toggle Online-only if you have no physical location."
        >
          <div className="flex items-center gap-3">
            <input
              id="onlineOnly"
              type="checkbox"
              className="w-4 h-4"
              checked={online}
              onChange={(e) => setOnline(e.target.checked)}
              disabled={loading || submitting}
            />
            <label htmlFor="onlineOnly" className="text-sm text-gray-700">
              Online only (no physical location)
            </label>
          </div>

          <div className={`mt-6 ${online ? "opacity-50" : ""}`}>
            <label htmlFor="location" className="form-label">
              Location (address or Google Maps link)
            </label>
            <input
              type="text"
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              disabled={loading || submitting || online}
              className="mt-1 main-input w-full disabled:opacity-70"
              placeholder="e.g. Avenue Habib Bourguiba, Tunis or a Google Maps URL"
            />
            <p className="mt-1 text-xs text-gray-400">
              Current: {user?.location || "—"}
            </p>

            {!online && embed ? (
              <div className="mt-6">
                {embed.kind === "embed" || embed.kind === "raw" ? (
                  <div className="aspect-video w-full overflow-hidden rounded-lg border">
                    <iframe
                      title="Location preview"
                      src={embed.src}
                      className="w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <a
                    href={embed.src}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 underline"
                  >
                    Open location in Google Maps
                  </a>
                )}
              </div>
            ) : null}
          </div>
        </SectionCard>
      </div>

      {/* Global Save */}
      <div className="mt-12 flex justify-end">
        <button
          className="main-button"
          onClick={onSaveAll}
          disabled={!canSaveAll}
        >
          {submitting ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </div>
  );
};

export default MarketplacePreferences;
