import React from "react";
import { Plus } from "lucide-react";

const SurveysHeader = ({ activeTab, onOpenFeedbackModal }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1">
    <div>
      {activeTab === "Issues" ? (
        <>
          <h1 className="text-[26px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-[1]">
            Report<br />
            <span className="highlight-line text-[32px] sm:text-[42px] font-gasoek font-normal text-[#00D084] mt-1">
              an issue.
            </span>
          </h1>
          <p className="text-[14px] sm:text-[16px] text-[#797A88] font-bold mt-1.5 sm:mt-3">
            <span className="sm:hidden">We&apos;ll get back to you within 2 working days.</span>
            <span className="hidden sm:inline">Tell us what&apos;s wrong and we&apos;ll get back to you within 2 working days.</span>
          </p>
        </>
      ) : (
        <>
          <h1 className="text-[30px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-[1]">
            Tell us how<br />
            <span className="highlight-line text-[38px] sm:text-[42px] font-gasoek font-normal text-[#00D084] mt-1">
              it&apos;s going.
            </span>
          </h1>
        </>
      )}
    </div>

    {/* Give feedback button when in "Your feedback" tab (desktop only; mobile has full-width button below cards) */}
    {activeTab === "Your feedback" && (
      <button
        type="button"
        onClick={onOpenFeedbackModal}
        className="hidden sm:inline-flex items-center min-h-[52px] gap-2 px-5 py-2.5 rounded-full bg-[#00D084] hover:bg-[#00b572] text-[#042C89] text-xs sm:text-[14px] font-bold transition-all shadow-xs cursor-pointer self-start sm:self-auto"
      >
        <Plus size={16} strokeWidth={2.5} />
        <span>Give feedback</span>
      </button>
    )}
  </div>
);

export default SurveysHeader;
