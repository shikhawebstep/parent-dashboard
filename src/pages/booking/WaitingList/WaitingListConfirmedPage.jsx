import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Clock, Mail, User, ArrowRight } from 'lucide-react';
import Loader from '../../../components/Loader';
import { exchangeHandoff } from '../../../services/venueService';
import { useProfile } from '../../../context/ProfileContext';

const YELLOW_SPLASH = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class/yellow.png';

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

  const [loading, setLoading] = useState(Boolean(code));
  const [kids, setKids] = useState(() =>
    childNameParam ? [{ firstName: childNameParam.split(' ')[0], lastName: childNameParam.split(' ').slice(1).join(' ') }] : []
  );
  const [email, setEmail] = useState(() => emailParam || localStorage.getItem('parentEmail') || '');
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

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6 animate-fadeIn">
      {/* Blue Hero Confirmation Banner */}
      <div className="relative overflow-hidden rounded-[28px] bg-[#00A6E3] text-white p-6 sm:p-8 lg:p-10 shadow-sm">
        <img
          src="/Samba-connect-images/samba.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
        />
        <div className="relative z-10 max-w-lg space-y-4">
          <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center text-[#00A6E3] shadow-xs">
            <Clock size={22} strokeWidth={2.5} />
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-white/90">
              CONFIRMATION
            </p>
            <h1 className="text-[26px] sm:text-[34px] font-recline font-bold text-white leading-tight mt-1">
              {displayName} {childNames.length > 1 ? 'are' : 'is'} on the
            </h1>
            <div className="relative inline-block mt-0.5">
              <span className="text-[30px] sm:text-[42px] font-gasoek font-normal text-[#FFDE14] leading-none tracking-wide">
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
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-xs border border-white/25 text-[12px] sm:text-[13px] font-semibold text-white">
              <Mail size={14} />
              <span>Details sent to {email}</span>
            </div>
          )}
        </div>

        <img
          src="/Samba-connect-images/samba.png"
          alt=""
          className="hidden sm:block absolute right-4 bottom-0 h-[92%] w-auto object-contain pointer-events-none select-none"
        />
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6 items-start">
        {/* Left Column: Camp Card */}
        <div className="space-y-4">
          <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#FFDE14] text-[#042C89] flex flex-col items-center justify-center shrink-0 font-bold leading-tight">
                <span className="text-[10px] uppercase tracking-wider">CAMP</span>
                <span className="text-[22px] font-extrabold leading-none">WL</span>
              </div>

              <div className="min-w-0 space-y-1">
                <h3 className="text-[16px] sm:text-[18px] font-bold text-[#042C89] leading-snug">
                  {campInfo.campName}
                </h3>
                <p className="text-[12px] sm:text-[13px] text-[#797A88]">
                  {campInfo.venueName}
                  {campInfo.dates ? ` · ${campInfo.dates}` : ''}
                </p>
                <p className="text-[12px] sm:text-[13px] font-semibold text-[#042C89] flex items-center gap-1.5 pt-0.5">
                  <User size={13} className="text-[#00A6E3]" />
                  <span>
                    {displayName}
                    {campInfo.ageGroup ? ` · ${campInfo.ageGroup}` : ''}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#FFF6E5] text-[#9A5B00] text-[12px] sm:text-[13px] font-bold">
              <span className="inline-flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#F5A524]" />
                <span>Waiting list</span>
              </span>
              <span>Priority queue</span>
            </div>
          </div>

          <div className="rounded-[24px] bg-[#ECFDF5] border border-[#A7F3D0] p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-bold text-[#065F46]">
                Want to explore other camps?
              </p>
              <p className="text-[12px] text-[#047857] mt-0.5">
                Booking elsewhere keeps {displayName} on this list too.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/holiday-camps')}
              className="shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[13px] font-bold transition-colors cursor-pointer"
            >
              <span>View</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Right Column: If a place opens */}
        <div className="space-y-5">
          <div>
            <h2 className="text-[22px] sm:text-[26px] font-recline font-bold text-[#042C89] leading-tight">
              If a place
            </h2>
            <div className="relative inline-block">
              <span className="text-[26px] sm:text-[32px] font-gasoek font-normal text-[#00A6E3] leading-none">
                opens.
              </span>
              <img
                src={YELLOW_SPLASH}
                alt=""
                className="w-full h-2 object-fill mt-0.5 pointer-events-none"
              />
            </div>
          </div>

          <div className="space-y-4">
            {[
              { num: 1, title: 'We text and email you', desc: 'Only between 7am and 7pm' },
              { num: 2, title: 'You have 3 hours to book', desc: 'Pay in Samba Connect to confirm' },
              { num: 3, title: 'Miss it? It goes to the next family', desc: 'You can rejoin the list any time' },
            ].map((step) => (
              <div key={step.num} className="flex items-start gap-3.5">
                <span className="w-7 h-7 rounded-full bg-[#0DD180] text-white text-[13px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {step.num}
                </span>
                <div>
                  <p className="text-[14px] sm:text-[15px] font-bold text-[#042C89]">{step.title}</p>
                  <p className="text-[12px] sm:text-[13px] text-[#797A88]">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[14px] font-bold transition-colors cursor-pointer"
            >
              <span>Go to my bookings</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => navigate('/holiday-camps')}
              className="inline-flex items-center px-6 py-3 rounded-full bg-[#E8F4FC] hover:bg-[#D6ECFA] text-[#042C89] text-[14px] font-bold transition-colors cursor-pointer"
            >
              Browse Holiday Camps
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WaitingListConfirmedPage;
