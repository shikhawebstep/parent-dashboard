import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MoreVertical } from "lucide-react";


const BookingCard = ({ booking, onSeeDetails }) => {
    const navigate = useNavigate();

    const renderImage = (type = "") => {
        const images = {
            "weekly class membership": "/assets/weekly.png",
            "weekly class trial": "/assets/weekly.png",
            "birthday party": "/assets/birthday.png",
            "one to one": "/assets/one-to-one.png",
            "holiday camp": "/assets/holiday.png",
            "merchandise": "/assets/merchandise.png",
        };
        return images[type?.toLowerCase()] || "/assets/crown.png";
    };

    const renderTitle = (type = "") => {
        const title = {
            "weekly class membership": "Weekly Class Membership",
            "weekly class trial": "Weekly Class Trial",
            "birthday party": "Birthday Party Booking",
            "one to one": "One to One Booking",
            "holiday camp": "Holiday Camp Booking",
            "merchandise": "Merchandise",
        };
        return title[type?.toLowerCase()] || "Weekly Class Membership";
    };

    // Returns "-" for any falsy value (null, undefined, "", 0 is preserved)
    const safeValue = (value, fallback = "-") => {
        if (value === undefined || value === null || value === "") return fallback;
        return value;
    };

    // Safely join two name parts, filtering out undefined/null/empty pieces
    const safeName = (first, last) => {
        const parts = [first, last].filter(
            (p) => p !== undefined && p !== null && p !== ""
        );
        return parts.length > 0 ? parts.join(" ") : "-";
    };

    const safeDate = (date) => {
        if (!date) return "-";
        const d = new Date(date);
        return isNaN(d.getTime()) ? "-" : d.toLocaleString("en-IN");
    };

    const formatDate = (date) => {
        if (!date) return "-";
        const d = new Date(date);
        if (isNaN(d.getTime())) return "-";
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    // Formats a price safely; skips if value is null/undefined
    const safePrice = (price) => {
        if (price === undefined || price === null) return "-";
        return `£${price}`;
    };

    // Formats amount with £ prefix; handles null/undefined
    const safeAmount = (amount) => {
        if (amount === undefined || amount === null) return "-";
        return `£${amount}`;
    };

    const renderField = (label, value) => (
        <div>
            <p className="text-[#717073] font-medium text-[12px] sm:text-[13px] lg:text-[14px] 2xl:text-[15px]">{label}</p>
            <div className="group relative">
                <p className="mt-0.5 sm:mt-1 text-[#282829] font-semibold text-[13px] sm:text-[14.5px] lg:text-[15.5px] 2xl:text-[17px] truncate">
                    {safeValue(value)}
                </p>

                <div className="absolute left-0 top-full z-50 hidden group-hover:block bg-black text-white text-xs sm:text-sm rounded px-2.5 py-1 max-w-xs break-words">
                    {safeValue(value)}
                </div>
            </div>
        </div>
    );

    const statusColors = {
        active: "bg-green-500 text-white",
        paid: "bg-green-500 text-white",
        completed: "bg-green-500 text-white",
        expired: "bg-red-500 text-white",
        cancelled: "bg-red-500 text-white",
        pending: "bg-yellow-500 text-white",
    };

    // Derive booking source label safely
    const getBookingSource = (booking) => {
        if (booking?.source) return booking.source;
        if (booking?.marketingChannel) return booking.marketingChannel;
        if (booking?.leads?.source) return booking.leads.source;
        const adminName = safeName(
            booking?.bookedByAdmin?.firstName,
            booking?.bookedByAdmin?.lastName
        );
        return adminName !== "-" ? adminName : "-";
    };

    if (!booking) return null;

    return (
        <>
            {booking?.serviceType && (
                <div className="bg-white rounded-[18px] sm:rounded-[24px] md:rounded-[30px] p-2.5 sm:p-3 mb-4 sm:mb-6 relative shadow-sm">

                    {/* Header */}
                    <div className="flex justify-between items-center bg-[#383A46] md:rounded-[22px] rounded-[13px] sm:rounded-[15px] md:p-4 p-2.5">
                        <div className="flex items-center gap-2 sm:gap-3">
                            <img
                                src={renderImage(booking?.serviceType)}
                                alt={safeValue(booking?.serviceType, "booking")}
                                className="w-4.5 sm:w-5 md:w-6"
                            />
                            <h3 className="text-white lg:text-[20px] text-[14.5px] sm:text-[16px] capitalize font-semibold">
                                {booking?.bookingType == "waiting list" ? "Weekly Waiting List" : renderTitle(booking?.serviceType)}
                            </h3>
                        </div>

                        <span
                            className={`px-3 py-1.5 sm:py-2 sm:block hidden rounded-lg capitalize text-xs sm:text-sm ${statusColors[booking?.status] || "bg-gray-400 text-white"
                                }`}
                        >
                            {safeValue(booking?.status)}
                        </span>
                    </div>

                    {/* Details */}
                    <div className="bg-[#FCF9F6] rounded-[15px] sm:rounded-[22px] p-3 sm:p-4 mt-3 sm:mt-4 relative">
                        <div
                            className={`grid grid-cols-2 serviceHistory sm:grid-cols-4 md:grid-cols-4 gap-2.5 sm:gap-4 mb-3 sm:mb-4 ${(booking?.serviceType === "birthday party" || booking?.bookingType == "free")
                                ? "xl:grid-cols-7 lg:grid-cols-4"
                                : (booking?.serviceType === "weekly class trial" && booking?.bookingType == "waiting list")
                                    ? "xl:grid-cols-6 lg:grid-cols-4"
                                    : "xl:grid-cols-8 lg:grid-cols-4"
                                }`}
                        >
                            {/* ── Weekly Class Membership ── */}
                            {booking?.serviceType === "weekly class membership" && (
                                <>
                                    {renderField("Membership Plan", booking?.paymentPlan?.title)}
                                    {renderField(
                                        "Students",
                                        Array.isArray(booking?.students)
                                            ? booking.students.length
                                            : null
                                    )}
                                    {renderField(
                                        "Venue",
                                        booking?.classSchedule?.venue?.name || booking?.venue?.name
                                    )}
                                    {renderField(
                                        booking?.payments?.some(
                                            (payment) => payment?.paymentType === "accesspaysuite"
                                        )
                                            ? "Contract ID"
                                            : "KGo/Cardless ID",
                                        booking?.payments?.some(
                                            (payment) => payment?.paymentType === "accesspaysuite"
                                        )
                                            ? booking?.payments?.find(
                                                (payment) => payment?.paymentType === "accesspaysuite"
                                            )?.gatewayResponse?.Contract || "-"
                                            : booking?.payments?.find(
                                                (payment) => payment?.goCardlessMandateId
                                            )?.goCardlessMandateId || "-"
                                    )}

                                    {renderField("Monthly Price", safePrice(booking?.paymentPlan?.price))}
                                    {renderField("Date Of Booking", safeDate(booking?.createdAt))}
                                    {renderField(
                                        "Progress",
                                        (() => {
                                            const total = booking?.progressBar?.totalBars;
                                            const filled = booking?.progressBar?.filledBars;
                                            if (total === undefined || total === null) return null;
                                            return `${filled ?? 0} / ${total}`;
                                        })()
                                    )}
                                    {renderField("Booking Source", (() => {
                                        const source = booking?.source || booking?.marketingChannel || booking?.leads?.source;
                                        const adminName = safeName(
                                            booking?.bookedByAdmin?.firstName,
                                            booking?.bookedByAdmin?.lastName
                                        );
                                        if (adminName !== "-" && source) return `${adminName} (${source})`;
                                        if (adminName !== "-") return adminName;
                                        if (source) return source;
                                        return "-";
                                    })())}
                                </>
                            )}
                            {(booking?.serviceType === "weekly class trial" && booking?.bookingType == "free") && (
                                <>
                                    {renderField("Date Of Trial", safeDate(booking?.trialDate))}
                                    {renderField(
                                        "Students",
                                        Array.isArray(booking?.students)
                                            ? booking.students.length
                                            : null
                                    )}
                                    {renderField(
                                        "Venue",
                                        booking?.classSchedule?.venue?.name || booking?.venue?.name
                                    )}
                                    {renderField("ID", booking?.bookingId)}
                                    {renderField("Trial Attempt", safeValue(booking?.attempt))}
                                    {renderField("Date Of Booking", safeDate(booking?.createdAt))}

                                    {renderField("Booking Source", (() => {
                                        const source = booking?.source || booking?.marketingChannel || booking?.leads?.source;
                                        const adminName = safeName(
                                            booking?.bookedByAdmin?.firstName,
                                            booking?.bookedByAdmin?.lastName
                                        );
                                        if (adminName !== "-" && source) return `${adminName} (${source})`;
                                        if (adminName !== "-") return adminName;
                                        if (source) return source;
                                        return "-";
                                    })())}
                                </>
                            )}
                            {(booking?.serviceType === "weekly class trial" && booking?.bookingType == "waiting list") && (
                                <>
                                    {renderField(
                                        "Students",
                                        Array.isArray(booking?.students)
                                            ? booking.students.length
                                            : null
                                    )}
                                    {renderField(
                                        "Venue",
                                        booking?.classSchedule?.venue?.name || booking?.venue?.name
                                    )}
                                    {renderField("ID", booking?.bookingId || '-')}
                                    {renderField("Address", safeValue(booking?.venue?.address || booking?.classSchedule?.venue?.address))}
                                    {renderField("Date Of Booking", safeDate(booking?.createdAt))}
                                    {renderField("Booking Source", (() => {
                                        const source = booking?.source || booking?.marketingChannel || booking?.leads?.source;
                                        const adminName = safeName(
                                            booking?.bookedByAdmin?.firstName,
                                            booking?.bookedByAdmin?.lastName
                                        );
                                        if (adminName !== "-" && source) return `${adminName} (${source})`;
                                        if (adminName !== "-") return adminName;
                                        if (source) return source;
                                        return "-";
                                    })())}
                                </>
                            )}

                            {/* ── Birthday Party ── */}
                            {booking?.serviceType === "birthday party" && (
                                <>
                                    {renderField("Package", booking?.package?.packageName)}
                                    {renderField("Price Paid", safeAmount(booking?.payment?.amount))}
                                    {renderField(
                                        "Stripe Transaction ID",
                                        booking?.payment?.stripePaymentIntentId
                                    )}
                                    {renderField("Date of Booking", formatDate(booking?.createdAt))}
                                    {renderField(
                                        "Date of Party",
                                        formatDate(booking?.leads?.partyDate || booking?.date)
                                    )}
                                    {renderField(
                                        "Coach",
                                        safeName(booking?.coach?.firstName, booking?.coach?.lastName)
                                    )}
                                    {renderField("Booking Source", (() => {
                                        const source = booking?.source || booking?.marketingChannel || booking?.leads?.source;
                                        const adminName = safeName(
                                            booking?.bookedByAdmin?.firstName,
                                            booking?.bookedByAdmin?.lastName
                                        );
                                        if (adminName !== "-" && source) return `${adminName} (${source})`;
                                        if (adminName !== "-") return adminName;
                                        if (source) return source;
                                        return "-";
                                    })())}
                                </>
                            )}

                            {/* ── One to One ── */}
                            {booking?.serviceType === "one to one" && (
                                <>
                                    {renderField("Package", booking?.package?.packageName)}
                                    {renderField(
                                        "Students",
                                        Array.isArray(booking?.students)
                                            ? booking.students.length
                                            : null
                                    )}
                                    {renderField("Price Paid", safeAmount(booking?.payment?.amount))}
                                    {renderField(
                                        "Stripe Transaction ID",
                                        booking?.payment?.stripePaymentIntentId
                                    )}
                                    {renderField(
                                        "Date of Party",
                                        formatDate(booking?.leads?.partyDate || booking?.date)
                                    )}
                                    {renderField("Location", booking?.location)}
                                    {renderField(
                                        "Coach",
                                        safeName(booking?.coach?.firstName, booking?.coach?.lastName)
                                    )}
                                    {renderField("Booking Source", (() => {
                                        const source = booking?.source || booking?.marketingChannel || booking?.leads?.source;
                                        const adminName = safeName(
                                            booking?.bookedByAdmin?.firstName,
                                            booking?.bookedByAdmin?.lastName
                                        );
                                        if (adminName !== "-" && source) return `${adminName} (${source})`;
                                        if (adminName !== "-") return adminName;
                                        if (source) return source;
                                        return "-";
                                    })())}
                                </>
                            )}

                            {/* ── Holiday Camp ── */}
                            {booking?.serviceType === "holiday camp" && (
                                <>
                                    {renderField("Camp", booking?.holidayCamp?.name)}
                                    {renderField(
                                        "Students",
                                        Array.isArray(booking?.students)
                                            ? booking.students.length
                                            : null
                                    )}
                                    {renderField("Price Paid", safeAmount(booking?.payments[0]?.amount))}
                                    {renderField(
                                        "Stripe Transaction ID",
                                        booking?.payments[0]?.stripe_payment_intent_id
                                    )}
                                    {renderField("Date of Booking", formatDate(booking?.createdAt))}
                                    {renderField(
                                        "Venue",
                                        booking?.classSchedule?.venue?.name ||
                                        booking?.venue?.name ||
                                        booking?.holidayVenue?.name
                                    )}
                                    {renderField("Discount", booking?.payments[0]?.discount_amount)}
                                    {renderField("Booking Source", (() => {
                                        const source = booking?.source || booking?.marketingChannel || booking?.leads?.source;
                                        const adminName = safeName(
                                            booking?.bookedByAdmin?.firstName,
                                            booking?.bookedByAdmin?.lastName
                                        );
                                        if (adminName !== "-" && source) return `${adminName} (${source})`;
                                        if (adminName !== "-") return adminName;
                                        if (source) return source;
                                        return "-";
                                    })())}
                                </>
                            )}

                            {/* ── Merchandise ── */}
                            {booking?.serviceType?.toLowerCase() === "merchandise" && (
                                <>
                                    {renderField("Item", booking?.item)}
                                    {renderField("Quantity", booking?.quantity)}
                                    {renderField("Price Paid", safePrice(booking?.pricePaid))}
                                    {renderField("Transaction ID", booking?.transactionID)}
                                    {renderField("Date of Booking", formatDate(booking?.createdAt))}
                                    {renderField("Discount", booking?.discount)}
                                    {renderField("Fulfillment Status", booking?.fulfillment)}
                                    {renderField("Booking Source", (() => {
                                        const source = booking?.source || booking?.marketingChannel || booking?.leads?.source;
                                        const adminName = safeName(
                                            booking?.bookedByAdmin?.firstName,
                                            booking?.bookedByAdmin?.lastName
                                        );
                                        if (adminName !== "-" && source) return `${adminName} (${source})`;
                                        if (adminName !== "-") return adminName;
                                        if (source) return source;
                                        return "-";
                                    })())}
                                </>
                            )}

                            <button className="absolute right-4 top-5.5 text-gray-500 hover:text-gray-800">
                                <MoreVertical size={18} />
                            </button>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap mt-3.5 sm:mt-5 gap-2 sm:gap-3">
                            <button
                                onClick={() => {
                                    if (onSeeDetails) {
                                        onSeeDetails(booking);
                                    }
                                    navigate(`/account-information/see-details?id=${booking?.id}`, {
                                        state: { booking, activeTab: 'general' }
                                    })
                                }}
                                className="px-2.5 sm:px-4 py-1.5 md:py-2 border border-[#042C89] text-[#042C89] rounded-lg sm:rounded-xl text-[12.5px] sm:text-[14px] lg:text-[16px] font-semibold transition-colors hover:bg-blue-50"
                            >
                                See details
                            </button>

                            {booking?.serviceType !== "weekly class trial" && (
                                <button
                                    onClick={() => {
                                        if (onSeeDetails) {
                                            onSeeDetails(booking);
                                        }
                                        navigate(`/account-information/see-details?id=${booking?.id}`, {
                                            state: { booking, activeTab: 'payments' }
                                        })
                                    }}
                                    className="px-2.5 sm:px-4 py-1.5 md:py-2 border border-[#042C89] text-[#042C89] rounded-lg sm:rounded-xl text-[12.5px] sm:text-[14px] lg:text-[16px] font-semibold transition-colors hover:bg-blue-50"
                                >
                                    See payments
                                </button>
                            )}

                            {booking?.serviceType !== "one to one" && booking?.serviceType !== "birthday party" &&  booking?.bookingType !== "waiting list" && (
                                <button
                                    onClick={() => {
                                        if (onSeeDetails) {
                                            onSeeDetails(booking);
                                        }
                                        navigate(`/account-information/see-details?id=${booking?.id}`, {
                                            state: { booking, activeTab: 'attendance' }
                                        })
                                    }}
                                    className="px-2.5 sm:px-4 py-1.5 md:py-2 border border-[#042C89] text-[#042C89] rounded-lg sm:rounded-xl text-[12.5px] sm:text-[14px] lg:text-[16px] font-semibold transition-colors hover:bg-blue-50"
                                >
                                    Attendance
                                </button>
                            )}


                            {booking?.serviceType === "weekly class membership" && (
                                <button
                                    onClick={() => {
                                        if (onSeeDetails) {
                                            onSeeDetails(booking);
                                        }
                                        navigate(`/account-information/see-details?id=${booking?.id}`, {
                                            state: { booking, activeTab: 'credits' }
                                        })
                                    }}
                                    className="px-2.5 sm:px-4 py-1.5 md:py-2 border border-[#042C89] text-[#042C89] rounded-lg sm:rounded-xl text-[12.5px] sm:text-[14px] lg:text-[16px] font-semibold transition-colors hover:bg-blue-50"
                                >
                                    Credits
                                </button>
                            )}
                        </div>

                        <span
                            className={`px-3 py-1.5 sm:py-2 mt-3 sm:hidden w-full text-center block rounded-lg capitalize text-xs sm:text-sm font-medium ${statusColors[booking?.status] || "bg-gray-400 text-white"
                                }`}
                        >
                            {safeValue(booking?.status)}
                        </span>
                    </div>
                </div>
            )}

        </>
    );
};

export default BookingCard;