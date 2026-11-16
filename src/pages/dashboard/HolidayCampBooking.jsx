import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useCampBooking from '../../components/holiday-camps/hooks/useCampBooking';
import CampBookingView from '../../components/holiday-camps/booking/CampBookingView';
import CampBookedView from '../../components/holiday-camps/confirmation/CampBookedView';

const HolidayCampBooking = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const isBookedRoute = location.pathname.includes('/booked');

    const {
        viewMode,
        bookingStep,
        setBookingStep,
        selectedCamp,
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
        isSubmitting,
        uniformProduct,
        isUniformLoading,
        uniformPrice,
        totalToday,
        handleConfirmPayment,
        handlePrevStep,
        handleApplyDiscount,
    } = useCampBooking();

    // If on /booking route with no camp selected and none in session storage, return to listing
    useEffect(() => {
        if (!selectedCamp && !isBookedRoute) {
            const timer = setTimeout(() => {
                navigate('/holiday-camps', { replace: true });
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [selectedCamp, isBookedRoute, navigate]);

    // ─────────────────────────────────────────────────────────────
    // RENDER: BOOKED CONFIRMATION (Screen 23)
    // ─────────────────────────────────────────────────────────────
    if (isBookedRoute || viewMode === 'booked') {
        return <CampBookedView selectedChild={selectedChild} selectedCamp={selectedCamp} campDetails={campDetails} />;
    }

    // ─────────────────────────────────────────────────────────────
    // RENDER: BOOKING STEPPER (Screens 20, 21, 22)
    // ─────────────────────────────────────────────────────────────
    return (
        <CampBookingView
            bookingStep={bookingStep}
            setBookingStep={setBookingStep}
            onPrevStep={handlePrevStep}
            selectedCamp={selectedCamp}
            campDetails={campDetails}
            selectedChild={selectedChild}
            setSelectedChild={setSelectedChild}
            uniformChoice={uniformChoice}
            setUniformChoice={setUniformChoice}
            agreedTerms={agreedTerms}
            setAgreedTerms={setAgreedTerms}
            photoConsent={photoConsent}
            setPhotoConsent={setPhotoConsent}
            discountCode={discountCode}
            setDiscountCode={setDiscountCode}
            onApplyDiscount={handleApplyDiscount}
            uniformProduct={uniformProduct}
            isUniformLoading={isUniformLoading}
            uniformPrice={uniformPrice}
            totalToday={totalToday}
            onConfirmPayment={handleConfirmPayment}
            isSubmitting={isSubmitting}
        />
    );
};

export default HolidayCampBooking;
