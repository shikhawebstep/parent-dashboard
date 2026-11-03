import React from "react";

const IssuesHistoryCard = ({ issuesList = [] }) => (
  <div className="bg-white rounded-3xl p-6 border border-[#042C89]/10 shadow-xs">
    <h3 className="text-sm font-bold text-[#042C89] mb-2">Your issues</h3>

    {issuesList.length === 0 ? (
      <p className="text-xs text-[#797A88] py-3">No open or resolved issues.</p>
    ) : (
      <div className="divide-y divide-[#042C89]/10">
        {issuesList.map((iss) => (
          <div key={iss.id} className="py-3.5 last:pb-0 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-[#042C89] truncate">{iss.title}</h4>
              <p className="text-[10px] text-[#797A88] mt-0.5">{iss.meta}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${iss.badgeColor}`}
            >
              <span className="w-1 h-1 rounded-full bg-current" />
              {iss.badge}
            </span>
          </div>
        ))}
      </div>
    )}
  </div>
);

export default IssuesHistoryCard;
