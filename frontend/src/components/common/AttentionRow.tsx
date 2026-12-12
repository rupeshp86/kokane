import React from "react";
import type { LucideIcon } from "lucide-react";

export function AttentionRow({ icon: Icon, tone, title, detail, action, onClick }: { icon: LucideIcon; tone: string; title: string; detail: string; action?: string; onClick?: () => void }) {
  return (
    <div className="attention-row" onClick={onClick} style={{ cursor: onClick ? "pointer" : "default" }}>
      <span className={`attention-icon ${tone}`}><Icon size={16} /></span>
      <div className="attention-copy">
        <strong>{title}</strong>
        <span>{detail}</span>
      </div>
      {action && <button className="ghost-button small">{action}</button>}
    </div>
  );
}
