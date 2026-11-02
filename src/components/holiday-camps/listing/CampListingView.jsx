import React, { useRef, useState } from 'react';
import { List, Map as MapIcon } from 'lucide-react';
import FullGroupModal from '../../modals/FullGroupModal';
import CampHeroBanner from './CampHeroBanner';
import MemberCreditBanner from './MemberCreditBanner';
import CampCard from './CampCard';
import { camps } from '../constants/campData';
import { PricesModal } from '../../../pages/booking/FindAClass/components/PricesModal';
import { TermDatesModal } from '../../../pages/booking/FindAClass/components/TermDatesModal';
import { DirectionsModal } from '../../../pages/booking/FindAClass/components/DirectionsModal';
import { ParkingModal } from '../../../pages/booking/FindAClass/components/ParkingModal';
import { VENUES_DATA } from '../../../data/findAClassData';

const CampListingView = ({
    listTab,
    setListTab,
    onBook,
    isWaitlistModalOpen,
    setIsWaitlistModalOpen,
}) => {
    const campsRef = useRef(null);
    const [modalType, setModalType] = useState(null); // 'prices' | 'terms' | 'directions' | 'parking'
    const [activeCampVenue, setActiveCampVenue] = useState(null);

    const resolveCampVenue = (camp) => {
        if (!camp) return null;
        const matched = VENUES_DATA.find(
            (v) =>
                String(v.id) === String(camp.id) ||
                String(v.venueId) === String(camp.id) ||
                v.name?.toLowerCase().includes(camp.name?.toLowerCase()) ||
                v.venueName?.toLowerCase().includes(camp.name?.toLowerCase())
        );

        return {
            ...(matched || VENUES_DATA[0]),
            id: matched?.id || camp.id || 'camp-wimbledon',
            venueId: matched?.venueId || matched?.id || 5,
            name: camp.name || matched?.name || 'Wimbledon Camp',
            venueName: camp.name || matched?.venueName || 'Wimbledon Camp',
            address: camp.address || matched?.address || 'Pelham Road, London SW19 1NX',
            postcode: 'SW19 1NX',
            postal_code: 'SW19 1NX',
            hasParking: true,
            isCongested: false,
            parkingNote: 'Free on-site parking is available for all parents and visitors during camp sessions.',
        };
    };

    const handleOpenModal = (type) => (camp) => {
        setActiveCampVenue(resolveCampVenue(camp));
        setModalType(type);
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

            {/* CAMPS NEAR LEO'S CLASS */}
            <div ref={campsRef} className="space-y-4 scroll-mt-6">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <h3 className="text-[22px] font-bold text-[#042C89] leading-tight">
                            Camps near Leo&apos;s class
                        </h3>
                        <p className="text-[14px] text-[#797A88] font-medium">
                            Nearest first · Wimbledon is Leo&apos;s venue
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

                {listTab === 'list' ? (
                    <div className="space-y-5">
                        {camps.map((camp) => (
                            <CampCard
                                key={camp.id}
                                camp={camp}
                                onBook={onBook}
                                onWaitlist={() => setIsWaitlistModalOpen(true)}
                                onOpenPrices={handleOpenModal('prices')}
                                onOpenTermDates={handleOpenModal('terms')}
                                onOpenDirections={handleOpenModal('directions')}
                                onOpenParking={handleOpenModal('parking')}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="rounded-3xl bg-white border border-[#D5DBF0] h-[320px] flex items-center justify-center text-[13px] font-semibold text-[#797A88]">
                        Map view coming soon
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
            <TermDatesModal
                isOpen={modalType === 'terms'}
                onClose={handleCloseModal}
                venue={activeCampVenue}
            />
            <DirectionsModal
                isOpen={modalType === 'directions'}
                onClose={handleCloseModal}
                venue={activeCampVenue}
                userPostcode="SW19 1NX"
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
