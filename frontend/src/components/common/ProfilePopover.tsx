import React from "react";
import { ArrowUpRight, LogOut, Settings2, X } from "lucide-react";
import type { ApiUser } from "../../lib/api";
import type { NavKey } from "../../types";

export function ProfilePopover({
  apiUser,
  onClose,
  onNavigate,
  onLogout
}: {
  apiUser: ApiUser | null;
  onClose: () => void;
  onNavigate: (key: NavKey) => void;
  onLogout: () => void | Promise<void>;
}) {
  const popoverStyle: React.CSSProperties = {
    position: "fixed",
    top: 80,
    right: 24,
    width: 260,
    zIndex: 75,
    boxShadow: "0 10px 30px rgba(10,25,41,0.18)",
    borderRadius: 12
  };

  return (
    <>
      <div
        className="popover-scrim"
        style={{ position: "fixed", inset: 0, zIndex: 74, background: "transparent" }}
        onClick={onClose}
      />
      <div className="profile-popover" style={popoverStyle}>
        <div className="profile-popover-head">
          <span className="profile-avatar">{apiUser ? apiUser.full_name.slice(0, 2).toUpperCase() : "MK"}</span>
          <span>
            <strong>{apiUser ? apiUser.full_name : "Mangesh Kokane"}</strong>
            <small>{apiUser ? apiUser.role.replace("_", " ") : "Managing advocate"} · Online</small>
          </span>
          <button className="icon-button" onClick={onClose} aria-label="Close profile menu">
            <X size={14} />
          </button>
        </div>
        <button
          onClick={() => {
            onClose();
            onNavigate("administration");
          }}
        >
          <Settings2 size={15} />
          <span>Profile & Settings</span>
          <ArrowUpRight size={14} />
        </button>
        <button
          onClick={() => {
            onClose();
            onLogout();
          }}
          style={{ color: "#c62828" }}
        >
          <LogOut size={15} />
          <span>Sign out</span>
          <ArrowUpRight size={14} />
        </button>
      </div>
    </>
  );
}
