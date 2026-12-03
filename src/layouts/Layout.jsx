import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import OnboardingTour from "../components/OnboardingTour";
import MobileMenu from "./MobileMenu";
import HeaderBanner from "./HeaderBanner";
import Middleware from "./Middleware";

const hasStoredAuthToken = () => {
  if (typeof window === "undefined") return false;
  try {
    const hashToken = new URLSearchParams((window.location.hash || "").replace(/^#/, "")).get("authToken");
    const queryToken = new URLSearchParams(window.location.search || "").get("authToken");
    const urlToken = hashToken || queryToken;
    if (urlToken && urlToken !== "null" && urlToken !== "undefined" && String(urlToken).trim()) {
      return true;
    }
    const raw =
      localStorage.getItem("parentToken") ||
      localStorage.getItem("parent_token") ||
      localStorage.getItem("token") ||
      "";
    if (!raw || raw === "null" || raw === "undefined") return false;
    return Boolean(String(raw).replace(/^"|"$/g, "").trim());
  } catch {
    return false;
  }
};

const Layout = ({ children }) => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hasToken, setHasToken] = useState(hasStoredAuthToken);

  useEffect(() => {
    const syncToken = () => setHasToken(hasStoredAuthToken());
    syncToken();
    window.addEventListener("parent-auth-cleared", syncToken);
    window.addEventListener("storage", syncToken);
    return () => {
      window.removeEventListener("parent-auth-cleared", syncToken);
      window.removeEventListener("storage", syncToken);
    };
  }, [location.pathname, location.search]);

  // 🔒 Public Pages (No Middleware, No Sidebar/Header)
  const publicPaths = ["/auth/login", "/auth/forgot-password", "/auth/reset-password", "/auth/set-password"];
  const isPreLoginOfferView =
    location.pathname === "/waiting-list-offer" && !hasToken;

  if (publicPaths.includes(location.pathname) || isPreLoginOfferView) {
    return (
      <div className="flex containerMain min-h-screen bg-gray-100">
        <main className="flex-1 w-full bg-white xl:bg-transparent">
          {children}
        </main>
      </div>
    );
  }

  // 🚫 Full-page standalone booking flows where onboarding tour should not pop up
  const isBookingFlow =
    location.pathname.startsWith("/book-") ||
    location.pathname === "/booking" ||
    location.pathname === "/find-a-class" ||
    location.pathname.startsWith("/holiday-camps/booking") ||
    location.pathname.startsWith("/holiday-camps/booked") ||
    location.pathname.startsWith("/waiting-list") ||
    location.pathname.startsWith("/holiday-waiting-list") ||
    location.pathname.startsWith("/one-to-one-booking") ||
    location.pathname.startsWith("/one-to-one/offer") ||
    location.pathname.startsWith("/birthday-party/offer") ||
    location.pathname.startsWith("/offer") ||
    location.pathname.startsWith("/my-offer");

  // 🛡️ Protected Pages (Wrapped in Middleware)
  return (
    <Middleware>
      <div className="flex containerMain min-h-screen bg-[#f4f6f9]">
        <Sidebar />

        {/* Mobile Menu Overlay */}
        <MobileMenu isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />

        <main className="flex-1 w-full lg:w-[80%] xl:w-[85%] 2xl:w-[85%] bg-white xl:bg-transparent">
          <Header onMenuClick={() => setIsMobileMenuOpen(true)} />
          <div className="hidden md:p-6 p-3.5 sm:p-4 bg-[#f4f6f9]">
            <HeaderBanner />
          </div>
          {children}
          {!isBookingFlow && <OnboardingTour />}
        </main>
      </div>
    </Middleware>
  );
};

export default Layout;
