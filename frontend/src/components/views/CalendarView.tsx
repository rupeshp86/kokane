import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, Calendar, CalendarDays, CalendarPlus, Check, CheckCircle2, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, Clock3, Filter, Gavel, Landmark, List, Search, ShieldCheck, Sparkles, Users, X } from "lucide-react";
import type { ApiClient, ApiMatter, ApiTeamMember } from "../../lib/api";
import type { CalendarEventRecord, NavKey, Task } from "../../types";
import { safeParseDate } from "../../utils/formatters";
import { CalendarEventModal } from "../modals";

// Smart Helper to format hour integer to 12-hour AM/PM label
function formatHourLabel(h: number): string {
  if (h === 0 || h === 24) return "12 AM";
  if (h === 12) return "12 PM";
  if (h > 12) return `${h - 12} PM`;
  return `${h} AM`;
}

export const CALENDAR_START_HOUR = 9;  // 9:00 AM (Fixed 9 AM to 9 PM schedule)
export const CALENDAR_END_HOUR = 21;   // 9:00 PM
export const TOTAL_CALENDAR_HOURS = CALENDAR_END_HOUR - CALENDAR_START_HOUR; // 12 hours

// Smart Helper to calculate time range (Fixed strictly 9 AM to 9 PM as requested)
function getCalendarTimeRange(): {
  startHour: number;
  endHour: number;
  totalHours: number;
  hourLabels: string[];
} {
  const startHour = CALENDAR_START_HOUR;
  const endHour = CALENDAR_END_HOUR;
  const totalHours = endHour - startHour;
  const hourLabels = Array.from({ length: totalHours }, (_, i) => formatHourLabel(startHour + i));
  return { startHour, endHour, totalHours, hourLabels };
}

export interface DayViewSegment {
  id: string;
  type: "collapsed_gap" | "active_event" | "empty_hour";
  startHour: number;
  endHour: number;
  hour?: number;
  label?: string;
  badge?: string;
  heightPx: number;
  events?: CalendarEventRecord[];
}

function buildDayViewSegments(
  events: CalendarEventRecord[],
  startHour = CALENDAR_START_HOUR,
  endHour = CALENDAR_END_HOUR,
  collapseEnabled = true
): DayViewSegment[] {
  if (events.length === 0) {
    return [
      {
        id: "all-day-open",
        type: "collapsed_gap",
        startHour,
        endHour,
        label: "Chamber Open Day · Full day available for drafting, client meetings & strategy",
        badge: `${formatHourLabel(startHour)} – ${formatHourLabel(endHour)} (All Day Open)`,
        heightPx: 120
      }
    ];
  }

  // Parse and sort events
  const parsed = events
    .map((e) => {
      const s = safeParseDate(e.startsAt) || new Date();
      const en = safeParseDate(e.endsAt) || new Date(s.getTime() + 3600000);
      const sH = Math.max(startHour, Math.min(endHour, s.getHours() + s.getMinutes() / 60));
      const eH = Math.max(startHour, Math.min(endHour, en.getHours() + en.getMinutes() / 60));
      return { event: e, sH, eH, rawStart: s, rawEnd: en };
    })
    .sort((a, b) => a.sH - b.sH);

  // Group overlapping events into clusters (strictly when item starts before previous ends)
  const clusters: { startH: number; endH: number; events: CalendarEventRecord[] }[] = [];
  parsed.forEach((item) => {
    if (clusters.length === 0) {
      clusters.push({ startH: item.sH, endH: Math.max(item.sH + 1, item.eH), events: [item.event] });
    } else {
      const last = clusters[clusters.length - 1];
      if (item.sH < last.endH) {
        last.endH = Math.max(last.endH, item.eH);
        last.events.push(item.event);
      } else {
        clusters.push({ startH: item.sH, endH: Math.max(item.sH + 1, item.eH), events: [item.event] });
      }
    }
  });

  const segments: DayViewSegment[] = [];
  let currentH = startHour;

  clusters.forEach((cluster, idx) => {
    const clusterStartFloor = Math.floor(cluster.startH);
    if (clusterStartFloor > currentH) {
      const gapDuration = clusterStartFloor - currentH;
      if (collapseEnabled && gapDuration >= 2) {
        // Collapsed accordion gap as requested (e.g. 10 AM ... 4 PM)
        const firstEvtHour = Math.floor(cluster.startH);
        const firstEvtMins = Math.round((cluster.startH - firstEvtHour) * 60);
        const displayTime = `${firstEvtHour > 12 ? firstEvtHour - 12 : firstEvtHour}:${firstEvtMins.toString().padStart(2, "0")} ${firstEvtHour >= 12 ? "PM" : "AM"}`;
        const accordionStart = currentH === 9 ? 10 : currentH; // Clean 10 AM to 4 PM display

        segments.push({
          id: `gap-${currentH}-${clusterStartFloor}`,
          type: "collapsed_gap",
          startHour: accordionStart,
          endHour: clusterStartFloor,
          label: `Chamber Open Window · Available for case drafting & preparation till ${displayTime}`,
          badge: `${formatHourLabel(accordionStart)} – ${displayTime} (${(cluster.startH - currentH).toFixed(1)}h open)`,
          heightPx: 56
        });
      } else {
        for (let h = currentH; h < clusterStartFloor; h++) {
          segments.push({
            id: `hour-${h}`,
            type: "empty_hour",
            startHour: h,
            endHour: h + 1,
            hour: h,
            heightPx: 36
          });
        }
      }
    }

    // Active event block with expanded card height (generous room so cards never overlap or squish)
    const clusterEndCeil = Math.min(endHour, Math.max(clusterStartFloor + 1, Math.ceil(cluster.endH)));
    const activeHeight = Math.max(160, cluster.events.length * 170);
    segments.push({
      id: `cluster-${idx}-${clusterStartFloor}`,
      type: "active_event",
      startHour: clusterStartFloor,
      endHour: clusterEndCeil,
      hour: clusterStartFloor,
      events: cluster.events,
      heightPx: activeHeight
    });

    currentH = clusterEndCeil;
  });

  // Gap after last cluster till endHour
  if (currentH < endHour) {
    const gapDuration = endHour - currentH;
    if (collapseEnabled && gapDuration >= 2) {
      segments.push({
        id: `gap-${currentH}-${endHour}`,
        type: "collapsed_gap",
        startHour: currentH,
        endHour: endHour,
        label: "Chamber Closing · Evening Case Research & Strategy Window",
        badge: `${formatHourLabel(currentH)} – ${formatHourLabel(endHour)} (${gapDuration}h open)`,
        heightPx: 50
      });
    } else {
      for (let h = currentH; h < endHour; h++) {
        segments.push({
          id: `hour-${h}`,
          type: "empty_hour",
          startHour: h,
          endHour: h + 1,
          hour: h,
          heightPx: 32
        });
      }
    }
  }

  return segments;
}

// Smart Helper to calculate free chamber windows for any date
function getDayFreeTimeSummary(dayEvents: CalendarEventRecord[], startHour = CALENDAR_START_HOUR, endHour = CALENDAR_END_HOUR): {
  label: string;
  isFreeAllDay: boolean;
  freeMorning: boolean;
  firstEventTime?: string;
  freeWindow?: string;
  firstEventStartHour?: number;
} {
  if (dayEvents.length === 0) {
    return {
      label: "All Day Open",
      isFreeAllDay: true,
      freeMorning: true,
      freeWindow: `${formatHourLabel(startHour)} – ${formatHourLabel(endHour)} (Full Day Open)`
    };
  }

  const parsed = dayEvents
    .map((e) => {
      const s = safeParseDate(e.startsAt);
      const en = safeParseDate(e.endsAt);
      const rawStart = s ? s.getHours() + s.getMinutes() / 60 : startHour;
      const rawEnd = en ? en.getHours() + en.getMinutes() / 60 : rawStart + 1;
      return {
        event: e,
        title: e.title,
        startHour: Math.max(startHour, Math.min(endHour, rawStart)),
        endHour: Math.max(startHour, Math.min(endHour, Math.max(rawStart + 0.5, rawEnd))),
        timeStr: e.time
      };
    })
    .sort((a, b) => a.startHour - b.startHour);

  const firstEvent = parsed[0];
  const lastEvent = parsed[parsed.length - 1];

  // If first event starts after the startHour of active range
  if (firstEvent.startHour > startHour) {
    const formattedHour = Math.floor(firstEvent.startHour);
    const mins = Math.round((firstEvent.startHour - formattedHour) * 60);
    const displayTime = `${formattedHour > 12 ? formattedHour - 12 : formattedHour}${mins > 0 ? `:${mins.toString().padStart(2, "0")}` : ""} ${formattedHour >= 12 ? "PM" : "AM"}`;
    return {
      label: `Free till ${displayTime}`,
      isFreeAllDay: false,
      freeMorning: true,
      firstEventTime: displayTime,
      freeWindow: `${formatHourLabel(startHour)} – ${displayTime}`,
      firstEventStartHour: firstEvent.startHour
    };
  }

  // If all events finish before 2:00 PM
  if (lastEvent.endHour <= 14) {
    const formattedHour = Math.floor(lastEvent.endHour);
    const mins = Math.round((lastEvent.endHour - formattedHour) * 60);
    const displayTime = `${formattedHour > 12 ? formattedHour - 12 : formattedHour}${mins > 0 ? `:${mins.toString().padStart(2, "0")}` : ""} ${formattedHour >= 12 ? "PM" : "AM"}`;
    return {
      label: `Free after ${displayTime}`,
      isFreeAllDay: false,
      freeMorning: false,
      freeWindow: `${displayTime} – ${formatHourLabel(endHour)}`
    };
  }

  // If there is an afternoon gap >= 2.0 hours
  for (let i = 0; i < parsed.length - 1; i++) {
    const gap = parsed[i + 1].startHour - parsed[i].endHour;
    if (gap >= 2.0) {
      const sH = Math.floor(parsed[i].endHour);
      const eH = Math.floor(parsed[i + 1].startHour);
      const sHLabel = formatHourLabel(sH);
      const eHLabel = formatHourLabel(eH);
      return {
        label: `Free ${sHLabel} – ${eHLabel}`,
        isFreeAllDay: false,
        freeMorning: false,
        freeWindow: `${gap.toFixed(1)}h break`
      };
    }
  }

  return {
    label: `${dayEvents.length} hearing${dayEvents.length > 1 ? "s" : ""}`,
    isFreeAllDay: false,
    freeMorning: false
  };
}

