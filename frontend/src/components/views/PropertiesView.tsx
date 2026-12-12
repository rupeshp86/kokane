import React, { useState } from "react";
import { ArrowUpRight, Landmark, MapPin, Plus } from "lucide-react";

export function PropertiesView({
  onNotify,
  onAddParcel,
  onViewTitleChain
}: {
  onNotify: (msg: string) => void;
  onAddParcel?: () => void;
  onViewTitleChain?: (p: any) => void;
}) {
  const propertyRecords = [
    { id: "prop-1", title: "Wakad residential parcel", ref: "Survey 48/2 · CTS 109", loc: "Wakad, Pune", status: "Title review", docs: ["7/12 Extract", "CTS Card", "Search Report"] },
    { id: "prop-2", title: "Deshpande family land", ref: "Gat 214 · Hissa 3", loc: "Haveli, Pune", status: "Mutation linked", docs: ["Ferfar Entry 24/2026", "7/12 Extract"] },
    { id: "prop-3", title: "Kulkarni ancestral home", ref: "CTS 782 · Property card", loc: "Shivajinagar, Pune", status: "Evidence collected", docs: ["CTS Card", "Old Mutation Entry"] }
  ];

  const handleAdd = () => {
    if (onAddParcel) {
      onAddParcel();
    } else {
      onNotify("Please open the Property & Land Registry tab under Matters to add a parcel.");
    }
  };

  const handleView = (p: any) => {
    if (onViewTitleChain) {
      onViewTitleChain(p);
    } else {
      onNotify(`Inspecting title chain for ${p.title}`);
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">PROPERTIES · LAND REGISTRY</span>
          <h1>Land & Property Parcels Register</h1>
          <p>Preserve 7/12 extracts, CTS property cards, mutation entries, and search reports.</p>
        </div>
        <button className="primary-button" onClick={handleAdd}>
          <Plus size={16} /> Add parcel
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
        {propertyRecords.map((p) => (
          <div key={p.id} className="panel" style={{ padding: 18, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
              <span className="status-chip teal">{p.status}</span>
              <span style={{ fontSize: 10, color: "var(--app-muted)" }}>{p.ref}</span>
            </div>
            <h3 style={{ margin: 0, fontSize: 14 }}>{p.title}</h3>
            <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)" }}>
              <MapPin size={12} style={{ display: "inline" }} /> {p.loc}
            </p>
            <button
              className="secondary-button small"
              style={{ marginTop: 6 }}
              onClick={() => handleView(p)}
            >
              View title chain <ArrowUpRight size={13} />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
