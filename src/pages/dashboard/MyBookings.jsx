import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Loader from '../../components/Loader';
import EmptyState from '../../components/profile/EmptyState';
import CancelTrial from '../../components/modals/CancelTrial';
import RenewPackage from '../../components/modals/RenewPackage';
import ChangePlanModal from '../../components/modals/ChangePlanModal';
import TransferClassModal from '../../components/modals/TransferClassModal';
import FreezeMembershipModal from '../../components/modals/FreezeMembershipModal';
import CantMakeItModal from '../../components/modals/CantMakeItModal';
import BookSomethingNewModal from '../../components/booking/BookSomethingNewModal';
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

const MyBookings = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('Upcoming');
    const [selectedChild, setSelectedChild] = useState('Everyone');
    const [cancelModal, setCancelModal] = useState({ open: false, booking: null });
    const [renewModal, setRenewModal] = useState({ open: false, booking: null });
    const [changePlanModal, setChangePlanModal] = useState({ open: false, booking: null });
    const [transferModal, setTransferModal] = useState({ open: false, booking: null });
    const [freezeModal, setFreezeModal] = useState({ open: false, booking: null });
    const [cantMakeItModal, setCantMakeItModal] = useState({ open: false, booking: null });
    const [isBookModalOpen, setIsBookModalOpen] = useState(false);

    const [bookings, setBookings] = useState({
        upcoming: [],
        past: [],
        cancelled: []
    });
    const [loading, setLoading] = useState(false);

    const handleBirthdayPartyCancel = () => {
        showWarning(
            "Contact Support to Cancel",
            "Birthday Party bookings can't be cancelled here, and refunds aren't processed automatically. Please contact our support/admin team for assistance."
        );
    };

    const fetchBooking = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("parentToken");
            const parentData = JSON.parse(localStorage.getItem("parentData"));
            const parentId = parentData?.id;
            const API_URL = import.meta.env.VITE_API_BASE_URL;

            if (!token) {
                throw new Error("Authentication token not found. Please login again.");
            }

            const response = await fetch(
                `${API_URL}api/parent/account-profile/my-bookings/${parentId}`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            let data = {};
            try {
                data = await response.json();
            } catch (err) {
                data = {};
            }

            if (!response.ok || data?.status === false) {
                throw new Error(data?.message || "Failed to fetch bookings");
            }

            const finalData = data?.data;

            setBookings({
                upcoming: finalData?.upcomingBookings || [],
                past: finalData?.pastBookings || [],
                cancelled: finalData?.cancelledBookings || []
            });

        } catch (error) {
            // Keep empty arrays if API fails or demo data
            setBookings(prev => prev);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBooking();
    }, []);

    const handleCancelCamp = async (booking) => {
        const result = await showConfirm(
            "Cancel Camp",
            "Are you sure you want to cancel this holiday camp?",
            "Yes, cancel it!"
        );

        if (result.isConfirmed) {
            setLoading(true);
            try {
                const token = localStorage.getItem("parentToken");
                const API_URL = import.meta.env.VITE_API_BASE_URL;

                const response = await fetch(`${API_URL}api/parent/holiday/cancel/${booking.id}`, {
                    method: "PATCH",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                });

                let data = {};
                try { data = await response.json(); } catch (e) { }

                if (!response.ok) {
                    throw new Error(data?.message || "Failed to cancel holiday camp");
                }

                showSuccess(data?.message || "Camp Cancelled successfully");
                fetchBooking();
            } catch (error) {
                showError(error?.message || "Something went wrong");
            } finally {
                setLoading(false);
            }
        }
    };

    const handleCancelTrial = async ({ reason, notes, booking, studentIds }) => {
        setLoading(true);
        try {
            const token = localStorage.getItem("parentToken");
            const API_URL = import.meta.env.VITE_API_BASE_URL;

            const response = await fetch(`${API_URL}api/parent/booking-update/cancel-trial`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    bookingId: booking.id,
                    cancelReason: reason,
                    additionalNote: notes,
                    studentIds: studentIds || []
                })
            });

            let data = {};
            try { data = await response.json(); } catch (e) { }

            if (!response.ok) throw new Error(data?.message || "Failed to cancel trial");

            showSuccess(data?.message || "Trial cancelled successfully");
            setCancelModal({ open: false, booking: null });
            fetchBooking();
        } catch (error) {
            showError(error?.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    let rawList = [];
    if (activeTab === "Upcoming") {
        rawList = bookings.upcoming;
    } else if (activeTab === "Past") {
        rawList = bookings.past;
    } else if (activeTab === "Cancelled") {
        rawList = bookings.cancelled;
    }

    // Default mock data if backend has no records yet so the design preview looks complete!
    const sampleBookings = [
        {
            id: 'mock-1',
            day: 'TUE',
            date: '28',
            month: 'OCT',
            fullMonth: 'October',
            year: 2026,
            classType: 'Weekly class · Beginners',
            venue: 'Wimbledon',
            address: 'Pelham Road, London SW19 1NX',
            time: '4:00 – 5:00pm · 4–5 Years',
            childName: 'Leo',
            coachName: 'Ethan',
            isNextUp: true,
            status: 'active',
            isAway: false,
        },
        {
            id: 'mock-2',
            day: 'TUE',
            date: '28',
            month: 'OCT',
            fullMonth: 'October',
            year: 2026,
            classType: 'Weekly class · Intermediate',
            venue: 'Greenwich',
            address: 'Tunnel Avenue, London SE10 0QE',
            time: '9:00 – 10:00am · 6–7 Years',
            childName: 'Mia',
            coachName: 'Ethan',
            isNextUp: false,
            status: 'active',
            isAway: false,
        },
        {
            id: 'mock-3',
            day: 'TUE',
            date: '4',
            month: 'NOV',
            fullMonth: 'November',
            year: 2026,
            classType: 'Weekly class · Beginners',
            venue: 'Wimbledon',
            address: 'Pelham Road, London SW19 1NX',
            time: '4:00 – 5:00pm · 4–5 Years',
            childName: 'Leo',
            coachName: 'Ethan',
            isNextUp: false,
            status: 'active',
            isAway: false,
        },
        {
            id: 'mock-4',
            day: 'SAT',
            date: '7',
            month: 'NOV',
            fullMonth: 'November',
            year: 2026,
            classType: 'Weekly class · Intermediate',
            venue: 'Greenwich',
            address: 'Tunnel Avenue, London SE10 0QE',
            time: '9:00 – 10:00am · 6–7 Years',
            childName: 'Mia',
            coachName: 'Kym',
            isNextUp: false,
            status: 'active',
            isAway: true,
        },
        {
            id: 'mock-5',
            day: 'TUE',
            date: '11',
            month: 'NOV',
            fullMonth: 'November',
            year: 2026,
            classType: 'Weekly class · Beginners',
            venue: 'Wimbledon',
            address: 'Pelham Road, London SW19 1NX',
            time: '4:00 – 5:00pm · 4–5 Years',
            childName: 'Leo',
            coachName: 'Ethan',
            isNextUp: false,
            status: 'active',
            isAway: false,
        },
        {
            id: 'mock-6',
            day: 'MON',
            date: '6',
            month: 'APR',
            fullMonth: 'April',
            year: 2027,
            classType: 'Easter Skills Accelerator · 4 days',
            venue: 'Wimbledon',
            address: 'Mon 6 – Thu 9 Apr',
            time: '10:00am – 2:00pm · Mini Samba',
            childName: 'Leo',
            coachName: 'Ethan',
            isNextUp: false,
            isCamp: true,
            status: 'booked',
            isAway: false,
        }
    ];

    const formatBooking = (booking) => {
        const sType = booking?.serviceType?.toLowerCase();
        let dateObj = booking?.createdAt ? new Date(booking.createdAt) : null;
        let venue = booking?.venue?.name || "Wimbledon";
        let time = "4:00 – 5:00pm";
        let address = booking?.venue?.address || "Pelham Road, London SW19 1NX";
        let classType = booking?.serviceType || "Weekly class · Beginners";
        let coachName = "Ethan";

        if (booking?.coach?.firstName) {
            coachName = `${booking.coach.firstName} ${booking.coach.lastName || ''}`.trim();
        }

        const student = booking?.students?.find(s => s?.classSchedule || s?.holidayClassSchedules) || booking?.students?.[0];
        const childName = student?.firstName || "Leo";

        if (sType === "holiday camp") {
            venue = booking?.holidayVenue?.name || "Wimbledon";
            address = booking?.holidayVenue?.address || "Pelham Road, London SW19 1NX";
            const campDate = booking?.holidayCamp?.holidayCampDates?.[0];
            if (campDate?.startDate) dateObj = new Date(campDate.startDate);
            classType = "Easter Skills Accelerator · 4 days";
        }

        const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
        const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

        return {
            id: booking?.id,
            day: dateObj ? days[dateObj.getDay()] : "TUE",
            date: dateObj ? dateObj.getDate() : "28",
            month: dateObj ? months[dateObj.getMonth()] : "OCT",
            fullMonth: dateObj ? dateObj.toLocaleDateString("en-US", { month: "long" }) : "October",
            year: dateObj ? dateObj.getFullYear() : 2026,
            classType,
            venue,
            address,
            time,
            childName,
            coachName,
            status: booking?.status || "active",
            serviceType: sType,
            bookingRaw: booking,
        };
    };

    const displayList = rawList.length > 0 ? rawList.map(formatBooking) : sampleBookings;
    const filteredList = displayList.filter(item => {
        if (selectedChild === 'Everyone') return true;
        return item.childName?.toLowerCase() === selectedChild.toLowerCase();
    });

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
                                className="absolute left-0 right-0 -bottom-1.5 sm:-bottom-2 w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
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
                <div className="inline-flex self-start items-center gap-1 bg-white border border-[#042C89]/10 rounded-full p-1.5">
                    {['Upcoming', 'Past', 'Cancelled'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`min-h-[44px] px-5 rounded-full text-[15px] font-bold transition cursor-pointer ${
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
                <div className="flex items-center gap-2 self-start sm:self-auto">
                    {['Everyone', 'Leo', 'Mia'].map((child) => (
                        <button
                            key={child}
                            onClick={() => setSelectedChild(child)}
                            className={`h-[48px] px-4 rounded-full text-[14px] font-bold transition cursor-pointer ${
                                selectedChild === child
                                    ? 'bg-[#042C89] text-white border border-[#042C89]'
                                    : 'bg-white border border-[#042C89]/10 text-[#042C89] hover:bg-gray-50'
                            }`}
                        >
                            {child}
                        </button>
                    ))}
                </div>
            </div>

            {/* BOOKINGS LIST */}
            {loading ? (
                <Loader />
            ) : filteredList.length > 0 ? (
                <div className="space-y-5">
                    {filteredList.map((item, index) => {
                        const monthKey = `${item.fullMonth}-${item.year}`;
                        let showMonthHeader = false;
                        if (!item.isCamp && !seenMonths.has(monthKey) && index > 1) {
                            showMonthHeader = true;
                            seenMonths.add(monthKey);
                        }

                        return (
                            <div key={item.id || index} className="space-y-5">
                                {/* Month Section Header */}
                                {showMonthHeader && (
                                    <div className="flex items-center gap-2.5 h-12 px-5 rounded-xl bg-[#E6F1FC] text-xs font-extrabold text-[#042C89]  uppercase">
                                        <img src="/Samba-connect-images/icon-calendar-navy.png" alt="" className="w-4 h-4 object-contain" />
                                        <span>{item.fullMonth}</span>
                                    </div>
                                )}

                                {item.isCamp && (
                                    <div className="flex items-center gap-2.5 h-12 px-5 rounded-xl bg-[#E6F1FC] text-xs font-extrabold text-[#042C89]  uppercase">
                                        <img src="/Samba-connect-images/icon-camp-sun-navy.png" alt="" className="w-4 h-4 object-contain" />
                                        <span>{item.fullMonth} · Holiday camp</span>
                                    </div>
                                )}

                                {/* Main Booking Card */}
                                <div className="relative bg-white rounded-[20px] px-5 sm:px-6 py-4 border border-[#042C89]/10">
                                    {item.isNextUp && (
                                        <span className="absolute -top-[11px] left-6 z-10 bg-[#00D084] text-[#042C89] font-bold text-[11px] h-[22px] px-3 rounded-full inline-flex items-center">
                                            Next up
                                        </span>
                                    )}

                                    <div className="flex flex-col lg:flex-row lg:items-center gap-5">
                                        {/* Date & Title */}
                                        <div className="flex items-center gap-5 flex-1 min-w-0">
                                            <div className="w-[76px] h-[84px] bg-[#FFDE14] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0">
                                                <span className="text-[12px] uppercase font-extrabold ">{item.day}</span>
                                                <span className="text-[28px] font-gasoek font-normal leading-none my-0.5">{item.date}</span>
                                                <span className="text-[12px] uppercase font-extrabold ">{item.month}</span>
                                            </div>

                                            <div className="min-w-0">
                                                <h3 className="text-[17px] font-poppins font-bold text-[#042C89]">
                                                    {item.classType}
                                                </h3>
                                                <p className="text-[13px] text-[#797A88] font-normal mt-1">
                                                 {item.address}
                                                </p>
                                                <p className="text-[13px] font-bold text-[#34353B] mt-2 flex items-center gap-2">
                                                    <ClockIcon />
                                                    <span>{item.time}</span>
                                                </p>
                                            </div>
                                        </div>

                                        {/* Child & Coach */}
                                        <div className="flex items-center gap-10 lg:gap-0">
                                            <div className="lg:w-24">
                                                <p className="text-[12px] font-bold text-[#797A88]">Child</p>
                                                <p className="font-bold text-[15px] text-[#042C89] mt-1">{item.childName}</p>
                                            </div>

                                            <div className="lg:w-36">
                                                <p className="text-[12px] font-bold text-[#797A88]">Coach</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="w-6 h-6 rounded-full bg-[#00A6E3] text-white text-[11px] font-extrabold flex items-center justify-center">
                                                        {item.coachName?.charAt(0) || "E"}
                                                    </span>
                                                    <span className="font-bold text-[15px] text-[#042C89]">{item.coachName}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Status / Actions */}
                                        <div className="flex items-center justify-start lg:justify-end gap-3 lg:w-[300px] shrink-0">
                                            {item.isAway ? (
                                                <span className="bg-[#FEF3C7] text-[#D97706] font-bold text-xs h-8 px-3.5 rounded-full inline-flex items-center gap-1.5">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
                                                    Marked as away
                                                </span>
                                            ) : item.isCamp ? (
                                                <span className="bg-[#ECFDF5] text-[#059669] font-bold text-xs h-8 px-3.5 rounded-full inline-flex items-center gap-1.5">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
                                                    Booked
                                                </span>
                                            ) : (
                                                <>
                                                    <a
                                                        href={`https://maps.google.com/?q=${encodeURIComponent(item.address)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="h-11 px-5 rounded-full bg-[#EAF2FB] hover:bg-[#dbe7f7] text-[#042C89] font-bold text-[13px] flex items-center gap-2 transition whitespace-nowrap"
                                                    >
                                                        <img src="/Samba-connect-images/icon-directions-sign-navy.png" alt="" className="w-4 h-4 object-contain" />
                                                        <span>Directions</span>
                                                    </a>

                                                    <button
                                                        onClick={() => setCantMakeItModal({ open: true, booking: item })}
                                                        className="h-11 px-6 rounded-full border-[1.5px] border-[#042C89] text-[#042C89] hover:bg-gray-50 font-bold text-[13px] transition cursor-pointer whitespace-nowrap"
                                                    >
                                                        Can&apos;t make it
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    <div className="text-center pt-4 pb-10">
                        <button className="text-sm font-bold text-[#00A6E3] hover:underline cursor-pointer">
                            Show more
                        </button>
                    </div>
                </div>
            ) : (
                <EmptyState />
            )}

            {/* Modals */}
            <CantMakeItModal
                isOpen={cantMakeItModal.open}
                onClose={() => setCantMakeItModal({ open: false, booking: null })}
                booking={cantMakeItModal.booking}
            />

            <ChangePlanModal
                isOpen={changePlanModal.open}
                onClose={() => setChangePlanModal({ open: false, booking: null })}
                booking={changePlanModal.booking}
                onSuccess={fetchBooking}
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
                onSuccess={fetchBooking}
            />
            <TransferClassModal
                isOpen={transferModal.open}
                onClose={() => setTransferModal({ open: false, booking: null })}
                booking={transferModal.booking}
                onSuccess={fetchBooking}
            />
            <FreezeMembershipModal
                isOpen={freezeModal.open}
                onClose={() => setFreezeModal({ open: false, booking: null })}
                booking={freezeModal.booking}
                onSuccess={fetchBooking}
            />

            <BookSomethingNewModal
                isOpen={isBookModalOpen}
                onClose={() => setIsBookModalOpen(false)}
            />
        </div>
    );
};

export default MyBookings;