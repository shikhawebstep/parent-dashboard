import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Mail,
  Calendar,
  Compass,
  ArrowRight,
  Play,
  X,
  Star
} from 'lucide-react';
import { Container } from '../../../components/common/Container';

const SWOOSH_WHITE = '/Samba-connect-images/swoosh-underline-white.png';
const SWOOSH_YELLOW = '/Samba-connect-images/swoosh-underline-yellow.png';
const HERO_COACH_IMG = '/images/booking/coach-crouch.png';
const ROAD_TO_RIO_IMG = '/images/booking/road-to-rio.png';

function useMemoSafeStudents(childrenData, bookingStudents) {
  if (Array.isArray(childrenData) && childrenData.length > 0) return childrenData;
  if (Array.isArray(bookingStudents) && bookingStudents.length > 0) return bookingStudents;
  return [];
}

export function Step8Success({
  venue,
  selectedClass,
  selectedPlan,
  selectedDate,
  childrenData = [],
  parentData = {},
  kitsData = [],
  bookingResult
}) {
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  // Dynamic child details (support 1, 2, 3+ children)
  const allChildren = useMemoSafeStudents(childrenData, bookingResult?.students);
  const childNames = allChildren
    .map((c) => (
      c?.firstName ||
      c?.studentFirstName ||
      (c?.name ? String(c.name).split(' ')[0] : '') ||
      ''
    ).trim())
    .filter(Boolean);

  const formatChildNames = (names) => {
    if (names.length === 0) return '';
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} & ${names[1]}`;
    return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
  };

  const childDisplayName = formatChildNames(childNames);
  const childHeadlineName = childDisplayName ? childDisplayName.toUpperCase() : '';
  const primaryChild = allChildren[0] || {};
  const parentEmail =
    parentData?.email ||
    parentData?.parentEmail ||
    localStorage.getItem('parentEmail') ||
    '';

  // Dynamic Venue & Class details (no static fallbacks, use 'NA' or '-')
  const venueTitle = venue?.venueName || venue?.name || 'NA';
  const venueAddress = venue?.address || (venueTitle !== 'NA' ? venueTitle : 'NA');
  const classTime =
    selectedClass?.time ||
    (selectedClass?.startTime && selectedClass?.endTime ? `${selectedClass.startTime} - ${selectedClass.endTime}` : '-');
  const classLevel = selectedClass?.level || selectedClass?.className || 'NA';

  // Date parsing
  let classDayShort = '-';
  let dayNum = '-';
  let monthShort = '-';
  let monthFormatted = '-';

  if (selectedDate?.isoDate) {
    const parts = selectedDate.isoDate.split('-').map(Number);
    if (parts.length === 3) {
      const dt = new Date(parts[0], parts[1] - 1, parts[2]);
      classDayShort = dt.toLocaleDateString('en-GB', { weekday: 'short' });
      dayNum = String(parts[2]);
      monthShort = dt.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
      monthFormatted = dt.toLocaleDateString('en-GB', { month: 'short' });
    }
  } else if (selectedDate?.dayNum) {
    dayNum = String(selectedDate.dayNum);
    monthShort = (selectedDate.monthShort || '-').toUpperCase();
    monthFormatted = selectedDate.monthShort
      ? selectedDate.monthShort.charAt(0).toUpperCase() + selectedDate.monthShort.slice(1).toLowerCase()
      : '-';
    classDayShort = selectedDate.dayShort || '-';
  } else if (selectedClass?.day) {
    classDayShort = selectedClass.day.slice(0, 3);
  }

  // Plan calculations
  const planDuration = selectedPlan?.duration || '-';
  const singleMonthlyPrice = Number(
    selectedPlan?.monthlyPrice ||
    (selectedPlan?.price && selectedPlan?.duration ? selectedPlan.price / selectedPlan.duration : 0)
  );
  const totalChildren = allChildren.length || 1;
  const totalMonthlyPrice = singleMonthlyPrice > 0 ? (singleMonthlyPrice * totalChildren).toFixed(2) : '-';

  // Next direct debit date & kit details
  const nextDebitDate = selectedPlan?.nextMonthDirectDebit || 'NA';
  const kitSizes = (Array.isArray(kitsData) && kitsData.length > 0 ? kitsData : allChildren)
    .map((item) => item?.kitSize || item?.size || item?.starterPackSize)
    .filter(Boolean);
  const uniqueKitSizes = [...new Set(kitSizes)];
  const kitSize = uniqueKitSizes.length > 0 ? uniqueKitSizes.join(', ') : 'NA';
  const bookLevel = kitsData?.[0]?.bookLevel || (classLevel !== 'NA' ? classLevel : 'NA');

  // Action handlers
  const handleAddToCalendar = () => {
    const title = encodeURIComponent(`Samba Soccer Schools${venueTitle !== 'NA' ? ` - ${venueTitle}` : ''}`);
    const location = encodeURIComponent(venueAddress !== 'NA' ? venueAddress : '');
    const details = encodeURIComponent(
      `First session${childDisplayName ? ` for ${childDisplayName}` : ''}. Please arrive 10 minutes early wearing your Samba kit and bring your Skills Tracker book.`
    );
    window.open(
      `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&location=${location}&details=${details}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleOpenDirections = () => {
    const dest = encodeURIComponent(venueAddress !== 'NA' ? venueAddress : (venueTitle !== 'NA' ? venueTitle : ''));
    if (dest) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${dest}`, '_blank', 'noopener,noreferrer');
    }
  };

  const rawVideoUrl =
    bookingResult?.videoUrl ||
    bookingResult?.data?.videoUrl ||
    venue?.videoUrl ||
    import.meta.env?.VITE_ROAD_TO_RIO_VIDEO_URL ||
    '';
  const ytMatch = String(rawVideoUrl).match(
    /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  const explainerEmbedUrl = ytMatch
    ? `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1&rel=0`
    : '';

  return (
    <div className="py-6 sm:py-10 animate-badge-fade-in font-sans">
      <Container className="max-w-5xl px-4">
        {/* ========================================================= */}
        {/* 1. TOP HERO BANNER (Membership Confirmed)                 */}
        {/* ========================================================= */}
        <div className="relative rounded-[24px] sm:rounded-[32px] overflow-hidden bg-[#00A3E2] text-white p-6 sm:p-9 lg:p-10 shadow-sm min-h-[260px] sm:min-h-[290px] flex items-center">
          {/* Background curved green hill behind coach and child on the right */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none hidden sm:block"
            preserveAspectRatio="none"
            viewBox="0 0 100 100"
          >
            <path d="M 54 100 Q 75 75 100 36 L 100 100 Z" fill="#00D084" />
          </svg>

          {/* Right cutout image of coach crouching and child playing soccer */}
          <div className="absolute right-0 sm:right-4 lg:right-8 bottom-0 h-[90%] sm:h-[95%] lg:h-[98%] max-w-[52%] pointer-events-none hidden sm:flex items-end justify-end">
            <img
              src={HERO_COACH_IMG}
              alt="Samba coach and player"
              className="h-full w-auto object-contain object-bottom select-none"
            />
          </div>

          {/* Left content */}
          <div className="relative z-10 max-w-lg">
            {/* White circle with green checkmark */}
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white text-[#00D084] flex items-center justify-center mb-3 shadow-xs">
              <Check className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3.5]" />
            </div>

            {/* Small uppercase tag */}
            <span className="block text-[#FFE600] font-black text-[11px] sm:text-[12px] uppercase tracking-wider mb-1.5">
              MEMBERSHIP CONFIRMED
            </span>

            {/* Headline */}
            <h1
              className="text-[28px] sm:text-[36px] lg:text-[40px] font-bold text-white leading-[1.1]"
              style={{ fontFamily: "'Recoleta', 'Recline', Georgia, serif" }}
            >
              Welcome to Samba,
              {childHeadlineName ? (
                <>
                  <br />
                  <span className="relative font-gasoek font-normal inline-block text-[#FFE600] text-[38px] sm:text-[48px] lg:text-[56px] uppercase tracking-wide leading-none mt-1">
                    {childHeadlineName}!
                    <img
                      src={SWOOSH_WHITE}
                      alt=""
                      className="absolute -bottom-2 left-0 w-full h-[10px] sm:h-[12px] object-contain pointer-events-none"
                    />
                  </span>
                </>
              ) : (
                '!'
              )}
            </h1>

            {/* Email pill */}
            <div className="mt-4 sm:mt-5">
              <div className="bg-white/20 backdrop-blur-xs text-white text-[12px] sm:text-[13px] font-medium px-4 py-2 rounded-full inline-flex items-center gap-2 border border-white/25 max-w-full">
                <Mail className="w-3.5 h-3.5 text-white shrink-0" />
                <span className="truncate">
                  {parentEmail ? `Details sent to ${parentEmail}` : 'Details sent to your email'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 2. MAIN 2-COLUMN SECTION                                  */}
        {/* ========================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 mt-7 sm:mt-9 items-start">
          {/* ── LEFT COLUMN ── */}
          <div className="lg:col-span-6 space-y-6">
            {/* First Session Card */}
            <div className="bg-white rounded-[22px] border border-[#E2E8F0] p-5 sm:p-6 shadow-xs">
              <div className="flex items-start gap-4">
                {/* Yellow Date Square */}
                <div className="w-[70px] sm:w-[78px] h-[86px] sm:h-[92px] rounded-[16px] bg-[#FFE600] text-[#042C89] flex flex-col items-center justify-center font-black leading-none shrink-0 shadow-2xs">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-extrabold">
                    {classDayShort.toUpperCase()}
                  </span>
                  <span className="text-[30px] sm:text-[34px] font-black my-0.5 leading-none">
                    {dayNum}
                  </span>
                  <span className="text-[10px] sm:text-[11px] uppercase font-extrabold tracking-wider">
                    {monthShort}
                  </span>
                </div>

                {/* Session Details */}
                <div className="min-w-0 flex-1">
                  <span className="bg-[#E8FAF0] text-[#00D084] text-[11px] font-extrabold px-2.5 py-0.5 rounded-full inline-block mb-1">
                    First session
                  </span>
                  <h3 className="text-[17px] sm:text-[19px] font-extrabold text-[#042C89] leading-tight">
                    {venueTitle !== 'NA' && classLevel !== 'NA'
                      ? `${venueTitle} · ${classLevel}`
                      : venueTitle !== 'NA'
                      ? venueTitle
                      : classLevel !== 'NA'
                      ? classLevel
                      : 'NA'}
                  </h3>
                  <p className="text-[#797A88] text-[13px] sm:text-[14px] font-medium mt-1">
                    {childDisplayName ? `${childDisplayName} · ` : ''}{classDayShort !== '-' ? `${classDayShort} ` : ''}{classTime}
                  </p>
                  <p className="text-[#042C89] font-bold text-[13px] sm:text-[14px] mt-1.5 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-[#009EE2] stroke-[2]" fill="none" />
                    <span>
                      {planDuration !== '-' ? `${planDuration}-month plan` : '-'} - {totalMonthlyPrice !== '-' ? `£${totalMonthlyPrice}/month` : 'NA'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 mt-5 pt-1">
                <button
                  type="button"
                  onClick={handleAddToCalendar}
                  className="bg-[#EBF7FC] hover:bg-[#DDF1FB] text-[#002B9A] font-bold text-[12px] sm:text-[13px] py-2.5 px-3 sm:px-4 rounded-full flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#002B9A]" />
                  <span>Add to calendar</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenDirections}
                  className="bg-[#EBF7FC] hover:bg-[#DDF1FB] text-[#002B9A] font-bold text-[12px] sm:text-[13px] py-2.5 px-3 sm:px-4 rounded-full flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-[#002B9A]" />
                  <span>Directions</span>
                </button>
              </div>
            </div>

            {/* Road to Rio Video Card */}
            <div>
              <h3 className="font-bold text-[#042C89] text-[14px] sm:text-[15px] mb-3">
                Watch how the Road to Rio programme works
              </h3>
              <div
                onClick={() => setIsVideoModalOpen(true)}
                className="relative rounded-[22px] overflow-hidden bg-[#00A3E2] text-white p-6 sm:p-7 shadow-xs cursor-pointer group transition-all hover:shadow-md min-h-[210px] sm:min-h-[220px] flex flex-col justify-between"
              >
                {/* Background curved green hill on bottom-right */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  preserveAspectRatio="none"
                  viewBox="0 0 100 100"
                >
                  <path d="M 45 100 Q 68 72 100 30 L 100 100 Z" fill="#00D084" />
                </svg>

                {/* Right cutout image of coach and dribbling player */}
                <div className="absolute right-0 bottom-0 h-full max-w-[50%] pointer-events-none flex items-end justify-end">
                  <img
                    src={ROAD_TO_RIO_IMG}
                    alt="Road to Rio"
                    className="h-full w-auto object-contain object-bottom select-none group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                {/* Left content: Watch video row */}
                <div className="relative z-10 flex items-center gap-2.5">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white text-[#042C89] flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
                    <Play className="w-4 h-4 fill-[#042C89] text-[#042C89] ml-0.5" />
                  </div>
                  <span className="font-bold text-white text-xs sm:text-[13px]">
                    Watch video
                  </span>
                </div>

                {/* Title & subtitle */}
                <div className="relative z-10 mt-6 sm:mt-8">
                  <h4 className="font-gasoek text-[24px] sm:text-[28px] text-white font-normal leading-tight uppercase">
                    ROAD TO RIO
                  </h4>
                  <p className="text-white/95 text-[12px] sm:text-[13px] font-medium mt-0.5">
                    See how {childDisplayName || 'your child'} will progress at Samba
                  </p>

                  <span className="bg-[#042C89] text-white text-[10px] font-bold px-3 py-1 rounded-full inline-block mt-3">
                    Video
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN: What happens next ── */}
          <div className="lg:col-span-6 space-y-7 lg:pl-2">
            <div>
              <h2
                className="text-[28px] sm:text-[34px] font-bold text-[#042C89] leading-[1.05]"
                style={{ fontFamily: "'Recoleta', 'Recline', Georgia, serif" }}
              >
                What happens <br />
                <span className="relative inline-block text-[32px] sm:text-[40px] text-[#00A6E3] font-gasoek font-normal mt-1">
                  next.
                  <img
                    src={SWOOSH_YELLOW}
                    alt=""
                    className="absolute -bottom-1.5 left-0 w-full h-[10px] object-contain pointer-events-none"
                  />
                </span>
              </h2>
            </div>

            {/* Timeline Steps with continuous dashed vertical line */}
            <div className="relative pt-1 pl-1">
              {/* Continuous vertical dashed line connecting center of badge 1 to badge 3 */}
              <div className="absolute left-[13px] sm:left-[15px] top-[20px] bottom-[24px] w-0 border-l-2 border-dashed border-[#00D084]" />

              <div className="space-y-6">
                {/* Step 1 */}
                <div className="relative flex items-start gap-4">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#00D084] text-white font-black text-xs sm:text-[13px] flex items-center justify-center shrink-0 relative z-10 shadow-2xs">
                    1
                  </div>
                  <div className="pt-0.5">
                    <h4 className="font-extrabold text-[#042C89] text-[15px] sm:text-[16px] leading-tight">
                      Kit on its way
                    </h4>
                    <p className="text-[#797A88] text-[12px] sm:text-[13px] font-medium mt-0.5">
                      Size {kitSize} + {bookLevel} Skills Tracker book
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="relative flex items-start gap-4">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#00D084] text-white font-black text-xs sm:text-[13px] flex items-center justify-center shrink-0 relative z-10 shadow-2xs">
                    2
                  </div>
                  <div className="pt-0.5">
                    <h4 className="font-extrabold text-[#042C89] text-[15px] sm:text-[16px] leading-tight">
                      First session{dayNum !== '-' ? ` ${classDayShort} ${dayNum} ${monthFormatted}` : ' - NA'}
                    </h4>
                    <p className="text-[#797A88] text-[12px] sm:text-[13px] font-medium mt-0.5">
                      Wear the kit, bring the book
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="relative flex items-start gap-4">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#00D084] text-white font-black text-xs sm:text-[13px] flex items-center justify-center shrink-0 relative z-10 shadow-2xs">
                    3
                  </div>
                  <div className="pt-0.5">
                    <h4 className="font-extrabold text-[#042C89] text-[15px] sm:text-[16px] leading-tight">
                      Direct Debit from {nextDebitDate}
                    </h4>
                    <p className="text-[#797A88] text-[12px] sm:text-[13px] font-medium mt-0.5">
                      {totalMonthlyPrice !== '-' ? `£${totalMonthlyPrice} on the 1st of each month` : 'NA'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3 pt-2">
              <Link
                to="/bookings"
                className="w-full bg-[#042C89] hover:bg-[#032069] text-white font-bold text-[15px] sm:text-[16px] py-3.5 sm:py-4 rounded-full flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
              >
                <span>Go to my bookings</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </Link>

              <a
                href="https://wa.me/447400000000?text=Hi%2C%20I%20have%20a%20question%20about%20my%20Samba%20Soccer%20membership"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-white hover:bg-emerald-50/40 border-2 border-[#00D084] text-[#00D084] font-bold text-[14px] sm:text-[15px] py-3 sm:py-3.5 rounded-full flex items-center justify-center gap-2.5 shadow-2xs transition-all cursor-pointer"
              >
                <svg className="w-5 h-5 fill-[#00D084]" viewBox="0 0 24 24">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.043.072.043.419-.101.824z" />
                </svg>
                <span>Questions? WhatsApp us</span>
              </a>
            </div>
          </div>
        </div>
      </Container>

      {/* Explainer Video Modal */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
          <div className="absolute inset-0" onClick={() => setIsVideoModalOpen(false)} />
          <div className="relative bg-black rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl z-10 aspect-video">
            <button
              type="button"
              onClick={() => setIsVideoModalOpen(false)}
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Close video"
            >
              <X className="w-5 h-5" />
            </button>
            {explainerEmbedUrl ? (
              <iframe
                className="w-full h-full"
                src={explainerEmbedUrl}
                title="Samba Soccer Schools Membership Explainer"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#042C89] to-[#0A1E5C] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
                <h4 className="text-xl sm:text-2xl font-bold">
                  Watch how the Road to Rio programme works
                </h4>
                <p className="text-xs sm:text-sm text-white/80 max-w-md">
                  Explore player skills, session highlights, and coaching stories on our official Samba Soccer Schools YouTube channel.
                </p>
                <a
                  href="https://youtube.com/@sambasoccerschools"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#00D084] hover:bg-[#00b875] text-[#042C89] font-bold text-sm px-6 py-3 rounded-full transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Open Samba Soccer Schools on YouTube</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export { Step8Success as Step6Success };
export default Step8Success;
