import { useState } from 'react';
import { BASE_CAMP_PRICE, UNIFORM_PRICE, MEMBER_CREDIT } from '../constants/campData';
import { showSuccess } from '../../../../utils/swalHelper';
import { fetchHolidayCampById } from '../../../services/venueService';

export const useCampBooking = () => {
    // Modes: 'listing' | 'booking' | 'booked'
    const [viewMode, setViewMode] = useState('listing');
    const [bookingStep, setBookingStep] = useState(1); // 1: Who's coming, 2: Uniform, 3: Check & pay
    const [listTab, setListTab] = useState('list'); // 'list' | 'map'

    // Selected Camp & Details from API: GET /api/parent/holiday/find-a-camp/:id
    const [selectedCamp, setSelectedCamp] = useState(null);
    const [campDetails, setCampDetails] = useState(null);

    // Booking state
    const [selectedChild, setSelectedChild] = useState('');
    const [uniformChoice, setUniformChoice] = useState('existing'); // 'existing' | 'new'
    const [agreedTerms, setAgreedTerms] = useState(true);
    const [photoConsent, setPhotoConsent] = useState(false);
    const [discountCode, setDiscountCode] = useState('');
    const [isWaitlistModalOpen, setIsWaitlistModalOpen] = useState(false);

    // Pricing
    const basePrice = selectedCamp?.price != null ? Number(selectedCamp.price) : BASE_CAMP_PRICE;
    const uniformPrice = uniformChoice === 'new' ? UNIFORM_PRICE : 0.0;
    const memberCredit = MEMBER_CREDIT;
    const totalToday = Math.max(0, basePrice + uniformPrice - memberCredit);

    const handleStartBooking = async (camp, group) => {
        if (camp) {
            const selectedClass = group || camp.groups?.[0] || null;
            const updatedCamp = {
                ...camp,
                selectedGroup: selectedClass,
                classId: selectedClass?.id || selectedClass?.classId,
                className: selectedClass?.label,
                groupAge: selectedClass?.age,
                time: selectedClass?.time || camp.time,
                price: camp.price != null ? Number(camp.price) : BASE_CAMP_PRICE,
            };
            setSelectedCamp(updatedCamp);
            const campId = camp.venueId || camp.id;
            if (campId) {
                try {
                    const details = await fetchHolidayCampById(campId);
                    if (details) {
                        setCampDetails(details);
                    }
                } catch (err) {
                    console.warn(`Could not load details for camp ${campId}:`, err);
                }
            }
        }
        setBookingStep(1);
        setViewMode('booking');
    };

    const handleConfirmPayment = () => {
        setViewMode('booked');
    };

    const handlePrevStep = () => {
        if (bookingStep > 1) {
            setBookingStep(bookingStep - 1);
        } else {
            setViewMode('listing');
        }
    };

    const handleApplyDiscount = () => {
        showSuccess('Promo applied', 'Discount code verified.');
    };

    return {
        viewMode,
        setViewMode,
        bookingStep,
        setBookingStep,
        listTab,
        setListTab,
        selectedCamp,
        setSelectedCamp,
        campDetails,
        selectedChild,
        setSelectedChild,
        uniformChoice,
        setUniformChoice,
        agreedTerms,
        setAgreedTerms,
        photoConsent,
        setPhotoConsent,
        discountCode,
        setDiscountCode,
        isWaitlistModalOpen,
        setIsWaitlistModalOpen,
        basePrice,
        uniformPrice,
        memberCredit,
        totalToday,
        handleStartBooking,
        handleConfirmPayment,
        handlePrevStep,
        handleApplyDiscount,
    };
};

export default useCampBooking;
