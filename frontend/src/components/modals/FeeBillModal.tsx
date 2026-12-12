import React from "react";
import { Copy, Mail, MessageCircle, Printer, X } from "lucide-react";
import type { ApiClient, ApiInvoice, ApiMatter } from "../../lib/api";
import { numberToWordsInr } from "../../utils/formatters";

export function FeeBillModal({
  invoice,
  matter,
  client,
  onClose,
  onNotify
}: {
  invoice: ApiInvoice;
  matter?: ApiMatter;
  client?: ApiClient;
  onClose: () => void;
  onNotify: (msg: string) => void;
}) {
  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const clientPhone = client?.phone || "";
  const cleanPhone = clientPhone.replace(/\D/g, "");
  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const billSummary = `ADVOCATE'S MEMO OF FEES - Kokane Associates\nBill No: ${invoice.invoice_number}\nClient: ${client ? client.name : "Direct Client"}\nMatter: ${matter ? matter.title : invoice.title}\nAmount: ₹ ${invoice.amount.toLocaleString("en-IN")}\nStatus: ${invoice.status.toUpperCase()}\n\nPayment Details:\nUPI ID: kokane.advocates@okhdfcbank\nBank: HDFC Bank, Shivajinagar Branch, Pune (A/C: 50200049281734, IFSC: HDFC0000039)`;

  const handleCopySummary = () => {
    navigator.clipboard.writeText(billSummary);
    onNotify("Fee memo summary copied to clipboard");
  };

  const waUrl = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(billSummary)}`
    : `https://wa.me/?text=${encodeURIComponent(billSummary)}`;

  const emailSubject = `Advocate Fee Memo - ${invoice.invoice_number} - ${matter ? matter.title : invoice.title}`;
  const mailtoUrl = `mailto:${client?.email || ""}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(billSummary)}`;

  const dateIssued = invoice.created_at
    ? new Date(invoice.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })
    : new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });

  const dateDue = invoice.due_date
    ? new Date(invoice.due_date).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })
    : "On Presentation";

  const isPaid = invoice.status === "paid";

  return (
    <div className="modal-layer" style={{ zIndex: 1250 }}>
      <div className="drawer-scrim" onClick={onClose} style={{ zIndex: 1251 }} />
      <div className="fee-memo-modal printable-fee-memo" style={{ zIndex: 1252, position: "relative" }}>
        {/* Modal Top Actions - Hidden during Print */}
        <div className="printable-no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, borderBottom: "1px solid var(--app-border)", paddingBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="eyebrow" style={{ color: "var(--app-teal)" }}>ADVOCATE BILL OF COSTS</span>
            <span style={{ fontSize: 10, color: "var(--app-muted)" }}>· Bar Council MAH/1829/2012</span>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="secondary-button"
              style={{ minHeight: 32, fontSize: 10, display: "inline-flex", alignItems: "center", gap: 5, color: "#16a34a", textDecoration: "none" }}
              title="Share fee memo with client via WhatsApp"
            >
              <MessageCircle size={13} /> WhatsApp
            </a>
            <a
              href={mailtoUrl}
              className="secondary-button"
              style={{ minHeight: 32, fontSize: 10, display: "inline-flex", alignItems: "center", gap: 5, color: "var(--app-indigo)", textDecoration: "none" }}
              title="Send fee memo via Email"
            >
              <Mail size={13} /> Email
            </a>
            <button type="button" className="secondary-button" onClick={handleCopySummary} style={{ minHeight: 32, fontSize: 10 }}>
              <Copy size={13} /> Copy Summary
            </button>
            <button type="button" className="primary-button" onClick={handlePrint} style={{ minHeight: 32, fontSize: 10, background: "var(--app-teal)" }}>
              <Printer size={13} /> Print Bill / PDF
            </button>
            <button type="button" className="icon-button" onClick={onClose} style={{ width: 32, height: 32 }}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Chambers Letterhead */}
        <div style={{ textAlign: "center", borderBottom: "2px solid #182a3f", paddingBottom: 16, marginBottom: 20 }}>
          <div style={{ display: "inline-block", background: "#182a3f", color: "#dfb56c", padding: "4px 10px", borderRadius: 4, fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
            Legal Chamber Office
          </div>
          <h1 style={{ margin: "4px 0", fontSize: 26, fontFamily: "var(--app-display)", fontWeight: 700, color: "#182a3f", letterSpacing: "-0.02em" }}>
            KOKANE ASSOCIATES
          </h1>
          <p style={{ margin: "2px 0", fontSize: 12, fontWeight: 600, color: "var(--app-slate)" }}>
            Advocates & Legal Consultants · High Court of Judicature & District Courts
          </p>
          <div style={{ fontSize: 10, color: "var(--app-muted)", marginTop: 4 }}>
            <span>Chambers: Chamber No. 14, Bar Association Building, District & Sessions Court, Shivajinagar, Pune 411005</span>
            <br />
            <span>Bar Council of Maharashtra & Goa Reg: <strong>MAH/1829/2012</strong> · Ph: +91 98220 12345 · Email: office@kokane.law</span>
          </div>
        </div>

        {/* Memo Title & Statutory Note */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, background: "#f8fafc", padding: "10px 14px", borderRadius: 8, border: "1px solid var(--app-border)" }}>
          <div>
            <strong style={{ fontSize: 14, color: "#182a3f", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              ADVOCATE'S MEMO OF FEES & BILL OF COSTS
            </strong>
            <div style={{ fontSize: 9, color: "var(--app-muted)", marginTop: 2 }}>
              Issued under the Bar Council of India Rules & Section 9(3) of CGST Act, 2017 (Reverse Charge Mechanism)
            </div>
          </div>
          <span className={`fee-memo-badge ${isPaid ? "teal" : "gold"}`} style={{ background: isPaid ? "#e6f4f2" : "#fef8ec", color: isPaid ? "var(--app-teal)" : "#b25e09", border: `1px solid ${isPaid ? "var(--app-teal)" : "#f59e0b"}` }}>
            {isPaid ? "PAID & SETTLED" : "PAYMENT DUE"}
          </span>
        </div>

        {/* Two-Column Details Block */}
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr .8fr", gap: 20, marginBottom: 20, fontSize: 11 }}>
          <div style={{ padding: "12px 14px", background: "white", border: "1px solid var(--app-border)", borderRadius: 8 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "var(--app-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
              BILLED TO (CLIENT DETAILS)
            </div>
            <strong style={{ fontSize: 13, color: "#182a3f", display: "block" }}>{client ? client.name : "Direct Client"}</strong>
            <div style={{ color: "var(--app-slate)", marginTop: 4, lineHeight: 1.5 }}>
              <div>Ph: {client?.phone || "+91 98221 44550"} · {client?.email || "client@domain.com"}</div>
              <div style={{ marginTop: 4, paddingTop: 4, borderTop: "1px dashed var(--app-border)" }}>
                <strong>Matter / Case:</strong> {matter ? matter.title : invoice.title}
              </div>
              <div><strong>Forum:</strong> {matter?.court_forum || "District & Sessions Court, Pune"}</div>
              {matter?.case_number && <div><strong>Case / CNR:</strong> {matter.case_number}</div>}
            </div>
          </div>

          <div style={{ padding: "12px 14px", background: "white", border: "1px solid var(--app-border)", borderRadius: 8 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "var(--app-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
              BILL PARTICULARS
            </div>
            <table style={{ width: "100%", fontSize: 11, borderSpacing: "0 4px" }}>
              <tbody>
                <tr>
                  <td style={{ color: "var(--app-muted)" }}>Memo / Ref No:</td>
                  <td style={{ textAlign: "right", fontWeight: 700, color: "#182a3f" }}>{invoice.invoice_number}</td>
                </tr>
                <tr>
                  <td style={{ color: "var(--app-muted)" }}>Date of Issue:</td>
                  <td style={{ textAlign: "right" }}>{dateIssued}</td>
                </tr>
                <tr>
                  <td style={{ color: "var(--app-muted)" }}>Payment Due:</td>
                  <td style={{ textAlign: "right" }}>{dateDue}</td>
                </tr>
                <tr>
                  <td style={{ color: "var(--app-muted)" }}>Payment Nature:</td>
                  <td style={{ textAlign: "right", textTransform: "capitalize" }}>{invoice.kind}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Itemized Table */}
        <table className="fee-memo-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>#</th>
              <th>Description of Professional Legal Services / Disbursements</th>
              <th style={{ width: 140 }}>Forum / Stage</th>
              <th style={{ width: 110, textAlign: "right" }}>Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ color: "var(--app-muted)", fontWeight: 700 }}>1</td>
              <td>
                <strong>{invoice.title}</strong>
                <div style={{ fontSize: 10, color: "var(--app-slate)", marginTop: 2 }}>
                  {invoice.notes || "Professional legal representation, drafting, client conference, and appearance before the Hon'ble Court."}
                </div>
              </td>
              <td style={{ color: "var(--app-slate)", fontSize: 10 }}>
                {matter?.court_forum || "District Court"}
              </td>
              <td style={{ textAlign: "right", fontWeight: 700 }}>
                ₹ {invoice.amount.toLocaleString("en-IN")}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr style={{ background: "#f8fafc" }}>
              <td colSpan={3} style={{ textAlign: "right", fontWeight: 600, fontSize: 11, color: "var(--app-slate)" }}>
                Subtotal
              </td>
              <td style={{ textAlign: "right", fontWeight: 700, fontSize: 11 }}>
                ₹ {invoice.amount.toLocaleString("en-IN")}
              </td>
            </tr>
            <tr>
              <td colSpan={3} style={{ textAlign: "right", fontSize: 10, color: "var(--app-muted)" }}>
                Goods & Services Tax (GST Under RCM u/s 9(3) - Advocate services)
              </td>
              <td style={{ textAlign: "right", fontSize: 10, color: "var(--app-muted)" }}>
                Reverse Charge
              </td>
            </tr>
            <tr style={{ borderTop: "2px solid #182a3f", background: "#f0fdf4" }}>
              <td colSpan={3} style={{ textAlign: "right", fontWeight: 800, fontSize: 13, color: "#182a3f" }}>
                TOTAL AMOUNT PAYABLE
              </td>
              <td style={{ textAlign: "right", fontWeight: 800, fontSize: 15, color: "#182a3f" }}>
                ₹ {invoice.amount.toLocaleString("en-IN")}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Amount in Words */}
        <div style={{ background: "#f8fafc", padding: "8px 12px", borderRadius: 6, fontSize: 11, marginBottom: 20 }}>
          <span style={{ color: "var(--app-muted)" }}>Amount in Words: </span>
          <strong style={{ color: "#182a3f" }}>{numberToWordsInr(invoice.amount)}</strong>
        </div>

        {/* Bank & Settlement Details + Sign Block */}
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr .8fr", gap: 20, paddingTop: 10, borderTop: "1px solid var(--app-border)", fontSize: 10 }}>
          <div>
            <div style={{ fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>
              Electronic Settlement / Bank Account
            </div>
            <div style={{ lineHeight: 1.6, color: "var(--app-slate)" }}>
              <div><strong>Account Name:</strong> Kokane Associates - Legal Account</div>
              <div><strong>Bank:</strong> HDFC Bank, Shivajinagar Branch, Pune</div>
              <div><strong>Account Number:</strong> 50200049281734 · <strong>IFSC:</strong> HDFC0000039</div>
              <div><strong>UPI VPA:</strong> <code style={{ background: "#e2e8f0", padding: "1px 5px", borderRadius: 3 }}>kokane.advocates@okhdfcbank</code></div>
            </div>
          </div>

          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }}>
            <div style={{ width: 140, height: 35, borderBottom: "1px solid #182a3f", marginBottom: 4 }} />
            <strong style={{ fontSize: 11, color: "#182a3f" }}>Adv. Mangesh Kokane</strong>
            <span style={{ fontSize: 9, color: "var(--app-muted)" }}>Managing Advocate · MAH/1829/2012</span>
            <span style={{ fontSize: 8, color: "var(--app-teal)", fontWeight: 700, marginTop: 2 }}>KOKANE ASSOCIATES · PUNE</span>
          </div>
        </div>

        {/* Bottom Close Button - Hidden during print */}
        <div className="printable-no-print" style={{ textAlign: "center", marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--app-border)" }}>
          <button type="button" className="secondary-button" onClick={onClose} style={{ minWidth: 120 }}>
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}
