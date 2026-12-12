import React from "react";
import type { LucideIcon } from "lucide-react";

export function StatCard({ label, value, delta, icon: Icon, tone, onClick }: { label: string; value: string; delta: string; icon: LucideIcon; tone: string; onClick?: () => void }) {
  return (
    <div className={`stat-card ${tone}`} onClick={onClick} style={{ cursor: "pointer" }} role="button" tabIndex={0}>
      <div className="stat-card-top">
        <span className="stat-card-label" title={label}>{label}</span>
        <span className={`stat-card-icon ${tone}`} aria-hidden="true"><Icon size={16} /></span>
      </div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-delta" title={delta}>{delta}</div>
    </div>
  );
}
