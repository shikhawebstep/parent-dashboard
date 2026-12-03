import { Menu, User, Settings, LogOut } from "lucide-react";
import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { showConfirm, showSuccess } from "../../utils/swalHelper";
import NotificationPopup from "../components/NotificationPopup";
import { useProfile } from "../context/ProfileContext";
import { getParentAuth } from "../services/venueService";

// Friendly names for route segments
const ROUTE_LABELS = {
  bookings: "My bookings",
  "holiday-camps": "Holiday camps",
  "holiday-waiting-list": "Holiday waiting list",
  skills: "Skills tracker",
  "my-family": "My family",
  payments: "Payments",
  refer: "Rewards",
  rewards: "Rewards",
  surveys: "Surveys",
  settings: "Settings",
  booking: "Booking",
  "one-to-one-booking": "1-to-1 Booking",
  "book-free-trial": "Book Free Trial",
  "waiting-list": "Waiting List",
  "waiting-list-offer": "Waiting List Offer",
  offer: "Special Offer",
  "my-offer": "My Offers",
  "my-offers": "My Offers",
  "book-membership": "Book Membership",
  "account-information": "Account Information",
  "see-details": "Details",
};

// Custom hierarchy for routes that have logical parents not directly in the path
const ROUTE_HIERARCHY_OVERRIDES = {
  "/holiday-waiting-list": [
    { label: "Holiday camps", path: "/holiday-camps" },
    { label: "Waiting list" },
  ],
  "/account-information/see-details": [
    { label: "My family", path: "/my-family" },
    { label: "Details" },
  ],
  "/refer": [
    { label: "Rewards" },
  ],
  "/rewards": [
    { label: "Rewards" },
  ],
};

// Formats arbitrary route slugs into readable title labels
const formatSegmentLabel = (segment) => {
  if (ROUTE_LABELS[segment]) return ROUTE_LABELS[segment];

  // If segment is an ID (MongoDB ObjectId, UUID, or numbers), show "Details"
  if (
    /^[0-9a-fA-F]{24}$/.test(segment) ||
    /^[0-9a-fA-F-]{36}$/.test(segment) ||
    /^\d+$/.test(segment)
  ) {
    return "Details";
  }

  // Convert kebab-case or snake_case to Title Case
  return segment
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
};

