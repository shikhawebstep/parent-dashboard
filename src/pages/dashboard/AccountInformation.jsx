import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Clock, MapPin, Calendar, Check, AlertCircle } from "lucide-react";
import Loader from "../../components/Loader";
import CantMakeItModal from "../../components/modals/CantMakeItModal";
import { addToCalendar } from "../../utils/calendarHelper";

const CARD = "bg-white rounded-[26px] p-6 lg:p-8 lg:pb-5 border border-[#042C89]/10 shadow-xs";
const LABEL = "text-[11px] font-bold text-[#00A6E3] uppercase";
const TRACK = "w-full h-2.5 bg-[#E6ECF7] rounded-full overflow-hidden";
const BTN_BASE =
  "min-h-[44px] rounded-full bg-[#E6F4FB] hover:bg-[#dbe7f7] text-[#042C89] font-bold flex items-center justify-center gap-2 transition";
const SOFT_BTN = `${BTN_BASE} px-6 text-[14px]`;
const ROW_BTN = `${BTN_BASE} flex-1 min-w-0 px-3 xl:px-5 text-xs font-bold xl:text-[13px] whitespace-nowrap`;

const AccountInformation = () => {
  const [homeData, setHomeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isCantMakeItOpen, setIsCantMakeItOpen] = useState(false);
  const [extraCredits, setExtraCredits] = useState(0);

  // Fetch dashboard home data from API
  const fetchDashboardHome = useCallback(async () => {
    const token =
      localStorage.getItem("parentToken") ||
      localStorage.getItem("parent_token") ||
      localStorage.getItem("token");

    if (!token) {
      setLoading(false);
      setError("Authentication required. Please log in to view your dashboard.");
      return;
    }

    setLoading(true);
    setError(null);

    const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
    const primaryBase = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

    try {
      let response;
      try {
        response = await fetch(`${primaryBase}api/parent/home`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      } catch (fetchErr) {
        // Fallback to localhost:5000 if primary base is remote and unreachable
        if (!primaryBase.includes("localhost:5000")) {
          try {
            response = await fetch("http://localhost:5000/api/parent/home", {
              method: "GET",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            });
          } catch {
            throw fetchErr;
          }
        } else {
          throw fetchErr;
        }
      }

      const resJson = await response.json();

      if (response.ok && resJson?.status) {
        setHomeData(resJson.data);
        // Sync parent details to localStorage if provided
        if (resJson.data?.parent) {
          try {
            const current = JSON.parse(localStorage.getItem("parentData") || "{}");
            localStorage.setItem(
              "parentData",
              JSON.stringify({ ...current, ...resJson.data.parent })
            );
          } catch {
            // ignore storage errors
          }
        }
      } else {
        const errorMsg =
          resJson?.message ||
          resJson?.error ||
          "Failed to fetch dashboard home details.";
        setError(errorMsg);
      }
    } catch (err) {
      console.error("Dashboard home API error:", err);
      setError(
        err?.message ||
          "Unable to connect to the server. Please check your connection."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardHome();
  }, [fetchDashboardHome]);

  // Derived parent info
  const parentFirstName = useMemo(() => {
    if (homeData?.parent?.firstName) return homeData.parent.firstName;
    try {
      const stored = JSON.parse(localStorage.getItem("parentData") || "{}");
      return stored?.firstName || "NA";
    } catch {
      return "NA";
    }
  }, [homeData]);

  // Next session directions URL
  const directionsUrl = useMemo(() => {
    if (!homeData?.nextSession) return "";
    if (homeData.nextSession.venue?.directionsUrl) {
      return homeData.nextSession.venue.directionsUrl;
    }
    const name = homeData.nextSession.venue?.name || "";
    const addr = homeData.nextSession.venue?.address || "";
    const query = [name, addr].filter(Boolean).join(" ");
    return query
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
      : "";
  }, [homeData?.nextSession]);

  // Calendar event download (.ics or Google Calendar)
  const handleAddToCalendar = () => {
    if (!homeData?.nextSession) return;
    const session = homeData.nextSession;
    const child = session.childName || "NA";
    const summary = session.title || (child !== 'NA' ? `${child}'s Samba Session` : 'Samba Session');
    const venueName = session.venue?.name || "";
    const venueAddr = session.venue?.address || "";
    const location = [venueName, venueAddr].filter(Boolean).join(", ");
    const description = `${session.title || "NA"}${
      session.detailsLine ? ` · ${session.detailsLine}` : ""
    } at ${location}`;

    addToCalendar({
      title: summary,
      description,
      location,
      date: session.sessionDate?.fullDate || session.date || session.rawDate || session.startDate,
      time: session.time || session.detailsLine
    });
  };

  // Check if next session is a trial session
  const isTrialNextSession = useMemo(() => {
    if (!homeData?.nextSession) return false;
    const s = homeData.nextSession;
    const type = (s.type || s.bookingType || s.serviceType || '').toLowerCase();
    const title = (s.title || '').toLowerCase();
    const badge = (s.badge || '').toLowerCase();
    return Boolean(
      s.isTrial ||
      type.includes('trial') ||
      title.includes('trial') ||
      title.includes('free trial') ||
      badge.includes('trial')
    );
  }, [homeData?.nextSession]);

  // Class credits count
  const totalCredits = useMemo(() => {
    const apiCredits =
      homeData?.credits ??
      homeData?.parent?.credits ??
      0;
    return apiCredits + extraCredits;
  }, [homeData, extraCredits]);

  // Loading state
  if (loading && !homeData) {
    return <Loader />;
  }

  // Error state
  if (error && !homeData) {
    return (
      <div className="p-4 sm:p-6 lg:p-10 lg:py-12 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-[24px] p-8 text-center max-w-xl mx-auto my-12 shadow-sm">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600">
            <AlertCircle size={24} />
          </div>
          <h3 className="text-xl font-bold text-red-900 mb-2 font-poppins">
            Unable to load dashboard
          </h3>
          <p className="text-sm text-red-700 mb-6">{error}</p>
          <button
            onClick={fetchDashboardHome}
            className="h-11 px-6 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-sm transition cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const nextSession = homeData?.nextSession;
  const membership = homeData?.membership;
  const skillsTracker = homeData?.skillsTracker;
  const rewards = homeData?.rewards;
  const holidayCamps = homeData?.holidayCamps;
  const todoList = Array.isArray(homeData?.todo) ? homeData.todo : [];

  return (
    <div className="p-4 sm:p-6 lg:p-10 lg:py-12 max-w-7xl mx-auto space-y-6">
      {/* GREETING HEADER */}
      <div className="mb-2">
        <h1 className="text-4xl sm:text-[34px] font-recline font-bold text-[#042C89] leading-[0.9]">
          Hi {parentFirstName},
        </h1>
        <div className="font-gasoek text-[35px] sm:text-[42px] text-[#00D084] leading-tight mt-0.5">
          <span className="relative inline-block">
            <span className="relative z-10 gasoek">welcome back.</span>
            <img
              src="/Samba-connect-images/swoosh-underline-yellow.png"
              className="absolute left-0 right-0 -bottom-[2px] sm:-bottom-2 w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
              alt=""
            />
          </span>
        </div>

        {homeData?.greeting && (
          <p className="text-[#797A88] text-[14px] sm:text-[16px] font-bold pt-8">
            {homeData.greeting}
          </p>
        )}

        {/* Credit Notification Banner */}
        {totalCredits > 0 && (
          <div className="mt-6 bg-[#E8FAF2] border border-[#A7E8CD] rounded-2xl px-5 py-3 flex items-center justify-between gap-3 text-[#042C89]">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00D084]" />
              <span className="text-xs sm:text-sm font-bold">
                You have {totalCredits} class {totalCredits === 1 ? "credit" : "credits"} available to use.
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
      <div className="grid grid-cols-1 pt-6 lg:grid-cols-[minmax(0,1.54fr)_minmax(0,1fr)] gap-6">
        {/* NEXT SESSION CARD */}
        <div className={`${CARD} flex flex-col gap-6`}>
          {nextSession ? (
            <>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={LABEL}>Next session</span>
                  {nextSession.badge && (
                    <span className="bg-[#E0F2FE] text-[#042C89] font-bold text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#00A6E3]" />
                      {nextSession.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 sm:gap-6 mb-1">
                  {/* Dynamic Yellow Date Block */}
                  {nextSession.sessionDate && (
                    <div className="w-[96px] h-[108px] bg-[#FFDE14] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0 shadow-xs">
                      <span className="text-[13px] uppercase font-bold ">
                        {nextSession.sessionDate.dayOfWeek || ""}
                      </span>
                      <span className="text-[38px] font-gasoek leading-none my-0.5">
                        {nextSession.sessionDate.dayOfMonth || ""}
                      </span>
                      <span className="text-[13px] uppercase font-bold ">
                        {nextSession.sessionDate.month || ""}
                      </span>
                    </div>
                  )}

                  {/* Session Details */}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[18px] sm:text-[19px] font-poppins font-bold text-[#042C89] truncate">
                      {nextSession.title}
                    </h3>
                    {(nextSession.venue?.name || nextSession.venue?.address) && (
                      <p className="text-[13px] text-[#797A88] font-normal mt-1 flex items-center gap-1 truncate">
                        <span>
                          {[nextSession.venue?.name, nextSession.venue?.address]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </p>
                    )}
                    {(nextSession.detailsLine || nextSession.time) && (
                      <p className="text-[13px] sm:text-[14px] font-bold text-[#34353B] mt-2 flex items-center gap-2">
                        <Clock size={15} className="text-[#00A6E3] shrink-0 stroke-[2.5]" />
                        <span>{nextSession.detailsLine || nextSession.time}</span>
                      </p>
                    )}
                    {nextSession.coachName && (
                      <p className="text-[12px] font-semibold text-[#00A6E3] mt-1">
                        Coach: {nextSession.coachName}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-5">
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

                {directionsUrl ? (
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
                ) : null}

                {!isTrialNextSession && nextSession.canCancel !== false && (
                  <button
                    type="button"
                    onClick={() => setIsCantMakeItOpen(true)}
                    className="h-11 sm:h-12 flex-1 min-w-0 px-3 xl:px-5 rounded-full border-2 border-[#042C89] text-[#042C89] hover:bg-gray-50 font-bold text-xs xl:text-sm transition cursor-pointer whitespace-nowrap"
                  >
                    Can&apos;t make it
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className={LABEL}>Next session</span>
                </div>
                <div className="py-6 flex flex-col items-start">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF2FB] flex items-center justify-center text-[#042C89] mb-3">
                    <Calendar size={24} className="text-[#00A6E3]" />
                  </div>
                  <h3 className="text-[18px] sm:text-[19px] font-poppins font-bold text-[#042C89]">
                    No upcoming sessions
                  </h3>
                  <p className="text-[13px] text-[#797A88] mt-1">
                    You don&apos;t have any scheduled sessions right now.
                  </p>
                </div>
              </div>
              <div className="pt-2">
                <Link
                  to="/find-a-class"
                  className="h-11 sm:h-12 px-6 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-xs xl:text-sm inline-flex items-center justify-center gap-2 transition"
                >
                  <span>Find a class</span>
                  <img
                    src="/Samba-connect-images/icon-arrow-right-navy.png"
                    className="w-3 brightness-0 invert"
                    alt=""
                  />
                </Link>
              </div>
            </>
          )}
        </div>

        {/* MEMBERSHIP CARD */}
        <div className={`${CARD} flex flex-col justify-start`}>
          {membership ? (
            <>
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className={LABEL}>Membership</span>
                  {membership.status && (
                    <span className="bg-[#E5F9F1] text-[#00A870] font-bold text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#00D084]" />
                      {membership.status}
                    </span>
                  )}
                </div>

                <h3 className="text-[19px] font-poppins font-bold text-[#042C89] truncate">
                  {membership.fullTitle || membership.planTitle}
                </h3>
                {(membership.subtitle || membership.venueName || membership.scheduleTime) && (
                  <p className="text-[13px] text-[#797A88] font-normal mt-1 truncate">
                    {membership.subtitle ||
                      [membership.venueName, membership.scheduleTime].filter(Boolean).join(" · ")}
                  </p>
                )}

                {/* Progress bar */}
                {(membership.progressText || membership.progressPercentage !== undefined) && (
                  <div className="my-6">
                    <div className="flex items-center justify-between text-[13px] font-bold text-[#042C89] mb-2">
                      <span>
                        {membership.progressText ||
                          (membership.totalMonths
                            ? `Month ${membership.currentMonth || 1} of ${membership.totalMonths}`
                            : "")}
                      </span>
                      {membership.progressPercentage !== undefined && (
                        <span className="text-[#797A88] font-bold text-[13px]">
                          {membership.progressPercentage}%
                        </span>
                      )}
                    </div>
                    <div className={TRACK}>
                      <div
                        className="h-full bg-[#00D084] rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, membership.progressPercentage ?? 0)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between ">
                <span className="text-[14px] text-[#34353B] font-normal">
                  {membership.nextPaymentDate || "-"}
                </span>
                {membership.amount && (
                  <span className="text-[14px] font-bold text-[#042C89]">
                    {membership.amount}
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className={LABEL}>Membership</span>
                  <span className="bg-gray-100 text-gray-500 font-bold text-xs px-3 py-1.5 rounded-full">
                    No active plan
                  </span>
                </div>
                <h3 className="text-xl font-poppins font-bold text-[#042C89]">
                  No active membership
                </h3>
                <p className="text-sm text-[#797A88] font-medium mt-1">
                  Explore our weekly memberships and training packages.
                </p>
              </div>
              <div className="pt-4 border-t border-[#042C89]/10">
                <Link
                  to="/plans-and-payments"
                  className={`${SOFT_BTN} w-full text-center`}
                >
                  View plans
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {/* MIDDLE ROW: SKILLS TRACKER, REWARDS, HOLIDAY CAMPS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* SKILLS TRACKER CARD */}
        <div className={`${CARD} flex flex-col justify-between`}>
          {skillsTracker ? (
            <>
              <div>
                <span className={`${LABEL} block mb-1`}>Skills tracker</span>
                <h3 className="text-[18px] font-poppins font-bold text-[#042C89]  truncate">
                  {[skillsTracker.childName, skillsTracker.level].filter(Boolean).join(" · ")}
                </h3>
                {(skillsTracker.learnedCount !== undefined && skillsTracker.totalCount !== undefined) && (
                  <p className="text-[13px] text-[#797A88] font-medium mt-1">
                    {skillsTracker.learnedCount} of {skillsTracker.totalCount} skills learned
                  </p>
                )}

                <div className={`${TRACK} my-3.5`}>
                  <div
                    className="h-full bg-[#00D084] rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, skillsTracker.progressPercentage ?? 0)
                      )}%`,
                    }}
                  />
                </div>

                {skillsTracker.upNext && (
                  <p className="text-[13px] font-bold text-[#34353B] truncate">
                    Up next: {skillsTracker.upNext}
                  </p>
                )}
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
            </>
          ) : (
            <>
              <div>
                <span className={`${LABEL} block mb-1`}>Skills tracker</span>
                <h3 className="text-[18px] font-poppins pt-2.5 font-bold text-[#042C89] truncate">
                  Skills progress
                </h3>
                <p className="text-[13px] text-[#797A88] font-normal mt-1">
                  Skills updates will appear once assessed in class.
                </p>
                <div className={`${TRACK} my-3.5`}>
                  <div className="h-full bg-[#DCE3F2] rounded-full w-0" />
                </div>
              </div>

              <Link
                to="/skills"
                className="w-full h-12 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[14px] flex items-center justify-center gap-2 mt-5 transition"
              >
                <span>View skills</span>
                <img
                  src="/Samba-connect-images/icon-arrow-right-navy.png"
                  className="w-3 brightness-0 invert"
                  alt=""
                />
              </Link>
            </>
          )}
        </div>

        {/* REWARDS CARD */}
        <div className={`${CARD} flex flex-col justify-between relative overflow-hidden`}>
          {rewards ? (
            <>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={LABEL}>Rewards</span>
                  {rewards.badge && (
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full uppercase ">
                      {rewards.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[36px] sm:text-[40px] font-gasoek text-[#042C89] leading-none">
                    {rewards.points ?? 0}
                  </span>
                  <span className="text-[14px] font-bold text-[#797A88]">points</span>
                </div>
                {rewards.subtitle && (
                  <p className="text-[13px] text-[#797A88] font-normal mt-2">
                    {rewards.subtitle}
                  </p>
                )}

                <div className={`${TRACK} mt-3.5`}>
                  <div
                    className="h-full bg-[#FFDE14] rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, rewards.progressPercentage ?? 0)
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <Link to="/refer" className={`${SOFT_BTN} w-full mt-5`}>
                <span>Refer a friend</span>
              </Link>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={LABEL}>Rewards</span>
                  <span className="bg-[#FFF8D6] text-[#9A5B00] border border-[#FFDE14]/40 font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase ">
                    Phase 2 · Coming Soon
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[36px] sm:text-[40px] font-gasoek text-[#042C89] leading-none">
                    0
                  </span>
                  <span className="text-[14px] font-bold text-[#797A88]">points</span>
                </div>
                <p className="text-[13px] text-[#797A88] font-normal mt-2">
                  Points system is arriving in Phase 2. Redeem kit, uniforms and camp passes.
                </p>

                <div className={`${TRACK} mt-3.5`}>
                  <div className="h-full bg-[#FFDE14] rounded-full w-0" />
                </div>
              </div>

              <Link to="/refer" className={`${SOFT_BTN} w-full mt-5`}>
                <span>Refer a friend</span>
              </Link>
            </>
          )}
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
              {holidayCamps?.badge || "Holiday camps"}
            </span>
            <h3 className="text-[22px] lg:text-[24px] font-recline font-bold text-white leading-snug">
              {holidayCamps?.title || "Members' first pick"}
            </h3>
            <p className="text-[13px] text-[#C9D3F0] font-bold mt-1">
              {holidayCamps?.subtitle || "Priority booking and member credits apply."}
            </p>
          </div>

          <div className="relative z-10 pt-6">
            <Link
              to={holidayCamps?.buttonUrl || "/holiday-camps"}
              className="h-[44px] px-6 rounded-full min-w-[180px] justify-center bg-[#FFDE14] hover:bg-[#fed600] text-[#042C89] font-bold text-[14px] inline-flex items-center gap-2 transition"
            >
              <span>
                {(holidayCamps?.buttonText || "See camps")
                  .replace(/→|->/g, "")
                  .trim()}
              </span>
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

        {todoList.length > 0 ? (
          <div className="divide-y divide-[#042C89]/10">
            {todoList.map((item, idx) => {
              const isSurvey =
                item.icon === "survey" ||
                item.type === "survey" ||
                item.type === "feedback";
              const iconSrc = isSurvey
                ? "/Samba-connect-images/icon-survey-form-navy.png"
                : "/Samba-connect-images/icon-kids-players-navy.png";

              return (
                <div
                  key={item.id || idx}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    idx === 0 ? "pb-4" : "py-4"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-[#EAF2FB] flex items-center justify-center shrink-0">
                      <img
                        src={iconSrc}
                        alt=""
                        className="w-5 h-5 object-contain"
                      />
                    </div>
                    <div>
                      <p className="text-[15px] font-bold text-[#042C89]">
                        {item.title}
                      </p>
                      {item.subtitle && (
                        <p className="text-[13px] text-[#797A88] font-normal">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <Link
                    to={item.actionUrl || "/my-family"}
                    className={`${SOFT_BTN} sm:w-[170px] shrink-0 text-center`}
                  >
                    {item.actionText || "View"}
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-3 py-4 text-[#00A870]">
            <div className="w-10 h-10 rounded-full bg-[#E5F9F1] flex items-center justify-center shrink-0">
              <Check size={20} className="text-[#00D084]" />
            </div>
            <div>
              <p className="text-[15px] font-bold text-[#042C89]">All caught up!</p>
              <p className="text-[13px] text-[#797A88]">
                No pending tasks or actions required.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Can't Make It Modal */}
      {nextSession && (
        <CantMakeItModal
          isOpen={isCantMakeItOpen}
          onClose={() => setIsCantMakeItOpen(false)}
          booking={{
            childName: nextSession.childName,
            classType: nextSession.title,
            venue: nextSession.venue?.name,
            time: nextSession.time,
            day: nextSession.sessionDate?.dayOfWeek,
            date: nextSession.sessionDate?.dayOfMonth,
            month: nextSession.sessionDate?.month,
            bookingId: nextSession.bookingId || nextSession.id,
            classScheduleId: nextSession.classScheduleId,
            bookingStudentId: nextSession.bookingStudentId || nextSession.studentId || nextSession.childId,
            sessionDate: nextSession.sessionDate?.fullDate || nextSession.date || nextSession.sessionDate,
          }}
          onSuccess={(result) => {
            if (result?.creditIssued) {
              setExtraCredits((c) => c + 1);
            }
            fetchDashboardHome();
          }}
        />
      )}
    </div>
  );
};

export default AccountInformation;
