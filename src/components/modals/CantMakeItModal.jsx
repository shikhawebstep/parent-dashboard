import React, { useState, useEffect, useMemo } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import Loader from '../Loader';
import { showSuccess, showError } from '../../../utils/swalHelper';

const CantMakeItModal = ({ isOpen, onClose, booking, onSuccess }) => {
  const [reason, setReason] = useState('Unwell');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  // Normalize students list if multi-student booking
  const studentsList = useMemo(() => {
    if (!booking) return [];
    if (Array.isArray(booking?.students) && booking.students.length > 0) {
      return booking.students;
    }
    if (Array.isArray(booking?.bookingRaw?.students) && booking.bookingRaw.students.length > 0) {
      return booking.bookingRaw.students;
    }
    if (booking?.student) return [booking.student];
    if (booking?.bookingRaw?.student) return [booking.bookingRaw.student];
    return [];
  }, [booking]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setReason('Unwell');
      setFile(null);
      setNotes('');
      setSubmitting(false);
      if (studentsList.length > 0) {
        setSelectedStudentId(studentsList[0]?.id || studentsList[0]?.bookingStudentId || null);
      } else {
        setSelectedStudentId(
          booking?.bookingStudentId ||
          booking?.studentId ||
          booking?.childId ||
          booking?.bookingRaw?.bookingStudentId ||
          booking?.bookingRaw?.studentId ||
          null
        );
      }
    }
  }, [isOpen, booking, studentsList]);

  if (!isOpen) return null;

  // Active student resolution
  const activeStudent = studentsList.find(
    (s) => String(s.id || s.bookingStudentId) === String(selectedStudentId)
  ) || studentsList[0] || {};

  const childName =
    activeStudent.studentFirstName ||
    activeStudent.firstName ||
    booking?.students?.[0]?.studentFirstName ||
    booking?.students?.[0]?.firstName ||
    booking?.childName ||
    "";

  const rawClassType = booking?.classType || booking?.serviceType || "";
  const className = /^weekly class/i.test(rawClassType) || !rawClassType
    ? (childName ? `${childName}'s weekly class` : "Weekly class")
    : rawClassType;

  const venue =
    (typeof booking?.venue === 'object' ? booking?.venue?.name : booking?.venue) ||
    booking?.venueName ||
    "NA";

  const time = booking?.time ? booking.time.split(' · ')[0] : "-";

  // Resolve session date into YYYY-MM-DD
  const resolveSessionDate = () => {
    if (typeof booking?.sessionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(booking.sessionDate.trim())) {
      return booking.sessionDate.trim();
    }
    if (typeof booking?.rawSessionDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(booking.rawSessionDate.trim())) {
      return booking.rawSessionDate.trim();
    }
    if (booking?.sessionDate && typeof booking.sessionDate === 'object') {
      if (booking.sessionDate.fullDate) {
        const d = new Date(booking.sessionDate.fullDate);
        if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
      }
    }
    const candidates = [
      booking?.nextSessionDate,
      booking?.sessionDate,
      booking?.startDate,
      booking?.rawSessionDate,
      booking?.bookingRaw?.nextSessionDate,
      booking?.bookingRaw?.sessionDate,
      booking?.bookingRaw?.startDate,
      booking?.date,
    ];
    for (const c of candidates) {
      if (c) {
        const d = new Date(c);
        if (!isNaN(d.getTime())) {
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, '0');
          const dayStr = String(d.getDate()).padStart(2, '0');
          return `${y}-${m}-${dayStr}`;
        }
      }
    }
    if (booking?.date && booking?.month) {
      const monthsMap = {
        jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
        jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
      };
      const mKey = String(booking.month).slice(0, 3).toLowerCase();
      const mNum = monthsMap[mKey];
      if (mNum) {
        const yr = booking.year || new Date().getFullYear();
        const dNum = String(booking.date).replace(/\D/g, '').padStart(2, '0');
        if (dNum) return `${yr}-${mNum}-${dNum}`;
      }
    }
    return '';
  };

  const resolvedSessionDate = resolveSessionDate();

  // Date badges for UI preview
  let displayDay = booking?.day || "-";
  let displayDate = booking?.date || "-";
  let displayMonth = booking?.month || "-";

  if ((displayDay === "-" || displayDate === "-" || displayMonth === "-") && resolvedSessionDate) {
    const d = new Date(resolvedSessionDate);
    if (!isNaN(d.getTime())) {
      displayDay = d.toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase();
      displayDate = String(d.getDate()).padStart(2, "0");
      displayMonth = d.toLocaleDateString("en-GB", { month: "short" }).toUpperCase();
    }
  }

  // Resolved IDs for API
  const resolvedBookingId =
    booking?.bookingId ||
    booking?.id ||
    booking?.bookingRaw?.bookingId ||
    booking?.bookingRaw?.id ||
    "";

  const resolvedBookingStudentId =
    selectedStudentId ||
    activeStudent.bookingStudentId ||
    activeStudent.studentId ||
    activeStudent.id ||
    booking?.bookingStudentId ||
    booking?.studentId ||
    booking?.childId ||
    booking?.students?.[0]?.bookingStudentId ||
    booking?.students?.[0]?.id ||
    booking?.bookingRaw?.bookingStudentId ||
    booking?.bookingRaw?.studentId ||
    booking?.bookingRaw?.students?.[0]?.bookingStudentId ||
    booking?.bookingRaw?.students?.[0]?.id ||
    "";

  const resolvedClassScheduleId =
    booking?.classScheduleId ||
    booking?.classSchedule?.id ||
    booking?.scheduleId ||
    booking?.students?.[0]?.classScheduleId ||
    booking?.students?.[0]?.classSchedule?.id ||
    booking?.bookingRaw?.classScheduleId ||
    booking?.bookingRaw?.classSchedule?.id ||
    booking?.bookingRaw?.students?.[0]?.classScheduleId ||
    "";

  const isEligibleForCredit = reason.toLowerCase() === 'unwell' && !!file;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!resolvedBookingId) {
      showError("Submission Error", "Booking reference not found. Please refresh and try again.");
      return;
    }

    setSubmitting(true);

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("parentToken") ||
        localStorage.getItem("parent_token") ||
        "";

      const myHeaders = new Headers();
      if (token) {
        myHeaders.append("Authorization", `Bearer ${token}`);
      }

      const formdata = new FormData();
      formdata.append("bookingId", String(resolvedBookingId));
      if (resolvedBookingStudentId) {
        formdata.append("bookingStudentId", String(resolvedBookingStudentId));
      }
      if (resolvedSessionDate) {
        formdata.append("sessionDate", resolvedSessionDate);
      }
      if (resolvedClassScheduleId) {
        formdata.append("classScheduleId", String(resolvedClassScheduleId));
      }
      formdata.append("reason", reason || "Unwell");

      if (file) {
        formdata.append("doctorNote", file);
      }

      if (notes.trim()) {
        formdata.append("coachMessage", notes.trim());
      }

      const requestOptions = {
        method: "POST",
        headers: myHeaders,
        body: formdata,
        redirect: "follow",
      };

      const rawBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
      const primaryBase = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
      const primaryUrl = `${primaryBase}api/parent/my-bookings/cant-make-it`;

      let response;
      try {
        response = await fetch(primaryUrl, requestOptions);
      } catch (networkErr) {
        if (!primaryUrl.includes("localhost:5000")) {
          response = await fetch("http://localhost:5000/api/parent/my-bookings/cant-make-it", requestOptions);
        } else {
          throw networkErr;
        }
      }

      if (!response.ok && response.status === 404 && !primaryUrl.includes("localhost:5000")) {
        response = await fetch("http://localhost:5000/api/parent/my-bookings/cant-make-it", requestOptions);
      }

      const resultText = await response.text();
      let resJson = null;
      try {
        resJson = JSON.parse(resultText);
      } catch {
        resJson = { message: resultText };
      }

      if (!response.ok || resJson?.status === false) {
        const errorMsg = resJson?.message || resJson?.error || "Failed to notify coach. Please try again.";
        showError("Notification Failed", errorMsg);
        return;
      }

      if (isEligibleForCredit) {
        showSuccess(
          "Credit Approved & Coach Notified",
          resJson?.message || `Doctor's note received. 1 class credit has been added to your account, and the coach has been notified that ${childName || 'your child'} will be absent.`
        );
        onSuccess?.({ creditIssued: true, childName, date: displayDate, reason, response: resJson });
      } else {
        showSuccess(
          "Coach Notified",
          resJson?.message || `The coach has been informed that ${childName || 'your child'} will not attend${displayDay !== '-' ? ` on ${displayDay} ${displayDate} ${displayMonth}` : ''}.`
        );
        onSuccess?.({ creditIssued: false, childName, date: displayDate, reason, response: resJson });
      }

      onClose();
    } catch (err) {
      console.error("Error submitting can't make it:", err);
      showError("Submission Error", err?.message || "Failed to notify coach. Please check your internet connection.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-[28px] p-6 sm:p-7 max-w-[600px] w-full max-h-[calc(100vh-2rem)] overflow-y-auto no-scrollbar shadow-2xl relative animate-scaleIn">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F0F3F9] hover:bg-[#E4E9F4] text-[#042C89] flex items-center justify-center transition cursor-pointer"
        >
          <X size={14} strokeWidth={3} />
        </button>

        {/* Header */}
        <div className="pb-3 mb-4 border-b border-[#042C89]/10 pr-10">
          <h2 className="text-[22px] sm:text-[24px] font-poppins font-bold text-[#042C89] leading-tight">
            Can&apos;t make it?
          </h2>
          <p className="text-[13px] sm:text-[14px] text-[#797A88] font-normal mt-1">
            Let the coach know {childName ? `${childName} ` : ''}won&apos;t be there.
          </p>
        </div>

        {/* Multi-student selector if applicable */}
        {studentsList.length > 1 && (
          <div className="mb-4">
            <label className="text-[13px] font-bold text-[#042C89] block mb-1.5">
              Which child won&apos;t be attending?
            </label>
            <div className="flex flex-wrap gap-2">
              {studentsList.map((st) => {
                const sId = st.id || st.bookingStudentId;
                const isSelected = String(sId) === String(selectedStudentId);
                const sName = st.studentFirstName || st.firstName || 'Student';
                return (
                  <button
                    key={sId}
                    type="button"
                    onClick={() => setSelectedStudentId(sId)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#042C89] text-white shadow-xs'
                        : 'bg-[#F0F3F9] text-[#042C89] hover:bg-[#E4E9F4]'
                    }`}
                  >
                    {sName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Session Preview */}
        <div className="bg-[#F6F8FC] rounded-2xl p-3 sm:p-4 flex items-center gap-4 mb-4">
          <div className="bg-[#FFDE14] min-w-[66px] min-h-[76px] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0">
            <span className="text-[12px] uppercase font-extrabold">{displayDay}</span>
            <span className="text-[26px] font-gasoek font-normal leading-none my-0.5">{displayDate}</span>
            <span className="text-[12px] uppercase font-extrabold">{displayMonth}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-poppins font-bold text-[#042C89] truncate">{className}</p>
            <p className="text-[13px] text-[#797A88] font-normal mt-0.5">
              {venue !== 'NA' ? venue : ''}{venue !== 'NA' && time !== '-' ? ' · ' : ''}{time !== '-' ? time : ''}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Reason Selector */}
          <div>
            <label className="text-[14px] sm:text-[15px] font-bold text-[#042C89] block mb-2">
              Why can&apos;t {childName || 'your child'} come?
            </label>
            <div className="flex gap-2">
              {['Unwell', 'Holiday', 'Other'].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={`flex-1 h-[48px] sm:h-[52px] rounded-[18px] text-[13px] sm:text-[14px] font-bold transition cursor-pointer ${
                    reason === item
                      ? 'border-2 border-[#042C89] text-[#042C89] bg-[#EAF2FB]'
                      : 'border border-[#C9D3F0] text-[#282829] bg-white hover:bg-gray-50'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor's Note Upload */}
          <div className="mt-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[14px] sm:text-[15px] font-bold text-[#042C89]">
                Doctor&apos;s note
              </span>
              <span className="text-[11px] sm:text-[12px] text-[#00A870] font-bold bg-[#E8FAF2] px-2.5 py-0.5 rounded-full">
                {isEligibleForCredit ? "+1 Class credit eligible" : "Only needed for credit"}
              </span>
            </div>

            <label className="h-[76px] border-2 border-dashed border-[#00A6E3] bg-[#F4F8FD] rounded-xl flex items-center justify-center text-center cursor-pointer hover:bg-sky-50 transition px-3">
              <input
                type="file"
                className="hidden"
                accept=".pdf,image/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <span className="text-[13px] sm:text-[14px] font-bold text-[#00A6E3] truncate">
                {file ? `✓ ${file.name}` : "+ Upload a doctor's note or medical proof"}
              </span>
            </label>
          </div>

          {/* Additional Note */}
          <div>
            <label className="text-[13px] sm:text-[14px] font-bold text-[#042C89] block mb-1">
              Message for coach (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. recovering from cold, will be back next week"
              className="w-full h-11 px-4 rounded-xl border border-[#C9D3F0] bg-white text-xs text-[#042C89] focus:outline-none focus:border-[#042C89]"
            />
          </div>

          {/* Alert / Eligibility notice */}
          {isEligibleForCredit ? (
            <div className="bg-[#E6FAF2] border border-[#A7E8CD] rounded-2xl p-4 flex items-center gap-3 text-[13px] text-[#042C89]">
              <CheckCircle2 size={20} className="text-[#00D084] shrink-0" />
              <p className="leading-snug">
                <span className="font-bold block">Medical Note Attached</span>
                <span className="block text-[#797A88]">
                  Your doctor&apos;s note will be reviewed by the admin team. Once approved, credit will be added as extra session(s) at the end of your membership term.
                </span>
              </p>
            </div>
          ) : (
            <div className="bg-[#FEF3D9] rounded-2xl p-4 flex items-center gap-3 text-[13px] text-[#9A5B00]">
            <span className="w-[45px] h-[26px] flex items-center justify-center bg-[#9A5B00] rounded-full"><img className="w-4" src="/Samba-connect-images/icon-info-circle-white.png" alt="" />
              </span>  
              <p className="leading-snug">
                <span className="font-bold block">Missed sessions aren&apos;t credited without medical proof.</span>
                <span className="block font-normal mt-1">
                  Missed sessions aren&apos;t credited unless you upload a doctor&apos;s note, and an admin approves the credit (added at the end of your plan).
                </span>
              </p>
            </div>
          )}

          <a
            href="https://samba.com/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] font-bold text-[#00A6E3] hover:underline block text-left"
          >
            See our attendance &amp; credit terms
          </a>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[58px] rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[15px] sm:text-[16px] transition disabled:opacity-70 cursor-pointer shadow-sm flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader inline size="w-4 h-4" />
                <span>Notifying team...</span>
              </>
            ) : (
              <span>Let the team know</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CantMakeItModal;
