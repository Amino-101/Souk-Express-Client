import React, { useEffect, useRef } from "react";

type ModalSize = "sm" | "md" | "lg";
const SIZE_TO_MAX = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg" } as const;

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  closeOnOverlay?: boolean;
};

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnOverlay = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocus.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const toFocus =
      containerRef.current?.querySelector<HTMLElement>(
        "[data-autofocus='true']"
      ) ?? containerRef.current;
    toFocus?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      prevFocus.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "modal-title" : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      {/* Overlay */}
      <div
        className="modal-overlay"
        onClick={closeOnOverlay ? onClose : undefined}
      />

      {/* Panel */}
      <div
        ref={containerRef}
        tabIndex={-1}
        className={`modal-panel ${SIZE_TO_MAX[size]}`}
      >
        {(title || description) && (
          <header className="mb-4">
            {title && (
              <h3
                id="modal-title"
                className="text-lg font-semibold text-bg-main"
              >
                {title}
              </h3>
            )}
            {description && (
              <p className="mt-1 text-sm text-gray-600">{description}</p>
            )}
          </header>
        )}

        {children && <div>{children}</div>}

        {footer && <div className="dialog-footer">{footer}</div>}
      </div>
    </div>
  );
};
