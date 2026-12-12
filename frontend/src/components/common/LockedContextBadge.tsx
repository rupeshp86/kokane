import React from "react";
import { Lock, LockKeyhole } from "lucide-react";

export function LockedContextBadge({
  icon: Icon = Lock,
  label,
  sublabel,
  tag = "Pre-selected from Matter"
}: {
  icon?: typeof Lock;
  label: string;
  sublabel?: string;
  tag?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "10px 14px",
        background: "#f0f9f8",
        border: "1.5px solid #bce2de",
        borderRadius: 8,
        gap: 10
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 6,
            background: "white",
            display: "grid",
            placeItems: "center",
            color: "var(--app-teal)",
            flexShrink: 0,
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)"
          }}
        >
          <Icon size={14} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1, overflow: "hidden" }}>
          <strong
            style={{
              fontSize: 12,
              color: "var(--app-ink)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
            title={label}
          >
            {label}
          </strong>
          {sublabel && (
            <span
              style={{
                fontSize: 10,
                color: "var(--app-slate)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap"
              }}
              title={sublabel}
            >
              {sublabel}
            </span>
          )}
        </div>
      </div>
      <span
        style={{
          fontSize: 10,
          fontWeight: 700,
          color: "var(--app-teal)",
          background: "white",
          padding: "3px 8px",
          borderRadius: 5,
          border: "1px solid #c8e8e4",
          whiteSpace: "nowrap",
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          flexShrink: 0
        }}
      >
        <Lock size={10} /> {tag}
      </span>
    </div>
  );
}
