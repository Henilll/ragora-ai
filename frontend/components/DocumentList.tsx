"use client";

import { FileText, FileCode2, File, RotateCcw, Trash2 } from "lucide-react";

function fileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "md") return FileCode2;
  if (ext === "txt" || ext === "docx") return File;
  return FileText;
}
import type { DocumentItem } from "@/lib/api";

type Props = {
  documents: DocumentItem[];
  onDelete: (documentId: string) => Promise<void>;
  onRetry?: (documentId: string) => Promise<void>;
};

export function DocumentList({ documents, onDelete, onRetry }: Props) {
  const readyCount = documents.filter((document) => (document.status ?? "ready") === "ready").length;

  return (
    <div style={{ marginTop: "0.75rem" }}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p style={{ fontSize: "0.6875rem", fontWeight: 600, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Sources
        </p>
        {documents.length > 0 && (
          <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-2 py-0.5 text-[11px] font-semibold text-[#3a3a37]">
            {readyCount}/{documents.length} ready
          </span>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
        {documents.length === 0 ? (
          <p style={{ fontSize: "0.8125rem", color: "var(--text-tertiary)", padding: "0.5rem 0" }}>No sources yet. Upload a PDF, TXT, Markdown or DOCX file.</p>
        ) : (
          documents.map((document) => (
            <div
              key={document.id}
              className="rounded-2xl border border-[#e6e6e3] bg-[#f4f4f2]"
              style={{ padding: "0.625rem 0.75rem", display: "flex", alignItems: "center", gap: "0.625rem" }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: "var(--accent-dim)",
                  border: "1px solid rgba(35,40,35,0.25)",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                {(() => { const Icon = fileIcon(document.file_name); return <Icon size={13} style={{ color: "var(--accent-light)" }} />; })()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    fontSize: "0.8125rem",
                    color: "var(--text-primary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontWeight: 500,
                  }}
                  title={document.file_name}
                >
                  {document.file_name}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      document.status === "failed"
                        ? "bg-rose-400"
                        : document.status === "processing"
                          ? "bg-amber-300"
                          : "bg-[#137333]"
                    }`}
                  />
                  <p style={{ fontSize: "0.6875rem", color: "var(--text-tertiary)" }}>
                    {document.status === "processing" ? "Processing" : document.status === "failed" ? "Failed" : `${document.chunk_count} chunks`}
                  </p>
                </div>
                {document.status === "failed" && document.last_error ? (
                  <p
                    style={{ fontSize: "0.6875rem", color: "#B3261E", marginTop: "0.25rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    title={document.last_error}
                  >
                    {document.last_error}
                  </p>
                ) : null}
                {document.status === "ready" && (document.total_pages ?? 0) > 0 && (document.extracted_pages ?? 0) < (document.total_pages ?? 0) ? (
                  <p
                    style={{ fontSize: "0.6875rem", color: "#8A5E0B", marginTop: "0.25rem" }}
                    title="Some pages had no extractable text - they were probably scanned images. OCR is not supported yet."
                  >
                    Only {document.extracted_pages} of {document.total_pages} pages had extractable text
                  </p>
                ) : null}
              </div>
              {(document.status === "processing" || document.status === "failed") && onRetry && (
                <button
                  type="button"
                  onClick={() => void onRetry(document.id)}
                  aria-label={`Retry embedding ${document.file_name}`}
                  title="Retry embedding"
                  style={{
                    width: 28,
                    height: 28,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: 6,
                    border: "none",
                    background: "transparent",
                    color: "var(--text-tertiary)",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = "rgba(35,40,35,0.08)";
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--accent-light)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                    (e.currentTarget as HTMLButtonElement).style.color = "var(--text-tertiary)";
                  }}
                >
                  <RotateCcw size={13} />
                </button>
              )}
              <button
                type="button"
                onClick={() => { if (window.confirm(`Delete "${document.file_name}"? It will stop answering from this source.`)) void onDelete(document.id); }}
                aria-label={`Delete ${document.file_name}`}
                style={{
                  width: 28,
                  height: 28,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: 6,
                  border: "none",
                  background: "transparent",
                  color: "var(--text-tertiary)",
                  cursor: "pointer",
                  transition: "background 0.15s, color 0.15s",
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(248,113,113,0.12)";
                  (e.currentTarget as HTMLButtonElement).style.color = "#DC2626";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--text-tertiary)";
                }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
