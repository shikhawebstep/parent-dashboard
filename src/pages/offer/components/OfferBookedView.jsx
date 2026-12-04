import React from 'react';
import {
  Check,
  Mail,
  Calendar,
  Compass,
  ArrowRight,
  Phone,
  Star,
  UserCheck,
} from 'lucide-react';
import { addToCalendar } from '../../../utils/calendarHelper';

const SWOOSH_WHITE = '/Samba-connect-images/swoosh-underline-white.png';
const SWOOSH_YELLOW = '/Samba-connect-images/swoosh-underline-yellow.png';

const CONFETTI_PIECES = [
  { top: '18%', right: '38%', bg: '#0DD180' },
  { top: '24%', right: '34%', bg: '#FFDE14' },
  { top: '34%', right: '42%', bg: '#FFDE14' },
  { top: '42%', right: '38%', bg: '#FFFFFF' },
  { top: '32%', right: '24%', bg: '#0DD180' },
  { top: '22%', right: '18%', bg: '#0DD180' },
  { top: '32%', right: '14%', bg: '#FFFFFF' },
  { top: '16%', right: '11%', bg: '#0DD180' },
  { top: '36%', right: '19%', bg: '#FFDE14' },
  { top: '44%', right: '20%', bg: '#FFDE14' },
  { top: '52%', right: '24%', bg: '#FFFFFF' },
  { top: '38%', right: '8%', bg: '#FFFFFF' },
];

// "10:00" + 60 min  ->  "10:00 – 11:00am"
const formatTimeRange = (timeStr, durationMins = 60) => {
  const raw = String(timeStr || '').trim();
  if (!raw) return '';
  const m = raw.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap]m)?$/i);
  if (!m) return raw;

  let h = parseInt(m[1], 10);
  const min = parseInt(m[2] || '0', 10);
  const meridiem = m[3] ? m[3].toLowerCase() : null;
  if (meridiem === 'pm' && h < 12) h += 12;
  if (meridiem === 'am' && h === 12) h = 0;
  if (h > 23 || min > 59) return raw;

  const startTotal = h * 60 + min;
  const endTotal = (startTotal + (Number(durationMins) || 60)) % (24 * 60);

  const toParts = (total) => {
    const hh = Math.floor(total / 60);
    const mm = total % 60;
    return {
      text: `${hh % 12 === 0 ? 12 : hh % 12}:${String(mm).padStart(2, '0')}`,
      suffix: hh >= 12 ? 'pm' : 'am',
    };
  };

  const s = toParts(startTotal);
  const e = toParts(endTotal);
  return s.suffix === e.suffix
    ? `${s.text} – ${e.text}${e.suffix}`
    : `${s.text}${s.suffix} – ${e.text}${e.suffix}`;
};

