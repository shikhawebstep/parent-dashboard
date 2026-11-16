import React from 'react';
import { FAMILY_TABS } from '../constants/familyData';

const FamilyTabs = ({ activeTab, onTabChange }) => (
  <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center gap-0 sm:gap-1 mb-4 sm:mb-6 bg-[#EAF2FB] sm:bg-white sm:border sm:border-[#042C89]/10 p-1 sm:p-2 rounded-full">
    {FAMILY_TABS.map((tab) => (
      <button
        key={tab}
        type="button"
        onClick={() => onTabChange(tab)}
        className={`h-9 sm:h-[44px] px-2 sm:px-[18px] rounded-full text-[12px] sm:text-[15px] font-bold whitespace-nowrap transition cursor-pointer flex items-center justify-center ${
          activeTab === tab
            ? 'bg-[#042C89] text-white shadow-xs'
            : 'text-[#042C89] hover:bg-white/50 sm:hover:bg-gray-50'
        }`}
      >
        {tab === 'Emergency contacts' ? (
          <>
            <span className="sm:hidden">Emergency</span>
            <span className="hidden sm:inline">Emergency contacts</span>
          </>
        ) : (
          tab
        )}
      </button>
    ))}
  </div>
);

export default FamilyTabs;
