import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, ArrowRight, Calendar, Clock, LocateFixed, User } from 'lucide-react';
import Loader from '../Loader';
import { useProfile } from '../../context/ProfileContext';
import { useSavedStudents } from '../booking/SavedChildrenSelector';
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
    className: 'Development (6-7 yrs)',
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
    className: 'Beginners (4-5 yrs)',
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
    className: 'Advanced (8-10 yrs)',
    status: 'full',
  },
];

const reasons = [
  'Schedule conflict',
  'Day or time',
  'Moving house',
  'Closer venue',
  'Friends there',
  'Other',
];

const TransferClassModal = ({ isOpen, onClose, booking, onSuccess }) => {
  const { profile } = useProfile();
  const savedStudents = useSavedStudents();

  const [step, setStep] = useState(1);
  const [postcode, setPostcode] = useState('SW19 1AB');
  const [dynamicClasses, setDynamicClasses] = useState([]);
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [selectedVenueFilter, setSelectedVenueFilter] = useState('All');
  const [selectedClassId, setSelectedClassId] = useState('34-19');
  const [selectedFirstDate, setSelectedFirstDate] = useState('');
  const [transferReason, setTransferReason] = useState('Schedule conflict');
  const [transferNotes, setTransferNotes] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dynamic next 4 weekly dates
  const firstDateOptions = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 1; i <= 4; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i * 7);
      list.push({
        date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        day: d.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase(),
        fullDate: d.toISOString().split('T')[0]
      });
    }
    return list;
  }, []);

  // Multi-student resolution from booking, localStorage, and profile
  const availableStudents = useMemo(() => {
    const map = new Map();

    const add = (id, name, extra = {}) => {
      if (!name) return;
      const cleanName = String(name).trim();
      const key = String(id || cleanName).toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: id || cleanName,
          name: cleanName,
          ...extra,
        });
      }
    };

    // 1. From current booking
    if (booking?.childName || booking?.studentName) {
      add(booking?.studentId || booking?.childId, booking?.childName || booking?.studentName);
    }
    if (Array.isArray(booking?.students)) {
      booking.students.forEach((s) => {
        const name = `${s.studentFirstName || s.firstName || s.name || ''} ${s.studentLastName || s.lastName || ''}`.trim();
        add(s.id || s.studentId, name, { classSchedule: s.classSchedule });
      });
    }
    if (Array.isArray(booking?.bookingRaw?.students)) {
      booking.bookingRaw.students.forEach((s) => {
        const name = `${s.studentFirstName || s.firstName || s.name || ''} ${s.studentLastName || s.lastName || ''}`.trim();
        add(s.id || s.studentId, name, { classSchedule: s.classSchedule });
      });
    }
    if (booking?.student) {
      const s = booking.student;
      const name = `${s.firstName || s.studentFirstName || s.name || ''} ${s.lastName || s.studentLastName || ''}`.trim();
      add(s.id || s.studentId, name);
    }

    // 2. From localStorage parentData
    try {
      const stored = JSON.parse(localStorage.getItem('parentData') || '{}');
      if (Array.isArray(stored?.students)) {
        stored.students.forEach((s) => {
          const name = `${s.studentFirstName || s.firstName || s.name || ''} ${s.studentLastName || s.lastName || ''}`.trim();
          add(s.id || s.studentId, name);
        });
      }
    } catch (_) {}

    // 3. From profile context
    if (Array.isArray(profile?.students)) {
      profile.students.forEach((s) => {
        const name = `${s.studentFirstName || s.firstName || s.name || ''} ${s.studentLastName || s.lastName || ''}`.trim();
        add(s.id || s.studentId, name);
      });
    }

    // 4. From useSavedStudents hook
    if (Array.isArray(savedStudents)) {
      savedStudents.forEach((s) => {
        const name = `${s.studentFirstName || s.firstName || s.name || ''} ${s.studentLastName || s.lastName || ''}`.trim();
        add(s.id || s.studentId || s._id, name);
      });
    }

    const list = Array.from(map.values());
    if (list.length > 0) return list;

    // Fallback if empty in development / mock
    return [
      { id: 1, name: booking?.childName || 'Leo' },
      { id: 2, name: 'Mia' }
    ];
  }, [booking, profile, savedStudents]);

  // Selected student resolution
  const activeStudent = useMemo(() => {
    if (availableStudents.length > 0 && selectedStudentId) {
      return availableStudents.find((s) => String(s.id) === String(selectedStudentId)) || availableStudents[0];
    }
    return availableStudents[0] || null;
  }, [availableStudents, selectedStudentId]);

  const childName = activeStudent?.name || booking?.childName || 'your child';

  const currentVenue =
    booking?.venueName ||
    (typeof booking?.venue === 'object' ? booking?.venue?.name : booking?.venue) ||
    booking?.bookingRaw?.venue?.name ||
    booking?.bookingRaw?.venueName ||
    'Current Venue';

  const currentClassName =
    booking?.groupName ||
    booking?.className ||
    booking?.classType ||
    booking?.classSchedule?.className ||
    booking?.classSchedule?.name ||
    booking?.bookingRaw?.classSchedule?.className ||
    activeStudent?.classSchedule?.className ||
    'Weekly Class';

  const currentTime =
    booking?.time ||
    booking?.scheduleTime ||
    booking?.classSchedule?.time ||
    '';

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
                      level: cls.level || '',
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

  // Reset state on open & pre-select student
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setTransferReason('Schedule conflict');
      setTransferNotes('');
      if (firstDateOptions.length > 0) {
        setSelectedFirstDate(firstDateOptions[0].date);
      }
      const initialStudentId =
        booking?.studentId ||
        booking?.childId ||
        booking?.bookingRaw?.studentId ||
        (availableStudents.length > 0 ? availableStudents[0].id : null);

      setSelectedStudentId(initialStudentId);
    }
  }, [isOpen, booking, firstDateOptions, availableStudents]);

  if (!isOpen) return null;

  const allClasses = dynamicClasses.length > 0 ? dynamicClasses : defaultClasses;

  // Unique venues for filter
  const availableVenues = Array.from(new Set(allClasses.map((c) => c.venue))).filter(Boolean);

  // Filter classes by selected venue
  const filteredClasses = selectedVenueFilter === 'All'
    ? allClasses
    : allClasses.filter((c) => c.venue === selectedVenueFilter);

  const selectedClass = allClasses.find((c) => String(c.id) === String(selectedClassId)) || allClasses[0];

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

      const bookingId = Number(booking?.id || booking?.bookingId);
      const studentId = Number(
        selectedStudentId ||
        activeStudent?.id ||
        booking?.studentId ||
        booking?.childId ||
        booking?.bookingRaw?.studentId ||
        114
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
            notes: transferNotes || '',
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

      if (!res.ok && res.status === 404) {
        try {
          const fallbackRes = await fetch(`${API_URL}api/parent/booking/transfer-class`, {
            method: 'POST',
            headers: myHeaders,
            body: JSON.stringify(payload),
          });
          if (fallbackRes.ok) res = fallbackRes;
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
    1: 'STEP 1 OF 3 · SELECT STUDENT, VENUE & CLASS',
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

        {/* ── STEP 1: SELECT STUDENT, VENUE & CLASS ── */}
        {step === 1 && (
          <div className="animate-fadeIn space-y-4">
            {/* 1. SELECT STUDENT OPTION */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#042C89]">
                  Select Student
                </label>
                <span className="text-[11px] text-[#797A88]">
                  Transferring: <strong className="text-[#042C89]">{childName}</strong>
                </span>
              </div>

              {availableStudents.length > 1 ? (
                <div className="grid grid-cols-2 gap-2">
                  {availableStudents.map((st) => {
                    const isSelected = String(st.id) === String(selectedStudentId);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSelectedStudentId(st.id)}
                        className={`px-3.5 py-2.5 rounded-2xl border text-left transition flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? 'border-[#042C89] ring-1 ring-[#042C89] bg-[#E8F3FD]'
                            : 'border-[#D9E1F1] bg-white hover:border-[#042C89]/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                              isSelected ? 'bg-[#042C89] text-white' : 'bg-[#EEF3FA] text-[#042C89]'
                            }`}
                          >
                            {st.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-xs font-bold text-[#042C89] truncate">
                            {st.name}
                          </span>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-[#042C89] text-white flex items-center justify-center shrink-0">
                            <Check size={11} strokeWidth={3.5} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="px-4 py-2.5 rounded-2xl bg-[#F6F8FC] border border-[#D9E1F1] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-[#042C89] text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                      {childName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#042C89]">{childName}</p>
                      <p className="text-[10px] text-[#797A88]">Enrolled Student</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E6FAF2] text-[#00A368] font-bold text-[10px]">
                    Selected
                  </span>
                </div>
              )}
            </div>

            {/* 2. Current Enrolled Class Info Banner */}
            <div className="px-4 py-3 rounded-2xl bg-[#F6F8FC] border border-[#D9E1F1] flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-[10px] font-extrabold tracking-wider text-[#797A88] uppercase block">
                  Current Class & Venue
                </span>
                <p className="font-poppins font-bold text-[#042C89] mt-0.5">
                  {currentVenue} · {currentClassName}
                </p>
                {currentTime && <p className="text-[#797A88] text-[11px] mt-0.5">{currentTime}</p>}
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#EAF2FB] text-[#042C89] font-bold text-[11px] shrink-0">
                Active
              </span>
            </div>

            {/* 3. Select Venue Filter */}
            <div>
              <label className="block text-xs font-bold text-[#042C89] mb-1.5">
                Select Venue
              </label>
              <select
                value={selectedVenueFilter}
                onChange={(e) => setSelectedVenueFilter(e.target.value)}
                className={`w-full h-11 px-4 rounded-xl border ${BORDER} bg-white text-xs font-bold text-[#042C89] focus:outline-none focus:border-[#042C89] cursor-pointer`}
              >
                <option value="All">All Venues ({allClasses.length} classes available)</option>
                {availableVenues.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            {/* Postcode Search */}
            <div>
              <label className="block text-xs font-bold text-[#042C89] mb-1.5">Or search near postcode</label>
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    className={`w-full h-11 pl-4 pr-32 rounded-xl border ${BORDER} text-xs font-bold text-[#042C89] focus:outline-none focus:border-[#042C89]`}
                  />
                  <button
                    type="button"
                    onClick={() => setPostcode('SW19 1AB')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#00A6E3] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <LocateFixed size={12} />
                    <span>My location</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Class Cards List */}
            <div>
              <p className="text-xs font-bold text-[#797A88] mb-2 flex items-center justify-between">
                <span>Available Classes ({filteredClasses.length})</span>
                {loadingVenues && <span className="text-[11px] text-[#00A6E3] font-normal">Loading venues...</span>}
              </p>

              <div className="space-y-2.5 max-h-[240px] overflow-y-auto no-scrollbar pr-1">
                {filteredClasses.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[#797A88] border border-dashed rounded-xl">
                    No classes available for this venue. Try selecting another venue above.
                  </div>
                ) : (
                  filteredClasses.map((cls) => {
                    const isSelected = selectedClassId === cls.id;
                    const isFull = cls.status === 'full';

                    return (
                      <div
                        key={cls.id}
                        onClick={() => {
                          if (!isFull) setSelectedClassId(cls.id);
                        }}
                        className={`px-4 py-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                          isFull ? 'cursor-default opacity-60' : 'cursor-pointer'
                        } ${isSelected ? SELECTED : `${BORDER} bg-white hover:border-[#042C89]/40`}`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-poppins font-bold text-[#042C89]">{cls.venue}</h4>
                            {cls.distance && (
                              <span className="px-2 py-0.5 rounded-full bg-[#FFDE14] text-[#042C89] text-[10px] font-bold">
                                {cls.distance}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-[#042C89] mt-1 flex items-center gap-1.5">
                            <Clock size={12} className="text-[#00A6E3] shrink-0" />
                            <span>{cls.time}</span>
                            {cls.className && (
                              <span className="text-[#797A88] font-medium text-[11px]">· {cls.className}</span>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {isFull ? (
                            <span className="inline-flex items-center gap-1 h-[22px] px-2.5 rounded-full bg-[#FDE8EA] text-[#E5383B] text-[10px] font-bold">
                              Full
                            </span>
                          ) : isSelected ? (
                            <div className="w-6 h-6 rounded-full bg-[#042C89] text-white flex items-center justify-center">
                              <Check size={13} strokeWidth={3.5} />
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedClassId(cls.id);
                              }}
                              className="h-8 px-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[11px] font-bold transition cursor-pointer"
                            >
                              Select
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Step 1 Actions */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!selectedClass}
                className="w-full sm:w-auto h-11 px-8 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-50 text-white font-bold text-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Continue</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: DATE & REASON ── */}
        {step === 2 && (
          <div className="space-y-4 animate-fadeIn">
            {/* Route Comparison */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
              <div className={`rounded-xl border ${BORDER} bg-white px-3.5 py-2.5`}>
                <span className="text-[10px] font-extrabold tracking-wide text-[#797A88] uppercase block">
                  From (Current)
                </span>
                <p className="text-xs font-poppins font-bold text-[#042C89] mt-0.5 truncate">{currentVenue}</p>
                <p className="text-[11px] text-[#797A88] font-medium truncate">{currentClassName}</p>
              </div>

              <ArrowRight size={16} className="text-[#042C89] shrink-0" />

              <div className="rounded-xl border border-[#9BE5C6] bg-[#E6FAF2] px-3.5 py-2.5">
                <span className="text-[10px] font-extrabold tracking-wide text-[#00A368] uppercase block">
                  To (New Class)
                </span>
                <p className="text-xs font-poppins font-bold text-[#042C89] mt-0.5 truncate">
                  {selectedClass.venue}
                </p>
                <p className="text-[11px] text-[#797A88] font-medium truncate">{shortTime(selectedClass.time)}</p>
              </div>
            </div>

            {/* First class start date selection */}
            <div>
              <label className="block text-xs font-bold text-[#042C89] mb-1.5">
                First class at {selectedClass.venue}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {firstDateOptions.map((item) => (
                  <button
                    key={item.date}
                    type="button"
                    onClick={() => setSelectedFirstDate(item.date)}
                    className={`py-2 px-1 rounded-xl border text-center transition cursor-pointer ${
                      selectedFirstDate === item.date ? SELECTED : `${BORDER} bg-white hover:border-[#042C89]/40`
                    }`}
                  >
                    <span className="block text-xs font-bold text-[#042C89]">{item.date}</span>
                    <span className="block text-[9px] uppercase font-bold text-[#797A88]">
                      {item.day}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Reason for transfer */}
            <div>
              <label className="block text-xs font-bold text-[#042C89] mb-1.5">
                Reason for transfer
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {reasons.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setTransferReason(r)}
                    className={`h-8 rounded-full border text-[11px] font-bold text-[#042C89] transition cursor-pointer ${
                      transferReason === r ? SELECTED : `${BORDER} bg-white hover:border-[#042C89]/40`
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Notes */}
            <div>
              <label className="block text-xs font-bold text-[#042C89] mb-1">
                Additional notes (optional)
              </label>
              <textarea
                value={transferNotes}
                onChange={(e) => setTransferNotes(e.target.value)}
                placeholder="e.g. Schedule clash with school or weekend plans"
                rows={2}
                className={`w-full p-3 rounded-xl border ${BORDER} text-xs text-[#042C89] focus:outline-none focus:border-[#042C89] resize-none`}
              />
            </div>

            {/* Same price guarantee note */}
            <div className="p-3 rounded-xl bg-[#E6FAF2] border border-[#9BE5C6] flex items-center gap-2.5">
              <div className="w-5 h-5 rounded-full bg-[#00D084] text-white flex items-center justify-center shrink-0">
                <Check size={12} strokeWidth={3.5} />
              </div>
              <div className="text-xs">
                <p className="font-bold text-[#042C89]">Same plan, same monthly fee.</p>
                <p className="text-[#042C89]/80 font-medium text-[11px]">
                  {childName}&apos;s last {currentVenue} class runs until the new class begins.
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
              Done. Coaches at both venues have been automatically notified.
            </p>

            <div className={`mt-5 px-4 py-4 rounded-2xl border ${BORDER} bg-white text-left flex items-center gap-4`}>
              <div className="w-14 h-16 rounded-xl bg-[#FFDE14] flex flex-col items-center justify-center text-[#042C89] shrink-0">
                <span className="text-[9px] uppercase tracking-wider font-extrabold">NEW</span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#042C89] text-center px-1">
                  {selectedFirstDate}
                </span>
              </div>

              <div className="min-w-0">
                <h4 className="text-sm font-poppins font-bold text-[#042C89]">
                  {selectedClass.venue} · {selectedClass.className || 'Class'}
                </h4>
                <p className="text-xs text-[#797A88] font-medium mt-0.5">{selectedClass.address}</p>
                <p className="text-xs font-bold text-[#042C89] mt-1.5 flex items-center gap-1.5">
                  <Clock size={12} className="text-[#00A6E3] shrink-0" />
                  <span>{selectedClass.time}</span>
                </p>
              </div>
            </div>

            <div className="pt-5 flex justify-end">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full sm:w-auto h-11 px-8 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-sm transition cursor-pointer"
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
