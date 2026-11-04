import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, AlertCircle } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import Loader from '../../components/Loader';
import EmptyState from '../../components/profile/EmptyState';
import CancelTrial from '../../components/modals/CancelTrial';
import RenewPackage from '../../components/modals/RenewPackage';
import ChangePlanModal from '../../components/modals/ChangePlanModal';
import TransferClassModal from '../../components/modals/TransferClassModal';
import FreezeMembershipModal from '../../components/modals/FreezeMembershipModal';
import CantMakeItModal from '../../components/modals/CantMakeItModal';
import { showError, showWarning, showConfirm, showSuccess } from '../../../utils/swalHelper';

const ClockIcon = () => (
    <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#00A6E3"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0"
    >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
    </svg>
);

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const MyBookings = () => {
    const navigate = useNavigate();
    const { profile } = useProfile();

    const [activeTab, setActiveTab] = useState('Upcoming');
    const [selectedChildId, setSelectedChildId] = useState('Everyone');
    const [apiStudents, setApiStudents] = useState([]);

    const [cancelModal, setCancelModal] = useState({ open: false, booking: null });
    const [renewModal, setRenewModal] = useState({ open: false, booking: null });
    const [changePlanModal, setChangePlanModal] = useState({ open: false, booking: null });
    const [transferModal, setTransferModal] = useState({ open: false, booking: null });
    const [freezeModal, setFreezeModal] = useState({ open: false, booking: null });
    const [cantMakeItModal, setCantMakeItModal] = useState({ open: false, booking: null });

    const [bookings, setBookings] = useState({
        upcoming: [],
        past: [],
        cancelled: []
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [visibleCount, setVisibleCount] = useState(10);

    // Fetch Bookings from API
    const fetchBooking = useCallback(async (studentId = null) => {
        setLoading(true);
        setError(null);

        const token =
            localStorage.getItem("parentToken") ||
            localStorage.getItem("parent_token") ||
            localStorage.getItem("token");

        if (!token) {
            setLoading(false);
            setError("Authentication token not found. Please log in again.");
            return;
        }

        const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
        const primaryBase = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

        const query =
            studentId && studentId !== "Everyone"
                ? `?studentId=${encodeURIComponent(studentId)}`
                : "";
        const endpoint = `${primaryBase}api/parent/my-bookings${query}`;

        try {
            let response;
            try {
                response = await fetch(endpoint, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                });
            } catch (fetchErr) {
                // Fallback to localhost:5000 if primary base is unreachable
                if (!primaryBase.includes("localhost:5000")) {
                    try {
                        response = await fetch(`http://localhost:5000/api/parent/my-bookings${query}`, {
                            method: "GET",
                            headers: {
                                Authorization: `Bearer ${token}`,
                                "Content-Type": "application/json",
                            },
                        });
                    } catch {
                        throw fetchErr;
                    }
                } else {
                    throw fetchErr;
                }
            }

            let resJson = {};
            try {
                resJson = await response.json();
            } catch {
                resJson = {};
            }

            if (!response.ok || resJson?.status === false) {
                // Legacy endpoint fallback if 404
                const parentData = JSON.parse(localStorage.getItem("parentData") || "{}");
                const parentId = parentData?.id;
                if (response.status === 404 && parentId) {
                    const legacyRes = await fetch(
                        `${primaryBase}api/parent/account-profile/my-bookings/${parentId}`,
                        {
                            method: "GET",
                            headers: {
                                Authorization: `Bearer ${token}`,
                                "Content-Type": "application/json",
                            },
                        }
                    );
                    if (legacyRes.ok) {
                        resJson = await legacyRes.json();
                    } else {
                        throw new Error(resJson?.message || "Failed to fetch bookings.");
                    }
                } else {
                    throw new Error(resJson?.message || "Failed to fetch bookings.");
                }
            }

            const data = resJson?.data;

            if (Array.isArray(data?.students)) {
                setApiStudents(data.students);
            }

            let upcoming = [];
            let past = [];
            let cancelled = [];

            if (Array.isArray(data)) {
                upcoming = data.filter((b) => {
                    const s = (b.status || "").toLowerCase();
                    return s === "active" || s === "upcoming" || s === "booked" || s === "confirmed";
                });
                past = data.filter((b) => {
                    const s = (b.status || "").toLowerCase();
                    return s === "completed" || s === "past" || s === "expired";
                });
                cancelled = data.filter((b) => {
                    const s = (b.status || "").toLowerCase();
                    return s === "cancelled" || s === "canceled" || s === "refunded";
                });
            } else if (data && typeof data === "object") {
                upcoming = data.upcomingBookings || data.upcoming || [];
                past = data.pastBookings || data.past || [];
                cancelled = data.cancelledBookings || data.cancelled || [];

                if (Array.isArray(data.bookings)) {
                    upcoming = data.bookings.filter((b) => {
                        const s = (b.status || "").toLowerCase();
                        return s === "active" || s === "upcoming" || s === "booked" || s === "confirmed";
                    });
                    past = data.bookings.filter((b) => {
                        const s = (b.status || "").toLowerCase();
                        return s === "completed" || s === "past" || s === "expired";
                    });
                    cancelled = data.bookings.filter((b) => {
                        const s = (b.status || "").toLowerCase();
                        return s === "cancelled" || s === "canceled" || s === "refunded";
                    });
                }
            }

            setBookings({
                upcoming,
                past,
                cancelled,
            });
        } catch (err) {
            console.error("Error fetching bookings:", err);
            setError(err?.message || "Unable to load bookings. Please check your connection.");
            setBookings({ upcoming: [], past: [], cancelled: [] });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBooking(null);
    }, [fetchBooking]);

    // Build dynamic children list for the filter pills with strict deduplication by name & ID
    const availableChildren = useMemo(() => {
        const list = [{ id: "Everyone", name: "Everyone", studentId: null }];
        const seenNames = new Set();
        const seenIds = new Set();

        const addStudent = (sid, rawName) => {
            if (!rawName) return;
            const name = String(rawName).trim();
            const lowerName = name.toLowerCase();
            const strId = sid !== null && sid !== undefined ? String(sid) : null;

            // Strict deduplication by child name: avoid showing the same child multiple times
            if (seenNames.has(lowerName)) {
                // If existing entry has no studentId and this one does, attach it
                if (strId && !seenIds.has(strId)) {
                    seenIds.add(strId);
                    const existing = list.find((item) => item.name.toLowerCase() === lowerName);
                    if (existing && !existing.studentId) {
                        existing.studentId = sid;
                        existing.id = strId;
                    }
                }
                return;
            }

            if (strId && seenIds.has(strId)) {
                return;
            }

            seenNames.add(lowerName);
            if (strId) seenIds.add(strId);

            list.push({
                id: strId || name,
                name,
                studentId: sid || null,
            });
        };

        // 1. Authoritative source: Profile registered students
        const profStudents = profile?.students || profile?.adminMeta?.students || [];
        if (Array.isArray(profStudents) && profStudents.length > 0) {
            profStudents.forEach((s) => {
                const sid = s.id || s.studentId;
                const name = s.studentFirstName || s.firstName || s.name;
                addStudent(sid, name);
            });
        }

        // 2. Authoritative source: Stored parentData students
        try {
            const stored = JSON.parse(localStorage.getItem("parentData") || "{}");
            if (Array.isArray(stored?.students) && stored.students.length > 0) {
                stored.students.forEach((s) => {
                    const sid = s.id || s.studentId;
                    const name = s.studentFirstName || s.firstName || s.name;
                    addStudent(sid, name);
                });
            }
        } catch {
            // ignore
        }

        // 3. API students if returned by endpoint
        if (Array.isArray(apiStudents) && apiStudents.length > 0) {
            apiStudents.forEach((s) => {
                const sid = s.id || s.studentId;
                const name = s.studentFirstName || s.firstName || s.name;
                addStudent(sid, name);
            });
        }

        // 4. Bookings data (only adds child if their name wasn't seen yet)
        const allB = [
            ...(bookings.upcoming || []),
            ...(bookings.past || []),
            ...(bookings.cancelled || []),
        ];
        allB.forEach((b) => {
            const studentObj =
                b.students?.find((s) => s?.classSchedule || s?.holidayClassSchedules) ||
                b.students?.[0] ||
                b.student;

            const name =
                b.childName ||
                b.studentName ||
                studentObj?.studentFirstName ||
                studentObj?.firstName;

            const sid =
                b.studentId ||
                studentObj?.id ||
                b.childId;

            addStudent(sid, name);
        });

        return list;
    }, [apiStudents, profile, bookings]);

    const handleChildChange = (child) => {
        setSelectedChildId(child.id);
        setVisibleCount(10);
        const sid = child.studentId || (child.id !== "Everyone" ? child.id : null);
        fetchBooking(child.id === "Everyone" ? null : sid);
    };

    const handleCancelCamp = async (booking) => {
        const result = await showConfirm(
            "Cancel Camp",
            "Are you sure you want to cancel this holiday camp?",
            "Yes, cancel it!"
        );

        if (result.isConfirmed) {
            setLoading(true);
            try {
                const token =
                    localStorage.getItem("parentToken") ||
                    localStorage.getItem("parent_token") ||
                    localStorage.getItem("token");
                const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
                const API_URL = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

                const response = await fetch(`${API_URL}api/parent/holiday/cancel/${booking.id}`, {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                });

                let data = {};
                try {
                    data = await response.json();
                } catch {
                    // ignore
                }

                if (!response.ok) {
                    throw new Error(data?.message || "Failed to cancel holiday camp");
                }

                showSuccess(data?.message || "Camp Cancelled successfully");
                fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId);
            } catch (err) {
                showError(err?.message || "Something went wrong");
            } finally {
                setLoading(false);
            }
        }
    };

    const handleCancelTrial = async ({ reason, notes, booking, studentIds }) => {
        setLoading(true);
        try {
            const token =
                localStorage.getItem("parentToken") ||
                localStorage.getItem("parent_token") ||
                localStorage.getItem("token");
            const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
            const API_URL = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

            const response = await fetch(`${API_URL}api/parent/actions/weekly-classes/trial/cancel-trial`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    bookingId: Number(booking.id),
                    cancelReason: reason,
                    additionalNote: notes,
                    studentIds: studentIds || [],
                }),
            });

            let data = {};
            try {
                data = await response.json();
            } catch {
                // ignore
            }

            if (!response.ok) throw new Error(data?.message || "Failed to cancel trial");

            showSuccess(data?.message || "Trial cancelled successfully");
            setCancelModal({ open: false, booking: null });
            fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId);
        } catch (err) {
            showError(err?.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    const formatBooking = (booking, index) => {
        const sType = (booking?.serviceType || booking?.type || "").toLowerCase();
        const isCamp = /camp/i.test(sType) || !!booking?.holidayCamp;

        // Child
        const studentObj =
            booking?.students?.find((s) => s?.classSchedule || s?.holidayClassSchedules || s?.holidayClassSchedule) ||
            booking?.students?.[0] ||
            booking?.student;

        const childName =
            booking?.childName ||
            booking?.studentName ||
            studentObj?.studentFirstName ||
            studentObj?.firstName ||
            "";

        const studentId =
            booking?.childId ||
            booking?.studentId ||
            studentObj?.id ||
            null;

        const schedId =
            booking?.classScheduleId ||
            studentObj?.classScheduleId ||
            studentObj?.classSchedule?.id ||
            booking?.classSchedule?.id;

        const classSchedule =
            booking?.classSchedule ||
            studentObj?.classSchedule ||
            studentObj?.holidayClassSchedule ||
            (Array.isArray(studentObj?.holidayClassSchedules) ? studentObj.holidayClassSchedules[0] : null) ||
            (Array.isArray(booking?.holidayClassSchedules) ? booking.holidayClassSchedules[0] : null) ||
            (Array.isArray(booking?.classes) && schedId ? booking.classes.find((c) => c.id === schedId) : booking?.classes?.[0]) ||
            (Array.isArray(booking?.holidayCamp?.classes) && schedId ? booking.holidayCamp.classes.find((c) => c.id === schedId) : booking?.holidayCamp?.classes?.[0]) ||
            (Array.isArray(booking?.venue?.classes) && schedId ? booking.venue.classes.find((c) => c.id === schedId) : booking?.venue?.classes?.[0]) ||
            null;

        const campDateObj =
            booking?.holidayCampDate ||
            (Array.isArray(booking?.holidayCampDates) ? booking.holidayCampDates[0] : null) ||
            (Array.isArray(booking?.holidayCamp?.holidayCampDates) ? booking.holidayCamp.holidayCampDates[0] : null) ||
            null;

        // Camp dates / duration
        const startDateStr =
            campDateObj?.startDate ||
            booking?.startDate ||
            booking?.sessionDate?.fullDate ||
            (typeof booking?.sessionDate === "string" ? booking.sessionDate : null) ||
            booking?.nextSessionDate ||
            classSchedule?.startDate ||
            booking?.date ||
            booking?.createdAt;

        const endDateStr =
            campDateObj?.endDate ||
            booking?.endDate ||
            classSchedule?.endDate ||
            null;

        const totalDays =
            campDateObj?.totalDays ||
            campDateObj?.sessionsMap?.length ||
            booking?.totalDays ||
            booking?.holidayCamp?.totalDays ||
            (startDateStr && endDateStr ? Math.max(1, Math.round((new Date(endDateStr) - new Date(startDateStr)) / (1000 * 60 * 60 * 24)) + 1) : null);

        let durationText = "";
        if (isCamp && totalDays) {
            durationText = `${totalDays} days of camp`;
        }

        let dateRangeStr = "";
        if (startDateStr && endDateStr) {
            try {
                const dStart = new Date(startDateStr);
                const dEnd = new Date(endDateStr);
                if (!isNaN(dStart.getTime()) && !isNaN(dEnd.getTime()) && dStart.getTime() !== dEnd.getTime()) {
                    const mStart = MONTHS[dStart.getMonth()] || "";
                    const mEnd = MONTHS[dEnd.getMonth()] || "";
                    dateRangeStr = mStart === mEnd
                        ? `${dStart.getDate()} – ${dEnd.getDate()} ${mStart}`
                        : `${dStart.getDate()} ${mStart} – ${dEnd.getDate()} ${mEnd}`;
                }
            } catch (_) {}
        }

        // Extract Date
        let day = "";
        let date = "";
        let month = "";
        let fullMonth = "";
        let year = new Date().getFullYear();

        if (booking?.sessionDate && typeof booking.sessionDate === "object") {
            day = booking.sessionDate.dayOfWeek || "";
            date = String(booking.sessionDate.dayOfMonth || "");
            month = booking.sessionDate.month || "";
            if (booking.sessionDate.fullDate) {
                const d = new Date(booking.sessionDate.fullDate);
                if (!isNaN(d.getTime())) {
                    fullMonth = d.toLocaleDateString("en-US", { month: "long" });
                    year = d.getFullYear();
                }
            }
        } else if (startDateStr) {
            const d = new Date(startDateStr);
            if (!isNaN(d.getTime())) {
                day = DAYS[d.getDay()] || "";
                date = String(d.getDate()).padStart(2, "0");
                month = MONTHS[d.getMonth()] || "";
                fullMonth = d.toLocaleDateString("en-US", { month: "long" });
                year = d.getFullYear();

                if (isCamp && endDateStr) {
                    const dEnd = new Date(endDateStr);
                    if (!isNaN(dEnd.getTime()) && dEnd.getTime() !== d.getTime()) {
                        date = `${d.getDate()}-${dEnd.getDate()}`;
                        day = `${DAYS[d.getDay()]}-${DAYS[dEnd.getDay()]}`;
                    }
                }
            }
        }

        // Venue & Address
        const venueName =
            booking?.venue?.name ||
            booking?.venueName ||
            booking?.classSchedule?.venue?.name ||
            booking?.holidayVenue?.name ||
            booking?.holidayCamp?.venue?.name ||
            (typeof booking?.venue === "string" ? booking.venue : "");

        const address =
            booking?.venue?.address ||
            booking?.venueAddress ||
            booking?.classSchedule?.venue?.address ||
            booking?.holidayVenue?.address ||
            booking?.holidayCamp?.venue?.address ||
            booking?.address ||
            "";

        const fullAddress = [venueName, address].filter(Boolean).join(" · ") || address || venueName;

        // Time & Details
        let time =
            booking?.detailsLine ||
            booking?.time ||
            booking?.scheduleTime ||
            classSchedule?.time ||
            "";

        if (!time && (classSchedule?.startTime || booking?.startTime)) {
            const start = classSchedule?.startTime || booking?.startTime;
            const end = classSchedule?.endTime || booking?.endTime;
            time = end ? `${start} – ${end}` : start;
        }

        if (!time && booking?.sessionTime) {
            time = booking.sessionTime;
        }

        // Class / Service Title
        const classType =
            booking?.title ||
            booking?.holidayCamp?.name ||
            booking?.className ||
            booking?.classType ||
            booking?.planTitle ||
            booking?.serviceType ||
            "Class Booking";

        const groupName =
            classSchedule?.className ||
            classSchedule?.name ||
            (booking?.className && booking?.className !== classType ? booking.className : "") ||
            studentObj?.className ||
            classSchedule?.groupName ||
            booking?.groupName ||
            "";

        // Coach
        let coachName = "";
        const rawCoach =
            booking?.coach ||
            booking?.coachName ||
            booking?.coach_name ||
            classSchedule?.coach ||
            classSchedule?.coachName ||
            classSchedule?.coach_name ||
            studentObj?.classSchedule?.coach ||
            studentObj?.classSchedule?.coachName ||
            studentObj?.holidayClassSchedules?.[0]?.coach ||
            studentObj?.holidayClassSchedules?.[0]?.coachName ||
            studentObj?.holidayClassSchedule?.coach ||
            studentObj?.coach ||
            studentObj?.coachName ||
            booking?.holidayCamp?.coach ||
            booking?.holidayCamp?.leadCoach ||
            booking?.holidayCamp?.coachName ||
            booking?.leadCoach ||
            booking?.headCoach ||
            booking?.instructor ||
            booking?.venue?.coach ||
            booking?.venue?.coachName ||
            booking?.venue?.leadCoach ||
            null;

        if (typeof rawCoach === "string") {
            coachName = rawCoach.trim();
        } else if (rawCoach && typeof rawCoach === "object") {
            coachName = `${rawCoach.firstName || rawCoach.first_name || ""} ${rawCoach.lastName || rawCoach.last_name || ""}`.trim() || rawCoach.name || rawCoach.fullName || "";
        }

        // Status
        const status = (booking?.status || "active").toLowerCase();
        const isAway =
            booking?.isAway ||
            status === "away" ||
            booking?.attendanceStatus === "absent";

        const isNextUp =
            booking?.isNextUp ||
            booking?.badge === "Next session" ||
            booking?.badge === "Tomorrow" ||
            booking?.badge === "Today" ||
            (index === 0 && activeTab === "Upcoming");

        const bookingId = booking?.bookingId || booking?.id;
        const bookingStudentId =
            booking?.bookingStudentId ||
            booking?.studentId ||
            studentObj?.bookingStudentId ||
            studentObj?.id ||
            studentId;
        const classScheduleId =
            booking?.classScheduleId ||
            booking?.classSchedule?.id ||
            studentObj?.classScheduleId ||
            studentObj?.classSchedule?.id ||
            schedId;

        return {
            id: booking?.id || booking?.bookingId || `booking-${index}`,
            bookingId,
            bookingStudentId,
            classScheduleId,
            sessionDate: booking?.sessionDate,
            rawSessionDate: booking?.sessionDate || booking?.nextSessionDate || startDateStr || booking?.date,
            day,
            date,
            month,
            fullMonth: fullMonth || month,
            year,
            classType,
            groupName,
            durationText,
            dateRangeStr,
            venue: venueName,
            address: fullAddress,
            time,
            childName,
            studentId,
            coachName,
            isNextUp,
            isCamp,
            isAway,
            status,
            serviceType: sType,
            canCancel: booking?.canCancel !== false,
            bookingRaw: booking,
        };
    };

    const rawList = useMemo(() => {
        if (activeTab === "Upcoming") return bookings.upcoming;
        if (activeTab === "Past") return bookings.past;
        if (activeTab === "Cancelled") return bookings.cancelled;
        return [];
    }, [activeTab, bookings]);

    const displayList = useMemo(() => {
        return rawList.map((item, index) => formatBooking(item, index));
    }, [rawList, activeTab]);

    const filteredList = useMemo(() => {
        if (selectedChildId === "Everyone") return displayList;
        const selectedChildObj = availableChildren.find((c) => c.id === selectedChildId);
        const selectedChildName = selectedChildObj?.name?.trim().toLowerCase();

        return displayList.filter((item) => {
            if (!item.studentId && !item.childName) return true;
            const itemChildName = (item.childName || "").trim().toLowerCase();
            return (
                (selectedChildObj?.studentId && String(item.studentId) === String(selectedChildObj.studentId)) ||
                (selectedChildObj?.id && String(item.studentId) === String(selectedChildObj.id)) ||
                (selectedChildName && itemChildName === selectedChildName)
            );
        });
    }, [displayList, selectedChildId, availableChildren]);

    const visibleItems = useMemo(() => {
        return filteredList.slice(0, visibleCount);
    }, [filteredList, visibleCount]);

    const seenMonths = new Set();

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            {/* TOP HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-[28px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-tight">
                        Your
                    </h1>
                    <div className="font-gasoek gasoek text-[35px] sm:text-[42px] text-[#00D084] leading-tight">
                        <span className="relative inline-block">
                            <span className="relative z-10 gasoek">bookings.</span>
                            <img
                                src="/Samba-connect-images/swoosh-underline-yellow.png"
                                className="absolute left-0 right-0 -bottom-[5px]  z-[99] w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
                                alt=""
                            />
                        </span>
                    </div>
                </div>

                <button
                    onClick={() => navigate('/booking')}
                    className="h-[52px] rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[14px] px-6 flex items-center gap-2 transition cursor-pointer self-start"
                >
                    <span className="text-[20px] font-semibold leading-none">+</span>
                    <span>Book something new</span>
                </button>
            </div>

            {/* FILTER PILLS ROW */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
                {/* Status Tabs */}
                <div className="inline-flex self-start items-center gap-0 bg-white border border-[#042C89]/10 rounded-full p-1.5">
                    {['Upcoming', 'Past', 'Cancelled'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => {
                                setActiveTab(tab);
                                setVisibleCount(10);
                            }}
                            className={`min-h-[44px] min-w-[134px]  rounded-full text-[15px] font-bold transition cursor-pointer ${
                                activeTab === tab
                                    ? 'bg-[#042C89] text-white'
                                    : 'text-[#042C89] hover:bg-gray-50'
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Child Filter */}
                <div className="flex items-center gap-2 self-start sm:self-auto overflow-x-auto max-w-full pb-1">
                    {availableChildren.map((child) => (
                        <button
                            key={child.id}
                            onClick={() => handleChildChange(child)}
                            className={`h-[48px] px-4 rounded-full text-[14px] font-bold transition cursor-pointer whitespace-nowrap ${
                                selectedChildId === child.id
                                    ? 'bg-[#042C89] text-white border border-[#042C89]'
                                    : 'bg-white border border-[#042C89]/10 text-[#042C89] hover:bg-gray-50'
                            }`}
                        >
                            {child.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* ERROR STATE */}
            {error && !loading && (
                <div className="bg-red-50 border border-red-200 rounded-[24px] p-8 text-center max-w-xl mx-auto my-8 shadow-sm">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600">
                        <AlertCircle size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-red-900 mb-2 font-poppins">
                        Unable to load bookings
                    </h3>
                    <p className="text-sm text-red-700 mb-6">{error}</p>
                    <button
                        onClick={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
                        className="h-11 px-6 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-sm transition cursor-pointer"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* BOOKINGS LIST */}
            {loading ? (
                <Loader />
            ) : !error && visibleItems.length > 0 ? (
                <div className="space-y-5">
                    {visibleItems.map((item, index) => {
                        const monthKey = `${item.fullMonth}-${item.year}`;
                        let showMonthHeader = false;
                        if (!item.isCamp && item.fullMonth && !seenMonths.has(monthKey)) {
                            if (index > 0) {
                                showMonthHeader = true;
                            }
                            seenMonths.add(monthKey);
                        }

                        return (
                            <div key={item.id || index} className="space-y-5">
                                {/* Month Section Header */}
                                {showMonthHeader && (
                                    <div className="flex items-center gap-2.5 h-12 px-5 rounded-xl bg-[#E6F1FC] text-xs font-extrabold text-[#042C89] uppercase">
                                        <img
                                            src="/Samba-connect-images/icon-calendar-navy.png"
                                            alt=""
                                            className="w-4 h-4 object-contain"
                                        />
                                        <span>{item.fullMonth}</span>
                                    </div>
                                )}

                                {item.isCamp && (
                                    <div className="flex items-center gap-2.5 h-12 px-5 rounded-xl bg-[#E6F1FC] text-xs font-extrabold text-[#042C89] uppercase">
                                        <img
                                            src="/Samba-connect-images/icon-camp-sun-navy.png"
                                            alt=""
                                            className="w-4 h-4 object-contain"
                                        />
                                        <span>{item.fullMonth ? `${item.fullMonth} · Holiday camp` : 'Holiday camp'}</span>
                                    </div>
                                )}

                                {/* Main Booking Card */}
                                <div className="relative bg-white rounded-[20px] px-5 sm:px-6 py-4 border border-[#042C89]/10">
                                    {item.isNextUp && (
                                        <span className="absolute -top-[11px] left-6 z-10 bg-[#00D084] text-[#042C89] font-bold text-[11px] h-[22px] px-3 rounded-full inline-flex items-center">
                                            Next up
                                        </span>
                                    )}

                                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_110px_170px_270px] lg:items-center gap-4 lg:gap-6">
                                        {/* 1. Date & Title */}
                                        <div className="flex items-center gap-5 min-w-0">
                                            {(item.day || item.date || item.month) ? (
                                                <div className="w-[76px] h-[84px] bg-[#FFDE14] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0 p-1 shadow-xs">
                                                    <span className={`uppercase font-extrabold truncate ${item.day?.length > 4 ? 'text-[10px]' : 'text-[12px]'}`}>
                                                        {item.day}
                                                    </span>
                                                    <span className={`font-gasoek font-normal leading-none my-0.5 truncate ${item.date?.length > 2 ? 'text-[20px]' : 'text-[28px]'}`}>
                                                        {item.date}
                                                    </span>
                                                    <span className="text-[12px] uppercase font-extrabold truncate">
                                                        {item.month}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="w-[76px] h-[84px] bg-[#EAF2FB] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0">
                                                    <Calendar size={24} className="text-[#00A6E3]" />
                                                </div>
                                            )}

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="text-[17px] font-poppins font-bold text-[#042C89]">
                                                        {item.classType}
                                                    </h3>
                                                    {item.isCamp && (
                                                        <span className="bg-[#ECFDF5] text-[#059669] font-bold text-[11px] px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 shrink-0">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
                                                            Booked
                                                        </span>
                                                    )}
                                                    {item.groupName && item.groupName !== item.classType && (
                                                        <span className="px-2.5 py-0.5 rounded-full bg-[#EBF7FD] text-[#00A6E3] text-[11px] font-bold whitespace-nowrap">
                                                            {item.groupName}
                                                        </span>
                                                    )}
                                                </div>

                                                {item.address && (
                                                    <p className="text-[13px] text-[#797A88] font-normal mt-1 truncate" title={item.address}>
                                                        {item.address}
                                                    </p>
                                                )}

                                                {/* Timing & Duration strip */}
                                                <div className="flex flex-wrap items-center gap-3.5 mt-2 text-[13px] font-bold text-[#34353B]">
                                                    {item.time && (
                                                        <p className="flex items-center gap-1.5 text-[#34353B]">
                                                            <ClockIcon />
                                                            <span>{item.time}</span>
                                                        </p>
                                                    )}
                                                    {item.durationText && (
                                                        <p className="flex items-center gap-1.5 text-[#042C89]">
                                                            <Calendar size={14} className="text-[#00A6E3] shrink-0" />
                                                            <span>{item.durationText}</span>
                                                        </p>
                                                    )}
                                                    {item.dateRangeStr && !item.durationText && (
                                                        <p className="flex items-center gap-1.5 text-[#797A88] font-medium text-[12px]">
                                                            <span>({item.dateRangeStr})</span>
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Child & Coach container (on lg: screens, lg:contents makes children direct grid items) */}
                                        <div className="flex items-center gap-8 lg:contents">
                                            {/* 2. Child Column */}
                                            <div className="min-w-0">
                                                <p className="text-[12px] font-bold text-[#797A88]">Child</p>
                                                <p className="font-bold text-[15px] text-[#042C89] mt-1 truncate">
                                                    {item.childName || "Child"}
                                                </p>
                                            </div>

                                            {/* 3. Coach Column */}
                                            <div className="min-w-0">
                                                <p className="text-[12px] font-bold text-[#797A88]">Coach</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="w-6 h-6 rounded-full bg-[#00A6E3] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                                                        {(item.coachName || (item.isCamp ? "Lead Coach" : "TBC")).charAt(0).toUpperCase()}
                                                    </span>
                                                    <span className="font-bold text-[15px] text-[#042C89] truncate">
                                                        {item.coachName || (item.isCamp ? "Lead Coach" : "Coach TBC")}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* 4. Action Buttons */}
                                        <div className="flex items-center justify-start lg:justify-end gap-3 shrink-0">
                                            {item.isAway ? (
                                                <span className="bg-[#FEF3C7] text-[#D97706] font-bold text-xs h-8 px-3.5 rounded-full inline-flex items-center gap-1.5">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
                                                    Marked as away
                                                </span>
                                            ) : (
                                                <>
                                                    {item.address && (
                                                        <a
                                                            href={`https://maps.google.com/?q=${encodeURIComponent(item.address)}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="h-11 px-5 rounded-full bg-[#EAF2FB] hover:bg-[#dbe7f7] text-[#042C89] font-bold text-[13px] flex items-center gap-2 transition whitespace-nowrap"
                                                        >
                                                            <img
                                                                src="/Samba-connect-images/icon-directions-sign-navy.png"
                                                                alt=""
                                                                className="w-4 h-4 object-contain"
                                                            />
                                                            <span>Directions</span>
                                                        </a>
                                                    )}

                                                    {item.canCancel && (
                                                        <button
                                                            onClick={() =>
                                                                setCantMakeItModal({
                                                                    open: true,
                                                                    booking: {
                                                                        ...item,
                                                                        ...(item.bookingRaw || {}),
                                                                        bookingId: item.bookingRaw?.bookingId || item.bookingRaw?.id || item.bookingId || item.id,
                                                                        bookingStudentId: item.bookingRaw?.bookingStudentId || item.bookingRaw?.studentId || item.bookingStudentId || item.studentId,
                                                                        classScheduleId: item.bookingRaw?.classScheduleId || item.bookingRaw?.classSchedule?.id || item.classScheduleId,
                                                                        sessionDate: item.sessionDate || item.rawSessionDate || item.bookingRaw?.sessionDate,
                                                                    },
                                                                })
                                                            }
                                                            className="h-11 px-6 rounded-full border-[1.5px] border-[#042C89] text-[#042C89] hover:bg-gray-50 font-bold text-[13px] transition cursor-pointer whitespace-nowrap"
                                                        >
                                                            Can&apos;t make it
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {filteredList.length > visibleCount && (
                        <div className="text-center pt-4 pb-10">
                            <button
                                onClick={() => setVisibleCount((prev) => prev + 10)}
                                className="text-sm font-bold text-[#00A6E3] hover:underline cursor-pointer"
                            >
                                Show more
                            </button>
                        </div>
                    )}
                </div>
            ) : !loading && !error ? (
                <EmptyState
                    message={
                        activeTab === 'Upcoming'
                            ? 'No upcoming bookings'
                            : activeTab === 'Past'
                            ? 'No past bookings'
                            : 'No cancelled bookings'
                    }
                    subMessage={
                        activeTab === 'Upcoming'
                            ? "You don't have any upcoming sessions scheduled. Click the button above to book a class or camp!"
                            : activeTab === 'Past'
                            ? 'Past completed sessions will appear here.'
                            : "You don't have any cancelled bookings."
                    }
                />
            ) : null}

            {/* Modals */}
            <CantMakeItModal
                isOpen={cantMakeItModal.open}
                onClose={() => setCantMakeItModal({ open: false, booking: null })}
                booking={cantMakeItModal.booking}
                onSuccess={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
            />

            <ChangePlanModal
                isOpen={changePlanModal.open}
                onClose={() => setChangePlanModal({ open: false, booking: null })}
                booking={changePlanModal.booking}
                onSuccess={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
            />
            <CancelTrial
                isOpen={cancelModal.open}
                onClose={() => setCancelModal({ open: false, booking: null })}
                onConfirm={handleCancelTrial}
                booking={cancelModal.booking}
            />
            <RenewPackage
                isOpen={renewModal.open}
                onClose={() => setRenewModal({ open: false, booking: null })}
                booking={renewModal.booking}
                onSuccess={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
            />
            <TransferClassModal
                isOpen={transferModal.open}
                onClose={() => setTransferModal({ open: false, booking: null })}
                booking={transferModal.booking}
                onSuccess={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
            />
            <FreezeMembershipModal
                isOpen={freezeModal.open}
                onClose={() => setFreezeModal({ open: false, booking: null })}
                booking={freezeModal.booking}
                onSuccess={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
            />
        </div>
    );
};

export default MyBookings;
