import React, { useState, useMemo } from "react";
import { X, Clock, Plus } from "lucide-react";
import { useProfile } from "../../../context/ProfileContext";

const topics = [
  'Coach',
  'Venue',
  'Timing',
  'Kit',
  'Booking',
  'Payments',
  'Samba Connect',
  'Other',
];

const getStatusBadge = (status = "") => {
  const s = String(status).toLowerCase();
  if (s.includes("thank") || s.includes("thanks sent")) {
    return {
      label: "Thanks sent",
      bg: "bg-[#E7FAF2]",
      text: "text-[#00A368]",
      dot: "bg-[#00D084]",
    };
  }
  if (s.includes("resolve") || s.includes("resolved") || s.includes("done")) {
    return {
      label: "Resolved",
      bg: "bg-[#E7FAF2]",
      text: "text-[#00A368]",
      dot: "bg-[#00D084]",
    };
  }
  if (s.includes("progress") || s.includes("review") || s.includes("open") || s.includes("pending")) {
    return {
      label: "In progress",
      bg: "bg-[#FEF3C7]",
      text: "text-[#D97706]",
      dot: "bg-[#F59E0B]",
    };
  }
  return {
    label: status || "Submitted",
    bg: "bg-[#EAF0F9]",
    text: "text-[#042C89]",
    dot: "bg-[#042C89]",
  };
};

