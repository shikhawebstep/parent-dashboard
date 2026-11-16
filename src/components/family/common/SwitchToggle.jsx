import React from 'react';

const SwitchToggle = ({ on, onChange, label, spacing = '' }) => (
  <div className={`${spacing} pt-3 sm:pt-3.5 border-t border-[#042C89]/10 flex items-center gap-2.5 sm:gap-3`}>
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onChange}
      className={`relative inline-flex h-5 sm:h-[22px] w-9 sm:w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
        on ? 'bg-[#00D084]' : 'bg-[#DCE5F3]'
      }`}
    >
      <span
        className={`inline-block h-4 sm:h-[18px] w-4 sm:w-[18px] rounded-full bg-white shadow transition-transform duration-200 ${
          on ? 'translate-x-4 sm:translate-x-[18px]' : 'translate-x-0'
        }`}
      />
    </button>
    <span className="text-[11.5px] sm:text-[14px] font-bold text-[#1F2937] leading-tight">
      {label}
    </span>
  </div>
);

export default SwitchToggle;

