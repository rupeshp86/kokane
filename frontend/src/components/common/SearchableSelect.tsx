import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  badgeTone?: "coral" | "teal" | "gold" | "indigo" | "slate" | "green" | "red";
  meta?: string;
}

export interface SearchableSelectProps {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  allowClear?: boolean;
  clearLabel?: string;
  required?: boolean;
  className?: string;
  style?: React.CSSProperties;
  triggerStyle?: React.CSSProperties;
  prefixIcon?: React.ReactNode;
  popoverAlign?: "left" | "right";
  popoverWidth?: number | string;
  maxVisibleHeight?: number;
  itemName?: string; // e.g. "tasks", "matters", "clients"
  placement?: "auto" | "top" | "bottom"; // Auto-detect dropup vs dropdown
}

// Subsequence & prefix scoring algorithm for intelligent ranking
function scoreOption(option: SearchableOption, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const label = (option.label || "").toLowerCase();
  const sublabel = (option.sublabel || "").toLowerCase();
  const badge = (option.badge || "").toLowerCase();
  const meta = (option.meta || "").toLowerCase();

  // 1. Exact match
  if (label === q) return 1000;
  // 2. Starts with query in main label
  if (label.startsWith(q)) return 500;
  // 3. Word starts with query in main label
  const words = label.split(/[\s\-_\/]+/);
  if (words.some((w) => w.startsWith(q))) return 300;
  // 4. Substring in main label
  const idx = label.indexOf(q);
  if (idx !== -1) return 200 - idx;
  // 5. Starts with query in sublabel (e.g. matter name)
  if (sublabel.startsWith(q)) return 150;
  // 6. Substring in sublabel
  if (sublabel.includes(q)) return 100;
  // 7. Substring in badge or meta
  if (badge.includes(q) || meta.includes(q)) return 50;

  return -1; // No match
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Type to search & rank...",
  emptyMessage = "No matching options found",
  disabled = false,
  allowClear = false,
  clearLabel,
  required = false,
  className = "",
  style,
  triggerStyle,
  prefixIcon,
  popoverAlign = "left",
  popoverWidth,
  maxVisibleHeight = 220,
  itemName = "options",
  placement = "auto"
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [actualPlacement, setActualPlacement] = useState<"top" | "bottom">(
    placement === "top" ? "top" : "bottom"
  );
  const [computedMaxHeight, setComputedMaxHeight] = useState<number>(maxVisibleHeight);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Dynamic collision detection: check available space below vs above
  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Check closest scrollable modal container boundary if inside a dialog/drawer
    const modalParent = containerRef.current.closest(
      ".task-modal, .modal-card, .modal-dialog, .modal-content, .panel-modal, .drawer-content, .modal-layer, .modal-overlay"
    );
    let modalSpaceBelow = spaceBelow;
    let modalSpaceAbove = spaceAbove;
    if (modalParent) {
      const modalRect = modalParent.getBoundingClientRect();
      modalSpaceBelow = Math.min(spaceBelow, modalRect.bottom - rect.bottom);
      modalSpaceAbove = Math.min(spaceAbove, rect.top - modalRect.top);
    }

    const estimatedDropdownHeight = maxVisibleHeight + 54;

    let chosenPlacement: "top" | "bottom" = "bottom";
    if (placement === "top") {
      chosenPlacement = "top";
    } else if (placement === "bottom") {
      chosenPlacement = "bottom";
    } else {
      // "auto": If space below inside modal or viewport is less than estimatedDropdownHeight
      // AND space above is greater than space below, flip to "top" (dropup)!
      if (modalSpaceBelow < estimatedDropdownHeight && modalSpaceAbove > modalSpaceBelow) {
        chosenPlacement = "top";
      } else {
        chosenPlacement = "bottom";
      }
    }

    setActualPlacement(chosenPlacement);

    // Compute dynamic max-height to guarantee list never overflows viewport or modal
    const availableSpace = chosenPlacement === "top" ? modalSpaceAbove : modalSpaceBelow;
    const clampedHeight = Math.min(
      maxVisibleHeight,
      Math.max(130, availableSpace - 58)
    );
    setComputedMaxHeight(clampedHeight);
  }, [placement, maxVisibleHeight]);

  // Selected option
  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  // Filtered & Ranked options
  const rankedOptions = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return options;

    const scored = options
      .map((opt) => ({ opt, score: scoreOption(opt, q) }))
      .filter((item) => item.score >= 0);

    scored.sort((a, b) => b.score - a.score);
    return scored.map((item) => item.opt);
  }, [options, searchQuery]);

  // Reset highlight index when query or open state changes
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery, isOpen]);

  // Auto-focus search input & recalculate position on dropdown open
  useEffect(() => {
    if (isOpen) {
      updatePosition();
      const timer = setTimeout(() => {
        updatePosition();
        searchInputRef.current?.focus();
      }, 30);
      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition, true);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("resize", updatePosition);
        window.removeEventListener("scroll", updatePosition, true);
      };
    } else {
      setSearchQuery("");
    }
  }, [isOpen, updatePosition]);

  // Click-outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "Enter" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1 < rankedOptions.length ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : rankedOptions.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (rankedOptions[highlightedIndex]) {
        onChange(rankedOptions[highlightedIndex].value);
        setIsOpen(false);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  const getToneStyle = (tone?: SearchableOption["badgeTone"]) => {
    switch (tone) {
      case "coral":
      case "red":
        return { background: "#fee2e2", color: "#dc2626", border: "1px solid #fecaca" };
      case "teal":
      case "green":
        return { background: "#e6f4f3", color: "#137f7d", border: "1px solid #bce2de" };
      case "gold":
        return { background: "#fef3c7", color: "#b45309", border: "1px solid #fde68a" };
      case "indigo":
        return { background: "#e0e7ff", color: "#4338ca", border: "1px solid #c7d2fe" };
      default:
        return { background: "#f1f5f9", color: "#475569", border: "1px solid #e2e8f0" };
    }
  };

  return (
    <div
      ref={containerRef}
      className={`searchable-select-container ${className}`}
      style={{ position: "relative", width: "100%", ...style }}
      onKeyDown={handleKeyDown}
    >
      {/* Trigger Button */}
      <div
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        style={{
          boxSizing: "border-box",
          width: "100%",
          minHeight: 42,
          padding: "8px 14px",
          background: disabled ? "#f8fafc" : "#ffffff",
          border: isOpen ? "1.5px solid var(--app-teal, #137f7d)" : "1px solid var(--app-border, #e2e8f0)",
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          cursor: disabled ? "not-allowed" : "pointer",
          boxShadow: isOpen ? "0 0 0 3px rgba(19, 127, 125, 0.15)" : "0 1px 2px rgba(16, 24, 40, 0.04)",
          transition: "all 0.15s ease",
          opacity: disabled ? 0.65 : 1,
          ...triggerStyle
        }}
      >
        <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}>
          {prefixIcon && <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>{prefixIcon}</div>}
          {selectedOption ? (
            <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0, flex: 1, overflow: "hidden" }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--app-ink, #0f172a)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  flex: "0 1 auto",
                  minWidth: 0
                }}
                title={selectedOption.label}
              >
                {selectedOption.label}
              </span>
              {selectedOption.sublabel && (
                <span
                  style={{
                    fontSize: 10,
                    color: "var(--app-muted, #94a3b8)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    flex: "0 1 auto",
                    minWidth: 0
                  }}
                  title={selectedOption.sublabel}
                >
                  ({selectedOption.sublabel})
                </span>
              )}
              {selectedOption.badge && (
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    padding: "1px 5px",
                    borderRadius: 4,
                    textTransform: "uppercase",
                    letterSpacing: 0.3,
                    flexShrink: 0,
                    whiteSpace: "nowrap",
                    ...getToneStyle(selectedOption.badgeTone)
                  }}
                >
                  {selectedOption.badge}
                </span>
              )}
            </div>
          ) : (
            <span style={{ fontSize: 13, color: "var(--app-muted, #94a3b8)" }}>
              {placeholder} {required && "*"}
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {allowClear && selectedOption && !disabled && (
            <button
              type="button"
              className="icon-button"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              style={{ padding: 2, color: "#94a3b8" }}
              title="Clear selection"
            >
              <X size={13} />
            </button>
          )}
          <ChevronDown
            size={15}
            style={{
              color: "#64748b",
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.15s ease"
            }}
          />
        </div>
      </div>

      {/* Floating Dropdown Popover (Smart Dropup / Dropdown Collision Placement) */}
      {isOpen && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            ...(actualPlacement === "top"
              ? {
                  bottom: "calc(100% + 6px)",
                  top: "auto",
                  boxShadow: "0 -16px 36px -4px rgba(10, 25, 41, 0.2), 0 -4px 12px rgba(0,0,0,0.08)",
                  transformOrigin: "bottom center"
                }
              : {
                  top: "calc(100% + 6px)",
                  bottom: "auto",
                  boxShadow: "0 16px 36px -4px rgba(10, 25, 41, 0.2), 0 4px 12px rgba(0,0,0,0.08)",
                  transformOrigin: "top center"
                }),
            ...(popoverAlign === "right"
              ? { right: 0, left: "auto" }
              : { left: 0, right: popoverWidth ? "auto" : 0 }),
            width: popoverWidth || (popoverAlign === "right" ? "max(100%, 320px)" : "100%"),
            minWidth: popoverWidth || "max(100%, 280px)",
            maxWidth: "min(92vw, 440px)",
            zIndex: 2500,
            background: "#ffffff",
            border: "1.5px solid var(--app-teal, #137f7d)",
            borderRadius: 10,
            overflow: "hidden",
            animation: "fadeIn 0.15s ease-out"
          }}
        >
          {/* Integrated Search Box & Count */}
          <div
            style={{
              padding: "8px 10px",
              borderBottom: "1px solid #edf2f7",
              background: "#fafafa",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <Search size={14} style={{ color: "#94a3b8", flexShrink: 0 }} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              style={{
                flex: 1,
                border: "none",
                background: "transparent",
                outline: "none",
                fontSize: 12.5,
                color: "#1e293b",
                minWidth: 0
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#94a3b8",
                  cursor: "pointer",
                  padding: 2,
                  display: "flex",
                  alignItems: "center"
                }}
              >
                <X size={12} />
              </button>
            )}
            <span
              style={{
                fontSize: 10.5,
                color: "#64748b",
                fontWeight: 600,
                background: "#e2e8f0",
                padding: "2px 7px",
                borderRadius: 10,
                whiteSpace: "nowrap"
              }}
            >
              {rankedOptions.length} {itemName}
            </span>
          </div>

          {/* Scrollable Results List (Dynamic height clamped to available space) */}
          <div
            ref={listRef}
            style={{
              maxHeight: computedMaxHeight,
              overflowY: "auto",
              padding: "4px 0",
              scrollbarWidth: "thin",
              scrollbarColor: "#cbd5e1 transparent"
            }}
          >
            {/* Optional Unlink / Empty selection option if allowClear */}
            {allowClear && (
              <div
                role="option"
                aria-selected={value === ""}
                onClick={() => {
                  onChange("");
                  setIsOpen(false);
                }}
                style={{
                  padding: "9px 12px",
                  fontSize: 12,
                  color: "#64748b",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  borderBottom: "1px dashed #f1f5f9",
                  background: value === "" ? "#f8fafc" : "transparent"
                }}
              >
                <span style={{ fontStyle: "italic" }}>{clearLabel || "None / No dependency"}</span>
                {value === "" && <Check size={13} style={{ marginLeft: "auto", color: "var(--app-teal)" }} />}
              </div>
            )}

            {rankedOptions.length > 0 ? (
              rankedOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    style={{
                      padding: "9px 12px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      background: isSelected
                        ? "#f0fdf4"
                        : isHighlighted
                        ? "#f8fafc"
                        : "transparent",
                      borderLeft: isSelected ? "3px solid var(--app-teal, #137f7d)" : "3px solid transparent",
                      transition: "background 0.1s ease"
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: isSelected ? 700 : 500,
                          color: isSelected ? "var(--app-teal, #137f7d)" : "#0f172a",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          minWidth: 0
                        }}
                        title={opt.label}
                      >
                        {opt.label}
                      </div>

                      {opt.sublabel && (
                        <div
                          style={{
                            fontSize: 11,
                            color: "#64748b",
                            marginTop: 1,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            minWidth: 0
                          }}
                          title={opt.sublabel}
                        >
                          {opt.sublabel}
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                      {opt.badge && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: 4,
                            textTransform: "uppercase",
                            letterSpacing: 0.4,
                            ...getToneStyle(opt.badgeTone)
                          }}
                        >
                          {opt.badge}
                        </span>
                      )}

                      {isSelected && <Check size={14} style={{ color: "var(--app-teal, #137f7d)" }} />}
                    </div>
                  </div>
                );
              })
            ) : (
              <div
                style={{
                  padding: "22px 14px",
                  textAlign: "center",
                  fontSize: 12,
                  color: "#94a3b8"
                }}
              >
                <div>{emptyMessage}</div>
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    style={{
                      marginTop: 8,
                      border: "none",
                      background: "transparent",
                      color: "var(--app-teal, #137f7d)",
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      textDecoration: "underline"
                    }}
                  >
                    Clear search filter
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
