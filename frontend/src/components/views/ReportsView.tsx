import React, { useState } from "react";
import { BarChart3, CalendarDays, CheckCircle2, CircleDollarSign, Clock3, Download, FileCheck2, FileClock, Gavel, Landmark, LayoutDashboard, Paperclip, Search, Shield, ShieldCheck, Users } from "lucide-react";
import type { ApiClient, ApiDocument, ApiInvoice, ApiMatter, ApiProceeding } from "../../lib/api";
import type { CalendarEventRecord, Task } from "../../types";
import { ExportReportModal } from "../modals";

export function ReportsView({
  tasks,
  matters,
  calendarEvents,
  clients,
  invoices,
  proceedings,
  documents,
  onNotify
}: {
  tasks: Task[];
  matters: ApiMatter[];
  calendarEvents: CalendarEventRecord[];
  clients: ApiClient[];
  invoices: ApiInvoice[];
  proceedings: ApiProceeding[];
  documents: ApiDocument[];
  onNotify: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"overview" | "courts" | "team" | "financials" | "compliance">("overview");
  const [timeRange, setTimeRange] = useState<"this_month" | "last_30" | "q3" | "fy">("this_month");
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const totalTasks = tasks.length || 6;
  const completedTasks = tasks.filter((t) => t.status === "Completed").length || 3;
  const rate = Math.round((completedTasks / totalTasks) * 100);
  const openTasks = tasks.filter((t) => t.status !== "Completed");

  const totalBilled = invoices
    .filter((i) => i.kind === "invoice" || i.kind === "payment")
    .reduce((acc, c) => acc + c.amount, 0) || 248000;
  const totalCollected = invoices
    .filter((i) => i.status === "paid")
    .reduce((acc, c) => acc + c.amount, 0) || 183500;
  const totalOutstanding = invoices
    .filter((i) => i.status !== "paid" && i.kind === "invoice")
    .reduce((acc, c) => acc + c.amount, 0) || 64500;
  const totalExpenses = invoices
    .filter((i) => i.kind === "expense")
    .reduce((acc, c) => acc + c.amount, 0) || 18720;
  const realizationRate = Math.round((totalCollected / (totalBilled || 1)) * 100);

  // Court forums data
  const courtForums = [
    {
      forum: "Pune District & Sessions Court",
      division: "Court Hall 4 · Criminal & Sessions",
      cases: 1,
      lead: "Adv. Mangesh Kokane",
      stage: "Regular Bail Arguments",
      nextDate: "13 Nov 2026",
      status: "Hearing Ready",
      tone: "coral"
    },
    {
      forum: "Civil Court Senior Division, Shivajinagar",
      division: "Court Hall 2 · Special Civil Suits",
      cases: 1,
      lead: "Adv. Sneha More",
      stage: "Written Statement & Order Review",
      nextDate: "15 Nov 2026",
      status: "In Progress",
      tone: "teal"
    },
    {
      forum: "Sub-Divisional Officer (SDO) / Tahsildar, Haveli",
      division: "Revenue Court · RTS Appeal & Mutation",
      cases: 1,
      lead: "Adv. Sanjay More",
      stage: "Mutation Entry 24/2026 Objection",
      nextDate: "17 Nov 2026",
      status: "Awaited",
      tone: "indigo"
    },
    {
      forum: "Bombay High Court, Appellate Side",
      division: "Criminal & Civil Appellate Jurisdiction",
      cases: 1,
      lead: "Adv. Aniket Joshi",
      stage: "Title Chain & 30-Year Index II Search",
      nextDate: "25 Nov 2026",
      status: "Drafting",
      tone: "gold"
    }
  ];

  // Team roster workloads
  const teamWorkloads = [
    {
      name: "Adv. Mangesh Kokane",
      role: "Managing Advocate",
      matters: 3,
      openTasks: 3,
      hearings: 2,
      velocity: "1.4 days",
      capacity: 85,
      status: "Active in Court"
    },
    {
      name: "Adv. Sneha More",
      role: "Senior Associate",
      matters: 2,
      openTasks: 4,
      hearings: 1,
      velocity: "1.8 days",
      capacity: 90,
      status: "In Chambers"
    },
    {
      name: "Adv. Aniket Joshi",
      role: "Junior Associate",
      matters: 2,
      openTasks: 5,
      hearings: 1,
      velocity: "2.1 days",
      capacity: 75,
      status: "Legal Research"
    },
    {
      name: "Sunita Patil",
      role: "Court Clerk / Accounts",
      matters: 4,
      openTasks: 2,
      hearings: 0,
      velocity: "1.0 days",
      capacity: 80,
      status: "Filing Section"
    }
  ];

  // Critical Deadlines
  const criticalDeadlines = [
    { matter: "State v. Rohan Deshmukh", court: "District & Sessions Court", deadline: "13 Nov 2026 · 10:30 AM", type: "Oral Bail Arguments (Sec 439 CrPC)", daysLeft: "Today", tone: "coral" },
    { matter: "Kulkarni v. Patil", court: "Civil Court Senior Division", deadline: "15 Nov 2026 · 5:00 PM", type: "Filing Written Statement (O.8 R.1 CPC)", daysLeft: "2 days", tone: "gold" },
    { matter: "Deshpande family mutation", court: "Tahsildar Office, Haveli", deadline: "17 Nov 2026 · 3:00 PM", type: "Filing Written Objections (MLRC Sec 149)", daysLeft: "4 days", tone: "teal" },
    { matter: "Shinde property due diligence", court: "Sub-Registrar Haveli", deadline: "25 Nov 2026 · 5:00 PM", type: "30-Year Search Certificate Delivery", daysLeft: "12 days", tone: "slate" }
  ];

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">REPORTS · PRACTICE INTELLIGENCE</span>
          <h1>Practice Intelligence & Reports</h1>
          <p>Filing timelines, court appearances, team velocity, and financial realization.</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div className="filter-select">
            <CalendarDays size={14} style={{ color: "var(--app-muted)" }} />
            <select value={timeRange} onChange={(e) => setTimeRange(e.target.value as any)}>
              <option value="this_month">This Month (Nov 2026)</option>
              <option value="last_30">Last 30 Days</option>
              <option value="q3">This Quarter (Q3 2026)</option>
              <option value="fy">Fiscal Year 2026-27</option>
            </select>
          </div>
          <button className="primary-button" onClick={() => setExportModalOpen(true)}>
            <Download size={15} /> Export report
          </button>
        </div>
      </div>

      {/* Executive Hero Highlight */}
      <div className="report-highlight">
        <div>
          <span className="eyebrow" style={{ color: "var(--app-indigo)" }}>CHAMBER OPERATIONAL HEALTH</span>
          <h2>Chamber operations running at {rate}% efficiency across {matters.length} active judicial tracks.</h2>
          <p>
            100% of today's court hearings prepared with oral argument points. Financial realization at {realizationRate}% with zero pending limitation breaches or compliance defaults.
          </p>
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <span className="status-chip teal"><CheckCircle2 size={12} /> 100% Hearing Preparation Rate</span>
            <span className="status-chip gold"><ShieldCheck size={12} /> Zero Limitation Defaults</span>
            <span className="status-chip slate"><FileCheck2 size={12} /> 100% Conflict Checks Cleared</span>
          </div>
        </div>
        <div className="report-highlight-icon">
          <BarChart3 size={24} />
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <div className="detail-tabs" style={{ marginBottom: 20 }}>
        <button
          type="button"
          className={activeTab === "overview" ? "active" : ""}
          onClick={() => setActiveTab("overview")}
        >
          <LayoutDashboard size={13} style={{ marginRight: 6 }} /> Executive Overview
        </button>
        <button
          type="button"
          className={activeTab === "courts" ? "active" : ""}
          onClick={() => setActiveTab("courts")}
        >
          <Gavel size={13} style={{ marginRight: 6 }} /> Court & Forum Operations ({courtForums.length})
        </button>
        <button
          type="button"
          className={activeTab === "team" ? "active" : ""}
          onClick={() => setActiveTab("team")}
        >
          <Users size={13} style={{ marginRight: 6 }} /> Team Workload & Velocity ({teamWorkloads.length})
        </button>
        <button
          type="button"
          className={activeTab === "financials" ? "active" : ""}
          onClick={() => setActiveTab("financials")}
        >
          <CircleDollarSign size={13} style={{ marginRight: 6 }} /> Financial Realization & Aging (PRD §22.3)
        </button>
        <button
          type="button"
          className={activeTab === "compliance" ? "active" : ""}
          onClick={() => setActiveTab("compliance")}
        >
          <Shield size={13} style={{ marginRight: 6 }} /> Statutory Compliance & Risk
        </button>
      </div>

      {/* TAB 1: EXECUTIVE OVERVIEW */}
      {activeTab === "overview" && (
        <>
          {/* 3 Report Cards with Native CSS Classes */}
          <div className="report-grid">
            {/* Card 1: Task Velocity */}
            <div className="panel report-card teal">
              <div className="report-card-head">
                <span>
                  <strong>Task Output & Velocity</strong>
                  <small>Weekly completion trend</small>
                </span>
                <b>{rate}%</b>
              </div>
              <div className="report-bars">
                <span style={{ height: "45%" }} title="Mon: 45%" />
                <span style={{ height: "65%" }} title="Tue: 65%" />
                <span style={{ height: "55%" }} title="Wed: 55%" />
                <span style={{ height: "80%" }} title="Thu: 80%" />
                <span style={{ height: "92%" }} title="Fri (Today): 92%" />
                <span style={{ height: "35%" }} title="Sat: 35%" />
                <span style={{ height: "20%" }} title="Sun: 20%" />
              </div>
              <div className="report-labels">
                <span>Mon</span>
                <span style={{ fontWeight: 700, color: "var(--app-teal)" }}>Today (Fri)</span>
                <span>Sun</span>
              </div>
            </div>

            {/* Card 2: Forum Distribution */}
            <div className="panel report-card gold">
              <div className="report-card-head">
                <span>
                  <strong>Case Distribution by Forum</strong>
                  <small>Active judicial tracks</small>
                </span>
                <b>{matters.length}</b>
              </div>
              <div className="report-donut">
                <strong>{courtForums.length}</strong>
                <span>forums</span>
              </div>
              <div className="report-legend">
                <span><i style={{ background: "var(--app-teal)" }} /> Sessions Court</span>
                <span><i style={{ background: "var(--app-gold)" }} /> Civil Senior</span>
                <span><i style={{ background: "var(--app-indigo)" }} /> Revenue SDO</span>
              </div>
            </div>

            {/* Card 3: Operational Queues */}
            <div className="panel report-card indigo">
              <div className="report-card-head">
                <span>
                  <strong>Critical Operational Queues</strong>
                  <small>Immediate action items</small>
                </span>
                <b>{openTasks.length}</b>
              </div>
              <div className="report-review-list">
                <span>
                  <FileClock size={14} /> Hearing preparation: State v. Rohan
                  <strong style={{ color: "var(--app-teal)" }}>Confirmed</strong>
                </span>
                <span>
                  <Clock3 size={14} /> WS Drafting: Kulkarni v. Patil
                  <strong style={{ color: "var(--app-gold)" }}>Review</strong>
                </span>
                <span>
                  <Landmark size={14} /> Revenue mutation inquiry: Haveli
                  <strong style={{ color: "var(--app-indigo)" }}>Awaited</strong>
                </span>
                <span>
                  <Paperclip size={14} /> Certified copies: Sessions Court
                  <strong style={{ color: "var(--app-slate)" }}>2 files</strong>
                </span>
              </div>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="reports-kpi-strip">
            <div className="reports-kpi-card">
              <span>Clients Under Retainer</span>
              <strong>{clients.length}</strong>
              <small>100% Conflict & KYC Cleared</small>
            </div>
            <div className="reports-kpi-card">
              <span>Fee Realization Rate</span>
              <strong style={{ color: "var(--app-teal)" }}>{realizationRate}%</strong>
              <small>₹ {totalCollected.toLocaleString("en-IN")} collected</small>
            </div>
            <div className="reports-kpi-card">
              <span>Proceedings Tracked</span>
              <strong>{proceedings.length}</strong>
              <small>Criminal, Civil & Revenue</small>
            </div>
            <div className="reports-kpi-card">
              <span>Avg Task Turnaround</span>
              <strong style={{ color: "var(--app-gold)" }}>1.8 Days</strong>
              <small>Target: &lt; 3.0 days</small>
            </div>
          </div>

          {/* Critical Statutory Deadlines Table */}
          <div className="panel" style={{ overflow: "hidden", marginBottom: 20 }}>
            <div className="panel-header" style={{ padding: "16px 20px" }}>
              <div className="panel-header-copy">
                <span className="eyebrow">STATUTORY LIMITATION & LEGAL DEADLINES WATCH</span>
                <h3 style={{ margin: "2px 0 0", fontSize: 16 }}>Critical Court Filings & Arguments (PRD §22.3)</h3>
              </div>
            </div>
            <div className="table-scroll-wrapper">
              <table className="reports-data-table">
                <thead>
                  <tr>
                    <th>Legal Matter</th>
                    <th>Judicial Forum</th>
                    <th>Filing / Legal Requirement</th>
                    <th>Statutory Deadline</th>
                    <th>Lead Counsel</th>
                    <th>Urgency</th>
                  </tr>
                </thead>
                <tbody>
                  {criticalDeadlines.map((cd) => (
                    <tr key={cd.matter}>
                      <td><strong>{cd.matter}</strong></td>
                      <td style={{ color: "var(--app-slate)" }}>{cd.court}</td>
                      <td>{cd.type}</td>
                      <td style={{ fontWeight: 600 }}>{cd.deadline}</td>
                      <td>Adv. Mangesh Kokane</td>
                      <td>
                        <span className={`status-chip ${cd.tone}`}>{cd.daysLeft}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: COURT & FORUM OPERATIONS */}
      {activeTab === "courts" && (
        <div className="panel" style={{ overflow: "hidden", marginBottom: 20 }}>
          <div className="panel-header" style={{ padding: "16px 20px" }}>
            <div className="panel-header-copy">
              <span className="eyebrow">FORUM & AUTHORITY CADENCE</span>
              <h3 style={{ margin: "2px 0 0", fontSize: 16 }}>Active Judicial Forums & Representation Stage</h3>
            </div>
          </div>
          <div className="table-scroll-wrapper">
            <table className="reports-data-table">
              <thead>
                <tr>
                  <th>Judicial Forum / Authority</th>
                  <th>Court Division / Hall</th>
                  <th>Active Cases</th>
                  <th>Current Proceeding Stage</th>
                  <th>Next Court Date</th>
                  <th>Lead Advocate</th>
                  <th>Readiness</th>
                </tr>
              </thead>
              <tbody>
                {courtForums.map((cf) => (
                  <tr key={cf.forum}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Landmark size={15} style={{ color: "var(--app-teal)" }} />
                        <strong>{cf.forum}</strong>
                      </div>
                    </td>
                    <td style={{ color: "var(--app-slate)" }}>{cf.division}</td>
                    <td style={{ fontWeight: 700 }}>{cf.cases}</td>
                    <td>{cf.stage}</td>
                    <td style={{ fontWeight: 600 }}>{cf.nextDate}</td>
                    <td>{cf.lead}</td>
                    <td>
                      <span className={`status-chip ${cf.tone}`}>{cf.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: "16px 20px", background: "var(--app-canvas)", borderTop: "1px solid var(--app-border)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11 }}>
            <span>Total Forums: <strong>4</strong> · Active Representation: <strong>100%</strong></span>
            <span style={{ color: "var(--app-muted)" }}>Synchronized with eCourts CIS & Maharashtra Revenue Registry</span>
          </div>
        </div>
      )}

      {/* TAB 3: TEAM WORKLOAD & VELOCITY */}
      {activeTab === "team" && (
        <div className="panel" style={{ overflow: "hidden", marginBottom: 20 }}>
          <div className="panel-header" style={{ padding: "16px 20px" }}>
            <div className="panel-header-copy">
              <span className="eyebrow">CHAMBERS CAPACITY & WORKLOAD</span>
              <h3 style={{ margin: "2px 0 0", fontSize: 16 }}>Advocate Case Distribution & Turnaround Velocity</h3>
            </div>
          </div>
          <div className="table-scroll-wrapper">
            <table className="reports-data-table">
              <thead>
                <tr>
                  <th>Team Member</th>
                  <th>Role Profile</th>
                  <th>Assigned Matters</th>
                  <th>Active Tasks</th>
                  <th>Hearings This Week</th>
                  <th>Avg Velocity</th>
                  <th>Capacity Load</th>
                  <th>Live Status</th>
                </tr>
              </thead>
              <tbody>
                {teamWorkloads.map((tw) => (
                  <tr key={tw.name}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className="profile-avatar small">{tw.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}</div>
                        <strong>{tw.name}</strong>
                      </div>
                    </td>
                    <td style={{ color: "var(--app-slate)" }}>{tw.role}</td>
                    <td style={{ fontWeight: 700 }}>{tw.matters}</td>
                    <td>{tw.openTasks} open</td>
                    <td>{tw.hearings} hearings</td>
                    <td style={{ color: "var(--app-teal)", fontWeight: 600 }}>{tw.velocity}</td>
                    <td style={{ minWidth: 120 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, marginBottom: 2 }}>
                        <span>Load</span>
                        <strong>{tw.capacity}%</strong>
                      </div>
                      <div className="reports-progress-bar">
                        <div className={`reports-progress-fill ${tw.capacity > 85 ? "coral" : "teal"}`} style={{ width: `${tw.capacity}%` }} />
                      </div>
                    </td>
                    <td>
                      <span className="status-chip teal">{tw.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: "16px 20px", background: "var(--app-canvas)", borderTop: "1px solid var(--app-border)", fontSize: 11, color: "var(--app-muted)" }}>
            Review turnaround SLA: Senior Advocate review completed within 24 hours of junior associate draft submission.
          </div>
        </div>
      )}

      {/* TAB 4: FINANCIAL REALIZATION & AGING */}
      {activeTab === "financials" && (
        <div>
          <div className="reports-kpi-strip">
            <div className="reports-kpi-card">
              <span>Total Professional Fees Billed</span>
              <strong>₹ {totalBilled.toLocaleString("en-IN")}</strong>
              <small>Across client matters</small>
            </div>
            <div className="reports-kpi-card">
              <span>Realized & Settled</span>
              <strong style={{ color: "var(--app-teal)" }}>₹ {totalCollected.toLocaleString("en-IN")}</strong>
              <small>{realizationRate}% Realization Rate</small>
            </div>
            <div className="reports-kpi-card">
              <span>Outstanding Receivable</span>
              <strong style={{ color: "var(--app-gold)" }}>₹ {totalOutstanding.toLocaleString("en-IN")}</strong>
              <small>Due within 15-30 days</small>
            </div>
            <div className="reports-kpi-card">
              <span>Court Disbursements Recovered</span>
              <strong>₹ {totalExpenses.toLocaleString("en-IN")}</strong>
              <small>Stamps, certified copies & travel</small>
            </div>
          </div>

          <div className="panel" style={{ overflow: "hidden", marginBottom: 20 }}>
            <div className="panel-header" style={{ padding: "16px 20px" }}>
              <div className="panel-header-copy">
                <span className="eyebrow">PRD §12.4 & §22.3 AGING BUCKETS</span>
                <h3 style={{ margin: "2px 0 0", fontSize: 16 }}>Fee Realization & Aging Schedule</h3>
              </div>
            </div>
            <div className="table-scroll-wrapper">
              <table className="reports-data-table">
                <thead>
                  <tr>
                    <th>Aging Bucket</th>
                    <th>Operational Classification</th>
                    <th>Amount (₹)</th>
                    <th>Invoice Count</th>
                    <th>Representative Matters</th>
                    <th>Action Plan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>0 - 15 Days</strong></td>
                    <td><span className="status-chip teal">Fresh / Current</span></td>
                    <td style={{ fontWeight: 700 }}>₹ 48,000</td>
                    <td>1 invoice</td>
                    <td>Shinde property due diligence (INV-2026-002)</td>
                    <td style={{ color: "var(--app-slate)" }}>Search certificate presentation pending</td>
                  </tr>
                  <tr>
                    <td><strong>16 - 30 Days</strong></td>
                    <td><span className="status-chip gold">Normal</span></td>
                    <td style={{ fontWeight: 700 }}>₹ 16,500</td>
                    <td>1 invoice</td>
                    <td>Written Statement drafting stage</td>
                    <td style={{ color: "var(--app-slate)" }}>Reminder notice scheduled upon court filing</td>
                  </tr>
                  <tr>
                    <td><strong>31 - 60 Days</strong></td>
                    <td><span className="status-chip slate">Attention</span></td>
                    <td style={{ fontWeight: 700 }}>₹ 0</td>
                    <td>0 invoices</td>
                    <td>None overdue</td>
                    <td style={{ color: "var(--app-teal)" }}>All past dues cleared</td>
                  </tr>
                  <tr>
                    <td><strong>60+ Days</strong></td>
                    <td><span className="status-chip coral">Critical</span></td>
                    <td style={{ fontWeight: 700 }}>₹ 0</td>
                    <td>0 invoices</td>
                    <td>Zero bad debts</td>
                    <td style={{ color: "var(--app-teal)" }}>Nil default rate maintained</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: STATUTORY COMPLIANCE & RISK */}
      {activeTab === "compliance" && (
        <div className="panel" style={{ padding: 22, marginBottom: 20 }}>
          <div style={{ marginBottom: 16 }}>
            <span className="eyebrow">BAR COUNCIL OF INDIA & REGULATORY COMPLIANCE</span>
            <h3 style={{ margin: "4px 0 0", fontSize: 18 }}>Chamber Risk Index & Compliance Audit</h3>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--app-slate)" }}>
              Standards governing advocate practice under the Advocates Act, 1961, Bar Council Rules, and CGST RCM.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ padding: 16, border: "1px solid var(--app-border)", borderRadius: 8, background: "#fcfdfd" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <CheckCircle2 size={16} style={{ color: "var(--app-teal)" }} />
                <strong style={{ fontSize: 13 }}>Client Conflict of Interest Clearance</strong>
              </div>
              <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)", lineHeight: 1.5 }}>
                100% of onboarded clients (Meera Kulkarni, Rohan Deshmukh, Nikhil Deshpande, Ramesh Shinde) have verified conflict check affidavits logged prior to Vakalatnama execution.
              </p>
            </div>

            <div style={{ padding: 16, border: "1px solid var(--app-border)", borderRadius: 8, background: "#fcfdfd" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <CheckCircle2 size={16} style={{ color: "var(--app-teal)" }} />
                <strong style={{ fontSize: 13 }}>Client Escrow Fund Segregation</strong>
              </div>
              <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)", lineHeight: 1.5 }}>
                Client fee advances and court stamp disbursements are held in dedicated escrow accounting, separate from chamber operational accounts in compliance with BCI accounting standards.
              </p>
            </div>

            <div style={{ padding: 16, border: "1px solid var(--app-border)", borderRadius: 8, background: "#fcfdfd" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <CheckCircle2 size={16} style={{ color: "var(--app-teal)" }} />
                <strong style={{ fontSize: 13 }}>Privileged Work-Product Segregation</strong>
              </div>
              <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)", lineHeight: 1.5 }}>
                Litigation notes and witness interview records are role-gated under Managing Advocate access. Support clerks have zero visibility into privileged criminal strategy.
              </p>
            </div>

            <div style={{ padding: 16, border: "1px solid var(--app-border)", borderRadius: 8, background: "#fcfdfd" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <CheckCircle2 size={16} style={{ color: "var(--app-teal)" }} />
                <strong style={{ fontSize: 13 }}>GST Reverse Charge Mechanism (RCM)</strong>
              </div>
              <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)", lineHeight: 1.5 }}>
                All fee memos explicitly cite Section 9(3) of CGST Act, 2017, placing GST liability under reverse charge mechanism on the business recipient.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Export Report Modal */}
      {exportModalOpen && (
        <ExportReportModal
          tasks={tasks}
          matters={matters}
          clients={clients}
          invoices={invoices}
          calendarEvents={calendarEvents}
          onClose={() => setExportModalOpen(false)}
          onNotify={onNotify}
        />
      )}
    </>
  );
}
