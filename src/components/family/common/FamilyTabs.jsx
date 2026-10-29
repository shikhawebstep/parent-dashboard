import React from 'react';
import { FAMILY_TABS } from '../constants/familyData';

const FamilyTabs = ({ activeTab, onTabChange }) => (
  <div className="inline-flex items-center gap-1 mb-6 bg-white border border-[#042C89]/10 p-2 rounded-full max-w-full overflow-x-auto">
    {FAMILY_TABS.map((tab) => (
      <button
        key={tab}
        type="button"
        onClick={() => onTabChange(tab)}
        className={`h-[44px] px-[18px] rounded-full text-[15px] font-bold whitespace-nowrap transition cursor-pointer ${
          activeTab === tab
            ? 'bg-[#042C89] text-white'
            : 'text-[#042C89] hover:bg-gray-50'
        }`}
      >
        {tab}
      </button>
    ))}
  </div>
);

export default FamilyTabs;
