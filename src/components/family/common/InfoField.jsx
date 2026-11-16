import React from 'react';

const InfoField = ({ label, value, action }) => (
  <div>
    <label className="text-[10px] sm:text-[13px] font-bold text-[#797A88] block mb-1">{label}</label>
    <div className="bg-[#F4F8FD] sm:bg-[#F6F8FC] rounded-xl px-3 sm:px-4 min-h-[44px] sm:min-h-[52px] flex items-center justify-between gap-2 sm:gap-3 text-[12px] sm:text-[15px] font-bold text-[#042C89]">
      <span className="truncate">{value}</span>
      {action}
    </div>
  </div>
);

export default InfoField;
