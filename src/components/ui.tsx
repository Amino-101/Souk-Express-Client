import React from "react";
import clsx from "clsx";
import { useI18n } from "../i18n/context";
import type { OrderStatus, PaymentStatus } from "../models/OrderModels";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-title">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-gray-500">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  title,
  subtitle,
  actions,
  children,
  className,
  padded = true,
}: {
  title?: React.ReactNode;
  subtitle?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={clsx("rounded-xl border border-gray-200 bg-white shadow-sm", className)}>
      {title || actions ? (
        <header className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            {title ? <h2 className="text-base font-semibold text-title">{title}</h2> : null}
            {subtitle ? <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p> : null}
          </div>
          {actions}
        </header>
      ) : null}
      <div className={padded ? "p-5" : undefined}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "default" | "warn" | "good";
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</div>
      <div
        className={clsx(
          "mt-2 text-2xl font-semibold tabular-nums",
          tone === "warn" ? "text-amber-600" : tone === "good" ? "text-emerald-700" : "text-title"
        )}
      >
        {value}
      </div>
      {hint ? <div className="mt-1 text-xs text-gray-400">{hint}</div> : null}
    </div>
  );
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: "bg-sky-50 text-sky-700 ring-sky-200",
  confirmed: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  preparing: "bg-violet-50 text-violet-700 ring-violet-200",
  shipped: "bg-amber-50 text-amber-700 ring-amber-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  returned: "bg-rose-50 text-rose-700 ring-rose-200",
  cancelled: "bg-gray-100 text-gray-600 ring-gray-200",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n();
  return (
    <span className={clsx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", STATUS_STYLE[status])}>
      {t(`status.${status}`)}
    </span>
  );
}

const PAY_STYLE: Record<PaymentStatus, string> = {
  pending: "text-gray-500",
  paid: "text-emerald-700",
  failed: "text-rose-600",
  refunded: "text-gray-500",
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const { t } = useI18n();
  return <span className={clsx("text-xs font-medium", PAY_STYLE[status])}>{t(`payment.${status}`)}</span>;
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="text-sm font-medium text-gray-700">{title}</div>
      {children ? <div className="text-sm text-gray-500">{children}</div> : null}
    </div>
  );
}

export function ErrorBanner({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n();
  if (!error) return null;
  const msg = error instanceof Error ? error.message : t("common.error");
  return (
    <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      <span>{msg}</span>
      {onRetry ? (
        <button className="font-medium underline" onClick={onRetry} type="button">
          {t("common.retry")}
        </button>
      ) : null}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={clsx("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent", className)}
    />
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className={clsx("flex items-start gap-3", disabled ? "opacity-60" : "cursor-pointer")}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={clsx(
          "relative mt-0.5 inline-flex h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-main" : "bg-gray-300"
        )}
      >
        <span
          className={clsx(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
            checked ? "start-[18px]" : "start-0.5"
          )}
        />
      </button>
      {label || hint ? (
        <span>
          {label ? <span className="block text-sm font-medium text-gray-800">{label}</span> : null}
          {hint ? <span className="block text-xs text-gray-500">{hint}</span> : null}
        </span>
      ) : null}
    </label>
  );
}

export function Field({
  label,
  hint,
  children,
  htmlFor,
  className,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <div className={clsx("flex flex-col gap-1", className)}>
      <label className="form-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className="form-hint">{hint}</p> : null}
    </div>
  );
}
