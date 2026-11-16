import React from "react";
import { SURVEY_TABS } from "../constants/surveyData";

const SurveysTabs = ({ activeTab, onTabChange }) => (
  <div className="w-full sm:w-auto inline-flex items-center gap-1 p-1 sm:p-1.5 rounded-full min-h-[56px] bg-[#EAF0F9] sm:bg-white sm:border sm:border-[#042C89]/10">
    {SURVEY_TABS.map((tab) => {
      const isSelected = activeTab === tab;
      const displayLabel = tab === "Your feedback" ? (
        <>
          <span className="sm:hidden">Feedback</span>
          <span className="hidden sm:inline">Your feedback</span>
        </>
      ) : tab;
      return (
        <button
          key={tab}
          type="button"
          onClick={() => onTabChange(tab)}
          className={`flex-1 sm:flex-none px-3.5 sm:px-5 py-2 rounded-full text-[13.5px] min-h-[44px] sm:text-[15px] font-bold transition-all cursor-pointer ${
            isSelected
              ? "bg-[#042C89] text-white shadow-xs"
              : "bg-transparent text-[#042C89] hover:bg-gray-50/50"
          }`}
        >
          {displayLabel}
        </button>
      );
    })}
  </div>
);

export default SurveysTabs;