const FeedbackTableTab = ({ feedbackList = [], onOpenFeedbackModal }) => {
  const { profile } = useProfile();
  const [selectedFeedback, setSelectedFeedback] = useState(null);

  const childrenOptions = useMemo(() => {
    const list = profile?.adminMeta?.students || profile?.students || [];
    let names = list.map((s) => {
      const name = s.studentFirstName || s.firstName || s.name || '';
      return name.trim();
    }).filter(Boolean);
    if (names.length === 0) {
      try {
        const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
        const pStudents = pData?.students || pData?.adminMeta?.students || [];
        names = pStudents.map((s) => (s.studentFirstName || s.firstName || s.name || "").trim()).filter(Boolean);
      } catch (_) {}
    }
    if (names.length > 0) return Array.from(new Set(names));
    return ['Vishal', 'Vikas'];
  }, [profile]);

  if (!feedbackList || feedbackList.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-[#042C89]/10 p-8 sm:p-12 text-center shadow-xs">
        <p className="text-[16px] font-bold text-[#042C89]">No feedback recorded yet</p>
        <p className="text-[13px] text-[#797A88] mt-1">When you leave feedback for a coach, venue, or class, it will appear here.</p>
        {onOpenFeedbackModal && (
          <button
            type="button"
            onClick={onOpenFeedbackModal}
            className="sm:hidden w-full min-h-[46px] rounded-full bg-[#00D084] hover:bg-[#00b572] text-[#042C89] font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer mt-6"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Give feedback</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table View (sm+) */}
      <div className="hidden sm:block bg-white rounded-3xl border border-[#042C89]/10 shadow-xs overflow-hidden">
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

      {/* Mobile Card View (< sm) */}
      <div className="sm:hidden space-y-3">
        {feedbackList.map((item, idx) => {
          const badge = getStatusBadge(item.status);
          const displayTitle = [
            item.about || item.topic,
            item.childVenue || (item.child ? `${item.child}${item.venue ? ` · ${item.venue}` : ""}` : "")
          ].filter(Boolean).join(" · ");

          return (
            <div
              key={item.id || idx}
              className="bg-white rounded-2xl p-4 border border-[#042C89]/10 shadow-xs space-y-2"
            >
              {/* Top row: Title and Status badge */}
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[13.5px] font-bold text-[#042C89] truncate">
                  {displayTitle}
                </h3>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${badge.bg} ${badge.text}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                  <span>{badge.label}</span>
                </span>
              </div>

              {/* Middle row: Message notes */}
              <p className="text-[13px] text-[#2B2D42] leading-snug font-normal line-clamp-2">
                {item.message}
              </p>

              {/* Bottom row: Date and View button */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[12px] text-[#797A88] font-medium">
                  {item.date}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFeedback(item)}
                  className="text-[13px] font-bold text-[#00A6E3] hover:underline cursor-pointer"
                >
                  View
                </button>
              </div>
            </div>
          );
        })}

        {/* Mobile Bottom Give Feedback Button */}
        {onOpenFeedbackModal && (
          <button
            type="button"
            onClick={onOpenFeedbackModal}
            className="w-full min-h-[46px] rounded-full bg-[#00D084] hover:bg-[#00b572] text-[#042C89] font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer mt-3"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Give feedback</span>
          </button>
        )}
      </div>

      {/* View Feedback Modal (matching Create Modal form style) */}
      {selectedFeedback && (() => {
        const isDone =
          selectedFeedback.status === "Thanks sent to coach" ||
          (selectedFeedback.status || "").toLowerCase() === "resolved";

        const isFix =
          selectedFeedback.type === 'fix' ||
          selectedFeedback.isUrgent === true ||
          selectedFeedback.isUrgent === 'true' ||
          selectedFeedback.rawItem?.isUrgent === true ||
          selectedFeedback.rawItem?.isUrgent === 'true' ||
          (selectedFeedback.about || '').toLowerCase().includes('fix') ||
          (selectedFeedback.message || '').toLowerCase().includes('broken') ||
          (selectedFeedback.message || '').toLowerCase().includes('repair');
        const selectedType = isFix ? 'fix' : 'good';

        const rawAbout = (selectedFeedback.about || selectedFeedback.category || selectedFeedback.rawItem?.category || '').toLowerCase();
        const selectedTopic =
          topics.find((t) => t.toLowerCase() === rawAbout) ||
          topics.find((t) => rawAbout.includes(t.toLowerCase())) ||
          topics.find((t) => (selectedFeedback.category || "").toLowerCase() === t.toLowerCase()) ||
          'Venue';

        const displayChildren = (() => {
          let list = [...childrenOptions];
          if (selectedFeedback?.child && !list.includes(selectedFeedback.child)) {
            list.unshift(selectedFeedback.child);
          }
          if (selectedFeedback?.childName && !list.includes(selectedFeedback.childName)) {
            list.unshift(selectedFeedback.childName);
          }
          if (list.length === 0) list = ["Vishal", "Vikas"];
          return list;
        })();

        const childStr = (
          selectedFeedback.child ||
          selectedFeedback.studentName ||
          selectedFeedback.childName ||
          selectedFeedback.childVenue ||
          selectedFeedback.rawItem?.childVenue ||
          selectedFeedback.rawItem?.childName ||
          ''
        ).toLowerCase();

        const matchedChildIndex = displayChildren.findIndex((c) =>
          childStr.includes(c.split(' · ')[0].trim().toLowerCase())
        );
        const activeChildIndex = matchedChildIndex !== -1 ? matchedChildIndex : 0;

        let venueName = selectedFeedback.venue || selectedFeedback.venueName || "";
        if (!venueName && selectedFeedback.childVenue) {
          if (selectedFeedback.childVenue.includes(" · ")) {
            venueName = selectedFeedback.childVenue.split(" · ")[1].trim();
          } else if (!displayChildren.some((c) => c.toLowerCase() === selectedFeedback.childVenue.toLowerCase())) {
            venueName = selectedFeedback.childVenue;
          }
        }

        return (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedFeedback(null);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#042C89]/40 backdrop-blur-xs p-0 sm:p-4 animate-fadeIn"
          >
            <div className="bg-white w-full sm:max-w-[480px] md:max-w-[500px] max-h-[92vh] sm:max-h-[90vh] overflow-y-auto no-scrollbar rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-7 shadow-2xl relative">
              {/* Mobile Drag Handle */}
              <div className="w-10 h-1 rounded-full bg-[#D1D5DB] mx-auto mb-3 sm:hidden" />

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedFeedback(null)}
                aria-label="Close"
                className="absolute top-5 right-5 sm:top-6 sm:right-6 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F1F4FB] hover:bg-[#E6EBF6] text-[#042C89] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={15} strokeWidth={2.5} />
              </button>

              {/* Header */}
              <div className="pb-3 mb-3.5 border-b border-[#042C89]/10 pr-10">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      isDone ? "bg-[#E6FAF2] text-[#067A4B]" : "bg-[#FFF3DC] text-[#9A5B00]"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isDone ? "bg-[#00D084]" : "bg-[#F5A524]"}`} />
                    <span>{selectedFeedback.status || "open"}</span>
                  </span>
                  <span className="text-[11px] sm:text-[12px] text-[#797A88] font-medium flex items-center gap-1">
                    <Clock size={12} />
                    Submitted on {selectedFeedback.date}
                  </span>
                </div>
                <h2 className="text-[18px] sm:text-[20px] font-recline font-bold text-[#042C89] leading-tight mb-0.5">
                  Feedback details
                </h2>
                <p className="text-[11px] sm:text-[12px] text-[#797A88] font-normal">
                  We read every message and reply within 2 working days.
                </p>
              </div>

              <div className="space-y-3.5 sm:space-y-4">
                {/* Section 1: Good or Fix */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-bold text-[#042C89] mb-1.5">
                    Is this about something good, or something we can fix?
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    {[
                      { key: 'good', label: 'Something good' },
                      { key: 'fix', label: 'Something to fix' },
                    ].map((o) => {
                      const isSelected = selectedType === o.key;
                      return (
                        <div
                          key={o.key}
                          className={`min-h-[40px] px-3 rounded-full text-[12px] sm:text-[13px] font-bold border flex items-center justify-center transition-all select-none ${
                            isSelected
                              ? 'bg-[#EAF3FA] border-[#042C89] text-[#042C89] shadow-xs'
                              : 'bg-white border-[#E2E8F0] text-[#042C89]/40 opacity-40 filter blur-[0.4px] pointer-events-none'
                          }`}
                        >
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#042C89] mr-1.5 inline-block shrink-0" />}
                          {o.label}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: What's it about? */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-bold text-[#042C89] mb-1.5">
                    What&apos;s it about?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {topics.map((t) => {
                      const isSelected = selectedTopic.toLowerCase() === t.toLowerCase();
                      return (
                        <div
                          key={t}
                          className={`min-h-[38px] px-2 rounded-full text-[12px] font-bold border flex items-center justify-center transition-all select-none ${
                            isSelected
                              ? 'bg-[#EAF3FA] border-[#042C89] text-[#042C89] shadow-xs'
                              : 'bg-white border-[#E2E8F0] text-[#042C89]/40 opacity-40 filter blur-[0.4px] pointer-events-none'
                          }`}
                        >
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#042C89] mr-1.5 inline-block shrink-0" />}
                          {t}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Section 3: Which child? */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-bold text-[#042C89] mb-1.5">
                    Which child?
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    {displayChildren.map((c, idx) => {
                      const isSelected = idx === activeChildIndex;
                      return (
                        <div
                          key={c}
                          className={`min-h-[40px] px-3 rounded-full text-[12px] sm:text-[13px] font-bold border flex items-center justify-center transition-all select-none truncate ${
                            isSelected
                              ? 'bg-[#EAF3FA] border-[#042C89] text-[#042C89] shadow-xs'
                              : 'bg-white border-[#E2E8F0] text-[#042C89]/40 opacity-40 filter blur-[0.4px] pointer-events-none'
                          }`}
                        >
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#042C89] mr-1.5 inline-block shrink-0" />}
                          {c}
                        </div>
                      );
                    })}
                  </div>
                  {venueName && (
                    <p className="text-[11px] text-[#797A88] mt-1.5 font-medium">
                      Venue: <span className="font-bold text-[#042C89]">{venueName}</span>
                    </p>
                  )}
                </div>

                {/* Section 4: Your message */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-bold text-[#042C89] mb-1.5">
                    Your message
                  </label>
                  <div className="w-full p-3 sm:p-3.5 rounded-2xl border-[1.5px] border-[#042C89] bg-[#F8FAFC] text-[12.5px] sm:text-[13px] font-normal text-[#2B2D42] leading-relaxed whitespace-pre-wrap min-h-[90px] select-text cursor-default">
                    {selectedFeedback.message || "No message recorded"}
                  </div>
                </div>

                {/* Close Button (No submit button, just view) */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedFeedback(null)}
                    className="w-full min-h-[46px] px-6 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[13px] sm:text-[14px] font-bold flex items-center justify-center transition-all cursor-pointer shadow-xs"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
};

export default FeedbackTableTab;