export function OfferBookedView({
  isBirthday,
  bookingConfirmation,
  selectedPackage,
  selectedSlot,
  locationValue,
  addressValue,
  students = [],
  parents = [],
  onGoToBookings,
}) {
  const childNames = students
    .map((s) => String(s?.studentFirstName || '').trim())
    .filter(Boolean);
  const childDisplay = childNames.join(' & ');
  const primaryChildName = childNames[0] || '';
  const parentEmail = parents?.[0]?.parentEmail || '';

  const firstSessionDate =
    bookingConfirmation?.sessions?.[0]?.sessionDate ||
    bookingConfirmation?.sessions?.[0]?.date ||
    bookingConfirmation?.date ||
    selectedSlot?.date ||
    '';
  const firstSessionTime =
    bookingConfirmation?.sessions?.[0]?.sessionTime ||
    bookingConfirmation?.sessions?.[0]?.time ||
    bookingConfirmation?.time ||
    selectedSlot?.time ||
    '';

  const sessionDuration =
    selectedPackage?.sessionDuration || bookingConfirmation?.sessionDuration || 60;
  const timeDisplay = isBirthday
    ? firstSessionTime
    : formatTimeRange(firstSessionTime, sessionDuration);

  let dayShort = 'DAY';
  let dayLong = '';
  let dayNum = '--';
  let monthShort = 'MON';
  let monthFormatted = '';
  if (firstSessionDate) {
    const dt = new Date(firstSessionDate);
    if (!Number.isNaN(dt.getTime())) {
      dayShort = dt.toLocaleDateString('en-GB', { weekday: 'short' });
      dayLong = dt.toLocaleDateString('en-GB', { weekday: 'long' });
      dayNum = String(dt.getDate());
      monthShort = dt.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
      monthFormatted = dt.toLocaleDateString('en-GB', { month: 'short' });
    }
  }

  const coachObj =
    bookingConfirmation?.coach && typeof bookingConfirmation.coach === 'object'
      ? bookingConfirmation.coach
      : null;
  const coachLabel = bookingConfirmation?.coach
    ? typeof bookingConfirmation.coach === 'string'
      ? bookingConfirmation.coach
      : `${coachObj?.firstName || ''} ${coachObj?.lastName || ''}`.trim()
    : '';
  const coachFirstName = coachObj?.firstName || (coachLabel ? coachLabel.split(' ')[0] : '');
  const coachDisplayName = coachFirstName
    ? `Coach ${coachFirstName}`
    : coachLabel || 'Assigned Samba Coach';
  const coachPhone = coachObj?.phone || coachObj?.phoneNumber || '';
  const coachEmail = coachObj?.email || '';

  const pkgName =
    bookingConfirmation?.packageName ||
    selectedPackage?.packageName ||
    selectedPackage?.name ||
    '';
  const sessionsCount =
    (Array.isArray(bookingConfirmation?.sessions) && bookingConfirmation.sessions.length) ||
    selectedPackage?.numberOfSessions ||
    0;

  const amountPaid = Number(
    bookingConfirmation?.finalAmount ??
    selectedPackage?.finalAmount ??
    selectedPackage?.baseAmount ??
    0
  ).toFixed(2);

  const handleOpenDirections = () => {
    const dest = encodeURIComponent(addressValue || locationValue || '');
    if (dest) {
      window.open(
        `https://www.google.com/maps/dir/?api=1&destination=${dest}`,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  return (
    <div className="px-0 sm:px-5 mx-auto space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Top Cyan/Green Confirmed Hero Banner */}
      <div className="relative -mx-4 -mt-6 sm:mx-0 sm:mt-0 rounded-none sm:rounded-[28px] overflow-hidden bg-[#00A3E2] text-white p-6 py-8 sm:p-9 lg:p-10 shadow-sm min-h-[240px] flex items-center justify-center sm:justify-start text-center sm:text-left">
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <path d="M 68 100 Q 82 72 100 32 L 100 100 Z" fill="#00D084" />
        </svg>

        {/* Confetti accents */}
        <div className="absolute inset-0 pointer-events-none">
          {CONFETTI_PIECES.map((c, idx) => (
            <span
              key={idx}
              className="absolute w-3 h-1 rounded-full"
              style={{ top: c.top, right: c.right, backgroundColor: c.bg }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-xl mx-auto sm:mx-0">
          <div className="w-12 h-12 sm:w-[56px] sm:h-[56px] rounded-full bg-white text-[#00D084] flex items-center justify-center mb-3 mx-auto sm:mx-0 shadow-xs">
            <Check className="w-6 h-6 stroke-[3.5]" />
          </div>

          <span className="block text-[#FFDE14] font-bold text-[11px] sm:text-[12px] uppercase tracking-wider mb-1.5">
            {isBirthday ? 'BIRTHDAY PARTY BOOKED' : 'ONE TO ONE BOOKED'}
          </span>

          <h1 className="text-[26px] sm:text-[34px] lg:text-[38px] font-bold text-white leading-[1.1] font-recline">
            {primaryChildName
              ? `${primaryChildName}’s ${isBirthday ? 'birthday party is' : 'first session is'}`
              : isBirthday
                ? 'Your birthday party is'
                : 'Your first session is'}
            <br />
            <span className="relative inline-block font-gasoek font-normal text-[#FFDE14] text-[38px] sm:text-[46px] lg:text-[52px] uppercase leading-none mt-1">
              BOOKED!
              <img
                src={SWOOSH_WHITE}
                alt=""
                className="block w-0 min-w-full h-[10px] sm:h-[12px] object-fill -mt-0.5 pointer-events-none select-none"
              />
            </span>
          </h1>

          <div className="mt-5">
            <div className="bg-white/20 backdrop-blur-xs text-white text-[12px] sm:text-[14px] font-semibold px-4 py-2 rounded-full inline-flex items-center gap-2 border border-white/20">
              <Mail className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="font-semibold">
                {parentEmail ? `Receipt sent to ${parentEmail}` : 'Receipt sent to your email'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Details Below */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
        {/* Left Column: Session Card + Coach Card */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-white rounded-[22px] border border-[#E6EAF3] p-5 sm:p-6 shadow-xs">
            <div className="flex items-start gap-4">
              <div className="w-[70px] sm:w-[74px] h-[84px] sm:h-[88px] rounded-[16px] bg-[#FFDE14] text-[#042C89] flex flex-col items-center justify-center font-black leading-none shrink-0">
                <span className="text-[10px] uppercase tracking-wider font-extrabold">
                  {dayShort.toUpperCase()}
                </span>
                <span className="font-gasoek font-normal text-[30px] sm:text-[32px] my-0.5 leading-none">
                  {dayNum}
                </span>
                <span className="text-[10px] uppercase font-extrabold tracking-wider">
                  {monthShort}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <span className="bg-[#E8FAF0] text-[#059669] text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full inline-block">
                  {isBirthday ? 'Party date' : 'First session'}
                </span>
                <h3 className="text-[17px] sm:text-[18px] font-extrabold text-[#042C89] leading-tight">
                  {[locationValue, pkgName].filter(Boolean).join(' · ') || 'Booking Confirmed'}
                </h3>
                <p className="text-[#797A88] text-[12.5px] sm:text-[13px] font-medium">
                  {[childDisplay, timeDisplay ? `${dayShort} ${timeDisplay}` : '']
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p className="text-[#042C89] font-bold text-[12.5px] sm:text-[13px] flex items-center gap-1.5 pt-0.5">
                  <Star className="w-3.5 h-3.5 text-[#00A6E3] shrink-0" />
                  <span>
                    {sessionsCount ? `${sessionsCount} sessions · ` : ''}£{amountPaid} paid
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-5">
              {firstSessionDate && (
                <button
                  type="button"
                  onClick={() =>
                    addToCalendar({
                      title: isBirthday
                        ? 'Samba Soccer Birthday Party'
                        : 'Samba 1-to-1 Coaching Session',
                      description: `${pkgName || 'Booking'} at ${locationValue}`,
                      location: [locationValue, addressValue].filter(Boolean).join(', '),
                      date: firstSessionDate,
                      time: firstSessionTime,
                    })
                  }
                  className="bg-[#EBF7FC] hover:bg-[#DDF1FB] text-[#042C89] font-bold text-[12.5px] py-2.5 px-4 rounded-full flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Add to calendar</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenDirections}
                className="bg-[#EBF7FC] hover:bg-[#DDF1FB] text-[#042C89] font-bold text-[12.5px] py-2.5 px-4 rounded-full flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Directions</span>
              </button>
            </div>
          </div>

          {/* Mint Coach Card */}
          <div className="bg-[#E7FAF2] rounded-[22px] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-white text-[#00A6E3] flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[11.5px] font-bold text-[#067A4B]">
                  Your coach
                </span>
                <h4 className="text-[16px] font-extrabold text-[#042C89]">
                  {coachDisplayName}
                </h4>
              </div>
            </div>

            {(coachPhone || coachEmail) && (
              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pt-1 text-[14px] font-semibold text-[#042C89]">
                {coachPhone && (
                  <a
                    href={`tel:${coachPhone}`}
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#00A6E3]" />
                    <span>{coachPhone}</span>
                  </a>
                )}
                {coachEmail && (
                  <a
                    href={`mailto:${coachEmail}`}
                    className="inline-flex items-center gap-1.5 hover:underline"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#00A6E3]" />
                    <span>{coachEmail}</span>
                  </a>
                )}
              </div>
            )}

            <p className="text-[12px] text-[#34353B]">
              {coachFirstName
                ? `Message ${coachFirstName} to move a session.`
                : 'Your coach details are also saved in Samba Connect under My bookings.'}
            </p>
          </div>
        </div>

        {/* Right Column: What happens next */}
        <div className="lg:col-span-6 space-y-6 lg:pl-3">
          <div>
            <h2 className="text-[26px] sm:text-[28px] font-recline font-bold text-[#042C89] leading-[1.08]">
              What happens
              <br />
              <span className="relative inline-block font-gasoek font-normal text-[#00A6E3] text-[34px] sm:text-[30px] leading-none mt-1">
                next.
                <img
                  src={SWOOSH_YELLOW}
                  alt=""
                  className="block w-full h-[10px] object-fill -mt-0.5 pointer-events-none select-none"
                />
              </span>
            </h2>
          </div>

          <div className="relative pt-1 pl-1">
            <div className="absolute left-[14px] top-[18px] bottom-[22px] w-0 border-l-2 border-dashed border-[#00D084]" />

            <div className="space-y-6">
              <div className="relative flex items-start gap-4">
                <div className="w-7 h-7 rounded-full bg-[#00D084] text-white font-black text-[12px] flex items-center justify-center shrink-0 relative z-10">
                  1
                </div>
                <div className="pt-0.5">
                  <h4 className="font-bold text-[#042C89] text-[16px] leading-tight">
                    Your coach says hello
                  </h4>
                  <p className="text-[#797A88] text-[14px] mt-0.5">
                    {coachFirstName || 'Your coach'} texts you before{' '}
                    {dayLong || 'your first session'}
                  </p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-7 h-7 rounded-full bg-[#00D084] text-white font-black text-[12px] flex items-center justify-center shrink-0 relative z-10">
                  2
                </div>
                <div className="pt-0.5">
                  <h4 className="font-bold text-[#042C89] text-[16px] leading-tight">
                    {isBirthday ? 'Party day' : 'First session'}
                    {dayNum !== '--' ? ` ${dayShort} ${dayNum} ${monthFormatted}` : ''}
                  </h4>
                  <p className="text-[#797A88] text-[14px] mt-0.5">
                    {isBirthday
                      ? 'Our coaches handle everything on the day'
                      : 'Bring a ball, water and trainers'}
                  </p>
                </div>
              </div>

              <div className="relative flex items-start gap-4">
                <div className="w-7 h-7 rounded-full bg-[#00D084] text-white font-black text-[12px] flex items-center justify-center shrink-0 relative z-10">
                  3
                </div>
                <div className="pt-0.5">
                  <h4 className="font-bold text-[#042C89] text-[16px] leading-tight">
                    {isBirthday ? 'Party memories' : 'Progress report'}
                  </h4>
                  <p className="text-[#797A88] text-[14px] mt-0.5">
                    {isBirthday
                      ? 'View your booking anytime in Samba Connect'
                      : 'After each session, in Samba Connect'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToBookings}
            className="w-full h-[56px] rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[15px] inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <span>Go to my bookings</span>
            <ArrowRight size={15} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}