import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, Info, AlertTriangle } from 'lucide-react';
import Loader from '../Loader';
import { showError, showSuccess } from '../../../utils/swalHelper';

const CANCELLATION_REASONS = [
  'Child timings not suitable',
  'Schedule conflict',
  'Not interested anymore',
  'Found another provider',
  'Medical reasons',
  'Distance too far',
  'Other',
];

const CancelTrial = ({ isOpen, onClose, onConfirm, booking, onSuccess }) => {
  const [reason, setReason] = useState(CANCELLATION_REASONS[0]);
  const [notes, setNotes] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Normalize student options from booking, students array, and parentData
  const studentOptions = useMemo(() => {
    if (!booking) return [];

    const map = new Map();
    const add = (id, name) => {
      if (!name) return;
      const clean = String(name).trim();
      const key = String(id || clean).toLowerCase();
      if (!map.has(key)) {
        map.set(key, { value: Number(id) || id || clean, label: clean });
      }
    };

    if (booking?.childName || booking?.studentName) {
      add(booking?.studentId || booking?.childId, booking?.childName || booking?.studentName);
    }

    if (Array.isArray(booking?.students) && booking.students.length > 0) {
      booking.students.forEach((s) => {
        const name = `${s.studentFirstName || s.firstName || s.name || ''} ${s.studentLastName || s.lastName || ''}`.trim();
        add(s.id || s.studentId, name);
      });
    }

    if (Array.isArray(booking?.bookingRaw?.students) && booking.bookingRaw.students.length > 0) {
      booking.bookingRaw.students.forEach((s) => {
        const name = `${s.studentFirstName || s.firstName || s.name || ''} ${s.studentLastName || s.lastName || ''}`.trim();
        add(s.id || s.studentId, name);
      });
    }

    if (booking?.student) {
      const s = booking.student;
      const name = `${s.firstName || s.studentFirstName || s.name || ''} ${s.lastName || s.studentLastName || ''}`.trim();
      add(s.id || s.studentId, name);
    }

    try {
      const stored = JSON.parse(localStorage.getItem('parentData') || '{}');
      if (Array.isArray(stored?.students)) {
        stored.students.forEach((s) => {
          const name = `${s.studentFirstName || s.firstName || s.name || ''} ${s.studentLastName || s.lastName || ''}`.trim();
          add(s.id || s.studentId, name);
        });
      }
    } catch (_) {}

    const list = Array.from(map.values());
    return list.length > 0 ? list : [{ value: 1, label: booking?.childName || 'Student' }];
  }, [booking]);

  // Auto-select student on open
  useEffect(() => {
    if (isOpen) {
      setReason(CANCELLATION_REASONS[0]);
      setNotes('');
      if (studentOptions.length > 0) {
        setSelectedStudent(studentOptions[0]);
      }
    }
  }, [isOpen, studentOptions]);

  if (!isOpen) return null;

  const childName = selectedStudent?.label || booking?.childName || 'your child';

  const handleClose = () => {
    setReason(CANCELLATION_REASONS[0]);
    setNotes('');
    onClose?.();
  };

  const handleConfirm = async () => {
    if (!reason || !selectedStudent) {
      showError('Required Fields', 'Please select both a student and a reason for cancellation.');
      return;
    }

    const studentIds = [Number(selectedStudent.value) || 0];
    const bookingId = Number(booking?.id || booking?.bookingId);

    // If external onConfirm passed, delegate to it
    if (onConfirm) {
      try {
        setIsSubmitting(true);
        await onConfirm({
          reason,
          notes,
          booking,
          studentIds,
        });
        handleClose();
      } catch (err) {
        showError('Cancellation Failed', err?.message || 'Could not cancel trial.');
      } finally {
        setIsSubmitting(false);
      }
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
        cancelReason: reason,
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

      // Fallback retry for local development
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
    <div className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-center z-50 p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-8 relative shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={handleClose}
          aria-label="Close"
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[#EEF2FB] hover:bg-[#E1E8F7] text-[#042C89] flex items-center justify-center transition cursor-pointer"
        >
          <X size={16} strokeWidth={3} />
        </button>

        {/* Modal Header - Payments Tab Style */}
        <div className="pr-12 pb-4 mb-4 border-b border-[#E8ECF5]">
          <span className="text-[10px] font-bold uppercase tracking-wide text-[#00A6E3] block mb-1">
            Free Trial Booking
          </span>
          <h2 className="text-xl sm:text-2xl font-poppins font-bold text-[#042C89]">
            Cancel free trial
          </h2>
          <p className="text-xs sm:text-sm text-[#797A88] font-medium mt-1">
            Let us know why you need to cancel {childName}&apos;s trial session
          </p>
        </div>

        <div className="space-y-5 animate-fadeIn">
          {/* Student Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#042C89]">
                Select Student
              </label>
              <span className="text-[11px] text-[#797A88]">
                Enrolled: <strong className="text-[#042C89]">{childName}</strong>
              </span>
            </div>

            {studentOptions.length > 1 ? (
              <div className="grid grid-cols-2 gap-2">
                {studentOptions.map((st) => {
                  const isSelected = selectedStudent?.value === st.value;
                  return (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => setSelectedStudent(st)}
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
                          {st.label.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-bold text-[#042C89] truncate">
                          {st.label}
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
                    <p className="text-[10px] text-[#797A88]">Free Trial Booking</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#E6FAF2] text-[#00A368] font-bold text-[10px]">
                  Selected
                </span>
              </div>
            )}
          </div>

          {/* Reason Selector Chips */}
          <div>
            <label className="block text-xs font-bold text-[#042C89] mb-2">
              Why do you need to cancel?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CANCELLATION_REASONS.map((r) => {
                const isSelected = reason === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className={`py-2.5 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer text-center ${
                      isSelected
                        ? 'bg-[#E3F4FC] border-2 border-[#042C89] text-[#042C89]'
                        : 'bg-white border border-[#D9DEEF] text-[#797A88] hover:border-[#B8C1DE]'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Additional Notes */}
          <div>
            <label className="block text-xs font-bold text-[#042C89] mb-1.5">
              Additional Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Schedule clash with school or swimming, will try again next term"
              rows={3}
              className="w-full p-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFD] text-xs text-[#042C89] placeholder:text-[#797A88] focus:outline-none focus:border-[#042C89] resize-none"
            />
          </div>

          {/* Reschedule Suggestion Notice */}
          <div className="px-4 py-3 rounded-2xl bg-[#F0FAFE] border border-[#BAE6FD] flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-[#00A6E3] text-white flex items-center justify-center shrink-0">
              <Info size={14} strokeWidth={2.5} />
            </div>
            <div className="text-xs">
              <p className="font-bold text-[#042C89]">Need a different day or time instead?</p>
              <p className="text-[#797A88] mt-0.5">
                You can reschedule your trial to any upcoming session anytime without losing your child&apos;s spot.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 rounded-full text-xs font-bold text-[#797A88] hover:text-[#042C89] transition cursor-pointer"
            >
              Keep trial
            </button>

            <button
              type="button"
              disabled={!reason || !selectedStudent || isSubmitting}
              onClick={handleConfirm}
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#E5383B] hover:bg-[#c92a2a] text-white font-bold text-sm shadow-md transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader inline size="w-4 h-4" />
                  <span>Cancelling trial...</span>
                </>
              ) : (
                <span>Cancel free trial</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CancelTrial;