const Header = ({ onMenuClick }) => {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const dropdownRef = useRef(null);
  const mobileNotificationRef = useRef(null);
  const desktopNotificationRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const { profile, fetchProfileData } = useProfile();

  // Load profile data dynamically if not already available (defer while cross-domain ?code= handoff is in flight)
  const hasRequestedProfile = useRef(false);
  useEffect(() => {
    const hasHandoffCode = new URLSearchParams(location.search).has("code");
    if (hasHandoffCode) return;

    if (!profile && !hasRequestedProfile.current && typeof fetchProfileData === "function") {
      hasRequestedProfile.current = true;
      fetchProfileData();
    }
  }, [profile, fetchProfileData, location.search]);

  // Keep the date dynamically updated
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Dynamic user data resolution from profile context & localStorage
  const parentData = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("parentData")) || null;
    } catch {
      return null;
    }
  }, [profile, location.search]);

  const currentUserId =
    profile?._id ||
    profile?.accountInfo?._id ||
    profile?.accountInfo?.id ||
    parentData?.id ||
    parentData?._id;

  const parentMeta = profile?.adminMeta?.parents?.[0];
  const firstName =
    profile?.accountInfo?.firstName ||
    parentMeta?.parentFirstName ||
    parentData?.firstName ||
    "";
  const lastName =
    profile?.accountInfo?.lastName ||
    parentMeta?.parentLastName ||
    parentData?.lastName ||
    "";
  const fullName =
    `${firstName} ${lastName}`.trim() ||
    parentData?.name ||
    firstName ||
    "User";
  const displayName = firstName || fullName;
  const displayEmail =
    profile?.accountInfo?.email ||
    parentMeta?.parentEmail ||
    parentData?.email ||
    "";
  const profilePhoto =
    profile?.accountInfo?.profile ||
    profile?.accountInfo?.photo ||
    parentData?.profileImage ||
    parentData?.photo ||
    parentData?.image ||
    null;
  const userInitial = (displayName.charAt(0) || "U").toUpperCase();

  // Dynamic Breadcrumb computation
  const breadcrumbs = useMemo(() => {
    const pathname = location.pathname;
    if (pathname === "/") return [];

    if (ROUTE_HIERARCHY_OVERRIDES[pathname]) {
      return ROUTE_HIERARCHY_OVERRIDES[pathname];
    }

    if (pathname === "/surveys" && location.search.includes("tab=Issues")) {
      return [
        { label: "Surveys", path: "/surveys" },
        { label: "Report an issue" },
      ];
    }

    if (
      pathname === "/surveys" &&
      (location.search.includes("tab=Your+feedback") ||
        location.search.includes("tab=Your%20feedback") ||
        location.search.includes("tab=Feedback"))
    ) {
      return [
        { label: "Surveys", path: "/surveys" },
        { label: "Your feedback" },
      ];
    }

    if (
      pathname.startsWith("/offer") ||
      pathname.startsWith("/my-offer") ||
      pathname.startsWith("/one-to-one/offer") ||
      pathname.startsWith("/birthday-party/offer")
    ) {
      return [{ label: "Your offer" }];
    }

    if (pathname.startsWith("/surveys/") && pathname !== "/surveys") {
      return [
        { label: "Surveys", path: "/surveys" },
        { label: "Leo's first month" },
      ];
    }

    if (pathname.startsWith("/skills")) {
      const parts = pathname.split("/").filter(Boolean);
      if (parts.length === 1) {
        return [{ label: "Skills tracker" }];
      } else if (parts.length >= 2) {
        return [
          { label: "Skills tracker", path: "/skills" },
          { label: "Neymar Jr." },
        ];
      }
    }

    const segments = pathname.split("/").filter(Boolean);
    let accumulatedPath = "";

    return segments.map((segment, index) => {
      accumulatedPath += `/${segment}`;
      const isLast = index === segments.length - 1;
      return {
        label: formatSegmentLabel(segment),
        path: isLast ? null : accumulatedPath,
      };
    });
  }, [location.pathname, location.search]);

  const API_URL = import.meta.env.VITE_API_BASE_URL;

  const unreadCount = notifications.filter((item) => {
    if (!item || !item.recipients) return false;
    const recipient =
      item.recipients.find((r) => r.recipientId === currentUserId) ||
      item.recipients[0];
    return recipient ? recipient.isRead === false : false;
  }).length;

  const markNotificationsAsRead = async () => {
    const { token } = getParentAuth();
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}api/parent/notification/read`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ category: "Updates" }),
      });

      if (!response.ok) return;

      setNotifications((prev) =>
        prev.map((item) => ({
          ...item,
          recipients: item.recipients?.map((r) =>
            r.recipientId === currentUserId ? { ...r, isRead: true } : r
          ),
        }))
      );
    } catch (error) {
      console.error("Mark-as-read error:", error);
    }
  };

  const handleNotificationToggle = () => {
    const willOpen = !isNotificationOpen;
    setIsNotificationOpen(willOpen);
    if (willOpen && unreadCount > 0) {
      markNotificationsAsRead();
    }
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      const clickedMobile = mobileNotificationRef.current?.contains(event.target);
      const clickedDesktop = desktopNotificationRef.current?.contains(event.target);
      if (!clickedMobile && !clickedDesktop) {
        setIsNotificationOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch notifications periodically
  useEffect(() => {
    const fetchNotificationList = () => {
      const { token } = getParentAuth();
      if (!token) return;

      fetch(`${API_URL}api/parent/notification`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((result) => {
          if (result?.data) {
            setNotifications(result.data?.customNotifications || []);
          }
        })
        .catch(() => {});
    };

    fetchNotificationList();
    const intervalId = setInterval(fetchNotificationList, 20000);
    return () => clearInterval(intervalId);
  }, [API_URL]);

  const handleLogout = () => {
    showConfirm("Are you sure?", "You want to logout?", "Yes, logout!").then(
      (result) => {
        if (result.isConfirmed) {
          localStorage.removeItem("parentToken");
          navigate("/auth/login");
          showSuccess("Logged Out!", "You have been logged out.");
        }
      }
    );
  };

  const formattedDate = currentDate.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const dropdownMenuItems = [
    {
      label: "My Profile",
      icon: User,
      action: () => navigate("/my-family"),
    },
    {
      label: "Settings",
      icon: Settings,
      action: () => navigate("/settings"),
    },
  ];

  return (
    <header className="w-full bg-white lg:min-h-[76px] lg:border-b lg:border-[#042C89]/10 lg:shadow-xs lg:px-10 lg:py-4">
      {/* ── MOBILE HEADER (< lg) ── */}
      <div className="lg:hidden w-full">
        {/* Navy Top Bar */}
        <div className="bg-[#042C89] px-4 py-2.5 min-h-[88px] flex items-center justify-between text-white shadow-xs">
          {/* Left: Samba S Icon */}
          <Link to="/" className="flex items-center">
            <img
              src="/Samba-connect-images/samba-connect-s-icon.png"
              alt="Samba Connect"
              className=" h-[44px] w-auto object-contain"
            />
          </Link>

          {/* Right: Notifications & White Circular Menu Button */}
          <div className="flex items-center gap-2.5">
            {/* Notification bell */}
            <div className="relative" ref={mobileNotificationRef}>
              <button
                onClick={handleNotificationToggle}
                className="relative w-[44px] h-[44px] rounded-full bg-white/15 hover:bg-white/20 flex items-center justify-center transition cursor-pointer text-white"
                aria-label="Notifications"
              >
                <img
                  src="/Samba-connect-images/icon-bell-notification-navy.png"
                  alt="Notifications"
                  className="w-[12px] object-contain brightness-0 invert"
                />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#FFDE14] rounded-full ring-2 ring-[#042C89]" />
                )}
              </button>

              {isNotificationOpen && (
                <div className="fixed sm:absolute right-4 top-14 sm:top-full sm:right-0 sm:mt-2 z-50">
                  <NotificationPopup
                    notifications={notifications}
                    onMarkRead={markNotificationsAsRead}
                  />
                </div>
              )}
            </div>

            {/* Circular White Menu Button */}
            <button
              className="w-[44px] h-[44px] rounded-full bg-white text-[#042C89] flex items-center justify-center shadow-xs hover:bg-gray-100 transition cursor-pointer"
              onClick={onMenuClick}
              aria-label="Toggle menu"
            >
              <Menu className="w-[13px]  text-[#042C89]" strokeWidth={3} />
            </button>
          </div>
        </div>

        {/* White Sub-header Breadcrumb Bar */}
        <div className="bg-white border-b border-[#042C89]/10 px-4 py-3.5 md:py-2 min-h-[38px] flex items-center">
          {breadcrumbs.length === 0 ? (
            <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#042C89]">
              <img
                src="/Samba-connect-images/icon-home-cyan.png"
                alt="Home"
                className="w-3.5 h-3.5 object-contain"
              />
              <span>Home</span>
            </div>
          ) : (
            <nav
              aria-label="Breadcrumbs"
              className="flex items-center gap-1.5 text-xs font-bold text-[#042C89] overflow-x-auto"
            >
              <Link
                to="/"
                className="flex items-center gap-1.5 hover:underline text-[#042C89] shrink-0"
              >
                <img
                  src="/Samba-connect-images/icon-home-cyan.png"
                  alt="Home"
                  className="w-3.5 h-3.5 object-contain"
                />
                <span>Home</span>
              </Link>
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <div
                    key={crumb.path || `${crumb.label}-${index}`}
                    className="flex items-center gap-1.5 shrink-0"
                  >
                    <span className="text-[#797A88] select-none text-[11px]">&gt;</span>
                    {isLast || !crumb.path ? (
                      <span className="text-[#042C89] truncate max-w-[140px]">
                        {crumb.label}
                      </span>
                    ) : (
                      <Link
                        to={crumb.path}
                        className="text-[#042C89] hover:underline truncate max-w-[120px]"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      {/* ── DESKTOP HEADER (lg and above) ── */}
      <div className="hidden lg:flex items-center justify-between">
        {/* Left: Breadcrumbs */}
        <div className="flex items-center gap-3">
          {/* Dynamic Breadcrumbs */}
          {breadcrumbs.length === 0 ? (
            <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#042C89]">
              <img
                src="/Samba-connect-images/icon-home-cyan.png"
                alt="Home"
                className="w-4 h-4 object-contain"
              />
              <span>Home</span>
            </div>
          ) : (
            <nav
              aria-label="Breadcrumbs"
              className="flex items-center gap-2 text-xs font-bold text-[#042C89]"
            >
              <Link
                to="/"
                className="flex items-center gap-1.5 hover:underline text-[#042C89]"
              >
                <img
                  src="/Samba-connect-images/icon-home-cyan.png"
                  alt="Home"
                  className="w-4 h-4 object-contain"
                />
                <span>Home</span>
              </Link>
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <div
                    key={crumb.path || `${crumb.label}-${index}`}
                    className="flex items-center gap-2"
                  >
                    <span className="text-[#797A88] select-none">&gt;</span>
                    {isLast || !crumb.path ? (
                      <span className="text-[#042C89] truncate max-w-[160px] sm:max-w-none">
                        {crumb.label}
                      </span>
                    ) : (
                      <Link
                        to={crumb.path}
                        className="text-[#042C89] hover:underline truncate max-w-[140px] sm:max-w-none"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          )}
        </div>

        {/* Right: Date, Notification Bell, User */}
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Dynamic Formatted Date */}
          <span className="text-[13px] font-bold text-[#797A88] hidden md:inline-block">
            {formattedDate}
          </span>

          {/* Notification bell */}
          <div className="relative" ref={desktopNotificationRef}>
            <button
              onClick={handleNotificationToggle}
              className="relative w-[40px] h-[40px] rounded-full bg-[#F6F8FC] flex items-center justify-center transition cursor-pointer"
              aria-label="Notifications"
            >
              <img
                src="/Samba-connect-images/icon-bell-notification-navy.png"
                alt="Notification"
                className="w-4 h-4 object-contain"
              />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-[#FFDE14] rounded-full ring-2 ring-white" />
              )}
            </button>

            {isNotificationOpen && (
              <NotificationPopup
                notifications={notifications}
                onMarkRead={markNotificationsAsRead}
              />
            )}
          </div>

          {/* User profile avatar & dropdown */}
          <div
            className="relative flex items-center gap-4 cursor-pointer select-none"
            ref={dropdownRef}
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            <span className="text-[14px] font-bold text-[#042C89] hidden sm:inline-block max-w-[120px] truncate">
              {displayName}
            </span>

            {profilePhoto ? (
              <img
                src={profilePhoto}
                alt={displayName}
                className="w-8 h-8 rounded-full object-cover border border-[#042C89]/20"
              />
            ) : (
              <div className="w-[40px] h-[40px] rounded-full bg-[#F6F8FC] text-[#042C89] font-bold text-[14px] flex items-center justify-center">
                {userInitial}
              </div>
            )}

            {isDropdownOpen && (
              <div className="absolute top-full right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-[#042C89]/10 overflow-hidden z-50 animate-in fade-in duration-150">
                <div className="px-3.5 py-2.5 bg-gray-50/70 border-b border-gray-100">
                  <p className="text-xs font-bold text-[#042C89] truncate">
                    {fullName}
                  </p>
                  {displayEmail && (
                    <p className="text-[11px] text-gray-500 truncate mt-0.5">
                      {displayEmail}
                    </p>
                  )}
                </div>
                <div className="p-1.5 space-y-0.5">
                  {dropdownMenuItems.map((item) => {
                    const IconComponent = item.icon;
                    return (
                      <button
                        key={item.label}
                        onClick={() => {
                          setIsDropdownOpen(false);
                          item.action();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 rounded-lg text-left cursor-pointer transition-colors"
                      >
                        <IconComponent size={15} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                  <div className="h-px bg-gray-100 my-1" />
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg text-left cursor-pointer transition-colors"
                  >
                    <LogOut size={15} />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;