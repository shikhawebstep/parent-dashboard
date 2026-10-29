import React, { useState } from 'react';
import { X } from 'lucide-react';
import { showSuccess } from '../../../utils/swalHelper';

const CantMakeItModal = ({ isOpen, onClose, booking }) => {
  const [reason, setReason] = useState('Unwell');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const childName = booking?.students?.[0]?.firstName || booking?.childName || "Leo";
  const rawClassType = booking?.classType || booking?.serviceType || "";
  const className = /^weekly class/i.test(rawClassType) || !rawClassType
    ? `${childName}'s weekly class`
    : rawClassType;
  const venue =
    (typeof booking?.venue === 'object' ? booking?.venue?.name : booking?.venue) || "Wimbledon";
  const time = (booking?.time || "4:00 – 5:00pm").split(' · ')[0];
  const day = booking?.day || "TUE";
  const date = booking?.date || "28";
  const month = booking?.month || "OCT";

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      showSuccess("Coach Notified", `Coach has been informed that ${childName} will be away.`);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-[28px] p-7 max-w-[600px] w-full max-h-[calc(100vh-2rem)] overflow-y-auto shadow-2xl relative animate-scaleIn">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F0F3F9] hover:bg-[#E4E9F4] text-[#042C89] flex items-center justify-center transition cursor-pointer"
        >
          <X size={14} strokeWidth={3} />
        </button>

        {/* Header */}
        <div className="pb-3 mb-4 border-b border-[#042C89]/10 pr-10">
          <h2 className="text-[24px] font-poppins font-bold text-[#042C89] leading-tight">
            Can&apos;t make it?
          </h2>
          <p className="text-[14px] text-[#797A88] font-normal mt-1">
            Let the coach know {childName} won&apos;t be there.
          </p>
        </div>

        {/* Selected Session Preview */}
        <div className="bg-[#F6F8FC] rounded-2xl p-3 flex items-center gap-4 mb-4">
          <div className=" bg-[#FFDE14] min-w-[66px] min-h-[76px] rounded-3xl flex flex-col gap-0 items-center justify-center text-[#042C89] shrink-0">
            <span className="text-[13px] uppercase font-extrabold">{day}</span>
            <span className="text-[26px] font-gasoek font-normal leading-none">{date}</span>
            <span className="text-[13px] uppercase font-extrabold">{month}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-poppins font-bold text-[#042C89] truncate">{className}</p>
            <p className="text-[13px] text-[#797A88] font-normal mt-0.5">
              {venue} · {time}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Reason Selector */}
          <div>
            <label className="text-[15px] font-bold text-[#042C89] block mb-2">
              Why can&apos;t {childName} come?
            </label>
            <div className="flex gap-2">
              {['Unwell', 'Holiday', 'Other'].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={`flex-1 h-[52px] rounded-[18px] text-[14px] font-bold transition cursor-pointer ${
                    reason === item
                      ? 'border-2 border-[#042C89]  text-[#042C89] bg-[#EAF2FB]'
                      : 'border border-[#C9D3F0] text-[#282829] bg-white hover:bg-gray-50'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor's Note Upload */}
          <div className="mt-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[15px] font-bold text-[#042C89]">Doctor&apos;s note</span>
              <span className="text-[12px] text-[#797A88] font-bold">Only needed for a credit</span>
            </div>

            <label className="h-14 border-2 border-dashed border-[#00A6E3] bg-[#F4F8FD] rounded-xl flex items-center justify-center text-center cursor-pointer hover:bg-sky-50 transition">
              <input
                type="file"
                className="hidden"
                accept=".pdf,image/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <span className="text-[14px] font-bold text-[#00A6E3] px-3 truncate">
                {file ? file.name : "+   Upload a photo or PDF"}
              </span>
            </label>
          </div>

          {/* Amber Alert Info Box */}
          <div className="mt-4 bg-[#FEF3D9] rounded-2xl p-5 flex items-center gap-3 text-[13px] text-[#92400E]">
            <span className="w-[22px] h-[22px] rounded-full bg-[#B45309] text-white text-[13px] font-extrabold flex items-center justify-center shrink-0">
              !
            </span>
            <p className="leading-snug">
              <span className="font-bold block">Missed sessions aren&apos;t refunded or credited.</span>
              <span className="block font-normal">We only add a credit when a doctor&apos;s note is provided.</span>
            </p>
          </div>

          <a
            href="https://samba.com/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 text-[13px] font-bold text-[#00A6E3] hover:underline block text-left"
          >
            See our Terms and Conditions
          </a>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="mt-4 w-full h-11 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[16px] sm:text-sm transition disabled:opacity-70 cursor-pointer"
          >
            {submitting ? "Notifying coach..." : "Let the coach know"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CantMakeItModal;