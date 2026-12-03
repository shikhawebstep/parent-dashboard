import React, { useEffect, useState } from "react";
import { X, Check, Info, AlertCircle, RefreshCw } from "lucide-react";

const BASE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) ||
  "https://api.grabbite.com"
).replace(/\/+$/, "");

const LEGAL_DOC_CACHE = new Map();

const DOC_META = {
  "terms-and-conditions": {
    title: "Terms & Conditions",
    subtitle: "The agreement between you and Samba when you join a class, waiting list, trial, membership, or camp.",
  },
  "privacy-policy": {
    title: "Privacy Policy",
    subtitle: "How Samba Soccer Schools collects, uses, stores, and protects personal data.",
  },
};

const BADGE_CLASSES = [
  "bg-[#0DD180] text-[#042C89]",
  "bg-[#00A6E3] text-white",
  "bg-[#FFDE14] text-[#042C89]",
  "bg-[#042C89] text-white",
];

function extractLegalData(result) {
  if (!result) return null;
  if (result.data) return result.data;
  if (result.sections) return result;
  return null;
}

function ModalBlock({ block }) {
  if (!block) return null;
  const blockType = block.type || block.t;

  if (blockType === "paragraph" || blockType === "p") {
    return (
      <p className="poppins mb-3 text-[13.5px] sm:text-[14.5px] leading-[1.65] text-[#34353B]">
        {block.text}
      </p>
    );
  }

  if (blockType === "callout" || blockType === "note") {
    return (
      <div className="poppins my-3 flex items-start gap-2.5 rounded-2xl bg-[#FFF4E0] px-4 py-3 text-[13px] sm:text-[13.5px] font-semibold leading-[1.55] text-[#9A5B00]">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>{block.text}</p>
      </div>
    );
  }

  if (blockType === "list" || blockType === "ul") {
    return (
      <ul className="mb-3 space-y-2">
        {(block.items || []).map((item, idx) => (
          <li
            key={idx}
            className="poppins flex items-start gap-2.5 text-[13.5px] sm:text-[14.5px] leading-[1.6] text-[#34353B]"
          >
            <span className="mt-[8px] h-[6px] w-[6px] shrink-0 rounded-full bg-[#0DD180]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (blockType === "table") {
    const headers = block.headers || [];
    const rows = block.rows || [];
    return (
      <div className="my-3 rounded-2xl border border-[#E1E6F0] px-4 py-1">
        {headers.length > 0 && (
          <div className="poppins hidden sm:grid grid-cols-[170px_1fr] gap-4 border-b border-[#E1E6F0] py-2.5 text-[11.5px] font-bold uppercase tracking-wider text-[#00A6E3]">
            {headers.map((header, i) => (
              <span key={i}>{header}</span>
            ))}
          </div>
        )}
        {rows.map((row, i) => {
          const label = Array.isArray(row) ? row[0] : row?.label;
          const value = Array.isArray(row) ? row[1] : row?.value;
          return (
            <div
              key={i}
              className={`poppins grid grid-cols-1 gap-1 py-3 sm:grid-cols-[170px_1fr] sm:gap-4 ${
                i !== rows.length - 1 ? "border-b border-[#E1E6F0]" : ""
              }`}
            >
              <span className="text-[13px] font-bold text-[#042C89]">{label}</span>
              <span className="text-[13.5px] leading-[1.55] text-[#34353B]">{value}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return null;
}

function ModalSkeleton() {
  return (
    <div className="animate-pulse space-y-5 py-2">
      <div className="rounded-2xl bg-[#F2F5FB] p-4 space-y-2.5">
        <div className="h-4 w-28 rounded bg-[#E1E6F0]" />
        <div className="h-3.5 w-5/6 rounded bg-[#E1E6F0]" />
        <div className="h-3.5 w-3/4 rounded bg-[#E1E6F0]" />
      </div>
      {[1, 2, 3].map((item) => (
        <div key={item} className="space-y-2.5 border-t border-[#E6EAF3] pt-4">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-full bg-[#E1E6F0]" />
            <div className="h-4 w-44 rounded bg-[#E1E6F0]" />
          </div>
          <div className="h-3.5 w-full rounded bg-[#E1E6F0]" />
          <div className="h-3.5 w-11/12 rounded bg-[#E1E6F0]" />
        </div>
      ))}
    </div>
  );
}

/**
 * Reusable modal popup for displaying legal documents (Terms & Conditions, Privacy Policy)
 * inside the Parent Portal without redirecting away from the active page or modal.
 */
export function LegalDocumentModal({
  isOpen,
  slug = "terms-and-conditions",
  onClose,
  onAgree,
}) {
  const [pageData, setPageData] = useState(() => LEGAL_DOC_CACHE.get(slug) || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !slug) return undefined;

    const cached = LEGAL_DOC_CACHE.get(slug);
    if (cached && reloadTick === 0) {
      setPageData(cached);
      setLoading(false);
      setError(null);
      return undefined;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);
    setPageData(null);

    fetch(`${BASE_URL}/api/open/legal-pages/${slug}`, {
      method: "GET",
      redirect: "follow",
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to fetch legal page (${slug}): ${response.status} ${response.statusText}`);
        }
        return response.json();
      })
      .then((result) => {
        if (!isMounted) return;
        const data = extractLegalData(result);
        if (data) {
          LEGAL_DOC_CACHE.set(slug, data);
        }
        setPageData(data);
        setLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Unable to load this document right now.");
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, slug, reloadTick]);

  if (!isOpen) return null;

  const fallbackMeta = DOC_META[slug] || {
    title: "Legal Document",
    subtitle: "",
  };

  const title =
    pageData?.title && pageData?.highlightTitle
      ? `${pageData.title} ${pageData.highlightTitle}`.replace(/\.$/, "").trim()
      : fallbackMeta.title;
  const subtitle = pageData?.subtitle || fallbackMeta.subtitle;
  const sections = pageData?.sections || [];
  const summaryBox = pageData?.summaryBox;
  const lastUpdated = pageData?.lastUpdatedText || "";

  const handleAgree = () => {
    onAgree?.();
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal card */}
      <div className="relative z-10 bg-white rounded-[26px] max-w-[680px] w-full max-h-[88vh] flex flex-col shadow-2xl border border-[#E1E6F0] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-[#E6EAF3] bg-[#F6F8FC] shrink-0">
          <div>
            <span className="poppins inline-block text-[11px] font-bold uppercase tracking-wider text-[#00A6E3] mb-1">
              {pageData?.eyebrow || "LEGAL DOCUMENT"}
              {lastUpdated ? ` · ${lastUpdated}` : ""}
            </span>
            <h2
              id="legal-modal-title"
              className="poppins text-[20px] sm:text-[23px] font-bold text-[#042C89] leading-tight"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="poppins text-[12.5px] sm:text-[13.5px] text-[#64748B] mt-1 leading-snug">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="w-9 h-9 rounded-full bg-white border border-[#E1E6F0] hover:bg-[#EEF1F8] text-[#042C89] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-5 flex-1">
          {loading && <ModalSkeleton />}

          {!loading && error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 text-rose-800">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
                <div className="space-y-2">
                  <p className="poppins font-bold text-[14px]">
                    Unable to load {fallbackMeta.title} right now.
                  </p>
                  <p className="poppins text-[13px] text-rose-700">{error}</p>
                  <button
                    type="button"
                    onClick={() => setReloadTick((n) => n + 1)}
                    className="poppins inline-flex items-center gap-1.5 text-[13px] font-bold text-[#042C89] hover:underline cursor-pointer pt-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Try again
                  </button>
                </div>
              </div>
            </div>
          )}

          {!loading && !error && summaryBox && (
            <div className="rounded-2xl bg-[#E8F8F1] p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0DD180] text-[#042C89]">
                  <Info className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="poppins text-[15px] sm:text-[16px] font-bold text-[#042C89]">
                    {summaryBox.badge || "In short"}
                  </h3>
                  <p className="poppins text-[12.5px] sm:text-[13px] text-[#34353B] mt-0.5">
                    {summaryBox.title || "The key points, in plain English."}
                  </p>
                </div>
              </div>

              {summaryBox.bullets?.length > 0 && (
                <ul className="mt-3.5 space-y-2 sm:pl-11">
                  {summaryBox.bullets.map((bullet, idx) => (
                    <li
                      key={idx}
                      className="poppins flex items-start gap-2.5 text-[13px] sm:text-[13.5px] font-medium leading-[1.5] text-[#042C89]"
                    >
                      <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#067A4B] stroke-[3]" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {!loading && !error && sections.length > 0 && (
            <div className="space-y-5">
              {sections.map((section, idx) => {
                const num = section.number || section.num || idx + 1;
                return (
                  <article
                    key={section.id || idx}
                    className={idx > 0 ? "border-t border-[#E6EAF3] pt-5" : ""}
                  >
                    <div className="mb-3 flex items-center gap-3">
                      <span
                        className={`poppins flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                          BADGE_CLASSES[idx % BADGE_CLASSES.length]
                        }`}
                      >
                        {num}
                      </span>
                      <h3 className="poppins text-[16px] sm:text-[17px] font-bold text-[#042C89] leading-snug">
                        {section.title}
                      </h3>
                    </div>

                    {(section.blocks || []).map((block, bIdx) => (
                      <ModalBlock key={bIdx} block={block} />
                    ))}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E6EAF3] bg-white flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="poppins px-5 py-2.5 rounded-full border border-[#C9D3F0] text-[#042C89] hover:bg-[#F6F8FC] font-bold text-[14px] transition-colors cursor-pointer"
          >
            Close
          </button>
          {onAgree && (
            <button
              type="button"
              onClick={handleAgree}
              className="poppins px-6 py-2.5 rounded-full bg-[#0DD180] hover:bg-[#0bbb71] text-[#042C89] font-bold text-[14px] transition-colors cursor-pointer active:scale-[0.98]"
            >
              I agree
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default LegalDocumentModal;
