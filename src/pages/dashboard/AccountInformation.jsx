import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useProfile } from "../../context/ProfileContext";
import Loader from "../../components/Loader";

const CARD = "bg-white rounded-[28px] p-6 lg:p-8 border border-[#042C89]/10";
const LABEL = "text-[11px] font-bold  text-[#00A6E3] uppercase";
const TRACK = "w-full h-2.5 bg-[#E6ECF7] rounded-full overflow-hidden";
const BTN_BASE =
  "min-h-[44px] rounded-full bg-[#E6F4FB] hover:bg-[#dbe7f7] text-[#042C89] font-bold flex items-center justify-center gap-2 transition";
// full-size soft button (rewards / to-do)
const SOFT_BTN = `${BTN_BASE} px-6 text-[14px]`;
// compact version for the 3-button row so it never overflows the card
const ROW_BTN = `${BTN_BASE} flex-1 min-w-0 px-3 xl:px-5 text-xs font-bold xl:text-[13px] whitespace-nowrap`;

const AccountInformation = () => {
  const navigate = useNavigate();
  const { fetchProfileData, loading } = useProfile();

  useEffect(() => {
    fetchProfileData();
  }, []);

  let parentData = null;
  try {
    parentData = JSON.parse(localStorage.getItem("parentData"));
  } catch {
    parentData = null;
  }

  const firstName = parentData?.firstName || "Sarah";

  if (loading) {
    return <Loader />;
  }

  const handleAddToCalendar = () => {
    const icsData =
      "BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:Leo's Weekly Class\nEND:VEVENT\nEND:VCALENDAR";
    const blob = new Blob([icsData], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "session.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* GREETING HEADER */}
      <div className="mb-8">
        <h1 className="text-4xl sm:text-[34px] font-recline font-bold text-[#042C89] leading-tight">
          Hi {firstName},
        </h1>
        <div className="font-gasoek gasoek text-[35px] sm:text-[42px] text-[#00D084]  leading-tight">
          <span className="relative inline-block">
            <span className="relative z-10 gasoek">welcome back.</span>
            <span className="absolute left-0 right-0 bottom-1 h-2 bg-[#FFDE14] rounded-full -rotate-1" />
          </span>
        </div>
        <p className="text-[#797A88] text-[14px] sm:text-[16px] font-bold mt-3">
          Here&apos;s what&apos;s coming up for Leo and Mia.
        </p>
      </div>

      {/* TOP ROW: NEXT SESSION & MEMBERSHIP */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.54fr)_minmax(0,1fr)] gap-6 mb-6">
        {/* NEXT SESSION CARD */}
        <div className={`${CARD} flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-5">
              <span className={LABEL}>Next session</span>
              <span className="bg-[#E0F2FE] text-[#042C89] font-bold text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#00A6E3]" />
                In 2 days
              </span>
            </div>

            <div className="flex items-center gap-5 mb-6">
              {/* Yellow Date Block */}
              <div className="w-24 h-[108px] bg-[#FFDE14] rounded-2xl flex flex-col items-center justify-center text-[#042C89] shrink-0">
                <span className="text-[13px] uppercase font-bold">TUE</span>
                <span className="text-[38px] font-gasoek leading-none my-1">28</span>
                <span className="text-[13px] uppercase font-bold">OCT</span>
              </div>

              {/* Session Details */}
              <div className="min-w-0 flex-1">
                <h3 className="text-[19px] font-poppins font-bold text-[#042C89] truncate">
                  Leo&apos;s weekly class
                </h3>
                <p className="text-[13px] text-[#797A88] font-normal mt-1">
                  Wimbledon · Pelham Road, SW19 1NX
                </p>
                <p className="text-[14px] font-bold text-[#34353B] mt-3 flex items-center gap-2">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#00A6E3"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                  4:00 – 5:00pm · 4–5 Years · Beginners
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button onClick={handleAddToCalendar} className={`${ROW_BTN} cursor-pointer`}>
              <img
                src="/Samba-connect-images/icon-calendar-navy.png"
                alt=""
                className="w-4 h-4 object-contain"
              />
              Add to calendar
            </button>

            <a
              href="https://maps.google.com/?q=Pelham+Road+London+SW19+1NX"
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
              onClick={() => navigate("/bookings")}
              className="h-12 flex-1 min-w-0 px-3 xl:px-5 rounded-full border-2 border-[#042C89] text-[#042C89] hover:bg-gray-50 font-bold text-xs xl:text-sm transition cursor-pointer whitespace-nowrap"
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

            <h3 className="text-xl font-poppins font-bold text-[#042C89]">
              12-month plan · Leo
            </h3>
            <p className="text-sm text-[#797A88] font-medium mt-1">
              Wimbledon · Tuesdays 4:00pm
            </p>

            {/* Progress bar */}
            <div className="mt-6 mb-6">
              <div className="flex items-center justify-between text-sm font-bold text-[#042C89] mb-2">
                <span>Month 1 of 12</span>
                <span className="text-[#797A88] font-semibold">8%</span>
              </div>
              <div className={TRACK}>
                <div className="h-full bg-[#00D084] rounded-full w-[8%]" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#042C89]/10">
            <span className="text-sm text-[#797A88] font-medium">Next payment · 1 Nov</span>
            <span className="text-lg font-black text-[#042C89]">£51.99</span>
          </div>
        </div>
      </div>

      {/* MIDDLE ROW: SKILLS TRACKER, REWARDS, EASTER CAMPS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* SKILLS TRACKER */}
        <div className={`${CARD} flex flex-col justify-between`}>
          <div>
            <span className={`${LABEL} block mb-1`}>Skills tracker</span>
            <h3 className="text-[18px] font-poppins font-bold text-[#042C89]">Leo · Beginners</h3>
            <p className="text-[13px] text-[#797A88] font-medium mt-1">4 of 12 skills learned</p>

            <div className={`${TRACK} my-3.5`}>
              <div className="h-full bg-[#00D084] rounded-full w-[33%]" />
            </div>

            <p className="text-[13px] font-bold text-[#34353B]">Up next: The Pedalada</p>
          </div>

          <Link
            to="/skills"
            className="w-full h-12 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[14px] flex items-center justify-center gap-2 mt-5 transition"
          >
            <span>Keep practising</span>
<img src="/Samba-connect-images/icon-arrow-right-navy.png" className="w-3 brightness-0 invert" alt="" />          </Link>
        </div>

        {/* REWARDS */}
        <div className={`${CARD} flex flex-col justify-between`}>
          <div>
            <span className={`${LABEL} block mb-3`}>Rewards</span>
            <div className="flex items-center gap-2">
              <span className="text-[40px] font-gasoek   text-[#042C89] leading-none">
                350
              </span>
              <span className="text-[14px] font-bold text-[#797A88]">points</span>
            </div>
            <p className="text-[13px] text-[#797A88] font-normal mt-2">
              150 more for a free Samba uniform
            </p>

            <div className={`${TRACK} mt-3.5`}>
              <div className="h-full bg-[#FFDE14] rounded-full w-[70%]" />
            </div>
          </div>

          <Link to="/refer" className={`${SOFT_BTN} w-full mt-5`}>
            See rewards
          </Link>
        </div>

        {/* EASTER CAMPS CARD */}
        <div className="bg-[#042C89] rounded-[20px] p-6 lg:p-8 text-white relative overflow-hidden flex flex-col justify-between min-h-[260px]">
          {/* Green curved shape */}
          <img src="/Samba-connect-images/bg_shape_dashboard.png" className="absolute -bottom-10 w-[70%] right-0" alt="" />
          <div className="relative z-10">
            <span className="text-[11px] font-bold text-[#FFDE14] uppercase block mb-2">
              Easter camps
            </span>
            <h3 className="text-[22px] lg:text-[24px] font-recline font-bold text-white leading-snug">
              Members&apos; first pick
            </h3>
            <p className="text-[13px] text-[#C9D3F0] font-bold mt-1">
              Leo has £20 camp credit to use.
            </p>
          </div>

          <div className="relative z-10 pt-6">
            <Link
              to="/holiday-camps"
              className="h-[44px] px-6 rounded-full min-w-[180px] justify-center bg-[#FFDE14] hover:bg-[#fed600] text-[#042C89] font-bold text-[14px] inline-flex items-center gap-2 transition"
            >
              <span>See camps</span>
              <img src="/Samba-connect-images/icon-arrow-right-navy.png" className="w-3" alt="" />      
                    </Link>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: TO DO LIST */}
      <div className={CARD}>
        <h3 className="text-[18px] font-poppins font-bold text-[#042C89] mb-5">To do</h3>

        <div>
          {/* Survey task */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#042C89]/10">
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
                  Tell us how Leo&apos;s first month went
                </p>
                <p className="text-[13px] text-[#797A88] font-normal">
                  4 quick questions · earn 100 points
                </p>
              </div>
            </div>

            <Link to="/surveys" className={`${SOFT_BTN} sm:w-[170px] shrink-0`}>
              Start survey
            </Link>
          </div>

          {/* Medical Info Task */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5">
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
                  Add Mia&apos;s medical information
                </p>
                <p className="text-[13px] text-[#797A88] font-normal">Only shared with her coaches</p>
              </div>
            </div>

            <Link to="/my-family" className={`${SOFT_BTN} sm:w-[170px] shrink-0`}>
              Add details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountInformation;