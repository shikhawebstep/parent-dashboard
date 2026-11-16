import React from 'react';
import EditButton from './EditButton';

const FamilyCardHeader = ({ title, subtitle, avatar, onEdit }) => (
  <div className="flex items-start justify-between mb-3 sm:mb-4">
    <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
      {avatar}
      <div className="min-w-0">
        <h3 className="text-[14px] sm:text-[18px] font-poppins font-bold text-[#042C89] truncate">{title}</h3>
        <p className="text-[10px] sm:text-xs text-[#797A88] font-normal mt-0.5 truncate">{subtitle}</p>
      </div>
    </div>
    <EditButton onClick={onEdit} />
  </div>
);

export default FamilyCardHeader;
