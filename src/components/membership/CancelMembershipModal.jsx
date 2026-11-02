import React, { useState } from 'react';
import { X, Check, Info, ArrowRight, Loader2 } from 'lucide-react';
import { showError, showSuccess } from '../../../utils/swalHelper';

const reasons = [
  'Health issue',
  'Moving away',
  'Cost',
  'Day/time clash',
  'Child lost interest',
  'Too busy',
  'Other',
];

const stepLabels = {
  1: 'Step 1 of 3 · Your reason',
  2: 'Step 2 of 3 · Your plan',
  3: 'Step 3 of 3 · Done',
};

const CancelMembershipModal = ({ isOpen, onClose, onSwitchToTransfer, booking, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [selectedReason, setSelectedReason] = useState('Health issue');
  const [cancellationType, setCancellationType] = useState('immediate');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  let parentData = null;
  try {
    parentData = JSON.parse(localStorage.getItem('parentData'));
  } catch {
    parentData = null;
  }

  const childName =
    booking?.student?.name ||
    booking?.student?.firstName ||
    booking?.students?.[0]?.studentFirstName ||
    booking?.students?.[0]?.firstName ||
    booking?.childName ||
    'your child';
  const displayEmail = parentData?.email || 'your registered email';
  const venue =
    (typeof booking?.venue === 'object' ? booking?.venue?.name : booking?.venue) ||
    'Wimbledon';
  const planName = booking?.plan?.title || booking?.planName || booking?.serviceType || '12-month plan';

  const handleResetAndClose = () => {
    setStep(1);
    setAcknowledged(false);
    onClose();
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
        onSuccess?.();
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
            Cancel membership
          </h2>
          <p className="text-sm text-[#797A88] mt-1">
            {childName} · {planName} · {venue}
          </p>
        </div>

        {/* Stepper */}
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#00A6E3] mb-2">
            {stepLabels[step]}
          </p>
          <div className="flex gap-1.5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`flex-1 h-1.5 rounded-full transition-colors duration-300 ${
                  step >= n ? 'bg-[#00D084]' : 'bg-[#E6EAF6]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* ── STEP 1: REASON ── */}
        {step === 1 && (
          <div className="space-y-5 animate-fadeIn">
            <div>
              <label className="block text-sm font-bold text-[#042C89] mb-2.5">
                Why would you like to cancel {childName}&apos;s membership?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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

            {/* Optional Notes */}
            <div>
              <label className="block text-sm font-bold text-[#042C89] mb-2">
                Anything else we should know? (optional)
              </label>
              <textarea
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                rows={3}
                placeholder="e.g. Schedule clash with other activities"
                className="w-full p-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFD] text-xs text-[#042C89] placeholder:text-[#797A88] focus:outline-none focus:border-[#042C89] resize-none"
              />
            </div>

            {/* Nudge Box */}
            <div className="px-4 py-3.5 rounded-2xl bg-[#F3F6FB] flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-[#042C89] text-white flex items-center justify-center shrink-0">
                <Info size={14} strokeWidth={2.5} />
              </div>
              <div className="text-xs">
                <p className="font-bold text-[#042C89]">Would a different day help?</p>
                <p className="text-[#797A88] mt-0.5">
                  You can transfer to another class in a few clicks.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-1 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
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
                Continue
                <ArrowRight size={16} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: YOUR PLAN ── */}
        {step === 2 && (
          <div className="space-y-5 animate-fadeIn">
            {/* Cancellation Type Choice */}
            <div>
              <label className="block text-sm font-bold text-[#042C89] mb-2.5">
                Cancellation timing
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

            {cancellationType === 'immediate' ? (
              <div className="px-4 py-3.5 rounded-2xl bg-[#FDE8EA] border border-[#F5A3A8] flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#E5383B] text-white font-bold text-lg flex items-center justify-center shrink-0">
                  !
                </div>
                <div className="text-[#8B0000]">
                  <p className="text-sm font-bold">Immediate Cancellation</p>
                  <p className="text-xs mt-0.5">
                    {childName}&apos;s membership and classes will stop immediately from today.
                  </p>
                </div>
              </div>
            ) : (
              <div className="px-4 py-3.5 rounded-2xl bg-[#FEF3DC] flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#FBE3AE] text-[#8A5100] font-black text-2xl flex items-center justify-center shrink-0">
                  11
                </div>
                <div className="text-[#8A5100]">
                  <p className="text-sm font-bold">Scheduled Cancellation</p>
                  <p className="text-xs mt-0.5">
                    {childName}&apos;s membership will continue until the end of the term and will not auto-renew.
                  </p>
                </div>
              </div>
            )}

            <div>
              <h4 className="text-sm font-bold text-[#042C89] mb-3">
                {cancellationType === 'immediate'
                  ? 'Immediate cancellation summary'
                  : 'What happens if you submit a scheduled cancellation'}
              </h4>

              {cancellationType === 'immediate' ? (
                <ul className="space-y-2 text-xs font-semibold text-[#042C89]">
                  {[
                    `Classes for ${childName} will stop immediately from today`,
                    'Direct Debit / recurring payment schedule will be deactivated',
                    'Confirmation email will be sent to your registered address',
                  ].map((text) => (
                    <li key={text} className="flex items-center gap-2">
                      <Check size={15} className="text-[#00D084] shrink-0" strokeWidth={3} />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <>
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

                  <ul className="space-y-2 text-xs font-semibold text-[#042C89]">
                    {[
                      `${childName} keeps their place and classes until the end of the plan`,
                      'Your membership will not auto-renew',
                      'It cancels automatically at the end of the plan term',
                    ].map((text) => (
                      <li key={text} className="flex items-center gap-2">
                        <Check size={15} className="text-[#00D084] shrink-0" strokeWidth={3} />
                        <span>{text}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <label
              className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border cursor-pointer select-none transition ${
                acknowledged
                  ? 'border-[#00D084] bg-[#E6FAF2]'
                  : 'border-[#D9DEEF] bg-white hover:bg-[#F8FAFD]'
              }`}
            >
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="w-4 h-4 rounded accent-[#00D084]"
              />
              <span className="text-xs font-bold text-[#042C89]">
                {cancellationType === 'immediate'
                  ? 'I confirm I want to cancel this membership immediately'
                  : 'I understand payments continue until the end of my plan'}
              </span>
            </label>

            <div className="pt-1 flex items-center justify-between gap-3">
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
                    <Loader2 size={16} className="animate-spin" />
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
          <div className="space-y-5 text-center animate-fadeIn">
            <div className="w-12 h-12 rounded-full bg-[#E6FAF2] border border-[#BFEBD8] text-[#00D084] flex items-center justify-center mx-auto">
              <Check size={22} strokeWidth={3} />
            </div>

            <div>
              <h3 className="text-lg font-poppins font-bold text-[#042C89]">
                {cancellationType === 'immediate' ? 'Membership cancelled' : 'Cancellation received'}
              </h3>
              <p className="text-xs text-[#797A88] mt-1 max-w-sm mx-auto">
                {cancellationType === 'immediate'
                  ? `${childName}'s membership has been cancelled immediately.`
                  : `${childName}'s membership won't auto-renew. It ends automatically at the end of the term.`}
              </p>
            </div>

            <div className="bg-[#F5F7FC] rounded-2xl p-5 text-left text-xs space-y-4">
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

            <p className="text-[11px] text-[#797A88]">
              Confirmation sent to {displayEmail} · Changed your mind? Contact support any time.
            </p>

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

export default CancelMembershipModal;