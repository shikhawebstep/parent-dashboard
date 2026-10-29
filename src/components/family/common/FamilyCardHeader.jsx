import React from 'react';
import EditButton from './EditButton';

const FamilyCardHeader = ({ title, subtitle, avatar, onEdit }) => (
  <div className="flex items-start justify-between mb-4">
    <div className="flex items-center gap-3.5">
      {avatar}
      <div>
        <h3 className="text-[18px] font-poppins font-bold text-[#042C89]">{title}</h3>
        <p className="text-[13px] sm:text-xs text-[#797A88] font-normal mt-0.5">{subtitle}</p>
      </div>
    </div>
    <EditButton onClick={onEdit} />
  </div>
);

export default FamilyCardHeader;
