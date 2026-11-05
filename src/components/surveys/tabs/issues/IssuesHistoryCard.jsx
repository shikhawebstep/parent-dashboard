import React, { useState } from "react";
import { Eye, X, Clock, AlertTriangle, ShieldAlert, Flag, Paperclip, ExternalLink } from "lucide-react";

const getBadgeStyle = (status) => {
  const s = (status || "").toLowerCase();
  if (s === "resolved") {
    return "bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]";
  }
  if (s === "in progress") {
    return "bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD]";
  }
  // Default: Open
  return "bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]";
};

const IssuesHistoryCard = ({ issuesList = [], loading = false }) => {
  const [selectedIssue, setSelectedIssue] = useState(null);

  return (
    <>
      <div className="bg-white rounded-3xl p-6 border border-[#042C89]/10 shadow-xs">
        <div className="flex items-center justify-between mb-3 pb-3 border-b border-[#042C89]/10">
          <div>
            <h3 className="text-sm font-bold text-[#042C89]">Your reported issues</h3>
            <p className="text-[10px] text-[#797A88]">Track status &amp; view submitted messages</p>
          </div>
          {issuesList.length > 0 && (
            <span className="text-[11px] font-bold text-[#042C89] bg-[#F1F5F9] px-2.5 py-0.5 rounded-full">
              {issuesList.length} Total
            </span>
          )}
        </div>

        {loading && issuesList.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <div className="w-6 h-6 border-2 border-[#042C89] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-[#797A88]">Loading your issues...</p>
          </div>
        ) : issuesList.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <div className="w-10 h-10 rounded-full bg-[#F1F5F9] text-[#797A88] flex items-center justify-center mx-auto mb-2">
              <Clock size={18} />
            </div>
            <p className="text-xs font-bold text-[#042C89]">No issues reported yet</p>
            <p className="text-[11px] text-[#797A88] max-w-[220px] mx-auto">
              Any issues or feedback you submit will appear here with live resolution status.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#042C89]/10">
            {issuesList.map((iss) => {
              const status = iss.status || "Open";
              const isSafety = iss.isUrgent || /safety/i.test(iss.regarding || "");
              const isFlaggedHQ = Boolean(iss.flaggedToHQ);

              return (
                <div key={iss.id} className="py-3.5 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#475569] font-mono text-[10px] font-bold">
                        {iss.referenceNo || `REF-${iss.id}`}
                      </span>

                      {isSafety && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9px] font-extrabold uppercase tracking-wide flex items-center gap-1">
                          <ShieldAlert size={10} />
                          Urgent
                        </span>
                      )}

                      {isFlaggedHQ && (
                        <span
                          className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-extrabold uppercase tracking-wide flex items-center gap-1"
                          title="Open > 72 hours, escalated to HQ"
                        >
                          <Flag size={9} />
                          HQ Flagged (&gt;72h)
                        </span>
                      )}
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${getBadgeStyle(
                        status
                      )}`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {status}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-[#042C89] leading-snug">
                      {iss.subject || iss.regarding || iss.title}
                    </h4>
                    {iss.regarding && iss.subject && iss.regarding !== iss.subject && (
                      <p className="text-[10px] font-medium text-[#797A88]">
                        Category: <span className="text-[#042C89]">{iss.regarding}</span>
                      </p>
                    )}
                    {iss.childName && (
                      <p className="text-[10px] text-[#797A88] mt-0.5">
                        Child: <strong className="text-[#042C89]">{iss.childName}</strong>
                      </p>
                    )}
                    <p className="text-[11px] text-[#4B5563] mt-1 line-clamp-2">
                      {iss.message || iss.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-[#797A88] flex items-center gap-1">
                      <Clock size={11} />
                      {iss.formattedTime || iss.meta || "Logged recently"}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedIssue(iss)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00A6E3] hover:text-[#042C89] transition cursor-pointer"
                    >
                      <Eye size={12} />
                      <span>View full message</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* VIEW MESSAGE MODAL */}
      {selectedIssue && (
        <div className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-7 relative shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedIssue(null)}
              aria-label="Close"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-gray-200 text-[#042C89] flex items-center justify-center transition cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="pr-10">
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <span className="px-2.5 py-0.5 rounded-md bg-[#042C89]/10 text-[#042C89] font-mono text-xs font-bold">
                  {selectedIssue.referenceNo}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${getBadgeStyle(
                    selectedIssue.status
                  )}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {selectedIssue.status || "Open"}
                </span>
              </div>
              <h3 className="text-base font-bold text-[#042C89]">
                {selectedIssue.subject || selectedIssue.regarding || selectedIssue.title}
              </h3>
              <p className="text-[11px] text-[#797A88] mt-0.5">
                Submitted {selectedIssue.formattedTime || selectedIssue.meta}
              </p>
            </div>

            {selectedIssue.flaggedToHQ && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-900">
                <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                <span>
                  <strong>HQ Follow-Up Flag:</strong> This issue has been open over 72 hours and HQ has been alerted to review resolution.
                </span>
              </div>
            )}

            <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-[#E2E8F0] space-y-3">
              {selectedIssue.regarding && (
                <div className="text-xs">
                  <span className="text-[#797A88] block text-[10px] font-bold uppercase">Regarding / Category</span>
                  <span className="font-bold text-[#042C89]">{selectedIssue.regarding}</span>
                </div>
              )}

              {selectedIssue.childName && (
                <div className="text-xs">
                  <span className="text-[#797A88] block text-[10px] font-bold uppercase">Child</span>
                  <span className="font-bold text-[#042C89]">{selectedIssue.childName}</span>
                </div>
              )}

              <div className="text-xs">
                <span className="text-[#797A88] block text-[10px] font-bold uppercase mb-1">
                  Your Full Message
                </span>
                <p className="text-[#1E293B] leading-relaxed whitespace-pre-wrap text-xs bg-white p-3 rounded-xl border border-gray-100">
                  {selectedIssue.message || selectedIssue.description}
                </p>
              </div>

              {selectedIssue.screenshot && (
                <div className="text-xs">
                  <span className="text-[#797A88] block text-[10px] font-bold uppercase mb-1">
                    Attachment
                  </span>
                  <a
                    href={
                      typeof selectedIssue.screenshot === "string" && selectedIssue.screenshot.startsWith("http")
                        ? selectedIssue.screenshot
                        : `https://api.grabbite.com/${String(selectedIssue.screenshot).replace(/^\//, "")}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D9DEEF] text-[#00A6E3] hover:text-[#042C89] font-bold text-xs transition"
                  >
                    <Paperclip size={13} />
                    <span>View attachment</span>
                    <ExternalLink size={11} className="opacity-60" />
                  </a>
                </div>
              )}

              {selectedIssue.replyMethod && (
                <div className="text-xs">
                  <span className="text-[#797A88] block text-[10px] font-bold uppercase">Preferred Reply</span>
                  <span className="font-bold text-[#042C89]">{selectedIssue.replyMethod}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedIssue(null)}
                className="px-6 py-2.5 rounded-full bg-[#042C89] text-white font-bold text-xs hover:bg-[#032066] transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default IssuesHistoryCard;
