import React, { useMemo } from 'react';
import { MapPin, Clock, Sparkles } from 'lucide-react';
import { ChildAvatar } from './ChildAvatar';

// true  = API `price` is the amount charged every month (shown as £540/month)
// false = API `price` is the total for the whole plan (monthly = price / duration)
const PRICE_IS_MONTHLY = true;

// Fixed delivery fee, same for any number of children (£0 for transfers)
const DELIVERY_FEE = 3.99;

export function MembershipSidebar({
  venue,
  selectedClass,
  selectedPlan,
  selectedDate,
  childrenData = [],
  childrenCount = 1,
  kitSize = null,
  kitsData = [],
  paymentBreakdown = null,
  isTrialOffer = false,
  isTransfer = false,
  showPaymentSummary = false,
  currentStep = '',
  totalToday = null
}) {
  const venueTitle = venue?.venueName || venue?.name || 'NA';
  const classDay = selectedClass?.day
    ? selectedClass.day.charAt(0).toUpperCase() + selectedClass.day.slice(1)
    : '-';
  const classDayPlural = classDay !== '-' ? (classDay.endsWith('s') ? classDay : `${classDay}s`) : '-';
  const classTime = selectedClass?.time || (selectedClass?.startTime && selectedClass?.endTime ? `${selectedClass.startTime} – ${selectedClass.endTime}` : '-');
  const classAge = selectedClass?.className || selectedClass?.ageGroup || 'NA';
  const classLevel = selectedClass?.level || 'NA';

  // Format short top pill label e.g. "Membership · Wimbledon · Tue 4:00pm"
  const shortDay = classDay !== '-' ? classDay.slice(0, 3) : '-';
  const startTimeSimple = selectedClass?.startTime || (classTime && classTime !== '-' ? classTime.split('–')[0].trim() : '-');
  const topPillText = `Membership${venueTitle !== 'NA' ? ` · ${venueTitle}` : ''}${shortDay !== '-' ? ` · ${shortDay}` : ''}${startTimeSimple !== '-' ? ` ${startTimeSimple}` : ''}`;

  // ---- Plan pricing (straight from the API values) ----
  // The API price is already for the whole plan (all students on that plan),
  // so it must NOT be multiplied by the number of children.
  const planDuration = Number(selectedPlan?.duration) || 0;
  const planTotalPrice = Number(
    selectedPlan?.totalPrice ?? selectedPlan?.raw?.price ?? selectedPlan?.price ?? 0
  );
  const monthlyAmount =
    planTotalPrice > 0 && planDuration > 0
      ? (PRICE_IS_MONTHLY ? planTotalPrice : planTotalPrice / planDuration)
      : 0;
  const totalMonthlyPrice = monthlyAmount > 0 ? monthlyAmount.toFixed(2) : '-';

  const formatMoney = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

  const planLabel = selectedPlan
    ? PRICE_IS_MONTHLY || planDuration === 1
      ? `${planDuration} month${planDuration > 1 ? 's' : ''} · £${formatMoney(planTotalPrice)}/mo`
      : `${planDuration} months · £${formatMoney(planTotalPrice)}`
    : 'Choose a plan';

  // Starts row label
  const startsLabel = selectedDate?.displayShort || selectedDate?.formattedDate || (selectedDate?.date ? `${shortDay !== '-' ? `${shortDay} ` : ''}${selectedDate.date}` : 'Pick a date');

  // Next direct debit date label
  const nextMonthName = paymentBreakdown?.nextMonthDirectDebit || 'NA';

  const baseKit = 89.99;
  const trialDiscountAmount = isTrialOffer && !isTransfer ? Number((baseKit * 0.5).toFixed(2)) : 0;

  const proRata = useMemo(() => {
    return Number(paymentBreakdown?.proratedAmount || paymentBreakdown?.proRataAmount) || (() => {
      const sessions = Number(paymentBreakdown?.sessionsLeft) || 0;
      const perSession = Number(
        paymentBreakdown?.singlePerSession ||
        paymentBreakdown?.perSession ||
        (selectedPlan?.priceLesson ? Number(selectedPlan.priceLesson) : 0)
      );
      // Pro-rata can never exceed one full month of the plan
      return Math.min(sessions * perSession * childrenCount, monthlyAmount || Infinity);
    })();
  }, [paymentBreakdown, selectedPlan, childrenCount, monthlyAmount]);

  // Dynamic Today calculation (starter pack + delivery collected today by card)
  const computedTotalToday = useMemo(() => {
    if (totalToday && totalToday !== '127.82') return totalToday;
    const starterPackBaseTotal = isTransfer ? 0 : Number((baseKit * childrenCount).toFixed(2));
    const kitsCost = isTransfer ? 0 : Math.max(0, starterPackBaseTotal - trialDiscountAmount);
    const delivery = isTransfer ? 0 : DELIVERY_FEE;
    return (kitsCost + delivery).toFixed(2);
  }, [totalToday, childrenCount, isTransfer, trialDiscountAmount]);

  return (
    <aside className="w-full space-y-4">
      {/* Top Location / Class Pill */}
      <div className="bg-white border border-[#E2E8F0] rounded-full px-4 py-2.5 flex items-center gap-2 text-xs sm:text-[13px] font-bold text-[#0B2A8A] shadow-xs">
        <MapPin className="w-4 h-4 text-[#00A3E0] shrink-0" />
        <span className="truncate">{topPillText}</span>
      </div>

      {/* Main Sidebar Card */}
      <div className="bg-white rounded-[24px] shadow-sm border border-[#E2E8F0] overflow-hidden">
        {/* Navy Header */}
        <div className="bg-[#0B2A8A] p-5 sm:p-6 text-white">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[#FFDE14] text-[11px] font-bold uppercase tracking-wider block">
              YOUR MEMBERSHIP
            </span>
            {isTrialOffer && (
              <span className="bg-[#FFE600] text-[#042C89] font-black text-[9px] px-2 py-0.5 rounded-full uppercase flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 fill-current" />
                24H OFFER
              </span>
            )}
          </div>

          <h3 className="text-[18px] sm:text-[20px] font-bold text-white leading-tight">
            {venueTitle} · {classDayPlural}
          </h3>

          <div className="flex items-center gap-1.5 text-[#C9D3F0] text-[12px] sm:text-[13px] mt-2">
            <Clock className="w-3.5 h-3.5 text-[#00D084] shrink-0" />
            <span className="truncate">
              {classTime} · {classAge} · {classLevel}
            </span>
          </div>
        </div>

        {/* White Summary Body */}
        <div className="p-5 sm:p-6 space-y-3.5 bg-white text-[13px] sm:text-[14px]">
          {/* Plan Row */}
          <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
            <span className="text-[#64748B] font-medium">Plan</span>
            <span
              className={`font-bold ${
                selectedPlan ? 'text-[#0B2A8A]' : 'text-[#64748B]'
              }`}
            >
              {planLabel}
            </span>
          </div>

          {/* Starts Row */}
          <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
            <span className="text-[#64748B] font-medium">Starts</span>
            <span
              className={`font-bold ${
                selectedDate ? 'text-[#0B2A8A]' : 'text-[#64748B]'
              }`}
            >
              {startsLabel}
            </span>
          </div>

          {/* Children List Row(s) */}
          <div className="pb-3 border-b border-[#F1F5F9] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#64748B] font-medium">
                {childrenCount > 1 ? `Children (${childrenCount})` : 'Child'}
              </span>
            </div>

            {childrenData.slice(0, childrenCount).map((c, idx) => {
              const hasName = Boolean(c && (c.firstName || c.name));
              const nameText = hasName ? (c.firstName ? `${c.firstName} ${c.lastName || ''}`.trim() : c.name) : `Child ${idx + 1}`;
              const ageText = c?.age ? ` · Age ${c.age}` : '';
              const cKit = kitsData?.[idx]?.kitSize || (idx === 0 ? kitSize : null);
              const avatarBg = c?.avatarBg || (idx % 2 === 0 ? 'bg-[#00A6E3]' : 'bg-[#00D084]');

              return (
                <div key={idx} className="flex items-center justify-between bg-slate-50 p-2 rounded-xl text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <ChildAvatar
                      firstName={c?.firstName || c?.name || ''}
                      lastName={c?.lastName || ''}
                      bgColor={avatarBg}
                      size="xs"
                    />
                    <span className="font-bold text-[#0B2A8A] truncate">
                      {nameText}{ageText}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 ${
                      cKit ? 'text-[#00A3E0] font-bold' : 'text-[#797A88] font-medium'
                    }`}
                  >
                    {cKit ? `Kit: ${cKit}` : 'Later step'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Payment Summary breakdown */}
          {showPaymentSummary ? (
            <div className="pt-1 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[#0B2A8A] font-black text-[15px] sm:text-[16px]">
                  Today (by card)
                </span>
                <span className="text-[#0B2A8A] font-black text-[16px] sm:text-[18px]">
                  {currentStep === 'monthly-payments'
                    ? `£${computedTotalToday} paid`
                    : `£${computedTotalToday}`}
                </span>
              </div>

              {proRata > 0 && (
                <div className="flex items-center justify-between text-[12px] sm:text-[13px]">
                  <div>
                    <span className="text-[#64748B] font-medium block">
                      Pro-rata lessons
                    </span>
                    <span className="text-[10.5px] text-[#0284C7] font-semibold block">
                      Collected by Direct Debit
                    </span>
                  </div>
                  <span className="text-[#0B2A8A] font-bold">
                    £{proRata.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-[12px] sm:text-[13px]">
                <span className="text-[#64748B] font-medium">
                  Monthly from {nextMonthName}
                </span>
                <span className="text-[#0B2A8A] font-bold">
                  £{totalMonthlyPrice}
                </span>
              </div>

              {isTransfer && (
                <p className="text-[11px] font-bold text-[#0D7A4A] bg-[#ECFDF5] px-2.5 py-1 rounded-lg">
                  Transfer booking · £0 Starter pack
                </p>
              )}

              {!isTransfer && isTrialOffer && (
                <p className="text-[11px] font-bold text-[#0D7A4A] bg-[#ECFDF5] px-2.5 py-1 rounded-lg">
                  Includes 50% (£{trialDiscountAmount.toFixed(2)}) 24h Offer discount on starter pack
                </p>
              )}
            </div>
          ) : selectedPlan ? (
            <div className="pt-1 space-y-2.5">
              <div className="flex items-center justify-between text-[12px] sm:text-[13px]">
                <span className="text-[#64748B] font-medium">
                  Monthly from {nextMonthName}
                </span>
                <span className="text-[#0B2A8A] font-bold">
                  £{totalMonthlyPrice}/mo
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* WhatsApp Support Link */}
      <a
        href="https://wa.me/447400000000?text=Hi%2C%20I%20have%20a%20question%20about%20Samba%20Soccer%20membership"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 text-[#00A3E0] hover:text-[#0088ba] text-[13px] font-bold px-2 py-1 transition-colors group cursor-pointer"
      >
        <img src="https://webstepdev.com/demo/syncoWebsiteImages/waitinglist/chat.png" className="w-5 h-5" alt="" />
        <span className="text-[#0B2A8A] font-bold group-hover:underline">
          Questions? WhatsApp us
        </span>
      </a>
    </aside>
  );
}

export default MembershipSidebar;