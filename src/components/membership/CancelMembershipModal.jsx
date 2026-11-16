import React, { useState } from 'react';
import { X, Check, Info, ArrowRight } from 'lucide-react';
import Loader from '../Loader';
import { showError } from '../../../utils/swalHelper';

const mobileReasons = [
  'Moving away',
  'Cost',
  'Day or time',
  'Lost interest',
  'Too busy',
  'Other',
];

const desktopReasons = [
  'Health issue',
  'Moving away',
  'Cost',
  'Day/time clash',
  'Child lost interest',
  'Too busy',
  'Other',
];

const CancelMembershipModal = ({ isOpen, onClose, onSwitchToTransfer, booking, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [selectedReason, setSelectedReason] = useState('Day or time');
  const [cancellationType, setCancellationType] = useState('scheduled');
  const [additionalNotes, setAdditionalNotes] = useState('Tuesdays clash with swimming.');
  const [acknowledged, setAcknowledged] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  let parentData = null;
  try {
    parentData = JSON.parse(localStorage.getItem('parentData'));
  } catch {
    parentData = null;
  }

  const childName =
    booking?.student?.firstName ||
    booking?.student?.name ||
    booking?.students?.[0]?.studentFirstName ||
    booking?.students?.[0]?.firstName ||
    booking?.childName ||
    'Leo';
  const displayEmail = parentData?.email || 'NA';
  const venue =
    (typeof booking?.venue === 'object' ? booking?.venue?.name : booking?.venue) ||
    'Wimbledon';
  const planName = booking?.plan?.title || booking?.planName || booking?.serviceType || '12 months';

  const [hasCompleted, setHasCompleted] = useState(false);

  const handleResetAndClose = () => {
    const shouldRefresh = hasCompleted || step === 3;
    setStep(1);
    setAcknowledged(true);
    setHasCompleted(false);
    onClose();
    if (shouldRefresh) {
      onSuccess?.();
    }
  };

  /**
   * Submit cancellation request to POST api/parent/actions/weekly-classes/membership/request-to-cancel
   */
  const handleSubmitCancellation = async () => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('parentToken');
      const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const API_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

      const bookingId = Number(booking?.id);
      const studentId = Number(
        booking?.student?.id ||
        booking?.students?.[0]?.id ||
        booking?.studentId
      );
      const studentIds = studentId ? [studentId] : [];

      const today = new Date();
      const dd = String(today.getDate()).padStart(2, '0');
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const yyyy = today.getFullYear();
      const cancelDate = `${dd}-${mm}-${yyyy}`;

      const payload = {
        bookingId,
        studentIds,
        cancelReason: selectedReason,
        additionalNote: additionalNotes || 'Converting request to full cancel',
        cancellationType,
        cancelDate,
      };

      const myHeaders = new Headers();
      myHeaders.append('Content-Type', 'application/json');
      if (token) myHeaders.append('Authorization', `Bearer ${token}`);

      let res = await fetch(`${API_URL}api/parent/actions/weekly-classes/membership/request-to-cancel`, {
        method: 'POST',
        headers: myHeaders,
        body: JSON.stringify(payload),
      });

      if (!res.ok && !API_URL.includes('localhost:5000')) {
        try {
          const localRes = await fetch('http://localhost:5000/api/parent/actions/weekly-classes/membership/request-to-cancel', {
            method: 'POST',
            headers: myHeaders,
            body: JSON.stringify(payload),
          });
          if (localRes.ok) res = localRes;
        } catch (_) {}
      }

      const resData = await res.json().catch(() => null);

      if (res.ok && resData?.status !== false) {
        setHasCompleted(true);
        setStep(3);
      } else {
        const msg = resData?.message || resData?.error || 'Failed to submit cancellation request.';
        showError('Cancellation Failed', msg);
      }
    } catch (err) {
      console.warn('Cancellation API error:', err);
      showError('Cancellation Failed', err?.message || 'Network error occurred while submitting cancellation request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-end sm:items-center z-50 p-0 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-t-[28px] sm:rounded-3xl w-full max-w-xl p-5 sm:p-8 relative shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Mobile Pull Handle */}
        <div className="w-9 h-1 rounded-full bg-[#DCE4F2] mx-auto mb-2.5 sm:hidden" />

        {/* Close Button */}
        <button
          onClick={handleResetAndClose}
          aria-label="Close"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-[#EEF2FB] hover:bg-[#E1E8F7] text-[#042C89] flex items-center justify-center transition cursor-pointer"
        >
          <X size={14} strokeWidth={2.5} className="sm:hidden" />
          <X size={16} strokeWidth={3} className="hidden sm:inline" />
        </button>

        {/* Modal Header */}
        <div className="pr-8 sm:pr-12 pb-3 sm:pb-4 mb-3 sm:mb-4 border-b border-[#E8ECF5]">
          <h2 className="text-[15px] sm:text-2xl font-poppins font-bold text-[#042C89]">
            Cancel membership
          </h2>
          <p className="text-[10px] sm:text-sm text-[#797A88] mt-0.5 sm:mt-1">
            {childName} · {planName} · {venue}
          </p>
        </div>

        {/* Stepper */}
        <div className="mb-3.5 sm:mb-5">
          <p className="text-[8.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#00A6E3] mb-1.5 sm:mb-2">
            <span className="sm:hidden">
              {step === 1 ? 'STEP 1 OF 3 - YOUR REASON' : step === 2 ? 'STEP 2 OF 3 - YOUR PLAN' : 'STEP 3 OF 3 - DONE'}
            </span>
            <span className="hidden sm:inline">
              {step === 1 ? 'Step 1 of 3 · Your reason' : step === 2 ? 'Step 2 of 3 · Your plan' : 'Step 3 of 3 · Done'}
            </span>
          </p>
          <div className="flex gap-1.5 sm:gap-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`flex-1 h-1 sm:h-1.5 rounded-full transition-colors duration-300 ${
                  step >= n ? 'bg-[#00D084]' : 'bg-[#E6EAF6]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* ── STEP 1: REASON ── */}
        {step === 1 && (
          <div className="space-y-3 sm:space-y-5 animate-fadeIn">
            <div>
              <label className="block text-[11px] sm:text-sm font-bold text-[#042C89] mb-2 sm:mb-2.5">
                <span className="sm:hidden">Why are you canceling?</span>
                <span className="hidden sm:inline">Why would you like to cancel {childName}&apos;s membership?</span>
              </label>

              {/* Mobile 6-button grid */}
              <div className="sm:hidden grid grid-cols-2 gap-2">
                {mobileReasons.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedReason(r)}
                    className={`h-8 px-2 rounded-xl text-[10.5px] font-bold text-[#042C89] flex items-center justify-center transition cursor-pointer ${
                      selectedReason === r
                        ? 'bg-[#EAF5FC] border-[1.5px] border-[#042C89]'
                        : 'bg-white border border-[#DCE4F2] hover:border-[#B8C1DE]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              {/* Desktop reasons grid */}
              <div className="hidden sm:grid grid-cols-3 gap-2">
                {desktopReasons.map((r) => (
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

            {/* Optional Notes */}
            <div>
              <label className="block text-[10px] sm:text-sm font-bold text-[#042C89] mb-1.5 sm:mb-2">
                <span className="sm:hidden">Anything else? (optional)</span>
                <span className="hidden sm:inline">Anything else we should know? (optional)</span>
              </label>
              <textarea
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                rows={2}
                placeholder="Tuesdays clash with swimming."
                className="w-full p-2.5 sm:p-3.5 rounded-xl border border-[#DCE4F2] bg-white sm:bg-[#F8FAFD] text-[10.5px] sm:text-xs text-[#042C89] placeholder:text-[#797A88] focus:outline-none focus:border-[#042C89] resize-none h-14 sm:h-24"
              />
            </div>

            {/* Nudge Box */}
            <div
              onClick={() => {
                handleResetAndClose();
                if (onSwitchToTransfer) onSwitchToTransfer();
              }}
              className="px-3.5 py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl bg-[#F0F4FA] sm:bg-[#F3F6FB] flex items-center gap-2.5 sm:gap-3 cursor-pointer hover:bg-[#E8EFF8] transition"
            >
              <div className="w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-[#34353B] sm:bg-[#042C89] text-white flex items-center justify-center shrink-0">
                <Info size={11} strokeWidth={2.5} className="sm:hidden" />
                <Info size={14} strokeWidth={2.5} className="hidden sm:inline" />
              </div>
              <div className="text-[10px] sm:text-xs">
                <p className="font-bold text-[#042C89] leading-tight">Would a different day help?</p>
                <p className="text-[#797A88] text-[9px] sm:text-xs mt-0.5 leading-tight">
                  <span className="sm:hidden">Transfer to another class instead.</span>
                  <span className="hidden sm:inline">You can transfer to another class in a few clicks.</span>
                </p>
              </div>
            </div>

            {/* Actions */}
            {/* Mobile Action Button */}
            <div className="sm:hidden pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full h-11 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight size={14} strokeWidth={2.5} />
              </button>
            </div>

            {/* Desktop Actions */}
            <div className="hidden sm:flex pt-1 flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  handleResetAndClose();
                  if (onSwitchToTransfer) onSwitchToTransfer();
                }}
                className="text-xs font-bold text-[#00A6E3] hover:underline cursor-pointer text-left"
              >
                Transfer class instead
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-sm transition cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight size={16} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: YOUR PLAN ── */}
        {step === 2 && (
          <div className="space-y-3 sm:space-y-5 animate-fadeIn">
            {/* Desktop Cancellation Timing Choice */}
            <div className="hidden sm:block">
              <label className="block text-sm font-bold text-[#042C89] mb-2.5">
                Cancellation timing
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCancellationType('immediate')}
                  className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                    cancellationType === 'immediate'
                      ? 'bg-[#E3F4FC] border-2 border-[#042C89]'
                      : 'bg-white border-[#D9DEEF] hover:border-[#B8C1DE]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-[#042C89]">Immediate</span>
                    {cancellationType === 'immediate' && (
                      <div className="w-5 h-5 rounded-full bg-[#042C89] text-white flex items-center justify-center">
                        <Check size={12} strokeWidth={3.5} />
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#797A88]">Cancel membership immediately from today</p>
                </button>

                <button
                  type="button"
                  onClick={() => setCancellationType('scheduled')}
                  className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                    cancellationType === 'scheduled'
                      ? 'bg-[#E3F4FC] border-2 border-[#042C89]'
                      : 'bg-white border-[#D9DEEF] hover:border-[#B8C1DE]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-[#042C89]">Scheduled</span>
                    {cancellationType === 'scheduled' && (
                      <div className="w-5 h-5 rounded-full bg-[#042C89] text-white flex items-center justify-center">
                        <Check size={12} strokeWidth={3.5} />
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#797A88]">Turn off auto-renew at the end of the plan</p>
                </button>
              </div>
            </div>

            {/* Plan notice banner (matching mobile screenshot) */}
            <div className="bg-[#FEF5E7] rounded-xl p-3 sm:p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FBE3AE] text-[#8A5100] font-black text-xl flex items-center justify-center shrink-0">
                11
              </div>
              <div className="text-[#8A5100]">
                <p className="text-[10.5px] sm:text-sm font-bold leading-tight">
                  11 months left on {childName}&apos;s 12-month plan
                </p>
                <p className="text-[9px] sm:text-xs text-[#A66C1E] mt-0.5 leading-tight">
                  Can&apos;t be cancelled part-way.
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-[11px] sm:text-sm font-bold text-[#042C89] mb-2.5 sm:mb-3">
                <span className="sm:hidden">If you submit a cancellation</span>
                <span className="hidden sm:inline">
                  {cancellationType === 'immediate'
                    ? 'Immediate cancellation summary'
                    : 'What happens if you submit a scheduled cancellation'}
                </span>
              </h4>

              {/* Mobile 3-node timeline */}
              <div className="sm:hidden relative flex justify-between items-start mb-3.5 px-3">
                <div className="absolute top-[5px] left-5 right-5 h-0.5 bg-[#DCE4F2]" />

                <div className="relative flex flex-col items-center text-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#00D084] mb-1.5 z-10 ring-2 ring-white" />
                  <span className="text-[9px] font-bold text-[#042C89]">Today</span>
                  <span className="text-[8px] text-[#797A88]">Logged</span>
                </div>

                <div className="relative flex flex-col items-center text-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#00A6E3] mb-1.5 z-10 ring-2 ring-white" />
                  <span className="text-[9px] font-bold text-[#042C89]">11 payments</span>
                  <span className="text-[8px] text-[#797A88]">£51.99 a month</span>
                </div>

                <div className="relative flex flex-col items-center text-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#042C89] mb-1.5 z-10 ring-2 ring-white" />
                  <span className="text-[9px] font-bold text-[#042C89]">31 Oct 2027</span>
                  <span className="text-[8px] text-[#797A88]">Plan ends</span>
                </div>
              </div>

              {/* Desktop timeline if scheduled */}
              <div className="hidden sm:block">
                {cancellationType !== 'immediate' && (
                  <div className="relative flex justify-between items-start mb-4">
                    <div className="absolute top-[7px] left-2 right-2 h-0.5 bg-[#DCE4F2]" />

                    <div className="relative flex flex-col items-start">
                      <div className="w-4 h-4 rounded-full bg-[#00D084] mb-2" />
                      <span className="text-xs font-bold text-[#042C89]">Today</span>
                      <span className="text-[11px] text-[#797A88]">Cancellation logged</span>
                    </div>

                    <div className="relative flex flex-col items-center">
                      <div className="w-4 h-4 rounded-full bg-[#00D084] mb-2" />
                      <span className="text-xs font-bold text-[#042C89]">Ongoing</span>
                      <span className="text-[11px] text-[#797A88]">Current plan term</span>
                    </div>

                    <div className="relative flex flex-col items-end">
                      <div className="w-4 h-4 rounded-full bg-[#042C89] mb-2" />
                      <span className="text-xs font-bold text-[#042C89]">End of Term</span>
                      <span className="text-[11px] text-[#797A88]">Plan ends, no renewal</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bullet points */}
              <ul className="space-y-1.5 sm:space-y-2 text-[9.5px] sm:text-xs font-bold sm:font-semibold text-[#042C89]">
                <li className="flex items-center gap-2">
                  <Check size={12} className="text-[#00D084] shrink-0" strokeWidth={3} />
                  <span>{childName} keeps his classes until then</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={12} className="text-[#00D084] shrink-0" strokeWidth={3} />
                  <span>Your membership won&apos;t auto-renew</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={12} className="text-[#00D084] shrink-0" strokeWidth={3} />
                  <span>It cancels automatically on 31 Oct 2027</span>
                </li>
              </ul>
            </div>

            {/* Checkbox */}
            <label
              className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border cursor-pointer select-none transition ${
                acknowledged
                  ? 'border-[#00D084] bg-[#E6FAF2]'
                  : 'border-[#DCE4F2] bg-white hover:bg-[#F8FAFD]'
              }`}
            >
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="w-4 h-4 rounded accent-[#00D084]"
              />
              <span className="text-[9.5px] sm:text-xs font-bold text-[#042C89]">
                I understand payments continue until the end of my plan
              </span>
            </label>

            {/* Mobile Actions */}
            <div className="sm:hidden pt-1">
              <button
                type="button"
                disabled={!acknowledged || isSubmitting}
                onClick={handleSubmitCancellation}
                className="w-full h-11 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-40 text-white font-bold text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer mb-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader inline size="w-4 h-4" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <span>Submit cancellation</span>
                    <ArrowRight size={14} strokeWidth={2.5} />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-[11px] font-bold text-[#00A6E3] hover:underline block text-center w-full"
              >
                Back
              </button>
            </div>

            {/* Desktop Actions */}
            <div className="hidden sm:flex pt-1 items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-7 py-3.5 rounded-full border border-[#D9DEEF] text-[#042C89] font-bold text-sm hover:bg-[#F8FAFD] transition cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={!acknowledged || isSubmitting}
                onClick={handleSubmitCancellation}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm transition cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader inline size="w-4 h-4" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <span>Submit cancellation</span>
                    <ArrowRight size={16} strokeWidth={2.5} />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: DONE ── */}
        {step === 3 && (
          <div className="space-y-3 sm:space-y-5 text-center animate-fadeIn">
            <div className="w-12 h-12 rounded-full bg-[#E8FAF2] border border-[#BFEBD8] text-[#00D084] flex items-center justify-center mx-auto mb-2 sm:mb-4">
              <Check size={20} strokeWidth={3} className="text-[#00D084]" />
            </div>

            <div>
              <h3 className="text-[14px] sm:text-lg font-poppins font-bold text-[#042C89] leading-tight mb-1">
                Cancellation received
              </h3>
              <p className="text-[9.5px] sm:text-xs text-[#797A88] leading-tight max-w-[240px] sm:max-w-sm mx-auto mb-3 sm:mb-5">
                {childName}&apos;s membership won&apos;t auto-renew. It ends automatically on 31 Oct 2027.
              </p>
            </div>

            {/* Mobile summary card */}
            <div className="sm:hidden bg-[#F5F8FC] rounded-2xl p-3.5 text-left mb-2.5 space-y-2.5">
              <div>
                <span className="text-[9px] text-[#797A88] block">Last session</span>
                <span className="text-[10.5px] font-bold text-[#042C89] block">Tue 26 Oct 2027</span>
              </div>
              <div>
                <span className="text-[9px] text-[#797A88] block">Payments left</span>
                <span className="text-[10.5px] font-bold text-[#042C89] block">11 × £51.99 by Direct Debit</span>
              </div>
              <div>
                <span className="text-[9px] text-[#797A88] block">Plan ends</span>
                <span className="text-[10.5px] font-bold text-[#042C89] block">31 Oct 2027 · no renewal</span>
              </div>
            </div>

            {/* Desktop summary card */}
            <div className="hidden sm:block bg-[#F5F7FC] rounded-2xl p-5 text-left text-xs space-y-4">
              <div className="flex justify-between items-center gap-4">
                <span className="text-[#797A88] font-semibold">Cancellation type</span>
                <span className="font-bold text-[#042C89] text-right capitalize">
                  {cancellationType} cancellation
                </span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-[#797A88] font-semibold">Effective date</span>
                <span className="font-bold text-[#042C89] text-right">
                  {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-[#797A88] font-semibold">Future renewals</span>
                <span className="font-bold text-[#042C89] text-right">None · Deactivated</span>
              </div>
            </div>

            <p className="text-[9.5px] sm:text-[11px] text-[#797A88] text-center mb-3">
              <span className="sm:hidden">Changed your mind? Undo before the plan ends.</span>
              <span className="hidden sm:inline">
                Confirmation sent to {displayEmail} · Changed your mind? Contact support any time.
              </span>
            </p>

            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full h-11 sm:h-12 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-[13px] sm:text-sm transition cursor-pointer"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CancelMembershipModal;
