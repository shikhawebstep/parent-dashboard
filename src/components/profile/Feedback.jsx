import React, { useEffect, useState } from 'react';
import { Plus } from "lucide-react";
import AddFeedbackModal from '../modals/AddFeedbackModal';
import Loader from '../Loader';
import { useFeedback } from '../../context/FeedbackContext';

// ── helpers ────────────────────────────────────────────────────────────────

const renderValue = (val, fallback = "-") => {
  if (val === null || val === undefined || val === "") return fallback;
  return val;
};

const renderAgentName = (agents) => {
  if (!Array.isArray(agents) || agents.length === 0) {
    return "Not Assigned Yet";
  }

  const { firstName, lastName } = agents[0];

  if (!firstName) return "Not Assigned Yet";

  return [firstName, lastName].filter(Boolean).join(" ");
};

const safeVenueName = (item) =>
  renderValue(
    item?.venue?.name ||
      item?.venueName ||
      item?.venue?.area ||
      item?.holidayVenue?.name ||
      item?.holidayVenue?.area ||
      item?.booking?.venue?.name ||
      item?.address ||
      item?.oneToOneBooking?.address ||
      item?.birthdayPartyBooking?.address
  );

const safeStatus = (status) => {
  if (!status) return "-";
  return String(status).replace(/_/g, " ");
};

const formatDate = (dateString, withTime = false) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "-";
  const options = { year: "numeric", month: "short", day: "2-digit" };
  if (withTime) {
    return (
      date.toLocaleDateString("en-US", options) +
      ", " +
      date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
    );
  }
  return date.toLocaleDateString("en-US", options);
};

// Safely build "ClassName (level) (startTime - endTime)" or "-"
const safeClassDetails = (item) => {
  const schedule =
    item?.holidayClassSchedule ||
    item?.holidayClassSchedules ||
    item?.classSchedule ||
    item?.booking?.classSchedule;
  if (!schedule) return "-";

  const rawName = renderValue(schedule?.className, "");
  const levelName = schedule?.level?.name || schedule?.level || "";
  const name = levelName ? (rawName ? `${rawName} (${levelName})` : `(${levelName})`) : rawName;

  const start = renderValue(schedule?.startTime, "");
  const end = renderValue(schedule?.endTime, "");
  if (!name && !start && !end) return "-";

  const timeRange = start && end ? ` (${start} - ${end})` : "";
  return `${name}${timeRange}`.trim() || "-";
};

// ── component ──────────────────────────────────────────────────────────────

