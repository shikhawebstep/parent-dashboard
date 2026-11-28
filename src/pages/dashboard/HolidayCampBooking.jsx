import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useCampBooking from '../../components/holiday-camps/hooks/useCampBooking';
import CampBookingView from '../../components/holiday-camps/booking/CampBookingView';
import CampBookedView from '../../components/holiday-camps/confirmation/CampBookedView';
import Loader from '../../components/Loader';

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
        uniformSize,
        setUniformSize,
        deliveryAddress,
        setDeliveryAddress,
        paymentData,
        setPaymentData,
        agreedTerms,
        setAgreedTerms,
        photoConsent,
        setPhotoConsent,
        discountCode,
        setDiscountCode,
        isSubmitting,
        draftLoading,
        draftError,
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
        if (!selectedCamp && !isBookedRoute && !draftLoading && !draftError) {
            const timer = setTimeout(() => {
                navigate('/holiday-camps', { replace: true });
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [selectedCamp, isBookedRoute, draftLoading, draftError, navigate]);

    if (draftLoading) {
        return <Loader />;
    }

    if (draftError) {
        return (
            <div className="p-6 max-w-xl mx-auto my-12 bg-white rounded-3xl border border-[#E2E8F0] text-center space-y-4">
                <h2 className="text-xl font-bold text-[#042C89]">
                    {draftError.type === 'expired' ? 'Booking Session Expired' : 'Unable to Load Booking'}
                </h2>
                <p className="text-sm text-[#64748B]">{draftError.message}</p>
                <div className="flex justify-center gap-3 pt-2">
                    <button
                        type="button"
                        onClick={() => navigate('/holiday-camps')}
                        className="px-6 py-2.5 rounded-full bg-[#042C89] text-white text-sm font-bold cursor-pointer"
                    >
                        Browse Holiday Camps
                    </button>
                </div>
            </div>
        );
    }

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
            uniformSize={uniformSize}
            setUniformSize={setUniformSize}
            deliveryAddress={deliveryAddress}
            setDeliveryAddress={setDeliveryAddress}
            paymentData={paymentData}
            setPaymentData={setPaymentData}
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
