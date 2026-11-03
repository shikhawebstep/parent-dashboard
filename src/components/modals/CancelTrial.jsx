import React, { useState, useEffect, useMemo } from 'react';
import Select from 'react-select';
import { Loader2 } from 'lucide-react';
import { showError, showSuccess } from '../../../utils/swalHelper';

const CANCELLATION_REASONS = [
  { value: 'Child timings not suitable', label: 'Child timings not suitable' },
  { value: 'Schedule conflict', label: 'Schedule conflict' },
  { value: 'Not interested anymore', label: 'Not interested anymore' },
  { value: 'Found another provider', label: 'Found another provider' },
  { value: 'Medical reasons', label: 'Medical reasons' },
  { value: 'Financial reasons', label: 'Financial reasons' },
  { value: 'Distance too far', label: 'Distance too far' },
  { value: 'Other', label: 'Other' },
];

const selectStyles = {
  control: (base, state) => ({
    ...base,
    borderRadius: '12px',
    borderColor: state.isFocused ? '#042C89' : '#E5E7EB',
    boxShadow: 'none',
    padding: '2px 4px',
    fontSize: '14px',
    '&:hover': { borderColor: '#042C89' },
  }),
  option: (base, state) => ({
    ...base,
    fontSize: '14px',
    backgroundColor: state.isSelected ? '#042C89' : state.isFocused ? '#EAF0FF' : 'white',
    color: state.isSelected ? 'white' : '#282829',
    cursor: 'pointer',
  }),
  placeholder: (base) => ({ ...base, color: '#9E9FAA' }),
  indicatorSeparator: () => ({ display: 'none' }),
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
};

const CancelTrial = ({ isOpen, onClose, onConfirm, booking, onSuccess }) => {
  const [reason, setReason] = useState(CANCELLATION_REASONS[0]);
  const [notes, setNotes] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Normalize student options from array or single student object
  const studentOptions = useMemo(() => {
    if (!booking) return [];

    const rawList = Array.isArray(booking?.students) && booking.students.length > 0
      ? booking.students
      : booking?.student
      ? [booking.student]
      : [];

    if (rawList.length > 0) {
      return rawList.map((s) => ({
        value: Number(s.id),
        label: `${s.studentFirstName || s.firstName || s.name || 'NA'} ${s.studentLastName || s.lastName || ''}`.trim(),
      }));
    }

    if (booking?.studentId) {
      return [{
        value: Number(booking.studentId),
        label: booking?.studentName || booking?.childName || 'NA',
      }];
    }

    return [];
  }, [booking]);

  // Auto-select student if only 1 is available
  useEffect(() => {
    if (studentOptions.length > 0 && !selectedStudent) {
      setSelectedStudent(studentOptions[0]);
    }
  }, [studentOptions, selectedStudent]);

  if (!isOpen) return null;

  const handleClose = () => {
    setReason(CANCELLATION_REASONS[0]);
    setNotes('');
    setSelectedStudent(null);
    onClose?.();
  };

  const handleConfirm = async () => {
    if (!reason || !selectedStudent) {
      showError('Required', 'Please select both a student and a reason.');
      return;
    }

    const studentIds = [Number(selectedStudent.value)];
    const bookingId = Number(booking?.id || booking?.bookingId);

    // If external onConfirm passed, delegate to it
    if (onConfirm) {
      try {
        await onConfirm({
          reason: reason.value,
          notes,
          booking,
          studentIds,
        });
        handleClose();
      } catch (_) {}
      return;
    }

    // Direct API submission to POST api/parent/actions/weekly-classes/trial/cancel-trial
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('parentToken') || localStorage.getItem('token');
      const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const API_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

      const payload = {
        bookingId,
        studentIds,
        cancelReason: reason.value,
        additionalNote: notes,
      };

      const myHeaders = new Headers();
      myHeaders.append('Content-Type', 'application/json');
      if (token) myHeaders.append('Authorization', `Bearer ${token}`);

      let res = await fetch(`${API_URL}api/parent/actions/weekly-classes/trial/cancel-trial`, {
        method: 'POST',
        headers: myHeaders,
        body: JSON.stringify(payload),
      });

      // Fallback retry for local development if main URL was remote and failed
      if (!res.ok && !API_URL.includes('localhost:5000')) {
        try {
          const localRes = await fetch('http://localhost:5000/api/parent/actions/weekly-classes/trial/cancel-trial', {
            method: 'POST',
            headers: myHeaders,
            body: JSON.stringify(payload),
          });
          if (localRes.ok) res = localRes;
        } catch (_) {}
      }

      const resData = await res.json().catch(() => null);

      if (res.ok && resData?.status !== false) {
        showSuccess('Trial Cancelled', resData?.message || 'Free trial cancelled successfully.');
        onSuccess?.();
        handleClose();
      } else {
        const msg = resData?.message || resData?.error || 'Failed to cancel trial.';
        showError('Cancellation Failed', msg);
      }
    } catch (err) {
      console.warn('Cancel trial error:', err);
      showError('Cancellation Failed', err?.message || 'Network error occurred while cancelling trial.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn">
      <div className="bg-white rounded-[20px] sm:rounded-[24px] w-[95%] sm:w-[90%] max-w-md p-4 sm:p-6 relative max-h-[92vh] overflow-y-auto no-scrollbar shadow-2xl">
        <button
          onClick={handleClose}
          className="absolute top-3.5 sm:top-4 right-3.5 sm:right-4 text-gray-500 hover:text-gray-800 text-lg sm:text-xl font-semibold p-1 cursor-pointer transition-colors"
          aria-label="Close"
        >
          ✕
        </button>

        <h2 className="text-center text-[17px] sm:text-[19px] font-bold text-[#282829] mb-4 sm:mb-6">
          Cancel Free Trial
        </h2>

        {/* Student Selector */}
        <div className="mb-3.5 sm:mb-4">
          <label className="block text-[13px] sm:text-[14px] font-semibold text-[#282829] mb-1.5 sm:mb-2">
            Select Student
          </label>
          <Select
            options={studentOptions}
            value={selectedStudent}
            onChange={setSelectedStudent}
            placeholder="Select a student"
            styles={selectStyles}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />
        </div>

        {/* Reason Selector */}
        <div className="mb-3.5 sm:mb-4">
          <label className="block text-[13px] sm:text-[14px] font-semibold text-[#282829] mb-1.5 sm:mb-2">
            Reason for Cancellation
          </label>
          <Select
            options={CANCELLATION_REASONS}
            value={reason}
            onChange={setReason}
            placeholder="Select a reason"
            styles={selectStyles}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />
        </div>

        {/* Additional Notes */}
        <div className="mb-5 sm:mb-6">
          <label className="block text-[13px] sm:text-[14px] font-semibold text-[#282829] mb-1.5 sm:mb-2">
            Additional Notes (Optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Will try again next term"
            rows={3}
            className="w-full border border-gray-200 rounded-[12px] px-3 sm:px-4 py-2 sm:py-3 text-[13px] sm:text-[14px] text-[#282829] resize-none focus:outline-none focus:border-[#042C89]"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 py-2.5 rounded-[12px] text-xs sm:text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
          >
            Back
          </button>

          <button
            onClick={handleConfirm}
            disabled={!reason || !selectedStudent || isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FF5C5C] disabled:opacity-50 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-[12px] text-[13.5px] sm:text-[14px] font-bold border-b-4 border-[#e04040] hover:bg-[#e84d4d] transition-colors cursor-pointer active:scale-98"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Cancelling...</span>
              </>
            ) : (
              <span>Cancel Trial</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CancelTrial;
