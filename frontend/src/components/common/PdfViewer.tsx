import React, { useEffect, useRef, useState, useCallback } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Maximize2,
  ZoomIn,
  ZoomOut
} from "lucide-react";

// Configure worker src with Vite URL
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface PdfViewerProps {
  url: string;
  fileName?: string;
  height?: string | number;
  onDownload?: () => void;
  initialMode?: "canvas" | "embed";
}

// Subcomponent for each PDF page with IntersectionObserver lazy rendering
function PdfPageItem({
  doc,
  pageNumber,
  numPages,
  scale,
  fitMode,
  containerWidth,
  onVisible
}: {
  doc: any;
  pageNumber: number;
  numPages: number;
  scale: number;
  fitMode: "fit-width" | "manual";
  containerWidth: number;
  onVisible?: (pageNum: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<any>(null);
  const [isRendered, setIsRendered] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(1.414); // Default standard A4
  const [pageWidth, setPageWidth] = useState(containerWidth || 600);
  const [isVisible, setIsVisible] = useState(pageNumber <= 2); // Pre-render first 2 pages

  // Observe visibility in scroll container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            if (onVisible) onVisible(pageNumber);
          }
        });
      },
      {
        root: el.closest(".pdf-scroll-viewport"),
        rootMargin: "350px 0px" // Pre-render pages 350px ahead of scroll
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNumber, onVisible]);

  // Render page when visible or when scale changes
  useEffect(() => {
    if (!isVisible || !doc) return;

    let isCancelled = false;

    const render = async () => {
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
        }

        const page = await doc.getPage(pageNumber);
        if (isCancelled) return;

        const baseVp = page.getViewport({ scale: 1.0 });
        const ratio = baseVp.height / baseVp.width;
        setAspectRatio(ratio);

        let effectiveScale = scale;
        if (fitMode === "fit-width" && containerWidth > 0) {
          effectiveScale = Math.min(Math.max((containerWidth - 24) / baseVp.width, 0.35), 2.5);
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: effectiveScale * dpr });

        const canvas = canvasRef.current;
        if (!canvas || isCancelled) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const displayWidth = Math.round(viewport.width / dpr);
        const displayHeight = Math.round(viewport.height / dpr);
        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;
        setPageWidth(displayWidth);

        const renderContext = {
          canvasContext: ctx,
          viewport: viewport
        };

        const task = page.render(renderContext);
        renderTaskRef.current = task;
        await task.promise;

        if (!isCancelled) {
          setIsRendered(true);
        }
      } catch (err: any) {
        if (err?.name !== "RenderingCancelledException") {
          console.warn(`Render error on page ${pageNumber}:`, err);
        }
      }
    };

    render();

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [doc, pageNumber, isVisible, scale, fitMode, containerWidth]);

  return (
    <div
      ref={containerRef}
      id={`pdf-page-${pageNumber}`}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        maxWidth: "100%",
        width: "100%",
        minHeight: isRendered ? "auto" : `${Math.round(pageWidth * aspectRatio)}px`
      }}
    >
      {/* Page Header Tag */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          width: pageWidth > 0 ? `${pageWidth}px` : "100%",
          maxWidth: "100%",
          padding: "2px 4px"
        }}
      >
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#94a3b8",
            background: "rgba(30, 41, 59, 0.85)",
            padding: "2px 8px",
            borderRadius: 4,
            letterSpacing: 0.5
          }}
        >
          Page {pageNumber} of {numPages}
        </span>
      </div>

      {/* Rendered Canvas / Placeholder */}
      <div
        style={{
          background: "white",
          borderRadius: 4,
          overflow: "hidden",
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.55)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          maxWidth: "100%",
          minHeight: isRendered ? "auto" : 200
        }}
      >
        {!isRendered && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: 200,
              width: "100%",
              color: "#64748b",
              gap: 8,
              fontSize: 12
            }}
          >
            <Loader2 size={16} className="spin-animation" style={{ color: "var(--app-teal)" }} />
            <span>Rendering Page {pageNumber}...</span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          style={{
            display: isRendered ? "block" : "none",
            maxWidth: "100%",
            height: "auto"
          }}
        />
      </div>
    </div>
  );
}

