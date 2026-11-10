import React, { useMemo, useEffect } from 'react';
import { Check, ArrowRight, ArrowLeft } from 'lucide-react';

const YELLOW_SPLASH = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class/yellow.png';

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
  const dayName = selectedClass?.day
    ? selectedClass.day.charAt(0).toUpperCase() + selectedClass.day.slice(1)
    : 'Tuesday';
  const dayAbbr = dayName.slice(0, 3).toUpperCase();
  const dayPlural = dayName.endsWith('s') ? dayName : `${dayName}s`;

  // Parse term dates from API
  const termDatesList = useMemo(() => {
    const list = [];
    if (Array.isArray(terms)) {
      terms.forEach((t) => {
        if (Array.isArray(t.sessions)) {
          t.sessions.forEach((s) => {
            if (s.sessionDate) {
              const d = new Date(s.sessionDate);
              if (!isNaN(d.getTime())) list.push(d);
            }
          });
        }
      });
    }
    return list;
  }, [terms]);

  // Compute the next 4 dates dynamically from API terms or upcoming dates
  const availableDates = useMemo(() => {
    const termDates = [...termDatesList];

    // Filter future dates
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    let futureDates = termDates
      .filter((d) => d >= now)
      .sort((a, b) => a - b);

    // 2. If no valid upcoming dates in API terms, generate next 4 occurrences of this weekday
    if (futureDates.length < 4) {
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

      const generated = [];
      const cursor = new Date(now);
      // find next occurrence
      let daysToAdd = (targetDay - cursor.getDay() + 7) % 7;
      if (daysToAdd === 0) daysToAdd = 7;
      cursor.setDate(cursor.getDate() + daysToAdd);

      for (let i = 0; i < 4; i++) {
        generated.push(new Date(cursor));
        cursor.setDate(cursor.getDate() + 7);
      }
      futureDates = generated;
    }

    // Format the top 4 dates
    return futureDates.slice(0, 4).map((d) => {
      const dayNum = d.getDate();
      const monthAbbr = MONTH_NAMES[d.getMonth()];
      const monthFull = FULL_MONTHS[d.getMonth()];
      const year = d.getFullYear();
      const isoDate = `${year}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

      return {
        isoDate,
        dateObj: d,
        dayAbbr,
        dayNum,
        monthAbbr,
        monthFull,
        year,
        displayShort: `${dayAbbr.charAt(0) + dayAbbr.slice(1).toLowerCase()} ${dayNum} ${monthAbbr}`,
        formattedDate: `${dayName} ${dayNum} ${monthFull} ${year}`
      };
    });
  }, [terms, dayName, dayAbbr]);

  // Set default selected date
  useEffect(() => {
    if (!selectedDate && availableDates.length > 0) {
      setSelectedDate(availableDates[0]);
    }
  }, [selectedDate, availableDates, setSelectedDate]);

  // Calculate payment breakdown dynamically based on selected plan, date and children count
  const paymentBreakdown = useMemo(() => {
    const activeDate = selectedDate || availableDates[0];
    if (!activeDate) return null;

    const count = Number(childrenCount) || 1;
    const duration = Number(selectedPlan?.duration) || 12;

    // Single child monthly price
    const baseMonthlyPrice = Number(
      selectedPlan?.monthlyPrice ||
      (selectedPlan?.price ? Number(selectedPlan.price) / duration : 50.00)
    );
    const totalMonthlyPrice = (baseMonthlyPrice * count).toFixed(2);

    // Active start month
    const startMonth = activeDate.dateObj.getMonth();
    const monthName = FULL_MONTHS[startMonth];

    // Determine how many sessions remain in the starting month from activeDate onwards
    let sessionsThisMonth = 0;
    const cursor = new Date(activeDate.dateObj);
    cursor.setHours(0, 0, 0, 0);

    // Check if we have term dates in this month on or after activeDate
    const termDatesInMonth = termDatesList.filter((td) => {
      const d = new Date(td);
      d.setHours(0, 0, 0, 0);
      return d.getMonth() === startMonth && d >= cursor;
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
    const baseLessonPrice = selectedPlan?.priceLesson
      ? Number(selectedPlan.priceLesson)
      : baseMonthlyPrice / 4;
    const singleChildProRata = Math.min(sessionsThisMonth * baseLessonPrice, baseMonthlyPrice);
    const totalProRata = Number((singleChildProRata * count).toFixed(2));

    // Next month for 1st direct debit
    const nextMonthIdx = (startMonth + 1) % 12;
    const nextMonthAbbr = MONTH_NAMES[nextMonthIdx];

    return {
      sessionsLeft: sessionsThisMonth,
      monthName,
      perSession: baseLessonPrice.toFixed(2),
      singlePerSession: baseLessonPrice.toFixed(2),
      totalPerSession: (baseLessonPrice * count).toFixed(2),
      singleProRata: singleChildProRata.toFixed(2),
      proratedAmount: totalProRata.toFixed(2),
      proRataAmount: totalProRata,
      nextMonthDirectDebit: `1 ${nextMonthAbbr}`,
      monthlyPrice: totalMonthlyPrice,
      duration
    };
  }, [selectedDate, availableDates, selectedPlan, childrenCount, termDatesList]);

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

      {/* The next 4 dates you can start */}
      <div>
        <h4 className="text-[12px] sm:text-[15px] font-bold text-[#042C89] mb-3">
          The next 4 dates you can start
        </h4>

        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {availableDates.map((item) => {
            const isSelected = selectedDate?.isoDate === item.isoDate;

            return (
              <button
                key={item.isoDate}
                type="button"
                onClick={() => setSelectedDate(item)}
                className={`rounded-[16px] px-2 min-h-[124px] py-3.5 sm:py-4 text-center transition-all cursor-pointer min-w-0 border ${
                  isSelected
                    ? 'bg-[#042C89] border-[#042C89]'
                    : 'bg-white border-[#CFD6F3] hover:border-[#9FB0E8]'
                }`}
              >
                <div
                  className={`text-[8px] sm:text-[12px] font-bold uppercase tracking-wide leading-none ${
                    isSelected ? 'text-white' : 'text-[#042C89]'
                  }`}
                >
                  {item.dayAbbr}
                </div>

                <div
                  className={`gasoek font-normal text-[28px] sm:text-[36px] leading-none my-3 ${
                    isSelected ? 'text-[#FFE100]' : 'text-[#042C89]'
                  }`}
                >
                  {item.dayNum}
                </div>

                <div
                  className={`text-[8px] sm:text-[12px] font-bold leading-none ${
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
                  Then every month, {paymentBreakdown.duration} months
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
          <p className="font-bold text-[10px] sm:text-[13px] font-bold text-[#067A4B] leading-tight">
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
          className="bg-[#002B9A] hover:bg-[#001f70] text-white font-bold text-[13px] sm:text-[17px] w-[200px] sm:w-[260px] h-[60px] rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
        >
          <span>Continue</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default Step3StartDate;