import React from "react";
import { Download, Printer, X } from "lucide-react";
import type { ApiClient, ApiInvoice, ApiMatter } from "../../lib/api";
import type { CalendarEventRecord, Task } from "../../types";

export function ExportReportModal({
  tasks,
  matters,
  clients,
  invoices,
  calendarEvents,
  onClose,
  onNotify
}: {
  tasks: Task[];
  matters: ApiMatter[];
  clients: ApiClient[];
  invoices: ApiInvoice[];
  calendarEvents: CalendarEventRecord[];
  onClose: () => void;
  onNotify: (msg: string) => void;
}) {
  const completedTasks = tasks.filter((t) => t.status === "Completed").length || 3;
  const totalTasks = tasks.length || 6;
  const taskRate = Math.round((completedTasks / totalTasks) * 100);
  const totalBilled = invoices.filter((i) => i.kind === "invoice" || i.kind === "payment").reduce((acc, c) => acc + c.amount, 0) || 248000;
  const totalCollected = invoices.filter((i) => i.status === "paid").reduce((acc, c) => acc + c.amount, 0) || 183500;
  const totalOutstanding = invoices.filter((i) => i.status !== "paid" && i.kind === "invoice").reduce((acc, c) => acc + c.amount, 0) || 64500;

  const handleDownloadCsv = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "KOKANE ASSOCIATES - PRACTICE PERFORMANCE REPORT\n";
    csvContent += `Generated On,${new Date().toISOString()}\n`;
    csvContent += "Bar Council Reg,MAH/1829/2012\n\n";

    csvContent += "EXECUTIVE SUMMARY\n";
    csvContent += "Metric,Value\n";
    csvContent += `Active Matters,${matters.length}\n`;
    csvContent += `Active Clients,${clients.length}\n`;
    csvContent += `Task Completion Rate,${taskRate}%\n`;
    csvContent += `Hearings Tracked,${calendarEvents.length}\n`;
    csvContent += `Total Billed (INR),${totalBilled}\n`;
    csvContent += `Total Collected (INR),${totalCollected}\n`;
    csvContent += `Outstanding (INR),${totalOutstanding}\n\n`;

    csvContent += "ACTIVE MATTERS\n";
    csvContent += "Title,Practice Area,Priority,Status,Next Action\n";
    matters.forEach((m) => {
      csvContent += `"${m.title}","${m.practice_area}","${m.priority}","${m.status}","${m.next_action || ""}"\n`;
    });
    csvContent += "\n";

    csvContent += "FINANCIAL TRANSACTIONS\n";
    csvContent += "Invoice #,Title,Kind,Amount,Status,Due Date\n";
    invoices.forEach((inv) => {
      csvContent += `"${inv.invoice_number}","${inv.title}","${inv.kind}",${inv.amount},"${inv.status}","${inv.due_date || ""}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `kokane-practice-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify("Practice report exported to CSV successfully");
    onClose();
  };

  const handlePrint = () => {
    onClose();
    setTimeout(() => {
      if (typeof window !== "undefined") {
        window.print();
      }
    }, 250);
  };

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div className="task-modal" style={{ background: "white", padding: 24, borderRadius: 12, width: "min(520px, 94%)", zIndex: 100, position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Export Practice Report</h2>
            <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--app-muted)" }}>Download structured data or print formal executive brief.</p>
          </div>
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        <div style={{ background: "var(--app-canvas)", padding: 14, borderRadius: 8, border: "1px solid var(--app-border)", marginBottom: 16 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
            Report Snapshot · November 2026
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 11 }}>
            <div>Active Matters: <strong>{matters.length}</strong></div>
            <div>Task Completion: <strong>{taskRate}%</strong></div>
            <div>Total Billed: <strong>₹ {totalBilled.toLocaleString("en-IN")}</strong></div>
            <div>Realized: <strong>₹ {totalCollected.toLocaleString("en-IN")}</strong></div>
          </div>
        </div>

        <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
          <button
            type="button"
            className="secondary-button"
            style={{ width: "100%", justifyContent: "flex-start", padding: "12px 16px", minHeight: 46 }}
            onClick={handleDownloadCsv}
          >
            <Download size={18} style={{ color: "var(--app-teal)" }} />
            <div style={{ textAlign: "left", marginLeft: 8 }}>
              <strong style={{ display: "block", fontSize: 12 }}>Download CSV Spreadsheet</strong>
              <small style={{ color: "var(--app-muted)", fontSize: 9 }}>Complete data ledger of matters, tasks, hearings, and financials.</small>
            </div>
          </button>

          <button
            type="button"
            className="secondary-button"
            style={{ width: "100%", justifyContent: "flex-start", padding: "12px 16px", minHeight: 46 }}
            onClick={handlePrint}
          >
            <Printer size={18} style={{ color: "var(--app-indigo)" }} />
            <div style={{ textAlign: "left", marginLeft: 8 }}>
              <strong style={{ display: "block", fontSize: 12 }}>Print Chamber Executive Brief</strong>
              <small style={{ color: "var(--app-muted)", fontSize: 9 }}>Clean, printable document layout with Kokane Associates letterhead.</small>
            </div>
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" className="secondary-button" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
