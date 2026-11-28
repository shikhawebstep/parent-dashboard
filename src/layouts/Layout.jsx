import { useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import OnboardingTour from "../components/OnboardingTour";
import MobileMenu from "./MobileMenu";
import HeaderBanner from "./HeaderBanner";
import Middleware from "./Middleware";

const Layout = ({ children }) => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // 🔒 Public Pages (No Middleware, No Sidebar/Header)
  const publicPaths = ["/auth/login", "/auth/forgot-password", "/auth/reset-password", "/auth/set-password"];
  
  if (publicPaths.includes(location.pathname)) {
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
    location.pathname.startsWith("/one-to-one-booking");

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
