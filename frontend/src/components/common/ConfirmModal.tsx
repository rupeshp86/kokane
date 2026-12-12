import React from "react";
import { AlertTriangle } from "lucide-react";

export function ConfirmModal({
  title,
  message,
  confirmText = "Confirm",
  tone = "danger",
  onClose,
  onConfirm
}: {
  title: string;
  message: string;
  confirmText?: string;
  tone?: "danger" | "teal" | "amber";
  onClose: () => void;
  onConfirm: () => void;
}) {
  const isDanger = tone === "danger";
  const iconColor = isDanger ? "#dc2626" : tone === "amber" ? "#d97706" : "var(--app-teal)";
  const iconBg = isDanger ? "#fee2e2" : tone === "amber" ? "#fef3c7" : "var(--app-teal-soft)";
  const btnBg = isDanger ? "#dc2626" : tone === "amber" ? "#d97706" : "var(--app-teal)";

  return (
    <div className="modal-layer" style={{ zIndex: 150 }}>
      <div className="drawer-scrim" onClick={onClose} style={{ zIndex: 151, background: "var(--app-scrim-bg)", backdropFilter: "var(--app-scrim-blur)", WebkitBackdropFilter: "var(--app-scrim-blur)" }} />
      <div
        className="confirm-modal-box"
        style={{
          background: "white",
          padding: "24px 28px",
          borderRadius: 14,
          width: "min(460px, 92%)",
          zIndex: 152,
          position: "relative",
          boxShadow: "0 25px 60px rgba(16, 34, 55, 0.3)",
          textAlign: "left"
        }}
      >
        <div style={{ display: "flex", gap: 14, alignItems: "flex-start", marginBottom: 16 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: iconBg,
              display: "grid",
              placeItems: "center",
              color: iconColor,
              flexShrink: 0
            }}
          >
            <AlertTriangle size={22} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--app-ink)" }}>
              {title}
            </h3>
            <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--app-slate)", lineHeight: 1.45 }}>
              {message}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20, paddingTop: 14, borderTop: "1px solid var(--app-border)" }}>
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
            style={{ height: 38, padding: "0 16px", borderRadius: 8, fontSize: 13, fontWeight: 600 }}
          >
            Cancel
          </button>
          <button
            type="button"
            style={{
              height: 38,
              padding: "0 20px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              background: btnBg,
              color: "white",
              border: "none",
              cursor: "pointer",
              boxShadow: isDanger ? "0 2px 5px rgba(220, 38, 38, 0.3)" : undefined
            }}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
