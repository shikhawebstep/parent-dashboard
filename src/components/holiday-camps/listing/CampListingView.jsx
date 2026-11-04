import React, { useRef, useState, useEffect } from 'react';
import { List, Map as MapIcon } from 'lucide-react';
import Loader from '../../Loader';
import WaitingListModal from './WaitingListModal';
import CampHeroBanner from './CampHeroBanner';
import MemberCreditBanner from './MemberCreditBanner';
import CampCard from './CampCard';
import CampInfoModal from './CampInfoModal';
import CampCardCompact from './CampCardCompact';
import { VenueMap } from '../../../pages/booking/FindAClass/components/VenueMap';
import CampPricesModal from './CampPricesModal';

import { DirectionsModal } from '../../../pages/booking/FindAClass/components/DirectionsModal';
import { ParkingModal } from '../../../pages/booking/FindAClass/components/ParkingModal';

import { fetchHolidayCamps, fetchHolidayCampById } from '../../../services/venueService';
import { useProfile } from '../../../context/ProfileContext';


function formatClock(t) {
    if (!t) return '';
    t = String(t).trim();
    const match12 = t.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(am|pm)$/i);
    if (match12) {
        const h = parseInt(match12[1], 10);
        const m = match12[2] && match12[2] !== '00' ? `:${match12[2]}` : '';
        const ampm = match12[3].toLowerCase();
        return `${h}${m}${ampm}`;
    }
    const match24 = t.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (match24) {
        const h24 = parseInt(match24[1], 10);
        const m = match24[2] && match24[2] !== '00' ? `:${match24[2]}` : '';
        const ampm = h24 >= 12 ? 'pm' : 'am';
        const h12 = h24 % 12 || 12;
        return `${h12}${m}${ampm}`;
    }
    return t.toLowerCase().replace(/\s+/g, '');
}

function fmtCampTime(startTime, endTime, rawTime) {
    if (startTime && endTime) {
        return `${formatClock(startTime)} – ${formatClock(endTime)} each day`;
    }
    if (rawTime) {
        const cleaned = String(rawTime).replace(/\s*each day/i, '').trim();
        const parts = cleaned.split(/\s*[-–—]\s*/);
        if (parts.length === 2) {
            return `${formatClock(parts[0])} – ${formatClock(parts[1])} each day`;
        }
        return `${rawTime} each day`;
    }
    return '';
}

