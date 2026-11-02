import React from 'react';

const InfoField = ({ label, value, action }) => (
  <div>
    <label className="text-[13px] font-bold text-[#797A88] block mb-1">{label}</label>
    <div className="bg-[#F6F8FC] rounded-xl px-4 h-[52px] flex items-center justify-between gap-3 text-[15px] font-bold text-[#042C89]">
      <span className="truncate">{value}</span>
      {action}
    </div>
  </div>
);

export default InfoField;
