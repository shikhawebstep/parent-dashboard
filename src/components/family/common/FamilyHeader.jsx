import React from 'react';
import { Plus } from 'lucide-react';

const FamilyHeader = ({ activeTab, onAddChild }) => (
  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4 sm:mb-8">
    <div>
      <h1 className="text-[26px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-[1]">
        Your
      </h1>
      <div className="font-gasoek gasoek text-[30px] sm:text-[42px] text-[#00D084] leading-tight mt-0.5">
        <span className="relative inline-block">
          <span className="relative z-10 gasoek">family.</span>
          <img
            src="/Samba-connect-images/swoosh-underline-yellow.png"
            className="absolute left-0 right-0 -bottom-[3px] sm:-bottom-2 w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
            alt=""
          />
        </span>
      </div>
    </div>

    {activeTab === 'Children' && (
      <button
        type="button"
        onClick={onAddChild}
        className="hidden sm:flex h-12 rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-sm px-6 items-center gap-2 transition cursor-pointer self-start"
      >
        <Plus size={16} strokeWidth={3} />
        <span>Add a child</span>
      </button>
    )}
  </div>
);

export default FamilyHeader;
