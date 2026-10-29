import React from 'react';

const SwitchToggle = ({ on, onChange, label, spacing = '' }) => (
  <div className={`${spacing} pt-3.5 border-t border-[#042C89]/10 flex items-center gap-3`}>
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onChange}
      className={`relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
        on ? 'bg-[#00D084]' : 'bg-[#DCE5F3]'
      }`}
    >
      <span
        className={`inline-block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform duration-200 ${
          on ? 'translate-x-[18px]' : 'translate-x-0'
        }`}
      />
    </button>
    <span className="text-[14px] font-bold text-[#1F2937]">{label}</span>
  </div>
);

export default SwitchToggle;
