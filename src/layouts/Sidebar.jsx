import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { showConfirm, showSuccess } from "../../utils/swalHelper";
import { useActiveWaitingListOffersCount } from "../utils/waitingListOfferHelpers";

const menu = [
  {
    name: "Home",
    path: "/",
    icon: "/Samba-connect-images/icon-home-white.png",
    activeIcon: "/Samba-connect-images/icon-home-navy.png",
    tourId: "tour-account",
  },
  {
    name: "My bookings",
    path: "/bookings",
    icon: "/Samba-connect-images/icon-calendar-white.png",
    activeIcon: "/Samba-connect-images/icon-calendar-navy.png",
    tourId: "tour-bookings",
  },
  {
    name: "Holiday camps",
    path: "/holiday-camps",
    icon: "/Samba-connect-images/icon-camp-sun-navy.png",
    activeIcon: "/Samba-connect-images/icon-camp-sun-navy.png",
    needsInvert: true,
    tourId: "tour-camps",
  },
  {
    name: "Skills tracker",
    path: "/skills",
    icon: "/Samba-connect-images/icon-skills-bar-chart-white.png",
    activeIcon: "/Samba-connect-images/icon-skills-bar-chart-navy.png",
    tourId: "tour-skills",
  },
  {
    name: "My family",
    path: "/my-family",
    icon: "/Samba-connect-images/icon-kids-players-navy.png",
    activeIcon: "/Samba-connect-images/icon-kids-players-navy.png",
    needsInvert: true,
    tourId: "tour-family",
  },
  {
    name: "Payments",
    path: "/payments",
    icon: "/Samba-connect-images/icon-currency-pound-navy.png",
    activeIcon: "/Samba-connect-images/icon-currency-pound-navy.png",
    needsInvert: true,
    tourId: "tour-payments",
  },
  {
    name: "Rewards",
    path: "/refer",
    icon: "/Samba-connect-images/icon-gift-white.png",
    activeIcon: "/Samba-connect-images/icon-gift-rewards-navy.png",
    tourId: "tour-refer",
  },
  {
    name: "Surveys",
    path: "/surveys",
    icon: "/Samba-connect-images/icon-survey-form-white.png",
    activeIcon: "/Samba-connect-images/icon-survey-form-navy.png",
    tourId: "tour-surveys",
  },
  {
    name: "Settings",
    path: "/settings",
    icon: "/Samba-connect-images/icon-sun-outline-navy.png",
    activeIcon: "/Samba-connect-images/icon-sun-outline-navy.png",
    needsInvert: true,
    tourId: "tour-settings",
  },
];

const Sidebar = () => {
  const navigate = useNavigate();
  const activeOffersCount = useActiveWaitingListOffersCount();

  let parentData = null;
  try {
    parentData = JSON.parse(localStorage.getItem("parentData"));
  } catch {
    parentData = null;
  }

  const displayName = parentData?.firstName
    ? `${parentData.firstName} ${parentData.lastName || ""}`.trim()
    : "Sarah Smith";

  const displayEmail = parentData?.email || "sarah@email.com";
  const initial = displayName.charAt(0).toUpperCase() || "S";

  const handleLogout = () => {
    showConfirm("Are you sure?", "You want to logout?", "Yes, logout!").then((result) => {
      if (result.isConfirmed) {
        localStorage.removeItem("parentToken");
        navigate("/auth/login");
        showSuccess("Logged Out!", "You have been logged out.");
      }
    });
  };

  return (
    <aside className="hidden lg:flex 2xl:w-[280px] xl:w-[280px] lg:w-[22%] min-h-screen bg-[#042C89] text-white flex-col justify-between py-6 px-4 select-none shrink-0 border-r border-[#042C89]">
      <div>
        {/* LOGO */}
        <div className="px-2 pt-1 pb-6">
          <img
            src="/Samba-connect-images/samba-connect-logo.png"
            alt="Samba Connect"
            className="w-[188px] object-contain"
          />
        </div>

        {/* USER PROFILE CHIP */}
        <div className="bg-[#FFFFFF]/10  rounded-2xl p-2.5 px-3 flex items-center gap-3 mb-6 min-h-[76px]">
          <div className="w-10 h-10 rounded-full bg-[#00A6E3] text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-[16px] font-bold text-white truncate leading-tight">
              {displayName}
            </p>
            <p className="text-[12px] text-[#C9D3F0] truncate leading-tight mt-0.5">
              {displayEmail}
            </p>
          </div>
        </div>

        {/* NAVIGATION MENU */}
        <nav className="space-y-1">
          {menu.map((baseItem) => {
            const item =
              baseItem.path === "/bookings" && activeOffersCount > 0
                ? { ...baseItem, badge: String(activeOffersCount) }
                : baseItem;
            return (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === "/"}
              data-tour={item.tourId}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 min-h-[52px] rounded-2xl text-xs xl:text-[15px] font-bold transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-[#00D084] text-[#042C89] shadow-xs"
                    : "text-white hover:bg-white/10"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <img
                    src={isActive ? item.activeIcon : item.icon}
                    alt=""
                    className={`w-4 h-4 object-contain ${
                      !isActive && item.needsInvert ? "brightness-0 invert" : ""
                    }`}
                  />
                  <span className="truncate flex-1">{item.name}</span>
                  {item.badge && (
                    <span
                      className={`text-[11px] font-black shrink-0 ${
                        item.badge === "1"
                          ? "w-5 h-5 rounded-full flex items-center justify-center"
                          : "px-2.5 py-0.5 rounded-full"
                      } ${
                        isActive
                          ? "bg-[#042C89] text-[#FFDE14]"
                          : "bg-[#FFDE14] text-[#042C89]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
            );
          })}
        </nav>
      </div>

      {/* FOOTER ACTIONS */}
      <div className="pt-4 border-t border-white/10 mt-6">
        <a
          href="https://synco-website.netlify.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center border-2 border-white/80 hover:border-white hover:bg-white/10 text-white rounded-full py-2.5 text-xs sm:text-[13px] font-bold transition mb-4"
        >
          Back to the website
        </a>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 text-white hover:text-white/80 text-xs sm:text-[13px] font-bold px-2 py-1.5 transition cursor-pointer"
        >
          <LogOut size={16} strokeWidth={2.5} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
