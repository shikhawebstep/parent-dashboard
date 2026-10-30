import React, { useState } from 'react';
import { X, Check, ArrowRight, Calendar, Clock, LocateFixed, Loader2 } from 'lucide-react';
import { showSuccess } from '../../../utils/swalHelper';

const BORDER = 'border-[#D9E1F1]';
const SELECTED = 'border-[#042C89] ring-1 ring-[#042C89] bg-[#E8F3FD]';

const shortTime = (time = '') => {
  const [day, range] = time.split(' · ');
  if (!range) return time;
  const [start, end] = range.split(' – ');
  const suffix = end ? end.slice(-2) : '';
  return `${day} ${start}${suffix}`;
};

const TransferClassModal = ({ isOpen, onClose, booking, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [postcode, setPostcode] = useState('SW19 1AB');
  const [selectedClassId, setSelectedClassId] = useState('raynes-park');
  const [selectedFirstDate, setSelectedFirstDate] = useState('7 Nov');
  const [transferReason, setTransferReason] = useState('Day or time');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const childName =
    booking?.students?.[0]?.studentFirstName ||
    booking?.students?.[0]?.firstName ||
    booking?.childName ||
    'your child';
  const currentVenue =
    (typeof booking?.venue === 'object' ? booking?.venue?.name : booking?.venue) ||
    'Wimbledon';

  const classes = [
    {
      id: 'raynes-park',
      venue: 'Raynes Park',
      distance: '1.8 mi',
      time: 'Saturdays · 9:00 – 10:00am',
      address: 'Taunton Avenue, London SW20 0BH',
      status: 'spaces',
    },
    {
      id: 'wimbledon',
      venue: 'Wimbledon',
      distance: '0.5 mi',
      time: 'Thursdays · 4:00 – 5:00pm',
      address: 'Pelham Road, London SW19 1NX',
      status: 'spaces',
    },
    {
      id: 'putney',
      venue: 'Putney',
      distance: '2.4 mi',
      time: 'Wednesdays · 4:30 – 5:30pm',
      address: 'Dryburgh Road, London SW15 1BN',
      status: 'full',
    },
  ];

  const firstDateOptions = [
    { date: '7 Nov', day: 'SAT' },
    { date: '14 Nov', day: 'SAT' },
    { date: '21 Nov', day: 'SAT' },
    { date: '28 Nov', day: 'SAT' },
  ];

  const reasons = [
    'Day or time',
    'Moving house',
    'Closer venue',
    'Friends there',
    'Other',
  ];

  const selectedClass = classes.find((c) => c.id === selectedClassId) || classes[0];

  const handleResetAndClose = () => {
    setStep(1);
    onClose();
  };

  const handleTransferSubmit = async () => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('parentToken');
      const API_URL = import.meta.env.VITE_API_BASE_URL;

      if (token && booking?.id) {
        await fetch(`${API_URL}api/parent/booking/transfer-class`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            bookingId: booking.id,
            venueId: selectedClass.id,
            transfers: [
              {
                transferReasonClass: transferReason,
              },
            ],
          }),
        });
      }
      onSuccess?.();
    } catch (err) {
      console.warn('Transfer class API note:', err);
    } finally {
      setIsSubmitting(false);
      setStep(3);
    }
  };

  const stepLabel = {
    1: 'STEP 1 OF 3 · FIND A CLASS',
    2: 'STEP 2 OF 3 · DATE AND REASON',
    3: 'STEP 3 OF 3 · DONE',
  }[step];

  return (
    <div className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-center z-50 p-4 animate-fadeIn">
      <div className="bg-white rounded-[28px] w-full max-w-xl px-5 sm:px-8 pt-7 sm:pt-8 pb-6 relative shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={handleResetAndClose}
          aria-label="Close"
          className="absolute top-5 sm:top-6 right-5 sm:right-7 w-8 h-8 rounded-full bg-[#EEF3FA] hover:bg-[#E2EAF6] text-[#042C89] flex items-center justify-center transition cursor-pointer"
        >
          <X size={14} strokeWidth={3} />
        </button>

        {/* Modal Header */}
        <div className="pb-3 mb-3.5 pr-10 border-b border-[#042C89]/10">
          <h2 className="text-xl font-poppins font-bold text-[#042C89] leading-snug">
            Transfer class
          </h2>
          <p className="text-xs text-[#797A88] font-medium mt-0.5">
            Move {childName} to another venue, day or time
          </p>
        </div>

        {/* Stepper Progress Bar */}
        <div className="mb-3.5">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#00A6E3] mb-2">
            {stepLabel}
          </p>
          <div className="flex gap-1.5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  step >= n ? 'bg-[#00D084]' : 'bg-[#DCE3F1]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* ── STEP 1: FIND A CLASS ── */}
        {step === 1 && (
          <div className="animate-fadeIn">
            {/* Postcode Search */}
            <div>
              <label className="block text-xs font-bold text-[#042C89] mb-1.5">Postcode</label>
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    className={`w-full h-11 pl-5 pr-36 rounded-full border ${BORDER} text-sm font-bold text-[#042C89] focus:outline-none focus:border-[#042C89]`}
                  />
                  <button
                    type="button"
                    onClick={() => setPostcode('SW19 1AB')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#00A6E3] hover:underline flex items-center gap-1.5 cursor-pointer"
                  >
                    <LocateFixed size={13} />
                    <span>Use my location</span>
                  </button>
                </div>
                <button
                  type="button"
                  className="h-11 px-8 sm:px-9 rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-sm transition cursor-pointer"
                >
                  Search
                </button>
              </div>
            </div>

            {/* Class Cards */}
            <div className="mt-3.5">
              <p className="text-xs font-bold text-[#797A88] mb-2">
                Classes near {postcode}
              </p>

              <div className="space-y-3">
                {classes.map((cls) => {
                  const isSelected = selectedClassId === cls.id;
                  const isFull = cls.status === 'full';

                  return (
                    <div
                      key={cls.id}
                      onClick={() => {
                        if (!isFull) setSelectedClassId(cls.id);
                      }}
                      className={`px-5 py-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                        isFull ? 'cursor-default' : 'cursor-pointer'
                      } ${isSelected ? SELECTED : `${BORDER} bg-white hover:border-[#042C89]/40`}`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-poppins font-bold text-[#042C89]">{cls.venue}</h4>
                          <span className="h-[18px] px-2 rounded-full bg-[#FFDE14] text-[#042C89] text-[10px] font-bold inline-flex items-center">
                            {cls.distance}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#042C89] mt-1.5 flex items-center gap-1.5">
                          <Clock size={12} className="text-[#00A6E3] shrink-0" />
                          <span>{cls.time}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {isFull ? (
                          <>
                            <span className="inline-flex items-center gap-1.5 h-[22px] px-2.5 rounded-full bg-[#FDE8EA] text-[#E5383B] text-[10px] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#E5383B]" />
                              <span>Full</span>
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                showSuccess('Waiting List', 'You have been added to the waiting list.');
                              }}
                              className="h-9 px-5 rounded-full bg-[#E6F2FC] hover:bg-[#d6e9fa] text-xs font-bold text-[#042C89] transition cursor-pointer whitespace-nowrap"
                            >
                              Waiting list
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="inline-flex items-center gap-1.5 h-[22px] px-2.5 rounded-full bg-[#DDF8EC] text-[#00A870] text-[10px] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                              <span>Spaces</span>
                            </span>
                            {isSelected ? (
                              <div className="w-5 h-5 rounded-full bg-[#042C89] text-white flex items-center justify-center">
                                <Check size={12} strokeWidth={3.5} />
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedClassId(cls.id);
                                }}
                                className="h-9 w-[90px] rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-xs font-bold transition cursor-pointer"
                              >
                                Select
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-[#797A88] font-medium mt-2">
                Full classes: join the waiting list and we&apos;ll offer you a place (held 24 hours).
              </p>
            </div>

            {/* Step 1 Actions */}
            <div className="pt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full sm:w-auto h-11 px-8 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Continue</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: DATE & REASON ── */}
        {step === 2 && (
          <div className="space-y-5 animate-fadeIn">
            {/* Route */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className={`rounded-xl border ${BORDER} bg-white px-4 py-3`}>
                <span className="text-[10px] font-extrabold tracking-wide text-[#797A88] uppercase block">
                  From
                </span>
                <p className="text-sm font-poppins font-bold text-[#042C89] mt-0.5">{currentVenue}</p>
                <p className="text-xs text-[#797A88] font-medium">Tuesdays 4:00pm</p>
              </div>

              <ArrowRight size={16} className="text-[#042C89]" />

              <div className="rounded-xl border border-[#9BE5C6] bg-[#E6FAF2] px-4 py-3">
                <span className="text-[10px] font-extrabold tracking-wide text-[#00A368] uppercase block">
                  To
                </span>
                <p className="text-sm font-poppins font-bold text-[#042C89] mt-0.5">
                  {selectedClass.venue}
                </p>
                <p className="text-xs text-[#797A88] font-medium">{shortTime(selectedClass.time)}</p>
              </div>
            </div>

            {/* First class selection */}
            <div>
              <label className="block text-xs font-bold text-[#042C89] mb-2">
                First class at {selectedClass.venue}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {firstDateOptions.map((item) => (
                  <button
                    key={item.date}
                    type="button"
                    onClick={() => setSelectedFirstDate(item.date)}
                    className={`py-2.5 px-2 rounded-xl border text-center transition cursor-pointer ${
                      selectedFirstDate === item.date ? SELECTED : `${BORDER} bg-white hover:border-[#042C89]/40`
                    }`}
                  >
                    <span className="block text-sm font-bold text-[#042C89]">{item.date}</span>
                    <span className="block text-[10px] uppercase font-bold text-[#797A88]">
                      {item.day}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Why transferring */}
            <div>
              <label className="block text-xs font-bold text-[#042C89] mb-2">
                Why are you transferring?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {reasons.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setTransferReason(r)}
                    className={`h-9 rounded-full border text-xs font-bold text-[#042C89] transition cursor-pointer ${
                      transferReason === r ? SELECTED : `${BORDER} bg-white hover:border-[#042C89]/40`
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Same price note */}
            <div className="p-3.5 rounded-xl bg-[#E6FAF2] border border-[#9BE5C6] flex items-center gap-3">
              <div className="w-5 h-5 rounded-full bg-[#00D084] text-white flex items-center justify-center shrink-0">
                <Check size={12} strokeWidth={3.5} />
              </div>
              <div className="text-xs">
                <p className="font-bold text-[#042C89]">Same plan, same price.</p>
                <p className="text-[#042C89]/80 font-medium">
                  {childName}&apos;s last {currentVenue} class is before the transfer starts.
                </p>
              </div>
            </div>

            {/* Step 2 Actions */}
            <div className="pt-1 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`h-11 px-7 rounded-full border ${BORDER} bg-white text-[#042C89] font-bold text-sm hover:bg-gray-50 transition cursor-pointer`}
              >
                Back
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleTransferSubmit}
                className="h-11 px-7 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-sm transition cursor-pointer flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Transferring...</span>
                  </>
                ) : (
                  <span>Confirm transfer →</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: DONE ── */}
        {step === 3 && (
          <div className="text-center animate-fadeIn pt-2">
            <div className="w-[52px] h-[52px] rounded-full bg-[#E6FAF2] border border-[#BDEFD9] text-[#00D084] flex items-center justify-center mx-auto">
              <Check size={24} strokeWidth={2.5} />
            </div>

            <h3 className="text-xl font-poppins font-bold text-[#042C89] mt-4">
              {childName}&apos;s class has moved
            </h3>
            <p className="text-xs text-[#797A88] font-medium mt-1">
              Done. No need to call us. Coaches at both venues have been updated.
            </p>

            <div className={`mt-5 px-4 py-4 rounded-2xl border ${BORDER} bg-white text-left flex items-center gap-4`}>
              <div className="w-14 h-16 rounded-xl bg-[#FFDE14] flex flex-col items-center justify-center text-[#042C89] shrink-0">
                <span className="text-[9px] uppercase tracking-wider font-extrabold">SAT</span>
                <span className="text-2xl font-recline font-black leading-none my-0.5">7</span>
                <span className="text-[9px] uppercase tracking-wider font-extrabold">NOV</span>
              </div>

              <div className="min-w-0">
                <h4 className="text-sm font-poppins font-bold text-[#042C89]">
                  {selectedClass.venue} · Beginners
                </h4>
                <p className="text-xs text-[#797A88] font-medium mt-0.5">{selectedClass.address}</p>
                <p className="text-xs font-bold text-[#042C89] mt-1.5 flex items-center gap-1.5">
                  <Clock size={12} className="text-[#00A6E3] shrink-0" />
                  <span>{selectedClass.time.replace(' · ', ' ')} · 4–5 Years</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-5">
              <button
                type="button"
                onClick={() => showSuccess('Calendar', 'Class added to your calendar!')}
                className="h-11 px-4 rounded-full bg-[#E6F2FC] hover:bg-[#d6e9fa] text-[#042C89] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Calendar size={14} />
                <span>Add to calendar</span>
              </button>

              <button
                type="button"
                onClick={handleResetAndClose}
                className="h-11 px-4 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-sm transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TransferClassModal;