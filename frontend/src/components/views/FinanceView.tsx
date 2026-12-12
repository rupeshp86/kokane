import React, { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, CircleDollarSign, FileText, Filter, LockKeyhole, Mail, MessageCircle, Plus, Search, X } from "lucide-react";
import type { ApiClient, ApiInvoice, ApiMatter } from "../../lib/api";
import { PaginationBar } from "../common";

export function FinanceView({
  invoices,
  matters,
  clients,
  onAddInvoice,
  onEditInvoice,
  onViewFeeBill,
  onMarkPaid,
  onNotify
}: {
  invoices: ApiInvoice[];
  matters: ApiMatter[];
  clients: ApiClient[];
  onAddInvoice: () => void;
  onEditInvoice: (inv: ApiInvoice) => void;
  onViewFeeBill: (inv: ApiInvoice) => void;
  onMarkPaid: (inv: ApiInvoice) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [filterKind, setFilterKind] = useState<"all" | "invoice" | "outstanding" | "expense" | "payment">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [finPage, setFinPage] = useState(1);
  const [finPageSize, setFinPageSize] = useState(8);

  const totalBilled = invoices
    .filter((i) => i.kind === "invoice" || i.kind === "payment")
    .reduce((acc, curr) => acc + curr.amount, 0) || 248000;

  const totalOutstanding = invoices
    .filter((i) => i.status !== "paid" && i.kind === "invoice")
    .reduce((acc, curr) => acc + curr.amount, 0) || 64500;

  const totalExpenses = invoices
    .filter((i) => i.kind === "expense")
    .reduce((acc, curr) => acc + curr.amount, 0) || 18720;

  const totalCollected = invoices
    .filter((i) => i.status === "paid")
    .reduce((acc, curr) => acc + curr.amount, 0) || 183500;

  const unpaidCount = invoices.filter((i) => i.status !== "paid" && i.kind === "invoice").length || 3;

  useEffect(() => {
    setFinPage(1);
  }, [filterKind, searchQuery]);

  const displayedInvoices = invoices.filter((inv) => {
    if (filterKind === "invoice" && inv.kind !== "invoice") return false;
    if (filterKind === "outstanding" && (inv.status === "paid" || inv.kind !== "invoice")) return false;
    if (filterKind === "expense" && inv.kind !== "expense") return false;
    if (filterKind === "payment" && inv.kind !== "payment") return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matter = matters.find((m) => m.id === inv.matter_id);
      const client = clients.find((c) => c.id === inv.client_id);
      const matchNumber = inv.invoice_number?.toLowerCase().includes(q);
      const matchTitle = inv.title?.toLowerCase().includes(q);
      const matchMatter = matter?.title?.toLowerCase().includes(q);
      const matchClient = client?.name?.toLowerCase().includes(q);
      const matchNotes = inv.notes?.toLowerCase().includes(q);
      if (!matchNumber && !matchTitle && !matchMatter && !matchClient && !matchNotes) {
        return false;
      }
    }
    return true;
  });

  const totalFinPages = Math.max(1, Math.ceil(displayedInvoices.length / finPageSize));
  const currentFinPage = Math.min(finPage, totalFinPages);
  const pagedInvoices = displayedInvoices.slice((currentFinPage - 1) * finPageSize, currentFinPage * finPageSize);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">FINANCE & BILLING · RESTRICTED ACCESS</span>
          <h1>Practice Finance & Accounts Register</h1>
          <p>Advocate fees, retainer advances, court disbursements, and formal Bar Council compliant fee memos.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="primary-button" onClick={onAddInvoice}>
            <Plus size={16} /> Record fee / disbursement
          </button>
        </div>
      </div>

      <div className="finance-metric-grid">
        <button
          type="button"
          className={`finance-metric teal ${filterKind === "invoice" ? "active" : ""}`}
          onClick={() => {
            const next = filterKind === "invoice" ? "all" : "invoice";
            setFilterKind(next);
            onNotify(next === "invoice" ? "Filtered by billed invoices" : "Showing all transactions");
          }}
          style={{ cursor: "pointer", textAlign: "left" }}
        >
          <span>Fees billed</span>
          <strong>₹ {totalBilled.toLocaleString("en-IN")}</strong>
          <small>Across {matters.length} active matters</small>
          <ArrowUpRight size={16} />
        </button>

        <button
          type="button"
          className={`finance-metric gold ${filterKind === "outstanding" ? "active" : ""}`}
          onClick={() => {
            const next = filterKind === "outstanding" ? "all" : "outstanding";
            setFilterKind(next);
            onNotify(next === "outstanding" ? "Filtered by outstanding invoices" : "Showing all transactions");
          }}
          style={{ cursor: "pointer", textAlign: "left" }}
        >
          <span>Outstanding</span>
          <strong>₹ {totalOutstanding.toLocaleString("en-IN")}</strong>
          <small>{unpaidCount} invoices due this month</small>
          <ArrowUpRight size={16} />
        </button>

        <button
          type="button"
          className={`finance-metric coral ${filterKind === "expense" ? "active" : ""}`}
          onClick={() => {
            const next = filterKind === "expense" ? "all" : "expense";
            setFilterKind(next);
            onNotify(next === "expense" ? "Filtered by disbursements to approve" : "Showing all transactions");
          }}
          style={{ cursor: "pointer", textAlign: "left" }}
        >
          <span>Disbursements & Court Fees</span>
          <strong>₹ {totalExpenses.toLocaleString("en-IN")}</strong>
          <small>Stamps, certified copies, travel</small>
          <ArrowUpRight size={16} />
        </button>
      </div>

      <div className="finance-grid">
        <section className="panel finance-table-panel">
          <div className="finance-table-header" style={{ padding: "16px 20px 12px", borderBottom: "1px solid var(--app-border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <span className="eyebrow">TRANSACTION REGISTER</span>
                <h3 style={{ margin: "2px 0 0", fontSize: 16 }}>Financial Ledger & Bill of Costs</h3>
              </div>
              <span style={{ fontSize: 11, color: "var(--app-muted)" }}>{displayedInvoices.length} entries</span>
            </div>
            <div className="finance-toolbar-row" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <div className="finance-search-box" style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, minWidth: 220, background: "var(--app-canvas)", padding: "6px 12px", borderRadius: 8, border: "1px solid var(--app-border)" }}>
                <Search size={14} style={{ color: "var(--app-muted)" }} />
                <input
                  type="text"
                  placeholder="Search invoice #, client, matter, or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ border: 0, outline: 0, background: "transparent", width: "100%", fontSize: 11, color: "var(--app-ink)" }}
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery("")} style={{ border: 0, background: "transparent", cursor: "pointer", color: "var(--app-muted)", padding: 0 }}>
                    <X size={12} />
                  </button>
                )}
              </div>
              <div className="view-toggle finance-filter-toggle">
                <button type="button" className={filterKind === "all" ? "active" : ""} onClick={() => setFilterKind("all")}>All</button>
                <button type="button" className={filterKind === "invoice" ? "active" : ""} onClick={() => setFilterKind("invoice")}>Fees</button>
                <button type="button" className={filterKind === "outstanding" ? "active" : ""} onClick={() => setFilterKind("outstanding")}>Pending</button>
                <button type="button" className={filterKind === "expense" ? "active" : ""} onClick={() => setFilterKind("expense")}>Disbursements</button>
                <button type="button" className={filterKind === "payment" ? "active" : ""} onClick={() => setFilterKind("payment")}>Advances</button>
              </div>
            </div>

            {/* Active Filter Chips Feedback Strip */}
            {(filterKind !== "all" || searchQuery.trim()) && (
              <div
                className="finance-active-filters-bar"
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 6,
                  marginTop: 10,
                  padding: "6px 10px",
                  background: "#f8fafc",
                  borderRadius: 6,
                  border: "1px solid var(--app-border)",
                  fontSize: 11
                }}
              >
                <span style={{ color: "var(--app-muted)", fontWeight: 600 }}>Active:</span>
                {filterKind !== "all" && (
                  <span
                    className="filter-chip-active"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      background: "white",
                      border: "1px solid var(--app-teal)",
                      color: "var(--app-teal)",
                      padding: "2px 8px",
                      borderRadius: 12,
                      fontWeight: 600,
                      fontSize: 11
                    }}
                  >
                    Kind: {filterKind === "invoice" ? "Fees" : filterKind === "outstanding" ? "Pending" : filterKind === "expense" ? "Disbursements" : "Advances"}
                    <button
                      type="button"
                      onClick={() => setFilterKind("all")}
                      style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0, color: "var(--app-teal)", display: "flex", alignItems: "center" }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}
                {searchQuery.trim() && (
                  <span
                    className="filter-chip-active"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      background: "white",
                      border: "1px solid var(--app-border-strong)",
                      color: "var(--app-ink)",
                      padding: "2px 8px",
                      borderRadius: 12,
                      fontWeight: 600,
                      fontSize: 11
                    }}
                  >
                    "{searchQuery}"
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0, color: "var(--app-muted)", display: "flex", alignItems: "center" }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFilterKind("all");
                    setSearchQuery("");
                  }}
                  className="filter-reset-link"
                  style={{
                    border: 0,
                    background: "transparent",
                    color: "var(--app-teal)",
                    cursor: "pointer",
                    fontSize: 11,
                    textDecoration: "underline",
                    marginLeft: "auto",
                    fontWeight: 600
                  }}
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>

          <div className="table-scroll-wrapper">
            <div className="finance-list">
              {displayedInvoices.length === 0 ? (
                <div style={{ padding: 32, textAlign: "center", color: "var(--app-muted)", fontSize: 12 }}>
                  No financial transactions found matching the filter or search criteria.
                </div>
              ) : (
                pagedInvoices.map((inv) => {
                  const matter = matters.find((m) => m.id === inv.matter_id);
                  const client = clients.find((c) => c.id === inv.client_id || (matter && matter.client_id === c.id));
                  const isPaid = inv.status === "paid";
                  const isExpense = inv.kind === "expense";
                  const isPayment = inv.kind === "payment";
                  const tone = isPayment || isPaid ? "teal" : isExpense ? "coral" : "indigo";
                  const stateLabel = isPaid
                    ? (isPayment ? "Retainer Allocated" : "Paid & Settled")
                    : inv.status === "issued"
                      ? (inv.due_date ? `Due ${new Date(inv.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : "Due soon")
                      : "Draft / Pending";

                  return (
                    <div
                      className="finance-row"
                      key={inv.id}
                      onClick={() => onEditInvoice(inv)}
                      title="Click to view and edit details"
                    >
                      <div className="finance-row-identity">
                        <span className={`finance-row-icon ${tone}`}>
                          <CircleDollarSign size={15} />
                        </span>
                        <div className="finance-row-info">
                          <div className="finance-row-title-line">
                            <span className="finance-inv-number">{inv.invoice_number}</span>
                            <strong className="finance-inv-title">{inv.title}</strong>
                          </div>
                          <small className="finance-row-client">
                            {client ? client.name : "Direct Client"} {matter ? `· ${matter.title}` : ""}
                          </small>
                        </div>
                      </div>

                      <div className="finance-row-amount-col">
                        <strong className={`finance-amount ${isExpense ? "expense" : isPaid || isPayment ? "credit" : "standard"}`}>
                          {isExpense ? "-" : ""}₹ {inv.amount.toLocaleString("en-IN")}
                        </strong>
                        <small className="finance-date">
                          {inv.due_date ? new Date(inv.due_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : (inv.created_at ? new Date(inv.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "Today")}
                        </small>
                      </div>

                      <div className="finance-row-status-col">
                        <span className={`status-chip ${tone === "teal" ? "teal" : tone === "coral" ? "coral" : tone === "indigo" ? "slate" : "amber"}`}>
                          {stateLabel}
                        </span>
                      </div>

                      <div className="finance-row-actions" onClick={(e) => e.stopPropagation()}>
                        {client?.phone && (
                          <a
                            href={`https://wa.me/${client.phone.replace(/\D/g, "").length === 10 ? `91${client.phone.replace(/\D/g, "")}` : client.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Payment Reminder - Kokane Associates\nInvoice #${inv.invoice_number} for ₹ ${inv.amount.toLocaleString("en-IN")}\nStatus: ${inv.status.toUpperCase()}\nUPI: kokane.advocates@okhdfcbank`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="secondary-button"
                            style={{ minHeight: 28, padding: "0 8px", fontSize: 10, color: "#16a34a", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
                            title="Send WhatsApp payment reminder to client"
                          >
                            <MessageCircle size={12} /> WhatsApp
                          </a>
                        )}
                        {client?.email && (
                          <a
                            href={`mailto:${client.email}?subject=${encodeURIComponent(`Invoice #${inv.invoice_number} - Kokane Associates`)}&body=${encodeURIComponent(`Payment Reminder - Kokane Associates\nInvoice #${inv.invoice_number} for ₹ ${inv.amount.toLocaleString("en-IN")}\nStatus: ${inv.status.toUpperCase()}\nUPI: kokane.advocates@okhdfcbank`)}`}
                            className="secondary-button"
                            style={{ minHeight: 28, padding: "0 8px", fontSize: 10, color: "var(--app-indigo)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
                            title="Send Email payment reminder to client"
                          >
                            <Mail size={12} /> Email
                          </a>
                        )}
                        <button
                          type="button"
                          className="secondary-button"
                          style={{ minHeight: 28, padding: "0 8px", fontSize: 10 }}
                          onClick={() => onViewFeeBill(inv)}
                          title="Generate Bar Council Compliant Fee Bill / Memo of Costs"
                        >
                          <FileText size={12} /> Fee Bill
                        </button>
                        {!isPaid && (
                          <button
                            type="button"
                            className="primary-button"
                            style={{ minHeight: 28, padding: "0 8px", fontSize: 10, background: "var(--app-teal)" }}
                            onClick={() => onMarkPaid(inv)}
                            title="Record payment received"
                          >
                            <CheckCircle2 size={12} /> Mark Paid
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <PaginationBar
            currentPage={currentFinPage}
            totalPages={totalFinPages}
            totalItems={displayedInvoices.length}
            pageSize={finPageSize}
            onPageChange={setFinPage}
            onPageSizeChange={setFinPageSize}
            itemName="transactions"
          />
        </section>

        <section className="panel balance-panel">
          <div className="balance-header">
            <div>
              <span className="eyebrow">COLLECTION PULSE</span>
              <h2>₹ {totalCollected.toLocaleString("en-IN")}</h2>
              <p>Collected & settled this month</p>
            </div>
            <div className="balance-icon">
              <CircleDollarSign size={18} />
            </div>
          </div>
          <div className="balance-chart">
            <span style={{ height: "35%" }} title="Nov 1: ₹ 35,000" />
            <span style={{ height: "53%" }} title="Nov 3: ₹ 53,000" />
            <span style={{ height: "42%" }} title="Nov 5: ₹ 42,000" />
            <span style={{ height: "68%" }} title="Nov 7: ₹ 68,000" />
            <span style={{ height: "57%" }} title="Nov 9: ₹ 57,000" />
            <span style={{ height: "82%" }} title="Nov 11: ₹ 82,000" />
            <span style={{ height: "74%" }} title="Nov 12: ₹ 74,000" />
            <span style={{ height: "92%" }} title="Nov 13: ₹ 92,000" />
          </div>
          <div className="balance-footer">
            <span>Nov 1</span>
            <strong>+18% from last month</strong>
            <span>Nov 13</span>
          </div>

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--app-border)", fontSize: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "var(--app-muted)" }}>Active Accounts VPA</span>
              <strong>kokane.advocates@okhdfcbank</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--app-muted)" }}>Tax Regime</span>
              <span>RCM u/s 9(3) CGST</span>
            </div>
          </div>
        </section>
      </div>

      <div className="finance-note">
        <LockKeyhole size={15} />
        <span>Finance ledger is segregated from litigation strategy and privileged client consultations in accordance with Bar Council guidelines.</span>
      </div>
    </>
  );
}
