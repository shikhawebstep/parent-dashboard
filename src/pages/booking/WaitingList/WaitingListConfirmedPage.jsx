import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Clock, Mail, User, ArrowRight } from 'lucide-react';
import Loader from '../../../components/Loader';
import { exchangeHandoff } from '../../../services/venueService';
import { useProfile } from '../../../context/ProfileContext';

const YELLOW_SPLASH = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class/yellow.png';

// "Mon 6 – Thu 9 Apr" -> { day: 'MON', date: '6', month: 'APR' }
const parseDateBadge = (dates = '') => {
  const first = dates.match(/^([A-Za-z]{3})[A-Za-z]*\.?,?\s+(\d{1,2})/);
  const month = dates.match(/([A-Za-z]{3})[A-Za-z]*\.?\s*$/);
  if (!first) return null;
  return {
    day: first[1].toUpperCase(),
    date: first[2],
    month: month ? month[1].toUpperCase() : '',
  };
};

const ordinal = (n) => {
  const num = Number(n);
  if (!num) return '';
  const s = ['th', 'st', 'nd', 'rd'];
  const v = num % 100;
  return `${num}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

const WaitingListConfirmedPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { setProfile, fetchProfileData } = useProfile() || {};
  const processedRef = useRef(null);

  const params = new URLSearchParams(location.search);
  const code = params.get('code');
  const shortCode = params.get('short_code');
  const childNameParam = params.get('childName') || '';
  const campNameParam = params.get('campName') || '';
  const venueNameParam = params.get('venueName') || '';
  const datesParam = params.get('dates') || '';
  const ageGroupParam = params.get('ageGroup') || '';
  const emailParam = params.get('email') || '';
  const positionParam = params.get('position') || '';

  // Optional "spaces nearby" data
  const nearbyVenueParam = params.get('nearbyVenue') || '';
  const nearbyDatesParam = params.get('nearbyDates') || '';
  const nearbyDistanceParam = params.get('nearbyDistance') || '';
  const nearbyGroupParam = params.get('nearbyGroup') || '';
  const nearbySpacesParam = params.get('nearbySpaces') || '';

  const [loading, setLoading] = useState(Boolean(code));
  const [kids, setKids] = useState(() =>
    childNameParam
      ? [
          {
            firstName: childNameParam.split(' ')[0],
            lastName: childNameParam.split(' ').slice(1).join(' '),
          },
        ]
      : []
  );
  const [email, setEmail] = useState(
    () => emailParam || localStorage.getItem('parentEmail') || ''
  );
  const [campInfo, setCampInfo] = useState({
    campName: campNameParam || 'Holiday Camp',
    venueName: venueNameParam || 'Samba Venue',
    dates: datesParam || '',
    ageGroup: ageGroupParam || '',
  });

  useEffect(() => {
    if (!code || processedRef.current === code) {
      setLoading(false);
      return;
    }
    processedRef.current = code;

    const runHandoff = async () => {
      try {
        const res = await exchangeHandoff({ code, shortCode: shortCode || undefined });
        const token = res?.token || res?.data?.token;
        const admin = res?.data?.admin || res?.admin || res?.data?.parent;
        const draft = res?.data?.draft?.payload || res?.data?.draft || res?.draft;
        const preview = res?.data?.paymentPreview || res?.paymentPreview;

        if (token) {
          localStorage.setItem('parentToken', token);
          localStorage.setItem('token', token);
        }
        if (admin) {
          localStorage.setItem('parentData', JSON.stringify(admin));
          if (admin.email) {
            localStorage.setItem('parentEmail', admin.email);
            setEmail(admin.email);
          }
        }
        if (typeof fetchProfileData === 'function') fetchProfileData();
        if (typeof setProfile === 'function' && admin) setProfile(admin);

        if (Array.isArray(draft?.students) && draft.students.length > 0) {
          setKids(
            draft.students.map((s) => ({
              firstName: s.studentFirstName || s.firstName || '',
              lastName: s.studentLastName || s.lastName || '',
              age: s.age,
            }))
          );
        }

        if (preview) {
          setCampInfo((prev) => ({
            campName: preview.holidayCamp?.name || prev.campName,
            venueName: preview.venue?.name || prev.venueName,
            dates: prev.dates,
            ageGroup: preview.classSchedule?.className || prev.ageGroup,
          }));
        }
      } catch (err) {
        console.warn('[WaitingListConfirmedPage] handoff exchange failed:', err);
      } finally {
        setLoading(false);
      }
    };

    runHandoff();
  }, [code, shortCode, fetchProfileData, setProfile]);

  if (loading) return <Loader />;

  const childNames = kids.map((k) => k.firstName).filter(Boolean);
  const displayName =
    childNames.length > 1
      ? `${childNames.slice(0, -1).join(', ')} & ${childNames[childNames.length - 1]}`
      : childNames[0] || 'Your child';

  const badge = parseDateBadge(campInfo.dates);
  const positionLabel = positionParam
    ? `${ordinal(positionParam) || positionParam} in line`
    : 'Priority queue';

  const nearbyMeta = [
    nearbyDistanceParam,
    nearbyGroupParam,
    nearbySpacesParam ? `${nearbySpacesParam} left` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const steps = [
    { num: 1, title: 'We text and email you', desc: 'Only between 7am and 7pm' },
    { num: 2, title: 'You have 3 hours to book', desc: 'Pay in Samba Connect to confirm' },
    { num: 3, title: 'Miss it? It goes to the next family', desc: 'You can rejoin the list any time' },
  ];

  const handleLeaveList = () => {
    // TODO: wire leave-waiting-list API here, then navigate
    navigate('/bookings');
  };

  return (
    <div className="py-5 max-w-5xl mx-auto space-y-5 animate-fadeIn">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-[28px] bg-[#00A6E3] text-white px-6 sm:px-9 py-7 sm:py-9 min-h-[230px] sm:min-h-[270px] flex items-center">
        {/* Green curve bottom-right */}
        <div className="hidden sm:block absolute -right-16 -bottom-32 w-[420px] h-[320px] rounded-full bg-[#0DD180] pointer-events-none" />

        <div className="relative z-10 max-w-[420px] space-y-3">
          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#00A6E3]">
            <Clock size={20} strokeWidth={2.5} />
          </div>

          <div>
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#FFDE14]">
              Confirmation
            </p>
            <h1 className="text-[22px] sm:text-[28px] font-recline font-bold text-white leading-tight mt-1">
              {displayName} {childNames.length > 1 ? 'are' : 'is'} on the
            </h1>
            <div className="relative inline-block mt-1">
              <span className="text-[30px] sm:text-[40px] font-gasoek font-normal text-[#FFDE14] leading-none tracking-wide">
                WAITING LIST!
              </span>
              <img
                src={YELLOW_SPLASH}
                alt=""
                className="w-full h-2 object-fill mt-1 pointer-events-none"
              />
            </div>
          </div>

          {email && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 text-[11px] sm:text-[12px] font-semibold text-white">
              <Mail size={12} />
              <span>Details sent to {email}</span>
            </div>
          )}
        </div>

        <img
          src="/Samba-connect-images/samba.png"
          alt=""
          className="hidden sm:block absolute right-6 bottom-0 h-[96%] w-auto object-contain pointer-events-none select-none z-10"
        />
      </div>

      {/* 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-x-8 gap-y-6 items-start">
        {/* Left Column */}
        <div className="space-y-4">
          {/* Camp card */}
          <div className="bg-white rounded-[20px] border border-[#E2E8F0] p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-[64px] h-[80px] rounded-xl bg-[#FFDE14] text-[#042C89] flex flex-col items-center justify-center shrink-0 leading-none">
                {badge ? (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wide">{badge.day}</span>
                    <span className="text-[30px] font-gasoek font-normal my-1">{badge.date}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wide">{badge.month}</span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] font-bold uppercase tracking-wide">CAMP</span>
                    <span className="text-[24px] font-gasoek font-normal mt-1">WL</span>
                  </>
                )}
              </div>

              <div className="min-w-0 space-y-1 pt-0.5">
                <h3 className="text-[15px] sm:text-[17px] font-bold text-[#042C89] leading-snug">
                  {campInfo.campName}
                </h3>
                <p className="text-[11px] sm:text-[12px] text-[#797A88]">
                  {campInfo.venueName}
                  {campInfo.dates ? ` · ${campInfo.dates}` : ''}
                </p>
                <p className="text-[11px] sm:text-[12px] font-semibold text-[#042C89] flex items-center gap-1.5 pt-1">
                  <User size={12} className="text-[#00A6E3]" />
                  <span>
                    {displayName}
                    {campInfo.ageGroup ? ` · ${campInfo.ageGroup}` : ''}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between px-4 py-2.5 rounded-full bg-[#FFF3DC] text-[#9A5B00] text-[11px] sm:text-[12px] font-bold">
              <span className="inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F5A524]" />
                <span>Waiting list</span>
              </span>
              <span>{positionLabel}</span>
            </div>
          </div>

          {/* Spaces nearby */}
          <div className="rounded-[20px] bg-[#E6F8EE] p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <p className="text-[13px] font-bold text-[#047857]">Can't wait? Spaces nearby</p>
              {nearbyVenueParam && (
                <p className="text-[13px] sm:text-[14px] font-bold text-[#042C89] pt-1">
                  {nearbyVenueParam}
                  {nearbyDatesParam ? ` · ${nearbyDatesParam}` : ''}
                </p>
              )}
              {nearbyMeta && <p className="text-[11px] text-[#5B6B7A]">{nearbyMeta}</p>}
              <p className="text-[10px] sm:text-[11px] text-[#047857] pt-1">
                Booking there keeps {displayName} on this list too.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/holiday-camps')}
              className="shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[12px] sm:text-[13px] font-bold transition-colors cursor-pointer"
            >
              <span>View</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          <div>
            <h2 className="text-[20px] sm:text-[24px] font-recline font-bold text-[#042C89] leading-tight">
              If a place
            </h2>
            <div className="relative inline-block">
              <span className="text-[22px] sm:text-[28px] font-gasoek font-normal text-[#00A6E3] leading-none">
                opens.
              </span>
              <img
                src={YELLOW_SPLASH}
                alt=""
                className="w-full h-2 object-fill mt-0.5 pointer-events-none"
              />
            </div>
          </div>

          <div className="pt-2">
            {steps.map((step, i) => {
              const isLast = i === steps.length - 1;
              return (
                <div key={step.num} className="flex items-stretch gap-3.5">
                  <div className="flex flex-col items-center shrink-0">
                    <span className="w-7 h-7 rounded-full bg-[#0DD180] text-white text-[12px] font-bold flex items-center justify-center">
                      {step.num}
                    </span>
                    {!isLast && (
                      <span className="flex-1 w-0 border-l-2 border-dashed border-[#0DD180] my-1 min-h-[22px]" />
                    )}
                  </div>
                  <div className={isLast ? '' : 'pb-5'}>
                    <p className="text-[13px] sm:text-[14px] font-bold text-[#042C89] leading-tight">
                      {step.title}
                    </p>
                    <p className="text-[11px] sm:text-[12px] text-[#797A88] mt-0.5">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[13px] font-bold transition-colors cursor-pointer"
            >
              <span>Go to my bookings</span>
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              onClick={handleLeaveList}
              className="inline-flex items-center px-6 py-3 rounded-full bg-[#E8F4FC] hover:bg-[#D6ECFA] text-[#042C89] text-[13px] font-bold transition-colors cursor-pointer"
            >
              Leave the waiting list
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WaitingListConfirmedPage;