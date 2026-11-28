import React, { useMemo, useEffect, useState } from 'react';
import { Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { fetchMembershipPaymentPreview } from '../../../services/venueService';

const YELLOW_SPLASH = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class/yellow.png';

// true  = API `price` is the amount charged every month (shown as £540/month)
// false = API `price` is the total for the whole plan (monthly = price / duration)
const PRICE_IS_MONTHLY = true;

// How many upcoming start dates to show
const DATE_COUNT = 5;

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];
const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function Step3StartDate({
  selectedClass,
  terms = [],
  selectedPlan,
  selectedDate,
  setSelectedDate,
  childrenCount = 1,
  onContinue,
  onBack,
  onBreakdownChange
}) {
  const count = Number(childrenCount) || 1;

  const dayName = selectedClass?.day
    ? selectedClass.day.charAt(0).toUpperCase() + selectedClass.day.slice(1)
    : 'Tuesday';
  const dayAbbr = dayName.slice(0, 3).toUpperCase();
  const dayPlural = dayName.endsWith('s') ? dayName : `${dayName}s`;

  // Parse term dates from API
  const termDatesList = useMemo(() => {
    // Collect terms from props and selectedClass
    const termsPool = [];
    if (Array.isArray(terms)) {
      termsPool.push(...terms);
    }
    if (Array.isArray(selectedClass?.venue?.termGroups)) {
      selectedClass.venue.termGroups.forEach((tg) => {
        if (Array.isArray(tg?.terms)) termsPool.push(...tg.terms);
      });
    }
    if (Array.isArray(selectedClass?.terms)) {
      termsPool.push(...selectedClass.terms);
    }
    if (Array.isArray(selectedClass?.venue?.terms)) {
      termsPool.push(...selectedClass.venue.terms);
    }

    // Deduplicate terms by id
    const seenTermIds = new Set();
    const uniqueTerms = [];
    for (const t of termsPool) {
      if (t?.id != null) {
        if (!seenTermIds.has(t.id)) {
          seenTermIds.add(t.id);
          uniqueTerms.push(t);
        }
      } else if (t) {
        uniqueTerms.push(t);
      }
    }

    // Parse termIds if provided on class
    let parsedTermIds = null;
    if (selectedClass?.termIds) {
      try {
        const parsed =
          typeof selectedClass.termIds === 'string'
            ? JSON.parse(selectedClass.termIds)
            : selectedClass.termIds;
        if (Array.isArray(parsed) && parsed.length > 0) {
          parsedTermIds = parsed.map(Number);
        }
      } catch {
        parsedTermIds = null;
      }
    }

    // Filter terms by termIds if specified, or by matching day if specified
    let filteredTerms = uniqueTerms;
    if (parsedTermIds && parsedTermIds.length > 0) {
      const matched = uniqueTerms.filter((t) => parsedTermIds.includes(Number(t.id)));
      if (matched.length > 0) {
        filteredTerms = matched;
      }
    } else if (dayName) {
      const targetDay = dayName.toLowerCase().replace(/s$/, '');
      const matched = uniqueTerms.filter(
        (t) => t.day && t.day.toLowerCase().replace(/s$/, '') === targetDay
      );
      if (matched.length > 0) {
        filteredTerms = matched;
      }
    }

    // Extract sessions
    const list = [];
    const seenIsoDates = new Set();

    filteredTerms.forEach((t) => {
      const exclusions = Array.isArray(t.exclusionDates) ? t.exclusionDates : [];
      const rawSessions = Array.isArray(t.sessionsMap)
        ? t.sessionsMap
        : Array.isArray(t.sessions)
        ? t.sessions
        : [];

      rawSessions.forEach((s) => {
        const dStr = s?.sessionDate || s?.date || (typeof s === 'string' ? s : null);
        if (dStr && !exclusions.includes(dStr) && !seenIsoDates.has(dStr)) {
          seenIsoDates.add(dStr);
          const parts = dStr.split('-');
          if (parts.length === 3) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1;
            const dayNum = parseInt(parts[2], 10);
            const d = new Date(y, m, dayNum, 12, 0, 0);
            if (!isNaN(d.getTime())) list.push(d);
          } else {
            const d = new Date(dStr);
            if (!isNaN(d.getTime())) list.push(d);
          }
        }
      });
    });

    list.sort((a, b) => a - b);
    return list;
  }, [terms, selectedClass, dayName]);

  // Compute the upcoming dates dynamically from API terms or generate upcoming dates
  const availableDates = useMemo(() => {
    const termDates = [...termDatesList];

    // Filter future dates
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    let futureDates = termDates
      .filter((d) => d >= now)
      .sort((a, b) => a - b);

    // If fewer than DATE_COUNT future dates from API terms, generate remaining weekly occurrences
    if (futureDates.length < DATE_COUNT) {
      const DAY_MAP = {
        sunday: 0,
        monday: 1,
        tuesday: 2,
        wednesday: 3,
        thursday: 4,
        friday: 5,
        saturday: 6
      };
      const targetDay = DAY_MAP[dayName.toLowerCase()] ?? 2; // default Tuesday

      const generated = [...futureDates];
      let cursor;
      if (generated.length > 0) {
        // Start from 7 days after the last known future session
        cursor = new Date(generated[generated.length - 1]);
        cursor.setDate(cursor.getDate() + 7);
      } else {
        // Find next occurrence of this weekday from now
        cursor = new Date(now);
        let daysToAdd = (targetDay - cursor.getDay() + 7) % 7;
        if (daysToAdd === 0) daysToAdd = 7;
        cursor.setDate(cursor.getDate() + daysToAdd);
      }

      while (generated.length < DATE_COUNT) {
        generated.push(new Date(cursor));
        cursor.setDate(cursor.getDate() + 7);
      }
      futureDates = generated;
    }

    const DAY_NAMES_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    // Format the top DATE_COUNT dates
    return futureDates.slice(0, DATE_COUNT).map((d) => {
      const dayNum = d.getDate();
      const monthAbbr = MONTH_NAMES[d.getMonth()];
      const monthFull = FULL_MONTHS[d.getMonth()];
      const year = d.getFullYear();
      const itemDayAbbr = DAY_NAMES_SHORT[d.getDay()] || dayAbbr;
      const isoDate = `${year}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

      return {
        isoDate,
        dateObj: d,
        dayAbbr: itemDayAbbr,
        dayNum,
        monthAbbr,
        monthFull,
        year,
        displayShort: `${itemDayAbbr} ${dayNum} ${monthAbbr}`,
        formattedDate: `${dayName} ${dayNum} ${monthFull} ${year}`
      };
    });
  }, [termDatesList, dayName, dayAbbr]);

  // Set default selected date, or re-select if current selection is invalid
  useEffect(() => {
    if (!selectedDate && availableDates.length > 0) {
      setSelectedDate(availableDates[0]);
    } else if (
      selectedDate &&
      availableDates.length > 0 &&
      !availableDates.some((item) => item.isoDate === selectedDate.isoDate)
    ) {
      setSelectedDate(availableDates[0]);
    }
  }, [selectedDate, availableDates, setSelectedDate]);

  const [apiPreview, setApiPreview] = useState(null);
  const activeStartDate = selectedDate || availableDates[0];
  const resolvedVenueId = Number(selectedClass?.venueId || selectedClass?.venue?.id) || null;
  const resolvedClassId = Number(selectedClass?.classId || selectedClass?.id || selectedClass?.classScheduleId) || null;
  const resolvedPlanId = Number(selectedPlan?.id || selectedPlan?.paymentPlanId) || null;

  useEffect(() => {
    const iso = activeStartDate?.isoDate;
    if (!resolvedVenueId || !resolvedClassId || !resolvedPlanId || !iso) {
      setApiPreview(null);
      return;
    }

    let cancelled = false;
    fetchMembershipPaymentPreview({
      venueId: resolvedVenueId,
      classId: resolvedClassId,
      paymentPlanId: resolvedPlanId,
      startDate: iso,
      students: count
    })
      .then((data) => {
        if (!cancelled && data) setApiPreview(data);
      })
      .catch((err) => {
        console.warn('Could not load Portal payment-preview from API, using local fallback:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [resolvedVenueId, resolvedClassId, resolvedPlanId, activeStartDate?.isoDate, count]);

  // Calculate payment breakdown dynamically based on selected plan, date and children count
  const paymentBreakdown = useMemo(() => {
    const activeDate = activeStartDate;
    if (!activeDate) return null;

    const duration = Number(selectedPlan?.duration) || 12;

    // The API price is already for the whole plan (all students on that plan),
    // so it is NOT multiplied by the number of children.
    const planTotalPrice = Number(
      selectedPlan?.totalPrice ?? selectedPlan?.raw?.price ?? selectedPlan?.price ?? 0
    );
    const monthlyAmount =
      planTotalPrice > 0
        ? (PRICE_IS_MONTHLY ? planTotalPrice : planTotalPrice / duration)
        : 50.0;

    // Active start month and year
    const startMonth = activeDate.dateObj.getMonth();
    const startYear = activeDate.dateObj.getFullYear();
    const monthName = FULL_MONTHS[startMonth];

    // Determine how many sessions remain in the starting month from activeDate onwards
    let sessionsThisMonth = 0;
    const cursor = new Date(activeDate.dateObj);
    cursor.setHours(0, 0, 0, 0);

    // Check if we have term dates in this month on or after activeDate
    const termDatesInMonth = termDatesList.filter((td) => {
      const d = new Date(td);
      d.setHours(0, 0, 0, 0);
      return (
        d.getFullYear() === startYear &&
        d.getMonth() === startMonth &&
        d >= cursor
      );
    });

    if (termDatesInMonth.length > 0) {
      sessionsThisMonth = termDatesInMonth.length;
    } else {
      // Calculate remaining weekly session occurrences in this calendar month
      while (cursor.getMonth() === startMonth) {
        sessionsThisMonth++;
        cursor.setDate(cursor.getDate() + 7);
      }
    }

    if (sessionsThisMonth === 0) sessionsThisMonth = 1;

    // Single session price (per child)
    const singleMonthly = count > 0 ? monthlyAmount / count : monthlyAmount;
    const baseLessonPrice = selectedPlan?.priceLesson
      ? Number(selectedPlan.priceLesson)
      : singleMonthly / 4;

    // Single child pro-rata
    const singleProRata = Math.min(sessionsThisMonth * baseLessonPrice, singleMonthly);

    // Pro-rata for all children, never more than one full month of the plan
    const totalProRata = Number(
      Math.min(singleProRata * count, monthlyAmount).toFixed(2)
    );

    // Next month for 1st direct debit
    const nextMonthIdx = (startMonth + 1) % 12;
    const nextMonthAbbr = MONTH_NAMES[nextMonthIdx];

    const previewProRata = apiPreview?.proRata?.amount;
    const resolvedProRata = previewProRata != null ? Number(previewProRata) : totalProRata;
    const resolvedFirstPay =
      apiPreview?.firstPayment?.amount != null ? Number(apiPreview.firstPayment.amount) : monthlyAmount;
    const resolvedRecurring =
      apiPreview?.recurring?.amount != null ? Number(apiPreview.recurring.amount) : resolvedFirstPay;
    const resolvedPerLesson =
      apiPreview?.plan?.priceLesson != null ? Number(apiPreview.plan.priceLesson) : baseLessonPrice;

    return {
      sessionsLeft: apiPreview?.proRata?.remainingSessions ?? sessionsThisMonth,
      monthName: apiPreview?.proRata?.month || monthName,
      perSession: resolvedPerLesson.toFixed(2),
      singlePerSession: resolvedPerLesson.toFixed(2),
      totalPerSession: (resolvedPerLesson * count).toFixed(2),
      singleProRata: singleProRata.toFixed(2),
      proratedAmount: resolvedProRata.toFixed(2),
      proRataAmount: resolvedProRata,
      nextMonthDirectDebit: apiPreview?.firstPayment?.formattedDate || `1 ${nextMonthAbbr}`,
      monthlyPrice: resolvedRecurring.toFixed(2),
      planTotalPrice: Number.isInteger(planTotalPrice)
        ? String(planTotalPrice)
        : planTotalPrice.toFixed(2),
      duration: apiPreview?.recurring?.totalDurationMonths ?? apiPreview?.plan?.duration ?? duration,
      count
    };
  }, [activeStartDate, selectedPlan, count, termDatesList, apiPreview]);

  // Sync breakdown with parent
  useEffect(() => {
    if (paymentBreakdown && onBreakdownChange) {
      onBreakdownChange(paymentBreakdown);
    }
  }, [paymentBreakdown, onBreakdownChange]);

  return (
    <div className="space-y-5 sm:space-y-6  animate-badge-fade-in">
      {/* Step Heading */}
      <div className="pb-1">
        <h1 className="text-[32px] sm:text-[36px] lg:text-[42px] font-bold text-[#042C89] leading-[1.05] recline">
          When would they <br />
          <span className="relative text-[44px] sm:text-[50px] gasoek font-normal inline-block text-[#0DD180] mt-1">
            like to start?
            <img
              src={YELLOW_SPLASH}
              alt=""
              className="absolute -bottom-2 left-0 w-[98%] object-fill pointer-events-none"
            />
          </span>
        </h1>

        <p className="text-[#797A88] font-bold text-[13px] sm:text-[16px] mt-4 sm:mt-5">
          Pick the first session. {dayPlural} only.
        </p>
      </div>

      {/* Upcoming start dates */}
      <div>
        <h4 className="text-[12px] sm:text-[15px] font-bold text-[#042C89] mb-3">
          The next {DATE_COUNT} dates you can start
        </h4>

        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {availableDates.map((item) => {
            const isSelected = selectedDate?.isoDate === item.isoDate;

            return (
              <button
                key={item.isoDate}
                type="button"
                onClick={() => setSelectedDate(item)}
                className={`rounded-[14px] sm:rounded-[16px] px-1 sm:px-2 min-h-[90px] sm:min-h-[120px] py-2.5 sm:py-4 text-center transition-all cursor-pointer min-w-0 border ${
                  isSelected
                    ? 'bg-[#042C89] border-[#042C89]'
                    : 'bg-white border-[#CFD6F3] hover:border-[#9FB0E8]'
                }`}
              >
                <div
                  className={`text-[9px] sm:text-[12px] font-bold uppercase tracking-wide leading-none ${
                    isSelected ? 'text-white' : 'text-[#042C89]'
                  }`}
                >
                  {item.dayAbbr}
                </div>

                <div
                  className={`gasoek font-normal text-[24px] sm:text-[36px] leading-none my-1.5 sm:my-3 ${
                    isSelected ? 'text-[#FFE100]' : 'text-[#042C89]'
                  }`}
                >
                  {item.dayNum}
                </div>

                <div
                  className={`text-[9px] sm:text-[12px] font-bold leading-none ${
                    isSelected ? 'text-white' : 'text-[#042C89]'
                  }`}
                >
                  {item.monthAbbr}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* How payments work Box */}
      {paymentBreakdown && (
        <div className="bg-white border border-[#E2E8F0] rounded-[24px] sm:rounded-[26px] p-6 sm:p-7 shadow-xs">
          <h4 className="text-[17px] sm:text-[19px] font-bold text-[#042C89] mb-5 sm:mb-6">
            How payments work
          </h4>

          {/* Timeline */}
          <div className="relative space-y-5 sm:space-y-6">
            {/* Continuous green dotted connector line */}
            <div className="absolute left-[7px] top-[14px] bottom-[14px] w-0 border-l-2 border-dotted border-[#00D084] pointer-events-none" />

            {/* Row 1: Today */}
            <div className="flex items-start justify-between gap-4 relative pl-7 sm:pl-8">
              <div className="absolute left-0 top-[3px] w-4 h-4 rounded-full bg-[#00D084] z-10" />
              <div className="min-w-0">
                <p className="font-bold text-[15px] sm:text-[16px] text-[#042C89] leading-tight">
                  Today
                </p>
                <p className="text-[#797A88] text-[13px] sm:text-[14px] mt-1 font-normal leading-normal">
                  {paymentBreakdown.sessionsLeft} session{paymentBreakdown.sessionsLeft > 1 ? 's' : ''} left in {paymentBreakdown.monthName} ({paymentBreakdown.sessionsLeft} × £{paymentBreakdown.perSession}{count > 1 ? ` × ${count} children` : ''})
                </p>
              </div>
              <span className="font-extrabold text-[16px] sm:text-[17px] text-[#042C89] shrink-0">
                £{paymentBreakdown.proratedAmount}
              </span>
            </div>

            {/* Row 2: First Direct Debit */}
            <div className="flex items-start justify-between gap-4 relative pl-7 sm:pl-8">
              <div className="absolute left-0 top-[3px] w-4 h-4 rounded-full border-2 border-[#00D084] bg-white z-10" />
              <div className="min-w-0">
                <p className="font-bold text-[15px] sm:text-[16px] text-[#042C89] leading-tight">
                  {paymentBreakdown.nextMonthDirectDebit}
                </p>
                <p className="text-[#797A88] text-[13px] sm:text-[14px] mt-1 font-normal leading-normal">
                  First monthly Direct Debit
                </p>
              </div>
              <span className="font-extrabold text-[16px] sm:text-[17px] text-[#042C89] shrink-0">
                £{paymentBreakdown.monthlyPrice}
              </span>
            </div>

            {/* Row 3: 1st of each month */}
            <div className="flex items-start justify-between gap-4 relative pl-7 sm:pl-8">
              <div className="absolute left-0 top-[3px] w-4 h-4 rounded-full border-2 border-[#00D084] bg-white z-10" />
              <div className="min-w-0">
                <p className="font-bold text-[15px] sm:text-[16px] text-[#042C89] leading-tight">
                  1st of each month
                </p>
                <p className="text-[#797A88] text-[13px] sm:text-[14px] mt-1 font-normal leading-normal">
                  Then every month, {paymentBreakdown.duration} month{paymentBreakdown.duration > 1 ? 's' : ''}{!PRICE_IS_MONTHLY ? ` (£${paymentBreakdown.planTotalPrice} total)` : ''}
                </p>
              </div>
              <span className="font-extrabold text-[16px] sm:text-[17px] text-[#042C89] shrink-0">
                £{paymentBreakdown.monthlyPrice}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Starting mid-month Callout */}
      <div className="bg-[#E7FAF2] min-h-[66px] rounded-[12px] px-4 py-3 flex items-center gap-3 text-left">
        <div className="w-[26px] h-[26px] rounded-full bg-[#0A6B45] text-white flex items-center justify-center shrink-0">
          <Check className="w-3 h-3 stroke-[3.5]" />
        </div>
        <div>
          <p className="font-bold text-[10px] sm:text-[13px] text-[#067A4B] leading-tight">
            Starting mid-month? No problem.
          </p>
          <p className="text-[9px] sm:text-[13px] font-normal text-[#067A4B] mt-0.5 leading-tight">
            You only pay for the sessions left this month.
          </p>
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-7 mt-2 border-t border-[#E2E4EC]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-[#002B9A] hover:underline font-bold text-[11px] sm:text-[15px] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onContinue}
          className="bg-[#002B9A] hover:bg-[#001f70] text-white font-bold text-[14px] sm:text-[17px] w-[160px] sm:w-[260px] h-[46px] sm:h-[56px] rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
        >
          <span>Continue</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default Step3StartDate;