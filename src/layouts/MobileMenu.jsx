import { NavLink } from "react-router-dom";
import { X, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { showConfirm, showSuccess } from "../../utils/swalHelper";
import { useActiveWaitingListOffersCount } from "../utils/waitingListOfferHelpers";

const menu = [
  {
    name: "Home",
    path: "/",
    icon: "/Samba-connect-images/icon-home-white.png",
    activeIcon: "/Samba-connect-images/icon-home-navy.png",
  },
  {
    name: "My bookings",
    path: "/bookings",
    icon: "/Samba-connect-images/icon-calendar-white.png",
    activeIcon: "/Samba-connect-images/icon-calendar-navy.png",
  },
  {
    name: "Holiday camps",
    path: "/holiday-camps",
    icon: "/Samba-connect-images/icon-camp-sun-navy.png",
    activeIcon: "/Samba-connect-images/icon-camp-sun-navy.png",
    needsInvert: true,
  },
  {
    name: "Skills tracker",
    path: "/skills",
    icon: "/Samba-connect-images/icon-skills-bar-chart-white.png",
    activeIcon: "/Samba-connect-images/icon-skills-bar-chart-navy.png",
  },
  {
    name: "My family",
    path: "/my-family",
    icon: "/Samba-connect-images/icon-kids-players-navy.png",
    activeIcon: "/Samba-connect-images/icon-kids-players-navy.png",
    needsInvert: true,
  },
  {
    name: "Payments",
    path: "/payments",
    icon: "/Samba-connect-images/icon-currency-pound-navy.png",
    activeIcon: "/Samba-connect-images/icon-currency-pound-navy.png",
    needsInvert: true,
  },
  {
    name: "Rewards",
    path: "/refer",
    icon: "/Samba-connect-images/icon-gift-white.png",
    activeIcon: "/Samba-connect-images/icon-gift-rewards-navy.png",
    badge: "350",
  },
  {
    name: "Surveys",
    path: "/surveys",
    icon: "/Samba-connect-images/icon-survey-form-white.png",
    activeIcon: "/Samba-connect-images/icon-survey-form-navy.png",
    badge: "1",
  },
  {
    name: "Settings",
    path: "/settings",
    icon: "/Samba-connect-images/icon-sun-outline-navy.png",
    activeIcon: "/Samba-connect-images/icon-sun-outline-navy.png",
    needsInvert: true,
  },
];

const MobileMenu = ({ isOpen, onClose }) => {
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
    onClose();
    showConfirm("Are you sure?", "You want to logout?", "Yes, logout!").then(
      (result) => {
        if (result.isConfirmed) {
          localStorage.removeItem("parentToken");
          navigate("/auth/login");
          showSuccess("Logged Out!", "You have been logged out.");
        }
      },
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden transition-all duration-300 ${
        isOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
      }`}
    >
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/60 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Menu Drawer */}
      <div
        className={`relative w-[85%] max-w-[320px] h-full bg-[#042C89] text-white flex flex-col justify-between p-5 overflow-y-auto transition-transform duration-300 transform ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <img
              src="/Samba-connect-images/samba-connect-logo.png"
              alt="Samba Connect"
              className="w-32 object-contain"
            />
            <button
              onClick={onClose}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#042C89] flex items-center justify-center hover:bg-gray-100 transition cursor-pointer shadow-sm shrink-0"
              aria-label="Close menu"
            >
              <X size={15} strokeWidth={2.5} />
            </button>
          </div>

          {/* Profile Card */}
          <div className="bg-[#0B256B] rounded-2xl p-2.5 px-3 flex items-center gap-3 mb-5 border border-white/10">
            <div className="w-9 h-9 rounded-full bg-[#00A6E3] text-white font-bold flex items-center justify-center text-sm shrink-0">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{displayName}</p>
              <p className="text-[11px] text-white/60 truncate">{displayEmail}</p>
            </div>
          </div>

          {/* Links */}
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
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? "bg-[#00D084] text-[#042C89]"
                      : "text-white hover:bg-white/10"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <img
                      src={isActive ? item.activeIcon : item.icon}
                      alt=""
                      className={`w-4 h-4 object-contain shrink-0 ${
                        !isActive && item.needsInvert ? "brightness-0 invert" : ""
                      }`}
                    />
                    <span className="truncate flex-1">{item.name}</span>
                    {item.badge && (
                      <span
                        className={`text-[10px] font-black shrink-0 ${
                          item.badge === "1"
                            ? "w-4 h-4 rounded-full flex items-center justify-center"
                            : "px-2 py-0.5 rounded-full"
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

        {/* Footer */}
        <div className="pt-4 border-t border-white/10 mt-6">
          <a
            href="https://synco-website.netlify.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center border border-white hover:bg-white/10 text-white rounded-full py-2 px-4 text-xs font-bold transition mb-3"
          >
            Back to the website
          </a>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-white hover:text-white/80 text-xs font-semibold px-2 py-1.5 transition cursor-pointer"
          >
            <LogOut size={15} />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;
