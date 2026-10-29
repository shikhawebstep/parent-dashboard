import { useState } from 'react';
import { BASE_CAMP_PRICE, UNIFORM_PRICE, MEMBER_CREDIT } from '../constants/campData';
import { showSuccess } from '../../../../utils/swalHelper';

export const useCampBooking = () => {
    // Modes: 'listing' | 'booking' | 'booked'
    const [viewMode, setViewMode] = useState('listing');
    const [bookingStep, setBookingStep] = useState(1); // 1: Who's coming, 2: Uniform, 3: Check & pay
    const [listTab, setListTab] = useState('list'); // 'list' | 'map'

    // Booking state
    const [selectedChild, setSelectedChild] = useState('Leo');
    const [uniformChoice, setUniformChoice] = useState('existing'); // 'existing' | 'new'
    const [agreedTerms, setAgreedTerms] = useState(true);
    const [photoConsent, setPhotoConsent] = useState(false);
    const [discountCode, setDiscountCode] = useState('');
    const [isWaitlistModalOpen, setIsWaitlistModalOpen] = useState(false);

    // Pricing
    const basePrice = BASE_CAMP_PRICE;
    const uniformPrice = uniformChoice === 'new' ? UNIFORM_PRICE : 0.0;
    const memberCredit = MEMBER_CREDIT;
    const totalToday = basePrice + uniformPrice - memberCredit;

    const handleStartBooking = () => {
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
