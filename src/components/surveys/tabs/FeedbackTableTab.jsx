import React, { useState, useMemo } from "react";
import { X, Clock, MapPin, User, MessageSquare } from "lucide-react";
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

const FeedbackTableTab = ({ feedbackList = [] }) => {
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#042C89]/40 backdrop-blur-xs p-4 animate-fadeIn"
          >
            <div className="bg-white w-full max-w-[680px] max-h-[95vh] overflow-y-auto no-scrollbar rounded-[28px] p-6 sm:p-9 shadow-2xl relative">
              {/* Close Button */}
              <button
                onClick={() => setSelectedFeedback(null)}
                aria-label="Close"
                className="absolute top-8 right-8 w-10 h-10 rounded-full bg-[#F1F4FB] hover:bg-[#E6EBF6] text-[#042C89] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} strokeWidth={2.5} />
              </button>

              {/* Header */}
              <div className="pb-4 mb-4 border-b border-[#042C89]/10 pr-14">
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                      isDone ? "bg-[#E6FAF2] text-[#067A4B]" : "bg-[#FFF3DC] text-[#9A5B00]"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isDone ? "bg-[#00D084]" : "bg-[#F5A524]"}`} />
                    <span>{selectedFeedback.status || "open"}</span>
                  </span>
                  <span className="text-[12px] text-[#797A88] font-medium flex items-center gap-1">
                    <Clock size={12} />
                    Submitted on {selectedFeedback.date}
                  </span>
                </div>
                <h2 className="text-[26px] font-poppins font-bold text-[#042C89] leading-tight mb-1">
                  Give feedback
                </h2>
                <p className="text-[13px] text-[#797A88] font-normal">
                  We read every message and reply within 2 working days.
                </p>
              </div>

              <div className="space-y-5">
                {/* Section 1: Good or Fix */}
                <div>
                  <label className="block text-[14px] font-bold text-[#042C89] mb-2">
                    Is this about something good, or something we can fix?
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { key: 'good', label: 'Something good' },
                      { key: 'fix', label: 'Something to fix' },
                    ].map((o) => {
                      const isSelected = selectedType === o.key;
                      return (
                        <div
                          key={o.key}
                          style={!isSelected ? { filter: "blur(0.6px)" } : {}}
                          className={`min-h-[54px] px-4 rounded-2xl text-[14px] font-bold border-[1.5px] flex items-center justify-center transition-all select-none ${
                            isSelected
                              ? 'bg-[#E6F4FC] border-[#042C89] text-[#042C89] shadow-xs'
                              : 'bg-[#F8FAFC] border-slate-200 text-slate-400 opacity-40 filter blur-[0.6px] pointer-events-none'
                          }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-[#042C89] mr-2 inline-block shrink-0" />}
                          {o.label}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: What's it about? */}
                <div>
                  <label className="block text-[14px] font-bold text-[#042C89] mb-2">
                    What&apos;s it about?
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {topics.map((t) => {
                      const isSelected = selectedTopic.toLowerCase() === t.toLowerCase();
                      return (
                        <div
                          key={t}
                          style={!isSelected ? { filter: "blur(0.6px)" } : {}}
                          className={`min-h-[46px] px-3 rounded-full text-[13px] font-bold border-[1.5px] flex items-center justify-center transition-all select-none ${
                            isSelected
                              ? 'bg-[#E6F4FC] border-[#042C89] text-[#042C89] shadow-xs'
                              : 'bg-[#F8FAFC] border-slate-200 text-slate-400 opacity-40 filter blur-[0.6px] pointer-events-none'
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
                  <label className="block text-[14px] font-bold text-[#042C89] mb-2">
                    Which child?
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {displayChildren.map((c, idx) => {
                      const isSelected = idx === activeChildIndex;
                      return (
                        <div
                          key={c}
                          style={!isSelected ? { filter: "blur(0.6px)" } : {}}
                          className={`min-h-[54px] px-4 rounded-2xl text-[14px] font-bold border-[1.5px] flex items-center justify-center transition-all select-none ${
                            isSelected
                              ? 'bg-[#E6F4FC] border-[#042C89] text-[#042C89] shadow-xs'
                              : 'bg-[#F8FAFC] border-slate-200 text-slate-400 opacity-40 filter blur-[0.6px] pointer-events-none'
                          }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-[#042C89] mr-2 inline-block shrink-0" />}
                          {c}
                        </div>
                      );
                    })}
                  </div>
                  {venueName && (
                    <p className="text-[12px] text-[#797A88] mt-2 font-medium">
                      Venue: <span className="font-bold text-[#042C89]">{venueName}</span>
                    </p>
                  )}
                </div>

                {/* Section 4: Your message */}
                <div>
                  <label className="block text-[14px] font-bold text-[#042C89] mb-2">
                    Your message
                  </label>
                  <div className="w-full p-4 rounded-2xl border-[1.5px] border-[#042C89] bg-[#F8FAFC] text-[14px] font-normal text-[#2B2D42] leading-relaxed whitespace-pre-wrap min-h-[110px] select-text cursor-default">
                    {selectedFeedback.message || "No message recorded"}
                  </div>
                </div>

                {/* Close Button (No submit button, just view) */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedFeedback(null)}
                    className="w-full min-h-[56px] px-6 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[15px] font-bold flex items-center justify-center transition-all cursor-pointer shadow-xs"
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