export function PdfViewer({
  url,
  fileName = "document.pdf",
  height = "min(580px, 62vh)",
  onDownload,
  initialMode = "canvas"
}: PdfViewerProps) {
  const [viewMode, setViewMode] = useState<"canvas" | "embed">(initialMode);
  const [embedBlobUrl, setEmbedBlobUrl] = useState<string>(url);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [fitMode, setFitMode] = useState<"fit-width" | "manual">("fit-width");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [fallbackText, setFallbackText] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [containerWidth, setContainerWidth] = useState<number>(600);

  const pdfDocRef = useRef<any>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  // Maintain clean blob URL for iframe embed (especially if url is data:)
  useEffect(() => {
    if (url.startsWith("data:")) {
      try {
        const commaIdx = url.indexOf(",");
        const rawData = url.slice(commaIdx + 1);
        const binaryStr = atob(rawData);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: "application/pdf" });
        const bUrl = URL.createObjectURL(blob);
        setEmbedBlobUrl(bUrl);
        return () => URL.revokeObjectURL(bUrl);
      } catch {
        setEmbedBlobUrl(url);
      }
    } else {
      setEmbedBlobUrl(url);
    }
  }, [url]);

  // Measure container width
  const updateContainerWidth = useCallback(() => {
    if (viewportRef.current) {
      setContainerWidth(viewportRef.current.clientWidth);
    }
  }, []);

  useEffect(() => {
    updateContainerWidth();
    window.addEventListener("resize", updateContainerWidth);
    return () => window.removeEventListener("resize", updateContainerWidth);
  }, [updateContainerWidth]);

  // Load PDF Document
  useEffect(() => {
    let isCancelled = false;
    setLoading(true);
    setError(null);
    setFallbackText(null);
    setCopied(false);
    setNumPages(0);
    setCurrentPage(1);
    pdfDocRef.current = null;

    const loadPdf = async () => {
      try {
        let loadingTask: any;

        if (url.startsWith("data:")) {
          const commaIdx = url.indexOf(",");
          const meta = url.slice(0, commaIdx);
          const rawData = url.slice(commaIdx + 1);
          let bytes: Uint8Array;

          if (meta.includes(";base64")) {
            const binaryStr = atob(rawData);
            bytes = new Uint8Array(binaryStr.length);
            for (let i = 0; i < binaryStr.length; i++) {
              bytes[i] = binaryStr.charCodeAt(i);
            }
          } else {
            const decoded = decodeURIComponent(rawData);
            bytes = new TextEncoder().encode(decoded);
          }

          loadingTask = pdfjsLib.getDocument({
            data: bytes,
            cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@" + pdfjsLib.version + "/cmaps/",
            cMapPacked: true
          });
        } else {
          loadingTask = pdfjsLib.getDocument({
            url,
            cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@" + pdfjsLib.version + "/cmaps/",
            cMapPacked: true
          });
        }

        const doc = await loadingTask.promise;
        if (isCancelled) return;

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoading(false);
      } catch (err: any) {
        console.warn("PDF engine encountered non-standard PDF binary:", err);

        // Check if the uploaded file is actually readable text saved as .pdf
        try {
          let textCandidate: string | null = null;
          if (url.startsWith("data:")) {
            const commaIdx = url.indexOf(",");
            const rawData = url.slice(commaIdx + 1);
            if (url.includes(";base64")) {
              textCandidate = atob(rawData);
            } else {
              textCandidate = decodeURIComponent(rawData);
            }
          } else if (url.startsWith("blob:") || url.startsWith("http")) {
            const res = await fetch(url);
            textCandidate = await res.text();
          }

          if (textCandidate && textCandidate.trim() && !textCandidate.startsWith("%PDF")) {
            const sample = textCandidate.slice(0, 500);
            const printableMatches = sample.match(/[\x20-\x7E\r\n\t\u0900-\u097F]/g) || [];
            if (printableMatches.length / sample.length > 0.8) {
              setFallbackText(textCandidate.trim());
              setLoading(false);
              return;
            }
          }
        } catch (fbErr) {
          console.warn("Could not extract fallback text:", fbErr);
        }

        if (!isCancelled) {
          setError(err?.message || "Could not render PDF document.");
          // Automatically fallback to browser embed in-box view
          setViewMode("embed");
          setLoading(false);
        }
      }
    };

    loadPdf();

    return () => {
      isCancelled = true;
    };
  }, [url]);

  // Jump to specific page via smooth scroll
  const scrollToPage = (pageNum: number) => {
    const clamped = Math.max(1, Math.min(pageNum, numPages));
    setCurrentPage(clamped);
    const targetEl = document.getElementById(`pdf-page-${clamped}`);
    if (targetEl && viewportRef.current) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleZoomIn = () => {
    setFitMode("manual");
    setScale((prev) => Math.min(Number((prev + 0.2).toFixed(1)), 3.0));
  };

  const handleZoomOut = () => {
    setFitMode("manual");
    setScale((prev) => Math.max(Number((prev - 0.2).toFixed(1)), 0.5));
  };

  const handleFitWidth = () => {
    setFitMode("fit-width");
    updateContainerWidth();
  };

  const handleOpenInNewTab = () => {
    if (url.startsWith("data:")) {
      try {
        const commaIdx = url.indexOf(",");
        const rawData = url.slice(commaIdx + 1);
        const binaryStr = atob(rawData);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: "application/pdf" });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, "_blank");
        return;
      } catch {
        // fallback
      }
    }
    window.open(url, "_blank");
  };

  if (loading && viewMode === "canvas") {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: height,
          background: "#0f172a",
          borderRadius: 8,
          color: "white",
          gap: 12,
          padding: 20
        }}
      >
        <Loader2 size={32} className="spin-animation" style={{ color: "var(--app-teal)" }} />
        <span style={{ fontSize: 13, fontWeight: 600 }}>Loading certified PDF document...</span>
        <span style={{ fontSize: 11, color: "#94a3b8" }}>Preparing multi-page continuous view</span>
        <button
          type="button"
          className="secondary-button small"
          onClick={() => setViewMode("embed")}
          style={{ marginTop: 8, fontSize: 11, background: "#1e293b", color: "#38bdf8", border: "1px solid #334155" }}
        >
          Open immediately in Browser Native View (In-Box)
        </button>
      </div>
    );
  }

  if (fallbackText) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          background: "#0b0f19",
          borderRadius: 8,
          border: "1px solid #1e293b",
          overflow: "hidden",
          width: "100%",
          position: "relative",
          boxShadow: "inset 0 2px 4px rgba(0, 0, 0, 0.4)",
          overscrollBehavior: "contain",
          touchAction: "pan-y"
        }}
      >
        {/* Header bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 14px",
            background: "#1e293b",
            borderBottom: "1px solid #334155",
            color: "#f1f5f9",
            fontSize: 12,
            gap: 8,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "var(--app-teal)",
                background: "rgba(13, 148, 136, 0.15)",
                padding: "2px 8px",
                borderRadius: 4
              }}
            >
              Chamber Legal Draft & Order
            </span>
            <span style={{ fontSize: 11, color: "#94a3b8" }}>{fileName}</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="secondary-button small"
              onClick={() => {
                navigator.clipboard.writeText(fallbackText);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              style={{ padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              {copied ? <Check size={12} style={{ color: "#16a34a" }} /> : <Copy size={12} />}
              <span>{copied ? "Copied!" : "Copy Text"}</span>
            </button>
            {onDownload && (
              <button
                type="button"
                className="primary-button small"
                onClick={onDownload}
                style={{ padding: "4px 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                <Download size={12} /> Download As-Is
              </button>
            )}
          </div>
        </div>

        {/* Legal Paper Viewer */}
        <div
          className="pdf-scroll-viewport"
          style={{
            height: height,
            overflowY: "auto",
            overscrollBehavior: "contain",
            WebkitOverflowScrolling: "touch",
            touchAction: "pan-y",
            padding: "24px 16px 40px",
            display: "flex",
            justifyContent: "center",
            background: "#080c14"
          }}
        >
          <div
            style={{
              background: "white",
              width: "min(680px, 100%)",
              minHeight: 480,
              padding: "40px 48px",
              borderRadius: 6,
              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
              color: "#0f172a",
              display: "flex",
              flexDirection: "column",
              gap: 20
            }}
          >
            {/* Practice Letterhead Seal */}
            <div style={{ textAlign: "center", borderBottom: "2px solid #0f172a", paddingBottom: 16 }}>
              <div
                style={{
                  fontSize: 11,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "#64748b",
                  fontWeight: 700
                }}
              >
                Kokane Associates · Advocates & Legal Consultants
              </div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#0f172a",
                  marginTop: 6,
                  fontFamily: '"Times New Roman", Times, Georgia, serif'
                }}
              >
                District & Sessions Court, Pune
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--app-teal)", marginTop: 4 }}>
                {fileName.replace(/\.pdf$/i, "")}
              </div>
            </div>

            {/* Document Content */}
            <div
              style={{
                fontFamily: '"Times New Roman", Times, Georgia, "Mangal", serif',
                fontSize: 15,
                lineHeight: 1.85,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                color: "#1e293b",
                padding: "8px 0"
              }}
            >
              {fallbackText}
            </div>

            {/* Chamber Verification Footer */}
            <div
              style={{
                marginTop: "auto",
                paddingTop: 20,
                borderTop: "1px dashed #cbd5e1",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 11,
                color: "#64748b"
              }}
            >
              <span>Verified Chamber Filing Record</span>
              <span>Adv. Mangesh Kokane & Associates</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && viewMode === "canvas") {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: height,
          background: "#0f172a",
          border: "1px solid #1e293b",
          borderRadius: 8,
          color: "#f1f5f9",
          gap: 12,
          padding: 24,
          textAlign: "center"
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 700, color: "#f87171" }}>Unable to render touch canvas directly</div>
        <p style={{ fontSize: 12, color: "#94a3b8", margin: 0, maxWidth: 460 }}>
          {error}. Switch to the Browser Native PDF viewer to view this document directly inside this box.
        </p>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <button
            type="button"
            className="primary-button small"
            onClick={() => setViewMode("embed")}
            style={{ background: "var(--app-teal)" }}
          >
            Open in Browser View (In-Box)
          </button>
          <button
            type="button"
            className="secondary-button small"
            onClick={handleOpenInNewTab}
          >
            Open in Tab
          </button>
          {onDownload && (
            <button type="button" className="secondary-button small" onClick={onDownload}>
              <Download size={13} /> Download File
            </button>
          )}
        </div>
      </div>
    );
  }

  const pagesArray = Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        background: "#0b0f19",
        borderRadius: 8,
        border: "1px solid #1e293b",
        overflow: "hidden",
        width: "100%",
        position: "relative",
        boxShadow: "inset 0 2px 4px rgba(0, 0, 0, 0.4)",
        overscrollBehavior: "contain",
        touchAction: "pan-y"
      }}
    >
      {/* PDF Sticky Navigation & Control Toolbar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          background: "#1e293b",
          borderBottom: "1px solid #334155",
          color: "#f1f5f9",
          fontSize: 12,
          gap: 8,
          flexWrap: "wrap",
          zIndex: 5,
          position: "sticky",
          top: 0
        }}
      >
        {/* Mode Switcher: Touch Canvas vs Browser Native (In-Box) */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              background: "#0f172a",
              borderRadius: 6,
              padding: "2px 3px",
              border: "1px solid #334155"
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode("canvas")}
              style={{
                background: viewMode === "canvas" ? "var(--app-teal)" : "transparent",
                color: viewMode === "canvas" ? "white" : "#94a3b8",
                border: 0,
                borderRadius: 4,
                padding: "3px 8px",
                fontSize: 10,
                fontWeight: 600,
                cursor: "pointer"
              }}
              title="Continuous touch-scroll multi-page view"
            >
              Touch View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("embed")}
              style={{
                background: viewMode === "embed" ? "var(--app-teal)" : "transparent",
                color: viewMode === "embed" ? "white" : "#94a3b8",
                border: 0,
                borderRadius: 4,
                padding: "3px 8px",
                fontSize: 10,
                fontWeight: 600,
                cursor: "pointer"
              }}
              title="Browser native PDF reader embedded directly in this box"
            >
              Browser View (In-Box)
            </button>
          </div>

          {viewMode === "canvas" && numPages > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 4, marginLeft: 4 }}>
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => scrollToPage(currentPage - 1)}
                style={{
                  background: currentPage <= 1 ? "transparent" : "#334155",
                  color: currentPage <= 1 ? "#64748b" : "white",
                  border: "1px solid #475569",
                  borderRadius: 4,
                  padding: "4px 7px",
                  display: "inline-flex",
                  alignItems: "center",
                  cursor: currentPage <= 1 ? "not-allowed" : "pointer"
                }}
                title="Previous page"
              >
                <ChevronLeft size={14} />
              </button>

              <span style={{ fontSize: 11, fontWeight: 600, color: "#cbd5e1", whiteSpace: "nowrap" }}>
                <strong style={{ color: "white" }}>{currentPage}</strong> / {numPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= numPages}
                onClick={() => scrollToPage(currentPage + 1)}
                style={{
                  background: currentPage >= numPages ? "transparent" : "#334155",
                  color: currentPage >= numPages ? "#64748b" : "white",
                  border: "1px solid #475569",
                  borderRadius: 4,
                  padding: "4px 7px",
                  display: "inline-flex",
                  alignItems: "center",
                  cursor: currentPage >= numPages ? "not-allowed" : "pointer"
                }}
                title="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Zoom & View Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {viewMode === "canvas" && (
            <>
              <button
                type="button"
                onClick={handleZoomOut}
                style={{
                  background: "#334155",
                  color: "white",
                  border: "1px solid #475569",
                  borderRadius: 4,
                  padding: "4px 7px",
                  display: "inline-flex",
                  alignItems: "center",
                  cursor: "pointer"
                }}
                title="Zoom out"
              >
                <ZoomOut size={13} />
              </button>

              <button
                type="button"
                onClick={handleFitWidth}
                style={{
                  background: fitMode === "fit-width" ? "var(--app-teal)" : "#334155",
                  color: "white",
                  border: "1px solid #475569",
                  borderRadius: 4,
                  padding: "4px 8px",
                  fontSize: 10,
                  fontWeight: 700,
                  cursor: "pointer"
                }}
                title="Fit to container width"
              >
                Fit Width
              </button>

              <button
                type="button"
                onClick={handleZoomIn}
                style={{
                  background: "#334155",
                  color: "white",
                  border: "1px solid #475569",
                  borderRadius: 4,
                  padding: "4px 7px",
                  display: "inline-flex",
                  alignItems: "center",
                  cursor: "pointer"
                }}
                title="Zoom in"
              >
                <ZoomIn size={13} />
              </button>
            </>
          )}

          {viewMode === "embed" && (
            <span style={{ fontSize: 11, color: "#94a3b8", display: "inline-flex", alignItems: "center", gap: 4 }}>
              Native PDF Embed (In-Box)
            </span>
          )}

          <button
            type="button"
            onClick={handleOpenInNewTab}
            style={{
              background: "#334155",
              color: "#38bdf8",
              border: "1px solid #475569",
              borderRadius: 4,
              padding: "4px 7px",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 10,
              fontWeight: 600,
              cursor: "pointer"
            }}
            title="Open in new window / Pop out"
          >
            <ExternalLink size={12} />
            <span>Open in Tab</span>
          </button>

          {onDownload && (
            <button
              type="button"
              onClick={onDownload}
              style={{
                background: "#047857",
                color: "white",
                border: "1px solid #059669",
                borderRadius: 4,
                padding: "4px 8px",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                fontSize: 10,
                fontWeight: 600,
                cursor: "pointer"
              }}
              title="Download original file"
            >
              <Download size={12} />
              <span>Download</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Document Body: Either Browser Native Embed or Touch Canvas */}
      {viewMode === "embed" ? (
        <div style={{ height: height, width: "100%", background: "#525659", position: "relative" }}>
          <iframe
            src={`${embedBlobUrl}#toolbar=1&navpanes=1`}
            title={fileName}
            style={{
              width: "100%",
              height: "100%",
              border: "none",
              display: "block"
            }}
          />
        </div>
      ) : (
        /* Multi-Page Continuous Native Touch-Scroll Viewport */
        <div
          ref={viewportRef}
          className="pdf-scroll-viewport"
          style={{
            height: height,
            overflowY: "auto",
            overflowX: "auto",
            overscrollBehavior: "contain",
            WebkitOverflowScrolling: "touch",
            touchAction: "pan-y",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
            padding: "16px 10px 32px",
            background: "#080c14"
          }}
        >
          {pagesArray.map((pageNum) => (
            <PdfPageItem
              key={pageNum}
              doc={pdfDocRef.current}
              pageNumber={pageNum}
              numPages={numPages}
              scale={scale}
              fitMode={fitMode}
              containerWidth={containerWidth}
              onVisible={setCurrentPage}
            />
          ))}
        </div>
      )}
    </div>
  );
}
