import React, { useMemo, useState } from "react";
import { ArrowUpRight, Building2, CalendarDays, Gavel, List, Plus, Search } from "lucide-react";
import type { ApiMatter, ApiProceeding } from "../../lib/api";
import { PaginationBar } from "../common";

export function ProceedingsView({
  proceedings,
  matters,
  onAddProceeding,
  onRecordHearing,
  onNotify
}: {
  proceedings: ApiProceeding[];
  matters: ApiMatter[];
  onAddProceeding: () => void;
  onRecordHearing: (matterId?: string, proceedingId?: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const filtered = useMemo(() => {
    return proceedings.filter((p) => {
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matches =
          p.title.toLowerCase().includes(q) ||
          p.forum.toLowerCase().includes(q) ||
          (p.reference ? p.reference.toLowerCase().includes(q) : false) ||
          (p.location ? p.location.toLowerCase().includes(q) : false);
        if (!matches) return false;
      }
      if (statusFilter !== "all" && p.status?.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [proceedings, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">PROCEEDINGS · {proceedings.length} TRACKED</span>
          <h1>Court Proceedings & Cause List</h1>
          <p>Civil suits, bail applications, revenue mutations, and tribunal files.</p>
        </div>
        <div className="heading-actions">
          <button className="secondary-button" onClick={onAddProceeding}><Plus size={16} /> Add proceeding</button>
          <button className="primary-button" onClick={() => onRecordHearing()}><Gavel size={16} /> Record hearing</button>
        </div>
      </div>

      <div className="matters-filter-toolbar">
        <div className="matters-search-box">
          <Search size={15} style={{ color: "var(--app-muted)" }} />
          <input
            placeholder="Search proceedings by title, forum, case reference..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          {search && (
            <button
              type="button"
              className="matters-search-clear"
              onClick={() => { setSearch(""); setPage(1); }}
            >
              ✕
            </button>
          )}
        </div>

        <div className="matters-filter-controls">
          <select
            className="matters-filter-select"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="all">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Arguments">Arguments</option>
            <option value="Evidence">Evidence</option>
            <option value="Disposed">Disposed</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel" style={{ padding: 48, textAlign: "center", margin: "20px 0" }}>
          <Gavel size={44} style={{ color: "var(--app-muted)", margin: "0 auto 14px", display: "block" }} />
          <h3 style={{ margin: "0 0 8px", fontSize: 17, color: "var(--app-ink)" }}>No court proceedings found</h3>
          <p style={{ margin: "0 auto 20px", color: "var(--app-slate)", fontSize: 13, maxWidth: 440 }}>
            {search || statusFilter !== "all"
              ? "No proceedings match your search or filter. Try clearing filters or add a new proceeding."
              : "Connect a bail application, civil suit, or revenue objection to any matter."}
          </p>
          <button className="primary-button" onClick={onAddProceeding}>
            <Plus size={16} /> Add proceeding
          </button>
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
            {paged.map((p) => {
              const parentMatter = matters.find((m) => m.id === p.matter_id);
              return (
                <div key={p.id} className="panel" style={{ padding: 18, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                    <span className="status-chip coral">{p.status}</span>
                    <span style={{ fontSize: 10, color: "var(--app-muted)" }}>{p.reference}</span>
                  </div>
                  <div>
                    <h3 style={{ margin: "4px 0", fontSize: 14 }}>{p.title}</h3>
                    <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)" }}>{p.forum}</p>
                    {parentMatter && (
                      <small style={{ color: "var(--app-teal)", fontWeight: 600, display: "block", marginTop: 4 }}>
                        Linked to: {parentMatter.title}
                      </small>
                    )}
                  </div>
                  <div style={{ fontSize: 10, color: "var(--app-muted)", display: "flex", gap: 12 }}>
                    <span><Building2 size={13} style={{ display: "inline" }} /> {p.location || "Court Room"}</span>
                    <span><CalendarDays size={13} style={{ display: "inline" }} /> {p.next_date ? new Date(p.next_date).toLocaleDateString() : "Next date set"}</span>
                  </div>
                  <button className="primary-button small" style={{ marginTop: 6 }} onClick={() => onRecordHearing(p.matter_id, p.id)}>
                    Record outcome <ArrowUpRight size={14} />
                  </button>
                </div>
              );
            })}
          </div>

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemName="proceedings"
          />
        </>
      )}
    </>
  );
}
