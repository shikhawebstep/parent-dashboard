import React from 'react';
import useCampBooking from '../../components/holiday-camps/hooks/useCampBooking';
import CampListingView from '../../components/holiday-camps/listing/CampListingView';
import CampBookingView from '../../components/holiday-camps/booking/CampBookingView';
import CampBookedView from '../../components/holiday-camps/confirmation/CampBookedView';

const HolidayCamps = () => {
    const {
        viewMode,
        bookingStep,
        setBookingStep,
        listTab,
        setListTab,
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
        isWaitlistModalOpen,
        setIsWaitlistModalOpen,
        isSubmitting,
        uniformProduct,
        isUniformLoading,
        uniformPrice,
        totalToday,
        handleStartBooking,
        handleConfirmPayment,
        handlePrevStep,
        handleApplyDiscount,
    } = useCampBooking();

    // Print uniform product from API: {{HOST}}/api/parent/holiday/uniform-product
    React.useEffect(() => {
        if (uniformProduct) {
            console.log('[HolidayCamps] Uniform product from /api/parent/holiday/uniform-product:', uniformProduct);
        }
    }, [uniformProduct]);
    console.log('[HolidayCamps] Uniform product:', uniformProduct);

    // ─────────────────────────────────────────────────────────────
    // RENDER: BOOKED CONFIRMATION (Screen 23)
    // ─────────────────────────────────────────────────────────────
    if (viewMode === 'booked') {
        return <CampBookedView selectedChild={selectedChild} selectedCamp={selectedCamp} campDetails={campDetails} />;
    }

    // ─────────────────────────────────────────────────────────────
    // RENDER: BOOKING STEPPER (Screens 20, 21, 22)
    // ─────────────────────────────────────────────────────────────
    if (viewMode === 'booking') {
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
    }

    // ─────────────────────────────────────────────────────────────
    // RENDER: HOLIDAY CAMPS LISTING (Screen 19)
    // ─────────────────────────────────────────────────────────────
    return (
        <CampListingView
            listTab={listTab}
            setListTab={setListTab}
            onBook={handleStartBooking}
            isWaitlistModalOpen={isWaitlistModalOpen}
            setIsWaitlistModalOpen={setIsWaitlistModalOpen}
        />
    );
};

export default HolidayCamps;
