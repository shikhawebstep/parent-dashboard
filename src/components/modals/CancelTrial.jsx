import React, { useState } from 'react'
import Select from 'react-select'

const CANCELLATION_REASONS = [
  { value: 'Schedule conflict', label: 'Schedule conflict' },
  { value: 'Not interested anymore', label: 'Not interested anymore' },
  { value: 'Found another provider', label: 'Found another provider' },
  { value: 'Medical reasons', label: 'Medical reasons' },
  { value: 'Financial reasons', label: 'Financial reasons' },
  { value: 'Other', label: 'Other' },
]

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
}

const CancelTrial = ({ isOpen, onClose, onConfirm, booking }) => {
  const [reason, setReason] = useState(null)
  const [notes, setNotes] = useState('')
  const [selectedStudent, setSelectedStudent] = useState(null)

  if (!isOpen) return null

  const studentOptions = (booking?.students || []).map((s) => ({
    value: s.id,
    label: `${s.studentFirstName} ${s.studentLastName || ''}`.trim(),
  }))

  const handleConfirm = () => {
    if (!reason || !selectedStudent) return
    onConfirm({ reason: reason.value, notes, booking, studentIds: [selectedStudent.value] })
    setReason(null)
    setNotes('')
    setSelectedStudent(null)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4">
      <div className="bg-white rounded-[20px] sm:rounded-[24px] w-[95%] sm:w-[90%] max-w-md p-4 sm:p-6 relative max-h-[92vh] overflow-y-auto no-scrollbar">

        <button
          onClick={onClose}
          className="absolute top-3.5 sm:top-4 left-3.5 sm:left-4 text-gray-500 hover:text-gray-800 text-lg sm:text-xl font-semibold p-1"
        >
          ✕
        </button>
        <h2 className="text-center text-[16px] sm:text-[18px] font-bold text-[#282829] mb-4 sm:mb-6">
          Cancel Free Trial
        </h2>

        {/* Student */}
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

        {/* Reason */}
        <div className="mb-3.5 sm:mb-4">
          <label className="block text-[13px] sm:text-[14px] font-semibold text-[#282829] mb-1.5 sm:mb-2">
            Reason for Cancellation
          </label>
          <Select
            options={CANCELLATION_REASONS}
            value={reason}
            onChange={setReason}
            placeholder=""
            styles={selectStyles}
            menuPortalTarget={document.body}
            menuPosition="fixed"
          />
        </div>

        {/* Notes */}
        <div className="mb-5 sm:mb-6">
          <label className="block text-[13px] sm:text-[14px] font-semibold text-[#282829] mb-1.5 sm:mb-2">
            Additional Notes (Optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full border border-gray-200 rounded-[12px] px-3 sm:px-4 py-2 sm:py-3 text-[13px] sm:text-[14px] text-[#282829] resize-none focus:outline-none focus:border-[#042C89]"
          />
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleConfirm}
            disabled={!reason || !selectedStudent}
            className="w-full sm:w-auto bg-[#FF5C5C] disabled:opacity-50 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-[12px] text-[13.5px] sm:text-[14px] font-bold border-b-4 border-[#e04040] hover:bg-[#e84d4d] transition-colors"
          >
            Cancel Trial
          </button>
        </div>

      </div>
    </div>
  )
}

export default CancelTrial