import React, { useMemo } from "react";
import { ChevronDown, Upload, AlertTriangle, Send, ShieldAlert, Check, X } from "lucide-react";
import { useSavedStudents } from "../../../booking/SavedChildrenSelector";
import { useProfile } from "../../../../context/ProfileContext";

const fieldBase =
  "w-full px-4 py-3 rounded-xl border border-[#D9DEEF] text-xs text-[#042C89] bg-white focus:outline-none focus:border-[#042C89] focus:ring-1 focus:ring-[#042C89] transition";

const IssueReportForm = ({
  regardingOptions = [],
  issueRegarding,
  setIssueRegarding,
  issueChild,
  setIssueChild,
  issueSubject,
  setIssueSubject,
  issueMessage,
  setIssueMessage,
  replyMethod,
  setReplyMethod,
  attachmentFile,
  setAttachmentFile,
  isSubmitting = false,
  onSubmit,
  onAttachmentChange,
}) => {
  const savedStudents = useSavedStudents();
  const { profile } = useProfile();

  // Extract all children known to this parent account
  const childrenList = useMemo(() => {
    const map = new Map();
    const add = (name) => {
      if (!name) return;
      const clean = String(name).trim();
      if (clean && !map.has(clean.toLowerCase())) {
        map.set(clean.toLowerCase(), clean);
      }
    };

    if (Array.isArray(savedStudents)) {
      savedStudents.forEach((s) => {
        add(s.studentFirstName || s.firstName || s.name);
      });
    }

    if (Array.isArray(profile?.students)) {
      profile.students.forEach((s) => {
        add(s.studentFirstName || s.firstName || s.name);
      });
    }

    try {
      const stored = JSON.parse(localStorage.getItem("parentData") || "{}");
      if (Array.isArray(stored?.students)) {
        stored.students.forEach((s) => {
          add(s.studentFirstName || s.firstName || s.name);
        });
      }
    } catch (_) {}

    const res = Array.from(map.values());
    // If empty in mock environment, default to Leo & Mia from client requirements
    return res.length > 0 ? res : ["Leo", "Mia"];
  }, [savedStudents, profile]);

  const hasMultipleChildren = childrenList.length > 1;

  // Check if safety / safeguarding is selected
  const isSafety =
    /safety|safeguarding/i.test(issueRegarding || "");

  return (
    <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-[#042C89]/10 shadow-xs space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[#042C89]/10">
        <div>
          <h3 className="text-lg font-bold text-[#042C89]">Report an Issue / Feedback</h3>
          <p className="text-xs text-[#797A88] mt-0.5">
            Your issue is routed automatically to the venue franchisee. HQ maintains oversight.
          </p>
        </div>
        {isSafety && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200 animate-pulse">
            <ShieldAlert size={14} className="stroke-[2.5]" />
            High Priority Urgent
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        {/* FIELD 1: What's it regarding? (Dropdown - Admin editable) */}
        <div>
          <label className="block text-xs font-bold text-[#042C89] mb-1.5">
            What&apos;s it regarding? <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <select
              value={issueRegarding}
              onChange={(e) => setIssueRegarding(e.target.value)}
              className={`${fieldBase} appearance-none font-bold cursor-pointer pr-10`}
            >
              {regardingOptions.map((opt) => (
                <option key={opt.id || opt.label} value={opt.label}>
                  {opt.label} {opt.priority === "urgent" ? "(Urgent · Priority)" : ""}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#797A88] pointer-events-none"
            />
          </div>
        </div>

        {/* Safety Urgent Alert Banner */}
        {isSafety && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs text-rose-800 animate-fadeIn">
            <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5 stroke-[2.5]" />
            <div>
              <p className="font-bold">Safety &amp; Safeguarding issues are prioritized immediately.</p>
              <p className="text-[11px] text-rose-700 mt-0.5 leading-snug">
                Synco HQ and your local franchisee leadership are alerted simultaneously so this is handled with urgency.
              </p>
            </div>
          </div>
        )}

        {/* FIELD 2: Which child (Leo / Mia) - HIDDEN / BLANK IF ONLY 1 CHILD */}
        {hasMultipleChildren && (
          <div className="animate-fadeIn">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#042C89]">
                Which child is this regarding?
              </label>
              <span className="text-[10px] text-[#797A88]">Optional if general</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {childrenList.map((cName) => {
                const isSelected = issueChild === cName;
                return (
                  <button
                    key={cName}
                    type="button"
                    onClick={() => setIssueChild(isSelected ? "" : cName)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? "bg-[#E3F4FC] border-2 border-[#042C89] text-[#042C89]"
                        : "bg-[#F8FAFC] border border-[#D9DEEF] text-[#797A88] hover:border-[#042C89]/40"
                    }`}
                  >
                    <span>{cName}</span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-[#042C89]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* FIELD 3: Subject / Summary */}
        <div>
          <label className="block text-xs font-bold text-[#042C89] mb-1.5">
            Subject / Summary
          </label>
          <input
            type="text"
            value={issueSubject || ""}
            onChange={(e) => setIssueSubject && setIssueSubject(e.target.value)}
            placeholder="e.g. Goalpost fence is broken and sharp wire exposed"
            className={fieldBase}
          />
        </div>

        {/* FIELD 4: Message */}
        <div>
          <label className="block text-xs font-bold text-[#042C89] mb-1.5">
            Message <span className="text-rose-500">*</span>
          </label>
          <textarea
            required
            rows={5}
            value={issueMessage}
            onChange={(e) => setIssueMessage(e.target.value)}
            placeholder="Please explain what happened or what you need assistance with..."
            className={`${fieldBase} resize-none`}
          />
          <p className="text-[11px] text-[#797A88] mt-1">
            You will be able to review your full submitted message anytime in your issues history.
          </p>
        </div>

        {/* Optional attachment (screenshot / photo) */}
        <div>
          <label
            htmlFor="issue-attachment"
            className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-[#00A6E3] bg-[#F0FAFE] hover:bg-[#E3F4FC] flex items-center justify-between gap-2 text-xs font-bold text-[#00A6E3] cursor-pointer transition"
          >
            <div className="flex items-center gap-2 truncate">
              {attachmentFile ? (
                <Check size={15} className="text-[#00D084] shrink-0 stroke-[2.5]" />
              ) : (
                <Upload size={14} strokeWidth={2.5} className="shrink-0" />
              )}
              <span className="truncate">
                {attachmentFile ? attachmentFile.name : "Add photo or document (optional)"}
              </span>
            </div>
            {attachmentFile ? (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (setAttachmentFile) setAttachmentFile(null);
                }}
                className="text-rose-500 hover:text-rose-700 text-[11px] font-bold px-2 py-0.5 rounded-md hover:bg-rose-50 flex items-center gap-1 shrink-0"
              >
                <X size={12} /> Remove
              </button>
            ) : (
              <span className="text-[10px] text-[#797A88] font-normal shrink-0">PNG, JPG, PDF</span>
            )}
            <input
              id="issue-attachment"
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={onAttachmentChange}
            />
          </label>
        </div>

        {/* Preferred reply method */}
        <div>
          <label className="block text-xs font-bold text-[#042C89] mb-1.5">
            Preferred reply method
          </label>
          <div className="flex gap-2">
            {["Email", "Phone call", "Text"].map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setReplyMethod(method)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  replyMethod === method
                    ? "bg-[#042C89] text-white"
                    : "bg-[#F8FAFC] text-[#042C89] border border-[#D9DEEF] hover:border-[#042C89]/40"
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Submitting issue...</span>
              </>
            ) : (
              <>
                <Send size={15} />
                <span>Submit issue &amp; get reference number</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default IssueReportForm;
