import React from 'react';
import { Tag, List, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import Loader from '../../../Loader';
import { showSuccess } from '../../../../../utils/swalHelper';

const StepCheckAndPay = ({
    uniformChoice = 'existing',
    uniformPrice = 0.0,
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

    return (
    <div className="pt-10">
        {/* Heading */}
        <div>
            <h1 className="text-[34px] sm:text-[36px] font-recline font-bold text-[#042C89] leading-[0.7] block">
                Check and
            </h1>
            <div className="text-[38px] sm:text-[44px] font-gasoek font-normal text-[#00D084] highlight-line leading-none block mt-1">
                pay today.
            </div>
        </div>

        {/* To pay today Card */}
        <div className="bg-white rounded-[28px] border border-[#042C89]/10 p-6 sm:p-7 shadow-xs mt-6 mb-5">
            <h4 className="text-[16px] font-bold text-[#042C89] mb-4">
                To pay today
            </h4>

            <div className="space-y-3 text-xs sm:text-[14px]">
                <div className="flex justify-between items-center text-[#34353B]">
                    <span className="font-normal">{selectedCamp?.category || 'Holiday camp'} · {childName} ({selectedCamp?.totalDays || 4} days)</span>
                    <span className="font-bold text-[#042C89]">£{(selectedCamp?.price != null ? Number(selectedCamp.price) : 35).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-[#34353B]">
                    <span className="font-normal">
                        Uniform: {uniformChoice === 'new' ? 'added' : 'has own kit'}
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
        <div className="border-t border-[#E4E9F4] pt-6 mt-3 flex items-start justify-between gap-4">
            <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#042C89] hover:underline cursor-pointer pt-3"
            >
                <ArrowLeft size={16} strokeWidth={2.5} />
                <span>Back</span>
            </button>

            <div className="flex flex-col items-center">
                <button
                    type="button"
                    onClick={onConfirmPayment}
                    disabled={!agreedTerms || isSubmitting}
                    className="w-[320px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#00D084] hover:bg-[#00be78] disabled:opacity-50 text-[#042C89] text-[15px] font-bold transition-all shadow-xs cursor-pointer"
                >
                    <span>{isSubmitting ? 'Processing booking...' : `Pay £${totalToday.toFixed(2)} by card`}</span>
                    {isSubmitting ? (
                        <Loader inline size="w-4 h-4" />
                    ) : (
                        <ArrowRight size={16} strokeWidth={2.5} />
                    )}
                </button>
                <span className="text-[11px] text-[#797A88] font-medium mt-2">
                    Secure card payment by Stripe
                </span>
            </div>
        </div>
    </div>
    );
};

export default StepCheckAndPay;
