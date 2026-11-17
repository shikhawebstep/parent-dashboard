import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Tag, List, BookOpen, Check, Sparkles } from 'lucide-react';
import { TermsModal } from './TermsModal';
import { PaymentModal } from './PaymentModal';
import { ChildAvatar } from './ChildAvatar';
import { applyMembershipDiscount } from '../../../services/venueService';

const YELLOW_SPLASH = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class/yellow.png';

// Fixed delivery fee, same for any number of children (£0 for transfers)
const DELIVERY_FEE = 3.99;

// true  = API `price` is the amount charged every month (same as Step 2, Step 3 and sidebar)
// false = API `price` is the total for the whole plan (monthly = price / duration)
const PRICE_IS_MONTHLY = true;

// Resolves clean API base URL for open endpoints
const rawBaseUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || 'https://api.grabbite.com/';
const API_BASE = rawBaseUrl.replace(/\/+$/, '');

// Extracts discount amount supporting both flat values and percentage discounts
const getDiscountFromResponse = (data, totalStarterPack = 0) => {
  if (!data) return 0;
  // 1. Direct discount properties
  const direct = data.discount ?? data.data?.discount ?? data.discountAmount ?? data.data?.discountAmount;
  if (direct != null && !Number.isNaN(Number(direct)) && Number(direct) > 0) {
    return Number(direct);
  }
  // 2. Type based (e.g. percentage or fixed value in data)
  const d = data.data || data;
  if (d?.type === 'percentage' && d?.value != null) {
    const pct = Number(d.value);
    if (!Number.isNaN(pct) && pct > 0) {
      return (Number(totalStarterPack) * pct) / 100;
    }
  }
  if (d?.finalPrice != null && Number(d.finalPrice) > 0) {
    return Math.max(0, Number(totalStarterPack) - Number(d.finalPrice));
  }
  if (d?.value != null && !Number.isNaN(Number(d.value)) && Number(d.value) > 0) {
    return Number(d.value);
  }
  return 0;
};

