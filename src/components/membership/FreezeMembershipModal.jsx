import React, { useState, useMemo } from 'react';
import { X, Snowflake, ArrowRight } from 'lucide-react';
import Loader from '../Loader';
import { showError, showSuccess } from '../../../utils/swalHelper';

const reasons = [
  'Student traveling abroad',
  'Injury or illness',
  'Holiday',
  'School or exams',
  'Other',
];

const generateFreezeDateOptions = () => {
  const options = [];
  const today = new Date();
  for (let i = 1; i <= 4; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i * 7);
    const startStr = d.toISOString().split('T')[0];

    const reactivateDate = new Date(d);
    reactivateDate.setMonth(reactivateDate.getMonth() + 1);
    const reactivateStr = reactivateDate.toISOString().split('T')[0];

    const lastFrozenDate = new Date(reactivateDate);
    lastFrozenDate.setDate(lastFrozenDate.getDate() - 1);

    const labelDate = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const dayName = d.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase();
    const fullStart = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const fullLast = lastFrozenDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const fullBack = reactivateDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

    options.push({
      date: labelDate,
      day: dayName,
      startDate: startStr,
      reactivateDate: reactivateStr,
      start: fullStart,
      last: fullLast,
      back: fullBack,
    });
  }
  return options;
};

const FreezeMembershipModal = ({ isOpen, onClose, booking, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [selectedReason, setSelectedReason] = useState('Student traveling abroad');
  const startDateOptions = useMemo(() => generateFreezeDateOptions(), []);
  const [selectedStartDate, setSelectedStartDate] = useState(startDateOptions[0]?.date || '3 Nov');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const childName =
    booking?.student?.name ||
    booking?.student?.firstName ||
    booking?.students?.[0]?.studentFirstName ||
    booking?.students?.[0]?.firstName ||
    booking?.childName ||
    'your child';

  const currentSelection =
    startDateOptions.find((d) => d.date === selectedStartDate) || startDateOptions[0];

  const handleResetAndClose = () => {
    setStep(1);
    onClose();
  };

  /**
   * Submit freeze request to POST api/parent/actions/weekly-classes/membership/freeze
   */
  const handleFreezeSubmit = async () => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('parentToken');
      const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const API_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

      const bookingId = Number(booking?.id);
      const payload = {
        bookingId,
        freezeStartDate: currentSelection.startDate,
        freezeDurationMonths: 1,
        reactivateOn: currentSelection.reactivateDate,
        reasonForFreezing: selectedReason,
      };

      const myHeaders = new Headers();
      myHeaders.append('Content-Type', 'application/json');
      if (token) myHeaders.append('Authorization', `Bearer ${token}`);

      let res = await fetch(`${API_URL}api/parent/actions/weekly-classes/membership/freeze`, {
        method: 'POST',
        headers: myHeaders,
        body: JSON.stringify(payload),
      });

      if (!res.ok && !API_URL.includes('localhost:5000')) {
        try {
          const localRes = await fetch('http://localhost:5000/api/parent/actions/weekly-classes/membership/freeze', {
            method: 'POST',
            headers: myHeaders,
            body: JSON.stringify(payload),
          });
          if (localRes.ok) res = localRes;
        } catch (_) {}
      }

      const resData = await res.json().catch(() => null);

      if (res.ok && resData?.status !== false) {
        onSuccess?.();
        setStep(2);
      } else {
        const msg = resData?.message || resData?.error || 'Failed to freeze membership.';
        showError('Freeze Failed', msg);
      }
    } catch (err) {
      console.warn('Freeze API error:', err);
      showError('Freeze Failed', err?.message || 'Network error occurred while freezing membership.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-center z-50 p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl w-full max-w-xl p-6 sm:p-8 relative shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={handleResetAndClose}
          aria-label="Close"
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[#EEF2FB] hover:bg-[#E1E8F7] text-[#042C89] flex items-center justify-center transition cursor-pointer"
        >
          <X size={16} strokeWidth={3} />
        </button>

        {/* Modal Header */}
        <div className="pr-12 pb-4 mb-4 border-b border-[#E8ECF5]">
          <h2 className="text-xl sm:text-2xl font-poppins font-bold text-[#042C89]">
            Freeze membership
          </h2>
          <p className="text-sm text-[#797A88] mt-1">
            Pause {childName}&apos;s classes for 1 month
          </p>
        </div>

        {/* Stepper */}
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#00A6E3] mb-2">
            {step === 1 ? 'Step 1 of 2 · Freeze details' : 'Step 2 of 2 · Done'}
          </p>
          <div className="flex gap-1.5">
            <div className="flex-1 h-1.5 rounded-full bg-[#00D084]" />
            <div
              className={`flex-1 h-1.5 rounded-full transition-colors duration-300 ${
                step >= 2 ? 'bg-[#00D084]' : 'bg-[#E6EAF6]'
              }`}
            />
          </div>
        </div>

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <div className="space-y-5 animate-fadeIn">
            {/* Freezes used */}
            <div className="px-4 py-3.5 rounded-2xl bg-[#E3F4FC] flex items-center gap-3.5">
              <Snowflake size={18} strokeWidth={2.5} className="text-[#042C89] shrink-0 ml-1" />
              <div>
                <p className="text-sm font-bold text-[#042C89]">Freezes used this year: {booking?.freezesUsed || 0} of 2</p>
                <p className="text-xs text-[#797A88] mt-0.5">Each freeze is 1 month at a time (max 2 per year). Freezing extends your membership term.</p>
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm font-bold text-[#042C89] mb-2.5">
                Why do you need to freeze?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {reasons.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedReason(r)}
                    className={`py-3 px-2 rounded-xl text-xs font-bold text-[#042C89] border transition cursor-pointer ${
                      selectedReason === r
                        ? 'bg-[#E3F4FC] border-2 border-[#042C89]'
                        : 'bg-white border-[#D9DEEF] hover:border-[#B8C1DE]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Start date */}
            <div>
              <label className="block text-sm font-bold text-[#042C89] mb-2.5">
                When should the freeze start?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
                {startDateOptions.map((item) => (
                  <button
                    key={item.date}
                    type="button"
                    onClick={() => setSelectedStartDate(item.date)}
                    className={`py-3 px-2 rounded-xl border text-center transition cursor-pointer ${
                      selectedStartDate === item.date
                        ? 'bg-[#E3F4FC] border-2 border-[#042C89]'
                        : 'bg-white border-[#D9DEEF] hover:border-[#B8C1DE]'
                    }`}
                  >
                    <span className="block text-sm font-extrabold text-[#042C89]">{item.date}</span>
                    <span className="block text-[10px] uppercase text-[#797A88]">{item.day}</span>
                  </button>
                ))}
              </div>

              {/* Timeline */}
              <div className="relative flex justify-between items-start">
                <div className="absolute top-[7px] left-2 right-2 h-0.5 bg-[#DCE4F2]" />

                <div className="relative flex flex-col items-start">
                  <div className="w-4 h-4 rounded-full bg-[#00A6E3] mb-2" />
                  <span className="text-xs font-bold text-[#042C89]">{currentSelection.start}</span>
                  <span className="text-[11px] text-[#797A88]">Freeze starts</span>
                </div>

                <div className="relative flex flex-col items-center">
                  <div className="w-4 h-4 rounded-full bg-[#00A6E3] mb-2" />
                  <span className="text-xs font-bold text-[#042C89]">{currentSelection.last}</span>
                  <span className="text-[11px] text-[#797A88]">Last frozen week</span>
                </div>

                <div className="relative flex flex-col items-end">
                  <div className="w-4 h-4 rounded-full bg-[#00D084] mb-2" />
                  <span className="text-xs font-bold text-[#042C89]">{currentSelection.back}</span>
                  <span className="text-[11px] text-[#797A88]">{childName} is back</span>
                </div>
              </div>
            </div>

            {/* Direct Debit notice */}
            <div className="px-4 py-3.5 rounded-2xl bg-[#FEF3DC] flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-[#8A5100] flex items-center justify-center shrink-0">
                <span className="w-2 h-2.5 border-x-2 border-white" />
              </div>
              <div className="text-xs text-[#8A5100]">
                <p className="font-bold">Freezing doesn&apos;t skip a payment.</p>
                <p className="mt-0.5">
                  Your Direct Debit carries on and we add 1 month to the end of your plan.
                </p>
              </div>
            </div>

            {/* Action */}
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFreezeSubmit}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-sm transition cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader inline size="w-4 h-4" />
                    <span>Freezing...</span>
                  </>
                ) : (
                  <>
                    <span>Freeze membership</span>
                    <ArrowRight size={16} strokeWidth={2.5} />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2 ── */}
        {step === 2 && (
          <div className="space-y-5 text-center animate-fadeIn">
            <div className="w-12 h-12 rounded-full bg-[#E3F4FC] text-[#042C89] flex items-center justify-center mx-auto">
              <Snowflake size={22} strokeWidth={2.5} />
            </div>

            <div>
              <h3 className="text-lg font-poppins font-bold text-[#042C89]">
                {childName}&apos;s membership is frozen
              </h3>
              <p className="text-xs text-[#797A88] mt-1">
                {currentSelection.start} – {currentSelection.last}. See you back on{' '}
                {currentSelection.back}.
              </p>
            </div>

            <div className="bg-[#F5F7FC] rounded-2xl p-5 text-left text-xs space-y-4">
              <div className="flex justify-between items-center gap-4">
                <span className="text-[#797A88] font-semibold">Plan now ends</span>
                <span className="font-bold text-[#042C89] text-right">
                  Extended by 1 month
                </span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-[#797A88] font-semibold">Payments</span>
                <span className="font-bold text-[#042C89] text-right">
                  Carry on as normal on the 1st
                </span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-[#797A88] font-semibold">Freezes left this year</span>
                <span className="font-bold text-[#042C89] text-right">1 of 2</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-sm transition cursor-pointer"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FreezeMembershipModal;