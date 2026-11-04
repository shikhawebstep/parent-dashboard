import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, MapPin, User } from 'lucide-react';
import Loader from '../Loader';
import { showError, showSuccess } from '../../../utils/swalHelper';

const RebookTrialModal = ({ isOpen, onClose, onConfirm, booking, onSuccess }) => {
  const [trialDate, setTrialDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Extract student info
  const student = useMemo(() => {
    if (!booking) return null;
    const rawList = Array.isArray(booking?.students) && booking.students.length > 0
      ? booking.students
      : booking?.student
      ? [booking.student]
      : [];
    if (rawList.length > 0) {
      const s = rawList[0];
      return {
        id: Number(s.id || booking.studentId || 0),
        classScheduleId: Number(s.classScheduleId || booking.classScheduleId || booking.classSchedule?.id || booking.class?.id || 1),
        studentFirstName: s.studentFirstName || s.firstName || (s.name ? s.name.split(' ')[0] : 'Student'),
        studentLastName: s.studentLastName || s.lastName || (s.name && s.name.split(' ').length > 1 ? s.name.split(' ').slice(1).join(' ') : ''),
      };
    }
    return {
      id: Number(booking.studentId || 0),
      classScheduleId: Number(booking.classScheduleId || booking.classSchedule?.id || 1),
      studentFirstName: booking.studentName || booking.childName || 'Student',
      studentLastName: '',
    };
  }, [booking]);

  const venueId = Number(booking?.venueId || booking?.venue?.id || 2);
  const venueName = booking?.venue?.name || booking?.venueName || 'NA';
  const className = booking?.classSchedule?.className || booking?.className || booking?.classSchedule?.name || 'NA';

  // Initialize trialDate
  useEffect(() => {
    if (isOpen) {
      if (booking?.trialDate) {
        setTrialDate(booking.trialDate);
      } else {
        // Default to a date 7 days in future
        const d = new Date();
        d.setDate(d.getDate() + 7);
        setTrialDate(d.toISOString().split('T')[0]);
      }
    }
  }, [isOpen, booking]);

  if (!isOpen) return null;

  const handleClose = () => {
    setTrialDate('');
    onClose?.();
  };

  const handleConfirm = async () => {
    if (!trialDate) {
      showError('Required', 'Please select a trial date.');
      return;
    }

    const bookingId = Number(booking?.id || booking?.bookingId);

    const payload = {
      trialDate,
      venueId,
      totalStudents: 1,
      students: [
        {
          id: student?.id || 0,
          classScheduleId: student?.classScheduleId || 1,
          studentFirstName: student?.studentFirstName || 'Student',
          studentLastName: student?.studentLastName || '',
        },
      ],
    };

    if (onConfirm) {
      try {
        await onConfirm({ payload, bookingId, booking });
        return;
      } catch (err) {
        console.warn('Custom onConfirm error in RebookTrialModal:', err);
      }
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('parentToken') || localStorage.getItem('token');
      const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const API_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

      const myHeaders = new Headers();
      myHeaders.append('Content-Type', 'application/json');
      if (token) myHeaders.append('Authorization', `Bearer ${token}`);

      let res = await fetch(`${API_URL}api/parent/actions/weekly-classes/trial/rebook-trial/${bookingId}`, {
        method: 'POST',
        headers: myHeaders,
        body: JSON.stringify(payload),
      });

      // Localhost fallback retry
      if (!res.ok && !API_URL.includes('localhost:5000')) {
        try {
          const localRes = await fetch(`http://localhost:5000/api/parent/actions/weekly-classes/trial/rebook-trial/${bookingId}`, {
            method: 'POST',
            headers: myHeaders,
            body: JSON.stringify(payload),
          });
          if (localRes.ok) res = localRes;
        } catch (_) {}
      }

      const resData = await res.json().catch(() => null);

      if (res.ok && resData?.status !== false) {
        showSuccess('Trial Rebooked', resData?.message || 'Free trial has been successfully rebooked.');
        onSuccess?.();
        handleClose();
      } else {
        const msg = resData?.message || resData?.error || 'Failed to rebook trial.';
        showError('Rebooking Failed', msg);
      }
    } catch (err) {
      console.warn('Rebook trial error:', err);
      showError('Rebooking Failed', err?.message || 'Network error occurred while rebooking trial.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-[20px] sm:rounded-[24px] w-[95%] sm:w-[90%] max-w-md p-5 sm:p-6 relative max-h-[92vh] overflow-y-auto no-scrollbar shadow-2xl">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-lg sm:text-xl font-semibold p-1 cursor-pointer transition-colors"
          aria-label="Close"
        >
          ✕
        </button>

        <h2 className="text-center text-[18px] sm:text-[20px] font-bold text-[#042C89] mb-1 font-poppins">
          Rebook Free Trial
        </h2>
        <p className="text-center text-xs text-[#797A88] mb-5">
          Select a new date to attend your weekly free trial session.
        </p>

        {/* Info card */}
        <div className="bg-[#F5F7FC] rounded-2xl p-3.5 mb-4 space-y-2 border border-[#042C89]/10">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#042C89]">
            <User size={14} className="text-[#00D084]" />
            <span>Child: {student?.studentFirstName} {student?.studentLastName}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#797A88]">
            <MapPin size={14} className="text-[#00A6E3]" />
            <span className="truncate">{venueName} · {className}</span>
          </div>
        </div>

        {/* Trial Date Input */}
        <div className="mb-6">
          <label className="block text-[13px] sm:text-[14px] font-semibold text-[#282829] mb-2">
            Select New Trial Date
          </label>
          <div className="relative">
            <input
              type="date"
              min={todayStr}
              value={trialDate}
              onChange={(e) => setTrialDate(e.target.value)}
              className="w-full border border-gray-200 rounded-[12px] px-3.5 py-2.5 text-[14px] font-semibold text-[#042C89] focus:outline-none focus:border-[#042C89] focus:ring-2 focus:ring-[#042C89]/10"
            />
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 py-2.5 rounded-[12px] text-xs sm:text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={handleConfirm}
            disabled={!trialDate || isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#00D084] hover:bg-[#00be78] text-[#042C89] px-6 sm:px-8 py-2.5 sm:py-3 rounded-[12px] text-[13.5px] sm:text-[14px] font-bold transition-colors cursor-pointer active:scale-98 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader inline size="w-4 h-4" />
                <span>Rebooking...</span>
              </>
            ) : (
              <span>Confirm Rebook</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RebookTrialModal;
