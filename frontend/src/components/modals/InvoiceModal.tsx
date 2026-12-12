import React, { useMemo, useState } from "react";
import { AlertCircle, Check, CheckCircle2, FileText, Gavel, ScrollText, Search, X } from "lucide-react";
import type { ApiClient, ApiInvoice, ApiMatter } from "../../lib/api";
import { numberToWordsInr } from "../../utils/formatters";
import { SearchableSelect, type SearchableOption } from "../common";

export function InvoiceModal({
  initial,
  matters,
  clients,
  defaultMatterId,
  defaultClientId,
  onClose,
  onSave,
  onPreviewBill
}: {
  initial: ApiInvoice | null;
  matters: ApiMatter[];
  clients: ApiClient[];
  defaultMatterId?: string;
  defaultClientId?: string;
  onClose: () => void;
  onSave: (initial: ApiInvoice | null, draft: Partial<ApiInvoice>) => void | Promise<void>;
  onPreviewBill?: (inv: ApiInvoice) => void;
}) {
  const [invNum, setInvNum] = useState(initial?.invoice_number || `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
  const [title, setTitle] = useState(initial?.title || "");
  const [kind, setKind] = useState<ApiInvoice["kind"]>(initial?.kind || "invoice");
  const [amount, setAmount] = useState(initial?.amount ? String(initial.amount) : "25000");
  const [status, setStatus] = useState<ApiInvoice["status"]>(initial?.status || "issued");
  const [matterId, setMatterId] = useState(initial?.matter_id || (matters[0]?.id || ""));
  const [clientId, setClientId] = useState(initial?.client_id || (matters[0]?.client_id || clients[0]?.id || ""));
  const [dueDate, setDueDate] = useState(initial?.due_date ? initial.due_date.split("T")[0] : "");
  const [notes, setNotes] = useState(initial?.notes || "");
  const [paymentMode, setPaymentMode] = useState<string>("UPI");
  const [utrRef, setUtrRef] = useState<string>("");
  const [paidDate, setPaidDate] = useState<string>(initial?.paid_at ? initial.paid_at.split("T")[0] : new Date().toISOString().split("T")[0]);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  // When a matter is selected, automatically lock to that matter's client
  const handleMatterSelect = (mid: string) => {
    setMatterId(mid);
    if (mid) {
      const selectedMatter = matters.find((m) => m.id === mid);
      if (selectedMatter?.client_id) {
        setClientId(selectedMatter.client_id);
      }
    }
  };

  // When a client is selected, filter matters or match
  const handleClientSelect = (cid: string) => {
    setClientId(cid);
    if (cid && matterId) {
      const currMatter = matters.find((m) => m.id === matterId);
      if (currMatter && currMatter.client_id !== cid) {
        const matching = matters.find((m) => m.client_id === cid);
        setMatterId(matching ? matching.id : "");
      }
    }
  };

  const matterOptions = useMemo<SearchableOption[]>(
    () => [
      { value: "", label: "None / Chamber General" },
      ...matters.map((m) => ({
        value: m.id,
        label: m.title,
        sublabel: m.case_number || m.court_forum || undefined,
        badge: m.practice_area,
        badgeTone: "teal" as const
      }))
    ],
    [matters]
  );

  const clientOptions = useMemo<SearchableOption[]>(
    () => [
      { value: "", label: "Direct Client" },
      ...clients.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: c.phone || c.email || undefined,
        badge: c.client_type || undefined,
        badgeTone: "slate" as const
      }))
    ],
    [clients]
  );

  // Indian Legal Practice Presets
  const presets = [
    { label: "⚖️ Regular Bail", kind: "invoice" as const, title: "Regular Bail Application & Arguments", amount: "35000", notes: "Drafting bail petition, case diary inspection, and oral arguments before Sessions Court" },
    { label: "📜 30-Yr Search", kind: "invoice" as const, title: "30-Year Title Search & Due Diligence", amount: "48000", notes: "Sub-registrar index II search, mutation verification, search certificate issue" },
    { label: "🏷️ Retainer Advance", kind: "payment" as const, title: "Initial Retainer & Vakalatnama Signing", amount: "25000", notes: "Advance retainer received upon Vakalatnama signing", status: "paid" as const },
    { label: "🏛️ Court Fee Stamps", kind: "expense" as const, title: "Court Fee Stamps & Vakalatnama Stamp", amount: "4500", notes: "Judicial stamp paper and Vakalatnama advocate stamps purchased for filing" },
    { label: "📄 Written Statement", kind: "invoice" as const, title: "Drafting Written Statement & Reply", amount: "15000", notes: "Drafting verification affidavit and list of reliance documents" },
    { label: "🚗 Revenue Conveyance", kind: "expense" as const, title: "Revenue Office & Site Inspection Conveyance", amount: "2800", notes: "Conveyance to Tahsildar / Talathi office for revenue inspection" }
  ];

  const applyPreset = (p: typeof presets[0]) => {
    setTitle(p.title);
    setKind(p.kind);
    setAmount(p.amount);
    setNotes(p.notes);
    if (p.status) setStatus(p.status);
    if (p.kind === "expense") {
      setInvNum(`EXP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
    } else if (p.kind === "payment") {
      setInvNum(`REC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
    } else {
      setInvNum(`INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!title.trim() || !amount || Number(amount) <= 0) return;

    let finalNotes = notes.trim();
    if (status === "paid" || kind === "payment") {
      const settlementTag = `[Mode: ${paymentMode}${utrRef ? ` | Ref/UTR: ${utrRef}` : ""}]`;
      if (!finalNotes.includes(settlementTag)) {
        finalNotes = finalNotes ? `${finalNotes} ${settlementTag}` : settlementTag;
      }
    }

    onSave(initial, {
      invoice_number: invNum,
      title: title.trim(),
      kind,
      amount: parseInt(amount, 10) || 0,
      status,
      matter_id: matterId || null,
      client_id: clientId || null,
      due_date: dueDate ? `${dueDate}T00:00:00` : null,
      paid_at: (status === "paid" || kind === "payment") ? (paidDate ? `${paidDate}T12:00:00` : new Date().toISOString()) : null,
      notes: finalNotes || null
    });
  };

  const selectedMatter = matters.find((m) => m.id === matterId);
  const selectedClient = clients.find((c) => c.id === clientId);

  const titleInvalid = attemptedSubmit && !title.trim();
  const amountInvalid = attemptedSubmit && (!amount || Number(amount) <= 0);

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div className="task-modal invoice-modal-container" style={{ background: "white", padding: 24, borderRadius: 12, width: "min(680px, 96%)", maxHeight: "calc(100vh - 40px)", overflowY: "auto", zIndex: 100, position: "relative", boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>{initial ? "Edit Financial Transaction" : "New Fee / Disbursement Entry"}</h2>
            <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--app-muted)" }}>Record professional fees, court fee stamps, retainers, and expenses.</p>
          </div>
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        {/* Quick Indian Legal Presets */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "var(--app-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
            Quick Indian Legal Presets
          </div>
          <div className="preset-chips">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                className="preset-chip"
                onClick={() => applyPreset(p)}
              >
                <span>{p.label}</span>
                <span style={{ color: "var(--app-teal)", fontWeight: 700 }}>₹{parseInt(p.amount, 10).toLocaleString("en-IN")}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={submit} style={{ display: "grid", gap: 12, width: "100%", maxWidth: "100%", boxSizing: "border-box" }}>
          {/* Segmented Transaction Kind Cards */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, color: "var(--app-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
              Transaction Category *
            </div>
            <div className="kind-card-grid">
              <div
                className={`kind-card ${kind === "invoice" ? "selected" : ""}`}
                onClick={() => setKind("invoice")}
              >
                <FileText size={18} style={{ color: "var(--app-teal)" }} />
                <strong>Fee Invoice</strong>
                <small>Professional services</small>
              </div>
              <div
                className={`kind-card ${kind === "expense" ? "selected" : ""}`}
                onClick={() => setKind("expense")}
              >
                <Gavel size={18} style={{ color: "var(--app-coral)" }} />
                <strong>Disbursement</strong>
                <small>Court fees & stamps</small>
              </div>
              <div
                className={`kind-card ${kind === "payment" ? "selected" : ""}`}
                onClick={() => {
                  setKind("payment");
                  setStatus("paid");
                }}
              >
                <CheckCircle2 size={18} style={{ color: "var(--app-teal)" }} />
                <strong>Retainer Advance</strong>
                <small>Received on Vakalatnama</small>
              </div>
              <div
                className={`kind-card ${kind === "quote" ? "selected" : ""}`}
                onClick={() => setKind("quote")}
              >
                <ScrollText size={18} style={{ color: "var(--app-slate)" }} />
                <strong>Fee Quote</strong>
                <small>Preliminary estimate</small>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, 0.75fr)", gap: 10, width: "100%", boxSizing: "border-box" }}>
            <label style={{ minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                <span style={{ fontSize: 11, fontWeight: 600 }}>Title / Description of Legal Services <span style={{ color: "#ef4444" }}>*</span></span>
                {titleInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Regular Bail Arguments / 30-Year Search Report"
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  border: titleInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                  background: titleInvalid ? "#fff5f5" : "white",
                  transition: "all 0.15s ease"
                }}
              />
              {titleInvalid && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <AlertCircle size={12} /> Compulsory: Title / description cannot be empty
                </span>
              )}
            </label>
            <label style={{ minWidth: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 3 }}>Invoice # / Reference</span>
              <input value={invNum} onChange={(e) => setInvNum(e.target.value)} required style={{ width: "100%", boxSizing: "border-box" }} />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 10, width: "100%", boxSizing: "border-box" }}>
            <label style={{ minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                <span style={{ fontSize: 11, fontWeight: 600 }}>Amount (₹) <span style={{ color: "#ef4444" }}>*</span></span>
                {amountInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  border: amountInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                  background: amountInvalid ? "#fff5f5" : "white",
                  transition: "all 0.15s ease"
                }}
              />
              {amountInvalid ? (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <AlertCircle size={12} /> Compulsory: Please enter a valid fee amount (greater than ₹0)
                </span>
              ) : (
                <span style={{ fontSize: 9, color: "var(--app-teal)", marginTop: 2, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {numberToWordsInr(parseInt(amount, 10) || 0)}
                </span>
              )}
            </label>
            <label style={{ minWidth: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 600, display: "block", marginBottom: 3 }}>Payment Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value as any)} style={{ width: "100%", boxSizing: "border-box" }}>
                <option value="issued">Issued / Due</option>
                <option value="paid">Paid & Settled</option>
                <option value="draft">Draft</option>
                <option value="overdue">Overdue</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </label>
          </div>

          {(titleInvalid || amountInvalid) && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, color: "#b91c1c", fontSize: 11 }}>
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>Please complete all compulsory fields highlighted above.</span>
            </div>
          )}

          {/* Smart Matter & Client Linked Selectors */}
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 10, width: "100%", boxSizing: "border-box" }}>
            <div style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 5 }}>Linked Matter</span>
              <SearchableSelect
                options={matterOptions}
                value={matterId}
                onChange={handleMatterSelect}
                placeholder="None / Chamber General"
                searchPlaceholder="Search matters..."
                itemName="matters"
                allowClear
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 11, fontWeight: 600, marginBottom: 5 }}>Billed Client</span>
              <SearchableSelect
                options={clientOptions}
                value={clientId}
                onChange={handleClientSelect}
                placeholder="Direct Client"
                searchPlaceholder="Search clients by name, phone..."
                itemName="clients"
                allowClear
              />
            </div>
          </div>
          {selectedMatter && selectedClient && (
            <div style={{ fontSize: 10, color: "var(--app-teal)", background: "#f0f9f8", padding: "6px 10px", borderRadius: 6, display: "flex", alignItems: "center", gap: 6 }}>
              <Check size={12} />
              <span>Matter <strong>{selectedMatter.title}</strong> is auto-aligned with Client <strong>{selectedClient.name}</strong></span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 10, width: "100%", boxSizing: "border-box" }}>
            <label style={{ minWidth: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 600 }}>Due Date</span>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
            </label>
            {(status === "paid" || kind === "payment") && (
              <label style={{ minWidth: 0 }}>
                <span style={{ fontSize: 11, fontWeight: 600 }}>Settlement Date</span>
                <input type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }} />
              </label>
            )}
          </div>

          {/* Payment Mode & Settlement when Paid */}
          {(status === "paid" || kind === "payment") && (
            <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: 8, border: "1px solid var(--app-border)" }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 }}>
                Payment Settlement Particulars
              </span>
              <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 10, width: "100%", boxSizing: "border-box" }}>
                <label style={{ minWidth: 0 }}>
                  <span style={{ fontSize: 10 }}>Payment Mode</span>
                  <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} style={{ width: "100%", boxSizing: "border-box" }}>
                    <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                    <option value="NEFT/RTGS">NEFT / RTGS Bank Transfer</option>
                    <option value="Cheque">Cheque / Demand Draft</option>
                    <option value="Cash">Cash Receipt</option>
                  </select>
                </label>
                <label style={{ minWidth: 0 }}>
                  <span style={{ fontSize: 10 }}>Ref / UTR / Cheque Number</span>
                  <input
                    value={utrRef}
                    onChange={(e) => setUtrRef(e.target.value)}
                    placeholder="e.g. UTR-492819201948 or Cheque #048291"
                    style={{ width: "100%", boxSizing: "border-box" }}
                  />
                </label>
              </div>
            </div>
          )}

          <label>
            <span style={{ fontSize: 11, fontWeight: 600 }}>Notes / Settlement Observations</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Received via GPay to chamber accounts. Includes ₹ 4,500 Vakalatnama & Court fee stamps."
            />
          </label>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", bottom: 0, background: "white", padding: "12px 0 0", marginTop: 8, borderTop: "1px solid var(--app-border)", zIndex: 5 }}>
            <div>
              {onPreviewBill && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    const draftInvoice: ApiInvoice = {
                      id: initial?.id || "preview-id",
                      workspace_id: initial?.workspace_id || "",
                      matter_id: matterId || null,
                      client_id: clientId || null,
                      invoice_number: invNum,
                      title: title.trim() || "Advocate Professional Representation",
                      kind,
                      amount: parseInt(amount, 10) || 0,
                      status,
                      due_date: dueDate ? `${dueDate}T00:00:00` : null,
                      paid_at: (status === "paid" || kind === "payment") ? `${paidDate}T12:00:00` : null,
                      notes: notes.trim() || null,
                      created_at: initial?.created_at || new Date().toISOString(),
                      updated_at: new Date().toISOString()
                    };
                    onPreviewBill(draftInvoice);
                  }}
                  title="Preview Bar Council of Maharashtra & Goa compliant Advocate Fee Memo"
                >
                  <FileText size={14} /> Preview Fee Memo
                </button>
              )}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
              <button type="submit" className="primary-button">{initial ? "Save changes" : "Record transaction"}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
