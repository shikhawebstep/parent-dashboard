import React from 'react';
import { Clock, Star } from 'lucide-react';

const formatWeekdayPlural = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const day = d.toLocaleDateString('en-GB', { weekday: 'long' });
  return day.endsWith('s') ? day : `${day}s`;
};

const formatCompactSlot = (slot) => {
  if (!slot?.date) return '';
  const d = new Date(slot.date);
  const datePart = Number.isNaN(d.getTime())
    ? String(slot.date)
    : d.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
  const timePart = slot.time ? String(slot.time).replace(':00', '') : '';
  return [datePart, timePart].filter(Boolean).join(', ');
};

export function OfferSummarySidebar({
  isBirthday,
  selectedPackage,
  selectedSlot,
  locationValue,
  capacity,
  discountCode,
  discountPercent,
  countdownLabel,
  primaryChildName = '',
  areaWorkOn = '',
  wizardStep = 'details',
  hasVisitedSchedule = false,
}) {
  const rawPkgName = selectedPackage?.packageName || selectedPackage?.name || '';
  const pkgDisplay = rawPkgName
    ? selectedPackage?.numberOfSessions
      ? `${rawPkgName} · ${selectedPackage.numberOfSessions} sessions`
      : rawPkgName
    : 'Choose a package';

  const baseAmt = Number(selectedPackage?.baseAmount ?? selectedPackage?.price ?? 0);
  const discountAmt = Number(selectedPackage?.discountAmount ?? 0);
  const finalAmt = Number(
    selectedPackage?.finalAmount ?? selectedPackage?.baseAmount ?? selectedPackage?.price ?? 0
  );

  const computedDiscountPct =
    discountPercent ??
    selectedPackage?.discountPercent ??
    selectedPackage?.discountPercentage ??
    (baseAmt > 0 && discountAmt > 0 ? Math.round((discountAmt / baseAmt) * 100) : null);

  const showSelectedPackage =
    hasVisitedSchedule || wizardStep === 'schedule' || wizardStep === 'check';
  const showSelectedDate = wizardStep === 'check';
  const showPriceSummary = wizardStep === 'check' && Boolean(selectedPackage);

  const slotLabel = selectedSlot ? formatCompactSlot(selectedSlot) : 'Pick a time';

  const weekdayPlural = formatWeekdayPlural(selectedSlot?.date);
  const headerTitle =
    [locationValue, weekdayPlural].filter(Boolean).join(' · ') ||
    (isBirthday ? 'Birthday Party Venue' : '1-to-1 Coaching Venue');

  const eyebrowName = primaryChildName
    ? `${primaryChildName.toUpperCase()}'S `
    : 'YOUR ';

  return (
    <aside className="w-full space-y-4 lg:sticky lg:top-6">
      {/* Top Countdown Pill */}
      {countdownLabel && (
        <div className="bg-[#FDF5DC] rounded-full px-4 py-3 flex items-center gap-2 text-[13px] font-bold text-[#9A5B00]">
          <Clock className="w-3.5 h-3.5 text-[#92561A] shrink-0" />
          <span className="truncate">
            {primaryChildName ? `${primaryChildName}'s offer` : 'Your offer'} · {countdownLabel} left
          </span>
        </div>
      )}

      {/* Main Summary Card */}
      <div className="bg-white rounded-[22px] shadow-xs border border-[#E6EAF3] overflow-hidden">
        <div className="bg-[#042C89] px-5 py-5 text-white">
          <span className="block text-[#FFDE14] text-[11px] font-bold uppercase mb-1">
            {eyebrowName}
            {isBirthday ? 'BIRTHDAY PARTY' : 'ONE TO ONE'}
          </span>

          <h3 className="text-[18px] sm:text-[19px] font-bold text-white leading-snug">
            {headerTitle}
          </h3>

          <div className="flex items-center gap-1.5 text-[#C9D3F0] text-[12px] font-normal mt-1.5">
            <Star className="w-3.5 h-3.5 text-[#C9D3F0] shrink-0" />
            <span className="truncate">
              {isBirthday
                ? `Capacity: ${capacity} children`
                : areaWorkOn || 'Tailored 1-to-1 coaching'}
            </span>
          </div>
        </div>

        <div className="px-5 py-5 space-y-3.5 bg-white text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#797A88] font-medium">Package</span>
            {showSelectedPackage && selectedPackage ? (
              <span className="font-bold text-[#042C89] text-right">{pkgDisplay}</span>
            ) : (
              <span className="font-bold text-[#64748B] text-right">Choose a package</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[#797A88] font-medium">Date</span>
            {showSelectedDate && selectedSlot ? (
              <span className="font-bold text-[#042C89] text-right">{slotLabel}</span>
            ) : (
              <span className="font-bold text-[#64748B] text-right">Pick a time</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[#797A88] font-medium">Venue</span>
            <span className="font-bold text-[#042C89] text-right">
              {locationValue || 'To be confirmed'}
            </span>
          </div>

          {showPriceSummary && (
            <div className="space-y-2.5 pt-3.5 border-t border-[#F1F5F9]">
              <div className="flex items-center justify-between">
                <span className="text-[#042C89] font-extrabold text-[14px]">Today</span>
                <span className="text-[#042C89] font-extrabold text-[14.5px]">
                  £{finalAmt.toFixed(2)}
                </span>
              </div>
              {(discountAmt > 0 || discountCode) && (
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#797A88] font-medium">Discount</span>
                  <span className="text-[#059669] font-bold">
                    {discountCode ? `${discountCode} · ` : ''}
                    {computedDiscountPct ? `-${computedDiscountPct}%` : `-£${discountAmt.toFixed(2)}`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* WhatsApp Support */}
      <a
        href="https://wa.me/447400000000?text=Hi%2C%20I%20have%20a%20question%20about%20my%20Samba%20Soccer%20offer"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 text-[14px] font-bold px-3 pt-5 transition-colors group"
      >
        <img
          src="https://webstepdev.com/demo/syncoWebsiteImages/waitinglist/chat.png"
          className="w-4 h-4 shrink-0"
          alt=""
        />
        <span className="text-[#042C89] font-bold group-hover:underline">
          Questions? WhatsApp us
        </span>
      </a>
    </aside>
  );
}
