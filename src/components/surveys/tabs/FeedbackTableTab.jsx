import React from "react";

const FeedbackTableTab = ({ feedbackList = [] }) => {
  if (!feedbackList || feedbackList.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-[#042C89]/10 p-12 text-center shadow-xs">
        <p className="text-[16px] font-bold text-[#042C89]">No feedback recorded yet</p>
        <p className="text-[13px] text-[#797A88] mt-1">When you leave feedback for a coach, venue, or class, it will appear here.</p>
      </div>
    );
  }

  return (
  <div className="bg-white rounded-3xl border border-[#042C89]/10 shadow-xs overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#F6F8FC] text-[12px] font-bold text-[#797A88]">
            <th className="px-6 py-4 font-bold">Date</th>
            <th className="px-4 py-4 font-bold">About</th>
            <th className="px-4 py-4 font-bold">Child · venue</th>
            <th className="px-4 py-4 font-bold">Your message</th>
            <th className="px-4 py-4 font-bold">Status</th>
            <th className="px-6 py-4"></th>
          </tr>
        </thead>
        <tbody>
          {feedbackList.map((item, idx) => {
            const isDone = item.status === "Thanks sent to coach" || item.status === "Resolved";
            const isLast = idx === feedbackList.length - 1;
            return (
              <tr
                key={item.id}
                className={`relative hover:bg-[#F6F8FC]/60 transition-colors ${
                  isLast
                    ? ""
                    : "after:content-[''] after:absolute after:left-6 after:right-6 after:bottom-0 after:h-px after:bg-[#042C89]/10"
                }`}
              >
                <td className="px-6 py-5 text-[14px] font-bold text-[#042C89] whitespace-nowrap">
                  {item.date}
                </td>
                <td className="px-4 py-5 text-[14px] font-bold text-[#042C89] whitespace-nowrap">
                  {item.about}
                </td>
                <td className="px-4 py-5 text-[14px] font-normal text-[#2B2D42] whitespace-nowrap">
                  {item.childVenue}
                </td>
                <td className="px-4 py-5 text-[14px] font-normal text-[#2B2D42] max-w-xs truncate">
                  {item.message}
                </td>
                <td className="px-4 py-5 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold ${
                      isDone ? "bg-[#E6FAF2] text-[#067A4B]" : "bg-[#FFF3DC] text-[#9A5B00]"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isDone ? "bg-[#00D084]" : "bg-[#F5A524]"}`} />
                    <span>{item.status}</span>
                  </span>
                </td>
                <td className="px-6 py-5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    className="text-[14px] font-bold text-[#00A6E3] hover:underline cursor-pointer"
                  >
                    View
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
  );
};

export default FeedbackTableTab;
