import React, { useRef, useState, useEffect } from 'react';
import { List, Map as MapIcon, Loader2 } from 'lucide-react';
import FullGroupModal from '../../modals/FullGroupModal';
import CampHeroBanner from './CampHeroBanner';
import MemberCreditBanner from './MemberCreditBanner';
import CampCard from './CampCard';
import CampInfoModal from './CampInfoModal';
import CampCardCompact from './CampCardCompact';
import { VenueMap } from '../../../pages/booking/FindAClass/components/VenueMap';
import { PricesModal } from '../../../pages/booking/FindAClass/components/PricesModal';
import { TermDatesModal } from '../../../pages/booking/FindAClass/components/TermDatesModal';
import { DirectionsModal } from '../../../pages/booking/FindAClass/components/DirectionsModal';
import { ParkingModal } from '../../../pages/booking/FindAClass/components/ParkingModal';
import { VENUES_DATA } from '../../../data/findAClassData';
import { fetchHolidayCamps, fetchHolidayCampById } from '../../../services/venueService';
import { useProfile } from '../../../context/ProfileContext';

const CampListingView = ({
    listTab,
    setListTab,
    onBook,
    isWaitlistModalOpen,
    setIsWaitlistModalOpen,
}) => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = student?.studentFirstName || student?.firstName || '';
    const studentVenue = student?.venueName || student?.venue || '';

    const campsHeading = childName ? `Camps near ${childName}'s class` : 'Holiday Camps';
    const campsSub = studentVenue
        ? `Nearest first · ${studentVenue} is ${childName ? `${childName}'s` : 'your'} venue`
        : 'Nearest first';

    const campsRef = useRef(null);
    const [modalType, setModalType] = useState(null); // 'prices' | 'terms' | 'directions' | 'parking'
    const [activeCampVenue, setActiveCampVenue] = useState(null);
    const [campList, setCampList] = useState([]);
    const [loadingCamps, setLoadingCamps] = useState(true);
    const [campError, setCampError] = useState(null);
    const [selectedCampId, setSelectedCampId] = useState(null);

    // Fetch holiday camps from API: GET /api/parent/holiday/find-a-camp
    const loadCamps = async () => {
        setLoadingCamps(true);
        setCampError(null);
        try {
            const res = await fetchHolidayCamps();
            const list = Array.isArray(res) ? res : (res?.data || res?.camps || res?.venues || []);
            if (Array.isArray(list) && list.length > 0) {
                const mapped = list.map((item, idx) => {
                    // Extract active camp title
                    const activeCamp = item.holidayCamps?.[0];
                    const campTitle = activeCamp?.name || item.name || 'Holiday Camp';

                    // Extract camp dates
                    const campDateObj = item.holidayCampDates?.[0];
                    let month = '-';
                    let dates = '-';
                    let days = '-';
                    let totalDays = campDateObj?.totalDays || 4;

                    if (campDateObj?.startDate && campDateObj?.endDate) {
                        try {
                            const dStart = new Date(campDateObj.startDate);
                            const dEnd = new Date(campDateObj.endDate);
                            month = dStart.toLocaleString('en-US', { month: 'short' });
                            dates = `${dStart.getDate()}–${dEnd.getDate()}`;
                            const startDay = dStart.toLocaleString('en-US', { weekday: 'short' });
                            const endDay = dEnd.toLocaleString('en-US', { weekday: 'short' });
                            days = `${startDay} – ${endDay}`;
                        } catch (_) {}
                    }

                    // Price & Payment plans
                    const plans = item.paymentGroups?.[0]?.holidayPaymentPlans || item.holidayPaymentPlans || [];
                    const singlePlan = plans.find((p) => Number(p.students) === 1) || plans[0];
                    const price = singlePlan?.price != null ? singlePlan.price : (item.price != null ? item.price : 35);
                    const hasSiblingDiscount = plans.some((p) => Number(p.students) > 1);

                    // Classes / Age groups
                    const classesList = Array.isArray(item.classes) ? item.classes : (Array.isArray(item.groups) ? item.groups : []);
                    const groups = classesList.map((cls) => {
                        let statusKey = 'spaces';
                        if (cls.isFull || cls.status?.toLowerCase() === 'full') {
                            statusKey = 'full';
                        } else if (cls.capacity != null && cls.capacity <= 3 && cls.capacity > 0) {
                            statusKey = 'left';
                        } else {
                            statusKey = 'spaces';
                        }

                        const age = (cls.minAge != null && cls.maxAge != null)
                            ? `${cls.minAge}–${cls.maxAge} years`
                            : (cls.age || '-');

                        return {
                            id: cls.id,
                            classId: cls.id,
                            age,
                            label: cls.className || cls.label || 'Holiday Camp Class',
                            time: cls.time || (cls.startTime && cls.endTime ? `${cls.startTime} - ${cls.endTime}` : '-'),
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

                    const googleMapsUrl = item.directions?.googleMapsUrl || (item.address ? `https://maps.google.com/?q=${encodeURIComponent(item.address)}` : '');

                    return {
                        id: item.venueId || item.id || `camp-venue-${idx + 1}`,
                        venueId: item.venueId || item.id,
                        name: item.venueName || item.name || 'NA',
                        area: item.area || 'NA',
                        distance,
                        distanceMiles: item.distanceMiles,
                        address: item.address || item.formattedAddress || 'NA',
                        postcode: item.postal_code || item.postcode || 'NA',
                        postal_code: item.postal_code || item.postcode || 'NA',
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
                        durationText: `${totalDays} days of camp`,
                        time: groups[0]?.time || '10am – 2pm each day',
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
            name: camp.name || camp.venueName || 'NA',
            venueName: camp.name || camp.venueName || 'NA',
            address: camp.address || 'NA',
            postcode: camp.postcode || camp.postal_code || 'NA',
            postal_code: camp.postal_code || camp.postcode || 'NA',
            latitude: camp.latitude,
            longitude: camp.longitude,
            distanceMiles: camp.distanceMiles,
            hasParking: camp.hasParking ?? true,
            parkingNote: camp.parkingNote || 'Free on-site parking available.',
            howToEnterFacility: camp.howToEnterFacility,
            directions: camp.directions,
            terms: camp.holidayCampDates,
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
                    setActiveCampVenue((prev) => ({
                        ...prev,
                        ...details,
                        venueName: details.venueName || details.name || prev?.venueName,
                        name: details.name || details.venueName || prev?.name,
                        address: details.address || prev?.address,
                        holidayCampDates: details.holidayCampDates || prev?.holidayCampDates,
                        holidayCamps: details.holidayCamps || prev?.holidayCamps,
                        classes: details.classes || prev?.classes,
                        paymentGroups: details.paymentGroups || prev?.paymentGroups,
                        isHoliday: true,
                    }));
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
                        <p className="text-[14px] text-[#797A88] font-medium">
                            {campsSub}
                        </p>
                    </div>

                    {/* List / Map toggle */}
                    <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#D5DBF0] shrink-0">
                        <button
                            type="button"
                            onClick={() => setListTab('list')}
                            className={`inline-flex items-center min-h-[44px] gap-1.5 px-5 py-2 rounded-full text-[14px] font-bold transition-colors cursor-pointer ${
                                listTab === 'list' ? 'bg-[#042C89] text-white' : 'text-[#042C89] hover:bg-[#F6F8FC]'
                            }`}
                        >
                            <List size={14} strokeWidth={4} />
                            <span>List</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setListTab('map')}
                            className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-[13px] font-bold transition-colors cursor-pointer ${
                                listTab === 'map' ? 'bg-[#042C89] text-white' : 'text-[#042C89] hover:bg-[#F6F8FC]'
                            }`}
                        >
                            <MapIcon size={14} strokeWidth={2.5} />
                            <span>Map</span>
                        </button>
                    </div>
                </div>

                {loadingCamps ? (
                    <div className="py-16 px-4 bg-white rounded-3xl border border-[#D5DBF0] flex flex-col items-center justify-center gap-3 text-[#042C89] min-h-[220px]">
                        <Loader2 className="w-8 h-8 animate-spin text-[#042C89]" />
                        <span className="text-[15px] font-bold">Loading holiday camps...</span>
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
                                onWaitlist={() => setIsWaitlistModalOpen(true)}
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
                                    onWaitlist={() => setIsWaitlistModalOpen(true)}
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

            {/* Full Group Waiting List Modal (Screen 24) */}
            <FullGroupModal
                isOpen={isWaitlistModalOpen}
                onClose={() => setIsWaitlistModalOpen(false)}
            />

            {/* Dynamic Modals matching Find a Class */}
            <PricesModal
                isOpen={modalType === 'prices'}
                onClose={handleCloseModal}
                venue={activeCampVenue}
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
