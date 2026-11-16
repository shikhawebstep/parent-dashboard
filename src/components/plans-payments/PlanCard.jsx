import React from 'react';

const OUTLINE_BTN =
  'h-7 sm:h-[42px] px-3.5 sm:px-5 rounded-full border border-[#042C89] sm:border-[1.5px] bg-white text-[#042C89] hover:bg-gray-50 font-bold text-[11px] sm:text-[13px] transition cursor-pointer whitespace-nowrap';

export const StatusPill = ({ status }) => {
  if (!status) return null;
  const isGreen = /active|paid|attended/i.test(status);
  const isBooked = /booked/i.test(status);
  const isCompleted = /completed/i.test(status);

  let bgClass = 'bg-white text-[#042C89]';
  if (isGreen) {
    bgClass = 'bg-[#E8FAF2] text-[#00A870]';
  } else if (isBooked) {
    bgClass = 'bg-[#EAF2FB] text-[#042C89]';
  } else if (isCompleted) {
    bgClass = 'bg-white text-[#34353B]';
  }

  return (
    <span
      className={`${bgClass} h-6 sm:h-[28px] px-2.5 sm:px-3.5 rounded-full text-[10.5px] sm:text-xs font-bold inline-flex items-center gap-1.5`}
    >
      <span className="hidden sm:inline">
        {isGreen && <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />}
      </span>
      {status}
    </span>
  );
};

const PlanCard = ({ icon, title, status, fields = [], buttons = [] }) => (
  <div className="bg-white rounded-[20px] sm:rounded-[28px] overflow-hidden border border-[#042C89]/10 shadow-xs mb-3.5 sm:mb-5">
    {/* Navy header bar */}
    <div className="bg-[#042C89] text-white px-4 py-3 sm:px-7 sm:py-5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 sm:gap-3 text-[13px] sm:text-[17px] font-poppins font-bold min-w-0">
        <span className="text-[#FFDE14] shrink-0">{icon}</span>
        <span className="truncate">{title}</span>
      </div>
      <StatusPill status={status} />
    </div>

    {/* Body */}
    <div className="px-4 pt-3.5 pb-3.5 sm:px-7 sm:pt-6 sm:pb-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-2.5 sm:gap-y-4 mb-3">
        {fields.map((f) => (
          <div key={f.label} className={`${f.desktopOnly ? 'hidden sm:block' : ''} min-w-0`}>
            <span className="text-[10px] sm:text-[12px] text-[#797A88] font-bold  block mb-0.5 sm:mb-1.5">{f.label}</span>
            <span className="text-[12px] sm:text-[15px] font-bold text-[#042C89] block truncate">{f.value}</span>
            {f.progress !== undefined && (
              <div className="w-[138px] max-w-full h-1 sm:h-1.5 mt-1 sm:mt-1.5 bg-[#E6ECF7] rounded-full overflow-hidden">
                <div className="h-full bg-[#00D084] rounded-full" style={{ width: `${f.progress}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>

      {buttons.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {buttons.map((b) => (
            <button key={b.label} onClick={b.onClick} className={OUTLINE_BTN}>
              {b.label}
            </button>
          ))}
        </div>
      )}
    </div>
  </div>
);

export default PlanCard;
