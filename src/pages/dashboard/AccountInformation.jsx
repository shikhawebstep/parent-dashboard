import { useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Clock, MapPin, Calendar, Check, AlertCircle, Sparkles } from "lucide-react";
import { useProfile } from "../../context/ProfileContext";
import { useSkill } from "../../context/SkillContext";
import { useCommon } from "../../context/CommonContext";
import Loader from "../../components/Loader";
import CantMakeItModal from "../../components/modals/CantMakeItModal";

const CARD = "bg-white rounded-[28px] p-6 lg:p-8 border border-[#042C89]/10 shadow-xs";
const LABEL = "text-[11px] font-bold text-[#00A6E3] uppercase tracking-wide";
const TRACK = "w-full h-2.5 bg-[#E6ECF7] rounded-full overflow-hidden";
const BTN_BASE =
  "min-h-[44px] rounded-full bg-[#E6F4FB] hover:bg-[#dbe7f7] text-[#042C89] font-bold flex items-center justify-center gap-2 transition";
const SOFT_BTN = `${BTN_BASE} px-6 text-[14px]`;
const ROW_BTN = `${BTN_BASE} flex-1 min-w-0 px-3 xl:px-5 text-xs font-bold xl:text-[13px] whitespace-nowrap`;

const MONTH_NAMES = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

