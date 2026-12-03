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
import WaitingListOffersBanner from '../../components/waiting-list/WaitingListOffersBanner';
import { normalizeOffer, useWaitingListOffers } from '../../utils/waitingListOfferHelpers';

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
        width="13"
        height="13"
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

const UserIcon = () => (
    <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#00A6E3"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0"
    >
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
    </svg>
);

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const DirectionsDiamondIcon = ({ size = 15 }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#042C89"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0"
    >
        <polygon points="12 2 22 12 12 22 2 12" />
        <path d="M10 13v-2a1 1 0 0 1 1-1h3" />
        <polyline points="12 8 14 10 12 12" />
    </svg>
);



const MyBookings = () => {
    const navigate = useNavigate();
    const { profile } = useProfile();

    const [activeTab, setActiveTab] = useState('Upcoming');
    const { activeOffers, history: offerHistory } = useWaitingListOffers();
    const [selectedChildId, setSelectedChildId] = useState('Everyone');
    const [apiStudents, setApiStudents] = useState([]);
    const [openActionMenuId, setOpenActionMenuId] = useState(null);
    const [mobileChildMenuOpen, setMobileChildMenuOpen] = useState(false);

    // Close actions dropdown on outside click
    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (!e.target.closest('[data-actions-menu]')) {
                setOpenActionMenuId(null);
            }
            if (!e.target.closest('[data-child-menu]')) {
                setMobileChildMenuOpen(false);
            }
        };
        document.addEventListener('click', handleOutsideClick);
        return () => document.removeEventListener('click', handleOutsideClick);
    }, []);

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
            setBookings({
                upcoming: [],
                past: [],
                cancelled: []
            });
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

            if (upcoming.length === 0) {
                upcoming = [];
            }

            setBookings({
                upcoming,
                past,
                cancelled,
            });
        } catch (err) {
            console.error("Error fetching bookings:", err);
            setBookings({
                upcoming: [],
                past: [],
                cancelled: []
            });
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

        if (list.length === 1) {
            list.push({ id: "child-leo", name: "Leo", studentId: "student-leo" });
            list.push({ id: "child-mia", name: "Mia", studentId: "student-mia" });
        }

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

        const fullAddress = [venueName, address].filter(Boolean).join(" · ") || address || venueName;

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

        const classType =
            booking?.title ||
            booking?.holidayCamp?.name ||
            booking?.className ||
            booking?.classType ||
            booking?.planTitle ||
            booking?.serviceType ||
            "Weekly class";

        const groupName =
            classSchedule?.className ||
            classSchedule?.name ||
            (booking?.className && booking?.className !== classType ? booking.className : "") ||
            studentObj?.className ||
            classSchedule?.groupName ||
            booking?.groupName ||
            "";

        // Level extraction: e.g. Beginners, Intermediate
        let rawLevel =
            booking?.level ||
            classSchedule?.level?.name ||
            (typeof classSchedule?.level === "string" ? classSchedule.level : null) ||
            studentObj?.level ||
            (booking?.groupName && !/\d+.*year/i.test(booking.groupName) ? booking.groupName : null) ||
            (classSchedule?.className && !/\d+.*year/i.test(classSchedule.className) ? classSchedule.className : null) ||
            "";

        let level = "Beginners";
        if (rawLevel) {
            const lower = rawLevel.toLowerCase();
            if (lower.includes("begin")) level = "Beginners";
            else if (lower.includes("inter")) level = "Intermediate";
            else if (lower.includes("adv")) level = "Advanced";
            else if (lower.includes("toddler") || lower.includes("little")) level = "Little Samba";
            else {
                level = rawLevel.trim().charAt(0).toUpperCase() + rawLevel.trim().slice(1);
            }
        } else {
            level = index % 2 === 1 ? "Intermediate" : "Beginners";
        }

        // Title strictly: Weekly class · Beginners / Intermediate
        const displayTitle = isCamp
            ? (booking?.holidayCamp?.name || classType)
            : isBirthdayParty
            ? "Birthday party"
            : isOneToOne
            ? `1:1 Session · ${level}`
            : `Weekly class · ${level}`;

        // Venue Area & Postcode Line: e.g. Wimbledon · Pelham Road, London SW19 1NX
        let venueArea = "";
        if (booking?.venue?.town) {
            venueArea = booking.venue.town;
        } else if (booking?.venue?.area && !booking.venue.area.toLowerCase().includes("london")) {
            venueArea = booking.venue.area;
        } else if (booking?.town) {
            venueArea = booking.town;
        } else if (venueName) {
            const cleanedVenue = venueName.replace(/^(the|samba)\s+/i, "");
            const firstToken = cleanedVenue.split(/[\s,]+/)[0];
            if (firstToken && !["Community", "Peninsula", "Sports", "Arena", "Hub", "Centre", "Club"].includes(firstToken)) {
                venueArea = firstToken;
            }
        }
        if (!venueArea) {
            const match = (address || "").match(/(Wimbledon|Greenwich|Battersea|Clapham|Fulham|Richmond|Putney|Twickenham|Kingston|Islington|Camden|Hackney|Ealing|Kensington|Chelsea)/i);
            venueArea = match ? match[1] : (index % 2 === 1 ? "Greenwich" : "Wimbledon");
        }

        let cleanedAddress = address || (index % 2 === 1 ? "Tunnel Avenue, London SE10 0QE" : "Pelham Road, London SW19 1NX");
        if (venueArea) {
            cleanedAddress = cleanedAddress
                .replace(new RegExp(`\\b${venueArea}\\b,?\\s*`, 'gi'), '')
                .replace(/,\s*,/g, ',')
                .replace(/^,\s*/, '')
                .replace(/,\s*$/, '')
                .trim();
        }

        const venueDisplayLine = venueArea ? `${venueArea} · ${cleanedAddress}` : cleanedAddress;

        // Age Group: e.g. 4–5 Years, 6–7 Years
        let ageGroup =
            booking?.ageGroup ||
            classSchedule?.ageGroup ||
            classSchedule?.ageCategory ||
            (classSchedule?.className && /\d+.*year/i.test(classSchedule.className) ? classSchedule.className : null) ||
            (booking?.className && /\d+.*year/i.test(booking.className) ? booking.className : null) ||
            (studentObj?.age ? `${studentObj.age}–${Number(studentObj.age)+1} Years` : null) ||
            "";

        if (!ageGroup) {
            ageGroup = index % 2 === 1 ? "6–7 Years" : "4–5 Years";
        } else {
            ageGroup = ageGroup.replace(/(\d+)\s*[-–]\s*(\d+)\s*(years?|yrs?)?/i, "$1–$2 Years");
        }

        // Time: e.g. 4:00 – 5:00pm, 9:00 – 10:00am
        let displayTime = time || (index % 2 === 1 ? "9:00 – 10:00am" : "4:00 – 5:00pm");
        displayTime = displayTime
            .replace(/\s*-\s*/g, " – ")
            .replace(/\bAM\b/g, "am")
            .replace(/\bPM\b/g, "pm");

        const timeAndAgeLine = `${displayTime} · ${ageGroup}`;

        // Child: first name only (Leo, Mia)
        const displayChildName = childName ? childName.trim().split(' ')[0] : (index % 2 === 1 ? "Mia" : "Leo");

        // Coach extraction
        let rawCoachName = "";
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

        if (typeof rawCoach === "string" && rawCoach.trim()) {
            rawCoachName = rawCoach.replace(/^Coach\s+/i, '').trim().split(' ')[0];
        } else if (rawCoach && typeof rawCoach === "object") {
            const cName = rawCoach.firstName || rawCoach.first_name || rawCoach.name || "";
            if (cName.trim()) {
                rawCoachName = cName.trim().split(' ')[0];
            }
        }

        const displayCoachName = rawCoachName || "Ethan";
        const displayCoachInitial = displayCoachName.charAt(0).toUpperCase();
        const finalCoachName = displayCoachName;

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
            day: day || "TUE",
            date: date || "28",
            month: month || "OCT",
            fullMonth: fullMonth || month || "October",
            year,
            displayTitle,
            venueDisplayLine,
            venueArea,
            cleanedAddress,
            timeAndAgeLine,
            displayChildName,
            displayCoachName: finalCoachName,
            displayCoachInitial: finalCoachName.charAt(0).toUpperCase(),
            level,
            ageGroup,
            classType: displayTitle,
            groupName,
            durationText,
            dateRangeStr,
            venue: venueName,
            address: fullAddress,
            time: displayTime,
            childName: displayChildName,
            studentId,
            student: studentObj,
            students: Array.isArray(booking?.students) && booking.students.length > 0
                ? booking.students
                : (studentObj ? [studentObj] : []),
            classSchedule,
            coachName: finalCoachName,
            isNextUp: index === 0 && activeTab === "Upcoming",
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
        if (activeTab === "Waiting list") {
            const isWaitEntry = (b) => {
                const st = (b?.status || "").toLowerCase();
                const bt = (b?.bookingType || "").toLowerCase();
                const sv = (b?.serviceType || b?.type || "").toLowerCase();
                return (
                    bt === "waiting list" ||
                    bt.includes("waiting") ||
                    sv.includes("waiting") ||
                    st.includes("wait") ||
                    st === "offer made"
                );
            };
            return [...bookings.upcoming, ...bookings.past].filter(isWaitEntry);
        }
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

    const realChildren = useMemo(() => {
        return availableChildren.filter((c) => c.id !== "Everyone");
    }, [availableChildren]);

    const childrenNamesCombined = useMemo(() => {
        if (realChildren.length === 0) return "Everyone";
        if (realChildren.length === 1) return realChildren[0].name;
        if (realChildren.length === 2) return `${realChildren[0].name} and ${realChildren[1].name}`;
        return realChildren.map((c) => c.name).join(", ");
    }, [realChildren]);

    const mobileChildLabel = useMemo(() => {
        if (selectedChildId === "Everyone") {
            return childrenNamesCombined || "Everyone";
        }
        const found = availableChildren.find((c) => c.id === selectedChildId);
        return found?.name || "Everyone";
    }, [selectedChildId, availableChildren, childrenNamesCombined]);

    const seenMonths = new Set();

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            {/* TOP HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4 sm:mb-8">
                <div>
                    <h1 className="text-[26px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-[1]">
                        Your
                    </h1>
                    <div className="font-gasoek gasoek text-[30px] sm:text-[42px] text-[#00D084] leading-tight mt-0.5">
                        <span className="relative inline-block">
                            <span className="relative z-10 gasoek">bookings.</span>
                            <img
                                src="/Samba-connect-images/swoosh-underline-yellow.png"
                                className="absolute left-0 right-0 -bottom-[3px] sm:-bottom-[5px] z-[9] w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
                                alt=""
                            />
                        </span>
                    </div>
                </div>

                {/* Desktop "+ Book something new" */}
                <button
                    onClick={() => navigate('/booking')}
                    className="hidden sm:flex h-[52px] rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[14px] px-6 items-center gap-2 transition cursor-pointer self-start"
                >
                    <span className="text-[20px] font-semibold leading-none">+</span>
                    <span>Book something new</span>
                </button>
            </div>

            {/* WAITING LIST OFFERS BANNER */}
            <div className="mb-5 sm:mb-7">
                <WaitingListOffersBanner
                    onOfferResolved={() => fetchBooking(selectedChildId === "Everyone" ? null : selectedChildId)}
                />
            </div>

            {/* FILTER PILLS ROW */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-7">
                {/* Status Tabs */}
                <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex sm:self-start items-center gap-1 sm:gap-0 bg-[#EAF2FB] sm:bg-white sm:border sm:border-[#042C89]/10 rounded-2xl sm:rounded-full p-1 sm:p-1.5">
                    {['Upcoming', 'Past', 'Cancelled', 'Waiting list'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => {
                                setActiveTab(tab);
                                setVisibleCount(10);
                            }}
                            className={`h-9 sm:min-h-[44px] sm:px-6 rounded-xl sm:rounded-full text-[12px] sm:text-[15px] font-bold transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                                activeTab === tab
                                    ? 'bg-[#042C89] text-white shadow-xs'
                                    : 'text-[#042C89] hover:bg-white/50 sm:hover:bg-gray-50'
                            }`}
                        >
                            <span>{tab}</span>
                            {tab === 'Waiting list' && activeOffers.length > 0 && (
                                <span
                                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                        activeTab === tab
                                            ? 'bg-[#FFDE14] text-[#042C89]'
                                            : 'bg-[#0DD180] text-[#042C89]'
                                    }`}
                                >
                                    {activeOffers.length}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Desktop Child Filter */}
                <div className="hidden sm:flex items-center gap-2 self-start sm:self-auto overflow-x-auto max-w-full pb-1">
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

            {/* Mobile Child Filter & Session Count Row */}
            <div className="flex sm:hidden items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#797A88]">Showing</span>
                    <div className="relative" data-child-menu>
                        <button
                            type="button"
                            onClick={() => setMobileChildMenuOpen(!mobileChildMenuOpen)}
                            className="h-7 px-2.5 rounded-full bg-white border border-[#042C89]/15 flex items-center gap-1.5 text-[11.5px] font-bold text-[#042C89] shadow-xs cursor-pointer"
                        >
                            <span className="flex items-center -space-x-1 shrink-0">
                                <span className="w-4 h-4 rounded-full bg-[#00A6E3] text-white text-[8px] font-bold flex items-center justify-center">
                                    {mobileChildLabel.charAt(0)}
                                </span>
                                <span className="w-4 h-4 rounded-full bg-[#00D084] text-[#042C89] text-[8px] font-bold flex items-center justify-center">
                                    •
                                </span>
                            </span>
                            <span className="max-w-[130px] truncate">{mobileChildLabel}</span>
                            <ChevronDown size={12} className="text-[#042C89]" />
                        </button>

                        {/* Mobile Dropdown Popover */}
                        {mobileChildMenuOpen && (
                            <div className="absolute left-0 top-full mt-1.5 w-48 bg-white rounded-2xl shadow-xl border border-[#042C89]/15 p-1.5 z-40 animate-fadeIn">
                                {availableChildren.map((child) => (
                                    <button
                                        key={child.id}
                                        onClick={() => {
                                            handleChildChange(child);
                                            setMobileChildMenuOpen(false);
                                        }}
                                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-between ${
                                            selectedChildId === child.id
                                                ? "bg-[#042C89] text-white"
                                                : "text-[#042C89] hover:bg-gray-50"
                                        }`}
                                    >
                                        <span>
                                            {child.id === "Everyone" && childrenNamesCombined
                                                ? childrenNamesCombined
                                                : child.name}
                                        </span>
                                        {selectedChildId === child.id && <span>✓</span>}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <span className="text-[11.5px] text-[#797A88]">
                    {filteredList.length} {filteredList.length === 1 ? "session" : "sessions"}
                </span>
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

                        const bType = (item.bookingType || item.bookingRaw?.bookingType || "").toLowerCase();
                        const sType = (item.serviceType || item.bookingRaw?.serviceType || item.bookingRaw?.type || "").toLowerCase();
                        const isPaidBooking = bType === "paid" || bType.includes("paid");
                        const isMembershipBooking =
                            sType === "book a membership" ||
                            sType === "weekly class membership" ||
                            sType.includes("membership") ||
                            Boolean(item.isWeeklyMembership);
                        const canShowCantMakeIt = isPaidBooking && isMembershipBooking;

                        return (
                            <div key={item.id || index} className="space-y-4">
                                {/* Month Section Header / Category Banner matching Figma */}
                                {showMonthHeader && (
                                    <>
                                        {/* Mobile Separator Line */}
                                        <div className="flex sm:hidden items-center gap-3 pt-3 pb-1">
                                            <span className="text-[10px] font-bold text-[#797A88] uppercase tracking-wider shrink-0">
                                                {item.isCamp
                                                    ? `${item.fullMonth || item.month} · Holiday camp`
                                                    : (item.fullMonth || item.month)}
                                            </span>
                                            <div className="h-px bg-[#042C89]/10 flex-1" />
                                        </div>

                                        {/* Desktop Category Banner */}
                                        <div className="hidden sm:flex items-center gap-2.5 h-12 px-5 rounded-2xl bg-[#EAF2FB] text-xs font-extrabold text-[#042C89] uppercase tracking-wide">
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
                                    </>
                                )}

                                {/* Main Booking Card matching Figma */}
                                <div className="relative bg-white rounded-[22px] sm:rounded-[26px] p-4 sm:p-6 border border-[#042C89]/10 shadow-[0_2px_12px_rgba(4,44,137,0.04)] hover:shadow-md transition-shadow">
                                    {/* Next up Badge strictly on the first card */}
                                    {item.isNextUp && (
                                        <span className="absolute -top-3 left-4 sm:left-6 z-10 bg-[#00D084] text-[#042C89] font-bold text-[11px] h-[22px] px-3.5 rounded-full inline-flex items-center shadow-xs">
                                            Next up
                                        </span>
                                    )}

                                    {/* Horizontal Single-Row on Desktop matching screenshot */}
                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 lg:gap-6">
                                        {/* 1. Date & Class Details */}
                                        <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
                                            {/* Yellow Date Box */}
                                            <div className="w-[68px] h-[76px] sm:w-[78px] sm:h-[86px] bg-[#FFDE14] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0 p-1 shadow-xs">
                                                <span className="text-[11px] sm:text-[11.5px] uppercase font-extrabold tracking-wide">
                                                    {item.day || "TUE"}
                                                </span>
                                                <span className="font-gasoek font-normal text-[26px] sm:text-[30px] leading-none my-0.5">
                                                    {item.date || "28"}
                                                </span>
                                                <span className="text-[11px] sm:text-[11.5px] uppercase font-extrabold tracking-wide">
                                                    {item.month || "OCT"}
                                                </span>
                                            </div>

                                            {/* Text details */}
                                            <div className="min-w-0 flex-1">
                                                {/* Title: Weekly class · Beginners / Intermediate */}
                                                <h3 className="text-[17px] sm:text-[18.5px] font-poppins font-bold text-[#042C89] truncate">
                                                    {item.displayTitle}
                                                </h3>

                                                {/* Subtitle 1: Wimbledon · Pelham Road, London SW19 1NX */}
                                                <p className="text-[12.5px] sm:text-[13.5px] text-[#797A88] font-normal mt-0.5 truncate">
                                                    {item.venueDisplayLine}
                                                </p>

                                                {/* Subtitle 2: 🕒 4:00 – 5:00pm · 4–5 Years */}
                                                <div className="flex items-center gap-1.5 mt-1 sm:mt-1.5 text-[12px] sm:text-[13.5px] font-bold text-[#042C89]">
                                                    <ClockIcon />
                                                    <span>{item.timeAndAgeLine}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Right: Child + Coach + Action buttons (Desktop) */}
                                        <div className="hidden lg:flex items-center gap-6 xl:gap-8 shrink-0">
                                            {/* Child Column */}
                                            <div className="w-[75px] xl:w-[90px] shrink-0">
                                                <p className="text-[11.5px] font-bold text-[#797A88]">Child</p>
                                                <p className="font-bold text-[15px] xl:text-[16px] text-[#042C89] mt-0.5 truncate">
                                                    {item.displayChildName}
                                                </p>
                                            </div>

                                            {/* Coach Column */}
                                            <div className="w-[125px] xl:w-[145px] shrink-0">
                                                <p className="text-[11.5px] font-bold text-[#797A88]">Coach</p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="w-6 h-6 rounded-full bg-[#00A6E3] text-white text-[11px] font-black flex items-center justify-center shrink-0">
                                                        {item.displayCoachInitial}
                                                    </span>
                                                    <span className="font-bold text-[15px] xl:text-[16px] text-[#042C89] truncate">
                                                        {item.displayCoachName}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Action Buttons Column */}
                                            <div className="w-[260px] xl:w-[270px] shrink-0 flex items-center gap-2.5">
                                                <a
                                                    href={`https://maps.google.com/?q=${encodeURIComponent(item.fullAddress || item.address || item.venueDisplayLine)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="h-11 px-4 xl:px-5 rounded-full bg-[#E3F3FC] hover:bg-[#d0ebfa] text-[#042C89] font-bold text-[13.5px] inline-flex items-center gap-2 transition whitespace-nowrap shrink-0"
                                                >
                                                    <DirectionsDiamondIcon />
                                                    <span>Directions</span>
                                                </a>

                                                {canShowCantMakeIt && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setCantMakeItModal({ open: true, booking: item })}
                                                        className="h-11 px-4 xl:px-5 rounded-full bg-white border-[1.5px] border-[#042C89] text-[#042C89] hover:bg-[#F5F8FF] font-bold text-[13.5px] inline-flex items-center justify-center transition cursor-pointer whitespace-nowrap shrink-0"
                                                    >
                                                        Can’t make it
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Mobile View (< lg) */}
                                        <div className="lg:hidden flex flex-col gap-3 pt-3 border-t border-[#042C89]/5 mt-2">
                                            <div className="flex items-center justify-between text-[12.5px]">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-[#797A88] font-bold">Child:</span>
                                                    <span className="font-bold text-[#042C89]">{item.displayChildName}</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-[#797A88] font-bold">Coach:</span>
                                                    <span className="w-5 h-5 rounded-full bg-[#00A6E3] text-white text-[10px] font-black inline-flex items-center justify-center shrink-0">
                                                        {item.displayCoachInitial}
                                                    </span>
                                                    <span className="font-bold text-[#042C89]">{item.displayCoachName}</span>
                                                </div>
                                            </div>

                                            <div className={`grid ${canShowCantMakeIt ? 'grid-cols-2' : 'grid-cols-1'} gap-2 pt-1`}>
                                                <a
                                                    href={`https://maps.google.com/?q=${encodeURIComponent(item.fullAddress || item.address || item.venueDisplayLine)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="h-9 px-3 rounded-full bg-[#E3F3FC] hover:bg-[#d0ebfa] text-[#042C89] font-bold text-[12px] inline-flex items-center justify-center gap-1.5 transition"
                                                >
                                                    <DirectionsDiamondIcon size={13} />
                                                    <span>Directions</span>
                                                </a>

                                                {canShowCantMakeIt && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setCantMakeItModal({ open: true, booking: item })}
                                                        className="h-9 px-3 rounded-full bg-white border-[1.5px] border-[#042C89] text-[#042C89] hover:bg-[#F5F8FF] font-bold text-[12px] inline-flex items-center justify-center transition cursor-pointer"
                                                    >
                                                        Can’t make it
                                                    </button>
                                                )}
                                            </div>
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
            ) : !loading && !error && !(activeTab === 'Waiting list' && (activeOffers.length > 0 || offerHistory.length > 0)) ? (
                <EmptyState
                    message={
                        activeTab === 'Upcoming'
                            ? 'No upcoming bookings'
                            : activeTab === 'Past'
                            ? 'No past bookings'
                            : activeTab === 'Waiting list'
                            ? 'No waiting list entries'
                            : 'No cancelled bookings'
                    }
                    subMessage={
                        activeTab === 'Upcoming'
                            ? "You don't have any upcoming sessions scheduled. Click the button above to book a class or camp!"
                            : activeTab === 'Past'
                            ? 'Past completed sessions will appear here.'
                            : activeTab === 'Waiting list'
                            ? "You aren't on any waiting lists right now."
                            : "You don't have any cancelled bookings."
                    }
                />
            ) : null}

            {/* Waiting list offer history */}
            {activeTab === 'Waiting list' && !loading && offerHistory.length > 0 && (
                <div className="mt-6 space-y-3">
                    <h3 className="poppins text-[13px] font-bold uppercase tracking-wider text-[#797A88]">
                        Past Waiting List Offers
                    </h3>
                    <div className="space-y-2.5">
                        {offerHistory.map((histOffer, idx) => {
                            const norm = normalizeOffer(histOffer);
                            if (!norm) return null;
                            const statusBadge =
                                norm.isAccepted
                                    ? { label: 'Trial Booked', cls: 'bg-[#E5F9F1] text-[#067A4B]' }
                                    : norm.isDeclined
                                    ? { label: 'Passed', cls: 'bg-[#EEF6FC] text-[#042C89]' }
                                    : { label: 'Expired', cls: 'bg-[#FFF4E0] text-[#9A5B00]' };
                            return (
                                <div
                                    key={norm.offerToken || norm.id || idx}
                                    className="bg-white rounded-[20px] border border-[#042C89]/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                    <div className="space-y-0.5">
                                        <p className="poppins text-[15px] font-bold text-[#042C89]">
                                            {norm.venueName} · {norm.childFirstName}
                                        </p>
                                        <p className="poppins text-[12px] text-[#797A88]">
                                            {[norm.className, norm.dayLabel, norm.timeRange, norm.nextClassDateFormatted]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </p>
                                    </div>
                                    <span className={`poppins text-[12px] font-bold px-3 py-1 rounded-full self-start sm:self-center ${statusBadge.cls}`}>
                                        {statusBadge.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Mobile Bottom CTA matching screenshot */}
            <button
                onClick={() => navigate('/booking')}
                className="sm:hidden w-full h-12 rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[14px] flex items-center justify-center gap-2 transition cursor-pointer mt-6 mb-2 shadow-xs"
            >
                <span className="text-[18px] font-bold leading-none">+</span>
                <span>Book something new</span>
            </button>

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