import React from 'react';

const OUTLINE_BTN =
  'h-[42px] px-5 rounded-full border-[1.5px] border-[#042C89] bg-white text-[#042C89] hover:bg-gray-50 font-bold text-[13px] transition cursor-pointer whitespace-nowrap';

export const StatusPill = ({ status }) => {
  if (!status) return null;
  const isGreen = /active|paid|attended|completed/i.test(status);
  return (
    <span
      className={`bg-white h-7 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
        isGreen ? 'text-[#00A870]' : 'text-[#042C89]'
      }`}
    >
      {isGreen && <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />}
      {status}
    </span>
  );
};

const PlanCard = ({ icon, title, status, fields = [], buttons = [] }) => (
  <div className="bg-white rounded-[28px] overflow-hidden border border-[#042C89]/10">
    {/* Navy header bar */}
    <div className="bg-[#042C89] text-white px-7 py-5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 text-[17px] font-poppins font-bold min-w-0">
        <span className="text-[#FFDE14] shrink-0">{icon}</span>
        <span className="truncate">{title}</span>
      </div>
      <StatusPill status={status} />
    </div>

    {/* Body */}
    <div className="px-7 pt-6 pb-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-4 mb-3">
        {fields.map((f) => (
          <div key={f.label} className="min-w-0">
            <span className="text-[12px] text-[#797A88] font-semibold block mb-1.5">{f.label}</span>
            <span className="text-[15px] font-bold text-[#042C89] block truncate">{f.value}</span>
            {f.progress !== undefined && (
              <div className="w-[138px] max-w-full h-1.5 mt-1.5 bg-[#E6ECF7] rounded-full overflow-hidden">
                <div className="h-full bg-[#00D084] rounded-full" style={{ width: `${f.progress}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>

      {buttons.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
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
