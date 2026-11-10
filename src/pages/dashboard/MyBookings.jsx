import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, AlertCircle, CalendarPlus, PhoneCall, ChevronDown, X, ArrowRightLeft } from 'lucide-react';
import Swal from 'sweetalert2';
import { useProfile } from '../../context/ProfileContext';
import Loader from '../../components/Loader';
import EmptyState from '../../components/profile/EmptyState';
import CancelTrial from '../../components/modals/CancelTrial';
import RenewPackage from '../../components/modals/RenewPackage';
import ChangePlanModal from '../../components/modals/ChangePlanModal';
import TransferClassModal from '../../components/membership/TransferClassModal';
import FreezeMembershipModal from '../../components/membership/FreezeMembershipModal';
import CantMakeItModal from '../../components/modals/CantMakeItModal';
import RebookTrialModal from '../../components/modals/RebookTrialModal';
import RemoveWaitingListModal from '../../components/modals/RemoveWaitingListModal';
import CancelMembershipModal from '../../components/membership/CancelMembershipModal';
import { addToCalendar, openGoogleCalendar } from '../../utils/calendarHelper';
import { showError, showConfirm, showSuccess } from '../../../utils/swalHelper';

// Calculate refund tiers for camp cancellations
const calculateCampRefund = (sessionDate, price = 50) => {
    let daysRemaining = 999;
    if (sessionDate) {
        const d = new Date(sessionDate);
        if (!isNaN(d.getTime())) {
            const now = new Date();
            const diffMs = d.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0);
            daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        }
    }

    if (daysRemaining >= 14) {
        return {
            daysRemaining,
            tier: '>=14',
            percentage: 100,
            refundAmount: Number(price).toFixed(2),
            policyText: '100% full refund'
        };
    } else if (daysRemaining >= 7) {
        const amount = (Number(price) * 0.25).toFixed(2);
        return {
            daysRemaining,
            tier: '7-14',
            percentage: 25,
            refundAmount: amount,
            policyText: '25% partial refund'
        };
    } else {
        return {
            daysRemaining,
            tier: '<7',
            percentage: 0,
            refundAmount: '0.00',
            policyText: 'Non-refundable (< 7 days before camp)'
        };
    }
};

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
    const [openActionMenuId, setOpenActionMenuId] = useState(null);

    // Close actions dropdown on outside click
    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (!e.target.closest('[data-actions-menu]')) {
                setOpenActionMenuId(null);
            }
        };
        if (openActionMenuId !== null) {
            document.addEventListener('click', handleOutsideClick);
        }
        return () => document.removeEventListener('click', handleOutsideClick);
    }, [openActionMenuId]);

    // Pre-existing Modals state
    const [cancelModal, setCancelModal] = useState({ open: false, booking: null });
    const [rebookTrialModal, setRebookTrialModal] = useState({ open: false, booking: null });
    const [removeWaitingModal, setRemoveWaitingModal] = useState({ open: false, booking: null });
    const [renewModal, setRenewModal] = useState({ open: false, booking: null });
    const [changePlanModal, setChangePlanModal] = useState({ open: false, booking: null });
    const [transferModal, setTransferModal] = useState({ open: false, booking: null });
    const [freezeModal, setFreezeModal] = useState({ open: false, booking: null });
    const [cantMakeItModal, setCantMakeItModal] = useState({ open: false, booking: null });
    const [cancelMembershipModal, setCancelMembershipModal] = useState({ open: false, booking: null });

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

            const isUpcomingStatus = (st) => {
                const s = (st || "").toLowerCase();
                return (
                    s === "active" ||
                    s === "upcoming" ||
                    s === "booked" ||
                    s === "confirmed" ||
                    s === "offer made" ||
                    s === "frozen" ||
                    s === "freezed" ||
                    s === "paused" ||
                    s === "pending" ||
                    s.includes("freeze") ||
                    s.includes("frozen") ||
                    s.includes("wait")
                );
            };

            const isPastStatus = (st) => {
                const s = (st || "").toLowerCase();
                return (
                    s === "completed" ||
                    s === "past" ||
                    s === "expired" ||
                    s === "attended" ||
                    s === "ended"
                );
            };

            const isCancelledStatus = (st) => {
                const s = (st || "").toLowerCase();
                return (
                    s === "cancelled" ||
                    s === "canceled" ||
                    s === "refunded"
                );
            };

            if (Array.isArray(data)) {
                upcoming = data.filter((b) => isUpcomingStatus(b.status) || (!isPastStatus(b.status) && !isCancelledStatus(b.status)));
                past = data.filter((b) => isPastStatus(b.status));
                cancelled = data.filter((b) => isCancelledStatus(b.status));
            } else if (data && typeof data === "object") {
                upcoming = data.upcomingBookings || data.upcoming || [];
                past = data.pastBookings || data.past || [];
                cancelled = data.cancelledBookings || data.cancelled || [];

                if (Array.isArray(data.bookings)) {
                    upcoming = data.bookings.filter((b) => isUpcomingStatus(b.status) || (!isPastStatus(b.status) && !isCancelledStatus(b.status)));
                    past = data.bookings.filter((b) => isPastStatus(b.status));
                    cancelled = data.bookings.filter((b) => isCancelledStatus(b.status));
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

    // Build dynamic children list for filter pills
    const availableChildren = useMemo(() => {
        const list = [{ id: "Everyone", name: "Everyone", studentId: null }];
        const seenNames = new Set();
        const seenIds = new Set();

        const addStudent = (sid, rawName) => {
            if (!rawName) return;
            const name = String(rawName).trim();
            const lowerName = name.toLowerCase();
            const strId = sid !== null && sid !== undefined ? String(sid) : null;

            if (seenNames.has(lowerName)) {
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

            if (strId && seenIds.has(strId)) return;

            seenNames.add(lowerName);
            if (strId) seenIds.add(strId);

            list.push({
                id: strId || name,
                name,
                studentId: sid || null,
            });
        };

        const profStudents = profile?.students || profile?.adminMeta?.students || [];
        if (Array.isArray(profStudents) && profStudents.length > 0) {
            profStudents.forEach((s) => {
                const sid = s.id || s.studentId;
                const name = s.studentFirstName || s.firstName || s.name;
                addStudent(sid, name);
            });
        }

        try {
            const stored = JSON.parse(localStorage.getItem("parentData") || "{}");
            if (Array.isArray(stored?.students) && stored.students.length > 0) {
                stored.students.forEach((s) => {
                    const sid = s.id || s.studentId;
                    const name = s.studentFirstName || s.firstName || s.name;
                    addStudent(sid, name);
                });
            }
        } catch (_) {}

        if (Array.isArray(apiStudents) && apiStudents.length > 0) {
            apiStudents.forEach((s) => {
                const sid = s.id || s.studentId;
                const name = s.studentFirstName || s.firstName || s.name;
                addStudent(sid, name);
            });
        }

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

            const sid = b.studentId || studentObj?.id || b.childId;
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

    const handleLeaveWaitingList = async (booking) => {
        const result = await showConfirm(
            "Leave Waiting List",
            "Are you sure you want to remove this booking from the priority waiting list?",
            "Yes, leave list"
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

                const bookingId = booking?.id || booking?.bookingId;
                const response = await fetch(`${API_URL}api/parent/waiting-list/remove/${bookingId}`, {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                });

                showSuccess("Removed", "You have been removed from the waiting list.");
                fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId);
            } catch (err) {
                showError(err?.message || "Failed to leave waiting list.");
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
            } catch (_) {}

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

    const handleCancelCamp = async (item) => {
        const refund = calculateCampRefund(item.rawSessionDate || item.date, item.price || item.totalPrice || 50);

        if (refund.daysRemaining < 7) {
            showError(
                "Non-refundable",
                "Cancellations less than 7 days before the camp start date are non-refundable. Please contact our team."
            );
            return;
        }

        const result = await showConfirm(
            "Cancel Camp Booking",
            `Camp: ${item.serviceTitle || 'Holiday Camp'}\n\nCancellation Policy:\nâ€¢ ${refund.percentage}% refund (Â£${refund.refundAmount}) will be refunded back to your original payment card via Stripe.\n\nAre you sure you want to proceed?`,
            "Yes, cancel booking"
        );

        if (!result.isConfirmed) return;

        setLoading(true);
        try {
            const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
            const API_URL = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;
            const token = localStorage.getItem("parentToken");

            const response = await fetch(`${API_URL}api/parent/holiday/cancel/${item.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                }
            });
            const data = await response.json().catch(() => null);

            if (!response.ok || data?.status === false) {
                throw new Error(data?.message || "Failed to cancel holiday camp");
            }

            showSuccess("Camp Cancelled", data?.message || `Booking cancelled. Â£${refund.refundAmount} has been refunded via Stripe.`);
            fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId);
        } catch (err) {
            showError("Cancellation Failed", err?.message || "Something went wrong while cancelling the camp booking.");
        } finally {
            setLoading(false);
        }
    };

    const handleWhatToBring = (campName) => {
        Swal.fire({
            title: `<span style="color:#042C89;font-weight:bold;font-size:22px;">What to bring to camp</span>`,
            html: `
                <div style="text-align:left;font-size:14px;color:#282829;line-height:1.6;margin-top:10px;">
                    <p style="color:#797A88;margin-bottom:12px;">Camp: <strong>${campName || 'Holiday Camp'}</strong></p>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                        <div style="padding:10px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;display:flex;align-items:center;gap:8px;">
                            <span style="font-size:18px;">ðŸ‘•</span> <strong style="color:#042C89;">Samba kit</strong>
                        </div>
                        <div style="padding:10px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;display:flex;align-items:center;gap:8px;">
                            <span style="font-size:18px;">ðŸ‘Ÿ</span> <strong style="color:#042C89;">Boots / Trainers</strong>
                        </div>
                        <div style="padding:10px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;display:flex;align-items:center;gap:8px;">
                            <span style="font-size:18px;">ðŸ›¡ï¸</span> <strong style="color:#042C89;">Shin pads</strong>
                        </div>
                        <div style="padding:10px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;display:flex;align-items:center;gap:8px;">
                            <span style="font-size:18px;">ðŸ’§</span> <strong style="color:#042C89;">Refillable water</strong>
                        </div>
                        <div style="padding:10px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;display:flex;align-items:center;gap:8px;">
                            <span style="font-size:18px;">ðŸ¥ª</span> <strong style="color:#042C89;">Nut-free lunch</strong>
                        </div>
                        <div style="padding:10px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;display:flex;align-items:center;gap:8px;">
                            <span style="font-size:18px;">ðŸŒ¦ï¸</span> <strong style="color:#042C89;">Weather gear</strong>
                        </div>
                    </div>
                    <p style="margin-top:14px;font-size:12px;color:#797A88;">* Please label all clothing & bottles. Strictly nut-free venue.</p>
                </div>
            `,
            confirmButtonText: 'Got it',
            confirmButtonColor: '#042C89',
            customClass: {
                popup: 'rounded-[24px]'
            }
        });
    };

    const handleContactCoach = (booking) => {
        const coachName = booking?.coachName || 'Your Assigned Coach';
        Swal.fire({
            title: `<span style="color:#042C89;font-weight:bold;font-size:22px;">Contact ${coachName}</span>`,
            html: `
                <div style="text-align:left;font-size:14px;color:#282829;line-height:1.6;margin-top:10px;">
                    <p style="color:#797A88;margin-bottom:12px;">You can reach your 1-to-1 coach directly for session coordination:</p>
                    <div style="display:flex;flex-direction:column;gap:10px;">
                        <a href="tel:02072052723" style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;color:#042C89;text-decoration:none;font-weight:bold;">
                            <span>ðŸ“ž</span> Call: 020 7205 2723
                        </a>
                        <a href="https://wa.me/442072052723" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:12px;background:#EAFBF3;border:1px solid #B8E8D2;color:#008A52;text-decoration:none;font-weight:bold;">
                            <span>ðŸ’¬</span> WhatsApp Coach
                        </a>
                        <a href="mailto:coach@sambasoccerschools.com" style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;color:#042C89;text-decoration:none;font-weight:bold;">
                            <span>âœ‰ï¸</span> Email: coach@sambasoccerschools.com
                        </a>
                    </div>
                </div>
            `,
            confirmButtonText: 'Close',
            confirmButtonColor: '#042C89',
            customClass: {
                popup: 'rounded-[24px]'
            }
        });
    };

    const handlePartyDetails = (booking) => {
        Swal.fire({
            title: `<span style="color:#042C89;font-weight:bold;font-size:22px;">Birthday Party Details</span>`,
            html: `
                <div style="text-align:left;font-size:14px;color:#282829;line-height:1.6;margin-top:10px;">
                    <p style="color:#797A88;margin-bottom:12px;">Party booking: <strong>${booking?.childName || 'Birthday Child'}</strong></p>
                    <div style="padding:12px;border-radius:12px;background:#F8FAFD;border:1px solid #D9DEEF;margin-bottom:12px;">
                        <p style="font-weight:bold;color:#042C89;margin-bottom:4px;">ðŸŽ‚ Party Package Info</p>
                        <p style="font-size:12px;color:#797A88;">Paid upfront & non-refundable. Includes Samba coach, medals, trophies, and football games.</p>
                    </div>
                    <p style="font-size:13px;color:#282829;margin-bottom:8px;">Need to submit dietary requirements or guest count updates?</p>
                    <a href="tel:02072052723" style="display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:10px;background:#042C89;color:white;text-decoration:none;font-weight:bold;font-size:13px;">
                        ðŸ“ž Contact Events Team (020 7205 2723)
                    </a>
                </div>
            `,
            confirmButtonText: 'Done',
            confirmButtonColor: '#042C89',
            customClass: {
                popup: 'rounded-[24px]'
            }
        });
    };

    const formatBooking = (booking, index) => {
        const sType = (booking?.serviceType || booking?.type || "").toLowerCase();
        const bType = (booking?.bookingType || "").toLowerCase();

        const isCamp = /camp/i.test(sType) || !!booking?.holidayCamp;
        const isWeeklyMembership =
            sType.includes("membership") ||
            bType.includes("membership") ||
            sType === "weekly class membership";
        const isTrial =
            sType.includes("trial") ||
            bType.includes("trial") ||
            sType === "weekly class trial";
        const isWaitingList =
            bType.includes("waiting") ||
            sType.includes("waiting") ||
            (booking?.status || "").toLowerCase().includes("waiting");
        const isOneToOne =
            sType.includes("one to one") ||
            sType.includes("1:1") ||
            sType.includes("1 to 1") ||
            sType.includes("one-to-one");
        const isBirthdayParty = sType.includes("birthday");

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
                        ? `${dStart.getDate()} â€“ ${dEnd.getDate()} ${mStart}`
                        : `${dStart.getDate()} ${mStart} â€“ ${dEnd.getDate()} ${mEnd}`;
                }
            } catch (_) {}
        }

        // Date breakdown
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

        const fullAddress = [venueName, address].filter(Boolean).join(" Â· ") || address || venueName;

        let time =
            booking?.detailsLine ||
            booking?.time ||
            booking?.scheduleTime ||
            classSchedule?.time ||
            "";

        if (!time && (classSchedule?.startTime || booking?.startTime)) {
            const start = classSchedule?.startTime || booking?.startTime;
            const end = classSchedule?.endTime || booking?.endTime;
            time = end ? `${start} â€“ ${end}` : start;
        }

        if (!time && booking?.sessionTime) {
            time = booking.sessionTime;
        }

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
            booking?.leadCoach ||
            null;

        if (typeof rawCoach === "string") {
            coachName = rawCoach.trim();
        } else if (rawCoach && typeof rawCoach === "object") {
            coachName = `${rawCoach.firstName || rawCoach.first_name || ""} ${rawCoach.lastName || rawCoach.last_name || ""}`.trim() || rawCoach.name || "";
        }

        // Status & Away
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

        // Payment failures & Suspension
        const payments = Array.isArray(booking?.payments) ? booking.payments : [];
        const latestPayment = payments[0] || {};
        const paymentFailed =
            Boolean(booking?.paymentFailed) ||
            booking?.paymentStatus === "failed" ||
            status === "unpaid" ||
            status === "payment_failed" ||
            latestPayment.paymentStatus === "failed";

        const failureCount = Number(
            booking?.paymentFailureCount ||
            booking?.failureCount ||
            latestPayment.failureCount ||
            (paymentFailed ? 1 : 0)
        );

        const isSuspended =
            status === "suspended" ||
            booking?.isSuspended ||
            failureCount >= 3;

        // Freezes used (max 2 per calendar year)
        const freezesUsed = Number(
            booking?.freezesUsed ||
            booking?.freezeCount ||
            booking?.membership?.freezesUsed ||
            0
        );
        const canFreeze = isWeeklyMembership && freezesUsed < 2 && !paymentFailed && !isSuspended;
        const canTransfer = !paymentFailed && !isSuspended;

        // Cancelled membership status
        const isMembershipCancelled =
            isWeeklyMembership &&
            (status === "cancelled" || status === "pending_cancellation" || booking?.autoRenew === false);
        const membershipEndDate =
            booking?.membershipEndDate ||
            booking?.endDate ||
            booking?.periodEnd ||
            endDateStr ||
            "";

        // Camp refund tier & cancellation deadline
        const totalCampPaid = Number(
            booking?.pricePaid ||
            booking?.totalPrice ||
            booking?.amount ||
            latestPayment?.amount ||
            85
        );
        const campRefundData = calculateCampRefund(startDateStr, totalCampPaid);

        // Trial states
        const isTrialAttended = isTrial && (status === "attended" || status === "completed");
        const isTrialAbsent = isTrial && (status === "absent" || status === "missed" || isAway);
        const isTrialCancelled = isTrial && (status === "cancelled" || status === "canceled");

        // Waiting list states
        const isOfferMade = isWaitingList && (status === "offer made" || Boolean(booking?.offerMade) || Boolean(booking?.offerExpiry));
        const isOfferMissed = isWaitingList && (status === "offer missed" || Boolean(booking?.offerMissed));

        return {
            id: booking?.id || booking?.bookingId || `booking-${index}`,
            bookingId,
            bookingStudentId,
            classScheduleId,
            venueId: booking?.venueId || booking?.venue?.id,
            sessionDate: booking?.sessionDate,
            rawSessionDate: (typeof booking?.sessionDate === "string" ? booking.sessionDate : (booking?.sessionDate?.fullDate || booking?.sessionDate?.date)) || booking?.nextSessionDate || startDateStr || booking?.date,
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
            student: studentObj,
            students: Array.isArray(booking?.students) && booking.students.length > 0
                ? booking.students
                : (studentObj ? [studentObj] : []),
            classSchedule,
            coachName,
            isNextUp,
            isCamp,
            isAway,
            status,
            serviceType: sType,
            bookingType: bType,
            isWeeklyMembership,
            isTrial,
            isWaitingList,
            isOneToOne,
            isBirthdayParty,
            paymentFailed,
            failureCount,
            isSuspended,
            freezesUsed,
            canFreeze,
            canTransfer,
            isMembershipCancelled,
            membershipEndDate,
            campRefundData,
            isTrialAttended,
            isTrialAbsent,
            isTrialCancelled,
            isOfferMade,
            isOfferMissed,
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
                                className="absolute left-0 right-0 -bottom-[5px] z-[9] w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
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
                            className={`min-h-[44px] min-w-[134px] rounded-full text-[15px] font-bold transition cursor-pointer ${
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
                        className="h-11 px-6 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-sm transition cursor-pointer"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* BOOKINGS LIST */}
            {loading ? (
                <Loader />
            ) : !error && visibleItems.length > 0 ? (
                <div className="space-y-4">
                    {visibleItems.map((item, index) => {
                        const monthKey = `${item.isCamp ? 'camp-' : ''}${item.fullMonth || item.month}-${item.year}`;
                        let showMonthHeader = false;
                        if ((item.fullMonth || item.month) && !seenMonths.has(monthKey)) {
                            if (index > 0) {
                                showMonthHeader = true;
                            }
                            seenMonths.add(monthKey);
                        }

                        const isMenuOpen = openActionMenuId === (item.id || index);

                        return (
                            <div key={item.id || index} className="space-y-4">
                                {/* Month Section Header / Category Banner matching Figma */}
                                {showMonthHeader && (
                                    <div className="flex items-center gap-2.5 h-12 px-5 rounded-2xl bg-[#EAF2FB] text-xs font-extrabold text-[#042C89] uppercase tracking-wide">
                                        <img
                                            src={
                                                item.isCamp
                                                    ? "/Samba-connect-images/icon-camp-sun-navy.png"
                                                    : "/Samba-connect-images/icon-calendar-navy.png"
                                            }
                                            alt=""
                                            className="w-4 h-4 object-contain"
                                        />
                                        <span>
                                            {item.isCamp
                                                ? `${item.fullMonth || item.month} · Holiday camp`
                                                : (item.fullMonth || item.month)}
                                        </span>
                                    </div>
                                )}

                                {/* Main Booking Card matching Figma */}
                                <div className="relative bg-white rounded-[24px] sm:rounded-[26px] p-5 sm:p-6 border border-[#042C89]/10 shadow-[0_2px_12px_rgba(4,44,137,0.04)] hover:shadow-md transition-shadow">
                                    {/* Top Status Badges */}
                                    {item.isSuspended ? (
                                        <span className="absolute -top-[11px] left-6 z-10 bg-red-600 text-white font-bold text-[11px] h-[22px] px-3 rounded-full inline-flex items-center shadow-xs">
                                            Membership suspended
                                        </span>
                                    ) : item.isNextUp ? (
                                        <span className="absolute -top-[11px] left-6 z-10 bg-[#00D084] text-[#042C89] font-bold text-[11px] h-[22px] px-3.5 rounded-full inline-flex items-center shadow-xs">
                                            Next up
                                        </span>
                                    ) : item.isOfferMade ? (
                                        <span className="absolute -top-[11px] left-6 z-10 bg-[#FFDE14] text-[#042C89] font-extrabold text-[11px] h-[22px] px-3.5 rounded-full inline-flex items-center shadow-xs">
                                            Offer made · 3h to book
                                        </span>
                                    ) : item.isMembershipCancelled && item.membershipEndDate ? (
                                        <span className="absolute -top-[11px] left-6 z-10 bg-[#EEF2F6] text-[#475569] font-bold text-[11px] h-[22px] px-3.5 rounded-full inline-flex items-center">
                                            Ends on {item.membershipEndDate}
                                        </span>
                                    ) : null}

                                    {/* Horizontal Single-Row Grid on Desktop matching Figma */}
                                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_auto_auto] items-center gap-4 lg:gap-6 xl:gap-8">
                                        {/* 1. Date & Class Details */}
                                        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                                            {(item.day || item.date || item.month) ? (
                                                <div className="w-[74px] h-[82px] sm:w-[78px] sm:h-[86px] bg-[#FFDE14] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0 p-1 shadow-xs">
                                                    <span className={`uppercase font-extrabold truncate ${item.day?.length > 4 ? 'text-[10px]' : 'text-[11px]'}`}>
                                                        {item.day}
                                                    </span>
                                                    <span className={`font-gasoek font-normal leading-none my-0.5 truncate ${item.date?.length > 2 ? 'text-[22px]' : 'text-[28px]'}`}>
                                                        {item.date}
                                                    </span>
                                                    <span className="text-[11px] uppercase font-extrabold truncate">
                                                        {item.month}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="w-[74px] h-[82px] sm:w-[78px] sm:h-[86px] bg-[#EAF2FB] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0">
                                                    <Calendar size={24} className="text-[#00A6E3]" />
                                                </div>
                                            )}

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="text-[17px] sm:text-[18px] font-poppins font-bold text-[#042C89]">
                                                        {item.classType}
                                                    </h3>
                                                    {item.groupName && item.groupName !== item.classType && (
                                                        <span className="px-2.5 py-0.5 rounded-full bg-[#EBF7FD] text-[#00A6E3] text-[11px] font-bold whitespace-nowrap">
                                                            {item.groupName}
                                                        </span>
                                                    )}
                                                </div>

                                                {item.address && (
                                                    <p className="text-[13px] text-[#797A88] font-normal mt-0.5 truncate max-w-md" title={item.address}>
                                                        {item.address}
                                                    </p>
                                                )}

                                                {/* Timing & Duration strip */}
                                                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[13px] font-semibold text-[#042C89]">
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

                                        {/* 2. Child Column */}
                                        <div className="min-w-[70px]">
                                            <p className="text-[12px] font-bold text-[#797A88]">Child</p>
                                            <p className="font-bold text-[15px] text-[#042C89] mt-0.5 truncate">
                                                {item.childName || "Child"}
                                            </p>
                                        </div>

                                        {/* 3. Coach Column */}
                                        <div className="min-w-[90px]">
                                            <p className="text-[12px] font-bold text-[#797A88]">Coach</p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className="w-6 h-6 rounded-full bg-[#00A6E3] text-white text-[11px] font-black flex items-center justify-center shrink-0">
                                                    {(item.coachName || (item.isCamp ? "Lead Coach" : "TBC")).charAt(0).toUpperCase()}
                                                </span>
                                                <span className="font-bold text-[15px] text-[#042C89] truncate">
                                                    {item.coachName || (item.isCamp ? "Lead Coach" : "Coach TBC")}
                                                </span>
                                            </div>
                                        </div>

                                        {/* 4. Actions & Badges on the right of the row */}
                                        <div className="flex flex-wrap items-center lg:justify-end gap-2.5 shrink-0" data-actions-menu>
                                            {/* Marked as away badge */}
                                            {item.isAway && (
                                                <span className="h-10 px-4 rounded-full bg-[#FEF7E6] border border-[#FDE68A]/60 text-[#D97706] font-bold text-[12.5px] inline-flex items-center gap-1.5 whitespace-nowrap">
                                                    <span className="w-2 h-2 rounded-full bg-[#D97706]" />
                                                    <span>Marked as away</span>
                                                </span>
                                            )}

                                            {/* Camp Booked badge */}
                                            {item.isCamp && (
                                                <span className="h-10 px-4 rounded-full bg-[#EAFBF3] text-[#00A86B] font-bold text-[12.5px] inline-flex items-center gap-1.5 whitespace-nowrap">
                                                    <span className="w-2 h-2 rounded-full bg-[#00A86B]" />
                                                    <span>Booked</span>
                                                </span>
                                            )}

                                            {/* Payment failed urgent CTA */}
                                            {item.paymentFailed && (
                                                <button
                                                    onClick={() => navigate('/payments')}
                                                    className="h-10 sm:h-11 px-5 rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[13px] transition whitespace-nowrap shadow-xs cursor-pointer"
                                                >
                                                    Pay now
                                                </button>
                                            )}

                                            {/* Directions button matching Figma */}
                                            {item.address && (
                                                <a
                                                    href={`https://maps.google.com/?q=${encodeURIComponent(item.address)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="h-10 sm:h-11 px-4 sm:px-5 rounded-full bg-[#EAF2FB] hover:bg-[#dbe7f7] text-[#042C89] font-bold text-[13px] sm:text-[13.5px] inline-flex items-center gap-2 transition whitespace-nowrap"
                                                >
                                                    <img
                                                        src="/Samba-connect-images/icon-directions-sign-navy.png"
                                                        alt=""
                                                        className="w-3.5 h-3.5 object-contain"
                                                    />
                                                    <span>Directions</span>
                                                </a>
                                            )}

                                            {/* Primary "Can't make it" button matching Figma */}
                                            {item.isWeeklyMembership && activeTab === 'Upcoming' && !item.isAway && !item.isSuspended && (
                                                <button
                                                    onClick={() => setCantMakeItModal({ open: true, booking: item })}
                                                    className="h-10 sm:h-11 px-4 sm:px-5 rounded-full border border-[#042C89] text-[#042C89] hover:bg-gray-50 font-bold text-[13px] sm:text-[13.5px] transition cursor-pointer whitespace-nowrap"
                                                >
                                                    Can&apos;t make it
                                                </button>
                                            )}

                                            {/* Trial CTAs */}
                                            {item.isTrial && item.isTrialAttended && activeTab !== 'Past' && (
                                                <button
                                                    onClick={() => navigate(`/book-membership?bookingId=${item.id}&isTrialConversion=true`)}
                                                    className="h-10 sm:h-11 px-5 rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[13px] transition cursor-pointer whitespace-nowrap shadow-xs"
                                                >
                                                    Join now
                                                </button>
                                            )}
                                            {item.isTrial && item.isTrialAbsent && (
                                                <button
                                                    onClick={() => setRebookTrialModal({ open: true, booking: item.bookingRaw || item })}
                                                    className="h-10 sm:h-11 px-5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-[13px] transition cursor-pointer whitespace-nowrap"
                                                >
                                                    Reschedule
                                                </button>
                                            )}
                                            {item.isTrial && item.isTrialCancelled && (
                                                <button
                                                    onClick={() => navigate('/book-free-trial')}
                                                    className="h-10 sm:h-11 px-5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-[13px] transition cursor-pointer whitespace-nowrap"
                                                >
                                                    Book again
                                                </button>
                                            )}
                                            {item.isWaitingList && item.isOfferMade && (
                                                <button
                                                    onClick={() => navigate(`/book-free-trial?bookingId=${item.id}&isWaitingListConversion=true`)}
                                                    className="h-10 sm:h-11 px-5 rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[13px] transition cursor-pointer whitespace-nowrap shadow-xs"
                                                >
                                                    Book trial (3h limit)
                                                </button>
                                            )}
                                            {item.isWaitingList && !item.isOfferMade && (
                                                <button
                                                    onClick={() => setRemoveWaitingModal({ open: true, booking: item.bookingRaw || item })}
                                                    className="h-10 sm:h-11 px-4 rounded-full border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-[13px] transition cursor-pointer whitespace-nowrap"
                                                >
                                                    Leave waiting list
                                                </button>
                                            )}
                                            {activeTab === 'Past' && item.isWeeklyMembership && (
                                                <button
                                                    onClick={() => navigate('/book-membership')}
                                                    className="h-10 sm:h-11 px-5 rounded-full bg-[#042C89] text-white hover:bg-[#032066] font-bold text-[13px] transition cursor-pointer whitespace-nowrap"
                                                >
                                                    Rejoin
                                                </button>
                                            )}

                                            {/* VIEW ACTIONS DROPDOWN BUTTON */}
                                            <div className="relative">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setOpenActionMenuId(
                                                            isMenuOpen ? null : (item.id || index)
                                                        )
                                                    }
                                                    className={`h-10 sm:h-11 px-3.5 sm:px-4 rounded-full border text-[13px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                                                        isMenuOpen
                                                            ? 'border-[#042C89] bg-[#F5F8FF] text-[#042C89]'
                                                            : 'border-[#C9D3F0] hover:border-[#042C89] text-[#042C89] bg-white hover:bg-[#F5F8FF]'
                                                    }`}
                                                >
                                                    <span>View actions</span>
                                                    <ChevronDown
                                                        size={14}
                                                        className={`transition-transform duration-200 stroke-[2.5] ${
                                                            isMenuOpen ? 'rotate-180 text-[#042C89]' : 'text-[#797A88]'
                                                        }`}
                                                    />
                                                </button>

                                                {/* Actions Floating Popover */}
                                                {isMenuOpen && (
                                                    <div className="absolute right-0 top-full mt-2 w-56 sm:w-60 bg-white rounded-2xl shadow-2xl border border-[#042C89]/15 p-2 z-50 animate-fadeIn">
                                                        {/* Calendar options: directly add/open with zero prompts */}
                                                        {item.rawSessionDate && (
                                                            <>
                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionMenuId(null);
                                                                        addToCalendar({
                                                                            title: `${item.childName ? item.childName + ' · ' : ''}${item.classType}`,
                                                                            location: item.address,
                                                                            date: item.rawSessionDate,
                                                                            time: item.time,
                                                                        });
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#042C89] hover:bg-[#F5F8FF] rounded-xl transition cursor-pointer"
                                                                >
                                                                    <CalendarPlus size={15} className="text-[#00A6E3] shrink-0" />
                                                                    <span>Add to calendar (.ics)</span>
                                                                </button>

                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionMenuId(null);
                                                                        openGoogleCalendar({
                                                                            title: `${item.childName ? item.childName + ' · ' : ''}${item.classType}`,
                                                                            location: item.address,
                                                                            date: item.rawSessionDate,
                                                                            time: item.time,
                                                                        });
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#042C89] hover:bg-[#F5F8FF] rounded-xl transition cursor-pointer"
                                                                >
                                                                    <Calendar size={15} className="text-[#00D084] shrink-0" />
                                                                    <span>Google Calendar</span>
                                                                </button>
                                                            </>
                                                        )}

                                                        {/* ── Weekly membership actions ── */}
                                                        {item.isWeeklyMembership && (
                                                            <>
                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionMenuId(null);
                                                                        if (item.canTransfer) setTransferModal({ open: true, booking: item });
                                                                        else showError("Payment Required", "Please resolve overdue payment before transferring class.");
                                                                    }}
                                                                    disabled={!item.canTransfer}
                                                                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold rounded-xl transition ${
                                                                        item.canTransfer
                                                                            ? "text-[#042C89] hover:bg-[#F5F8FF] cursor-pointer"
                                                                            : "text-gray-400 cursor-not-allowed"
                                                                    }`}
                                                                >
                                                                    <img
                                                                        src="/Samba-connect-images/icon-swap-arrows-cyan.png"
                                                                        alt=""
                                                                        className="w-3.5 h-3.5 object-contain shrink-0"
                                                                    />
                                                                    <span>Transfer class</span>
                                                                </button>

                                                                {item.freezesUsed < 2 && (
                                                                    <button
                                                                        onClick={() => {
                                                                            setOpenActionMenuId(null);
                                                                            if (item.canFreeze) setFreezeModal({ open: true, booking: item });
                                                                            else showError("Payment Required", "Please resolve overdue payment before freezing membership.");
                                                                        }}
                                                                        disabled={!item.canFreeze}
                                                                        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold rounded-xl transition ${
                                                                            item.canFreeze
                                                                                ? "text-[#042C89] hover:bg-[#F5F8FF] cursor-pointer"
                                                                                : "text-gray-400 cursor-not-allowed"
                                                                        }`}
                                                                    >
                                                                        <img
                                                                            src="/Samba-connect-images/icon-snowflake-freeze-cyan.png"
                                                                            alt=""
                                                                            className="w-3.5 h-3.5 object-contain shrink-0"
                                                                        />
                                                                        <span>Freeze membership</span>
                                                                    </button>
                                                                )}

                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionMenuId(null);
                                                                        navigate('/surveys?tab=Issues');
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#042C89] hover:bg-[#F5F8FF] rounded-xl transition cursor-pointer"
                                                                >
                                                                    <AlertCircle size={15} className="text-[#00A6E3] shrink-0" />
                                                                    <span>Report an issue</span>
                                                                </button>

                                                                {activeTab === 'Upcoming' && !item.isMembershipCancelled && (
                                                                    <>
                                                                        <div className="h-px bg-gray-100 my-1" />
                                                                        <button
                                                                            onClick={() => {
                                                                                setOpenActionMenuId(null);
                                                                                setCancelMembershipModal({ open: true, booking: item });
                                                                            }}
                                                                            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                                                                        >
                                                                            <X size={15} className="text-rose-500 shrink-0" />
                                                                            <span>Cancel membership</span>
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </>
                                                        )}

                                                        {/* ── Camp actions ── */}
                                                        {item.isCamp && (
                                                            <>
                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionMenuId(null);
                                                                        handleWhatToBring(item.serviceTitle || item.classType);
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#042C89] hover:bg-[#F5F8FF] rounded-xl transition cursor-pointer"
                                                                >
                                                                    <span>What to bring</span>
                                                                </button>

                                                                {activeTab === 'Upcoming' && (
                                                                    item.campRefundData?.daysRemaining < 7 ? (
                                                                        <a
                                                                            href="tel:02072052723"
                                                                            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-amber-800 hover:bg-amber-50 rounded-xl transition"
                                                                        >
                                                                            <PhoneCall size={14} className="text-amber-600 shrink-0" />
                                                                            <span>Contact us</span>
                                                                        </a>
                                                                    ) : (
                                                                        <button
                                                                            onClick={() => {
                                                                                setOpenActionMenuId(null);
                                                                                handleCancelCamp(item);
                                                                            }}
                                                                            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                                                                        >
                                                                            <X size={15} className="text-rose-500 shrink-0" />
                                                                            <span>Cancel booking</span>
                                                                        </button>
                                                                    )
                                                                )}
                                                            </>
                                                        )}

                                                        {/* ── Trial actions ── */}
                                                        {item.isTrial && activeTab === 'Upcoming' && !item.isTrialAttended && (
                                                            <button
                                                                onClick={() => {
                                                                    setOpenActionMenuId(null);
                                                                    setCancelModal({ open: true, booking: item.bookingRaw || item });
                                                                }}
                                                                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                                                            >
                                                                <X size={15} className="text-rose-500 shrink-0" />
                                                                <span>Cancel trial</span>
                                                            </button>
                                                        )}

                                                        {/* ── Waiting list actions ── */}
                                                        {item.isWaitingList && (
                                                            <button
                                                                onClick={() => {
                                                                    setOpenActionMenuId(null);
                                                                    setRemoveWaitingModal({ open: true, booking: item.bookingRaw || item });
                                                                }}
                                                                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                                                            >
                                                                <X size={15} className="text-rose-500 shrink-0" />
                                                                <span>Leave waiting list</span>
                                                            </button>
                                                        )}

                                                        {/* ── One to one actions ── */}
                                                        {item.isOneToOne && (
                                                            <button
                                                                onClick={() => {
                                                                    setOpenActionMenuId(null);
                                                                    handleContactCoach(item);
                                                                }}
                                                                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#042C89] hover:bg-[#F5F8FF] rounded-xl transition cursor-pointer"
                                                            >
                                                                <span>Contact coach</span>
                                                            </button>
                                                        )}

                                                        {/* ── Birthday party actions ── */}
                                                        {item.isBirthdayParty && (
                                                            <>
                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionMenuId(null);
                                                                        handlePartyDetails(item);
                                                                    }}
                                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#042C89] hover:bg-[#F5F8FF] rounded-xl transition cursor-pointer"
                                                                >
                                                                    <span>Party details form</span>
                                                                </button>
                                                                <a
                                                                    href="tel:02072052723"
                                                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#042C89] hover:bg-[#F5F8FF] rounded-xl transition"
                                                                >
                                                                    <PhoneCall size={14} className="text-[#00A6E3] shrink-0" />
                                                                    <span>Contact us</span>
                                                                </a>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Warnings / Notices if any */}
                                    {item.paymentFailed && (
                                        <div className="mt-3.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                                            <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold">
                                                    {item.isSuspended
                                                        ? "Your membership is suspended due to 3 failed payment attempts."
                                                        : item.failureCount >= 2
                                                        ? "Your payment has failed again. A £5 late payment fee has been added."
                                                        : "We noticed your payment didn't go through. It will be retried automatically in 3–5 days."}
                                                </p>
                                                <p className="text-[11px] text-amber-800 mt-0.5">
                                                    Please update your payment details or pay now to restore active status and avoid cancellation.
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {item.isOfferMissed && (
                                        <div className="mt-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#475569]">
                                            <p className="font-bold text-[#042C89]">Offer window closed</p>
                                            <p className="text-[11px] mt-0.5">
                                                You remain on the priority waiting list for the next available class opening.
                                            </p>
                                        </div>
                                    )}

                                    {item.isMembershipCancelled && (
                                        <div className="mt-3 text-xs text-[#E11D48] font-bold flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48]" />
                                            <span>Cancellation received · Ends on {item.membershipEndDate || "end of plan"}</span>
                                        </div>
                                    )}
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

            <RebookTrialModal
                isOpen={rebookTrialModal.open}
                onClose={() => setRebookTrialModal({ open: false, booking: null })}
                booking={rebookTrialModal.booking}
                onSuccess={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
            />

            <RemoveWaitingListModal
                isOpen={removeWaitingModal.open}
                onClose={() => setRemoveWaitingModal({ open: false, booking: null })}
                booking={removeWaitingModal.booking}
                onSuccess={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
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

            <CancelMembershipModal
                isOpen={cancelMembershipModal.open}
                onClose={() => setCancelMembershipModal({ open: false, booking: null })}
                booking={cancelMembershipModal.booking}
                onSwitchToTransfer={() => {
                    const b = cancelMembershipModal.booking;
                    setCancelMembershipModal({ open: false, booking: null });
                    setTransferModal({ open: true, booking: b });
                }}
                onSuccess={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
            />
        </div>
    );
};

export default MyBookings;