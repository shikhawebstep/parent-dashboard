import React from "react";
import { SURVEY_TABS } from "../constants/surveyData";

const SurveysTabs = ({ activeTab, onTabChange }) => (
  <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-white border border-[#042C89]/10">
    {SURVEY_TABS.map((tab) => (
      <button
        key={tab}
        type="button"
        onClick={() => onTabChange(tab)}
        className={`px-5 py-2 rounded-full text-[13px] min-h-[44px] sm:text-[15px] font-bold transition-all cursor-pointer ${
          activeTab === tab
            ? "bg-[#042C89] text-white"
            : "bg-transparent text-[#042C89] hover:bg-gray-50"
        }`}
      >
        {tab}
      </button>
    ))}
  </div>
);

export default SurveysTabs;