const AccountInformation = () => {
  const navigate = useNavigate();
  const { profile, fetchProfileData, loading: profileLoading } = useProfile();
  const { skill, fetchSkillData } = useSkill();
  const { surveys, fetchSurveys } = useCommon();

  const [isCantMakeItOpen, setIsCantMakeItOpen] = useState(false);
  const [extraCredits, setExtraCredits] = useState(0);

  useEffect(() => {
    fetchProfileData?.();
    fetchSkillData?.();
    fetchSurveys?.();
  }, [fetchProfileData, fetchSkillData, fetchSurveys]);

  // Read stored parentData as fallback
  const parentData = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("parentData")) || null;
    } catch {
      return null;
    }
  }, []);

  // Dynamic user details
  const parentMeta = profile?.adminMeta?.parents?.[0];
  const firstName =
    profile?.accountInfo?.firstName ||
    parentMeta?.parentFirstName ||
    parentData?.firstName ||
    "Parent";

  // Dynamic registered students
  const students = useMemo(() => {
    if (Array.isArray(profile?.students) && profile.students.length > 0) {
      return profile.students;
    }
    if (Array.isArray(profile?.adminMeta?.students) && profile.adminMeta.students.length > 0) {
      return profile.adminMeta.students;
    }
    return [];
  }, [profile]);

  const childNames = students
    .map((s) => (s.studentFirstName || s.firstName || "").trim())
    .filter(Boolean);

  const childrenNamesText =
    childNames.length === 0
      ? "your family"
      : childNames.length === 1
      ? childNames[0]
      : `${childNames.slice(0, -1).join(", ")} and ${childNames[childNames.length - 1]}`;

  const primaryChild = students[0];
  const primaryChildName = primaryChild?.studentFirstName || primaryChild?.firstName || "Leo";

  // Dynamic bookings extraction
  const allBookings = useMemo(() => {
    if (Array.isArray(profile?.bookings)) return profile.bookings;
    if (profile?.groupedBookings && typeof profile.groupedBookings === "object") {
      return Object.values(profile.groupedBookings).filter(Array.isArray).flat();
    }
    return profile?.combinedBookings || [];
  }, [profile]);

  // Find active weekly class membership
  const activeMembership = useMemo(() => {
    return (
      allBookings.find(
        (b) =>
          /membership/i.test(b?.serviceType || b?.planType || "") &&
          b?.status !== "cancelled"
      ) ||
      allBookings.find((b) => b?.status !== "cancelled") ||
      null
    );
  }, [allBookings]);

  // Find upcoming session
  const upcomingSession = useMemo(() => {
    return (
      allBookings.find(
        (b) =>
          b?.status !== "cancelled" &&
          !/camp/i.test(b?.serviceType || "")
      ) ||
      allBookings.find((b) => b?.status !== "cancelled") ||
      null
    );
  }, [allBookings]);

  // Calculate dynamic next session date details
  const sessionDateInfo = useMemo(() => {
    // If upcomingSession has a specific date string, parse it
    const dateSource =
      upcomingSession?.nextSessionDate ||
      upcomingSession?.startDate ||
      upcomingSession?.date;

    const d = dateSource ? new Date(dateSource) : new Date();
    // Default to upcoming Tuesday if no date or past
    if (!dateSource || isNaN(d.getTime())) {
      // Find next Tuesday as default anchor matching design
      const current = new Date();
      const day = current.getDay();
      const diff = (2 + 7 - day) % 7 || 7;
      d.setDate(current.getDate() + diff);
    }

    const dayName = DAY_NAMES[d.getDay()] || "TUE";
    const dayNum = String(d.getDate()).padStart(2, "0");
    const monthShort = MONTH_NAMES[d.getMonth()] || "OCT";

    // Relative day badge
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sessionDay = new Date(d);
    sessionDay.setHours(0, 0, 0, 0);
    const diffTime = sessionDay.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let relativeText = "Next session";
    if (diffDays === 0) relativeText = "Today";
    else if (diffDays === 1) relativeText = "Tomorrow";
    else if (diffDays > 1 && diffDays <= 7) relativeText = `In ${diffDays} days`;

    return { dayName, dayNum, monthShort, fullDate: d, relativeText };
  }, [upcomingSession]);

  // Dynamic venue and class strings
  const venueName =
    (typeof upcomingSession?.venue === "object"
      ? upcomingSession?.venue?.name
      : upcomingSession?.venue) ||
    upcomingSession?.venueName ||
    "Wimbledon";

  const venueAddress =
    upcomingSession?.venue?.address ||
    upcomingSession?.venueAddress ||
    upcomingSession?.address ||
    "Pelham Road, SW19 1NX";

  const sessionChild =
    upcomingSession?.students?.[0]?.studentFirstName ||
    upcomingSession?.students?.[0]?.firstName ||
    primaryChildName;

  const sessionClassName =
    upcomingSession?.className ||
    upcomingSession?.serviceType ||
    `${sessionChild}'s weekly class`;

  const sessionTime =
    upcomingSession?.time ||
    upcomingSession?.classSchedule?.time ||
    "4:00 – 5:00pm · 4–5 Years · Beginners";

  const coachName =
    upcomingSession?.coachName ||
    upcomingSession?.coach?.name ||
    upcomingSession?.coach ||
    null;

  // Directions URL
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${venueName} ${venueAddress}`
  )}`;

  // Download .ics calendar event
  const handleAddToCalendar = () => {
    const summary = `${sessionChild}'s Samba Session`;
    const description = `${sessionClassName} at ${venueName}${
      coachName ? ` with Coach ${coachName}` : ""
    }`;
    const location = `${venueName}, ${venueAddress}`;

    const icsData = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Samba Connect//Dashboard//EN",
      "BEGIN:VEVENT",
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\n");

    const blob = new Blob([icsData], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sessionChild.toLowerCase()}-session.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Membership details
  const membershipChild =
    activeMembership?.students?.[0]?.studentFirstName ||
    activeMembership?.students?.[0]?.firstName ||
    primaryChildName;

  const membershipPlanTitle =
    activeMembership?.planName ||
    activeMembership?.serviceType ||
    `12-month plan · ${membershipChild}`;

  const membershipSchedule = `${activeMembership?.venue?.name || venueName} · ${
    activeMembership?.day ? `${activeMembership.day}s` : "Tuesdays"
  } ${activeMembership?.time ? activeMembership.time.split("–")[0].trim() : "4:00pm"}`;

  const membershipMonth = activeMembership?.currentMonth || 1;
  const membershipTotalMonths = activeMembership?.totalMonths || 12;
  const membershipProgress = Math.min(
    100,
    Math.round((membershipMonth / membershipTotalMonths) * 100)
  );

  const membershipPaymentDate = activeMembership?.nextPaymentDate || "1 Nov";
  const membershipPrice = activeMembership?.monthlyFee || activeMembership?.price || "51.99";

  // Skills tracker dynamic data
  const currentSkills = Array.isArray(skill) ? skill : skill?.data || [];
  const skillLearnedCount = currentSkills.filter((s) => s?.isCompleted || s?.status === "Complete").length || 4;
  const totalSkillsCount = currentSkills.length || 12;
  const skillProgress = Math.min(
    100,
    Math.round((skillLearnedCount / totalSkillsCount) * 100)
  );
  const upNextSkillTitle =
    currentSkills.find((s) => !s?.isCompleted && s?.status !== "Complete")?.title ||
    "The Pedalada";

  // Class credits total
  const accountCredits =
    (profile?.accountInfo?.credits ?? profile?.credits ?? 0) + extraCredits;

  // Check for missing medical info in registered children
  const childNeedingMedical = students.find(
    (s) => !s.medicalInformation || s.medicalInformation === "NA" || s.medicalInformation === "None"
  );

  if (profileLoading && !profile) {
    return <Loader />;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-10 lg:py-12 max-w-7xl mx-auto space-y-6">
      {/* GREETING HEADER */}
      <div className="mb-2">
        <h1 className="text-4xl sm:text-[34px] font-recline font-bold text-[#042C89] leading-[0.9]">
          Hi {firstName},
        </h1>
        <div className="font-gasoek text-[35px] sm:text-[42px] text-[#00D084] leading-tight mt-0.5">
          <span className="relative inline-block">
            <span className="relative z-10 gasoek">welcome back.</span>
            <img
              src="/Samba-connect-images/swoosh-underline-yellow.png"
              className="absolute left-0 right-0 -bottom-1.5 sm:-bottom-2 w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
              alt=""
            />
          </span>
        </div>
        <p className="text-[#797A88] text-[14px] sm:text-[16px] font-bold mt-3">
          Here&apos;s what&apos;s coming up for {childrenNamesText}.
        </p>

        {/* Credit Notification Banner if parent has replacement class credits */}
        {accountCredits > 0 && (
          <div className="mt-4 bg-[#E8FAF2] border border-[#A7E8CD] rounded-2xl px-5 py-3 flex items-center justify-between gap-3 text-[#042C89]">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00D084]" />
              <span className="text-xs sm:text-sm font-bold">
                You have {accountCredits} class {accountCredits === 1 ? "credit" : "credits"} available to use.
              </span>
            </div>
            <Link
              to="/account-information/see-details"
              className="text-xs font-bold text-[#00A6E3] hover:underline whitespace-nowrap"
            >
              View credit history →
            </Link>
          </div>
        )}
      </div>

      {/* TOP ROW: NEXT SESSION & MEMBERSHIP */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.54fr)_minmax(0,1fr)] gap-6">
        {/* NEXT SESSION CARD */}
        <div className={`${CARD} flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-5">
              <span className={LABEL}>Next session</span>
              <span className="bg-[#E0F2FE] text-[#042C89] font-bold text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#00A6E3]" />
                {sessionDateInfo.relativeText}
              </span>
            </div>

            <div className="flex items-center gap-4 sm:gap-5 mb-6">
              {/* Dynamic Yellow Date Block */}
              <div className="w-24 h-[108px] bg-[#FFDE14] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0 shadow-xs">
                <span className="text-[13px] uppercase font-bold tracking-wider">
                  {sessionDateInfo.dayName}
                </span>
                <span className="text-[38px] font-gasoek leading-none my-0.5">
                  {sessionDateInfo.dayNum}
                </span>
                <span className="text-[13px] uppercase font-bold tracking-wider">
                  {sessionDateInfo.monthShort}
                </span>
              </div>

              {/* Session Details */}
              <div className="min-w-0 flex-1">
                <h3 className="text-[18px] sm:text-[19px] font-poppins font-bold text-[#042C89] truncate">
                  {sessionClassName}
                </h3>
                <p className="text-[13px] text-[#797A88] font-normal mt-1 flex items-center gap-1 truncate">
                  <MapPin size={13} className="text-[#00A6E3] shrink-0" />
                  <span>
                    {venueName} · {venueAddress}
                  </span>
                </p>
                <p className="text-[13px] sm:text-[14px] font-bold text-[#34353B] mt-2 flex items-center gap-2">
                  <Clock size={15} className="text-[#00A6E3] shrink-0 stroke-[2.5]" />
                  <span>{sessionTime}</span>
                </p>
                {coachName && (
                  <p className="text-[12px] font-semibold text-[#00A6E3] mt-1">
                    Coach: {coachName}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-2">
            <button
              onClick={handleAddToCalendar}
              className={`${ROW_BTN} cursor-pointer`}
              type="button"
            >
              <img
                src="/Samba-connect-images/icon-calendar-navy.png"
                alt=""
                className="w-4 h-4 object-contain"
              />
              <span>Add to calendar</span>
            </button>

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={ROW_BTN}
            >
              <img
                src="/Samba-connect-images/icon-directions-sign-navy.png"
                alt=""
                className="w-4 h-4 object-contain"
              />
              <span>Directions</span>
            </a>

            <button
              type="button"
              onClick={() => setIsCantMakeItOpen(true)}
              className="h-11 sm:h-12 flex-1 min-w-0 px-3 xl:px-5 rounded-full border-2 border-[#042C89] text-[#042C89] hover:bg-gray-50 font-bold text-xs xl:text-sm transition cursor-pointer whitespace-nowrap"
            >
              Can&apos;t make it
            </button>
          </div>
        </div>

        {/* MEMBERSHIP CARD */}
        <div className={`${CARD} flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-5">
              <span className={LABEL}>Membership</span>
              <span className="bg-[#E5F9F1] text-[#00A870] font-bold text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#00D084]" />
                Active
              </span>
            </div>

            <h3 className="text-xl font-poppins font-bold text-[#042C89] truncate">
              {membershipPlanTitle}
            </h3>
            <p className="text-sm text-[#797A88] font-medium mt-1 truncate">
              {membershipSchedule}
            </p>

            {/* Dynamic Progress bar */}
            <div className="mt-6 mb-6">
              <div className="flex items-center justify-between text-sm font-bold text-[#042C89] mb-2">
                <span>
                  Month {membershipMonth} of {membershipTotalMonths}
                </span>
                <span className="text-[#797A88] font-semibold">
                  {membershipProgress}%
                </span>
              </div>
              <div className={TRACK}>
                <div
                  className="h-full bg-[#00D084] rounded-full transition-all duration-500"
                  style={{ width: `${membershipProgress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#042C89]/10">
            <span className="text-sm text-[#797A88] font-medium">
              Next payment · {membershipPaymentDate}
            </span>
            <span className="text-lg font-black text-[#042C89]">
              £{membershipPrice}
            </span>
          </div>
        </div>
      </div>

      {/* MIDDLE ROW: SKILLS TRACKER, REWARDS (PHASE 2 COMING SOON), HOLIDAY CAMPS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* SKILLS TRACKER CARD */}
        <div className={`${CARD} flex flex-col justify-between`}>
          <div>
            <span className={`${LABEL} block mb-1`}>Skills tracker</span>
            <h3 className="text-[18px] font-poppins font-bold text-[#042C89] truncate">
              {primaryChildName} · Beginners
            </h3>
            <p className="text-[13px] text-[#797A88] font-medium mt-1">
              {skillLearnedCount} of {totalSkillsCount} skills learned
            </p>

            <div className={`${TRACK} my-3.5`}>
              <div
                className="h-full bg-[#00D084] rounded-full transition-all duration-500"
                style={{ width: `${skillProgress}%` }}
              />
            </div>

            <p className="text-[13px] font-bold text-[#34353B] truncate">
              Up next: {upNextSkillTitle}
            </p>
          </div>

          <Link
            to="/skills"
            className="w-full h-12 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[14px] flex items-center justify-center gap-2 mt-5 transition"
          >
            <span>Keep practising</span>
            <img
              src="/Samba-connect-images/icon-arrow-right-navy.png"
              className="w-3 brightness-0 invert"
              alt=""
            />
          </Link>
        </div>

        {/* REWARDS (PHASE 2 · COMING SOON) */}
        <div className={`${CARD} flex flex-col justify-between relative overflow-hidden`}>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className={LABEL}>Rewards</span>
              <span className="bg-[#FFF8D6] text-[#9A5B00] border border-[#FFDE14]/40 font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Phase 2 · Coming Soon
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[36px] sm:text-[40px] font-gasoek text-[#042C89] leading-none">
                350
              </span>
              <span className="text-[14px] font-bold text-[#797A88]">points</span>
            </div>
            <p className="text-[13px] text-[#797A88] font-normal mt-2">
              Points system is arriving in Phase 2. Redeem kit, uniforms and camp passes.
            </p>

            <div className={`${TRACK} mt-3.5`}>
              <div className="h-full bg-[#FFDE14] rounded-full w-[70%]" />
            </div>
          </div>

          <Link to="/refer" className={`${SOFT_BTN} w-full mt-5`}>
            <span>Refer a friend</span>
          </Link>
        </div>

        {/* HOLIDAY CAMPS CARD */}
        <div className="bg-[#042C89] rounded-[24px] p-6 lg:p-8 text-white relative overflow-hidden flex flex-col justify-between min-h-[260px] shadow-xs">
          <img
            src="/Samba-connect-images/bg_shape_dashboard.png"
            className="absolute -bottom-10 w-[70%] right-0 pointer-events-none"
            alt=""
          />
          <div className="relative z-10">
            <span className="text-[11px] font-bold text-[#FFDE14] uppercase block mb-2 tracking-wide">
              Holiday camps
            </span>
            <h3 className="text-[22px] lg:text-[24px] font-recline font-bold text-white leading-snug">
              Members&apos; first pick
            </h3>
            <p className="text-[13px] text-[#C9D3F0] font-bold mt-1">
              Priority booking and member credits apply.
            </p>
          </div>

          <div className="relative z-10 pt-6">
            <Link
              to="/holiday-camps"
              className="h-[44px] px-6 rounded-full min-w-[180px] justify-center bg-[#FFDE14] hover:bg-[#fed600] text-[#042C89] font-bold text-[14px] inline-flex items-center gap-2 transition"
            >
              <span>See camps</span>
              <img
                src="/Samba-connect-images/icon-arrow-right-navy.png"
                className="w-3"
                alt=""
              />
            </Link>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: TO DO LIST */}
      <div className={CARD}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-[18px] font-poppins font-bold text-[#042C89]">
            To do
          </h3>
          <span className="text-xs font-semibold text-[#797A88]">
            Quick actions for your account
          </span>
        </div>

        <div className="space-y-4">
          {/* Survey task */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#042C89]/10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#EAF2FB] flex items-center justify-center shrink-0">
                <img
                  src="/Samba-connect-images/icon-survey-form-navy.png"
                  alt=""
                  className="w-5 h-5 object-contain"
                />
              </div>
              <div>
                <p className="text-[15px] font-bold text-[#042C89]">
                  Tell us how {primaryChildName}&apos;s sessions are going
                </p>
                <p className="text-[13px] text-[#797A88] font-normal">
                  Quick feedback to help our coaches personalise training
                </p>
              </div>
            </div>

            <Link to="/surveys" className={`${SOFT_BTN} sm:w-[170px] shrink-0`}>
              Start survey
            </Link>
          </div>

          {/* Medical Info Task */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#EAF2FB] flex items-center justify-center shrink-0">
                <img
                  src="/Samba-connect-images/icon-kids-players-navy.png"
                  alt=""
                  className="w-5 h-5 object-contain"
                />
              </div>
              <div>
                <p className="text-[15px] font-bold text-[#042C89]">
                  {childNeedingMedical
                    ? `Add ${childNeedingMedical.studentFirstName || "child"}'s medical information`
                    : `Keep ${childrenNamesText}'s medical details updated`}
                </p>
                <p className="text-[13px] text-[#797A88] font-normal">
                  Only shared confidentially with verified coaches
                </p>
              </div>
            </div>

            <Link to="/my-family" className={`${SOFT_BTN} sm:w-[170px] shrink-0`}>
              {childNeedingMedical ? "Add details" : "Review details"}
            </Link>
          </div>
        </div>
      </div>

      {/* Can't Make It Modal */}
      <CantMakeItModal
        isOpen={isCantMakeItOpen}
        onClose={() => setIsCantMakeItOpen(false)}
        booking={
          upcomingSession || {
            students: [{ studentFirstName: sessionChild }],
            venue: venueName,
            time: sessionTime,
            day: sessionDateInfo.dayName,
            date: sessionDateInfo.dayNum,
            month: sessionDateInfo.monthShort,
          }
        }
        onSuccess={(result) => {
          if (result?.creditIssued) {
            setExtraCredits((c) => c + 1);
          }
        }}
      />
A    </div>
  );
};

export default AccountInformation;