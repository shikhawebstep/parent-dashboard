import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  User,
  ArrowRight,
} from "lucide-react";
import { addToCalendar } from "../../utils/calendarHelper";
import {
  normalizeOffer,
  useOfferCountdown,
} from "../../utils/waitingListOfferHelpers";

const WL_IMG_BASE = "https://webstepdev.com/demo/syncoWebsiteImages/waitinglist";
const OFFER_IMG = {
  hero: `${WL_IMG_BASE}/offerpageherobg.png`,
  heroMobile: `${WL_IMG_BASE}/offerpageherobgmobile.png`,
  expiredHero: `${WL_IMG_BASE}/offerexpiredhero.png`,
  expiredHeroMobile: `${WL_IMG_BASE}/offerexpiredheromobile.png`,
  whiteLine: `${WL_IMG_BASE}/whiteunderline.png`,
  yellowLine: `${WL_IMG_BASE}/yellowunderline.png`,
  skyClock: `${WL_IMG_BASE}/skyblueclock.png`,
  user: `${WL_IMG_BASE}/user.png`,
  gift: `${WL_IMG_BASE}/gift.png`,
  nextArrow: `${WL_IMG_BASE}/whitenextarrow.png`,
};

function CountdownBoxes({ hours, mins, secs, compact = false }) {
  const items = [
    { value: hours, label: "hours" },
    { value: mins, label: "mins" },
    { value: secs, label: "secs" },
  ];

  return (
    <div className={`flex items-center ${compact ? "gap-2 sm:gap-3" : "justify-center gap-3 sm:gap-4 max-w-[540px] mx-auto"}`}>
      {items.map((box) => (
        <div
          key={box.label}
          className={
            compact
              ? "w-[68px] sm:w-[82px] h-[64px] sm:h-[74px] bg-white rounded-[14px] flex flex-col items-center justify-center shadow-[0_6px_16px_rgba(0,0,0,0.14)]"
              : "flex-1 sm:flex-none sm:w-[158px] h-[84px] sm:h-[96px] bg-white rounded-[18px] flex flex-col items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.12)]"
          }
        >
          <span className={`gasoek text-[#042C89] leading-none ${compact ? "text-[24px] sm:text-[30px]" : "text-[32px] sm:text-[40px]"}`}>
            {box.value}
          </span>
          <span className={`poppins text-[#797A88] ${compact ? "text-[10px] mt-1" : "text-[12px] mt-1.5"}`}>
            {box.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Reusable Step 3 View:
 * - variant="full"   -> Dedicated /waiting-list-offer page
 * - variant="banner" -> Dashboard Home / MyBookings top blue hero card
 */
export function OfferActiveView({
  offer,
  variant = "full",
  submittingAccept = false,
  submittingDecline = false,
  onAccept,
  onPassSpace,
  onLeaveList,
  onExpire,
}) {
  const norm = useMemo(() => normalizeOffer(offer), [offer]);
  const { hours, mins, secs, expired } = useOfferCountdown(offer, onExpire);

  if (!norm) return null;

  const deadlineStr =
    norm.deadlineTime && norm.deadlineDate
      ? `${norm.deadlineTime} (${norm.deadlineDate})`
      : norm.deadlineTime || norm.deadlineDate || "";

  const isBusy = submittingAccept || submittingDecline;

  if (variant === "banner") {
    return (
      <div className="relative overflow-hidden rounded-[24px] sm:rounded-[28px] bg-[#042C89] text-white p-5 sm:p-7 shadow-[0_14px_34px_rgba(4,44,137,0.18)]">
        <picture>
          <source media="(min-width: 640px)" srcSet={OFFER_IMG.hero} />
          <img
            src={OFFER_IMG.heroMobile}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-45 pointer-events-none select-none"
          />
        </picture>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 min-w-0 flex-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[#FFDE14] text-[11px] font-bold uppercase tracking-wider">
              <Sparkles size={13} />
              <span>Space held for 3 hours · {norm.queuePosition}</span>
            </div>

            <div>
              <h2 className="text-[22px] sm:text-[28px] font-recline font-bold text-white leading-tight">
                A space is ready{" "}
                <span className="gasoek text-[#FFDE14] uppercase tracking-wide">
                  FOR {norm.childFirstName}!
                </span>
              </h2>
              <p className="poppins text-white/90 text-[13px] sm:text-[14px] mt-1.5">
                <strong>{norm.venueName}</strong>
                {norm.className ? ` · ${norm.className}` : ""}
                {norm.dayLabel || norm.timeRange
                  ? ` · ${[norm.dayLabel, norm.timeRange].filter(Boolean).join(" ")}`
                  : ""}
                {norm.nextClassDateFormatted ? ` · Starts ${norm.nextClassDateFormatted}` : ""}
              </p>
              {deadlineStr && (
                <p className="poppins text-[#FFDE14] text-[12px] font-semibold mt-1">
                  {expired ? "Offer timer reached 00:00:00" : `Book by ${deadlineStr}`}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                disabled={isBusy || expired}
                onClick={() => onAccept?.(norm)}
                className="poppins h-[46px] px-6 rounded-full bg-[#0DD180] hover:bg-[#0bbb71] text-[#042C89] font-extrabold text-[13px] sm:text-[14px] inline-flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
              >
                <span>
                  {submittingAccept
                    ? "Booking trial..."
                    : `Book ${norm.childFirstName}'s FREE trial`}
                </span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onPassSpace?.(norm)}
                className="poppins h-[44px] px-5 rounded-full bg-white/10 hover:bg-white/20 border border-white/40 text-white font-bold text-[12px] sm:text-[13px] transition cursor-pointer disabled:opacity-60"
              >
                {submittingDecline ? "Updating..." : "Not this week / Pass on space"}
              </button>

              {onLeaveList && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onLeaveList?.(norm)}
                  className="poppins text-[12px] font-bold text-[#FFD1D4] hover:text-white hover:underline px-2 py-1 cursor-pointer disabled:opacity-60"
                >
                  Leave waiting list
                </button>
              )}
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-start lg:items-end gap-2">
            <CountdownBoxes hours={hours} mins={mins} secs={secs} compact />
            {norm.bookingRef && (
              <span className="poppins text-[11px] text-white/75 font-medium">
                Ref: {norm.bookingRef}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#F6F8FC]">
      <section className="relative w-full bg-[#042C89] overflow-hidden">
        <picture>
          <source media="(min-width: 640px)" srcSet={OFFER_IMG.hero} />
          <img
            src={OFFER_IMG.heroMobile}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />
        </picture>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center pt-10 pb-12 sm:pt-14 sm:pb-16">
          <span className="poppins block text-[#FFDE14] font-semibold text-[12px] sm:text-[13px] tracking-wide uppercase mb-3">
            Space held for 3 hours {norm.queuePosition ? `· ${norm.queuePosition}` : ""}
          </span>

          <h1 className="mb-6">
            <span className="recline block text-white font-bold text-[28px] sm:text-[36px] lg:text-[42px] leading-[1.1] mb-1">
              A space is ready
            </span>
            <span className="inline-block">
              <span className="gasoek block text-[#FFDE14] uppercase text-[38px] sm:text-[48px] lg:text-[54px] leading-[1.05]">
                FOR {norm.childFirstName}!
              </span>
              <img src={OFFER_IMG.whiteLine} alt="" className="block w-0 min-w-full h-auto -mt-1" />
            </span>
          </h1>

          <div className="mb-5">
            <CountdownBoxes hours={hours} mins={mins} secs={secs} />
          </div>

          <p className="poppins text-white text-[14px] font-semibold">
            {expired
              ? "This offer window has ended."
              : deadlineStr
              ? `Book by ${deadlineStr}`
              : "Claim your spot before the timer runs out"}
          </p>
        </div>
      </section>

      <section className="py-8 md:py-12 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-[24px] border border-[#E6EAF3] shadow-[0_10px_28px_rgba(4,44,137,0.08)] p-5 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6EAF3]">
              <div className="flex items-start gap-4">
                <div className="w-[70px] h-[80px] sm:w-[82px] sm:h-[92px] bg-[#FFDE14] rounded-[16px] flex flex-col items-center justify-center shrink-0">
                  <span className="poppins text-[#042C89] text-[11px] font-bold leading-none">OFFER</span>
                  <span className="gasoek text-[#042C89] text-[28px] sm:text-[32px] leading-none my-1">3H</span>
                  <span className="poppins text-[#042C89] text-[10px] font-bold leading-none">FREE</span>
                </div>

                <div className="min-w-0 space-y-1">
                  <h2 className="poppins text-[#042C89] font-bold text-[18px] sm:text-[22px] leading-tight">
                    {norm.venueName}
                  </h2>
                  {norm.venueAddress && (
                    <p className="poppins text-[#797A88] text-[12px] sm:text-[13px] flex items-center gap-1.5">
                      <MapPin size={13} className="text-[#00A6E3] shrink-0" />
                      <span>{norm.venueAddress}</span>
                    </p>
                  )}
                  <p className="poppins text-[#34353B] text-[13px] sm:text-[14px] font-bold flex items-center gap-1.5 pt-1">
                    <User size={14} className="text-[#00A6E3] shrink-0" />
                    <span>
                      {norm.childFullName}
                      {norm.className ? ` · ${norm.className}` : ""}
                    </span>
                  </p>
                  <p className="poppins text-[#34353B] text-[13px] sm:text-[14px] font-bold flex items-center gap-1.5">
                    <Clock size={14} className="text-[#00A6E3] shrink-0" />
                    <span>
                      {[norm.dayLabel, norm.timeRange].filter(Boolean).join(" · ") || "Weekly class"}
                    </span>
                  </p>
                </div>
              </div>

              {norm.nextClassDateFormatted && (
                <div className="bg-[#F2F7FF] border border-[#DCE7FA] rounded-2xl px-4 py-3 text-left sm:text-right shrink-0">
                  <span className="poppins block text-[10px] font-bold uppercase tracking-wider text-[#00A6E3]">
                    First Free Trial Date
                  </span>
                  <span className="poppins block text-[14px] font-bold text-[#042C89] mt-0.5">
                    {norm.nextClassDateFormatted}
                  </span>
                  {norm.bookingRef && (
                    <span className="poppins block text-[11px] text-[#797A88] mt-0.5">
                      Ref: {norm.bookingRef}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#E8FAF2] border border-[#B8EED5] rounded-2xl px-4 py-3">
              <p className="poppins inline-flex items-center gap-2 text-[#067A4B] text-[13px] sm:text-[14px] font-bold">
                <img src={OFFER_IMG.gift} alt="" className="w-[18px] h-[18px] object-contain" />
                <span>1-click booking — {norm.childFirstName}&apos;s first session is completely FREE</span>
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={isBusy || expired}
                onClick={() => onAccept?.(norm)}
                className="poppins w-full h-[54px] bg-[#0DD180] hover:bg-[#0bbb71] text-white font-bold text-[16px] sm:text-[17px] rounded-full inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
              >
                <span>
                  {submittingAccept
                    ? `Booking ${norm.childFirstName}'s FREE trial...`
                    : `Book ${norm.childFirstName}'s FREE trial`}
                </span>
                {!submittingAccept && (
                  <img src={OFFER_IMG.nextArrow} alt="" className="w-[16px] h-[16px] object-contain" />
                )}
              </button>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 pt-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onPassSpace?.(norm)}
                  className="poppins w-full sm:w-auto h-[46px] px-7 bg-white border-2 border-[#042C89] text-[#042C89] font-bold text-[13px] sm:text-[14px] rounded-full hover:bg-[#F6F8FC] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submittingDecline ? "Updating..." : "Not this week / Pass on space"}
                </button>

                {onLeaveList && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onLeaveList?.(norm)}
                    className="poppins text-[#E5484D] font-bold text-[13px] sm:text-[14px] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    Leave waiting list
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * Step 4 View: "Leo's trial is BOOKED!"
 */
export function OfferTrialBookedView({ offer, bookingResult, onDone }) {
  const navigate = useNavigate();
  const norm = useMemo(() => normalizeOffer(bookingResult?.offer || offer), [bookingResult, offer]);

  if (!norm) return null;

  const trialDateFormatted =
    bookingResult?.trialDateFormatted || norm.nextClassDateFormatted || "Confirmed";
  const trialDateRaw = bookingResult?.trialDate || norm.nextClassDate || "";
  const trialBookingId = bookingResult?.trialBookingId || norm.bookingId || "";

  const handleCalendar = () => {
    addToCalendar({
      title: `${norm.childFirstName}'s FREE Samba Trial`,
      description: `${norm.className || "Weekly Class"} at ${norm.venueName}`,
      location: [norm.venueName, norm.venueAddress].filter(Boolean).join(", "),
      date: trialDateRaw,
      time: norm.timeRange,
    });
  };

  return (
    <div className="w-full bg-[#F6F8FC] pb-12">
      <section className="relative w-full bg-[#042C89] overflow-hidden">
        <picture>
          <source media="(min-width: 640px)" srcSet={OFFER_IMG.hero} />
          <img
            src={OFFER_IMG.heroMobile}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />
        </picture>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center pt-10 pb-12 sm:pt-14 sm:pb-16">
          <span className="w-[60px] h-[60px] rounded-full bg-[#0DD180] text-white inline-flex items-center justify-center mb-4 shadow-lg">
            <CheckCircle2 size={32} />
          </span>

          <span className="poppins block text-[#FFDE14] font-semibold text-[12px] sm:text-[13px] tracking-wide uppercase mb-2">
            Free trial confirmed
          </span>

          <h1 className="mb-3">
            <span className="recline block text-white font-bold text-[28px] sm:text-[36px] leading-[1.1] mb-1">
              {norm.childFirstName}&apos;s trial is
            </span>
            <span className="inline-block">
              <span className="gasoek block text-[#FFDE14] uppercase text-[40px] sm:text-[52px] leading-[1.05]">
                BOOKED!
              </span>
              <img src={OFFER_IMG.whiteLine} alt="" className="block w-0 min-w-full h-auto -mt-1" />
            </span>
          </h1>

          <p className="poppins text-white/95 text-[14px] sm:text-[16px] max-w-xl mx-auto">
            We&apos;ve sent your confirmation email (&ldquo;Your FREE Trial is Set!&rdquo;) with all the details for {norm.childFirstName}&apos;s session.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6 relative z-20">
        <div className="bg-white rounded-[24px] border border-[#E6EAF3] shadow-[0_10px_28px_rgba(4,44,137,0.08)] p-5 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E6EAF3]">
            <div>
              <span className="poppins text-[11px] font-bold uppercase tracking-wider text-[#00A6E3]">
                Confirmed Trial Details
              </span>
              <h2 className="poppins text-[18px] sm:text-[22px] font-bold text-[#042C89]">
                {norm.venueName}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5F9F1] text-[#067A4B] text-[12px] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#0DD180]" />
              Booked · FREE
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px] sm:text-[14px]">
            <div className="bg-[#F8FAFD] rounded-2xl p-4 space-y-1">
              <span className="text-[11px] font-bold uppercase text-[#797A88]">Trial Date</span>
              <p className="font-bold text-[#042C89] flex items-center gap-2">
                <Calendar size={15} className="text-[#00A6E3]" />
                <span>{trialDateFormatted}</span>
              </p>
            </div>

            <div className="bg-[#F8FAFD] rounded-2xl p-4 space-y-1">
              <span className="text-[11px] font-bold uppercase text-[#797A88]">Class &amp; Time</span>
              <p className="font-bold text-[#042C89] flex items-center gap-2">
                <Clock size={15} className="text-[#00A6E3]" />
                <span>
                  {[norm.className, norm.timeRange].filter(Boolean).join(" · ") || "Weekly Class"}
                </span>
              </p>
            </div>

            <div className="bg-[#F8FAFD] rounded-2xl p-4 space-y-1">
              <span className="text-[11px] font-bold uppercase text-[#797A88]">Player</span>
              <p className="font-bold text-[#042C89] flex items-center gap-2">
                <User size={15} className="text-[#00A6E3]" />
                <span>{norm.childFullName}</span>
              </p>
            </div>

            <div className="bg-[#F8FAFD] rounded-2xl p-4 space-y-1">
              <span className="text-[11px] font-bold uppercase text-[#797A88]">Booking Reference</span>
              <p className="font-bold text-[#042C89]">
                {trialBookingId ? `#${trialBookingId}` : norm.bookingRef || "Confirmed"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (typeof onDone === "function") onDone();
                else navigate("/bookings");
              }}
              className="poppins h-[48px] px-7 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[14px] inline-flex items-center gap-2 transition cursor-pointer"
            >
              <span>Go to My Bookings</span>
              <ArrowRight size={15} />
            </button>

            {trialDateRaw && (
              <button
                type="button"
                onClick={handleCalendar}
                className="poppins h-[48px] px-6 rounded-full bg-[#E6F4FB] hover:bg-[#d7ecfa] text-[#042C89] font-bold text-[14px] inline-flex items-center gap-2 transition cursor-pointer"
              >
                <Calendar size={15} />
                <span>Add to calendar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Step 5 View: "This space has MOVED ON" (Expired / Passed / Declined)
 */
export function OfferMovedOnView({
  offer,
  reason = "expired", // "expired" | "passed" | "left"
  message = "",
  submittingLeave = false,
  onLeaveWaitingList,
  onBackToBookings,
}) {
  const navigate = useNavigate();
  const norm = useMemo(() => normalizeOffer(offer), [offer]);

  const isLeftList = reason === "left";
  const isPassed = reason === "passed";

  const headlineTop = isLeftList
    ? "You've left the list,"
    : isPassed
    ? "No problem —"
    : "The 3 hours have passed";

  const subtitle =
    message ||
    (isLeftList
      ? `${norm?.childFirstName || "Your child"} has been removed from the waiting list for ${norm?.venueName || "this class"}, and the space has moved on to the next family.`
      : `Don't worry — ${norm?.childFirstName || "your child"} has kept their place on the waiting list for ${norm?.venueName || "this class"}. We'll notify you as soon as the next space opens.`);

  return (
    <div className="w-full bg-[#F6F8FC] pb-12">
      <section className="relative w-full bg-[#00A6E3] overflow-hidden">
        <picture>
          <source media="(min-width: 640px)" srcSet={OFFER_IMG.expiredHero} />
          <img
            src={OFFER_IMG.expiredHeroMobile}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />
        </picture>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center pt-10 pb-12 sm:pt-14 sm:pb-16">
          <span className="w-[58px] h-[58px] rounded-full bg-white inline-flex items-center justify-center mb-5 shadow-[0_6px_18px_rgba(4,44,137,0.15)]">
            <img src={OFFER_IMG.skyClock} alt="" className="w-[28px] h-[28px] object-contain" />
          </span>

          <span className="poppins block text-[#FFDE14] font-semibold text-[12px] sm:text-[14px] tracking-wide uppercase mb-3">
            {headlineTop}
          </span>

          <h1 className="mb-5">
            <span className="recline block text-white font-bold text-[30px] sm:text-[40px] leading-[1.1] mb-1">
              This space has
            </span>
            <span className="inline-block">
              <span className="gasoek block text-[#FFDE14] uppercase text-[32px] sm:text-[44px] leading-[1.1]">
                MOVED ON
              </span>
              <img src={OFFER_IMG.whiteLine} alt="" className="block w-0 min-w-full h-auto -mt-1" />
            </span>
          </h1>

          <p className="poppins text-white text-[14px] sm:text-[16px] max-w-[580px] mx-auto leading-relaxed">
            {subtitle}
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 mt-8">
        <div className="bg-white rounded-[22px] border border-[#E6EAF3] shadow-[0_8px_24px_rgba(4,44,137,0.06)] p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E6EAF3]">
            <span className="poppins text-[#797A88] text-[12px] font-bold uppercase tracking-wide">
              Waiting list status
            </span>
            {isLeftList ? (
              <span className="poppins inline-flex items-center gap-1.5 bg-[#FDECEC] text-[#B42318] text-[12px] font-semibold px-3 py-1 rounded-full">
                <span className="w-[6px] h-[6px] rounded-full bg-[#E5484D]" />
                Removed from waiting list
              </span>
            ) : (
              <span className="poppins inline-flex items-center gap-1.5 bg-[#FFF4E0] text-[#9A5B00] text-[12px] font-semibold px-3 py-1 rounded-full">
                <span className="w-[6px] h-[6px] rounded-full bg-[#F5A524]" />
                Kept your place · {norm?.queuePosition || "On waiting list"}
              </span>
            )}
          </div>

          {norm && (
            <div className="space-y-1">
              <h3 className="poppins text-[#042C89] font-bold text-[17px] sm:text-[19px]">
                {norm.venueName}
              </h3>
              {norm.venueAddress && (
                <p className="poppins text-[#797A88] text-[13px]">{norm.venueAddress}</p>
              )}
              <p className="poppins text-[#34353B] text-[13px] sm:text-[14px] font-semibold pt-2">
                {[norm.childFullName, norm.className, norm.dayLabel, norm.timeRange]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6EAF3]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/find-a-class")}
                className="poppins h-[46px] px-6 bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[13px] sm:text-[14px] rounded-full inline-flex items-center gap-2 transition cursor-pointer"
              >
                <span>Book a FREE trial elsewhere</span>
                <ArrowRight size={14} />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (typeof onBackToBookings === "function") onBackToBookings();
                  else navigate("/bookings");
                }}
                className="poppins h-[46px] px-6 bg-[#E6F4FB] hover:bg-[#d7ecfa] text-[#042C89] font-bold text-[13px] sm:text-[14px] rounded-full transition cursor-pointer"
              >
                Go to My Bookings
              </button>
            </div>

            {!isLeftList && typeof onLeaveWaitingList === "function" && (
              <button
                type="button"
                disabled={submittingLeave}
                onClick={onLeaveWaitingList}
                className="poppins text-[#E5484D] font-bold text-[13px] hover:underline cursor-pointer disabled:opacity-60"
              >
                {submittingLeave ? "Removing..." : "Leave the waiting list"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
