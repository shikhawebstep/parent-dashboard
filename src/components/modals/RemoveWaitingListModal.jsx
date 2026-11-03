import React, { useState } from 'react';
import Select from 'react-select';
import { Loader2 } from 'lucide-react';
import { showError, showSuccess } from '../../../utils/swalHelper';

const REMOVAL_REASONS = [
  { value: 'Found another schedule', label: 'Found another schedule' },
  { value: 'No longer needed', label: 'No longer needed' },
  { value: 'Child timings not suitable', label: 'Child timings not suitable' },
  { value: 'Joined another club', label: 'Joined another club' },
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

const RemoveWaitingListModal = ({ isOpen, onClose, onConfirm, booking, onSuccess }) => {
  const [reason, setReason] = useState(REMOVAL_REASONS[0]);
  const [notes, setNotes] = useState('No longer needed');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setReason(REMOVAL_REASONS[0]);
    setNotes('No longer needed');
    onClose?.();
  };

  const handleConfirm = async () => {
    const bookingId = Number(booking?.id || booking?.bookingId);

    const payload = {
      bookingId,
      removedReason: reason?.value || 'Found another schedule',
      removedNotes: notes || 'No longer needed',
    };

    if (onConfirm) {
      try {
        await onConfirm({ payload, bookingId, booking });
        return;
      } catch (err) {
        console.warn('Custom onConfirm error in RemoveWaitingListModal:', err);
      }
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('parentToken') || localStorage.getItem('token');
      const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const cleanBase = rawBase.replace(/\/+$/, '');

      const myHeaders = new Headers();
      myHeaders.append('Content-Type', 'application/json');
      if (token) myHeaders.append('Authorization', `Bearer ${token}`);

      const requestOptions = {
        method: 'POST',
        headers: myHeaders,
        body: JSON.stringify(payload),
      };

      // Both double slash and single slash endpoints per backend routing
      const targetUrls = [
        `${cleanBase}/api/parent/actions/weekly-classes/waiting-list//remove/${bookingId}`,
        `${cleanBase}/api/parent/actions/weekly-classes/waiting-list/remove/${bookingId}`,
        `http://localhost:5000/api/parent/actions/weekly-classes/waiting-list//remove/${bookingId}`,
        `http://localhost:5000/api/parent/actions/weekly-classes/waiting-list/remove/${bookingId}`,
      ];

      let res = null;
      for (const url of targetUrls) {
        try {
          const attempt = await fetch(url, requestOptions);
          if (attempt.ok) {
            res = attempt;
            break;
          }
          if (attempt.status !== 404) {
            res = attempt;
            break;
          }
        } catch (_) {}
      }

      if (!res) {
        throw new Error('Unable to reach server. Please check your connection.');
      }

      const resData = await res.json().catch(() => null);

      if (res.ok && resData?.status !== false) {
        showSuccess('Removed', resData?.message || 'Booking removed from waiting list successfully.');
        onSuccess?.();
        handleClose();
      } else {
        const msg = resData?.message || resData?.error || 'Failed to remove from waiting list.';
        showError('Removal Failed', msg);
      }
    } catch (err) {
      console.warn('Remove waiting list error:', err);
      showError('Removal Failed', err?.message || 'Network error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const childName = booking?.student?.firstName || booking?.childName || 'Child';
  const venueName = booking?.venue?.name || booking?.venueName || 'Weekly Class';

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
          Remove from Waiting List
        </h2>
        <p className="text-center text-xs text-[#797A88] mb-4">
          Are you sure you want to remove <span className="font-semibold text-[#042C89]">{childName}</span> for <span className="font-semibold text-[#042C89]">{venueName}</span> from the waiting list?
        </p>

        {/* Reason Selector */}
        <div className="mb-3.5 sm:mb-4">
          <label className="block text-[13px] sm:text-[14px] font-semibold text-[#282829] mb-1.5">
            Reason
          </label>
          <Select
            options={REMOVAL_REASONS}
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
          <label className="block text-[13px] sm:text-[14px] font-semibold text-[#282829] mb-1.5">
            Notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. No longer needed"
            rows={3}
            className="w-full border border-gray-200 rounded-[12px] px-3.5 py-2.5 text-[13.5px] text-[#282829] resize-none focus:outline-none focus:border-[#042C89]"
          />
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 py-2.5 rounded-[12px] text-xs sm:text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
          >
            Keep my spot
          </button>

          <button
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FF5C5C] hover:bg-[#e84d4d] text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-[12px] text-[13.5px] sm:text-[14px] font-bold border-b-4 border-[#e04040] transition-colors cursor-pointer active:scale-98 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Removing...</span>
              </>
            ) : (
              <span>Remove from Waiting List</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RemoveWaitingListModal;