export function Step7CheckAndPay({
  selectedPlan,
  selectedDate,
  childrenData = [],
  paymentBreakdown = null,
  deliveryAddress = {},
  isTrialOffer = false,
  isTransfer = false,
  kitsData = [],
  onBack,
  onFinalSubmit,
  onTotalChange,
  isSubmitting = false
}) {
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [discountCode, setDiscountCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0); // starter pack discount only
  const [appliedCode, setAppliedCode] = useState('');
  const [appliedDiscountId, setAppliedDiscountId] = useState(null);
  const [discountMessage, setDiscountMessage] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [mediaConsent, setMediaConsent] = useState(false);

  const totalChildren = childrenData.length || 1;
  const primaryChild = childrenData?.[0] || {};
  const childName = primaryChild.firstName || 'your child';
  const planDuration = Number(selectedPlan?.duration) || 12;
  const joiningFee = Number(selectedPlan?.joiningFee ?? selectedPlan?.raw?.joiningFee) || 0;

  // Monthly Direct Debit. The API price is already for the whole plan
  // (all students on that plan), so it is NOT multiplied by the number of children.
  const planTotalPrice = Number(
    selectedPlan?.totalPrice ?? selectedPlan?.raw?.price ?? selectedPlan?.price ?? 0
  );
  const baseMonthlyPrice = PRICE_IS_MONTHLY
    ? planTotalPrice
    : planDuration
    ? planTotalPrice / planDuration
    : 0;
  const totalMonthlyDirectDebit = baseMonthlyPrice.toFixed(2);

  // Dynamic pro-rata session calculations
  const startMonthName = paymentBreakdown?.monthName || selectedDate?.monthFull || 'NA';
  const sessionsCount = Number(paymentBreakdown?.sessionsLeft) || 0;
  const pricePerSession = Number(
    paymentBreakdown?.singlePerSession ||
    paymentBreakdown?.perSession ||
    (selectedPlan?.priceLesson ? Number(selectedPlan.priceLesson) : 0)
  );
  // Pro-rata for all children, never more than one full month of the plan
  const sessionsTotal =
    Number(paymentBreakdown?.proratedAmount || paymentBreakdown?.proRataAmount) ||
    Math.min(sessionsCount * pricePerSession * totalChildren, baseMonthlyPrice || Infinity);

  // Starter pack calculation
  const baseStarterPrice = 89.99;
  // 24-hour trial offer discount: 50% off starter pack for one child
  const trialDiscount = isTrialOffer && !isTransfer ? Number((baseStarterPrice * 0.5).toFixed(2)) : 0.0;
  const starterPackBaseTotal = isTransfer ? 0.0 : Number((baseStarterPrice * totalChildren).toFixed(2));

  // Promo discount applies to remaining starter pack after trial discount
  const remainingStarterPack = Math.max(0, starterPackBaseTotal - trialDiscount);
  const promoDiscount = Math.min(appliedDiscount, remainingStarterPack);
  const totalStarterDiscount = trialDiscount + promoDiscount;
  const starterPackNet = Math.max(0, starterPackBaseTotal - totalStarterDiscount);

  // Delivery fee: fixed £3.99 for any number of children; £0 for transfers
  const deliveryFee = isTransfer ? 0.0 : DELIVERY_FEE;

  // Next direct debit date
  const nextDebitDate = paymentBreakdown?.nextMonthDirectDebit || 'NA';

  // Total Today calculation: card payment today collects only the starter pack and delivery.
  // Pro-rata sessions are paid on the next screen via Direct Debit.
  const totalTodayNum = Math.max(0, starterPackNet + deliveryFee);
  const totalTodayFormatted = totalTodayNum.toFixed(2);

  // Sync calculated total today with parent/sidebar (including promo codes)
  useEffect(() => {
    if (typeof onTotalChange === 'function') {
      onTotalChange(totalTodayFormatted);
    }
  }, [totalTodayFormatted, onTotalChange]);

  // Reset any applied discount if the number of children / trial / transfer changes
  useEffect(() => {
    setAppliedDiscount(0);
    setAppliedCode('');
    setAppliedDiscountId(null);
    setDiscountMessage('');
  }, [totalChildren, isTrialOffer, isTransfer]);

  const handleApplyDiscount = async () => {
    const code = discountCode.trim();
    if (!code || isApplying) return;

    if (remainingStarterPack <= 0) {
      setAppliedDiscount(0);
      setAppliedCode('');
      setDiscountMessage('No starter pack charge to apply a code on.');
      return;
    }

    setIsApplying(true);
    setDiscountMessage('');

    try {
      let data = null;
      try {
        data = await applyMembershipDiscount({
          starterPack: Number(remainingStarterPack.toFixed(2)),
          code,
        });
      } catch (helperErr) {
        // Fallback: direct call to correct API endpoint
        const res = await fetch(`${API_BASE}/api/open/discount/apply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            starterPack: Number(remainingStarterPack.toFixed(2)),
            code,
          }),
        });
        data = await res.json().catch(() => ({}));
        if (!res.ok || data?.status === false) {
          throw new Error(data?.message || data?.error || helperErr?.message || 'Invalid discount code.');
        }
      }

      const discountVal = getDiscountFromResponse(data, remainingStarterPack);

      if (!(discountVal > 0)) {
        setAppliedDiscount(0);
        setAppliedCode('');
        setAppliedDiscountId(null);
        setDiscountMessage(data?.message || data?.error || 'Invalid discount code.');
        return;
      }

      const discId =
        data?.data?.id ??
        data?.id ??
        data?.data?.discountId ??
        data?.discountId ??
        data?.data?.discount_id ??
        data?.discount_id ??
        null;

      const effective = Math.min(discountVal, remainingStarterPack);
      setAppliedDiscount(effective);
      setAppliedCode(code.toUpperCase());
      setAppliedDiscountId(discId);
      setDiscountMessage(`Code applied! £${effective.toFixed(2)} off the starter pack.`);
    } catch (err) {
      console.error('Error applying discount code:', err);
      setAppliedDiscount(0);
      setAppliedCode('');
      setAppliedDiscountId(null);
      setDiscountMessage(err?.message || 'Could not apply code. Please try again.');
    } finally {
      setIsApplying(false);
    }
  };

  const handleOpenPayment = () => {
    if (!agreedToTerms) {
      alert('Please agree to the Terms and Conditions to proceed.');
      return;
    }
    setIsPaymentOpen(true);
  };

  const handleProcessPayment = (paymentData) => {
    setIsPaymentOpen(false);
    if (onFinalSubmit) {
      onFinalSubmit({
        ...paymentData,
        totalPaid: totalTodayFormatted,
        agreedToTerms,
        mediaConsent,
        totalChildren,
        proRataAmount: Number(sessionsTotal.toFixed(2)),
        sessionsTotal: Number(sessionsTotal.toFixed(2)),
        starterPackTotal: starterPackBaseTotal.toFixed(2),
        starterPackNet: starterPackNet.toFixed(2),
        starterDiscount: promoDiscount.toFixed(2),
        trialDiscount: trialDiscount.toFixed(2),
        discountAmount: promoDiscount.toFixed(2),
        deliveryFee: deliveryFee.toFixed(2),
        discountCode: promoDiscount > 0 ? appliedCode : null,
        discountId: promoDiscount > 0 ? appliedDiscountId : null,
        isTrialOffer
      });
    }
  };

  return (
    <div className="space-y-6 sm:space-y-7 animate-badge-fade-in">
      {/* Step Heading */}
      <div className="pb-2">
        <h1 className="text-[32px] sm:text-[36px] lg:text-[42px] font-bold text-[#042C89] leading-[1.05] recline">
          Check and <br />
          <span className="relative text-[44px] sm:text-[50px] gasoek font-normal inline-block text-[#0DD180] mt-1">
            pay today.
            <img
              src={YELLOW_SPLASH}
              alt=""
              className="absolute -bottom-2 left-0 w-[98%] object-fill pointer-events-none"
            />
          </span>
        </h1>
      </div>

      {/* Children Summary Chips (if multi-child) */}
      {totalChildren > 1 && (
        <div className="bg-[#EEF1F8] p-3 rounded-2xl flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#042C89] mr-1">Booking for:</span>
          {childrenData.map((child, i) => (
            <div
              key={i}
              className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-full border border-[#CBD5E1] text-xs font-bold text-[#042C89]"
            >
              <ChildAvatar firstName={child.firstName || `Child ${i + 1}`} lastName={child.lastName} size="xs" />
              <span>{child.firstName || `Child ${i + 1}`}</span>
              <span className="text-[#64748B] font-medium text-[11px]">
                (Kit: {kitsData?.[i]?.kitSize || 'NA'})
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 24-Hour Trial Discount Notice Banner */}
      {trialDiscount > 0 && (
        <div className="bg-[#EBF7FC] border border-[#002B9A] rounded-[18px] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#FFE600] text-[#042C89] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 fill-current" />
            </span>
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#042C89]">
                24-Hour Trial Offer Applied!
              </p>
              <p className="text-[11px] sm:text-xs text-[#0369A1]">
                You’ve saved <strong>£{trialDiscount.toFixed(2)}</strong> (50% off starter pack) on your order.
              </p>
            </div>
          </div>
          <span className="font-black text-xs sm:text-sm text-[#0D7A4A] bg-white px-2.5 py-1 rounded-full border border-[#A7F3D0]">
            -£{trialDiscount.toFixed(2)}
          </span>
        </div>
      )}

      {/* Card 1: To Pay Today */}
      <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-5 sm:p-7 shadow-2xs space-y-4">
        <h3 className="text-[17px] sm:text-[18px] font-bold text-[#042C89]">
          To pay today by card
        </h3>

        <div className="space-y-2.5 text-[14px] sm:text-[15px]">
          {/* Starter Pack */}
          <div className="flex items-center justify-between text-[#34353B]">
            <div>
              <span>
                Starter pack
                {isTransfer && (
                  <span className="text-xs font-bold text-[#0D7A4A] bg-[#ECFDF5] px-2 py-0.5 rounded-full ml-1.5">
                    Transfer (£0)
                  </span>
                )}
              </span>
              {totalChildren > 1 && !isTransfer && (
                <span className="text-xs text-[#64748B] block">
                  {totalChildren} × £{baseStarterPrice.toFixed(2)} per box
                </span>
              )}
              {isTransfer && (
                <span className="text-xs text-[#0D7A4A] block">
                  Existing kit carries over · Fee waived
                </span>
              )}
            </div>
            <span className="font-bold text-[#0B2A8A]">
              {isTransfer ? '£0.00' : `£${starterPackBaseTotal.toFixed(2)}`}
            </span>
          </div>

          {/* 24-Hour Trial Offer discount line */}
          {trialDiscount > 0 && !isTransfer && (
            <div className="flex items-center justify-between text-[#0D7A4A] font-bold">
              <span>24-Hour Trial offer (50% off starter pack)</span>
              <span>-£{trialDiscount.toFixed(2)}</span>
            </div>
          )}

          {/* Delivery fee (fixed) */}
          <div className="flex items-center justify-between text-[#34353B]">
            <div>
              <span>Delivery by Royal Mail</span>
              {isTransfer && (
                <span className="text-xs text-[#64748B] block">
                  No delivery required
                </span>
              )}
            </div>
            <span className="font-bold text-[#0B2A8A]">
              {isTransfer ? 'Free' : `£${deliveryFee.toFixed(2)}`}
            </span>
          </div>

          {/* Applied promo code */}
          {promoDiscount > 0 && (
            <div className="flex items-center justify-between text-[#0D7A4A] font-bold">
              <span>Promo code ({appliedCode}) on starter pack</span>
              <div className="flex items-center gap-2">
                <span>-£{promoDiscount.toFixed(2)}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedDiscount(0);
                    setAppliedCode('');
                    setAppliedDiscountId(null);
                    setDiscountCode('');
                    setDiscountMessage('');
                  }}
                  className="text-xs text-red-500 hover:text-red-700 underline font-normal cursor-pointer ml-1"
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          {/* Pro-rata sessions: paid on the next screen by Direct Debit */}
          {sessionsTotal > 0 && (
            <div className="pt-3 border-t border-dashed border-[#CBD5E1]">
              <div className="flex items-center justify-between text-[#34353B]">
                <div>
                  <span className="font-semibold text-[#042C89]">
                    {startMonthName} sessions ({sessionsCount} × £{pricePerSession.toFixed(2)}
                    {totalChildren > 1 ? ` × ${totalChildren} children` : ''})
                  </span>
                  <span className="text-xs text-[#0284C7] font-semibold block mt-0.5">
                    Paid on next screen by Direct Debit (within 3–5 working days)
                  </span>
                </div>
                <span className="font-bold text-[#0B2A8A]">
                  £{sessionsTotal.toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-[#E2E8F0] pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[18px] sm:text-[20px] font-black text-[#042C89]">
              Total today
            </span>
            <span className="text-[24px] sm:text-[28px] font-black text-[#042C89]">
              £{totalTodayFormatted}
            </span>
          </div>

          <p className="text-[12px] sm:text-[13px] text-[#64748B] mt-1 leading-snug">
            {totalTodayNum > 0
              ? 'Card payment today covers starter pack and delivery only. '
              : '£0 card payment today. '}
            {sessionsTotal > 0
              ? `Your ${startMonthName} lessons (£${sessionsTotal.toFixed(2)}) will be collected on the next screen via Direct Debit.`
              : `Monthly plan (£${totalMonthlyDirectDebit}) collected by Direct Debit starting from ${nextDebitDate}.`}
          </p>
        </div>
      </div>

      {/* Card 2: Discount Code */}
      <div className="space-y-1.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="w-4 h-4 text-[#94A3B8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyDiscount();
                }
              }}
              placeholder="Discount code"
              className="w-full h-[50px] pl-11 pr-4 rounded-full bg-white border border-[#CBD5E1] text-[14px] font-medium text-[#042C89] placeholder-[#94A3B8] outline-none focus:border-[#042C89]"
            />
          </div>

          <button
            type="button"
            onClick={handleApplyDiscount}
            disabled={isApplying || !discountCode.trim()}
            className="h-[50px] px-6 sm:px-7 rounded-full bg-[#E8F3FA] hover:bg-[#d9ecf7] disabled:opacity-50 disabled:cursor-not-allowed text-[#042C89] font-bold text-[14px] transition-all cursor-pointer active:scale-95"
          >
            {isApplying ? 'Applying...' : 'Apply'}
          </button>
        </div>

        {discountMessage && (
          <p className={`text-xs px-2 ${appliedDiscount > 0 ? 'text-[#0D7A4A] font-bold' : 'text-red-500'}`}>
            {discountMessage}
          </p>
        )}

        <p className="text-[11px] sm:text-[12px] text-[#797A88] px-2">
          Codes apply to the starter pack only.
        </p>
      </div>

      {/* Card 3: Terms and Conditions */}
      <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-5 sm:p-7 shadow-2xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#E8F3FA] flex items-center justify-center shrink-0 text-[#042C89]">
            <List className="w-4 h-4 stroke-[3]" />
          </div>
          <div>
            <h4 className="text-[15px] sm:text-[16px] font-bold text-[#042C89] leading-tight">
              Terms and conditions
            </h4>
            <p className="text-[12px] sm:text-[13px] text-[#64748B] mt-0.5">
              {planDuration}-month plan · please read before you pay
            </p>
          </div>
        </div>

        <div className="border-t border-[#E2E8F0] pt-3 divide-y divide-[#F1F5F9] text-[13px] sm:text-[14px]">
          <div className="grid grid-cols-12 py-2.5">
            <span className="col-span-4 sm:col-span-3 font-bold text-[#042C89]">Length</span>
            <span className="col-span-8 sm:col-span-9 text-[#34353B]">
              {planDuration} months from {nextDebitDate}, then rolling monthly
            </span>
          </div>

          <div className="grid grid-cols-12 py-2.5">
            <span className="col-span-4 sm:col-span-3 font-bold text-[#042C89]">Leaving early</span>
            <span className="col-span-8 sm:col-span-9 text-[#34353B]">
              Remaining balance of the plan is due
            </span>
          </div>

          <div className="grid grid-cols-12 py-2.5">
            <span className="col-span-4 sm:col-span-3 font-bold text-[#042C89]">Auto Renewal</span>
            <span className="col-span-8 sm:col-span-9 text-[#34353B]">
              Give 1 month’s notice before your {planDuration} months end to stop renewal.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsTermsOpen(true)}
          className="w-full h-11 rounded-full bg-[#E8F3FA] hover:bg-[#d9ecf7] text-[#042C89] font-bold text-[13px] flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
        >
          <BookOpen className="w-4 h-4" />
          <span>Read the full terms</span>
        </button>
      </div>

      {/* Checkboxes */}
      <div className="space-y-3 pt-1">
        {/* Required terms checkbox */}
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
            className="sr-only"
          />
          <div
            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all ${
              agreedToTerms
                ? 'bg-[#00D084] text-white shadow-xs'
                : 'border-2 border-[#CBD5E1] bg-white'
            }`}
          >
            {agreedToTerms && <Check className="w-3.5 h-3.5 stroke-[3.5]" />}
          </div>
          <span className="text-[13px] sm:text-[14px] text-[#34353B] font-bold leading-snug">
            I agree to the{' '}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setIsTermsOpen(true);
              }}
              className="text-[#00A6E3] underline font-bold"
            >
              {planDuration}-month plan Terms and Conditions
            </button>
          </span>
        </label>

        {/* Optional media consent checkbox */}
        <label className="flex items-start gap-3 cursor-pointer select-none pt-1.5">
          <input
            type="checkbox"
            checked={mediaConsent}
            onChange={(e) => setMediaConsent(e.target.checked)}
            className="sr-only"
          />
          <div
            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all ${
              mediaConsent
                ? 'bg-[#00D084] text-white shadow-xs'
                : 'border-2 border-[#CBD5E1] bg-white'
            }`}
          >
            {mediaConsent && <Check className="w-3.5 h-3.5 stroke-[3.5]" />}
          </div>
          <span className="text-[13px] sm:text-[14px] text-[#34353B] font-bold leading-snug">
            I’m happy for {totalChildren > 1 ? 'my children' : childName} to appear in Samba photos and videos (optional)
          </span>
        </label>
      </div>

      {/* Navigation Footer */}
      <div className="pt-6 border-t border-[#E2E8F0]">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-[#002B9A] hover:underline font-bold text-xs sm:text-[15px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={handleOpenPayment}
            disabled={!agreedToTerms || isSubmitting}
            className="bg-[#00D084] hover:bg-[#00b875] disabled:opacity-50 text-[#042C89] h-[46px] sm:h-[60px] font-bold text-[14px] sm:text-[17px] px-6 sm:px-9 py-2.5 sm:py-3.5 rounded-full flex items-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <span>Pay £{totalTodayFormatted} by card</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <p className="text-center text-[11px] text-[#94A3B8] mt-3">
          Secure card payment by Stripe
        </p>
      </div>

      {/* Terms Modal */}
      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        onAgree={() => setAgreedToTerms(true)}
        planDuration={planDuration}
        monthlyPrice={baseMonthlyPrice.toFixed(2)}
      />

      {/* Payment Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        totalToday={totalTodayFormatted}
        deliveryAddress={deliveryAddress}
        onPay={handleProcessPayment}
        isProcessing={isSubmitting}
      />
    </div>
  );
}

export default Step7CheckAndPay;