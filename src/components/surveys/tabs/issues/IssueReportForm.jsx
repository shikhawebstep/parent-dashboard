import React from "react";
import { ChevronDown, Upload, ArrowRight } from "lucide-react";
import {
  BOOKING_OPTIONS,
  ISSUE_CATEGORIES,
  REPLY_METHODS,
} from "../../constants/surveyData";
import { useSavedStudents } from "../../../booking/SavedChildrenSelector";

const tileBase =
  "py-3 px-2 rounded-xl text-xs font-bold text-[#042C89] border transition cursor-pointer";
const tileOn = "bg-[#E3F4FC] border-2 border-[#042C89]";
const tileOff = "bg-white border-[#D9DEEF] hover:border-[#B8C1DE]";
const fieldBase =
  "w-full px-4 py-3 rounded-xl border border-[#D9DEEF] text-xs text-[#042C89] bg-white focus:outline-none focus:border-[#042C89] focus:ring-1 focus:ring-[#042C89]";

const IssueReportForm = ({
  issueBooking,
  setIssueBooking,
  issueCategory,
  setIssueCategory,
  issueSubject,
  setIssueSubject,
  issueDescription,
  setIssueDescription,
  replyMethod,
  setReplyMethod,
  onSubmit,
  onAttachmentChange,
}) => {
  const savedStudents = useSavedStudents();
  const dynamicBookings = savedStudents.length > 0
    ? savedStudents.map((s) => `${s.studentFirstName || s.firstName} · Class Booking`)
    : BOOKING_OPTIONS;

  return (
  <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-[#042C89]/10 shadow-xs space-y-6">
    <h3 className="text-base font-bold text-[#042C89]">What&apos;s the problem?</h3>

    <form onSubmit={onSubmit} className="space-y-5">
      {/* Which booking is it about */}
      <div>
        <label className="block text-xs font-bold text-[#042C89] mb-2">
          Which booking is it about?
        </label>
        <div className="relative">
          <select
            value={issueBooking}
            onChange={(e) => setIssueBooking(e.target.value)}
            className={`${fieldBase} appearance-none font-bold cursor-pointer pr-10`}
          >
            {dynamicBookings.length === 0 ? (
              <option value="">No active bookings</option>
            ) : (
              dynamicBookings.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))
            )}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#797A88] pointer-events-none"
          />
        </div>
      </div>

      {/* What's it about tiles */}
      <div>
        <label className="block text-xs font-bold text-[#042C89] mb-2">
          What&apos;s it about?
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ISSUE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setIssueCategory(cat)}
              className={`${tileBase} ${issueCategory === cat ? tileOn : tileOff}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Subject */}
      <div>
        <label className="block text-xs font-bold text-[#042C89] mb-2">
          Subject
        </label>
        <input
          type="text"
          value={issueSubject}
          onChange={(e) => setIssueSubject(e.target.value)}
          placeholder="e.g. Charged twice in October"
          className={fieldBase}
        />
      </div>

      {/* Describe problem */}
      <div>
        <label className="block text-xs font-bold text-[#042C89] mb-2">
          Describe the problem
        </label>
        <textarea
          value={issueDescription}
          onChange={(e) => setIssueDescription(e.target.value)}
          rows={5}
          placeholder="Please give details..."
          className={`${fieldBase} resize-none`}
        />
      </div>

      {/* Attachment box */}
      <div>
        <label
          htmlFor="issue-attachment"
          className="w-full py-4 px-4 rounded-xl border-2 border-dashed border-[#00A6E3] bg-[#F0FAFE] hover:bg-[#E3F4FC] flex items-center justify-center gap-2 text-xs font-bold text-[#00A6E3] cursor-pointer transition"
        >
          <Upload size={14} strokeWidth={2.5} />
          <span>Add a photo or screenshot (optional)</span>
          <input
            id="issue-attachment"
            type="file"
            className="hidden"
            onChange={onAttachmentChange}
          />
        </label>
      </div>

      {/* How should we reply */}
      <div>
        <label className="block text-xs font-bold text-[#042C89] mb-2">
          How should we reply?
        </label>
        <div className="grid grid-cols-3 gap-2">
          {REPLY_METHODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setReplyMethod(m)}
              className={`${tileBase} ${replyMethod === m ? tileOn : tileOff}`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Submit Button */}
      <div className="pt-1">
        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-sm font-bold transition cursor-pointer"
        >
          Submit issue
          <ArrowRight size={16} strokeWidth={2.5} />
        </button>
      </div>
    </form>
  </div>
  );
};

export default IssueReportForm;
