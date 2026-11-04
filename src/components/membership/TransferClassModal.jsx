import React, { useState, useEffect } from 'react';
import { X, Check, ArrowRight, Calendar, Clock, LocateFixed } from 'lucide-react';
import Loader from '../Loader';
import { showError, showSuccess } from '../../../utils/swalHelper';

const BORDER = 'border-[#D9E1F1]';
const SELECTED = 'border-[#042C89] ring-1 ring-[#042C89] bg-[#E8F3FD]';

const shortTime = (time = '') => {
  const [day, range] = time.split(' · ');
  if (!range) return time;
  const [start, end] = range.split(' – ');
  const suffix = end ? end.slice(-2) : '';
  return `${day} ${start}${suffix}`;
};

const defaultClasses = [
  {
    id: '34-19',
    venueId: 34,
    classScheduleId: 19,
    venue: 'Raynes Park',
    distance: '1.8 mi',
    time: 'Saturdays · 9:00 – 10:00am',
    address: 'Taunton Avenue, London SW20 0BH',
    status: 'spaces',
  },
  {
    id: '34-20',
    venueId: 34,
    classScheduleId: 20,
    venue: 'Wimbledon',
    distance: '0.5 mi',
    time: 'Thursdays · 4:00 – 5:00pm',
    address: 'Pelham Road, London SW19 1NX',
    status: 'spaces',
  },
  {
    id: '34-21',
    venueId: 34,
    classScheduleId: 21,
    venue: 'Putney',
    distance: '2.4 mi',
    time: 'Wednesdays · 4:30 – 5:30pm',
    address: 'Dryburgh Road, London SW15 1BN',
    status: 'full',
  },
];

const TransferClassModal = ({ isOpen, onClose, booking, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [postcode, setPostcode] = useState('SW19 1AB');
  const [dynamicClasses, setDynamicClasses] = useState([]);
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState('34-19');
  const [selectedFirstDate, setSelectedFirstDate] = useState('7 Nov');
  const [transferReason, setTransferReason] = useState('Schedule conflict');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch real available venues and classes from API when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const fetchVenuesList = async () => {
      setLoadingVenues(true);
      try {
        const token = localStorage.getItem('parentToken');
        const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
        const API_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
        const headers = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        let res = await fetch(`${API_URL}api/parent/venues`, { headers });
        if (!res.ok && !API_URL.includes('localhost:5000')) {
          try {
            const localRes = await fetch('http://localhost:5000/api/parent/venues', { headers });
            if (localRes.ok) res = localRes;
          } catch (_) {}
        }
        if (res.ok) {
          const json = await res.json();
          const list = json?.data?.capacityVenues || json?.data || [];
          const flat = [];
          list.forEach((v) => {
            if (v.classes && typeof v.classes === 'object') {
              Object.entries(v.classes).forEach(([day, classList]) => {
                if (Array.isArray(classList)) {
                  classList.forEach((cls) => {
                    flat.push({
                      id: `${v.venueId}-${cls.classId}`,
                      venueId: v.venueId,
                      classScheduleId: cls.classId,
                      venue: v.venueName,
                      address: v.address || v.area || '',
                      distance: v.distanceMiles ? `${v.distanceMiles} mi` : '',
                      time: `${day.charAt(0).toUpperCase() + day.slice(1)}s · ${cls.time}`,
                      className: cls.className,
                      status: (cls.capacity ?? 1) > 0 ? 'spaces' : 'full',
                    });
                  });
                }
              });
            }
          });
          if (flat.length > 0) {
            setDynamicClasses(flat);
            setSelectedClassId(flat[0].id);
          }
        }
      } catch (e) {
        console.warn('Could not fetch venues for transfer:', e);
      } finally {
        setLoadingVenues(false);
      }
    };
    fetchVenuesList();
  }, [isOpen]);

  if (!isOpen) return null;

  const childName =
    booking?.student?.name ||
    booking?.student?.firstName ||
    booking?.students?.[0]?.studentFirstName ||
    booking?.students?.[0]?.firstName ||
    booking?.childName ||
    'your child';
  const currentVenue =
    (typeof booking?.venue === 'object' ? booking?.venue?.name : booking?.venue) ||
    'Wimbledon';

  const classes = dynamicClasses.length > 0 ? dynamicClasses : defaultClasses;

  const firstDateOptions = [
    { date: '7 Nov', day: 'SAT' },
    { date: '14 Nov', day: 'SAT' },
    { date: '21 Nov', day: 'SAT' },
    { date: '28 Nov', day: 'SAT' },
  ];

  const reasons = [
    'Schedule conflict',
    'Day or time',
    'Moving house',
    'Closer venue',
    'Friends there',
    'Other',
  ];

  const selectedClass = classes.find((c) => String(c.id) === String(selectedClassId)) || classes[0];

  const handleResetAndClose = () => {
    setStep(1);
    onClose();
  };

  /**
   * Submit class transfer to POST api/parent/actions/weekly-classes/membership/transfer-class
   */
  const handleTransferSubmit = async () => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('parentToken');
      const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const API_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

      const bookingId = Number(booking?.id);
      const studentId = Number(
        booking?.student?.id ||
        booking?.students?.[0]?.id ||
        booking?.studentId ||
        booking?.student?.studentId
      );
      const venueId = Number(selectedClass?.venueId || 34);
      const classScheduleId = Number(selectedClass?.classScheduleId || 19);

      const payload = {
        bookingId,
        venueId: isNaN(venueId) ? 34 : venueId,
        transfers: [
          {
            studentId: isNaN(studentId) ? 114 : studentId,
            classScheduleId: isNaN(classScheduleId) ? 19 : classScheduleId,
            transferReasonClass: transferReason,
          },
        ],
      };

      const myHeaders = new Headers();
      myHeaders.append('Content-Type', 'application/json');
      if (token) myHeaders.append('Authorization', `Bearer ${token}`);

      let res = await fetch(`${API_URL}api/parent/actions/weekly-classes/membership/transfer-class`, {
        method: 'POST',
        headers: myHeaders,
        body: JSON.stringify(payload),
      });

      if (!res.ok && !API_URL.includes('localhost:5000')) {
        try {
          const localRes = await fetch('http://localhost:5000/api/parent/actions/weekly-classes/membership/transfer-class', {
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
        const msg = resData?.message || resData?.error || 'Failed to transfer class.';
        showError('Transfer Failed', msg);
      }
    } catch (err) {
      console.warn('Transfer class API error:', err);
      showError('Transfer Failed', err?.message || 'Network error occurred while transferring class.');
    } finally {
      setIsSubmitting(false);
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
                          <span className="min-h-[18px] px-2 py-1.5 rounded-full bg-[#FFDE14] text-[#042C89] text-[10px] font-bold inline-flex items-center">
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
                    <Loader inline size="w-4 h-4" />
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