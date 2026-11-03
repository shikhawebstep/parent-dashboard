import React from "react";
import { useNavigate } from "react-router-dom";
import { Check, ArrowRight } from "lucide-react";
import ImageIcon from "../../common/ImageIcon";
import { COMPLETED_SURVEYS } from "../constants/surveyData";
import { useSavedStudents } from "../../booking/SavedChildrenSelector";

const SurveysListTab = () => {
  const navigate = useNavigate();
  const savedStudents = useSavedStudents();
  const childName = (savedStudents?.[0]?.firstName || savedStudents?.[0]?.studentFirstName || "").trim();
  const surveyTitle = childName ? `${childName}'s first month` : "First month survey";

  return (
    <div className="space-y-6 pt-4">
      {/* Active / To Do Survey Card */}
      <div className="relative min-h-[150px] bg-white rounded-2xl py-5 pl-8 pr-6 sm:pr-7 border border-[#042C89]/10 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        {/* Yellow left accent bar */}
        <span className="absolute rounded-[30px] -left-[6px] top-0 bottom-0 w-2 bg-[#FFDE14]" />

        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-[#FFF3DC] flex items-center justify-center text-[#EEA02C] shrink-0">
            <ImageIcon name="icon-survey-form-bronze" size={16} className="w-4 h-auto" />
          </div>
          <div>
            <h3 className="text-[16px] sm:text-[19px] font-bold text-[#042C89] leading-tight">
              {surveyTitle}
            </h3>
            <p className="text-[13px] text-[#797A88] font-normal mt-0.5 mb-2.5">
              Sent 23 Oct 2026 · 4 questions · about 2 minutes
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold bg-[#FFF3DC] text-[#9A5B00]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F5A524]" />
                <span className="text-[12px] font-bold text-[#9A5B00]">To do</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold bg-[#FFF3DC] text-[#9A5B00]">
                <ImageIcon name="icon-star-badge-bronze" size={10} className="w-2.5 h-auto" />
                <span className="text-[12px] font-bold text-[#9A5B00]">+100 points</span>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/surveys/1")}
          className="inline-flex items-center min-h-[50px] justify-center gap-2 px-7 py-3 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-xs sm:text-[15px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap self-stretch sm:self-auto"
        >
          <span className="font-bold">Start survey</span>
          <ArrowRight size={16} strokeWidth={2.5} />
        </button>
      </div>

      {/* Completed Section */}
      <div className="space-y-3 pt-1">
        <h4 className="text-[15px] font-bold text-[#797A88]">Completed</h4>

        <div className="space-y-3">
          {COMPLETED_SURVEYS.length === 0 ? (
            <div className="bg-white border-[#042C89]/10 rounded-[20px] p-6 text-center text-[13px] text-[#797A88] border shadow-xs">
              No completed surveys yet.
            </div>
          ) : (
            COMPLETED_SURVEYS.map((s) => (
            <div
              key={s.id}
              className="bg-white border-[#042C89]/10 rounded-[20px] px-5 py-4 border min-h-[96px] shadow-xs flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-[#E6FAF2] text-[#067A4B] flex items-center justify-center shrink-0">
                  <Check size={16} strokeWidth={3} />
                </div>
                <div>
                  <h4 className="text-[16px] font-bold text-[#042C89] leading-tight">{s.title}</h4>
                  <p className="text-[13px] text-[#797A88] font-normal mt-0.5">{s.meta}</p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-[#E6FAF2] text-[#00A368] shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                <span>Completed</span>
              </span>
            </div>
          ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SurveysListTab;
