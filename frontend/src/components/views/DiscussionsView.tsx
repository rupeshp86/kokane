import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Building2, Check, CheckCheck, CheckCircle2, Circle, Copy, Download, ExternalLink, Eye, FileText, Filter, Gavel, ListChecks, Lock, LockKeyhole, MessageSquare, Paperclip, Plus, Search, Send, ShieldCheck, Type, X } from "lucide-react";
import type { ApiDiscussion, ApiDocument, ApiMatter } from "../../lib/api";
import type { Task } from "../../types";

export function DiscussionsView({
  discussions,
  matters,
  documents,
  tasks = [],
  onAddNote,
  onSendMessage,
  onConvertToTask,
  onOpenTask,
  onNavigateToMatter,
  onPreviewDoc,
  onDownloadDoc,
  onNotify
}: {
  discussions: ApiDiscussion[];
  matters: ApiMatter[];
  documents?: ApiDocument[];
  tasks?: Task[];
  onAddNote: () => void;
  onSendMessage: (draft: { matter_id?: string; title: string; body: string; visibility: string }) => Promise<void>;
  onConvertToTask: (opts: { messageId: string; text: string; matterId?: string }) => void;
  onOpenTask?: (taskId: string) => void;
  onNavigateToMatter: (matterId: string) => void;
  onPreviewDoc?: (doc: ApiDocument) => void;
  onDownloadDoc?: (doc: ApiDocument) => void;
  onNotify: (msg: string) => void;
}) {
  const [activeChannelId, setActiveChannelId] = useState<string>(matters[0]?.id || "general");
  const [mobileChatView, setMobileChatView] = useState<"channels" | "chat">("chat");
  const [channelFilter, setChannelFilter] = useState<"all" | "matters" | "chambers" | "privileged">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [messageText, setMessageText] = useState("");
  const [selectedTag, setSelectedTag] = useState("⚖️ Legal Strategy");
  const [selectedVisibility, setSelectedVisibility] = useState<"managing_advocate" | "assigned_team" | "workspace">("managing_advocate");
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom when active channel or message list changes
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeChannelId, discussions]);

  // Aggregate channels: General Chambers + All Matters
  const channels = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      subtitle: string;
      type: "matter" | "general";
      practiceArea?: string | null;
      forum?: string | null;
      caseNumber?: string | null;
      priority?: string | null;
      restricted?: boolean;
      lastMsg?: ApiDiscussion;
      msgCount: number;
    }> = [];

    // General Chambers Channel
    const generalMsgs = discussions.filter((d) => !d.matter_id);
    const lastGen = generalMsgs[0];
    list.push({
      id: "general",
      title: "Chambers Daily Docket & Dispatch",
      subtitle: "Court board, cause lists & chamber dispatch",
      type: "general",
      lastMsg: lastGen,
      msgCount: generalMsgs.length
    });

    // Matter Channels
    matters.forEach((m) => {
      const matterMsgs = discussions.filter((d) => d.matter_id === m.id);
      const lastM = matterMsgs[0];
      list.push({
        id: m.id,
        title: m.title,
        subtitle: `${m.case_number || "Filing Ref"} · ${m.court_forum || m.practice_area}`,
        type: "matter",
        practiceArea: m.practice_area,
        forum: m.court_forum,
        caseNumber: m.case_number,
        priority: m.priority,
        restricted: m.restricted,
        lastMsg: lastM,
        msgCount: matterMsgs.length
      });
    });

    return list;
  }, [matters, discussions]);

  // Filter channels by tab and search
  const filteredChannels = useMemo(() => {
    return channels.filter((c) => {
      if (channelFilter === "matters" && c.type !== "matter") return false;
      if (channelFilter === "chambers" && c.type !== "general") return false;
      if (channelFilter === "privileged" && !c.restricted && c.priority !== "critical" && c.type !== "general") return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = c.title.toLowerCase().includes(q);
        const matchSub = c.subtitle.toLowerCase().includes(q);
        const matchBody = c.lastMsg?.body.toLowerCase().includes(q) || false;
        return matchTitle || matchSub || matchBody;
      }
      return true;
    });
  }, [channels, channelFilter, searchQuery]);

  const activeChannel = channels.find((c) => c.id === activeChannelId) || channels[0];
  const activeMatter = activeChannel?.type === "matter" ? matters.find((m) => m.id === activeChannel.id) : null;

  // Active channel messages (sorted chronological: oldest at top, latest at bottom)
  const channelMessages = useMemo(() => {
    const msgs = discussions.filter((d) => (activeChannelId === "general" ? !d.matter_id : d.matter_id === activeChannelId));
    return [...msgs].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }, [discussions, activeChannelId]);

  // Contextual Smart Replies based on practice area
  const quickReplies = useMemo(() => {
    if (!activeMatter) {
      return [
        "📢 Friday cause list and court boards are verified",
        " Certified copy collected from filing registry",
        " Client consultation confirmed in chambers for 5 PM",
        "⚖️ All Vakalatnamas stamped with welfare fund vouchers"
      ];
    }
    const area = activeMatter.practice_area?.toLowerCase() || "";
    if (area.includes("criminal") || area.includes("bail")) {
      return [
        "⚖️ APP filed Say opposing bail; hearing kept tomorrow",
        "📄 Case diary inspected; no physical recovery from client",
        " Parity grounds squarely apply with co-accused #1",
        "🏛️ Local surety verified; release memo format ready"
      ];
    }
    if (area.includes("civil")) {
      return [
        "📄 Exhibit 5 temporary injunction rejoinder prepared",
        "🏛️ Registered Post AD track report attached to service affidavit",
        "📜 Issues framed by Hon'ble Judge; plaintiff affidavit next",
        "⚖️ Defendant's adverse possession plea contradicted by partition deed"
      ];
    }
    if (area.includes("revenue") || area.includes("land")) {
      return [
        "🌾 S.149 MLRC objection delayed by 45 days; limitation applies",
        "📑 Circle Officer spot panchnama confirms continuous cultivation",
        "🏛️ SDO Haveli hearing scheduled for oral arguments",
        " Certified 7/12 extract from 1974 mutation attached"
      ];
    }
    return [
      "🔍 30-Year search from 1996 to 2026 completed at Sub-Registrar",
      "📑 Index II entries clean with zero registered encumbrances",
      "📝 Title Search Certificate drafted; ready for advocate signature",
      "⚖️ Public notice in local newspapers issued without objections"
    ];
  }, [activeMatter]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!messageText.trim() || isSending) return;

    try {
      setIsSending(true);
      await onSendMessage({
        matter_id: activeChannelId === "general" ? undefined : activeChannelId,
        title: selectedTag,
        body: messageText.trim(),
        visibility: selectedVisibility
      });
      setMessageText("");
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getSenderDetails = (authorId: string) => {
    if (authorId === "774da168-fcca-4077-b3a9-0cd3ebb2d023") {
      return { name: "Adv. Aniket Joshi", role: "Associate Advocate", initials: "AJ", isSelf: false, tone: "indigo" };
    }
    if (authorId === "0a235402-53e6-4cf9-a6f0-9b2acfe9a335") {
      return { name: "Sanjay More", role: "Court Clerk / Paralegal", initials: "SM", isSelf: false, tone: "gold" };
    }
    return { name: "Adv. Mangesh Kokane", role: "Managing Advocate (You)", initials: "MK", isSelf: true, tone: "teal" };
  };

  const renderDeliveryTicks = (msg: ApiDiscussion, isSelf: boolean) => {
    if (!isSelf) return null;
    const status = msg.delivery_status || (msg.id.startsWith("disc-local-") ? "sent" : "read");

    if (status === "sent") {
      return (
        <span
          title="Single grey tick · Sent & queued from device"
          style={{ display: "inline-flex", alignItems: "center", marginLeft: 3 }}
        >
          <Check size={12} style={{ color: "var(--app-muted)" }} />
        </span>
      );
    }

    if (status === "delivered") {
      return (
        <span
          title="Double grey tick · Delivered & stored in chamber ledger"
          style={{ display: "inline-flex", alignItems: "center", marginLeft: 3 }}
        >
          <CheckCheck size={12} style={{ color: "var(--app-muted)" }} />
        </span>
      );
    }

    return (
      <span
        title="Double teal tick · Read by chamber advocates"
        style={{ display: "inline-flex", alignItems: "center", marginLeft: 3 }}
      >
        <CheckCheck size={12} style={{ color: "var(--app-teal)" }} />
      </span>
    );
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">CHAMBERS STRATEGY & MESSAGING HUB · PRIVILEGED</span>
          <h1>Chambers Discussions & Strategy</h1>
          <p>Real-time WhatsApp-style chamber communications, strategy conferences, case theories, and directions.</p>
        </div>
        <div className="heading-actions">
          <button className="primary-button" onClick={onAddNote}>
            <Plus size={16} /> Add formal note
          </button>
        </div>
      </div>

      <div className="whatsapp-chat-container">
        {/* LEFT CHANNEL SIDEBAR */}
        <aside className={`chat-channels-sidebar ${mobileChatView === "channels" ? "mobile-show" : "mobile-hide"}`}>
          <div className="chat-sidebar-header">
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--app-teal)", color: "white", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 13 }}>
                K
              </div>
              <div>
                <strong style={{ fontSize: 12, color: "var(--app-ink)", display: "block" }}>Chambers Communications</strong>
                <small style={{ fontSize: 9, color: "var(--app-muted)" }}>{channels.length} active channels</small>
              </div>
            </div>
            <button className="icon-button" onClick={onAddNote} title="New discussion note">
              <Plus size={15} />
            </button>
          </div>

          <div className="chat-sidebar-search">
            <div className="chat-search-input-wrap">
              <Search size={13} style={{ color: "var(--app-muted)" }} />
              <input
                type="text"
                placeholder="Search chats, matters, team..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button style={{ border: 0, background: "none", cursor: "pointer", color: "var(--app-muted)", padding: 0 }} onClick={() => setSearchQuery("")}>
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="chat-filter-tabs">
            <button className={`chat-filter-tab ${channelFilter === "all" ? "active" : ""}`} onClick={() => setChannelFilter("all")}>
              All ({channels.length})
            </button>
            <button className={`chat-filter-tab ${channelFilter === "matters" ? "active" : ""}`} onClick={() => setChannelFilter("matters")}>
              Matters ({matters.length})
            </button>
            <button className={`chat-filter-tab ${channelFilter === "chambers" ? "active" : ""}`} onClick={() => setChannelFilter("chambers")}>
              Chambers (1)
            </button>
            <button className={`chat-filter-tab ${channelFilter === "privileged" ? "active" : ""}`} onClick={() => setChannelFilter("privileged")}>
              <Lock size={11} style={{ marginRight: 2 }} />
              Privileged
            </button>
          </div>

          <div className="chat-channel-list">
            {filteredChannels.map((c) => {
              const isActive = c.id === activeChannelId;
              const formattedTime = c.lastMsg ? new Date(c.lastMsg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
              const sender = c.lastMsg ? getSenderDetails(c.lastMsg.author_id) : null;

              return (
                <div
                  key={c.id}
                  className={`chat-channel-item ${isActive ? "active" : ""}`}
                  onClick={() => {
                    setActiveChannelId(c.id);
                    setMobileChatView("chat");
                  }}
                >
                  <div
                    className="chat-channel-avatar"
                    style={{
                      background: c.type === "general" ? "var(--app-canvas)" : c.practiceArea?.toLowerCase().includes("criminal") ? "var(--app-coral-soft)" : "var(--app-teal-soft)",
                      color: c.type === "general" ? "var(--app-ink)" : c.practiceArea?.toLowerCase().includes("criminal") ? "var(--app-coral)" : "var(--app-teal)"
                    }}
                  >
                    {c.type === "general" ? <Building2 size={16} /> : c.practiceArea?.toLowerCase().includes("criminal") ? <Gavel size={16} /> : <FileText size={16} />}
                  </div>

                  <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 2 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <strong style={{ fontSize: 11, color: "var(--app-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {c.title}
                      </strong>
                      <span style={{ fontSize: 9, color: "var(--app-muted)", marginLeft: 6, flexShrink: 0 }}>
                        {formattedTime}
                      </span>
                    </div>

                    <small
                      style={{
                        fontSize: 9.5,
                        color: "var(--app-slate)",
                        lineHeight: 1.35,
                        wordBreak: "break-word",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden"
                      }}
                    >
                      {c.subtitle}
                    </small>

                    <div style={{ display: "flex", alignItems: "flex-start", gap: 4, marginTop: 2 }}>
                      {c.lastMsg && sender?.isSelf && (
                        c.lastMsg.delivery_status === "sent" ? (
                          <Check size={11} style={{ color: "var(--app-muted)", flexShrink: 0, marginTop: 2 }} />
                        ) : c.lastMsg.delivery_status === "delivered" ? (
                          <CheckCheck size={11} style={{ color: "var(--app-muted)", flexShrink: 0, marginTop: 2 }} />
                        ) : (
                          <CheckCheck size={11} style={{ color: "var(--app-teal)", flexShrink: 0, marginTop: 2 }} />
                        )
                      )}
                      <span
                        style={{
                          fontSize: 9.5,
                          color: "var(--app-muted)",
                          lineHeight: 1.35,
                          wordBreak: "break-word",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                          flex: 1
                        }}
                      >
                        {c.lastMsg ? c.lastMsg.body : "No notes recorded yet"}
                      </span>
                      {c.msgCount > 0 && (
                        <span style={{ padding: "1px 5px", borderRadius: 8, background: isActive ? "var(--app-teal)" : "#edf2f7", color: isActive ? "white" : "var(--app-slate)", fontSize: 8, fontWeight: 700, flexShrink: 0, alignSelf: "flex-start" }}>
                          {c.msgCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* RIGHT MAIN CHAT AREA */}
        <main className={`chat-main-window ${mobileChatView === "chat" ? "mobile-show" : "mobile-hide"}`}>
          {/* CHAT HEADER */}
          <div className="chat-window-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
              <button
                type="button"
                className="chat-mobile-back-btn"
                onClick={() => setMobileChatView("channels")}
                title="Back to all channels"
              >
                <ArrowLeft size={16} />
              </button>

              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  display: "grid",
                  placeItems: "center",
                  background: activeChannel?.type === "general" ? "var(--app-canvas)" : "var(--app-teal-soft)",
                  color: activeChannel?.type === "general" ? "var(--app-ink)" : "var(--app-teal)",
                  flexShrink: 0,
                  position: "relative"
                }}
              >
                {activeChannel?.type === "general" ? <Building2 size={18} /> : <Gavel size={18} />}
                <span style={{ position: "absolute", bottom: -2, right: -2, width: 9, height: 9, borderRadius: "50%", background: "#10b981", border: "2px solid white" }} />
              </div>

              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", lineHeight: 1.25 }}>
                  <h2 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: "var(--app-ink)" }}>
                    {activeChannel?.title}
                  </h2>
                  <span className="status-chip teal small" style={{ fontSize: 9.5, padding: "1px 7px", fontWeight: 600 }}>
                    3 active advocates
                  </span>
                </div>
                <div style={{ fontSize: 10.5, color: "var(--app-slate)", marginTop: 2, lineHeight: 1.35, wordBreak: "break-word" }}>
                  {activeChannel?.subtitle}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <span className="status-chip slate" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 9 }}>
                <ShieldCheck size={11} style={{ color: "var(--app-teal)" }} />
                <span>Privileged u/s 126 IEA</span>
              </span>

              {activeMatter && (
                <button
                  className="secondary-button small"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                  onClick={() => onNavigateToMatter(activeMatter.id)}
                >
                  <ArrowUpRight size={13} />
                  <span>Matter 360</span>
                </button>
              )}
            </div>
          </div>

          {/* MESSAGE FEED */}
          <div className="chat-message-feed">
            <div className="chat-security-banner">
              <LockKeyhole size={13} style={{ flexShrink: 0 }} />
              <span>
                <strong>Confidential Chamber Communications:</strong> Deliberations, case theories, and research are protected by Legal Professional Privilege under Section 126 of the Indian Evidence Act, 1872.
              </span>
            </div>

            <div className="chat-date-divider">
              <span>Friday, 21 November 2026</span>
            </div>

            {channelMessages.length === 0 ? (
              <div style={{ margin: "auto", textAlign: "center", padding: 30, color: "var(--app-muted)" }}>
                <MessageSquare size={36} style={{ margin: "0 auto 10px", color: "#cbd5e1" }} />
                <strong style={{ display: "block", fontSize: 13, color: "var(--app-ink)" }}>No messages in this channel yet</strong>
                <p style={{ margin: "4px 0 16px", fontSize: 11 }}>
                  Begin legal strategy deliberations, case notes, or select one of the suggested quick updates below.
                </p>
              </div>
            ) : (
              channelMessages.map((msg) => {
                const sender = getSenderDetails(msg.author_id);
                const timeStr = new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                const linkedTask = tasks.find(
                  (t) => t.sourceMessageId === msg.id || (t as any).description?.includes(msg.id)
                );

                // Extract any attached documents referenced in this message
                const attachedDocs: ApiDocument[] = [];
                if (documents && documents.length > 0) {
                  const docTagRegex = /\[doc:([^\|]+)\|([^\]]+)\]/g;
                  let match;
                  while ((match = docTagRegex.exec(msg.body)) !== null) {
                    const docId = match[1];
                    const d = documents.find((item) => item.id === docId);
                    if (d && !attachedDocs.some((f) => f.id === d.id)) attachedDocs.push(d);
                  }
                  const legacyRegex = /\[Attached document:\s*([^\]]+)\]/gi;
                  while ((match = legacyRegex.exec(msg.body)) !== null) {
                    const docName = match[1].trim();
                    const d = documents.find((item) => item.name.toLowerCase() === docName.toLowerCase());
                    if (d && !attachedDocs.some((f) => f.id === d.id)) attachedDocs.push(d);
                  }
                }

                const cleanBody = msg.body
                  .replace(/\[doc:[^\|]+\|([^\]]+)\]/g, "$1")
                  .replace(/\[Attached document:\s*([^\]]+)\]/gi, "$1");

                return (
                  <div key={msg.id} className={`chat-bubble-row ${sender.isSelf ? "outbound" : "inbound"}`}>
                    <div className={`chat-bubble ${sender.isSelf ? "outbound" : "inbound"}`}>
                      <div className="chat-bubble-header">
                        <span className="chat-bubble-sender">{sender.name}</span>
                        {msg.title && (
                          <span className="chat-bubble-tag" style={{ color: sender.isSelf ? "var(--app-teal)" : "var(--app-slate)" }}>
                            {msg.title}
                          </span>
                        )}
                      </div>

                      <p className="chat-bubble-text">{cleanBody}</p>

                      {/* Interactive Document Attachment Card */}
                      {attachedDocs.length > 0 && (
                        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                          {attachedDocs.map((attDoc) => {
                            const isDocPdf = (attDoc.mime_type || "").toLowerCase() === "application/pdf" || attDoc.name.toLowerCase().endsWith(".pdf");
                            const sizeFormatted = attDoc.size_bytes >= 1024 * 1024
                              ? `${(attDoc.size_bytes / (1024 * 1024)).toFixed(1)} MB`
                              : `${(attDoc.size_bytes / 1024).toFixed(0)} KB`;
                            return (
                              <div
                                key={attDoc.id}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  background: sender.isSelf ? "rgba(255, 255, 255, 0.95)" : "#f8fafc",
                                  border: "1px solid #cbd5e1",
                                  borderRadius: 8,
                                  padding: "8px 12px",
                                  gap: 10,
                                  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)"
                                }}
                              >
                                <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                                  <div
                                    style={{
                                      width: 28,
                                      height: 28,
                                      borderRadius: 6,
                                      background: isDocPdf ? "#fee2e2" : "#e0f2fe",
                                      color: isDocPdf ? "#dc2626" : "#0284c7",
                                      display: "grid",
                                      placeItems: "center",
                                      flexShrink: 0
                                    }}
                                  >
                                    <FileText size={15} />
                                  </div>
                                  <div style={{ minWidth: 0 }}>
                                    <strong
                                      title={attDoc.name}
                                      style={{
                                        display: "block",
                                        fontSize: 11.5,
                                        fontWeight: 600,
                                        color: "#0f172a",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap"
                                      }}
                                    >
                                      {attDoc.name}
                                    </strong>
                                    <small style={{ fontSize: 10, color: "#64748b" }}>
                                      {sizeFormatted} · {attDoc.state?.toUpperCase() || "RECORD"}
                                    </small>
                                  </div>
                                </div>

                                <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                                  {onPreviewDoc && (
                                    <button
                                      type="button"
                                      className="primary-button small"
                                      onClick={() => onPreviewDoc(attDoc)}
                                      style={{
                                        fontSize: 10,
                                        padding: "3px 8px",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 3,
                                        background: "var(--app-teal)"
                                      }}
                                      title="Preview document in certified viewer modal"
                                    >
                                      <Eye size={11} />
                                      <span>Preview</span>
                                    </button>
                                  )}
                                  {onDownloadDoc && (
                                    <button
                                      type="button"
                                      className="secondary-button small"
                                      onClick={() => onDownloadDoc(attDoc)}
                                      style={{
                                        fontSize: 10,
                                        padding: "3px 7px",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 3
                                      }}
                                      title="Download authentic file"
                                    >
                                      <Download size={11} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="chat-bubble-footer">
                        <div className="chat-bubble-actions">
                          <button
                            className="chat-bubble-action-btn"
                            title="Copy text"
                            onClick={() => {
                              navigator.clipboard.writeText(msg.body);
                              onNotify("Message copied to clipboard");
                            }}
                          >
                            <Copy size={10} />
                            <span>Copy</span>
                          </button>
                          {linkedTask ? (
                            <button
                              className="chat-bubble-action-btn linked-task-active"
                              title={`Task ${linkedTask.id} already exists for this message. Click to view/edit details.`}
                              onClick={() => {
                                if (onOpenTask) onOpenTask(linkedTask.id);
                                else onConvertToTask({ messageId: msg.id, text: msg.body, matterId: msg.matter_id || undefined });
                              }}
                              style={{
                                color: "var(--app-teal)",
                                background: "#f0fdf9",
                                border: "1px solid #cceee8",
                                borderRadius: 4,
                                padding: "2px 6px",
                                fontWeight: 700,
                                fontSize: 9
                              }}
                            >
                              <CheckCircle2 size={10} style={{ color: "var(--app-teal)" }} />
                              <span>Task {linkedTask.id}</span>
                              <ExternalLink size={9} />
                            </button>
                          ) : (
                            <button
                              className="chat-bubble-action-btn"
                              title="Convert message to actionable task with confirmed date/time"
                              onClick={() => onConvertToTask({ messageId: msg.id, text: msg.body, matterId: msg.matter_id || (activeChannelId === "general" ? undefined : activeChannelId) })}
                            >
                              <ListChecks size={10} />
                              <span>Convert to task</span>
                            </button>
                          )}
                        </div>

                        {/* Persistent badge visible without hovering */}
                        {linkedTask && (
                          <span
                            onClick={() => onOpenTask && onOpenTask(linkedTask.id)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 3,
                              fontSize: 9,
                              fontWeight: 700,
                              color: "var(--app-teal)",
                              background: "#e6fcf5",
                              border: "1px solid #b2f2bb",
                              borderRadius: 4,
                              padding: "1px 5px",
                              cursor: "pointer",
                              marginRight: 6
                            }}
                            title={`Linked Task: ${linkedTask.title} (${linkedTask.status}). Click to open.`}
                          >
                            <CheckCircle2 size={9} />
                            <span>{linkedTask.id}</span>
                          </span>
                        )}

                        <span>{timeStr}</span>
                        {renderDeliveryTicks(msg, sender.isSelf)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* QUICK SMART REPLIES */}
          <div className="chat-quick-replies">
            <span style={{ fontSize: 9, fontWeight: 700, color: "var(--app-muted)", alignSelf: "center", whiteSpace: "nowrap", flexShrink: 0 }}>
              Quick prompts:
            </span>
            {quickReplies.map((qr, idx) => (
              <button
                key={idx}
                type="button"
                className="chat-quick-chip"
                onClick={() => setMessageText(qr)}
              >
                {qr}
              </button>
            ))}
          </div>

          {/* BOTTOM COMPOSER BAR */}
          <form className="chat-composer-bar" onSubmit={handleSend}>
            <div className="chat-composer-controls">
              <div className="chat-controls-left" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  className="chat-control-select"
                  style={{ fontSize: 10, padding: "3px 22px 3px 8px", borderRadius: 6, border: "1px solid #d5dfe6", backgroundColor: "white", color: "var(--app-ink)" }}
                >
                  <option value="⚖️ Legal Strategy">⚖️ Legal Strategy</option>
                  <option value="🏛️ Court Update">🏛️ Court Update</option>
                  <option value="📜 Case Law Citation">📜 Case Law Citation</option>
                  <option value="🚨 Urgent Direction">🚨 Urgent Direction</option>
                  <option value="🔒 Privileged Assessment">🔒 Privileged Assessment</option>
                  <option value="💬 General Discussion">💬 General Discussion</option>
                </select>

                <select
                  value={selectedVisibility}
                  onChange={(e) => setSelectedVisibility(e.target.value as any)}
                  className="chat-control-select"
                  style={{ fontSize: 10, padding: "3px 22px 3px 8px", borderRadius: 6, border: "1px solid #d5dfe6", backgroundColor: "white", color: "var(--app-slate)" }}
                >
                  <option value="managing_advocate">🔒 Managing Advocate Only</option>
                  <option value="assigned_team">👥 Assigned Team</option>
                  <option value="workspace">🏢 All Chambers Members</option>
                </select>

                {documents && documents.length > 0 && (
                  <div style={{ position: "relative" }}>
                    <button
                      type="button"
                      className="chat-bubble-action-btn"
                      style={{ padding: "3px 6px", border: "1px solid #d5dfe6", borderRadius: 6, background: "white" }}
                      onClick={() => setAttachMenuOpen(!attachMenuOpen)}
                    >
                      <Paperclip size={11} />
                      <span>{attachMenuOpen ? "Close files" : "Attach file"}</span>
                    </button>

                    {attachMenuOpen && (
                      <div
                        style={{
                          position: "absolute",
                          bottom: "100%",
                          left: 0,
                          marginBottom: 6,
                          width: 240,
                          maxHeight: 180,
                          overflowY: "auto",
                          background: "white",
                          border: "1px solid var(--app-border)",
                          borderRadius: 8,
                          boxShadow: "0 4px 14px rgba(0,0,0,0.1)",
                          zIndex: 20,
                          padding: 6
                        }}
                      >
                        <strong style={{ fontSize: 9, color: "var(--app-muted)", display: "block", padding: "4px 6px" }}>
                          Select document reference:
                        </strong>
                        {documents.map((doc) => (
                          <div
                            key={doc.id}
                            style={{ padding: "5px 6px", fontSize: 10, cursor: "pointer", borderRadius: 4, display: "flex", alignItems: "center", gap: 6 }}
                            className="chat-quick-chip"
                            onClick={() => {
                              setMessageText((prev) => (prev ? `${prev} [doc:${doc.id}|${doc.name}]` : `Reviewing attached document: [doc:${doc.id}|${doc.name}]`));
                              setAttachMenuOpen(false);
                            }}
                          >
                            <FileText size={11} />
                            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{doc.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <small className="chat-desktop-shortcut-hint" style={{ fontSize: 9, color: "var(--app-muted)", flexShrink: 0 }}>
                Press <strong>Enter</strong> to send · <strong>Shift+Enter</strong> for newline
              </small>
            </div>

            <div className="chat-composer-inputs">
              <textarea
                className="chat-composer-textarea"
                rows={2}
                placeholder={`Type a strategy note or message for ${activeChannel?.title}...`}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyDown={handleKeyDown}
              />

              <button
                type="submit"
                className="chat-send-btn"
                disabled={!messageText.trim() || isSending}
                title="Send message"
              >
                <Send size={15} />
              </button>
            </div>
          </form>
        </main>
      </div>
    </>
  );
}
