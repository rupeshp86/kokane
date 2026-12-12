import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  itemName = "items"
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  itemName?: string;
}) {
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const pages: number[] = [];
  const maxPagesToShow = 5;
  let startPage = Math.max(1, currentPage - 2);
  let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);
  if (endPage - startPage < maxPagesToShow - 1) {
    startPage = Math.max(1, endPage - maxPagesToShow + 1);
  }
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  return (
    <div className="pagination-bar">
      <div style={{ fontSize: 12, color: "var(--app-slate)" }}>
        Showing <strong>{startItem}–{endItem}</strong> of <strong>{totalItems}</strong> {itemName}
      </div>

      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-btn"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          title="Previous page"
        >
          <ChevronLeft size={14} /> Prev
        </button>

        {startPage > 1 && (
          <>
            <button type="button" className="pagination-btn" onClick={() => onPageChange(1)}>1</button>
            {startPage > 2 && <span style={{ padding: "0 4px", color: "var(--app-muted)" }}>…</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={`pagination-btn ${p === currentPage ? "active" : ""}`}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}

        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span style={{ padding: "0 4px", color: "var(--app-muted)" }}>…</span>}
            <button type="button" className="pagination-btn" onClick={() => onPageChange(totalPages)}>{totalPages}</button>
          </>
        )}

        <button
          type="button"
          className="pagination-btn"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          title="Next page"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>

      {onPageSizeChange && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--app-muted)" }}>
          <span>Show:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            style={{
              padding: "4px 22px 4px 8px",
              borderRadius: 6,
              border: "1px solid var(--app-border)",
              backgroundColor: "white",
              fontSize: 11,
              fontWeight: 600,
              color: "var(--app-slate)",
              cursor: "pointer"
            }}
          >
            <option value={6}>6</option>
            <option value={8}>8</option>
            <option value={12}>12</option>
            <option value={24}>24</option>
            <option value={50}>50</option>
          </select>
          <span>per page</span>
        </div>
      )}
    </div>
  );
}
