import React from 'react';
import { ChevronRight } from 'lucide-react';

const PlanActionsCard = ({ actions = [], isMembership, getActionConfig, booking }) => {
  if (!Array.isArray(actions) || actions.length === 0) return null;

  return (
    <div className="bg-white rounded-[20px] p-3.5 sm:p-4 border border-[#042C89]/10 shadow-xs">
      <h3 className="text-[13px] sm:text-[17px] font-poppins font-bold text-[#042C89] px-0.5 mb-2.5 sm:mb-3">
        {isMembership ? 'Manage membership' : 'Actions'}
      </h3>

      <div className="space-y-2 sm:space-y-3">
        {actions.map((actionName, idx) => {
          const item = getActionConfig(actionName, booking);
          return (
            <button
              key={idx}
              onClick={item.onClick}
              className="w-full px-3 py-2 sm:py-3 rounded-xl sm:rounded-2xl bg-[#F5F8FC] hover:bg-[#EDF1FA] flex items-center justify-between text-left transition cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className={`text-[11.5px] sm:text-[15px] font-bold ${item.titleColor || 'text-[#042C89]'}`}>
                    {item.title}
                  </p>
                  {item.desc && (
                    <p className="text-[9.5px] sm:text-[12px] text-[#797A88] truncate">{item.desc}</p>
                  )}
                </div>
              </div>
              <ChevronRight
                size={13}
                className="text-[#797A88] stroke-[2.5] shrink-0 group-hover:translate-x-0.5 transition"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PlanActionsCard;
