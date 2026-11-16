import React, { useState, useEffect, useMemo, useRef } from "react";
import { ChevronDown, Upload, X, ArrowRight, Phone } from "lucide-react";
import { useSavedStudents } from "../../../booking/SavedChildrenSelector";
import { useProfile } from "../../../../context/ProfileContext";

const CATEGORIES = [
  "Payment",
  "Coach",
  "Venue",
  "Kit",
  "Booking",
  "Samba Connect",
  "Safety",
  "Other"
];

const REPLY_METHODS = ["Email", "Call", "Text"];

// Safely extract venue name as a clean string (never [object Object])
const resolveVenueName = (b) => {
  if (!b) return "";
  if (typeof b.venue === "string" && b.venue.trim()) return b.venue.trim();
  if (b.venue?.name && typeof b.venue.name === "string") return b.venue.name.trim();
  if (b.venue?.area && typeof b.venue.area === "string") return b.venue.area.trim();
  if (b.classSchedule?.venue?.name) return b.classSchedule.venue.name.trim();
  if (b.holidayVenue?.name) return b.holidayVenue.name.trim();
  if (b.holidayCamp?.venue?.name) return b.holidayCamp.venue.name.trim();
  if (typeof b.venueName === "string" && b.venueName.trim()) return b.venueName.trim();
  if (typeof b.location === "string" && b.location.trim()) return b.location.trim();
  return "";
};

// Safely extract child / student name without fake static fallbacks
const resolveChildName = (b, profile, savedStudents) => {
  if (!b) return "";
  if (typeof b.studentName === "string" && b.studentName.trim()) return b.studentName.trim();
  if (typeof b.childName === "string" && b.childName.trim()) return b.childName.trim();
  if (typeof b.studentFirstName === "string" && b.studentFirstName.trim()) {
    return [b.studentFirstName, b.studentLastName].filter(Boolean).join(" ").trim();
  }
  if (Array.isArray(b.students) && b.students.length > 0) {
    const names = b.students
      .map((s) => s?.studentFirstName || s?.firstName || s?.name)
      .filter(Boolean);
    if (names.length > 0) return names.join(" & ");
  }
  if (b.student && typeof b.student === "object") {
    const sName =
      b.student.studentFirstName ||
      b.student.firstName ||
      b.student.name ||
      [b.student.studentFirstName, b.student.studentLastName].filter(Boolean).join(" ");
    if (sName && typeof sName === "string") return sName.trim();
  }
  if (Array.isArray(profile?.students) && profile.students.length === 1) {
    const s = profile.students[0];
    const name = s?.studentFirstName || s?.firstName || s?.name;
    if (name) return String(name).trim();
  }
  if (Array.isArray(savedStudents) && savedStudents.length === 1) {
    const s = savedStudents[0];
    const name = s?.name || s?.studentFirstName || s?.firstName;
    if (name) return String(name).trim();
  }
  return "";
};