const Feedback = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [openResolve, setOpenResolve] = useState(false);
  const [resolveData, setResolveData] = useState({});

  const { feedback, fetchFeedbackData, loading } = useFeedback();

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    fetchFeedbackData();
  }, [fetchFeedbackData]);

  const safeFeedback = Array.isArray(feedback) ? feedback : [];

  const totalPages = Math.max(1, Math.ceil(safeFeedback.length / itemsPerPage));

  const currentItems = safeFeedback.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleResolve = (item) => {
    setOpenResolve(true);
    setResolveData(item || {});
  };

  if (loading) return <Loader />;

  return (
    <>
      {/* ── List View ── */}
      <div className={`p-3.5 sm:p-4 lg:p-0 ${openResolve ? "hidden" : "block"}`}>
        {/* Desktop Top Button */}
        <div className="hidden md:flex justify-end md:justify-between items-center mb-4 md:mb-6 lg:absolute md:top-10 md:right-5">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1 px-3 sm:px-4 py-2 sm:py-2.5 font-semibold rounded-[12px] text-[14px] sm:text-[16px] md:text-[18px] bg-[#0DD180] text-white hover:bg-[#0bb36d] transition-colors cursor-pointer"
          >
            <Plus size={17} /> Add Feedback
          </button>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-auto rounded-[30px] border border-[#EFEEF2] bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-[#F5F5F5] text-left">
              <tr className="font-semibold text-[#717073]">
                <th className="p-4 text-sm font-semibold text-[#717073] gilory">Date submitted</th>
                <th className="p-4 text-sm font-semibold text-[#717073] gilory whitespace-nowrap">Type of feedback</th>
                <th className="p-4 text-sm font-semibold text-[#717073] gilory">Venue / Address</th>
                <th className="p-4 text-sm font-semibold text-[#717073] gilory">Category</th>
                <th className="p-4 text-sm font-semibold text-[#717073] gilory md:w-[25%]">Notes</th>
                <th className="p-6 text-sm font-semibold text-[#717073] gilory"></th>
                <th className="p-6 text-sm font-semibold text-[#717073] gilory"></th>
                <th className="p-6 text-sm font-semibold text-[#717073] gilory"></th>
              </tr>
            </thead>
            <tbody>
              {safeFeedback.length === 0 && (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-gray-500 font-medium gilory">
                    No feedback found.
                  </td>
                </tr>
              )}
              {currentItems.map((item, idx) => (
                <tr
                  key={item?.id ?? idx}
                  className="border-t font-semibold text-[#282829] border-[#EFEEF2] hover:bg-gray-50"
                >
                  <td className="p-4 text-sm text-[#282829] font-medium gilory">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      {formatDate(item?.createdAt)}
                    </div>
                  </td>
                  <td className="p-4 text-sm text-[#282829] font-medium gilory capitalize">
                    {renderValue(item?.feedbackType || item?.category || item?.regarding)}
                  </td>
                  <td className="p-4 text-sm text-[#282829] font-medium gilory capitalize">
                    {safeVenueName(item)}
                  </td>
                  <td className="p-4 text-sm text-[#282829] font-medium gilory capitalize">
                    {renderValue(item?.category || item?.regarding || item?.feedbackType)}
                  </td>
                  <td
                    className="p-4 text-sm text-[#282829] font-medium gilory max-w-xs truncate"
                    title={item?.notes || item?.message || item?.description || item?.subject || ""}
                  >
                    {renderValue(item?.notes || item?.message || item?.description || item?.subject)}
                  </td>
                  <td className="p-4 text-sm text-[#282829] font-medium gilory whitespace-nowrap">
                    {item?.assignedAgents ? (
                      <div className="flex items-center gap-1 w-full">
                        <img src={item?.profile || '/assets/Ethan-test1.png'} className="w-7" alt="" />
                        <span>{renderAgentName(item.assignedAgents)}</span>
                      </div>
                    ) : (
                      "Not Assigned Yet"
                    )}
                  </td>
                  <td className="p-4 whitespace-nowrap">
                    <span className="2xl:px-4 px-2 py-1.5 bg-[#FDF6E5] capitalize text-[#EDA600] rounded-[8px] text-sm font-semibold gilory">
                      {safeStatus(item?.status)}
                    </span>
                  </td>
                  <td className="2xl:p-4 p-2 text-right">
                    <button
                      onClick={() => handleResolve(item)}
                      className="2xl:px-6 px-4 py-2 bg-[#237FEA] text-white rounded-[8px] text-sm font-semibold gilory hover:bg-blue-600 transition-colors cursor-pointer"
                    >
                      Resolve
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards View (< md) matching modern mobile card layout */}
        <div className="md:hidden space-y-3 mt-3">
          {safeFeedback.length === 0 && (
            <div className="bg-white rounded-2xl border border-[#042C89]/10 p-8 text-center shadow-xs">
              <p className="text-[15px] font-bold text-[#042C89]">No feedback found</p>
              <p className="text-[13px] text-[#797A88] mt-1">When you leave feedback, it will appear here.</p>
            </div>
          )}
          {currentItems.map((item, idx) => {
            const rawStatus = (item?.status || "").toLowerCase();
            const isDone = rawStatus.includes("thank") || rawStatus.includes("resolve") || rawStatus.includes("done");
            const isProgress = rawStatus.includes("progress") || rawStatus.includes("review") || rawStatus.includes("open") || rawStatus.includes("pending");

            const badgeBg = isDone ? "bg-[#E7FAF2]" : isProgress ? "bg-[#9A5B00]" : "bg-[#F1F4FB]";
            const badgeText = isDone ? "text-[#00A368]" : isProgress ? "text-[#D97706]" : "text-[#042C89]";
            const badgeDot = isDone ? "bg-[#00D084]" : isProgress ? "bg-[#F59E0B]" : "bg-[#042C89]";
            const badgeLabel = isDone
              ? (rawStatus.includes("thank") ? "Thanks sent" : "Resolved")
              : (rawStatus.includes("progress") ? "In progress" : safeStatus(item?.status));

            const cat = renderValue(item?.category || item?.regarding || item?.feedbackType, "Feedback");
            const venue = safeVenueName(item);
            const title = venue && venue !== "-" ? `${cat} · ${venue}` : cat;
            const message = renderValue(item?.notes || item?.message || item?.description || item?.subject, "");

            return (
              <div
                key={item?.id ?? idx}
                className="bg-white rounded-2xl p-4 border border-[#042C89]/10 shadow-xs space-y-2"
              >
                {/* Top row: Title and Status badge */}
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-bold text-[#042C89] truncate">
                    {title}
                  </h3>
                  <span
                    className={`inline-flex min-h-[24px] items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${badgeBg} ${badgeText}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${badgeDot}`} />
                    <span>{badgeLabel}</span>
                  </span>
                </div>

                {/* Middle row: Message */}
                {message && (
                  <p className="text-[13px] text-[#2B2D42] leading-snug font-normal line-clamp-2">
                    {message}
                  </p>
                )}

                {/* Bottom row: Date and View button */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[12px] text-[#797A88] font-bold md:font-medium">
                    {formatDate(item?.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleResolve(item)}
                    className="text-[13px] font-bold text-[#00A6E3] hover:underline cursor-pointer"
                  >
                    View
                  </button>
                </div>
              </div>
            );
          })}

          {/* Mobile Bottom Give Feedback Button */}
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full min-h-[46px] rounded-full bg-[#00D084] hover:bg-[#00b572] text-[#042C89] font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer mt-3"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Give feedback</span>
          </button>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-between md:justify-end md:gap-3 items-center mt-5 sm:mt-6 w-full px-1 sm:px-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="px-3 sm:px-4 py-1.5 sm:py-2 border border-[#E2E1E5] rounded-[10px] text-[12.5px] sm:text-[14px] font-semibold text-[#717073] hover:bg-gray-50 disabled:opacity-50 transition-colors cursor-pointer"
            >
              Previous
            </button>
            <span className="text-[12.5px] sm:text-[14px] font-bold text-[#282829]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-3 sm:px-4 py-1.5 sm:py-2 border border-[#E2E1E5] rounded-[10px] text-[12.5px] sm:text-[14px] font-semibold text-[#717073] hover:bg-gray-50 disabled:opacity-50 transition-colors cursor-pointer"
            >
              Next
            </button>
          </div>
        )}

        <AddFeedbackModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onFeedbackAdded={() => fetchFeedbackData()}
        />
      </div>

      {/* ── Resolve Detail View ── */}
      <div className={`min-h-screen flex flex-col p-3.5 sm:p-4 ${openResolve ? "flex" : "hidden"}`}>
        {/* Main Card */}
        <div className="bg-white rounded-2xl w-full max-w-4xl shadow-sm p-4 sm:p-6 md:p-8">
          <div className="flex items-center gap-2 mb-4 sm:mb-6">
            <h2
              className="text-base sm:text-lg font-semibold text-gray-800 flex items-center gap-2 cursor-pointer"
              onClick={() => {
                setOpenResolve(false);
                setResolveData({});
              }}
            >
              <img
                src="/assets/arrow-left.png"
                alt="Back"
                className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6"
              />
              Feedback Details
            </h2>
          </div>

          <div className="divide-y divide-gray-200">
            <ResolveRow label="Agent" value={renderAgentName(resolveData?.assignedAgents)} />
            <ResolveRow label="Date submitted" value={formatDate(resolveData?.createdAt, true)} />
            <ResolveRow label="Venue" value={safeVenueName(resolveData)} />
            <ResolveRow label="Class details" value={safeClassDetails(resolveData)} />
            <ResolveRow
              label="Feedback type"
              value={renderValue(resolveData?.feedbackType || resolveData?.category || resolveData?.regarding)}
              capitalize
            />
            <ResolveRow
              label="Category"
              value={renderValue(resolveData?.category || resolveData?.regarding || resolveData?.feedbackType)}
              capitalize
            />
            {resolveData?.subject && (
              <ResolveRow label="Subject" value={renderValue(resolveData?.subject)} />
            )}
            <div className="flex justify-between py-2.5 sm:py-3 text-[13px] sm:text-sm md:text-base">
              <span className="text-gray-500">Notes / Message</span>
              <span className="text-gray-800 font-semibold max-w-[60%] text-right whitespace-pre-wrap">
                {renderValue(resolveData?.notes || resolveData?.message || resolveData?.description)}
              </span>
            </div>
            {resolveData?.screenshot && (
              <div className="flex justify-between py-2.5 sm:py-3 text-[13px] sm:text-sm md:text-base">
                <span className="text-gray-500">Attachment</span>
                <a
                  href={
                    typeof resolveData.screenshot === "string" && resolveData.screenshot.startsWith("http")
                      ? resolveData.screenshot
                      : `https://api.grabbite.com/${String(resolveData.screenshot).replace(/^\//, "")}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline font-semibold"
                >
                  View Attachment
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

// ── small sub-components ───────────────────────────────────────────────────

function MobileRow({ label, value, align = "center" }) {
  return (
    <div className={`grid grid-cols-[105px_1fr] sm:grid-cols-[135px_1fr] gap-2.5 sm:gap-4 items-${align}`}>
      <span className="text-[#878787] font-semibold text-[13px] sm:text-[15px]">{label}</span>
      <span className="text-[#282829] font-semibold text-[13.5px] sm:text-[15px] break-words">{value}</span>
    </div>
  );
}

function ResolveRow({ label, value, capitalize = false }) {
  return (
    <div className="flex justify-between py-2.5 sm:py-3 text-[13px] sm:text-sm md:text-base">
      <span className="text-gray-500">{label}</span>
      <span className={`text-gray-800 font-semibold${capitalize ? " capitalize" : ""}`}>
        {value}
      </span>
    </div>
  );
}

export default Feedback;
