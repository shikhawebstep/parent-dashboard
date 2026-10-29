import { Menu, User, Settings, LogOut } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { showConfirm, showSuccess } from "../../utils/swalHelper";
import NotificationPopup from "../components/NotificationPopup";
import { useProfile } from "../context/ProfileContext";

const Header = ({ onMenuClick }) => {
  const [dateTime, setDateTime] = useState(new Date());
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const dropdownRef = useRef(null);
  const notificationRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const getBreadcrumb = () => {
    const path = location.pathname;
    if (path === "/") {
      return (
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#042C89]">
          <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
          <span>Home</span>
        </div>
      );
    }
    if (path === "/bookings") {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
          <Link to="/" className="flex items-center gap-1.5 hover:underline">
            <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
            <span>Home</span>
          </Link>
          <span className="text-[#797A88]">&gt;</span>
          <span className="text-[#042C89]">My bookings</span>
        </div>
      );
    }
    if (path.startsWith("/holiday-camps") || path.startsWith("/holiday-waiting-list")) {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
          <Link to="/" className="flex items-center gap-1.5 hover:underline">
            <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
            <span>Home</span>
          </Link>
          <span className="text-[#797A88]">&gt;</span>
          <span className="text-[#042C89]">Holiday camps</span>
        </div>
      );
    }
    if (path.startsWith("/skills")) {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
          <Link to="/" className="flex items-center gap-1.5 hover:underline">
            <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
            <span>Home</span>
          </Link>
          <span className="text-[#797A88]">&gt;</span>
          <span className="text-[#042C89]">Skills tracker</span>
        </div>
      );
    }
    if (path === "/my-family" || path === "/account-information/see-details") {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
          <Link to="/" className="flex items-center gap-1.5 hover:underline">
            <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
            <span>Home</span>
          </Link>
          <span className="text-[#797A88]">&gt;</span>
          <span className="text-[#042C89]">My family</span>
        </div>
      );
    }
    if (path === "/payments" || path === "/booking") {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
          <Link to="/" className="flex items-center gap-1.5 hover:underline">
            <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
            <span>Home</span>
          </Link>
          <span className="text-[#797A88]">&gt;</span>
          <span className="text-[#042C89]">Payments</span>
        </div>
      );
    }
    if (path === "/refer" || path === "/rewards") {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
          <Link to="/" className="flex items-center gap-1.5 hover:underline">
            <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
            <span>Home</span>
          </Link>
          <span className="text-[#797A88]">&gt;</span>
          <span className="text-[#042C89]">Rewards</span>
        </div>
      );
    }
    if (path.startsWith("/surveys")) {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
          <Link to="/" className="flex items-center gap-1.5 hover:underline">
            <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
            <span>Home</span>
          </Link>
          <span className="text-[#797A88]">&gt;</span>
          <span className="text-[#042C89]">Surveys</span>
        </div>
      );
    }
    if (path === "/settings") {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
          <Link to="/" className="flex items-center gap-1.5 hover:underline">
            <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
            <span>Home</span>
          </Link>
          <span className="text-[#797A88]">&gt;</span>
          <span className="text-[#042C89]">Settings</span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 text-xs font-bold text-[#042C89]">
        <Link to="/" className="flex items-center gap-1.5 hover:underline">
          <img src="/Samba-connect-images/icon-home-cyan.png" alt="" className="w-4 h-4 object-contain" />
          <span>Home</span>
        </Link>
      </div>
    );
  };

  const { profile } = useProfile();
  let parentData = null;
  try {
    parentData = JSON.parse(localStorage.getItem("parentData"));
  } catch {
    parentData = null;
  }
  const API_URL = import.meta.env.VITE_API_BASE_URL;

  const unreadCount = notifications.filter((item) => {
    if (!item || !item.recipients) return false;
    const recipient =
      item.recipients.find((r) => r.recipientId === parentData?.id) ||
      item.recipients[0];
    return recipient ? recipient.isRead === false : false;
  }).length;

  const markNotificationsAsRead = async () => {
    const token = localStorage.getItem("parentToken");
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
            r.recipientId === parentData?.id ? { ...r, isRead: true } : r,
          ),
        })),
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

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsNotificationOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchNotificationList = () => {
      const token = localStorage.getItem("parentToken");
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
      },
    );
  };

  const firstName = parentData?.firstName || "Sarah";
  const userInitial = firstName.charAt(0).toUpperCase();

  const formattedDate = dateTime.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <header className="w-full bg-white border-b border-[#042C89]/10 shadow-xs px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Left: Mobile menu toggle & Breadcrumbs */}
        <div className="flex items-center gap-3">
          <button
            className="lg:hidden text-[#042C89] p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"
            onClick={onMenuClick}
          >
            <Menu className="w-6 h-6" />
          </button>
          <div>{getBreadcrumb()}</div>
        </div>

        {/* Right: Date, Notification Bell, User */}
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Formatted Date */}
          <span className="text-xs font-semibold text-[#797A88] hidden md:inline-block">
            {formattedDate}
          </span>

          {/* Notification bell */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={handleNotificationToggle}
              className="relative w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 flex items-center justify-center transition cursor-pointer border border-gray-200"
            >
              <img
                src="/Samba-connect-images/icon-bell-notification-navy.png"
                alt="Notification"
                className="w-4 h-4 object-contain"
              />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-[#FFDE14] rounded-full ring-2 ring-white"></span>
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
            className="relative flex items-center gap-2 cursor-pointer select-none"
            ref={dropdownRef}
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          >
            <span className="text-xs font-bold text-[#042C89] hidden sm:inline-block">
              {firstName}
            </span>
            <div className="w-8 h-8 rounded-full bg-[#EAF2FB] border border-[#042C89]/20 text-[#042C89] font-extrabold text-xs flex items-center justify-center">
              {userInitial}
            </div>

            {isDropdownOpen && (
              <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-[#042C89]/10 overflow-hidden z-50 animate-in fade-in duration-150">
                <div className="p-2 space-y-1">
                  <button
                    onClick={() => navigate("/my-family")}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 rounded-lg text-left cursor-pointer"
                  >
                    <User size={15} />
                    <span>My Profile</span>
                  </button>
                  <button
                    onClick={() => navigate("/settings")}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 rounded-lg text-left cursor-pointer"
                  >
                    <Settings size={15} />
                    <span>Settings</span>
                  </button>
                  <div className="h-px bg-gray-100 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg text-left cursor-pointer"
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
