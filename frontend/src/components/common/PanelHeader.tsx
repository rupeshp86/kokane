import React from "react";
import { ArrowUpRight } from "lucide-react";

export function PanelHeader({ eyebrow, title, action, onAction }: { eyebrow: string; title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="panel-header">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action && <button className="panel-action" onClick={onAction}>{action} <ArrowUpRight size={14} /></button>}
    </div>
  );
}
