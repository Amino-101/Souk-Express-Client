import React, { useEffect, useMemo, useState } from "react";
import useGeneralSettings from "../../hooks/useGeneralSettings";

const OutGoingEmail: React.FC = () => {
  const { user, loading, error, updateMailingInfo, clearError } =
    useGeneralSettings();

  const [mailingName, setMailingName] = useState<string>("");
  const [mailingAddress, setMailingAddress] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setMailingName(user.mailingName ?? "");
      setMailingAddress(user.mailingAddress ?? "");
    }
  }, [user]);

  const isPristine = useMemo(() => {
    const currentName = user?.mailingName ?? "";
    const currentAddress = user?.mailingAddress ?? "";
    return (
      currentName.trim() === mailingName.trim() &&
      currentAddress.trim() === mailingAddress.trim()
    );
  }, [user?.mailingName, user?.mailingAddress, mailingName, mailingAddress]);

  const canSave = useMemo(
    () =>
      !loading &&
      !submitting &&
      !isPristine &&
      mailingName.trim().length > 0 &&
      mailingAddress.trim().length > 0,
    [loading, submitting, isPristine, mailingName, mailingAddress]
  );

  const onSave = async () => {
    try {
      setSubmitting(true);
      await updateMailingInfo({
        mailingName: mailingName.trim(),
        mailingAddress: mailingAddress.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-fit flex flex-col items-left px-12 py-8">
      <div className="text-left mb-12">
        <h1 className="text-2xl font-semibold text-bg-main mb-1">
          Outgoing Email Settings
        </h1>
        <p className="text-sm text-gray-500">
          Set the name and email address that will be used as your business
          sender when emailing clients. You can change these anytime.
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
          <label htmlFor="mailingName" className="form-label">
            Sender Name
          </label>
          <input
            type="text"
            id="mailingName"
            value={mailingName}
            onChange={(e) => setMailingName(e.target.value)}
            disabled={loading || submitting}
            className="mt-1 main-input w-full disabled:opacity-70"
            placeholder="e.g. Amino Store Support"
          />
          <p className="mt-1 text-xs text-gray-400">
            Current: {user?.mailingName ?? "—"}
          </p>
        </div>

        <div>
          <label htmlFor="mailingAddress" className="form-label">
            Sender Email Address
          </label>
          <input
            type="email"
            id="mailingAddress"
            value={mailingAddress}
            onChange={(e) => setMailingAddress(e.target.value)}
            disabled={loading || submitting}
            className="mt-1 main-input w-full disabled:opacity-70"
            placeholder="e.g. support@yourstore.com"
          />
          <p className="mt-1 text-xs text-gray-400">
            Current: {user?.mailingAddress ?? "—"}
          </p>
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

export default OutGoingEmail;
