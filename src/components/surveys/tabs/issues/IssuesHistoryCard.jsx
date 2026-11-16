import React from "react";
import { Check } from "lucide-react";

const getStatusBadge = (status = "New") => {
  const s = String(status).toLowerCase();
  if (s === "resolved" || s === "closed") {
    return {
      dot: "bg-[#00D084]",
      badge: "bg-[#EDFDF5] text-[#00D084]",
      label: "Resolved"
    };
  }
  if (s === "in progress" || s === "inprogress" || s === "investigating") {
    return {
      dot: "bg-[#D97706]",
      badge: "bg-[#FFFBEB] text-[#D97706]",
      label: "In progress"
    };
  }
  // Default: New / Open
  return {
    dot: "bg-[#00A6E3]",
    badge: "bg-[#E6F4FB] text-[#042C89]",
    label: "New"
  };
};

const IssuesHistoryCard = ({ issuesList = [], loading = false }) => {
  const hasIssues = Array.isArray(issuesList) && issuesList.length > 0;

  return (
    <div className="bg-white rounded-3xl p-6 border border-[#042C89]/10 shadow-xs">
      <h3 className="text-[18px] sm:text-[20px] font-bold text-[#042C89] mb-4">
        Your issues
      </h3>

      {loading && !hasIssues ? (
        <div className="py-8 text-center space-y-2">
          <div className="w-5 h-5 border-2 border-[#042C89] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[#797A88]">Loading your issues...</p>
        </div>
      ) : hasIssues ? (
        <div className="divide-y divide-[#F1F5F9]">
          {issuesList.map((item, idx) => {
            const title = item.subject || item.title || item.regarding || "Issue";
            const category = item.category || item.regarding || "General";
            const dateStr = item.date || item.formattedTime || "Just now";
            const statusInfo = getStatusBadge(item.status || "New");

            return (
              <div key={item.id || idx} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-[13.5px] sm:text-[15px] font-bold text-[#042C89] leading-snug">
                    {title}
                  </h4>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-bold shrink-0 ${statusInfo.badge}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                    {statusInfo.label}
                  </span>
                </div>
                <p className="text-[11.5px] sm:text-[12px] text-[#797A88] font-normal mt-1">
                  {dateStr} · {category}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-8 px-4 text-center">
          <div className="w-10 h-10 rounded-full bg-[#042C89]/5 mx-auto flex items-center justify-center mb-2.5">
            <Check size={18} className="text-[#042C89]/40 stroke-[3]" />
          </div>
          <p className="text-[16px] font-bold text-[#042C89] mb-1">
            No issues reported yet
          </p>
          <p className="text-[14px] text-[#797A88] leading-relaxed max-w-xs mx-auto">
            When you report a problem, it will be listed here with live updates from our support team.
          </p>
        </div>
      )}
    </div>
  );
};

export default IssuesHistoryCard;