const DEFAULT_CHAMBER_ROSTER = [
  { id: "u-1", full_name: "Mangesh Kokane", role: "managing_advocate", initials: "MK", roleLabel: "Managing Advocate" },
  { id: "u-2", full_name: "Aniket Joshi", role: "associate", initials: "AJ", roleLabel: "Senior Associate" },
  { id: "u-3", full_name: "Sanjay More", role: "paralegal", initials: "SM", roleLabel: "Court Clerk" },
  { id: "u-4", full_name: "Pooja Patil", role: "accounts", initials: "PP", roleLabel: "Office Accounts" }
];

interface InitialCalendarState {
  viewMode: "Day" | "Week" | "Month" | "Agenda";
  currentDate: Date;
  kindFilter: string;
}

function getInitialCalendarState(): InitialCalendarState {
  if (typeof window === "undefined") {
    return {
      viewMode: "Week",
      currentDate: new Date(2026, 10, 23),
      kindFilter: "All"
    };
  }

  try {
    const url = new URL(window.location.href);
    const searchView = url.searchParams.get("view") || url.searchParams.get("calView");
    const searchDate = url.searchParams.get("date") || url.searchParams.get("calDate");
    const searchFilter = url.searchParams.get("filter") || url.searchParams.get("calFilter");

    // Also parse hash: #calendar/day/2026-11-26 or #calendar/week
    const hash = window.location.hash.replace(/^#\/?/, "");
    let hashView: string | null = null;
    let hashDate: string | null = null;
    if (hash.startsWith("calendar")) {
      const parts = hash.split("/").map(decodeURIComponent);
      if (parts[1]) hashView = parts[1].trim();
      if (parts[2]) hashDate = parts[2].trim();
    }

    // 1. Resolve viewMode
    const rawView = (searchView || hashView || localStorage.getItem("kokane_calendar_view") || "").toLowerCase();
    let viewMode: "Day" | "Week" | "Month" | "Agenda" = "Week";
    if (rawView === "day") viewMode = "Day";
    else if (rawView === "month") viewMode = "Month";
    else if (rawView === "agenda") viewMode = "Agenda";
    else if (rawView === "week") viewMode = "Week";
    else if (window.innerWidth <= 768) viewMode = "Agenda";

    // 2. Resolve currentDate
    let currentDate = new Date(2026, 10, 23);
    const rawDate = searchDate || hashDate || localStorage.getItem("kokane_calendar_date");
    if (rawDate) {
      const parsed = safeParseDate(rawDate);
      if (parsed && !Number.isNaN(parsed.getTime())) {
        currentDate = parsed;
      }
    }

    // 3. Resolve kindFilter
    const rawFilter = searchFilter || localStorage.getItem("kokane_calendar_filter") || "All";
    const kindFilter = ["All", "Hearing", "Task", "Office visit", "Focus block"].includes(rawFilter) ? rawFilter : "All";

    return { viewMode, currentDate, kindFilter };
  } catch (e) {
    return {
      viewMode: "Week",
      currentDate: new Date(2026, 10, 23),
      kindFilter: "All"
    };
  }
}

export function CalendarView({
  events,
  matters = [],
  clients = [],
  tasks = [],
  teamMembers,
  onRecordHearing,
  onAddEvent,
  onNavigate,
  onOpenMatter,
  onOpenClient,
  onOpenTask,
  onNotify
}: {
  events: CalendarEventRecord[];
  matters?: ApiMatter[];
  clients?: ApiClient[];
  tasks?: Task[];
  teamMembers?: ApiTeamMember[];
  onRecordHearing: (matterId?: string, proceedingId?: string) => void;
  onAddEvent?: (defaultKind?: "office_visit" | "focus_block" | "hearing", date?: Date) => void;
  onNavigate: (key: NavKey) => void;
  onOpenMatter: (nameOrId: string) => void;
  onOpenClient?: (clientId: string) => void;
  onOpenTask?: (taskId: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventRecord | null>(null);

  // Persistent Calendar State
  const initialCalState = useMemo(() => getInitialCalendarState(), []);
  const [viewMode, setViewMode] = useState<"Day" | "Week" | "Month" | "Agenda">(initialCalState.viewMode);
  const [kindFilter, setKindFilter] = useState(initialCalState.kindFilter);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentDate, setCurrentDate] = useState<Date>(initialCalState.currentDate);
  // Smart space-optimized hours toggle: centers cards with breathing room above and below
  const [smartHours, setSmartHours] = useState(true);

  // Sync calendar view, date and filter to URL parameters, hash and localStorage
  useEffect(() => {
    try {
      const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(currentDate.getDate()).padStart(2, "0")}`;
      localStorage.setItem("kokane_calendar_view", viewMode);
      localStorage.setItem("kokane_calendar_date", dateStr);
      localStorage.setItem("kokane_calendar_filter", kindFilter);

      const url = new URL(window.location.href);
      url.searchParams.set("nav", "calendar");
      url.searchParams.set("view", viewMode.toLowerCase());
      url.searchParams.set("date", dateStr);
      if (kindFilter !== "All") {
        url.searchParams.set("filter", kindFilter);
      } else {
        url.searchParams.delete("filter");
      }
      url.hash = `#calendar/${viewMode.toLowerCase()}/${dateStr}`;
      window.history.replaceState({ ...window.history.state, calView: viewMode, calDate: dateStr, calFilter: kindFilter }, "", url.toString());
    } catch (e) {
      console.warn("Could not sync calendar state:", e);
    }
  }, [viewMode, currentDate, kindFilter]);

  // Sync state on browser back/forward buttons or hash changes
  useEffect(() => {
    const handlePop = () => {
      const current = getInitialCalendarState();
      setViewMode(current.viewMode);
      setCurrentDate(current.currentDate);
      setKindFilter(current.kindFilter);
    };
    window.addEventListener("popstate", handlePop);
    window.addEventListener("hashchange", handlePop);
    return () => {
      window.removeEventListener("popstate", handlePop);
      window.removeEventListener("hashchange", handlePop);
    };
  }, []);

  // Resolved chamber team roster
  const chamberTeam = useMemo(() => {
    if (teamMembers && teamMembers.length > 0) {
      return teamMembers.map((m) => {
        const initials = m.full_name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
        const roleLabel = m.role === "managing_advocate" ? "Managing Advocate" : m.role === "associate" ? "Senior Associate" : m.role === "paralegal" ? "Court Clerk" : "Office Accounts";
        return {
          id: m.id,
          full_name: m.full_name,
          role: m.role,
          initials,
          roleLabel
        };
      });
    }
    return DEFAULT_CHAMBER_ROSTER;
  }, [teamMembers]);

  // Attendee multi-select state
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);
  const memberDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (memberDropdownRef.current && !memberDropdownRef.current.contains(e.target as Node)) {
        setMemberDropdownOpen(false);
      }
    };
    if (memberDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [memberDropdownOpen]);

  const isAllSelected = selectedMemberIds.length === 0 || selectedMemberIds.length === chamberTeam.length;

  const getRoleColor = (role: string) => {
    switch (role) {
      case "managing_advocate":
        return { bg: "var(--app-teal-soft)", text: "var(--app-teal)", border: "var(--app-teal)" };
      case "associate":
        return { bg: "#eef2ff", text: "var(--app-indigo)", border: "#c7d2fe" };
      case "paralegal":
        return { bg: "#fef3c7", text: "#92400e", border: "#fde68a" };
      case "accounts":
        return { bg: "#f1f5f9", text: "var(--app-slate)", border: "#cbd5e1" };
      default:
        return { bg: "#f1f5f9", text: "var(--app-slate)", border: "#cbd5e1" };
    }
  };

  const getAttendeeDetails = (evt: CalendarEventRecord) => {
    const ids = evt.attendeeIds && evt.attendeeIds.length > 0 ? evt.attendeeIds : ["u-1"];
    return ids.map((id) => {
      const member = chamberTeam.find((m) => m.id === id);
      if (member) {
        return {
          id: member.id,
          name: member.full_name,
          initials: member.initials,
          role: member.roleLabel,
          ...getRoleColor(member.role)
        };
      }
      return {
        id,
        name: "Chamber Counsel",
        initials: "CC",
        role: "Counsel",
        ...getRoleColor("managing_advocate")
      };
    });
  };

  const getEventCountForMember = (memberId: string) => {
    return events.filter((e) => {
      const atts = e.attendeeIds && e.attendeeIds.length > 0 ? e.attendeeIds : ["u-1"];
      return atts.includes(memberId);
    }).length;
  };

  const toggleMember = (id: string) => {
    setSelectedMemberIds((prev) => {
      if (isAllSelected) {
        return chamberTeam.map((m) => m.id).filter((mId) => mId !== id);
      }
      if (prev.includes(id)) {
        return prev.filter((mId) => mId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const toggleRole = (roleKey: string) => {
    const roleMemberIds = chamberTeam.filter((m) => m.role === roleKey).map((m) => m.id);
    setSelectedMemberIds((prev) => {
      if (isAllSelected) {
        return roleMemberIds;
      }
      const allRoleSelected = roleMemberIds.length > 0 && roleMemberIds.every((id) => prev.includes(id));
      if (allRoleSelected) {
        return prev.filter((id) => !roleMemberIds.includes(id));
      } else {
        const set = new Set([...prev, ...roleMemberIds]);
        return Array.from(set);
      }
    });
  };

  const isRoleActive = (roleKey: string) => {
    if (isAllSelected) return false;
    const roleMemberIds = chamberTeam.filter((m) => m.role === roleKey).map((m) => m.id);
    return roleMemberIds.length > 0 && roleMemberIds.every((id) => selectedMemberIds.includes(id));
  };

  const attendeeButtonLabel = useMemo(() => {
    if (isAllSelected) return `Everyone (${chamberTeam.length})`;
    if (selectedMemberIds.length === 0) return "Select members";
    if (selectedMemberIds.length === 1) {
      const m = chamberTeam.find((x) => x.id === selectedMemberIds[0]);
      return m ? m.full_name : "1 Member";
    }
    if (selectedMemberIds.length === 2) {
      const names = chamberTeam.filter((x) => selectedMemberIds.includes(x.id)).map((x) => x.full_name.split(" ")[0]);
      return names.join(", ");
    }
    return `${selectedMemberIds.length} Members`;
  }, [isAllSelected, selectedMemberIds, chamberTeam]);

  // Using module safeParseDate

  const today = new Date(2026, 10, 23);

  // Navigation handlers
  const handlePrev = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      if (viewMode === "Day") {
        d.setDate(d.getDate() - 1);
      } else if (viewMode === "Week") {
        d.setDate(d.getDate() - 7);
      } else if (viewMode === "Month") {
        d.setMonth(d.getMonth() - 1);
      } else {
        d.setMonth(d.getMonth() - 1);
      }
      return d;
    });
  };

  const handleNext = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      if (viewMode === "Day") {
        d.setDate(d.getDate() + 1);
      } else if (viewMode === "Week") {
        d.setDate(d.getDate() + 7);
      } else if (viewMode === "Month") {
        d.setMonth(d.getMonth() + 1);
      } else {
        d.setMonth(d.getMonth() + 1);
      }
      return d;
    });
  };

  const handleToday = () => {
    setCurrentDate(new Date(2026, 10, 23));
  };

  // Week calculation (Monday to Sunday)
  const startOfWeek = useMemo(() => {
    const d = new Date(currentDate);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    return new Date(d.setDate(diff));
  }, [currentDate]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return d;
    });
  }, [startOfWeek]);

  const weekEnd = weekDays[6];
  const weekNum = Math.ceil((startOfWeek.getDate() + new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), 1).getDay()) / 7);

  // Month calculation (7 columns x rows)
  const monthCells = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    // Monday is index 0
    let startDay = firstDayOfMonth.getDay() - 1;
    if (startDay < 0) startDay = 6;

    const cells: { date: Date; isCurrentMonth: boolean }[] = [];

    // Preceding month days
    for (let i = startDay - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ date: d, isCurrentMonth: false });
    }

    // Current month days
    for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
      cells.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }

    // Trailing next month days to complete 35 or 42 cells
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      cells.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }

    return cells;
  }, [currentDate]);

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  // Convert chamber tasks with valid due dates into Calendar items
  const taskCalendarEvents = useMemo<CalendarEventRecord[]>(() => {
    if (!tasks || tasks.length === 0) return [];
    const results: CalendarEventRecord[] = [];
    tasks.forEach((t) => {
      const rawDateStr = t.dueRaw || t.due;
      if (!rawDateStr) return;
      const d = safeParseDate(rawDateStr);
      if (!d || Number.isNaN(d.getTime())) return;

      const isDateOnlyOrUtcMidnight =
        (d.getHours() === 0 && d.getMinutes() === 0) ||
        (d.getHours() === 5 && d.getMinutes() === 30) ||
        (typeof t.due === "string" && !t.due.includes(":") && !t.due.toLowerCase().includes("am") && !t.due.toLowerCase().includes("pm"));

      const adjustedDate = new Date(d);
      if (isDateOnlyOrUtcMidnight) {
        // Place all-day chamber tasks at 11:00 AM instead of 00:00 midnight or 5:30 AM UTC shift
        adjustedDate.setHours(11, 0, 0, 0);
      }

      const dayStr = adjustedDate.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
      const timeStr = isDateOnlyOrUtcMidnight
        ? "Due Today (Chamber)"
        : d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

      const nowMidnight = new Date();
      nowMidnight.setHours(0, 0, 0, 0);
      const isPast = adjustedDate < nowMidnight && t.status !== "Completed";
      const diffDays = isPast ? Math.max(1, Math.round((nowMidnight.getTime() - adjustedDate.getTime()) / (1000 * 60 * 60 * 24))) : 0;
      const overdueTag = isPast ? `[⚠️ Overdue ${diffDays}d] ` : "";

      const toneColor: "coral" | "teal" | "gold" | "indigo" | "slate" =
        isPast ? "coral" : t.priority === "Critical" ? "coral" : t.priority === "High" ? "gold" : "indigo";

      // Match owner to team member ID if possible
      let attendeeIds: string[] = ["u-1"];
      if (t.owner) {
        const found = chamberTeam.find(
          (m) =>
            m.full_name.toLowerCase().includes(t.owner.toLowerCase()) ||
            t.owner.toLowerCase().includes(m.initials.toLowerCase()) ||
            (t.owner === "You" && m.role === "managing_advocate")
        );
        if (found) {
          attendeeIds = [found.id];
        }
      }

      results.push({
        id: `cal-task-${t.id}`,
        day: dayStr,
        title: `${overdueTag}[Task] ${t.title}`,
        detail: `${isPast ? `⚠️ Overdue by ${diffDays} ${diffDays === 1 ? 'day' : 'days'} · ` : ''}${t.priority} Priority · ${t.status} · ${t.matter || "Chamber"} · Assigned to ${t.owner || "You"}`,
        time: timeStr,
        startsAt: adjustedDate.toISOString(),
        endsAt: new Date(adjustedDate.getTime() + 45 * 60000).toISOString(),
        tone: toneColor,
        kind: "Task",
        matter: t.matter || "General Chamber",
        matterId: t.matterId,
        taskId: t.id,
        client: "",
        status: t.status === "Completed" ? "Confirmed" : "Tentative",
        attendeeIds,
        roles: ["associate", "managing_advocate"]
      });
    });
    return results;
  }, [tasks, chamberTeam]);

  // Combined events and chamber tasks (always integrated seamlessly)
  const combinedEvents = useMemo(() => {
    return [...events, ...taskCalendarEvents];
  }, [events, taskCalendarEvents]);

  // Dynamic counts for each filter category
  const kindCounts = useMemo(() => {
    return {
      all: combinedEvents.length,
      hearings: combinedEvents.filter((e) => e.kind === "Hearing").length,
      tasks: taskCalendarEvents.length,
      visits: combinedEvents.filter((e) => e.kind === "Office visit").length,
      focus: combinedEvents.filter((e) => e.kind === "Focus block").length
    };
  }, [combinedEvents, taskCalendarEvents]);

  // Filter events
  const visibleEvents = useMemo(() => {
    return combinedEvents.filter((e) => {
      if (kindFilter !== "All" && e.kind !== kindFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = e.title ? e.title.toLowerCase().includes(q) : false;
        const matchDetail = e.detail ? e.detail.toLowerCase().includes(q) : false;
        const matchMatter = e.matter ? e.matter.toLowerCase().includes(q) : false;
        const matchClient = e.client ? e.client.toLowerCase().includes(q) : false;
        if (!matchTitle && !matchDetail && !matchMatter && !matchClient) return false;
      }
      if (!isAllSelected && selectedMemberIds.length > 0) {
        const atts = e.attendeeIds && e.attendeeIds.length > 0 ? e.attendeeIds : ["u-1"];
        const matchesMember = atts.some((id) => {
          if (selectedMemberIds.includes(id)) return true;
          const found = chamberTeam.find((m) => m.id === id);
          if (found) {
            return selectedMemberIds.some((smId) => {
              const sm = chamberTeam.find((m) => m.id === smId);
              return sm && (sm.full_name === found.full_name || sm.role === found.role);
            });
          }
          return false;
        });
        if (!matchesMember) return false;
      }
      return true;
    });
  }, [combinedEvents, kindFilter, searchQuery, isAllSelected, selectedMemberIds, chamberTeam]);

  // Events falling in the active week (Monday to Sunday)
  const weekEvents = useMemo(() => {
    return visibleEvents.filter((e) => {
      const ed = safeParseDate(e.startsAt);
      if (!ed) return false;
      return weekDays.some((d) => d.toDateString() === ed.toDateString());
    });
  }, [visibleEvents, weekDays]);

  // Events falling on current date (for Day view)
  const dayEvents = useMemo(() => {
    return visibleEvents.filter((e) => {
      const ed = safeParseDate(e.startsAt);
      return ed && ed.toDateString() === currentDate.toDateString();
    });
  }, [visibleEvents, currentDate]);

  // Fixed 9 AM to 9 PM time range
  const timeRange = useMemo(() => getCalendarTimeRange(), []);
  const startHour = timeRange.startHour;
  const endHour = timeRange.endHour;
  const totalHours = timeRange.totalHours;
  const hourLabels = timeRange.hourLabels;

  // Day View Segments (with empty morning gap compression & expanded event card rows)
  const daySegments = useMemo(() => {
    return buildDayViewSegments(dayEvents, CALENDAR_START_HOUR, CALENDAR_END_HOUR, smartHours);
  }, [dayEvents, smartHours]);

  // Week View Dynamic Row Heights (compact for empty hours, expanded for hours with events)
  const weekHourHeights = useMemo(() => {
    const heights: number[] = [];
    for (let h = CALENDAR_START_HOUR; h < CALENDAR_END_HOUR; h++) {
      const hasEvent = weekEvents.some((evt) => {
        const s = safeParseDate(evt.startsAt);
        const en = safeParseDate(evt.endsAt);
        if (!s) return false;
        const sH = s.getHours() + s.getMinutes() / 60;
        const eH = en ? en.getHours() + en.getMinutes() / 60 : sH + 1;
        return sH < h + 1 && eH > h;
      });
      heights.push(hasEvent ? 96 : (smartHours ? 30 : 68));
    }
    return heights;
  }, [weekEvents, smartHours]);

  const weekHourTops = useMemo(() => {
    const tops = [0];
    for (let i = 0; i < weekHourHeights.length; i++) {
      tops.push(tops[i] + weekHourHeights[i]);
    }
    return tops;
  }, [weekHourHeights]);

  const weekTotalHeight = weekHourTops[weekHourTops.length - 1];

  const getEventPositionInWeek = (evt: CalendarEventRecord) => {
    const s = safeParseDate(evt.startsAt) || new Date();
    const en = safeParseDate(evt.endsAt) || new Date(s.getTime() + 3600000);
    const sH = Math.max(CALENDAR_START_HOUR, Math.min(CALENDAR_END_HOUR, s.getHours() + s.getMinutes() / 60));
    const eH = Math.max(CALENDAR_START_HOUR, Math.min(CALENDAR_END_HOUR, en.getHours() + en.getMinutes() / 60));

    const startIdx = Math.max(0, Math.min(weekHourHeights.length - 1, Math.floor(sH - CALENDAR_START_HOUR)));
    const startFrac = sH - Math.floor(sH);
    const topPx = weekHourTops[startIdx] + startFrac * weekHourHeights[startIdx];

    const endIdx = Math.max(0, Math.min(weekHourHeights.length - 1, Math.floor(eH - CALENDAR_START_HOUR)));
    const endFrac = eH - Math.floor(eH);
    const endPx = weekHourTops[endIdx] + endFrac * weekHourHeights[endIdx];

    const heightPx = Math.max(70, endPx - topPx);

    return {
      topPct: (topPx / weekTotalHeight) * 100,
      heightPct: (heightPx / weekTotalHeight) * 100
    };
  };

  // Formatted period for header
  const formatPeriod = () => {
    const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
    if (viewMode === "Day") {
      return currentDate.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    } else if (viewMode === "Week") {
      return `${weekDays[0].toLocaleDateString([], { day: "numeric", month: "short" })} – ${weekDays[6].toLocaleDateString([], opts)}`;
    } else if (viewMode === "Month") {
      return currentDate.toLocaleDateString([], { month: "long", year: "numeric" });
    } else {
      return "All Upcoming Dates & Hearings";
    }
  };

  // Eyebrow and heading based on viewMode
  const getHeaderInfo = () => {
    switch (viewMode) {
      case "Day":
        return {
          eyebrow: `CALENDAR · DAY VIEW · ${currentDate.toLocaleDateString([], { month: "short", day: "numeric" })}`,
          title: "Daily Court Board & Schedule",
          desc: "Hourly cause list, remand appearances, evidence inspection, and drafting slots."
        };
      case "Week":
        return {
          eyebrow: `CALENDAR · WEEK ${weekNum} · ${currentDate.toLocaleDateString([], { month: "short", year: "numeric" })}`,
          title: "Chamber & Court Calendar",
          desc: "Hearings, office visits, work blocks, and dates that need attention."
        };
      case "Month":
        return {
          eyebrow: `CALENDAR · MONTH VIEW · ${currentDate.toLocaleDateString([], { month: "long", year: "numeric" })}`,
          title: "Monthly Judicial Register",
          desc: "High-level overview of court dates, revenue appeals, registry search, and client milestones."
        };
      case "Agenda":
        return {
          eyebrow: `UPCOMING AGENDA · ${visibleEvents.length} SCHEDULED DATES`,
          title: "Hearing & Action Roster",
          desc: "Upcoming cause lists, remand schedules, say submissions, and judicial proceedings."
        };
    }
  };

  const headerInfo = getHeaderInfo();

  // Agenda events grouped by date
  const agendaGroups = useMemo(() => {
    const sorted = [...visibleEvents].sort((a, b) => {
      const da = safeParseDate(a.startsAt)?.getTime() || 0;
      const db = safeParseDate(b.startsAt)?.getTime() || 0;
      return da - db;
    });

    const groups: { dateKey: string; dateObj: Date; label: string; events: CalendarEventRecord[] }[] = [];
    const map = new Map<string, { dateKey: string; dateObj: Date; label: string; events: CalendarEventRecord[] }>();

    sorted.forEach((evt) => {
      const d = safeParseDate(evt.startsAt) || new Date();
      const key = d.toDateString();
      if (!map.has(key)) {
        let label = d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" });
        if (d.toDateString() === today.toDateString()) {
          label = `Today · ${label}`;
        } else {
          const tom = new Date(today);
          tom.setDate(today.getDate() + 1);
          if (d.toDateString() === tom.toDateString()) {
            label = `Tomorrow · ${label}`;
          }
        }
        const item = { dateKey: key, dateObj: d, label, events: [] };
        map.set(key, item);
        groups.push(item);
      }
      map.get(key)!.events.push(evt);
    });

    return groups;
  }, [visibleEvents, today]);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">{headerInfo.eyebrow}</span>
          <h1>{headerInfo.title}</h1>
          <p>{headerInfo.desc}</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="button"
            className="secondary-button"
            onClick={() => onAddEvent?.("office_visit", currentDate)}
            title="Schedule an office visit, focus block, or court hearing"
          >
            <CalendarPlus size={16} /> Schedule event
          </button>
          <button className="primary-button" onClick={() => onRecordHearing()}>
            <Gavel size={16} /> Record hearing outcome
          </button>
        </div>
      </div>

      <div className="calendar-toolbar">
        <div className="calendar-period">
          <button className="icon-button" onClick={handlePrev} title="Previous period">
            <ChevronLeft size={17} />
          </button>
          <div
            className="calendar-period-label"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              minWidth: 140,
              padding: "0 6px",
              textAlign: "center"
            }}
          >
            {viewMode === "Day" ? (
              <>
                <strong style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", lineHeight: 1.15, whiteSpace: "nowrap" }}>
                  {currentDate.toLocaleDateString([], { weekday: "long", day: "numeric" })}
                </strong>
                <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-muted)", lineHeight: 1.15, marginTop: 2, whiteSpace: "nowrap" }}>
                  {currentDate.toLocaleDateString([], { month: "long", year: "numeric" })}
                </span>
              </>
            ) : viewMode === "Week" ? (
              <>
                <strong style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", lineHeight: 1.15, whiteSpace: "nowrap" }}>
                  {weekDays[0].toLocaleDateString([], { day: "numeric", month: "short" })} – {weekDays[6].toLocaleDateString([], { day: "numeric", month: "short" })}
                </strong>
                <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-muted)", lineHeight: 1.15, marginTop: 2, whiteSpace: "nowrap" }}>
                  {currentDate.toLocaleDateString([], { month: "long", year: "numeric" })}
                </span>
              </>
            ) : (
              <strong style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", lineHeight: 1.2, whiteSpace: "nowrap" }}>
                {formatPeriod()}
              </strong>
            )}
          </div>
          <button className="icon-button" onClick={handleNext} title="Next period">
            <ChevronRight size={17} />
          </button>
          <button className="ghost-button small" onClick={handleToday} title="Jump to today (23 Nov 2026)">
            Today
          </button>
        </div>

        <div className="filter-row">
          <div className="search-box" style={{ width: 220, position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--app-muted)" }} />
            <input
              type="text"
              placeholder="Search court, matter, title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                paddingLeft: 30,
                paddingRight: searchQuery ? 28 : 10,
                height: 34,
                borderRadius: 8,
                border: "1px solid var(--app-border)",
                fontSize: 12,
                background: "white"
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: 0,
                  cursor: "pointer",
                  color: "var(--app-muted)",
                  fontSize: 12,
                  padding: 2
                }}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <label className="filter-select" title="Filter calendar by hearings, tasks, or chamber blocks">
            <Filter size={15} />
            <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
              <option value="All">All events & tasks ({kindCounts.all})</option>
              <option value="Hearing">Court Hearings ({kindCounts.hearings})</option>
              <option value="Task">Chamber Tasks & Deadlines ({kindCounts.tasks})</option>
              <option value="Office visit">Office visits ({kindCounts.visits})</option>
              <option value="Focus block">Focus blocks ({kindCounts.focus})</option>
            </select>
          </label>

          {/* ATTENDEE MULTI-SELECT DROPDOWN WITH CHECKBOXES */}
          <div className="attendee-filter-wrapper" ref={memberDropdownRef} style={{ position: "relative" }}>
            <button
              type="button"
              className={`attendee-filter-btn ${!isAllSelected ? "active" : ""}`}
              onClick={() => setMemberDropdownOpen(!memberDropdownOpen)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                height: 38,
                padding: "0 12px",
                background: !isAllSelected ? "var(--app-teal-soft)" : "white",
                border: `1px solid ${!isAllSelected ? "var(--app-teal)" : "var(--app-border)"}`,
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                color: !isAllSelected ? "var(--app-teal)" : "var(--app-ink)",
                cursor: "pointer",
                boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                transition: "all 0.15s ease"
              }}
              title="Filter calendar by chamber members and roles"
            >
              <Users size={14} style={{ color: !isAllSelected ? "var(--app-teal)" : "var(--app-slate)" }} />
              <span>{attendeeButtonLabel}</span>
              <ChevronDown
                size={13}
                style={{
                  color: "var(--app-muted)",
                  transform: memberDropdownOpen ? "rotate(180deg)" : "none",
                  transition: "transform 0.15s ease"
                }}
              />
            </button>

            {/* Popover Menu */}
            {memberDropdownOpen && (
              <div
                className="attendee-dropdown-menu"
                style={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  right: 0,
                  minWidth: 290,
                  maxWidth: 320,
                  background: "white",
                  border: "1px solid var(--app-border)",
                  borderRadius: 10,
                  boxShadow: "0 12px 28px -6px rgba(0,0,0,0.12), 0 8px 12px -6px rgba(0,0,0,0.08)",
                  zIndex: 100,
                  padding: "10px 0"
                }}
              >
                {/* Header & Quick Actions */}
                <div style={{ padding: "0 14px 8px", borderBottom: "1px solid #edf0f2", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    Chamber Members
                  </span>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <button
                      type="button"
                      style={{ background: "none", border: 0, fontSize: 11, color: "var(--app-teal)", cursor: "pointer", fontWeight: 600, padding: 0 }}
                      onClick={() => setSelectedMemberIds(chamberTeam.map((m) => m.id))}
                    >
                      Select all
                    </button>
                    <span style={{ color: "var(--app-border)", fontSize: 10 }}>·</span>
                    <button
                      type="button"
                      style={{ background: "none", border: 0, fontSize: 11, color: "var(--app-muted)", cursor: "pointer", padding: 0 }}
                      onClick={() => setSelectedMemberIds([])}
                    >
                      Reset (Everyone)
                    </button>
                  </div>
                </div>

                {/* Role Filter Chips */}
                <div style={{ padding: "8px 14px", borderBottom: "1px solid #edf0f2", display: "flex", gap: 5, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="status-chip small"
                    style={{ cursor: "pointer", background: isRoleActive("managing_advocate") ? "var(--app-teal)" : "var(--app-teal-soft)", color: isRoleActive("managing_advocate") ? "white" : "var(--app-teal)", border: 0, fontSize: 10, fontWeight: 600 }}
                    onClick={() => toggleRole("managing_advocate")}
                    title="Toggle Managing Advocate"
                  >
                    Managing Advocate
                  </button>
                  <button
                    type="button"
                    className="status-chip small"
                    style={{ cursor: "pointer", background: isRoleActive("associate") ? "var(--app-indigo)" : "#eef2ff", color: isRoleActive("associate") ? "white" : "var(--app-indigo)", border: 0, fontSize: 10, fontWeight: 600 }}
                    onClick={() => toggleRole("associate")}
                    title="Toggle Senior Associate"
                  >
                    Associate
                  </button>
                  <button
                    type="button"
                    className="status-chip small"
                    style={{ cursor: "pointer", background: isRoleActive("paralegal") ? "#d97706" : "#fef3c7", color: isRoleActive("paralegal") ? "white" : "#92400e", border: 0, fontSize: 10, fontWeight: 600 }}
                    onClick={() => toggleRole("paralegal")}
                    title="Toggle Court Clerk"
                  >
                    Clerk
                  </button>
                  <button
                    type="button"
                    className="status-chip small"
                    style={{ cursor: "pointer", background: isRoleActive("accounts") ? "var(--app-slate)" : "#f1f5f9", color: isRoleActive("accounts") ? "white" : "var(--app-slate)", border: 0, fontSize: 10, fontWeight: 600 }}
                    onClick={() => toggleRole("accounts")}
                    title="Toggle Accounts"
                  >
                    Accounts
                  </button>
                </div>

                {/* Everyone (Select All Toggle) */}
                <div
                  onClick={() => {
                    if (isAllSelected) {
                      setSelectedMemberIds([]);
                    } else {
                      setSelectedMemberIds(chamberTeam.map((m) => m.id));
                    }
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 14px",
                    cursor: "pointer",
                    background: isAllSelected ? "#f0fdf9" : "transparent",
                    borderBottom: "1px solid #edf0f2"
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={() => { }}
                    style={{ cursor: "pointer", accentColor: "var(--app-teal)" }}
                  />
                  <div style={{ flex: 1 }}>
                    <strong style={{ fontSize: 12, color: "var(--app-ink)", display: "block" }}>Everyone (All Members)</strong>
                    <small style={{ color: "var(--app-muted)", fontSize: 10 }}>Show all hearings, conferences & blocks</small>
                  </div>
                  <span className="status-chip small" style={{ fontSize: 10 }}>{events.length}</span>
                </div>

                {/* Individual Member List with Checkboxes */}
                <div style={{ maxHeight: 220, overflowY: "auto" }}>
                  {chamberTeam.map((m) => {
                    const isChecked = selectedMemberIds.includes(m.id);
                    const count = getEventCountForMember(m.id);
                    const roleColor = getRoleColor(m.role);
                    return (
                      <div
                        key={m.id}
                        onClick={() => toggleMember(m.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "8px 14px",
                          cursor: "pointer",
                          background: isChecked ? "#f0fdf9" : "transparent",
                          transition: "background 0.12s ease"
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => { }}
                          style={{ cursor: "pointer", accentColor: "var(--app-teal)" }}
                        />
                        <span
                          className="profile-avatar"
                          style={{
                            width: 26,
                            height: 26,
                            fontSize: 10,
                            background: roleColor.bg,
                            color: roleColor.text,
                            border: `1px solid ${roleColor.border}`
                          }}
                        >
                          {m.initials}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong style={{ fontSize: 12, color: "var(--app-ink)", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {m.full_name}
                          </strong>
                          <small style={{ color: "var(--app-muted)", fontSize: 10 }}>
                            {m.roleLabel}
                          </small>
                        </div>
                        <span className="status-chip small" style={{ fontSize: 10 }}>{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="view-toggle">
            <span className={viewMode === "Day" ? "active" : ""} onClick={() => setViewMode("Day")}>Day</span>
            <span className={viewMode === "Week" ? "active" : ""} onClick={() => setViewMode("Week")}>Week</span>
            <span className={viewMode === "Month" ? "active" : ""} onClick={() => setViewMode("Month")}>Month</span>
            <span className={viewMode === "Agenda" ? "active" : ""} onClick={() => setViewMode("Agenda")}>Agenda</span>
          </div>

          {(viewMode === "Week" || viewMode === "Day") && (
            <div className="view-toggle" style={{ marginLeft: 6 }}>
              <span
                className={smartHours ? "active" : ""}
                onClick={() => setSmartHours(true)}
                title={`Space-optimized active court hours (${formatHourLabel(startHour)} – ${formatHourLabel(endHour)})`}
                style={{ fontSize: 11, display: "inline-flex", alignItems: "center", gap: 3 }}
              >
                <Sparkles size={11} /> Active Hours
              </span>
              <span
                className={!smartHours ? "active" : ""}
                onClick={() => setSmartHours(false)}
                title="Full 12-hour day (8 AM – 8 PM)"
                style={{ fontSize: 11 }}
              >
                Full Day
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Directory Register Status Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, fontSize: 11, color: "var(--app-slate)", flexWrap: "wrap", gap: 6 }}>
        <div>
          Court Calendar Register · <strong>{visibleEvents.length}</strong> {visibleEvents.length === 1 ? "event" : "events"} scheduled
        </div>
        <div style={{ color: "var(--app-muted)" }}>
          Active View: <strong>{viewMode}</strong> {searchQuery || kindFilter !== "All" || (!isAllSelected && selectedMemberIds.length > 0) ? `· Filtered` : ""}
        </div>
      </div>

      {/* Active Filter Chips Strip */}
      {(searchQuery.trim() !== "" || kindFilter !== "All" || (!isAllSelected && selectedMemberIds.length > 0)) && (
        <div className="task-active-filters-bar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 11, color: "var(--app-slate)", fontWeight: 600 }}>Active filters:</span>
            {searchQuery.trim() !== "" && (
              <span className="task-active-chip">
                <span>Search: <strong>"{searchQuery}"</strong></span>
                <button type="button" onClick={() => setSearchQuery("")} title="Clear search">✕</button>
              </span>
            )}
            {kindFilter !== "All" && (
              <span className="task-active-chip">
                <span>Event Kind: <strong>{kindFilter}</strong></span>
                <button type="button" onClick={() => setKindFilter("All")} title="Clear kind filter">✕</button>
              </span>
            )}
            {!isAllSelected && selectedMemberIds.length > 0 && (
              <span className="task-active-chip">
                <Users size={11} style={{ color: "var(--app-teal)" }} />
                <span>Attendees: <strong>{attendeeButtonLabel}</strong></span>
                <button type="button" onClick={() => setSelectedMemberIds([])} title="Reset member filter">✕</button>
              </span>
            )}
            <button
              type="button"
              className="task-reset-filters-link"
              onClick={() => {
                setSearchQuery("");
                setKindFilter("All");
                setSelectedMemberIds([]);
              }}
            >
              Reset all filters
            </button>
          </div>
          <div style={{ fontSize: 11, color: "var(--app-muted)" }}>
            Found {visibleEvents.length} {visibleEvents.length === 1 ? "entry" : "entries"}
          </div>
        </div>
      )}

      {/* 1. DAY VIEW */}
      {viewMode === "Day" && (
        <div className="calendar-day-layout">
          <section className="calendar-day-panel">
            <div className="calendar-day-header">
              <div>
                <h2>{currentDate.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h2>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                  <small style={{ color: "var(--app-muted)", fontSize: 11 }}>
                    {dayEvents.length} items scheduled · {dayEvents.filter((e) => e.kind === "Hearing").length} court hearings
                  </small>
                  {(() => {
                    const freeSum = getDayFreeTimeSummary(dayEvents, startHour, endHour);
                    return (
                      <span style={{ fontSize: 10, fontWeight: 700, color: freeSum.isFreeAllDay ? "#16a34a" : "var(--app-teal)", background: freeSum.isFreeAllDay ? "#f0fdf4" : "var(--app-teal-soft)", border: freeSum.isFreeAllDay ? "1px solid #bbf7d0" : "1px solid rgba(76,166,160,0.25)", padding: "2px 8px", borderRadius: 4, display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <Sparkles size={10} /> {freeSum.label} {freeSum.freeWindow ? `(${freeSum.freeWindow})` : ""}
                      </span>
                    );
                  })()}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <span className="status-chip teal small">Cause List Synchronized</span>
              </div>
            </div>

            <div className="calendar-day-grid-body" style={{ minHeight: "auto", display: "flex", flexDirection: "column", padding: "6px 0 24px 0" }}>
              {daySegments.map((seg) => (
                <div
                  key={seg.id}
                  className="calendar-day-segment-row"
                  style={{
                    display: "flex",
                    flexShrink: 0,
                    minHeight: seg.heightPx,
                    borderBottom: "1px solid #edf0f2",
                    background: seg.type === "collapsed_gap" ? "#fafbfc" : "#ffffff",
                    boxSizing: "border-box"
                  }}
                >
                  {/* Left Time Gutter */}
                  <div
                    className="calendar-day-segment-time"
                    style={{
                      width: 76,
                      flexShrink: 0,
                      borderRight: "1px solid var(--app-border)",
                      background: "#fafbfc",
                      boxSizing: "border-box"
                    }}
                  >
                    {seg.type === "collapsed_gap" ? (
                      <div
                        style={{
                          height: "100%",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          alignItems: "flex-end",
                          padding: "8px 12px 8px 0",
                          boxSizing: "border-box"
                        }}
                      >
                        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                          {formatHourLabel(seg.startHour)}
                        </span>
                        <span style={{ fontSize: 9, color: "var(--app-muted)", letterSpacing: 2 }}>
                          ·····
                        </span>
                        <span style={{ fontSize: 9.5, color: "var(--app-muted)", fontWeight: 600 }}>
                          till {formatHourLabel(seg.endHour)}
                        </span>
                      </div>
                    ) : (
                      <div style={{ padding: "10px 12px 0 0", textAlign: "right", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)" }}>
                        {formatHourLabel(seg.hour || seg.startHour)}
                      </div>
                    )}
                  </div>

                  {/* Right Content Area */}
                  <div
                    className="calendar-day-segment-content"
                    style={{
                      flex: 1,
                      padding: seg.type === "collapsed_gap" ? "8px 14px" : "10px 14px 14px",
                      position: "relative",
                      boxSizing: "border-box",
                      minWidth: 0
                    }}
                  >
                    {seg.type === "collapsed_gap" ? (
                      <div
                        style={{
                          height: "100%",
                          minHeight: 48,
                          background: "#ffffff",
                          border: "1px dashed #cbd5e1",
                          borderRadius: 8,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "0 14px",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                          boxSizing: "border-box"
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, fontWeight: 600, color: "var(--app-slate)" }}>
                          <Sparkles size={13} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
                          <span>{seg.label}</span>
                        </div>
                        {seg.badge && (
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: "var(--app-teal)",
                              background: "var(--app-teal-soft)",
                              padding: "2px 8px",
                              borderRadius: 4,
                              border: "1px solid rgba(76,166,160,0.25)",
                              whiteSpace: "nowrap"
                            }}
                          >
                            {seg.badge}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {seg.events && seg.events.length > 0 ? (
                          seg.events.map((evt) => (
                            <div
                              key={evt.id}
                              className={`calendar-day-event ${evt.tone}`}
                              style={{
                                position: "relative",
                                left: 0,
                                right: 0,
                                width: "100%",
                                minHeight: 140,
                                padding: "12px 14px 14px",
                                cursor: "pointer",
                                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                                boxSizing: "border-box",
                                overflow: "visible"
                              }}
                              onClick={() => setSelectedEvent(evt)}
                            >
                              <div className="calendar-day-event-top">
                                <span className="calendar-day-event-time">
                                  <Clock3 size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
                                  {evt.time}
                                </span>
                                <span className={`status-chip small ${evt.status === "Confirmed" ? "teal" : evt.status === "Tentative" ? "amber" : "slate"}`}>
                                  {evt.status}
                                </span>
                              </div>

                              <div className="calendar-day-event-title" style={{ fontSize: 15, fontWeight: 700, margin: "6px 0 4px", color: "var(--app-ink)" }}>
                                {evt.title}
                              </div>

                              <div className="calendar-day-event-detail" style={{ fontSize: 12, color: "var(--app-muted)", display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                                {evt.kind === "Task" ? (
                                  <CheckSquare size={13} style={{ flexShrink: 0, color: "var(--app-indigo)" }} />
                                ) : (
                                  <Gavel size={13} style={{ flexShrink: 0, color: "var(--app-teal)" }} />
                                )}
                                <span>{evt.detail || evt.matter}</span>
                              </div>

                              {/* Assigned Chamber Members in Day View */}
                              <div style={{ display: "flex", gap: 6, margin: "6px 0 10px", flexWrap: "wrap", alignItems: "center" }}>
                                {getAttendeeDetails(evt).map((att) => (
                                  <span
                                    key={att.id}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 4,
                                      padding: "2px 8px",
                                      borderRadius: 4,
                                      fontSize: 10.5,
                                      fontWeight: 600,
                                      background: att.bg,
                                      color: att.text,
                                      border: `1px solid ${att.border}`
                                    }}
                                    title={`${att.name} (${att.role})`}
                                  >
                                    <span style={{ fontWeight: 700 }}>{att.initials}</span>
                                    <span>{att.name}</span>
                                  </span>
                                ))}
                              </div>

                              <div className="calendar-day-event-bottom" style={{ borderTop: "1px solid rgba(0,0,0,0.06)", marginTop: 10, paddingTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                                <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--app-slate)" }}>
                                  {evt.matter && evt.matter !== "Unlinked matter"
                                    ? `⚖️ ${evt.matter}${evt.client ? ` · ${evt.client}` : ""}`
                                    : "📋 General Chamber Task"}
                                </span>
                                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                  {evt.kind === "Hearing" && (
                                    <button
                                      type="button"
                                      className="ghost-button small"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onRecordHearing(evt.matterId, evt.proceedingId);
                                      }}
                                      style={{ fontSize: 11, padding: "3px 10px" }}
                                    >
                                      Record outcome
                                    </button>
                                  )}
                                  {evt.taskId && onOpenTask && (
                                    <button
                                      type="button"
                                      className="ghost-button small"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenTask(evt.taskId!);
                                      }}
                                      style={{ fontSize: 11, padding: "3px 10px", color: "var(--app-indigo)", display: "inline-flex", alignItems: "center", gap: 4 }}
                                      title="Open task details drawer"
                                    >
                                      <CheckSquare size={12} /> View task
                                    </button>
                                  )}
                                  {evt.matter && evt.matter !== "Unlinked matter" && (
                                    <button
                                      type="button"
                                      className="ghost-button small"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (evt.matter) onOpenMatter(evt.matter);
                                      }}
                                      style={{ fontSize: 11, padding: "3px 10px", display: "inline-flex", alignItems: "center", gap: 3 }}
                                    >
                                      Open matter <ArrowUpRight size={12} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div style={{ height: "100%", minHeight: 28 }} />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right Summary Panel for Day View */}
          <aside className="calendar-day-side">
            <div className="day-side-card">
              <h3>
                <CalendarDays size={16} color="var(--app-teal)" />
                <span>Today’s Cause List & Schedule</span>
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
                <div style={{ background: "var(--app-canvas)", padding: 10, borderRadius: 8 }}>
                  <span style={{ fontSize: 10, color: "var(--app-muted)", display: "block" }}>Hearings</span>
                  <strong style={{ fontSize: 18, color: "#c5221f" }}>
                    {dayEvents.filter((e) => e.kind === "Hearing").length}
                  </strong>
                </div>
                <div style={{ background: "var(--app-canvas)", padding: 10, borderRadius: 8 }}>
                  <span style={{ fontSize: 10, color: "var(--app-muted)", display: "block" }}>Conferences / Visits</span>
                  <strong style={{ fontSize: 18, color: "var(--app-teal)" }}>
                    {dayEvents.filter((e) => e.kind === "Office visit").length}
                  </strong>
                </div>
              </div>

              <div style={{ display: "grid", gap: 8, fontSize: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: "#f8fafc", borderRadius: 6 }}>
                  <CheckCircle2 size={14} color="var(--app-teal)" />
                  <span>Yerwada Jail Production Say Verified</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: "#f8fafc", borderRadius: 6 }}>
                  <CheckCircle2 size={14} color="var(--app-teal)" />
                  <span>Order 39 R 1 & 2 Interim Say Ready</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: "#f8fafc", borderRadius: 6 }}>
                  <CheckCircle2 size={14} color="var(--app-teal)" />
                  <span>BNSS Section 483 Parity Notes Prepared</span>
                </div>
              </div>

              <button
                className="secondary-button"
                style={{ width: "100%", marginTop: 14, justifyContent: "center" }}
                onClick={() => onRecordHearing()}
              >
                <Gavel size={14} /> Record hearing outcome
              </button>
            </div>

            <div className="day-side-card">
              <h3>
                <Landmark size={16} color="var(--app-slate)" />
                <span>Court Timings & Sitting Benches</span>
              </h3>
              <div style={{ display: "grid", gap: 8, fontSize: 11, color: "var(--app-slate)" }}>
                <div><strong>Sessions Court Pune:</strong> 10:30 AM – 4:30 PM (Court Hall 7)</div>
                <div><strong>Senior Civil Court:</strong> 11:00 AM – 5:00 PM (Court Hall 3)</div>
                <div><strong>SDO Revenue Court Haveli:</strong> 2:30 PM – 5:30 PM</div>
                <div><strong>Sub-Registrar Haveli No. 3:</strong> 10:00 AM – 5:30 PM</div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* 2. WEEK VIEW */}
      {viewMode === "Week" && (
        <section className="panel calendar-panel">
          {/* Chamber Free Time Intelligence Strip */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "8px 14px",
              background: "#f0fdf4",
              borderBottom: "1px solid #bbf7d0",
              fontSize: 11,
              color: "#166534",
              flexWrap: "wrap",
              gap: 8
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
              <Sparkles size={13} style={{ color: "#16a34a", flexShrink: 0 }} />
              <span>Chamber Schedule Intelligence:</span>
              <span style={{ fontWeight: 400, color: "#15803d" }}>
                {smartHours
                  ? `Court & chamber listings focused (${formatHourLabel(startHour)} – ${formatHourLabel(endHour)}) · Empty morning and idle slots compressed to give hearings full room.`
                  : "Full 12-hour chamber day (9:00 AM – 9:00 PM) · Switch to Active Hours to compress empty time and maximize card space."}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                onClick={() => setSmartHours(!smartHours)}
                className="ghost-button small"
                style={{ fontSize: 10, padding: "2px 8px", borderRadius: 4, background: "white", border: "1px solid #86efac", color: "#166534", cursor: "pointer", fontWeight: 600 }}
                title={smartHours ? "Switch to standard 9 AM – 9 PM grid" : "Space-optimize active court hours"}
              >
                {smartHours ? "Switch to Full Day (9–9)" : "⚡ Compress Empty Slots"}
              </button>
            </div>
          </div>

          <div className="calendar-grid-head">
            <div
              className="calendar-grid-head-gutter"
              style={{
                width: 56,
                minWidth: 56,
                flexShrink: 0,
                borderRight: "1px solid #eef1f3",
                background: "#fafbfc"
              }}
            />
            <div className="calendar-grid-head-days" style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
              {weekDays.map((d, i) => {
                const isToday = d.toDateString() === today.toDateString();
                const dayEvts = visibleEvents.filter((e) => {
                  const ed = safeParseDate(e.startsAt);
                  return ed && ed.toDateString() === d.toDateString();
                });
                const freeSummary = getDayFreeTimeSummary(dayEvts, startHour, endHour);

                return (
                  <div
                    key={i}
                    className={`calendar-grid-head-cell ${isToday ? "today" : ""}`}
                    onClick={() => {
                      setCurrentDate(d);
                      setViewMode("Day");
                    }}
                    style={{
                      cursor: "pointer",
                      padding: "6px 4px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      minHeight: 46,
                      transition: "all 0.12s ease",
                      boxSizing: "border-box",
                      borderTop: isToday ? "3px solid var(--app-teal, #0d9488)" : "3px solid transparent",
                      backgroundColor: isToday ? "rgba(13, 148, 136, 0.04)" : "transparent",
                      borderRight: i === 6 ? "none" : "1px solid #eef1f3"
                    }}
                    title="Click to open Day View for this date"
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5, lineHeight: 1 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: isToday ? "var(--app-teal, #0d9488)" : "var(--app-muted)" }}>
                        {dayNames[i]}
                      </span>
                      <strong style={{
                        fontSize: 15,
                        fontWeight: 800,
                        color: isToday ? "var(--app-teal, #0d9488)" : "var(--app-ink)"
                      }}>
                        {d.getDate()}
                      </strong>
                      {isToday && (
                        <span
                          style={{
                            fontSize: 8.5,
                            fontWeight: 700,
                            background: "var(--app-teal, #0d9488)",
                            color: "white",
                            padding: "1px 5px",
                            borderRadius: 4,
                            textTransform: "uppercase",
                            letterSpacing: 0.5
                          }}
                        >
                          today
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 3, lineHeight: 1 }}>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: isToday ? "var(--app-teal, #0d9488)" : (dayEvts.length > 0 ? "var(--app-teal)" : "var(--app-muted)") }}>
                        {dayEvts.length > 0 ? `${dayEvts.length} ${dayEvts.length === 1 ? 'hearing' : 'hearings'}` : "Open"}
                      </span>
                      {freeSummary.firstEventTime && dayEvts.length > 0 && (
                        <span style={{ fontSize: 9, color: isToday ? "#0f766e" : "var(--app-muted)", fontWeight: isToday ? 600 : 500 }}>
                          · till {freeSummary.firstEventTime}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="calendar-grid-body">
            <div
              className="calendar-hours"
              style={{
                width: 56,
                minWidth: 56,
                flexShrink: 0,
                height: weekTotalHeight,
                position: "relative",
                borderRight: "1px solid #eef1f3",
                background: "#fafbfc"
              }}
            >
              {hourLabels.map((h, i) => {
                const top = weekHourTops[i];
                return (
                  <div
                    key={h}
                    style={{
                      position: "absolute",
                      top: `${top}px`,
                      left: 0,
                      right: 0,
                      height: weekHourHeights[i],
                      boxSizing: "border-box"
                    }}
                  >
                    {i > 0 && (
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          borderTop: "1px solid #eef1f3"
                        }}
                      />
                    )}
                    <span
                      style={{
                        position: "absolute",
                        top: i === 0 ? 4 : -8,
                        right: 8,
                        fontSize: 10.5,
                        fontWeight: 600,
                        color: "var(--app-slate)",
                        lineHeight: 1,
                        background: "#fafbfc",
                        padding: "0 2px",
                        zIndex: 2
                      }}
                    >
                      {h}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="calendar-columns" style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", minHeight: weekTotalHeight }}>
              {weekDays.map((day, colIdx) => {
                const isToday = day.toDateString() === today.toDateString();
                const dayEvts = visibleEvents.filter((e) => {
                  const ed = safeParseDate(e.startsAt);
                  return ed && ed.toDateString() === day.toDateString();
                });
                const freeSummary = getDayFreeTimeSummary(dayEvts, startHour, endHour);

                return (
                  <div
                    key={colIdx}
                    className={`calendar-column ${isToday ? "today-column" : ""}`}
                    style={{
                      height: weekTotalHeight,
                      position: "relative",
                      boxSizing: "border-box",
                      backgroundColor: isToday ? "rgba(13, 148, 136, 0.025)" : "transparent"
                    }}
                    onDoubleClick={() => {
                      setCurrentDate(day);
                      setViewMode("Day");
                    }}
                  >
                    {weekHourTops.slice(0, -1).map((top, i) => (
                      <div
                        key={i}
                        className="hour-line"
                        style={{
                          position: "absolute",
                          top: `${top}px`,
                          left: 0,
                          right: 0,
                          borderTop: "1px solid #eef1f3"
                        }}
                      />
                    ))}

                    {/* Compact Space-Optimized Chamber Free Time Window */}
                    {freeSummary.freeMorning && freeSummary.firstEventStartHour && freeSummary.firstEventStartHour > startHour && (
                      <div
                        style={{
                          position: "absolute",
                          top: 4,
                          left: 2,
                          right: 2,
                          height: 26,
                          background: "rgba(248, 250, 252, 0.85)",
                          border: "1px dashed #cbd5e1",
                          borderRadius: 5,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "1px 4px",
                          pointerEvents: "none",
                          zIndex: 1
                        }}
                      >
                        <span style={{ fontSize: 8.5, fontWeight: 700, color: "var(--app-teal)", background: "white", padding: "1px 5px", borderRadius: 3, border: "1px solid #e2e8f0", display: "inline-flex", alignItems: "center", gap: 3, boxShadow: "0 1px 2px rgba(0,0,0,0.03)", whiteSpace: "nowrap" }}>
                          <Sparkles size={8} /> Free till {freeSummary.firstEventTime || "afternoon"}
                        </span>
                      </div>
                    )}

                    {freeSummary.isFreeAllDay && (
                      <div
                        style={{
                          position: "absolute",
                          top: "20%",
                          left: 3,
                          right: 3,
                          background: "#f0fdf4",
                          border: "1px solid #bbf7d0",
                          borderRadius: 6,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "10px 4px",
                          textAlign: "center",
                          pointerEvents: "none",
                          zIndex: 1,
                          boxShadow: "0 1px 3px rgba(0,0,0,0.02)"
                        }}
                      >
                        <span style={{ fontSize: 9.5, fontWeight: 700, color: "#16a34a", display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <Sparkles size={11} /> Chamber Day
                        </span>
                        <span style={{ fontSize: 8.5, color: "#059669", marginTop: 2 }}>
                          No listings
                        </span>
                      </div>
                    )}

                    {dayEvts.map((evt) => {
                      const { topPct, heightPct } = getEventPositionInWeek(evt);

                      return (
                        <div
                          key={evt.id}
                          className={`calendar-event ${evt.tone}`}
                          style={{
                            top: `${topPct}%`,
                            height: `${heightPct}%`,
                            minHeight: 70,
                            cursor: "pointer",
                            zIndex: 2,
                            boxSizing: "border-box"
                          }}
                          onClick={() => setSelectedEvent(evt)}
                          title={`${evt.title}\nTime: ${evt.time}\n${evt.detail || ""}\nMatter: ${evt.matter}`}
                        >
                          <div className="cal-event-header">
                            <span className="cal-event-time-badge">{evt.time}</span>
                            <span className={`cal-event-status-dot ${evt.status.toLowerCase()}`} title={evt.status} />
                            {evt.kind === "Task" && (
                              <span style={{ fontSize: 8.5, fontWeight: 700, color: "var(--app-indigo)", background: "rgba(99,102,241,0.12)", padding: "1px 4px", borderRadius: 3, letterSpacing: 0.5 }}>
                                TASK
                              </span>
                            )}
                          </div>
                          <strong className="cal-event-title" style={{ fontSize: 11, lineHeight: 1.25, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                            {evt.title}
                          </strong>
                          {evt.detail && (
                            <span className="cal-event-detail" style={{ fontSize: 9.5, opacity: 0.85, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {evt.detail}
                            </span>
                          )}
                          <div className="cal-event-footer" style={{ marginTop: "auto" }}>
                            <span className="cal-event-matter-chip" title={evt.matter}>{evt.matter}</span>
                            <div className="cal-event-attendees">
                              {getAttendeeDetails(evt).map((att) => (
                                <span
                                  key={att.id}
                                  className="cal-attendee-avatar"
                                  style={{
                                    background: att.bg,
                                    color: att.text,
                                    borderColor: att.border
                                  }}
                                  title={`${att.name} (${att.role})`}
                                >
                                  {att.initials}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="calendar-legend">
            <span><span className="legend-dot confirmed" /> Confirmed</span>
            <span><span className="legend-dot tentative" /> Tentative</span>
            <span><span className="legend-dot awaited" /> Awaited</span>
            <span className="calendar-note">Click any column header to switch to Day View · Double click column to expand day.</span>
          </div>
        </section>
      )}

      {/* 3. MONTH VIEW */}
      {viewMode === "Month" && (
        <section className="calendar-month-panel">
          <div className="calendar-month-grid-head">
            {dayNames.map((name) => (
              <div key={name}>{name}</div>
            ))}
          </div>

          <div className="calendar-month-grid-body">
            {monthCells.map((cell, idx) => {
              const isToday = cell.date.toDateString() === today.toDateString();
              const cellEvts = visibleEvents.filter((e) => {
                const ed = safeParseDate(e.startsAt);
                return ed && ed.toDateString() === cell.date.toDateString();
              });

              return (
                <div
                  key={idx}
                  className={`calendar-month-cell ${!cell.isCurrentMonth ? "other-month" : ""} ${isToday ? "today-cell" : ""}`}
                  onClick={() => {
                    setCurrentDate(cell.date);
                    setViewMode("Day");
                  }}
                  style={isToday ? {
                    backgroundColor: "#f0fdfa",
                    border: "1.5px solid var(--app-teal, #0d9488)",
                    boxShadow: "0 0 0 1px rgba(13, 148, 136, 0.25)",
                    borderRadius: 8,
                    zIndex: 2,
                    position: "relative"
                  } : undefined}
                  title="Click to view full Day schedule"
                >
                  <div className="month-cell-header">
                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <span
                        className="month-cell-day"
                        style={isToday ? {
                          background: "var(--app-teal, #0d9488)",
                          color: "#ffffff",
                          fontWeight: 800,
                          boxShadow: "0 1px 3px rgba(13, 148, 136, 0.3)"
                        } : undefined}
                      >
                        {cell.date.getDate()}
                      </span>
                      {isToday && (
                        <span
                          style={{
                            fontSize: 8.5,
                            fontWeight: 800,
                            background: "var(--app-teal, #0d9488)",
                            color: "white",
                            padding: "2px 5px",
                            borderRadius: 4,
                            textTransform: "uppercase",
                            letterSpacing: 0.5,
                            boxShadow: "0 1px 3px rgba(13, 148, 136, 0.25)"
                          }}
                        >
                          today
                        </span>
                      )}
                    </div>
                    {cellEvts.length > 0 ? (
                      <span className="month-cell-count">
                        {cellEvts.length} {cellEvts.length === 1 ? "item" : "items"}
                      </span>
                    ) : (
                      <span style={{ fontSize: 9, color: "#16a34a", fontWeight: 700 }}>
                        Free
                      </span>
                    )}
                  </div>
                  {(() => {
                    const freeSum = getDayFreeTimeSummary(cellEvts, startHour, endHour);
                    return (
                      <span
                        style={{
                          fontSize: 8,
                          fontWeight: 600,
                          color: freeSum.isFreeAllDay ? "#16a34a" : "var(--app-slate)",
                          background: freeSum.isFreeAllDay ? "#f0fdf4" : "#f8fafc",
                          border: freeSum.isFreeAllDay ? "1px solid #bbf7d0" : "1px solid #e2e8f0",
                          padding: "1px 4px",
                          borderRadius: 3,
                          marginTop: 2,
                          display: "inline-block",
                          width: "fit-content",
                          maxWidth: "100%",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {freeSum.label}
                      </span>
                    );
                  })()}

                  <div className="month-cell-events">
                    {cellEvts.slice(0, 3).map((evt) => (
                      <div
                        key={evt.id}
                        className={`month-event-chip ${evt.tone}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(evt);
                        }}
                      >
                        <span className="month-event-dot" />
                        <span className="month-event-time">{evt.time.split(" ")[0]}</span>
                        <span className="month-event-title">{evt.title}</span>
                      </div>
                    ))}
                    {cellEvts.length > 3 && (
                      <span className="month-more-badge">+{cellEvts.length - 3} more</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="calendar-legend" style={{ background: "#f8fafc", padding: "10px 16px" }}>
            <span><span className="legend-dot confirmed" /> Confirmed</span>
            <span><span className="legend-dot tentative" /> Tentative</span>
            <span><span className="legend-dot awaited" /> Awaited</span>
            <span className="calendar-note">Click any date cell to jump into Day View.</span>
          </div>
        </section>
      )}

      {/* 4. AGENDA VIEW (ROBUST & NON-BREAKING) */}
      {viewMode === "Agenda" && (
        <section className="panel agenda-panel" style={{ padding: "18px 24px" }}>
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div>
              <span className="eyebrow">CHRONOLOGICAL HEARING & CAUSE LIST</span>
              <h2 style={{ fontSize: 18, margin: "2px 0 0" }}>All registered proceedings & dates</h2>
            </div>
            <span style={{ fontSize: 12, color: "var(--app-muted)" }}>
              Showing {visibleEvents.length} items across active practice
            </span>
          </div>

          {agendaGroups.length === 0 ? (
            <div style={{ padding: 48, textAlign: "center", color: "var(--app-muted)" }}>
              <Calendar size={40} style={{ color: "var(--app-muted)", opacity: 0.5, margin: "0 auto 12px", display: "block" }} />
              <strong style={{ fontSize: 15, display: "block", color: "var(--app-ink)", marginBottom: 4 }}>No events found</strong>
              <p style={{ fontSize: 12, margin: "0 0 16px" }}>No calendar events match the current filter or search criteria.</p>
              <button
                className="secondary-button"
                onClick={() => {
                  setKindFilter("All");
                  setSearchQuery("");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="agenda-group-container">
              {agendaGroups.map((group) => {
                const groupDate = group.dateObj;
                return (
                  <div key={group.dateKey} className="agenda-date-group">
                    <div className="agenda-date-group-header">
                      <strong>{group.label}</strong>
                      <span>{group.events.length} event{group.events.length > 1 ? "s" : ""}</span>
                    </div>

                    <div style={{ display: "grid", gap: 8 }}>
                      {group.events.map((event) => {
                        const eDate = safeParseDate(event.startsAt);
                        return (
                          <div
                            key={event.id}
                            className="agenda-card-row"
                            onClick={() => setSelectedEvent(event)}
                            style={{ cursor: "pointer" }}
                          >
                            <div className={`agenda-card-date-box ${event.tone}`}>
                              <span className="day-number">{eDate ? eDate.getDate() : "?"}</span>
                              <span className="month-name">{eDate ? eDate.toLocaleDateString([], { month: "short" }) : "DATE"}</span>
                              <span className="weekday-tag">{eDate ? eDate.toLocaleDateString([], { weekday: "short" }) : ""}</span>
                            </div>

                            <div className="agenda-card-info">
                              <div className="agenda-card-title">{event.title}</div>
                              <div className="agenda-card-badges">
                                <span className="agenda-card-badge">
                                  <Clock3 size={12} />
                                  <span>{event.time}</span>
                                </span>
                                {event.detail && (
                                  <span className="agenda-card-badge">
                                    <Gavel size={12} />
                                    <span>{event.detail}</span>
                                  </span>
                                )}
                                {event.matter && (
                                  <span className="agenda-card-badge" style={{ fontWeight: 600, color: "var(--app-ink)" }}>
                                    <BriefcaseBusiness size={12} color="var(--app-teal)" />
                                    <span>{event.matter}</span>
                                  </span>
                                )}
                                {event.client && (
                                  <span className="agenda-card-badge">
                                    <Users size={12} />
                                    <span>{event.client}</span>
                                  </span>
                                )}
                                {getAttendeeDetails(event).map((att) => (
                                  <span
                                    key={att.id}
                                    className="agenda-card-badge"
                                    style={{
                                      background: att.bg,
                                      color: att.text,
                                      border: `1px solid ${att.border}`,
                                      fontSize: 10,
                                      fontWeight: 700,
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 4
                                    }}
                                    title={`${att.name} (${att.role})`}
                                  >
                                    <span>{att.initials}</span>
                                    <span>{att.name}</span>
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="agenda-card-actions">
                              <span className={`status-chip ${event.status === "Confirmed" ? "teal" : event.status === "Tentative" ? "amber" : "slate"}`}>
                                {event.status}
                              </span>
                              <span className={`status-chip ${event.kind === "Hearing" ? "coral" : event.kind === "Task" ? "indigo" : event.kind === "Office visit" ? "teal" : "indigo"}`}>
                                {event.kind === "Task" ? "Chamber Task" : event.kind}
                              </span>
                              {event.kind === "Hearing" && (
                                <button
                                  type="button"
                                  className="ghost-button small"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRecordHearing(event.matterId, event.proceedingId);
                                  }}
                                  title="Record court hearing directions & next date"
                                >
                                  <Gavel size={13} /> Record
                                </button>
                              )}
                              {event.taskId && onOpenTask && (
                                <button
                                  type="button"
                                  className="ghost-button small"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenTask(event.taskId!);
                                  }}
                                  style={{ color: "var(--app-indigo)", display: "inline-flex", alignItems: "center", gap: 4 }}
                                  title="Open task details drawer"
                                >
                                  <CheckSquare size={13} /> View task
                                </button>
                              )}
                              <button
                                type="button"
                                className="ghost-button small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (event.matter) onOpenMatter(event.matter);
                                }}
                                title="Open matter 360 workspace"
                              >
                                Open matter <ArrowUpRight size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {selectedEvent && (
        <CalendarEventModal
          event={selectedEvent}
          matters={matters}
          clients={clients}
          tasks={tasks}
          teamMembers={chamberTeam}
          onClose={() => setSelectedEvent(null)}
          onOpenMatter={onOpenMatter}
          onOpenClient={onOpenClient}
          onOpenTask={onOpenTask}
          onRecordHearing={onRecordHearing}
        />
      )}
    </>
  );
}
