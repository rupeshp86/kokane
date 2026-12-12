import React, { useState } from "react";
import { Search, Type, X } from "lucide-react";
import type { ApiClient, ApiDocument, ApiMatter } from "../../lib/api";
import type { NavKey, Task } from "../../types";

export function SearchOverlay({
  tasks,
  matters,
  clients,
  documents,
  onClose,
  onNavigate,
  onOpenMatter,
  onOpenClient
}: {
  tasks: Task[];
  matters: ApiMatter[];
  clients: ApiClient[];
  documents: ApiDocument[];
  onClose: () => void;
  onNavigate: (key: NavKey) => void;
  onOpenMatter?: (id: string, title: string) => void;
  onOpenClient?: (id: string, name: string) => void;
}) {
  const [query, setQuery] = useState("");

  const q = query.toLowerCase().trim();
  const matchedTasks = q ? tasks.filter((t) => t.title.toLowerCase().includes(q) || t.matter.toLowerCase().includes(q)) : [];
  const matchedMatters = q ? matters.filter((m) => m.title.toLowerCase().includes(q) || m.practice_area.toLowerCase().includes(q)) : [];
  const matchedClients = q ? clients.filter((c) => c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q))) : [];
  const matchedDocs = q ? documents.filter((d) => d.name.toLowerCase().includes(q)) : [];

  return (
    <div className="search-layer" style={{ position: "fixed", inset: 0, zIndex: 120, background: "var(--app-scrim-bg)", backdropFilter: "var(--app-scrim-blur)", WebkitBackdropFilter: "var(--app-scrim-blur)", display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: 80 }}>
      <div style={{ background: "white", width: "min(560px, 94%)", borderRadius: 10, padding: 18, boxShadow: "0 20px 40px rgba(0,0,0,0.2)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid var(--app-border)", paddingBottom: 12 }}>
          <Search size={18} color="var(--app-slate)" />
          <input
            autoFocus
            placeholder="Search across matters, tasks, clients, and documents…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ border: 0, outline: 0, fontSize: 13, flex: 1 }}
          />
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        <div style={{ maxHeight: 360, overflowY: "auto", marginTop: 12, display: "grid", gap: 12 }}>
          {!q ? (
            <div style={{ color: "var(--app-muted)", fontSize: 11, padding: 12 }}>Type to search matters, clients, tasks, or documents...</div>
          ) : (
            <>
              {matchedMatters.length > 0 && (
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-muted)", textTransform: "uppercase" }}>Matters</span>
                  {matchedMatters.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => {
                        if (onOpenMatter) {
                          onOpenMatter(m.id, m.title);
                        } else {
                          onNavigate("matters");
                        }
                      }}
                      style={{ padding: "6px 0", cursor: "pointer", fontSize: 12 }}
                    >
                      <strong>{m.title}</strong> · <small style={{ color: "var(--app-slate)" }}>{m.practice_area}</small>
                    </div>
                  ))}
                </div>
              )}

              {matchedTasks.length > 0 && (
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-muted)", textTransform: "uppercase" }}>Tasks</span>
                  {matchedTasks.map((t) => (
                    <div key={t.id} onClick={() => onNavigate("tasks")} style={{ padding: "6px 0", cursor: "pointer", fontSize: 12 }}>
                      <strong>{t.title}</strong> · <small style={{ color: "var(--app-slate)" }}>{t.matter}</small>
                    </div>
                  ))}
                </div>
              )}

              {matchedClients.length > 0 && (
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-muted)", textTransform: "uppercase" }}>Clients</span>
                  {matchedClients.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        if (onOpenClient) {
                          onOpenClient(c.id, c.name);
                        } else {
                          onNavigate("clients");
                        }
                      }}
                      style={{ padding: "6px 0", cursor: "pointer", fontSize: 12 }}>
                      <strong>{c.name}</strong> · <small style={{ color: "var(--app-slate)" }}>{c.phone || c.email}</small>
                    </div>
                  ))}
                </div>
              )}

              {matchedDocs.length > 0 && (
                <div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-muted)", textTransform: "uppercase" }}>Documents</span>
                  {matchedDocs.map((d) => (
                    <div key={d.id} onClick={() => onNavigate("documents")} style={{ padding: "6px 0", cursor: "pointer", fontSize: 12 }}>
                      <strong>{d.name}</strong>
                    </div>
                  ))}
                </div>
              )}

              {matchedMatters.length === 0 && matchedTasks.length === 0 && matchedClients.length === 0 && matchedDocs.length === 0 && (
                <div style={{ color: "var(--app-muted)", fontSize: 11, padding: 12 }}>No records found matching "{query}".</div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Helper components