const CampListingView = ({
    listTab,
    setListTab,
    onBook,
    isWaitlistModalOpen,
    setIsWaitlistModalOpen,
}) => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = student?.studentFirstName || student?.firstName || 'Leo';
    const studentVenue = student?.venueName || student?.venue || 'Wimbledon';

    const campsHeading = `Camps near ${childName}'s class`;
    const campsSub = `Nearest first · ${studentVenue} is ${childName}'s venue`;

    const campsRef = useRef(null);
    const [modalType, setModalType] = useState(null); // 'prices' | 'terms' | 'directions' | 'parking'
    const [activeCampVenue, setActiveCampVenue] = useState(null);
    const [campList, setCampList] = useState([]);
    const [loadingCamps, setLoadingCamps] = useState(true);
    const [campError, setCampError] = useState(null);
    const [selectedCampId, setSelectedCampId] = useState(null);
    const [waitlistTarget, setWaitlistTarget] = useState(null);

    // Fetch holiday camps from API: GET /api/parent/holiday/find-a-camp
    const loadCamps = async () => {
        setLoadingCamps(true);
        setCampError(null);
        try {
            const res = await fetchHolidayCamps();
            const list = Array.isArray(res) ? res : (res?.data || res?.camps || res?.venues || []);
            if (Array.isArray(list) && list.length > 0) {
                const mapped = list.map((item, idx) => {
                    // Extract active camp title from API
                    const activeCamp = item.holidayCamps?.[0];
                    const campTitle = activeCamp?.name || item.name || '';

                    // Extract camp dates from API
                    const campDateObj = item.holidayCampDates?.[0];
                    let month = '';
                    let dates = '';
                    let days = '';
                    let totalDays = campDateObj?.totalDays || item.totalDays;

                    if (campDateObj?.startDate && campDateObj?.endDate) {
                        try {
                            const dStart = new Date(campDateObj.startDate);
                            const dEnd = new Date(campDateObj.endDate);
                            month = dStart.toLocaleString('en-US', { month: 'short' }).toUpperCase();
                            dates = `${dStart.getDate()}-${dEnd.getDate()}`;
                            const startDay = dStart.toLocaleString('en-US', { weekday: 'short' });
                            const endDay = dEnd.toLocaleString('en-US', { weekday: 'short' });
                            days = `${startDay} – ${endDay}`;

                            // "X days of camp" should use the API's totalDays, or count only the actual running days (not the full Mon–Sun span)
                            if (!totalDays || totalDays > 5) {
                                let cur = new Date(dStart);
                                let runningCount = 0;
                                while (cur <= dEnd) {
                                    const dow = cur.getDay();
                                    if (dow !== 0 && dow !== 6) runningCount++;
                                    cur.setDate(cur.getDate() + 1);
                                }
                                totalDays = runningCount || totalDays || 4;
                            }
                        } catch (_) {}
                    }

                    // Price & Payment plans from API
                    const plans = item.paymentGroups?.[0]?.holidayPaymentPlans || item.holidayPaymentPlans || [];
                    const singlePlan = plans.find((p) => Number(p.students) === 1) || plans[0];
                    const price = singlePlan?.price != null ? singlePlan.price : (item.price != null ? item.price : null);
                    const hasSiblingDiscount = plans.some((p) => Number(p.students) > 1);

                    // Classes / Age groups from API (no fake hardcoded overrides or fake fallbacks)
                    const classesList = Array.isArray(item.classes) ? item.classes : (Array.isArray(item.groups) ? item.groups : []);
                    const groups = classesList.map((cls) => {
                        let statusKey = 'spaces';
                        if (cls.isFull || cls.status?.toLowerCase() === 'full' || cls.capacity === 0) {
                            statusKey = 'full';
                        } else if (cls.capacity != null && cls.capacity <= 3 && cls.capacity > 0) {
                            statusKey = 'left';
                        } else {
                            statusKey = 'spaces';
                        }

                        const age = (cls.minAge != null && cls.maxAge != null)
                            ? `${cls.minAge}–${cls.maxAge} years`
                            : (cls.age || '');

                        let label = cls.className || cls.name || cls.label || '';
                        if (label.includes('(')) {
                            label = label.replace(/\s*\(Ages[^)]*\)/i, '').trim();
                        }

                        const time = fmtCampTime(cls.startTime, cls.endTime, cls.time);

                        return {
                            id: cls.id,
                            classId: cls.id,
                            age,
                            label,
                            time,
                            status: statusKey,
                            capacity: cls.capacity,
                            totalCapacity: cls.totalCapacity,
                            isFull: cls.isFull || statusKey === 'full',
                            rawClass: cls
                        };
                    });

                    // Distance
                    let distance = '-';
                    if (item.distanceMiles != null) {
                        distance = `${item.distanceMiles} mi`;
                    } else if (item.distance) {
                        distance = item.distance;
                    }

                    // Show postcode next to address if it isn't already included
                    const rawAddress = item.address || item.formattedAddress || '';
                    const postcode = item.postal_code || item.postcode || '';
                    let fullAddress = rawAddress;
                    if (postcode && !fullAddress.toLowerCase().includes(postcode.toLowerCase())) {
                        fullAddress = fullAddress ? `${fullAddress}, ${postcode}` : postcode;
                    }

                    const googleMapsUrl = item.directions?.googleMapsUrl || (fullAddress ? `https://maps.google.com/?q=${encodeURIComponent(fullAddress)}` : '');

                    const overallTime = groups[0]?.time || (campDateObj?.startTime && campDateObj?.endTime ? fmtCampTime(campDateObj.startTime, campDateObj.endTime) : '');

                    return {
                        id: item.venueId || item.id || `camp-venue-${idx + 1}`,
                        venueId: item.venueId || item.id,
                        holidayCampId: item.holidayCamps?.[0]?.id || item.holidayCampId || item.id || 1,
                        name: item.venueName || item.name || '',
                        area: item.area || '',
                        distance,
                        distanceMiles: item.distanceMiles,
                        address: fullAddress,
                        postcode,
                        postal_code: postcode,
                        facility: item.facility,
                        hasParking: item.hasParking,
                        parkingNote: item.parkingNote,
                        howToEnterFacility: item.howToEnterFacility,
                        latitude: item.latitude,
                        longitude: item.longitude,
                        lat: item.latitude,
                        lng: item.longitude,
                        distanceDisplay: distance,
                        mapDistanceDisplay: distance,
                        directions: item.directions,
                        googleMapsUrl,
                        mapQuery: googleMapsUrl,
                        category: campTitle,
                        month,
                        dates,
                        days,
                        totalDays,
                        durationText: totalDays ? `${totalDays} days of camp` : '',
                        time: overallTime,
                        price,
                        hasSiblingDiscount,
                        classes: item.classes,
                        groups,
                        holidayCamps: item.holidayCamps,
                        holidayCampDates: item.holidayCampDates,
                        paymentGroups: item.paymentGroups,
                        holidayPaymentPlans: plans,
                        raw: item
                    };
                });
                setCampList(mapped);
                if (mapped.length > 0) setSelectedCampId(mapped[0].id);
            } else {
                setCampList([]);
            }
        } catch (e) {
            console.error('Failed to load holiday camps from API:', e);
            setCampList([]);
            setCampError(e?.message || 'Failed to load holiday camps');
        } finally {
            setLoadingCamps(false);
        }
    };

    useEffect(() => {
        loadCamps();
    }, []);

    const resolveCampVenue = (camp) => {
        if (!camp) return null;
        return {
            ...camp,
            id: camp.venueId || camp.id,
            venueId: camp.venueId || camp.id,
            category: camp.category || camp.holidayCamps?.[0]?.name || camp.name || '',
            name: camp.name || camp.venueName || 'NA',
            venueName: camp.name || camp.venueName || 'NA',
            address: camp.address || 'NA',
            postcode: camp.postcode || camp.postal_code || 'NA',
            postal_code: camp.postal_code || camp.postcode || 'NA',
            latitude: camp.latitude,
            longitude: camp.longitude,
            distanceMiles: camp.distanceMiles,
            facility: camp.facility,
            hasParking: camp.hasParking ?? true,
            parkingNote: camp.parkingNote || 'Free on-site parking available.',
            howToEnterFacility: camp.howToEnterFacility,
            directions: camp.directions,
            terms: camp.holidayCampDates,
            holidayCamps: camp.holidayCamps,
            holidayCampDates: camp.holidayCampDates,
            paymentGroups: camp.paymentGroups,
            holidayPaymentPlans: camp.holidayPaymentPlans,
            isHoliday: true,
            isCongested: false,
        };
    };

    const handleOpenModal = (type) => async (camp) => {
        const v = resolveCampVenue(camp);
        setActiveCampVenue(v);
        setModalType(type);

        // If opening Camp info or Prices, fetch single camp details: GET /api/parent/holiday/find-a-camp/:id
        const campId = camp?.venueId || camp?.id;
        if (campId) {
            try {
                const details = await fetchHolidayCampById(campId);
                if (details) {
                    setActiveCampVenue((prev) => {
                        const plans = details.paymentGroups?.[0]?.holidayPaymentPlans || details.holidayPaymentPlans || prev?.holidayPaymentPlans || [];
                        const activeCamp = details.holidayCamps?.[0] || prev?.holidayCamps?.[0];
                        const campTitle = activeCamp?.name || details.name || prev?.category || '';
                        return {
                            ...prev,
                            ...details,
                            category: campTitle || prev?.category,
                            venueName: details.venueName || details.name || prev?.venueName,
                            name: details.name || details.venueName || prev?.name,
                            address: details.address || prev?.address,
                            postcode: details.postal_code || details.postcode || prev?.postcode,
                            postal_code: details.postal_code || details.postcode || prev?.postal_code,
                            facility: details.facility || prev?.facility,
                            hasParking: details.hasParking ?? prev?.hasParking,
                            parkingNote: details.parkingNote || prev?.parkingNote,
                            howToEnterFacility: details.howToEnterFacility || prev?.howToEnterFacility,
                            holidayCampDates: details.holidayCampDates || prev?.holidayCampDates,
                            holidayCamps: details.holidayCamps || prev?.holidayCamps,
                            classes: details.classes || prev?.classes,
                            paymentGroups: details.paymentGroups || prev?.paymentGroups,
                            holidayPaymentPlans: plans,
                            isHoliday: true,
                        };
                    });
                }
            } catch (err) {
                console.warn(`Could not fetch details for camp ${campId}:`, err);
            }
        }
    };

    const handleCloseModal = () => {
        setModalType(null);
        setActiveCampVenue(null);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
            {/* HERO BANNER */}
            <CampHeroBanner
                onScrollToCamps={() => campsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            />

            {/* MEMBER CREDIT PERK BANNER */}
            <MemberCreditBanner />

            {/* CAMPS LISTING */}
            <div ref={campsRef} className="space-y-4 scroll-mt-6">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <h3 className="text-[22px] font-bold text-[#042C89] leading-tight">
                            {campsHeading}
                        </h3>
                        <p className="text-[14px] text-[#797A88] font-normal mt-0.5">
                            {campsSub}
                        </p>
                    </div>

                    {/* List / Map toggle matching Image 2 */}
                    <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#D5DBF0] shrink-0">
                        <button
                            type="button"
                            onClick={() => setListTab('list')}
                            className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-[14px] min-h-[44px] font-bold transition-colors cursor-pointer ${
                                listTab === 'list' ? 'bg-[#042C89] text-white shadow-xs' : 'text-[#042C89] hover:bg-[#F6F8FC]'
                            }`}
                        >
                            <List size={15} strokeWidth={3} />
                            <span>List</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setListTab('map')}
                            className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-[14px] min-h-[44px] font-bold transition-colors cursor-pointer ${
                                listTab === 'map' ? 'bg-[#042C89] text-white shadow-xs' : 'text-[#042C89] hover:bg-[#F6F8FC]'
                            }`}
                        >
                            <MapIcon size={15} strokeWidth={2.5} />
                            <span>Map</span>
                        </button>
                    </div>
                </div>

                {loadingCamps ? (
                    <div className="py-16 px-4 bg-white rounded-3xl border border-[#D5DBF0]">
                        <Loader className="min-h-[160px]" size="w-10 h-10" />
                    </div>
                ) : campError ? (
                    <div className="py-12 px-6 rounded-3xl bg-white border border-[#D5DBF0] text-center space-y-3">
                        <p className="text-[15px] font-bold text-[#E5484D]">{campError}</p>
                        <button
                            type="button"
                            onClick={loadCamps}
                            className="px-6 py-2.5 rounded-full bg-[#042C89] text-white text-[14px] font-bold hover:bg-[#032066] transition-colors cursor-pointer"
                        >
                            Try Again
                        </button>
                    </div>
                ) : campList.length === 0 ? (
                    <div className="py-16 px-6 rounded-3xl bg-white border border-[#D5DBF0] text-center space-y-3">
                        <h4 className="text-[20px] font-bold text-[#042C89]">No holiday camps currently available</h4>
                        <p className="text-[14px] text-[#797A88] max-w-md mx-auto">
                            There are no holiday camps open for booking at this time. Please check back later.
                        </p>
                    </div>
                ) : listTab === 'list' ? (
                    <div className="space-y-5">
                        {campList.map((camp) => (
                            <CampCard
                                key={camp.id}
                                camp={camp}
                                onBook={(selectedGroup) => onBook?.(camp, selectedGroup)}
                                onWaitlist={(group) => setWaitlistTarget({ camp, group })}
                                onOpenPrices={handleOpenModal('prices')}
                                onOpenCampInfo={handleOpenModal('info')}
                                onOpenTermDates={handleOpenModal('info')}
                                onOpenDirections={handleOpenModal('directions')}
                                onOpenParking={handleOpenModal('parking')}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:min-h-[580px]">
                        {/* Left Column: Compact Camp Cards */}
                        <div className="lg:col-span-2 space-y-3.5 lg:overflow-y-auto lg:max-h-[640px] lg:pr-1.5 order-2 lg:order-1 no-scrollbar">
                            {campList.map((camp) => (
                                <CampCardCompact
                                    key={camp.id}
                                    camp={camp}
                                    isSelected={String(selectedCampId) === String(camp.id) || String(selectedCampId) === String(camp.venueId)}
                                    onSelect={() => setSelectedCampId(camp.id)}
                                    onBook={(selectedGroup) => onBook?.(camp, selectedGroup)}
                                    onWaitlist={(group) => setWaitlistTarget({ camp, group })}
                                    onOpenPrices={handleOpenModal('prices')}
                                    onOpenCampInfo={handleOpenModal('info')}
                                    onOpenDirections={handleOpenModal('directions')}
                                    onOpenParking={handleOpenModal('parking')}
                                />
                            ))}
                        </div>

                        {/* Right Column: Interactive VenueMap */}
                        <div className="lg:col-span-3 h-[380px] lg:h-full min-h-[380px] lg:min-h-[600px] rounded-3xl overflow-hidden border border-[#D5DBF0] shadow-xs order-1 lg:order-2 sticky top-6">
                            <VenueMap
                                venues={campList}
                                selectedId={selectedCampId}
                                onSelect={(v) => setSelectedCampId(v.id || v.venueId)}
                                className="h-full w-full"
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Full Group Waiting List Modal (Screen 24 matching Image 2) */}
            <WaitingListModal
                isOpen={Boolean(waitlistTarget) || isWaitlistModalOpen}
                onClose={() => {
                    setWaitlistTarget(null);
                    setIsWaitlistModalOpen?.(false);
                }}
                camp={waitlistTarget?.camp || campList[0]}
                group={waitlistTarget?.group || campList[0]?.groups?.[0]}
            />

            {/* Dynamic Modals for Holiday Camps */}
            <CampPricesModal
                isOpen={modalType === 'prices'}
                onClose={handleCloseModal}
                camp={activeCampVenue}
                onBook={(selectedCampObj) => {
                    handleCloseModal();
                    onBook?.(selectedCampObj);
                }}
            />
            <CampInfoModal
                isOpen={modalType === 'terms' || modalType === 'info'}
                onClose={handleCloseModal}
                camp={activeCampVenue}
                onBook={(selectedCampObj) => {
                    handleCloseModal();
                    onBook?.(selectedCampObj);
                }}
            />
            <DirectionsModal
                isOpen={modalType === 'directions'}
                onClose={handleCloseModal}
                venue={activeCampVenue}
                userPostcode={student?.postcode || profile?.postcode || "NA"}
                isHoliday={true}
            />
            <ParkingModal
                isOpen={modalType === 'parking'}
                onClose={handleCloseModal}
                venue={activeCampVenue}
            />
        </div>
    );
};

export default CampListingView;
