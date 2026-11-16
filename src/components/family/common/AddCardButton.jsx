import React from 'react';
import { Plus } from 'lucide-react';

const AddCardButton = ({ label, mobileLabel, onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full h-12 sm:h-[80px] border-[1.5px] border-dashed border-[#00A6E3] rounded-[16px] sm:rounded-[20px] text-[13px] sm:text-[15px] font-bold text-[#00A6E3] hover:bg-sky-50/40 transition flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer ${className}`}
  >
    <Plus size={14} strokeWidth={2.5} />
    <span>
      {mobileLabel ? (
        <>
          <span className="sm:hidden">{mobileLabel}</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        label
      )}
    </span>
  </button>
);

export default AddCardButton;
