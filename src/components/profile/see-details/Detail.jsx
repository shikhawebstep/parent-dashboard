import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Payment from './Payment'
import Credits from './Credits'
import Attendance from './Attendance'
import General from './General'

const Detail = () => {
    const location = useLocation()
    const [activeTab, setActiveTab] = useState(location.state?.activeTab || 'general')
    const navigate = useNavigate()
    const [details, setDetails] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const booking = location.state?.booking;

    const availableTabs = [
        { id: 'general', label: 'General' },
        ...(booking?.serviceType !== "weekly class trial" ? [{ id: 'payments', label: 'History of Payments' }] : []),
        ...(booking?.serviceType === "weekly class membership" ? [{ id: 'credits', label: 'Credits' }] : []),
        ...(booking?.serviceType !== "one to one" && booking?.serviceType !== "birthday party" && booking.bookingType !== "waiting list" ? [{ id: 'attendance', label: 'Attendance' }] : []),
    ];

    const formattedServices = (service) => {
        const serviceMap = {
            "weeklyclassmembership": "weekly",
            "weeklyclasstrial": "weekly",
            "one to one": "onetoone",
            "birthdayparty": "birthday",
            "holidaycamp": "holiday",
        };

        return serviceMap[service?.toLowerCase()] || service;
    };

    const fetchDetails = useCallback(async () => {
        if (!booking?.serviceType || !booking?.id) return;

        setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem("parentToken");
            const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';

            // Format serviceType: "one to one" -> "onetoone"
            const serviceType = (booking?.serviceType?.trim() || "")
                .replace(/\s+/g, "")
                .toLowerCase();
            const response = await fetch(
                `${API_URL}api/parent/account-profile/preview?serviceType=${formattedServices(serviceType)}&bookingId=${booking.id}`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const data = await response.json().catch(() => ({}));
            if (response.ok && data?.status !== false) {
                setDetails(data?.data || data);
                setError(null);
            } else {
                const msg = data?.message || data?.error || `Failed to fetch details (${response.status})`;
                setError(msg);
                console.error("Failed to fetch details:", data);
            }
        } catch (err) {
            setError(err?.message || "Error fetching details");
            console.error("Error fetching details:", err);
        } finally {
            setLoading(false);
        }
    }, [booking?.serviceType, booking?.id]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    const renderContent = () => {
        if (error) {
            return (
                <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-2xl my-4 text-center text-sm font-medium">
                    {error}
                </div>
            );
        }

        switch (activeTab) {
            case 'general': return <General booking={booking} details={details} loading={loading} fetchDetails={fetchDetails}/>
            case 'payments': return <Payment booking={booking} details={details} loading={loading} fetchDetails={fetchDetails}/>
            case 'credits': return <Credits booking={booking} details={details} loading={loading} fetchDetails={fetchDetails}/>
            case 'attendance': return <Attendance booking={booking} details={details} loading={loading} fetchDetails={fetchDetails} />
            default: return null
        }
    }

    return (
        <div className="min-h-screen lg:p-8 md:p-6 p-3 sm:p-4">

            {/* Tab Bar */}
            <div className="flex flex-wrap sm:flex-nowrap relative mb-4 sm:mb-5 items-center gap-2">
                <button
                    onClick={() => navigate(-1)}
                    className="p-1.5 text-gray-600 hover:text-gray-900 transition-colors mr-1 shrink-0"
                >
                    <img src="/assets/ArrowLeft.png" className='w-5 h-5 sm:w-6 sm:h-6' alt="Back" />
                </button>
                <div className="bg-white border max-w-full rounded-[14px] sm:rounded-[19px] overflow-x-auto border-[#E2E1E5] px-2 sm:px-4 py-1.5 sm:py-2 flex items-center gap-1 sm:gap-2">
                    {availableTabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-3 sm:px-4 py-1 sm:py-1.5 rounded-[10px] sm:rounded-[14px] whitespace-nowrap md:text-[18px] text-[13px] sm:text-[14px] font-semibold transition-colors ${activeTab === tab.id
                                ? 'bg-[#237FEA] text-white'
                                : 'text-gray-700 hover:bg-gray-100'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {activeTab === 'credits' && (
                    <button className="bg-blue-600 hover:bg-blue-700 sm:absolute sm:right-0 sm:top-4 text-white text-[14px] sm:text-[18px] font-semibold px-3 sm:px-4 py-1.5 rounded-[10px] sm:rounded-[12px] transition-colors ml-auto">
                        Add Credits
                    </button>
                )}
            </div>

            {/* Tab Content */}
            <div>{renderContent()}</div>

        </div>
    )
}

export default Detail
