import React from 'react';
import BookingProgress from './BookingProgress';
import BookingSidebar from './BookingSidebar';
import StepWhoIsComing from './steps/StepWhoIsComing';
import StepUniform from './steps/StepUniform';
import StepCheckAndPay from './steps/StepCheckAndPay';

const CampBookingView = ({
    bookingStep,
    setBookingStep,
    onPrevStep,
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
    onApplyDiscount,
    uniformPrice,
    uniformProduct,
    isUniformLoading,
    totalToday,
    onConfirmPayment,
    isSubmitting,
}) => (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-fadeIn">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_360px] gap-8 xl:gap-12 items-start">
            {/* LEFT COLUMN: Progress & Current Step */}
            <div className="space-y-6">
                <BookingProgress bookingStep={bookingStep} onPrevStep={onPrevStep} />

                {bookingStep === 1 && (
                    <StepWhoIsComing
                        selectedChild={selectedChild}
                        setSelectedChild={setSelectedChild}
                        onContinue={() => setBookingStep(2)}
                        onBack={onPrevStep}
                    />
                )}

                {bookingStep === 2 && (
                    <StepUniform
                        uniformChoice={uniformChoice}
                        setUniformChoice={setUniformChoice}
                        uniformSize={uniformSize}
                        setUniformSize={setUniformSize}
                        deliveryAddress={deliveryAddress}
                        setDeliveryAddress={setDeliveryAddress}
                        selectedChild={selectedChild}
                        uniformProduct={uniformProduct}
                        isUniformLoading={isUniformLoading}
                        onContinue={() => setBookingStep(3)}
                        onBack={onPrevStep}
                    />
                )}

                {bookingStep === 3 && (
                    <StepCheckAndPay
                        uniformChoice={uniformChoice}
                        uniformPrice={uniformPrice}
                        uniformProduct={uniformProduct}
                        uniformSize={uniformSize}
                        deliveryAddress={deliveryAddress}
                        paymentData={paymentData}
                        setPaymentData={setPaymentData}
                        totalToday={totalToday}
                        discountCode={discountCode}
                        setDiscountCode={setDiscountCode}
                        onApplyDiscount={onApplyDiscount}
                        agreedTerms={agreedTerms}
                        setAgreedTerms={setAgreedTerms}
                        photoConsent={photoConsent}
                        setPhotoConsent={setPhotoConsent}
                        selectedCamp={selectedCamp}
                        selectedChild={selectedChild}
                        onConfirmPayment={onConfirmPayment}
                        onBack={onPrevStep}
                        isSubmitting={isSubmitting}
                    />
                )}
            </div>

            {/* RIGHT COLUMN: Camp Summary Sidebar */}
            <div className="hidden lg:block pt-0">
                <BookingSidebar
                    bookingStep={bookingStep}
                    selectedChild={selectedChild}
                    uniformChoice={uniformChoice}
                    uniformSize={uniformSize}
                    uniformPrice={uniformPrice}
                    uniformProduct={uniformProduct}
                    totalToday={totalToday}
                    selectedCamp={selectedCamp}
                    campDetails={campDetails}
                />
            </div>
        </div>
    </div>
);

export default CampBookingView;
