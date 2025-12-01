import React, { useEffect, useMemo, useState } from "react";
import useGeneralSettings from "../../hooks/useGeneralSettings";

const MarketPlace: React.FC = () => {
  const { user, loading, error, updateMarketplaceName, clearError } =
    useGeneralSettings();

  const [name, setName] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.marketplaceName) setName(user.marketplaceName);
  }, [user?.marketplaceName]);

  const marketplaceId = user?._id ?? "";

  const isPristine = useMemo(
    () => (user?.marketplaceName ?? "") === name.trim(),
    [user?.marketplaceName, name]
  );

  const canSave = useMemo(
    () => !loading && !submitting && !isPristine && name.trim().length > 0,
    [loading, submitting, isPristine, name]
  );

  const onSave = async () => {
    try {
      setSubmitting(true);
      await updateMarketplaceName(name.trim());
    } catch {
      // error is surfaced via context `error`; optionally handle local toasts here
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-fit flex flex-col items-left px-12 py-8">
      <div className="text-left mb-12">
        <h1 className="text-2xl font-semibold text-bg-main mb-1">
          {user?.marketplaceName ?? (loading ? "Loading…" : "Marketplace")}
        </h1>
        <p className="text-sm text-gray-500">
          You can choose the right name for your business, be creative!
        </p>
        {error && (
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
        )}
      </div>

      <div className="section-card gap-12 py-20 pb-64">
        <div>
          <label htmlFor="marketplaceName" className="form-label">
            MarketPlace Name
          </label>
          <input
            type="text"
            id="marketplaceName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading || submitting}
            className="mt-1 main-input w-full disabled:opacity-70"
            placeholder="Enter your marketplace name"
          />
          <p className="mt-1 text-xs text-gray-400">
            Current: {user?.marketplaceName ?? "—"}
          </p>
        </div>

        <div>
          <label htmlFor="marketplaceId" className="form-label">
            MarketPlace ID
          </label>
          <input
            type="text"
            id="marketplaceId"
            value={marketplaceId}
            readOnly
            className="mt-1 main-input w-full bg-gray-100 cursor-not-allowed"
          />
        </div>
      </div>

      <div className="mt-12 flex justify-end">
        <button className="main-button" onClick={onSave} disabled={!canSave}>
          {submitting ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </div>
  );
};

export default MarketPlace;
