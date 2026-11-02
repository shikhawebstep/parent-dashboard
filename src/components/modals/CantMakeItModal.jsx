import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import { showSuccess, showWarning } from '../../../utils/swalHelper';

const CantMakeItModal = ({ isOpen, onClose, booking, onSuccess }) => {
  const [reason, setReason] = useState('Unwell');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const childName =
    booking?.students?.[0]?.studentFirstName ||
    booking?.students?.[0]?.firstName ||
    booking?.childName ||
    "Leo";
  const rawClassType = booking?.classType || booking?.serviceType || "";
  const className = /^weekly class/i.test(rawClassType) || !rawClassType
    ? `${childName}'s weekly class`
    : rawClassType;
  const venue =
    (typeof booking?.venue === 'object' ? booking?.venue?.name : booking?.venue) ||
    booking?.venueName ||
    "Wimbledon";
  const time = (booking?.time || "4:00 – 5:00pm").split(' · ')[0];
  const day = booking?.day || "TUE";
  const date = booking?.date || "28";
  const month = booking?.month || "OCT";

  const isEligibleForCredit = reason.toLowerCase() === 'unwell' && !!file;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);

    setTimeout(() => {
      setSubmitting(false);

      if (isEligibleForCredit) {
        showSuccess(
          "Credit Approved & Coach Notified",
          `Doctor's note received. 1 class credit has been added to your account, and the coach has been notified that ${childName} will be absent.`
        );
        onSuccess?.({ creditIssued: true, childName, date, reason });
      } else {
        showSuccess(
          "Coach Notified",
          `The coach has been informed that ${childName} will not attend on ${day} ${date} ${month}.`
        );
        onSuccess?.({ creditIssued: false, childName, date, reason });
      }

      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-[28px] p-6 sm:p-7 max-w-[600px] w-full max-h-[calc(100vh-2rem)] overflow-y-auto no-scrollbar shadow-2xl relative animate-scaleIn">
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
          <h2 className="text-[22px] sm:text-[24px] font-poppins font-bold text-[#042C89] leading-tight">
            Can&apos;t make it?
          </h2>
          <p className="text-[13px] sm:text-[14px] text-[#797A88] font-normal mt-1">
            Let the coach know {childName} won&apos;t be there.
          </p>
        </div>

        {/* Selected Session Preview */}
        <div className="bg-[#F6F8FC] rounded-2xl p-3 sm:p-4 flex items-center gap-4 mb-4">
          <div className="bg-[#FFDE14] min-w-[66px] min-h-[76px] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0">
            <span className="text-[12px] uppercase font-extrabold">{day}</span>
            <span className="text-[26px] font-gasoek font-normal leading-none my-0.5">{date}</span>
            <span className="text-[12px] uppercase font-extrabold">{month}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-poppins font-bold text-[#042C89] truncate">{className}</p>
            <p className="text-[13px] text-[#797A88] font-normal mt-0.5">
              {venue} · {time}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Reason Selector */}
          <div>
            <label className="text-[14px] sm:text-[15px] font-bold text-[#042C89] block mb-2">
              Why can&apos;t {childName} come?
            </label>
            <div className="flex gap-2">
              {['Unwell', 'Holiday', 'Other'].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={`flex-1 h-[48px] sm:h-[52px] rounded-[18px] text-[13px] sm:text-[14px] font-bold transition cursor-pointer ${
                    reason === item
                      ? 'border-2 border-[#042C89] text-[#042C89] bg-[#EAF2FB]'
                      : 'border border-[#C9D3F0] text-[#282829] bg-white hover:bg-gray-50'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor's Note Upload (always available, specifically highlighted for Unwell) */}
          <div className="mt-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[14px] sm:text-[15px] font-bold text-[#042C89]">
                Doctor&apos;s note
              </span>
              <span className="text-[11px] sm:text-[12px] text-[#00A870] font-bold bg-[#E8FAF2] px-2.5 py-0.5 rounded-full">
                {isEligibleForCredit ? "+1 Class credit eligible" : "Only needed for credit"}
              </span>
            </div>

            <label className="h-14 border-2 border-dashed border-[#00A6E3] bg-[#F4F8FD] rounded-xl flex items-center justify-center text-center cursor-pointer hover:bg-sky-50 transition px-3">
              <input
                type="file"
                className="hidden"
                accept=".pdf,image/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <span className="text-[13px] sm:text-[14px] font-bold text-[#00A6E3] truncate">
                {file ? `✓ ${file.name}` : "+ Upload a doctor's note or medical proof"}
              </span>
            </label>
          </div>

          {/* Additional Note */}
          <div>
            <label className="text-[13px] sm:text-[14px] font-bold text-[#042C89] block mb-1">
              Message for coach (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. recovering from cold, will be back next week"
              className="w-full h-11 px-4 rounded-xl border border-[#C9D3F0] bg-white text-xs text-[#042C89] focus:outline-none focus:border-[#042C89]"
            />
          </div>

          {/* Alert / Eligibility notice */}
          {isEligibleForCredit ? (
            <div className="bg-[#E6FAF2] border border-[#A7E8CD] rounded-2xl p-4 flex items-center gap-3 text-[13px] text-[#042C89]">
              <CheckCircle2 size={20} className="text-[#00D084] shrink-0" />
              <p className="leading-snug">
                <span className="font-bold block">Credit eligible</span>
                <span className="block text-[#797A88]">
                  Uploading your doctor&apos;s note allows 1 replacement class credit to be added to your account.
                </span>
              </p>
            </div>
          ) : (
            <div className="bg-[#FEF3D9] rounded-2xl p-4 flex items-center gap-3 text-[13px] text-[#92400E]">
              <AlertCircle size={20} className="text-[#B45309] shrink-0" />
              <p className="leading-snug">
                <span className="font-bold block">Missed sessions aren&apos;t refunded or credited.</span>
                <span className="block font-normal">
                  We add a class credit when a valid doctor&apos;s note is provided for illness.
                </span>
              </p>
            </div>
          )}

          <a
            href="https://samba.com/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[12px] font-bold text-[#00A6E3] hover:underline block text-left"
          >
            See our attendance &amp; credit terms
          </a>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[15px] sm:text-base transition disabled:opacity-70 cursor-pointer shadow-sm"
          >
            {submitting ? "Notifying coach..." : "Let the coach know"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CantMakeItModal;