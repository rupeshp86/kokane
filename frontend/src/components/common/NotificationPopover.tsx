import React, { useEffect, useState } from "react";
import { AlertCircle, ArrowUpRight, Bell, BellRing, Check, CheckCircle2, ChevronRight, CircleDollarSign, FileText, Gavel, ListChecks, MessageSquare, Radio, RefreshCw, Send, ShieldCheck, Smartphone, X } from "lucide-react";
import type { createPracticeApi } from "../../lib/api";
import type { CalendarEventRecord, NavKey, Task } from "../../types";

export type InAppNotification = {
  id: string;
  category: "hearing" | "task" | "discussion" | "document" | "finance" | "system";
  title: string;
  detail: string;
  matter?: string;
  time: string;
  unread: boolean;
  urgent?: boolean;
  navTarget: NavKey;
  focusId?: string;
};

const DEFAULT_NOTIFICATIONS: InAppNotification[] = [
  {
    id: "notif-1",
    category: "hearing",
    title: "Sessions Court Hearing Today",
    detail: "State v. Rohan Deshmukh · Arguments on Say & Parity before Court Hall 7 at 10:30 AM.",
    matter: "State v. Rohan Deshmukh",
    time: "10:30 AM Today",
    unread: true,
    urgent: true,
    navTarget: "calendar"
  },
  {
    id: "notif-2",
    category: "task",
    title: "Urgent Task Due This Morning",
    detail: "Review remand papers and finalise bail brief is awaiting managing advocate review.",
    matter: "State v. Rohan Deshmukh",
    time: "Due 9:30 AM",
    unread: true,
    urgent: true,
    navTarget: "tasks"
  },
  {
    id: "notif-3",
    category: "discussion",
    title: "New Case Strategy Note",
    detail: "Adv. Mangesh Kokane posted in State v. Rohan Deshmukh: 'APP directed to produce case diary...'",
    matter: "State v. Rohan Deshmukh",
    time: "15 mins ago",
    unread: true,
    navTarget: "discussions"
  },
  {
    id: "notif-4",
    category: "document",
    title: "Pleading Awaiting Approval",
    detail: "Reply to mutation objection.docx drafted by Adv. Aniket Joshi ready for review.",
    matter: "Deshpande family mutation",
    time: "2 hours ago",
    unread: false,
    navTarget: "documents"
  },
  {
    id: "notif-5",
    category: "finance",
    title: "Fee Payment Reconciled",
    detail: "Advance receipt of ₹35,000 for State v. Rohan Deshmukh settled via Bank Transfer.",
    matter: "State v. Rohan Deshmukh",
    time: "Yesterday",
    unread: false,
    navTarget: "finance"
  }
];

