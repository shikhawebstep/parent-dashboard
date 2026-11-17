import React from 'react';
import { X } from 'lucide-react';

export function KitSizeGuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const rows = [
    { size: 'S', age: '4–5', height: '107cm / 42in', chest: '66cm / 26in', waist: '46cm / 18in', highlight: true },
    { size: 'M', age: '6–7', height: '119cm / 46in', chest: '74cm / 29in', waist: '50cm / 20in' },
    { size: 'L', age: '8–9', height: '131cm / 51in', chest: '84cm / 33in', waist: '54cm / 21in' },
    { size: 'XL', age: '10–12', height: '143cm / 56in', chest: '88cm / 34in', waist: '58cm / 23in' },
    { size: 'XXL', age: '13–14', height: '152cm / 60in', chest: '98cm / 38in', waist: '68cm / 26in' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-fadeIn">
      {/* Click outside backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-[20px] sm:rounded-[28px] max-w-[620px] w-full p-4 sm:p-7 shadow-2xl z-10 max-h-[90dvh] sm:max-h-[85vh] flex flex-col my-auto animate-scaleUp">
        {/* Header */}
        <div className="flex items-start justify-between mb-3 shrink-0">
          <div>
            <h2 className="text-[20px] sm:text-[24px] font-bold text-[#0B2A8A] leading-tight">
              Kit size guide
            </h2>
            <p className="text-[12px] sm:text-[14px] text-[#64748B] mt-0.5 sm:mt-1">
              Measure your child, then pick the closest size.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0B2A8A] flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
            aria-label="Close"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto pr-1 -mr-1 flex-1 space-y-3 sm:space-y-4">
          {/* Size Table */}
          <div className="rounded-[16px] sm:rounded-[18px] overflow-hidden border border-[#E2E8F0] overflow-x-auto">
            <div className="min-w-[340px]">
              <div className="bg-[#0B2A8A] text-white text-[11px] sm:text-[13px] font-bold grid grid-cols-5 py-2.5 px-3 sm:py-3 sm:px-4">
                <div>Size</div>
                <div>Age</div>
                <div>Height</div>
                <div>Chest</div>
                <div>Waist</div>
              </div>

              <div className="divide-y divide-[#E2E8F0] text-[11px] sm:text-[13px]">
                {rows.map((r) => (
                  <div
                    key={r.size}
                    className={`grid grid-cols-5 py-2.5 px-3 sm:py-3 sm:px-4 items-center transition-colors ${
                      r.highlight ? 'bg-[#E8F3FA] font-bold text-[#0B2A8A]' : 'bg-white hover:bg-slate-50 text-[#334155]'
                    }`}
                  >
                    <div className="font-bold text-[#0B2A8A]">{r.size}</div>
                    <div>{r.age}</div>
                    <div>{r.height}</div>
                    <div>{r.chest}</div>
                    <div>{r.waist}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Measurement definitions */}
          <div className="space-y-2 pt-1 text-[11px] sm:text-[13px] text-[#64748B]">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <span className="font-bold text-[#0B2A8A] min-w-[50px] sm:min-w-[55px]">Chest</span>
              <span>With arms relaxed at your child’s side, around the fullest part of the chest.</span>
            </div>
            <div className="flex items-start gap-2.5 sm:gap-3">
              <span className="font-bold text-[#0B2A8A] min-w-[50px] sm:min-w-[55px]">Waist</span>
              <span>Around the natural waist (not over trousers), near the belly button.</span>
            </div>
            <div className="flex items-start gap-2.5 sm:gap-3">
              <span className="font-bold text-[#0B2A8A] min-w-[50px] sm:min-w-[55px]">Height</span>
              <span>Standing in socks, feet together, back to a wall. Floor to top of the head.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default KitSizeGuideModal;
