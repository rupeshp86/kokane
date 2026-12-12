import React from "react";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

export function SectionTitle({ icon: Icon, title, action, onAction }: { icon: LucideIcon; title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}><Icon size={16} /><strong>{title}</strong></div>
      {action && (
        <button type="button" className="text-button" onClick={onAction} style={{ fontSize: 11, cursor: onAction ? "pointer" : "default" }}>
          {action} <ArrowUpRight size={13} />
        </button>
      )}
    </div>
  );
}
