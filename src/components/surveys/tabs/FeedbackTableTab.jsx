import React, { useState } from "react";
import { X, Clock, MapPin, User, MessageSquare } from "lucide-react";

const FeedbackTableTab = ({ feedbackList = [] }) => {
  const [selectedFeedback, setSelectedFeedback] = useState(null);

  if (!feedbackList || feedbackList.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-[#042C89]/10 p-12 text-center shadow-xs">
        <p className="text-[16px] font-bold text-[#042C89]">No feedback recorded yet</p>
        <p className="text-[13px] text-[#797A88] mt-1">When you leave feedback for a coach, venue, or class, it will appear here.</p>
      </div>
    );
  }

  return (
    <>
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
                const isDone = item.status === "Thanks sent to coach" || (item.status || "").toLowerCase() === "resolved";
                const isLast = idx === feedbackList.length - 1;
                return (
                  <tr
                    key={item.id || idx}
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
                      {item.childVenue || "-"}
                    </td>
                    <td className="px-4 py-5 text-[14px] font-normal text-[#2B2D42] max-w-xs truncate" title={item.message}>
                      {item.message}
                    </td>
                    <td className="px-4 py-5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold ${
                          isDone ? "bg-[#E6FAF2] text-[#067A4B]" : "bg-[#FFF3DC] text-[#9A5B00]"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isDone ? "bg-[#00D084]" : "bg-[#F5A524]"}`} />
                        <span>{item.status || "Submitted"}</span>
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedFeedback(item)}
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

      {/* View Feedback Modal */}
      {selectedFeedback && (
        <div className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-7 relative shadow-2xl space-y-4">
            <button
              onClick={() => setSelectedFeedback(null)}
              aria-label="Close"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-gray-200 text-[#042C89] flex items-center justify-center transition cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="pr-10">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E6FAF2] text-[#067A4B] inline-block mb-1.5">
                {selectedFeedback.status || "Submitted"}
              </span>
              <h3 className="text-base font-bold text-[#042C89]">
                Feedback: {selectedFeedback.about}
              </h3>
              <p className="text-[11px] text-[#797A88] mt-0.5 flex items-center gap-1">
                <Clock size={12} />
                Submitted on {selectedFeedback.date}
              </p>
            </div>

            <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-[#E2E8F0] space-y-3">
              {selectedFeedback.childVenue && (
                <div className="text-xs">
                  <span className="text-[#797A88] block text-[10px] font-bold uppercase mb-0.5">
                    Child &amp; Venue
                  </span>
                  <span className="font-bold text-[#042C89]">{selectedFeedback.childVenue}</span>
                </div>
              )}

              <div className="text-xs">
                <span className="text-[#797A88] block text-[10px] font-bold uppercase mb-1">
                  Message
                </span>
                <p className="text-[#1E293B] leading-relaxed whitespace-pre-wrap text-xs bg-white p-3 rounded-xl border border-gray-100">
                  {selectedFeedback.message}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedFeedback(null)}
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

export default FeedbackTableTab;