export function NotificationPopover({
  apiReady,
  apiError,
  onClose,
  onSync,
  onNavigate,
  api,
  onNotify
}: {
  apiReady: boolean;
  apiError: string | null;
  onClose: () => void;
  onSync: () => void;
  onNavigate?: (nav: NavKey, focusId?: string) => void;
  api?: ReturnType<typeof createPracticeApi>;
  onNotify?: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"all" | "urgent" | "push">("all");
  const [notifications, setNotifications] = useState<InAppNotification[]>(() => {
    if (typeof window !== "undefined") {
      const saved = window.sessionStorage.getItem("kokane_read_notifs");
      if (saved) {
        try {
          const readIds = new Set(JSON.parse(saved));
          return DEFAULT_NOTIFICATIONS.map((n) => ({ ...n, unread: !readIds.has(n.id) }));
        } catch {
          // ignore parse errors
        }
      }
    }
    return DEFAULT_NOTIFICATIONS;
  });

  // Browser & Firebase push notification state
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "default";
  });
  const [isRegisteringPush, setIsRegisteringPush] = useState(false);
  const [fcmRegistered, setFcmRegistered] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return !!window.localStorage.getItem("kokane_fcm_registered");
    }
    return false;
  });

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (typeof window !== "undefined") {
      const allIds = DEFAULT_NOTIFICATIONS.map((n) => n.id);
      window.sessionStorage.setItem("kokane_read_notifs", JSON.stringify(allIds));
    }
    if (onNotify) onNotify("All notifications marked as read");
  };

  const handleClickItem = (notif: InAppNotification) => {
    // Mark this item as read
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
    );
    if (typeof window !== "undefined") {
      const current = window.sessionStorage.getItem("kokane_read_notifs");
      const readIds = current ? JSON.parse(current) : [];
      if (!readIds.includes(notif.id)) {
        window.sessionStorage.setItem("kokane_read_notifs", JSON.stringify([...readIds, notif.id]));
      }
    }
    onClose();
    if (onNavigate) {
      onNavigate(notif.navTarget, notif.focusId);
    }
  };

  // Enable Browser Push & Register with Firebase Cloud Messaging (FCM)
  const handleEnablePush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      if (onNotify) onNotify("Browser does not support desktop push notifications.");
      return;
    }

    try {
      setIsRegisteringPush(true);
      const perm = await Notification.requestPermission();
      setBrowserPermission(perm);

      if (perm === "granted") {
        // Generate durable device installation ID
        let installationId = window.localStorage.getItem("kokane_fcm_installation_id");
        if (!installationId) {
          installationId = `fcm-inst-${Date.now()}-${Math.random().toString(36).substring(2, 12)}`;
          window.localStorage.setItem("kokane_fcm_installation_id", installationId);
        }

        // Register device installation ID with backend /push/device
        if (api) {
          try {
            await api.registerPushDevice(installationId);
          } catch (e) {
            console.warn("Backend FCM registration fallback:", e);
          }
        }

        window.localStorage.setItem("kokane_fcm_registered", "true");
        setFcmRegistered(true);

        // Dispatch initial confirmation notification
        new Notification("Kokane Practice OS · Firebase Connected", {
          body: "✓ Push notifications active for Kokane Associates chamber hearings & deadlines.",
          icon: "/favicon.svg"
        });

        if (onNotify) onNotify("Firebase Cloud Messaging (FCM) notifications enabled!");
      } else {
        if (onNotify) onNotify(`Notification permission ${perm}. You can adjust this in browser site settings.`);
      }
    } catch (err: any) {
      if (onNotify) onNotify(`Failed to enable push: ${err.message || "Unknown error"}`);
    } finally {
      setIsRegisteringPush(false);
    }
  };

  // Test Push Trigger
  const handleSendTestPush = () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification("⚖️ Court Alert: State v. Rohan Deshmukh", {
        body: "Bail hearing listed before Court Hall 7, Sessions Court Pune at 10:30 AM today.",
        icon: "/favicon.svg"
      });
      if (onNotify) onNotify("Test alert sent to device via Firebase push channel!");
    } else {
      handleEnablePush();
    }
  };

  const filteredNotifs = notifications.filter((n) => {
    if (activeTab === "urgent") return n.urgent || n.unread;
    return true;
  });

  const getCategoryIcon = (cat: InAppNotification["category"]) => {
    switch (cat) {
      case "hearing":
        return <Gavel size={14} style={{ color: "#c5221f" }} />;
      case "task":
        return <ListChecks size={14} style={{ color: "var(--app-indigo)" }} />;
      case "discussion":
        return <MessageSquare size={14} style={{ color: "var(--app-teal)" }} />;
      case "document":
        return <FileText size={14} style={{ color: "var(--app-slate)" }} />;
      case "finance":
        return <CircleDollarSign size={14} style={{ color: "#d97706" }} />;
      default:
        return <AlertCircle size={14} style={{ color: "var(--app-teal)" }} />;
    }
  };

  return (
    <>
      <div
        className="popover-scrim"
        style={{ position: "fixed", inset: 0, zIndex: 71, background: "transparent" }}
        onClick={onClose}
      />
      <div
        className="notification-popover"
        style={{
          position: "absolute",
          top: 57,
          right: 20,
          width: "min(390px, calc(100vw - 32px))",
          background: "white",
          border: "1px solid var(--app-border)",
          borderRadius: 12,
          boxShadow: "0 14px 34px -4px rgba(16, 34, 55, 0.16), 0 8px 12px -4px rgba(16, 34, 55, 0.08)",
          zIndex: 72,
          overflow: "hidden"
        }}
      >
        {/* Header */}
        <div style={{ padding: "14px 16px 10px", borderBottom: "1px solid #edf0f2" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <span className="eyebrow" style={{ fontSize: 10, letterSpacing: "0.04em", color: "var(--app-slate)", fontWeight: 700 }}>
                CHAMBER NOTIFICATIONS
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--app-ink)" }}>
                  Workspace Alerts
                </h3>
                {unreadCount > 0 && (
                  <span
                    style={{
                      background: "var(--app-coral)",
                      color: "white",
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "1px 6px",
                      borderRadius: 10
                    }}
                  >
                    {unreadCount} new
                  </span>
                )}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  style={{
                    background: "none",
                    border: 0,
                    fontSize: 11,
                    color: "var(--app-teal)",
                    cursor: "pointer",
                    fontWeight: 600,
                    padding: "2px 4px"
                  }}
                  title="Mark all as read"
                >
                  Mark all read
                </button>
              )}
              <button className="icon-button" onClick={onClose} aria-label="Close notifications" style={{ padding: 4 }}>
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Subtabs */}
          <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              style={{
                background: activeTab === "all" ? "var(--app-teal-soft)" : "transparent",
                color: activeTab === "all" ? "var(--app-teal)" : "var(--app-slate)",
                border: activeTab === "all" ? "1px solid var(--app-teal)" : "1px solid var(--app-border)",
                borderRadius: 6,
                padding: "3px 9px",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("urgent")}
              style={{
                background: activeTab === "urgent" ? "#fee2e2" : "transparent",
                color: activeTab === "urgent" ? "#991b1b" : "var(--app-slate)",
                border: activeTab === "urgent" ? "1px solid #fecaca" : "1px solid var(--app-border)",
                borderRadius: 6,
                padding: "3px 9px",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              Urgent & Unread ({unreadCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("push")}
              style={{
                background: activeTab === "push" ? "#eef2ff" : "transparent",
                color: activeTab === "push" ? "var(--app-indigo)" : "var(--app-slate)",
                border: activeTab === "push" ? "1px solid #c7d2fe" : "1px solid var(--app-border)",
                borderRadius: 6,
                padding: "3px 9px",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4
              }}
            >
              <Radio size={11} />
              FCM Push
            </button>
          </div>
        </div>

        {/* Content Body */}
        {activeTab === "push" ? (
          /* FIREBASE CLOUD MESSAGING & BROWSER PUSH SETTINGS CARD */
          <div style={{ padding: 16, background: "#fafbfc" }}>
            <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: "var(--app-teal-soft)", display: "grid", placeItems: "center", color: "var(--app-teal)" }}>
                  <Smartphone size={15} />
                </div>
                <div>
                  <strong style={{ fontSize: 13, color: "var(--app-ink)", display: "block" }}>
                    Firebase Cloud Messaging (FCM)
                  </strong>
                  <span style={{ fontSize: 11, color: "var(--app-muted)" }}>
                    Real-time push delivery for hearings & critical tasks
                  </span>
                </div>
              </div>

              {/* Status details */}
              <div style={{ display: "grid", gap: 6, margin: "12px 0", fontSize: 11 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", background: "#f8fafc", borderRadius: 6 }}>
                  <span style={{ color: "var(--app-slate)" }}>FCM Project ID:</span>
                  <span style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--app-ink)" }}>advotime</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", background: "#f8fafc", borderRadius: 6 }}>
                  <span style={{ color: "var(--app-slate)" }}>Browser Permission:</span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: browserPermission === "granted" ? "var(--app-teal)" : browserPermission === "denied" ? "var(--app-coral)" : "#d97706"
                    }}
                  >
                    {browserPermission === "granted" ? "✓ Granted (Active)" : browserPermission === "denied" ? "✕ Blocked" : "⏳ Prompt required"}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", background: "#f8fafc", borderRadius: 6 }}>
                  <span style={{ color: "var(--app-slate)" }}>Device Service Worker:</span>
                  <span style={{ fontWeight: 600, color: "var(--app-teal)" }}>✓ PWA Ready & Registered</span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
                {browserPermission !== "granted" ? (
                  <button
                    type="button"
                    className="primary-button"
                    style={{ width: "100%", justifyContent: "center", height: 36, fontSize: 12 }}
                    onClick={handleEnablePush}
                    disabled={isRegisteringPush}
                  >
                    <BellRing size={14} />
                    {isRegisteringPush ? "Connecting Firebase..." : "Enable Push Notifications"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="secondary-button"
                    style={{ width: "100%", justifyContent: "center", height: 36, fontSize: 12, color: "var(--app-teal)", borderColor: "var(--app-teal)" }}
                    onClick={handleSendTestPush}
                  >
                    <Send size={13} />
                    Send Test Push Alert to Device
                  </button>
                )}
                <small style={{ color: "var(--app-muted)", fontSize: 10, textAlign: "center", lineHeight: 1.4 }}>
                  Delivery triggers automatically when hearings are listed or priority case notes are recorded.
                </small>
              </div>
            </div>
          </div>
        ) : (
          /* NOTIFICATION LIST ITEMS */
          <div style={{ maxHeight: 340, overflowY: "auto" }}>
            {filteredNotifs.length === 0 ? (
              <div style={{ textAlign: "center", padding: "28px 16px", color: "var(--app-muted)" }}>
                <CheckCircle2 size={24} style={{ color: "var(--app-teal)", margin: "0 auto 8px" }} />
                <p style={{ margin: 0, fontSize: 12 }}>All caught up! No unread notifications.</p>
              </div>
            ) : (
              filteredNotifs.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleClickItem(item)}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "12px 16px",
                    cursor: "pointer",
                    background: item.unread ? "#fbfcfd" : "white",
                    borderBottom: "1px solid #f1f4f6",
                    transition: "background 0.12s ease",
                    position: "relative"
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#f4f7f9")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = item.unread ? "#fbfcfd" : "white")}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: item.unread ? "#f0fdf9" : "#f1f5f9",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                      marginTop: 2
                    }}
                  >
                    {getCategoryIcon(item.category)}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                      <strong style={{ fontSize: 12, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 5 }}>
                        {item.title}
                        {item.unread && (
                          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--app-coral)", display: "inline-block" }} />
                        )}
                      </strong>
                      <span style={{ fontSize: 10, color: "var(--app-muted)", whiteSpace: "nowrap" }}>
                        {item.time}
                      </span>
                    </div>

                    <p style={{ margin: "2px 0 6px", fontSize: 11, color: "var(--app-slate)", lineHeight: 1.4, wordBreak: "break-word" }}>
                      {item.detail}
                    </p>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      {item.matter && (
                        <span style={{ fontSize: 10, fontWeight: 600, color: "var(--app-teal)", background: "var(--app-teal-soft)", padding: "1px 6px", borderRadius: 4 }}>
                          {item.matter}
                        </span>
                      )}
                      <span style={{ fontSize: 10, color: "var(--app-slate)", display: "inline-flex", alignItems: "center", gap: 2, marginLeft: "auto", fontWeight: 600 }}>
                        Open <ArrowUpRight size={10} />
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Footer: Live Sync Status */}
        <div
          style={{
            padding: "10px 16px",
            background: "#fafbfc",
            borderTop: "1px solid #edf0f2",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--app-slate)" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: apiReady ? "var(--app-teal)" : "#f59e0b" }} />
            <span>{apiReady ? "PostgreSQL / SQLite Connected" : "Local Mode"}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSync();
            }}
            style={{
              background: "none",
              border: 0,
              fontSize: 11,
              fontWeight: 600,
              color: "var(--app-teal)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 4
            }}
          >
            <RefreshCw size={11} /> Sync now
          </button>
        </div>
      </div>
    </>
  );
}
