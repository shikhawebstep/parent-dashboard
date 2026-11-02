import React from 'react';
import { ChevronRight } from 'lucide-react';

const PlanActionsCard = ({ actions = [], isMembership, getActionConfig, booking }) => {
  if (!Array.isArray(actions) || actions.length === 0) return null;

  return (
    <div className="bg-white rounded-[20px] p-4 border border-[#042C89]/10">
      <h3 className="text-[17px] font-poppins font-bold text-[#042C89] px-1.5 mb-3">
        {isMembership ? 'Manage membership' : 'Actions'}
      </h3>

      <div className="space-y-3">
        {actions.map((actionName, idx) => {
          const item = getActionConfig(actionName, booking);
          return (
            <button
              key={idx}
              onClick={item.onClick}
              className="w-full px-3 py-3 rounded-2xl bg-[#F5F7FC] hover:bg-[#EDF1FA] flex items-center justify-between text-left transition cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 stroke-[3] h-8 rounded-full bg-white flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className={`text-[15px] font-bold ${item.titleColor || 'text-[#042C89]'}`}>
                    {item.title}
                  </p>
                  {item.desc && (
                    <p className="text-[12px] text-[#797A88] truncate">{item.desc}</p>
                  )}
                </div>
              </div>
              <ChevronRight
                size={15}
                className="text-[#797A88] stroke-[3] shrink-0 group-hover:translate-x-0.5 transition"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PlanActionsCard;
