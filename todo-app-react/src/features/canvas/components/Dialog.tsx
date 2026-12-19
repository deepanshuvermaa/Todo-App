import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}

export function Dialog({ title, onClose, children, footer, width = 420 }: DialogProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey, true);
    const focusable = panel.current?.querySelector<HTMLElement>("input, button, [tabindex]");
    focusable?.focus();
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div className="lc-dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} className="lc-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} style={{ maxWidth: width }}>
        <header className="lc-dialog-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="lc-icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <div className="lc-dialog-body">{children}</div>
        {footer && <footer className="lc-dialog-footer">{footer}</footer>}
      </div>
    </div>
  );
}

interface PromptProps {
  title: string;
  label: string;
  initialValue: string;
  confirmLabel?: string;
  maxLength?: number;
  onConfirm: (value: string) => void;
  onClose: () => void;
}

export function PromptDialog({ title, label, initialValue, confirmLabel = "Save", maxLength = 200, onConfirm, onClose }: PromptProps) {
  const [value, setValue] = useState(initialValue);
  const inputId = useId();
  const submit = () => {
    const v = value.trim();
    if (!v) return;
    onConfirm(v);
    onClose();
  };
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="lc-button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="lc-button lc-button-primary" onClick={submit} disabled={!value.trim()}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <label htmlFor={inputId} className="lc-label">
        {label}
      </label>
      <input
        id={inputId}
        className="lc-input"
        value={value}
        maxLength={maxLength}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        onFocus={(e) => e.currentTarget.select()}
      />
    </Dialog>
  );
}

interface ConfirmProps {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ title, message, confirmLabel, danger, onConfirm, onClose }: ConfirmProps) {
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="lc-button" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={`lc-button ${danger ? "lc-button-danger" : "lc-button-primary"}`}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="lc-dialog-text">{message}</p>
    </Dialog>
  );
}
