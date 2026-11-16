import React from 'react';
import { Tag, List, ArrowLeft, ArrowRight, Check, CreditCard, ShieldCheck, MapPin, Clock } from 'lucide-react';
import Loader from '../../../Loader';
import { showSuccess } from '../../../../../utils/swalHelper';

const StepCheckAndPay = ({
    uniformChoice = 'existing',
    uniformPrice = 0.0,
    uniformSize = 'M',
    deliveryAddress = {},
    paymentData = {},
    setPaymentData,
    totalToday = 79.0,
    discountCode = '',
    setDiscountCode,
    onApplyDiscount,
    appliedDiscount = null,
    isDiscountLoading = false,
    discountAmount = 0,
    agreedTerms = true,
    setAgreedTerms,
    photoConsent = false,
    setPhotoConsent,
    selectedChild = '',
    selectedCamp,
    onConfirmPayment,
    onBack,
    isSubmitting = false,
}) => {
    const childName = (typeof selectedChild === 'string' && selectedChild) || selectedChild?.firstName || 'your child';

    const handlePaymentChange = (field, value) => {
        if (!setPaymentData) return;
        setPaymentData((prev) => ({
            ...(prev || {}),
            [field]: value,
        }));
    };

    // Format card number with spaces (16 digits)
    const handleCardNumberChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
        const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
        handlePaymentChange('cardNumber', formatted);
    };

    // Format expiry date as MM / YY
    const handleExpiryChange = (e) => {
        let raw = e.target.value.replace(/\D/g, '').slice(0, 4);
        if (raw.length > 2) {
            raw = `${raw.slice(0, 2)} / ${raw.slice(2)}`;
        }
        handlePaymentChange('expiryDate', raw);
    };

    // CVC digits
    const handleCvcChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
        handlePaymentChange('securityCode', raw);
    };

    return (
        <div className="pt-2 sm:pt-6">
            {/* Camp Pill Chip */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F4FC] text-[#042C89] text-[11px] sm:text-[12px] font-bold mb-3 sm:mb-4">
                <MapPin size={12} className="shrink-0 text-[#00A6E3]" />
                <span>Easter camp · Wimbledon · 6–9 Apr</span>
            </div>

            {/* Heading */}
            <div>
                <h1 className="text-[26px] sm:text-[36px] font-recline font-bold text-[#042C89] leading-tight block">
                    Check and
                </h1>
                <div className="text-[30px] sm:text-[44px] font-gasoek font-normal text-[#00D084] highlight-line leading-none block mt-0.5 sm:mt-1">
                    pay today.
                </div>
            </div>

            {/* Camp Details Navy Card (Mobile only) */}
            <div className="lg:hidden bg-[#042C89] text-white rounded-2xl p-4 space-y-2 mt-4 mb-4 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-[#FFDE14] tracking-wider">
                        {selectedCamp?.category || 'EASTER SKILLS ACCELERATOR'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FFDE14] text-[#042C89] text-[10px] font-bold">
                        {selectedCamp?.distance || '0.5 mi'}
                    </span>
                </div>
                <h4 className="text-[16px] font-bold leading-tight">
                    {selectedCamp?.venueName || selectedCamp?.name || 'Wimbledon'} · {selectedCamp?.days || 'Mon 6 – Thu 9 Apr'}
                </h4>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#C9D3F0]">
                    <div className="flex items-center gap-1">
                        <Clock size={12} className="text-[#00A6E3]" />
                        <span>{selectedCamp?.time || '10:00am – 2:00pm'} · {selectedCamp?.totalDays || 4} days</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <span>{childName} · 4–7 years · Mini Samba</span>
                    </div>
                </div>
            </div>

            {/* To pay today Card */}
            <div className="bg-white rounded-2xl sm:rounded-[28px] border border-[#042C89]/10 p-4 sm:p-7 shadow-xs mt-4 sm:mt-6 mb-4 sm:mb-5">
                <h4 className="text-[15px] sm:text-[16px] font-bold text-[#042C89] mb-3 sm:mb-4">
                    To pay today
                </h4>

                <div className="space-y-3 text-xs sm:text-[14px]">
                    <div className="flex justify-between items-center text-[#34353B]">
                        <span className="font-normal">
                            {selectedCamp?.category || 'Holiday camp'} · {childName} ({selectedCamp?.totalDays || 4} days)
                        </span>
                        <span className="font-bold text-[#042C89]">
                            £{(selectedCamp?.price != null ? Number(selectedCamp.price) : 35).toFixed(2)}
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-[#34353B]">
                        <span className="font-normal">
                            Uniform: {uniformChoice === 'new' ? `added (size ${uniformSize})` : 'has own kit'}
                        </span>
                        <span className="font-bold text-[#042C89]">
                            £{uniformPrice.toFixed(2)}
                        </span>
                    </div>
                    <div className="flex justify-between items-center text-[#34353B]">
                        <span className="font-normal">Member camp credit</span>
                        <span className="font-bold text-[#00D084]">–£20.00</span>
                    </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#E4E9F4] flex justify-between items-baseline">
                    <div>
                        <span className="text-[18px] font-bold text-[#042C89] block">
                            Total today
                        </span>
                        <span className="block text-[12px] text-[#797A88] font-normal mt-0.5">
                            Credit applied automatically.
                        </span>
                    </div>
                    <span className="text-[22px] font-bold text-[#042C89]">
                        £{totalToday.toFixed(2)}
                    </span>
                </div>
            </div>

            {/* Discount code section */}
            <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-12 px-4 rounded-2xl border border-[#D9DEEF] bg-white flex items-center gap-2.5 focus-within:border-[#042C89] transition">
                    <Tag size={15} className="text-[#797A88] shrink-0" />
                    <input
                        type="text"
                        placeholder="Discount code"
                        value={discountCode}
                        onChange={(e) => setDiscountCode(e.target.value)}
                        className="w-full text-xs sm:text-[15px] font-medium text-[#042C89] placeholder:text-[#797A88] outline-none bg-transparent"
                    />
                </div>
                <button
                    type="button"
                    onClick={onApplyDiscount}
                    className="h-12 px-8 rounded-2xl bg-[#E8F4FC] hover:bg-[#d8ecf9] text-[#042C89] text-[15px] font-bold transition cursor-pointer"
                >
                    Apply
                </button>
            </div>

            {/* Payment Details Card (Card input fields) */}
            <div className="bg-white rounded-[28px] border border-[#042C89]/10 p-6 sm:p-7 shadow-xs mb-5 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#E8F4FC] flex items-center justify-center shrink-0">
                            <CreditCard size={18} className="text-[#042C89]" />
                        </div>
                        <div>
                            <h4 className="text-[16px] font-bold text-[#042C89] leading-tight">
                                Card payment details
                            </h4>
                            <p className="text-[12px] text-[#797A88] font-medium mt-0.5">
                                Enter your debit or credit card details
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#00A368] bg-[#E6FAF2] px-3 py-1 rounded-full">
                        <ShieldCheck size={14} />
                        <span>Secure</span>
                    </div>
                </div>

                <div className="space-y-3 pt-2">
                    {/* Name on card */}
                    <div>
                        <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                            Name on card *
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. John Doe"
                            value={paymentData?.nameOnCard || ''}
                            onChange={(e) => handlePaymentChange('nameOnCard', e.target.value)}
                            className="w-full h-11 px-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                        />
                    </div>

                    {/* Card number */}
                    <div>
                        <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                            Card number *
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="1234 5678 9012 3456"
                                maxLength={19}
                                value={paymentData?.cardNumber || ''}
                                onChange={handleCardNumberChange}
                                className="w-full h-11 px-3.5 pr-10 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition tracking-wider font-mono"
                            />
                            <CreditCard size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#797A88] pointer-events-none" />
                        </div>
                    </div>

                    {/* Expiry & CVC */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                Expiry (MM / YY) *
                            </label>
                            <input
                                type="text"
                                placeholder="MM / YY"
                                maxLength={7}
                                value={paymentData?.expiryDate || ''}
                                onChange={handleExpiryChange}
                                className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] text-center outline-none focus:border-[#042C89] focus:bg-white transition"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                CVC / CVV *
                            </label>
                            <input
                                type="password"
                                placeholder="CVC"
                                maxLength={4}
                                value={paymentData?.securityCode || ''}
                                onChange={handleCvcChange}
                                className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] text-center outline-none focus:border-[#042C89] focus:bg-white transition"
                            />
                        </div>
                    </div>

                    {/* Billing address line 1 */}
                    <div>
                        <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                            Billing Address Line 1 *
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. 10 High Street"
                            value={paymentData?.line1 || ''}
                            onChange={(e) => handlePaymentChange('line1', e.target.value)}
                            className="w-full h-11 px-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                        />
                    </div>

                    {/* City & Postcode */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                Town / City *
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. London"
                                value={paymentData?.city || ''}
                                onChange={(e) => handlePaymentChange('city', e.target.value)}
                                className="w-full h-11 px-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                Postcode *
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. SW19 1NX"
                                value={paymentData?.postcode || ''}
                                onChange={(e) => handlePaymentChange('postcode', e.target.value.toUpperCase())}
                                className="w-full h-11 px-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] uppercase outline-none focus:border-[#042C89] focus:bg-white transition"
                            />
                        </div>
                    </div>

                    {uniformChoice === 'new' && (deliveryAddress?.street || deliveryAddress?.postcode) && (
                        <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#E2E8F0] text-[12px] text-[#797A88]">
                            <span className="font-bold text-[#042C89]">Kit Delivery to: </span>
                            {[deliveryAddress.buildingNumber, deliveryAddress.street, deliveryAddress.city, deliveryAddress.postcode].filter(Boolean).join(', ')}
                            <span className="font-bold text-[#042C89]"> · Size: {uniformSize}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Camp terms Card */}
            <div className="bg-white rounded-3xl border border-[#D9DEEF] p-6 sm:p-7 shadow-xs mb-5">
                <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-[#E8F4FC] flex items-center justify-center shrink-0">
                        <List size={16} strokeWidth={3} className="text-[#042C89]" />
                    </div>
                    <div>
                        <h4 className="text-[16px] font-bold text-[#042C89] leading-tight">
                            Camp terms
                        </h4>
                        <p className="text-[13px] text-[#797A88] font-medium mt-0.5">
                            Please read before you pay
                        </p>
                    </div>
                </div>

                <div className="border-t border-b border-[#D9DEEF] mt-4 divide-y divide-[#D9DEEF] text-xs sm:text-[14px]">
                    <div className="py-4 flex items-center">
                        <span className="font-bold text-[#042C89] w-28 shrink-0">Booking</span>
                        <span className="text-[#797A88] font-medium">Full 4-day camp, paid today</span>
                    </div>
                    <div className="py-4 flex items-center">
                        <span className="font-bold text-[#042C89] w-28 shrink-0">Cancelling</span>
                        <span className="text-[#797A88] font-medium">Free up to 14 days before the camp</span>
                    </div>
                    <div className="py-4 flex items-center">
                        <span className="font-bold text-[#042C89] w-28 shrink-0">After that</span>
                        <span className="text-[#797A88] font-medium">Camp credit, no refund</span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => showSuccess('Camp Terms', 'Full terms and conditions documentation.')}
                    className="w-full h-12 rounded-2xl bg-[#E8F4FC] hover:bg-[#d8ecf9] text-[#042C89] text-[14px] font-bold flex items-center justify-center gap-2 mt-5 transition cursor-pointer"
                >
                    <List size={15} strokeWidth={2.5} />
                    <span>Read the full camp terms</span>
                </button>
            </div>

            {/* Consent Checkboxes */}
            <div className="space-y-3 pt-1">
                <div
                    onClick={() => setAgreedTerms(!agreedTerms)}
                    className="flex items-center gap-3 cursor-pointer select-none"
                >
                    <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                            agreedTerms
                                ? 'bg-[#00D084] text-white'
                                : 'border-2 border-[#D0D9EC] bg-white'
                        }`}
                    >
                        {agreedTerms && <Check size={14} strokeWidth={3} />}
                    </div>
                    <span className="text-[14px] font-bold text-[#042C89]">
                        I agree to the{' '}
                        <span
                            onClick={(e) => {
                                e.stopPropagation();
                                showSuccess('Camp Terms', 'Full terms and conditions documentation.');
                            }}
                            className="text-[#00A6E3] underline cursor-pointer"
                        >
                            Camp Terms and Conditions
                        </span>
                    </span>
                </div>

                <div
                    onClick={() => setPhotoConsent(!photoConsent)}
                    className="flex items-center gap-3 cursor-pointer select-none"
                >
                    <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                            photoConsent
                                ? 'bg-[#00D084] text-white'
                                : 'border-2 border-[#D0D9EC] bg-white'
                        }`}
                    >
                        {photoConsent && <Check size={14} strokeWidth={3} />}
                    </div>
                    <span className="text-[14px] font-bold text-[#042C89]">
                        I&apos;m happy for {childName} to appear in Samba photos and videos (optional)
                    </span>
                </div>
            </div>

            {/* Footer actions */}
            <div className="border-t border-[#E4E9F4] pt-5 sm:pt-6 mt-4 sm:mt-5 flex items-center justify-between gap-4">
                <button
                    type="button"
                    onClick={onBack}
                    className="hidden sm:inline-flex items-center gap-2 text-sm font-bold text-[#042C89] hover:underline cursor-pointer"
                >
                    <ArrowLeft size={16} strokeWidth={2.5} />
                    <span>Back</span>
                </button>

                <div className="w-full sm:w-auto flex flex-col items-center">
                    <button
                        type="button"
                        onClick={onConfirmPayment}
                        disabled={!agreedTerms || isSubmitting}
                        className="w-full sm:w-[320px] min-h-[48px] sm:min-h-[56px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#00D084] hover:bg-[#00be78] disabled:opacity-50 text-white text-[15px] sm:text-[16px] font-bold transition-all shadow-xs cursor-pointer"
                    >
                        <span>{isSubmitting ? 'Processing booking...' : `Pay £${totalToday.toFixed(2)} by card`}</span>
                        {isSubmitting ? (
                            <Loader inline size="w-4 h-4" />
                        ) : (
                            <ArrowRight size={16} strokeWidth={2.5} />
                        )}
                    </button>
                    <span className="text-[11px] text-[#797A88] font-medium mt-2">
                        Secure payment saved by Stripe
                    </span>
                </div>
            </div>
        </div>
    );
};

export default StepCheckAndPay;