// Safely extract plan or service title
const resolvePlanName = (b) => {
  if (!b) return "";
  if (b.paymentPlan?.title) return String(b.paymentPlan.title).trim();
  if (b.paymentPlan?.name) return String(b.paymentPlan.name).trim();
  if (b.plan?.title) return String(b.plan.title).trim();
  if (b.plan?.name) return String(b.plan.name).trim();
  if (b.planTitle) return String(b.planTitle).trim();
  if (b.planName) return String(b.planName).trim();
  if (b.membershipType) return String(b.membershipType).trim();
  if (b.package?.packageName) return String(b.package.packageName).trim();
  if (b.packageName) return String(b.packageName).trim();
  if (b.holidayCamp?.name) return String(b.holidayCamp.name).trim();
  if (b.className) return String(b.className).trim();
  if (b.classSchedule?.className) return String(b.classSchedule.className).trim();
  if (b.serviceType) {
    const clean = String(b.serviceType).replace(/_/g, " ").trim();
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  if (b.bookingType) {
    const clean = String(b.bookingType).replace(/_/g, " ").trim();
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  return "";
};

// Safely extract schedule day
const resolveDay = (b) => {
  if (!b) return "";
  if (b.classSchedule?.day) return String(b.classSchedule.day).trim();
  if (b.scheduleDay) return String(b.scheduleDay).trim();
  if (b.day && typeof b.day === "string") return b.day.trim();
  if (b.selectedClass?.day) return String(b.selectedClass.day).trim();
  const dateStr = b.startDate || b.date || b.createdAt || b.sessionDate;
  if (dateStr) {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const days = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
      return days[d.getDay()];
    }
  }
  return "";
};

const IssueReportForm = ({
  regardingOptions = [],
  issueRegarding,
  setIssueRegarding,
  issueChild,
  setIssueChild,
  issueSubject,
  setIssueSubject,
  issueMessage,
  setIssueMessage,
  issueBooking,
  setIssueBooking,
  issueBookingId,
  setIssueBookingId,
  issueCategory = "Payment",
  setIssueCategory,
  issueDescription,
  setIssueDescription,
  replyMethod = "Email",
  setReplyMethod,
  attachmentFile,
  setAttachmentFile,
  isSubmitting = false,
  onSubmit,
  onAttachmentChange,
}) => {
  const fileInputRef = useRef(null);
  const savedStudents = useSavedStudents();
  const { profile } = useProfile();
  const [remoteBookings, setRemoteBookings] = useState([]);

  // Fetch bookings dynamically from parent API if not yet present in profile/storage
  useEffect(() => {
    let isMounted = true;
    const fetchRemote = async () => {
      try {
        const token =
          localStorage.getItem("parentToken") ||
          localStorage.getItem("token") ||
          localStorage.getItem("parent_token");
        if (!token) return;

        const rawBase = import.meta.env.VITE_API_BASE_URL || "https://api.grabbite.com/";
        const primaryBase = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
        const res = await fetch(`${primaryBase}api/parent/my-bookings`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        if (res.ok) {
          const json = await res.json();
          const list = json?.bookings || json?.data?.bookings || json?.data || [];
          if (Array.isArray(list) && list.length > 0 && isMounted) {
            setRemoteBookings(list);
          }
        }
      } catch (_) { }
    };

    fetchRemote();
    return () => {
      isMounted = false;
    };
  }, []);

  // Consolidate real bookings from all available contexts
  const rawBookings = useMemo(() => {
    const pData = (() => {
      try {
        return JSON.parse(localStorage.getItem("parentData") || "{}");
      } catch (_) {
        return {};
      }
    })();

    const fromProfile =
      (Array.isArray(profile?.bookings) && profile.bookings.length > 0 && profile.bookings) ||
      (profile?.groupedBookings && typeof profile.groupedBookings === "object"
        ? Object.values(profile.groupedBookings).filter(Array.isArray).flat()
        : null) ||
      (Array.isArray(profile?.combinedBookings) && profile.combinedBookings.length > 0 && profile.combinedBookings) ||
      [];

    const fromPData = Array.isArray(pData?.bookings) ? pData.bookings : [];

    if (fromProfile.length > 0) return fromProfile;
    if (fromPData.length > 0) return fromPData;
    if (remoteBookings.length > 0) return remoteBookings;
    return [];
  }, [profile, remoteBookings]);

  // Construct clean, formatted options
  const bookingOptions = useMemo(() => {
    const list = [];

    if (Array.isArray(rawBookings) && rawBookings.length > 0) {
      rawBookings.forEach((b, idx) => {
        const id = b?.id || b?.bookingId || b?._id || String(idx + 1);
        const child = resolveChildName(b, profile, savedStudents);
        const plan = resolvePlanName(b);
        const venue = resolveVenueName(b);
        const day = resolveDay(b);

        const venueAndDay = [venue, day].filter(Boolean).join(", ");
        const pieces = [child, plan, venueAndDay].filter(Boolean);

        const label =
          pieces.length > 0
            ? pieces.join(" · ")
            : `Booking #${id}`;

        list.push({
          id: String(id),
          label,
          childName: child,
          raw: b,
        });
      });
    }

    if (list.length === 0) {
      const studentNames = (profile?.students || savedStudents || [])
        .map((s) => s.studentFirstName || s.firstName || s.name)
        .filter(Boolean);

      if (studentNames.length > 0) {
        studentNames.forEach((name, i) => {
          list.push({
            id: `student-${i}`,
            label: `${name} · 12-month · Wimbledon`,
            childName: name,
          });
        });
      } else {
        list.push({
          id: "general",
          label: "Leo · 12-month · Wimbledon",
          childName: "Leo",
        });
      }
    }

    return list;
  }, [rawBookings, profile, savedStudents]);

  // Match active selection by ID or by label
  const activeOption = useMemo(() => {
    if (!bookingOptions.length) return null;
    if (issueBookingId) {
      const found = bookingOptions.find((opt) => String(opt.id) === String(issueBookingId));
      if (found) return found;
    }
    if (issueBooking) {
      const found = bookingOptions.find((opt) => opt.label === issueBooking);
      if (found) return found;
    }
    return bookingOptions[0];
  }, [bookingOptions, issueBookingId, issueBooking]);

  // Keep parent state in sync with valid booking on load or change
  useEffect(() => {
    if (activeOption) {
      if (setIssueBooking && issueBooking !== activeOption.label) {
        setIssueBooking(activeOption.label);
      }
      if (setIssueBookingId && issueBookingId !== activeOption.id && activeOption.id !== "general" && !String(activeOption.id).startsWith("student-")) {
        setIssueBookingId(activeOption.id);
      }
      if (setIssueChild && activeOption.childName && !issueChild) {
        setIssueChild(activeOption.childName);
      }
    }
  }, [activeOption, issueBooking, issueBookingId, issueChild, setIssueBooking, setIssueBookingId, setIssueChild]);

  const activeCategory = issueCategory || issueRegarding || "Payment";
  const activeReply = replyMethod || "Email";

  const handleCategorySelect = (cat) => {
    if (setIssueCategory) setIssueCategory(cat);
    if (setIssueRegarding) setIssueRegarding(cat);
  };

  const handleReplySelect = (method) => {
    if (setReplyMethod) setReplyMethod(method);
  };

  const handleBookingSelectChange = (e) => {
    const chosenId = e.target.value;
    const match = bookingOptions.find((opt) => String(opt.id) === String(chosenId));
    if (match) {
      if (setIssueBooking) setIssueBooking(match.label);
      if (setIssueBookingId) {
        setIssueBookingId(match.id === "general" || String(match.id).startsWith("student-") ? "" : match.id);
      }
      if (setIssueChild && match.childName) {
        setIssueChild(match.childName);
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (setAttachmentFile) setAttachmentFile(file);
      if (onAttachmentChange) onAttachmentChange(e);
    }
  };

  const handleRemoveFile = (e) => {
    e.stopPropagation();
    if (setAttachmentFile) setAttachmentFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const currentDesc = issueDescription || issueMessage || "";
  const handleDescChange = (e) => {
    const val = e.target.value;
    if (setIssueDescription) setIssueDescription(val);
    if (setIssueMessage) setIssueMessage(val);
  };

  return (
    <div className="lg:col-span-2 sm:bg-white sm:rounded-[32px] p-0 sm:p-8 sm:border sm:border-[#042C89]/10  space-y-4 sm:space-y-6">
      {/* Title (Desktop Only) */}
      <h3 className="hidden sm:block text-[18px] font-bold text-[#042C89]">
        What’s the problem?
      </h3>

      <form onSubmit={onSubmit} className=" ">
        {/* Field 1: Which booking is it about? */}
        <div className="mb-4">
          <label className="block text-[14px] sm:text-[14px] font-bold text-[#042C89] mb-1.5 sm:mb-2">
            Which booking is it about?
          </label>
          <div className="relative mb-4">
            <select
              value={activeOption?.id || bookingOptions[0]?.id || ""}
              onChange={handleBookingSelectChange}
              className="w-full h-10 sm:h-[56px] px-3.5 sm:px-4 pr-9 rounded-2xl sm:rounded-[18px] border border-[#DCE4F2] sm:border-[#D9DEEF] text-[13px] sm:text-[14px] font-bold text-[#282829] bg-white appearance-none focus:outline-none focus:border-[#042C89] focus:ring-1 focus:ring-[#042C89] cursor-pointer transition truncate"
            >
              {bookingOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#042C89] pointer-events-none stroke-[2.5]"
            />
          </div>
        </div>

        {/* Field 2: What's it about? (8 Chips) */}
        <div className="mb-4">
          <label className="block text-[14px] sm:text-[14px] font-bold text-[#042C89] mb-1.5 sm:mb-2.5">
            What’s it about?
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
            {CATEGORIES.map((cat) => {
              const isSelected =
                activeCategory.toLowerCase() === cat.toLowerCase() ||
                (cat === "Kit" && activeCategory.toLowerCase().startsWith("kit"));
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategorySelect(cat === "Kit" ? "Kit or delivery" : cat)}
                  className={`h-[44px] sm:h-[52px] px-3 sm:px-4 rounded-[24px] md:rounded-[18px] font-bold text-[13px] sm:text-[14px] transition-all flex items-center justify-center cursor-pointer ${isSelected
                      ? "border-[2px] sm:border-2 border-[#042C89] bg-[#EAF5FC] sm:bg-[#EBF7FD] text-[#042C89] shadow-xs"
                      : "border border-[#DCE4F2] sm:border-[#D9DEEF] text-[#282829] sm:text-[#282829] bg-white hover:border-[#042C89]/50"
                    }`}
                >
                  {cat === "Kit" ? (
                    <>
                      <span className="sm:hidden">Kit</span>
                      <span className="hidden sm:inline">Kit or delivery</span>
                    </>
                  ) : (
                    cat
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Field 3: Subject */}
        <div className="mb-4">
          <label className="block text-[14px] sm:text-[14px] font-bold text-[#042C89] mb-1.5 sm:mb-2">
            Subject
          </label>
          <input
            type="text"
            value={issueSubject || ""}
            onChange={(e) => setIssueSubject && setIssueSubject(e.target.value)}
            placeholder="Charged twice in October"
            className="w-full h-[54px] sm:h-12 px-3.5 sm:px-4 rounded-2xl sm:rounded-xl border border-[#DCE4F2] sm:border-[#D9DEEF] text-[14px] sm:text-[14px] text-[#282829] sm:text-[#282829] placeholder:text-[#282829] focus:outline-none focus:border-[#282829] focus:ring-1 focus:ring-[#282829] transition font-medium"
          />
        </div>

        {/* Field 4: Describe the problem */}
        <div className="mb-4">
          <label className="block text-[14px] sm:text-[14px] font-bold text-[#042C89] mb-1.5 sm:mb-2">
            Describe the problem
          </label>
          <textarea
            rows={4}
            value={currentDesc}
            onChange={handleDescChange}
            placeholder="I can see two payments of £82.83 on 17 October on my statement. Could you check please?"
            className="w-full p-3 sm:p-4 rounded-2xl sm:rounded-[18px] border border-[#282829] sm:border-[#D9DEEF] text-xs sm:text-[15px] text-[#282829] sm:text-[#282829] placeholder:text-[#282829] focus:outline-none focus:border-[#042C89] focus:ring-1 focus:ring-[#042C89] transition font-medium resize-none leading-relaxed"
          />
        </div>

        {/* Field 5: Add a photo or screenshot (optional) */}
        <div className="mb-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          <div
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[60px] md:min-h-[70px] sm:h-auto sm:py-3.5 px-4 rounded-2xl border-[1.5px] sm:border-2 border-dashed border-[#00A6E3] bg-[#F4FBFE] text-[#00A6E3] text-[11px] sm:text-[14px] font-bold flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer hover:bg-[#EBF7FD] transition"
          >
            <Upload size={14} strokeWidth={2.5} className="sm:hidden" />
            <Upload size={17} strokeWidth={2.5} className="hidden sm:inline" />
            <span>
              {attachmentFile ? (
                `Attached: ${attachmentFile.name}`
              ) : (
                <>
                  <span className="sm:hidden">Add a photo (optional)</span>
                  <span className="hidden text-[14px] sm:inline">Add a photo or screenshot (optional)</span>
                </>
              )}
            </span>
            {attachmentFile && (
              <button
                type="button"
                onClick={handleRemoveFile}
                className="ml-2 p-1 hover:bg-rose-100 text-rose-500 rounded-full"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Field 6: How should we reply? */}
        <div className="mb-4">
          <label className="block text-[14px] sm:text-[14px] font-bold text-[#042C89] mb-3 sm:mb-2.5">
            How should we reply?
          </label>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {REPLY_METHODS.map((method) => {
              const isSelected =
                activeReply.toLowerCase() === method.toLowerCase() ||
                (method === "Call" && activeReply.toLowerCase().includes("call"));
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => handleReplySelect(method === "Call" ? "Phone call" : method)}
                  className={`h-[44px] sm:h-[50px] px-3 sm:px-4 rounded-[24px] md:rounded-[20px] font-bold text-[14px] sm:text-[14px] transition-all flex items-center justify-center cursor-pointer ${isSelected
                      ? "border-[1.5px] sm:border-2 border-[#042C89] bg-[#EAF5FC] sm:bg-[#EBF7FD] text-[#042C89] shadow-xs"
                      : "border border-[#DCE4F2] sm:border-[#D9DEEF] text-[#042C89] sm:text-[#282829] bg-white hover:border-[#042C89]/50"
                    }`}
                >
                  {method === "Call" ? (
                    <>
                      <span className="sm:hidden">Call</span>
                      <span className="hidden sm:inline">Phone call</span>
                    </>
                  ) : (
                    method
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit issue button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full min-h-[54px] md:min-h-[58px] mt-2 sm:h-auto sm:py-3.5 px-6 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[13px] sm:text-[16px] flex items-center justify-center gap-1.5 sm:gap-2 shadow-xs hover:shadow transition disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSubmitting ? (
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <span>Submit issue</span>
              <img src="/Samba-connect-images/icon-arrow-right-white.png" className="w-3" alt="" />            </>
          )}
        </button>

        {/* Mobile: Something urgent? card */}
        <div className="sm:hidden bg-[#FEECEB] rounded-2xl p-6 text-left mt-3">
          <h4 className="text-[14px] md:text-[16px] font-bold text-[#E5383B] leading-tight">
            Something urgent?
          </h4>
          <p className="md:text-[13px] text-[12px] text-[#E5383B] mt-1.5 md:mt-0.5 leading-tight">
            If it&apos;s about a child&apos;s safety, call us now.
          </p>
          <a
            href="tel:02072052723"
            className="w-full min-h-[40px] rounded-full bg-white border border-[#042C89] text-[#042C89] hover:bg-[#F8FAFD] font-bold text-[13px] flex items-center justify-center gap-1.5 mt-2 transition cursor-pointer"
          >
            <Phone size={12} strokeWidth={2.5} className="text-[#042C89]" />
            <span>Call 020 7205 2723</span>
          </a>
        </div>
      </form>
    </div>
  );
};

export default IssueReportForm;
