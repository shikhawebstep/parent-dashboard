import React, { useState, useEffect, useMemo } from 'react';
import { X, Calendar, MapPin, User } from 'lucide-react';
import Loader from '../Loader';
import { showError, showSuccess } from '../../../utils/swalHelper';

const RESCHEDULE_REASONS = [
  'Different age groups',
  'Schedule conflict',
  'Day or time',
  'Closer venue',
  'Child unwell',
  'Other',
];

const RescheduleTrialModal = ({ isOpen, onClose, booking, onSuccess }) => {
  const [trialDate, setTrialDate] = useState('');
  const [venueId, setVenueId] = useState('');
  const [studentSchedules, setStudentSchedules] = useState([]);
  const [reasonChoice, setReasonChoice] = useState(RESCHEDULE_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [venuesData, setVenuesData] = useState([]);
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Extract initial students from booking
  const initialStudents = useMemo(() => {
    if (!booking) return [];
    const defaultClassId = Number(
      booking?.classScheduleId || booking?.classSchedule?.id || booking?.class?.id || 0
    );

    const rawList =
      Array.isArray(booking?.students) && booking.students.length > 0
        ? booking.students
        : Array.isArray(booking?.bookingRaw?.students) && booking.bookingRaw.students.length > 0
        ? booking.bookingRaw.students
        : booking?.student
        ? [booking.student]
        : [];

    if (rawList.length > 0) {
      return rawList.map((s) => {
        const name = `${s.studentFirstName || s.firstName || s.name || ''} ${
          s.studentLastName || s.lastName || ''
        }`.trim();
        return {
          id: Number(s.id || s.studentId || booking?.studentId || 0),
          name: name || 'Student',
          classScheduleId: Number(
            s.classScheduleId || s.classSchedule?.id || defaultClassId || 0
          ),
          currentClassName:
            s.classSchedule?.className ||
            booking?.classSchedule?.className ||
            booking?.className ||
            '',
        };
      });
    }

    return [
      {
        id: Number(booking?.studentId || booking?.childId || 0),
        name: booking?.studentName || booking?.childName || 'Student',
        classScheduleId: defaultClassId,
        currentClassName:
          booking?.classSchedule?.className || booking?.className || '',
      },
    ];
  }, [booking]);

  // Fetch venues and class schedules
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const fetchVenues = async () => {
      setLoadingVenues(true);
      try {
        const token = localStorage.getItem('parentToken') || localStorage.getItem('token');
        const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
        const API_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
        const headers = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        let res = await fetch(`${API_URL}api/parent/venues`, { headers });
        if (!res.ok && !API_URL.includes('localhost:5000')) {
          try {
            const localRes = await fetch('http://localhost:5000/api/parent/venues', { headers });
            if (localRes.ok) res = localRes;
          } catch {
            // fallback failed, ignore
          }
        }

        if (res.ok && !cancelled) {
          const json = await res.json();
          const list = json?.data?.capacityVenues || json?.data || [];
          const normalized = (Array.isArray(list) ? list : []).map((v) => {
            const classes = [];
            if (v.classes && typeof v.classes === 'object') {
              Object.entries(v.classes).forEach(([day, classList]) => {
                if (Array.isArray(classList)) {
                  classList.forEach((cls) => {
                    const dayLabel = day.charAt(0).toUpperCase() + day.slice(1);
                    classes.push({
                      id: Number(cls.classId || cls.id),
                      label: `${cls.className || 'Class'} · ${dayLabel} ${cls.time || ''}`.trim(),
                    });
                  });
                }
              });
            }
            return {
              id: Number(v.venueId || v.id),
              name: v.venueName || v.name || `Venue #${v.venueId || v.id}`,
              classes,
            };
          });
          setVenuesData(normalized);
        }
      } catch (err) {
        console.warn('Could not fetch venues for reschedule:', err);
      } finally {
        if (!cancelled) setLoadingVenues(false);
      }
    };

    fetchVenues();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Initialize form state when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const initialDate = booking?.trialDate
      ? String(booking.trialDate).slice(0, 10)
      : (() => {
          const d = new Date();
          d.setDate(d.getDate() + 7);
          return d.toISOString().split('T')[0];
        })();

    const initialVenueId = Number(
      booking?.venueId || booking?.venue?.id || booking?.bookingRaw?.venueId || 0
    );

    setTrialDate(initialDate);
    setVenueId(initialVenueId ? String(initialVenueId) : '');
    setStudentSchedules(initialStudents);
    setReasonChoice(RESCHEDULE_REASONS[0]);
    setCustomReason('');
  }, [isOpen, booking, initialStudents]);

  // Ensure current booking venue exists in options even if API hasn't returned it
  const venueOptions = useMemo(() => {
    const currentId = Number(
      booking?.venueId || booking?.venue?.id || booking?.bookingRaw?.venueId || 0
    );
    const currentName =
      booking?.venue?.name || booking?.venueName || (currentId ? `Venue #${currentId}` : '');

    if (currentId && !venuesData.some((v) => Number(v.id) === currentId)) {
      return [{ id: currentId, name: currentName, classes: [] }, ...venuesData];
    }
    return venuesData;
  }, [venuesData, booking]);

  // Classes available for the selected venue
  const classesForSelectedVenue = useMemo(() => {
    const v = venueOptions.find((item) => String(item.id) === String(venueId));
    return v?.classes || [];
  }, [venueOptions, venueId]);

  const handleVenueChange = (newVenueId) => {
    setVenueId(newVenueId);
    const v = venueOptions.find((item) => String(item.id) === String(newVenueId));
    const firstClassId = v?.classes?.[0]?.id;
    if (firstClassId) {
      setStudentSchedules((prev) =>
        prev.map((st) => ({ ...st, classScheduleId: firstClassId }))
      );
    }
  };

  const handleStudentClassChange = (studentId, newClassId) => {
    setStudentSchedules((prev) =>
      prev.map((st) =>
        String(st.id) === String(studentId)
          ? { ...st, classScheduleId: Number(newClassId) }
          : st
      )
    );
  };

  if (!isOpen) return null;

  const finalReason =
    reasonChoice === 'Other' ? customReason.trim() : reasonChoice.trim();

  const handleConfirm = async (e) => {
    e.preventDefault();

    if (!trialDate) {
      showError('Required', 'Please select a new trial date.');
      return;
    }
    if (!venueId) {
      showError('Required', 'Please select a venue.');
      return;
    }
    if (!finalReason) {
      showError('Required', 'Please provide a reason for rescheduling.');
      return;
    }

    const bookingId = Number(booking?.id || booking?.bookingId);
    const payload = {
      trialDate,
      venueId: Number(venueId),
      students: studentSchedules.map((st) => ({
        id: Number(st.id),
        classScheduleId: Number(st.classScheduleId),
      })),
      reason: finalReason,
    };

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('parentToken') || localStorage.getItem('token');
      const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const API_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

      const myHeaders = new Headers();
      myHeaders.append('Content-Type', 'application/json');
      if (token) myHeaders.append('Authorization', `Bearer ${token}`);

      let res = await fetch(
        `${API_URL}api/parent/actions/weekly-classes/trial/reschedule-trial/${bookingId}`,
        {
          method: 'POST',
          headers: myHeaders,
          body: JSON.stringify(payload),
          redirect: 'follow',
        }
      );

      if (!res.ok && !API_URL.includes('localhost:5000')) {
        try {
          const localRes = await fetch(
            `http://localhost:5000/api/parent/actions/weekly-classes/trial/reschedule-trial/${bookingId}`,
            {
              method: 'POST',
              headers: myHeaders,
              body: JSON.stringify(payload),
              redirect: 'follow',
            }
          );
          if (localRes.ok) res = localRes;
        } catch {
          // fallback failed, ignore
        }
      }

      const resData = await res.json().catch(() => null);

      if (res.ok && resData?.status !== false) {
        showSuccess(
          'Trial Rescheduled',
          resData?.message || 'Your free trial has been rescheduled successfully.'
        );
        onSuccess?.();
        onClose?.();
      } else {
        const msg = resData?.message || resData?.error || 'Failed to reschedule trial.';
        showError('Reschedule Failed', msg);
      }
    } catch (err) {
      console.warn('Reschedule trial error:', err);
      showError(
        'Reschedule Failed',
        err?.message || 'Network error occurred while rescheduling trial.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-center z-50 p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-[22px] sm:rounded-3xl w-full max-w-lg p-5 sm:p-7 relative shadow-2xl max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Close"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-9 h-9 rounded-full bg-[#EEF2FB] hover:bg-[#E1E8F7] text-[#042C89] flex items-center justify-center transition cursor-pointer disabled:opacity-50"
        >
          <X size={16} strokeWidth={3} />
        </button>

        <div className="pr-11 pb-4 mb-4 border-b border-[#E8ECF5]">
          <span className="text-[10px] font-bold uppercase tracking-wide text-[#00A6E3] block mb-1">
            Free Trial Booking
          </span>
          <h2 className="text-xl sm:text-2xl font-poppins font-bold text-[#042C89]">
            Reschedule Trial
          </h2>
          <p className="text-xs sm:text-sm text-[#797A88] font-medium mt-1">
            Choose a new date, venue, and class schedule for your trial
          </p>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4">
          {/* Trial Date */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#042C89] mb-1.5">
              <Calendar size={14} className="text-[#00A6E3]" />
              <span>Trial Date</span>
            </label>
            <input
              type="date"
              min={todayStr}
              value={trialDate}
              onChange={(e) => setTrialDate(e.target.value)}
              required
              className="w-full border border-[#D9E1F1] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#042C89] focus:outline-none focus:border-[#042C89] focus:ring-2 focus:ring-[#042C89]/10"
            />
          </div>

          {/* Venue */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#042C89] mb-1.5">
              <MapPin size={14} className="text-[#00A6E3]" />
              <span>Venue</span>
            </label>
            <select
              value={venueId}
              onChange={(e) => handleVenueChange(e.target.value)}
              disabled={loadingVenues && venueOptions.length === 0}
              required
              className="w-full border border-[#D9E1F1] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#042C89] bg-white focus:outline-none focus:border-[#042C89] focus:ring-2 focus:ring-[#042C89]/10"
            >
              <option value="">
                {loadingVenues ? 'Loading venues...' : 'Select venue'}
              </option>
              {venueOptions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          {/* Students & Class Schedule */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#042C89]">
              <User size={14} className="text-[#00D084]" />
              <span>Student Class Schedule</span>
            </label>
            {studentSchedules.map((st) => {
              const hasCurrentInList = classesForSelectedVenue.some(
                (c) => Number(c.id) === Number(st.classScheduleId)
              );
              return (
                <div
                  key={st.id}
                  className="bg-[#F5F7FC] border border-[#042C89]/10 rounded-2xl p-3 space-y-1.5"
                >
                  <div className="text-xs font-bold text-[#042C89]">{st.name}</div>
                  <select
                    value={st.classScheduleId || ''}
                    onChange={(e) => handleStudentClassChange(st.id, e.target.value)}
                    required
                    className="w-full border border-[#D9E1F1] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-[#042C89] bg-white focus:outline-none focus:border-[#042C89]"
                  >
                    {!hasCurrentInList && st.classScheduleId ? (
                      <option value={st.classScheduleId}>
                        {st.currentClassName || `Class #${st.classScheduleId}`}
                      </option>
                    ) : null}
                    {classesForSelectedVenue.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-bold text-[#042C89] mb-1.5">
              Reason
            </label>
            <select
              value={reasonChoice}
              onChange={(e) => setReasonChoice(e.target.value)}
              className="w-full border border-[#D9E1F1] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#042C89] bg-white focus:outline-none focus:border-[#042C89] focus:ring-2 focus:ring-[#042C89]/10"
            >
              {RESCHEDULE_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            {reasonChoice === 'Other' && (
              <input
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Enter reason for rescheduling..."
                required
                className="mt-2 w-full border border-[#D9E1F1] rounded-xl px-3.5 py-2.5 text-sm text-[#042C89] focus:outline-none focus:border-[#042C89]"
              />
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E8ECF5]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-[#797A88] hover:text-[#042C89] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !trialDate || !venueId}
              className="inline-flex items-center justify-center gap-2 bg-[#00D084] hover:bg-[#00be78] text-[#042C89] px-6 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader inline size="w-4 h-4" />
                  <span>Rescheduling...</span>
                </>
              ) : (
                <span>Confirm Reschedule</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RescheduleTrialModal;
