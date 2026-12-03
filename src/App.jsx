import { BrowserRouter, Routes, Route } from "react-router-dom";

import './App.css';
import AccountInformation from "./pages/dashboard/AccountInformation";
import Layout from "./layouts/Layout";
import LoginPage from "./pages/auth/Login";
import ForgotPasswordPage from "./pages/auth/ForgotPassword";
import ResetPasswordPage from "./pages/auth/ResetPassword";
import { StepProvider } from "./context/StepContext";
import { ProfileProvider } from "./context/ProfileContext";
import Booking from "./pages/dashboard/Booking";
import MyBookings from "./pages/dashboard/MyBookings";
import ReferFriend from "./pages/dashboard/ReferFriend";
import Surveys from "./pages/dashboard/Surveys";
import SurveyDetail from "./pages/dashboard/SurveyDetail";
import Settings from "./pages/dashboard/Settings";
import NotFound from "./pages/NotFound";
import { FeedbackProvider } from "./context/FeedbackContext";
import { SkillProvider } from "./context/SkillContext";
import Skills from "./components/profile/Skills";
import SkillDetail from "./components/profile/SkillDetail";
import Feedback from "./components/profile/Feedback";
import SetPassword from "./components/auth/SetPassword";
import Detail from "./components/profile/see-details/Detail";
import FreeTrialPage from "./pages/booking/FreeTrial";
import WaitingListPage from "./pages/booking/WaitingList";
import WaitingListConfirmedPage from "./pages/booking/WaitingList/WaitingListConfirmedPage";
import WaitingListOfferPage from "./pages/booking/WaitingList/WaitingListOfferPage";
import OneToOneBookingForm from "./components/booking/OneToOneBooking";
import MembershipPage from "./pages/booking/Membership";
import FindAClassPage from "./pages/booking/FindAClass";
import { ToastProvider } from "./components/common/Toaster";
import { PhoneInputProvider } from "./context/PhoneInputContext";
import { CommonProvider } from "./context/CommonContext";
import HolidayWaitingList from "./components/booking/HolidayWaitingList";
import HolidayCamps from "./pages/dashboard/HolidayCamps";
import HolidayCampBooking from "./pages/dashboard/HolidayCampBooking";
import MyFamily from "./pages/dashboard/MyFamily";
import PlansAndPayments from "./pages/dashboard/PlansAndPayments";
import PlanDetails from "./pages/dashboard/PlanDetails";
import OfferBookingPage from "./pages/offer/OfferBookingPage";

// Layout wrapper route â€” renders sidebar + header around its children
function LayoutRoute({ children }) {
  return <Layout>{children}</Layout>;
}

function App() {
  return (
    <StepProvider>
      <ProfileProvider>
        <SkillProvider>
          <FeedbackProvider>
            <PhoneInputProvider>
              <ToastProvider>
                <BrowserRouter>
                  <CommonProvider>
                    <Routes>

                      {/* â”€â”€ Auth pages â€” NO sidebar/header â”€â”€ */}
                      <Route path="/auth/login"           element={<LoginPage />} />
                      <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/auth/reset-password"  element={<ResetPasswordPage />} />
                      <Route path="/auth/set-password"    element={<SetPassword />} />

                      {/* â”€â”€ Booking Flows â€” WITH Parent Portal Header and Sidebar â”€â”€ */}
                      <Route element={<LayoutRoute><FreeTrialPage /></LayoutRoute>}   path="/book-free-trial" />
                      <Route element={<LayoutRoute><FreeTrialPage /></LayoutRoute>}   path="/book-trial" />
                      <Route element={<LayoutRoute><WaitingListPage /></LayoutRoute>} path="/waiting-list" />
                      <Route element={<LayoutRoute><WaitingListOfferPage /></LayoutRoute>} path="/waiting-list-offer" />
                      <Route element={<LayoutRoute><WaitingListConfirmedPage /></LayoutRoute>} path="/waiting-list/confirmed" />
                      <Route element={<LayoutRoute><WaitingListConfirmedPage /></LayoutRoute>} path="/holiday-waiting-list/confirmed" />
                      <Route element={<LayoutRoute><MembershipPage /></LayoutRoute>}  path="/book-membership" />
                      <Route element={<LayoutRoute><MembershipPage /></LayoutRoute>}  path="/book-a-membership" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/offer/:offerToken" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/offer" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/one-to-one/offer/:offerToken" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/one-to-one/offer" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/birthday-party/offer/:offerToken" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/birthday-party/offer" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/my-offer/:offerToken" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/my-offer" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/my-offers/:offerToken" />
                      <Route element={<LayoutRoute><OfferBookingPage /></LayoutRoute>} path="/my-offers" />

                      {/* â”€â”€ 404 â€” NO sidebar/header â”€â”€ */}
                      <Route path="*" element={<NotFound />} />

                      {/* â”€â”€ Dashboard routes â€” WITH sidebar/header via Layout â”€â”€ */}
                      <Route element={<LayoutRoute><Surveys /></LayoutRoute>} path="/surveys" />
                      <Route element={<LayoutRoute><SurveyDetail /></LayoutRoute>} path="/surveys/:id" />
                      <Route element={<LayoutRoute><AccountInformation /></LayoutRoute>} path="/" />
                      <Route element={<LayoutRoute><FindAClassPage /></LayoutRoute>} path="/booking" />
                      <Route element={<LayoutRoute><FindAClassPage /></LayoutRoute>} path="/find-a-class" />
                      <Route element={<LayoutRoute><OneToOneBookingForm /></LayoutRoute>} path="/one-to-one-booking" />
                      <Route element={<LayoutRoute><HolidayWaitingList /></LayoutRoute>} path="/holiday-waiting-list" />
                      <Route element={<LayoutRoute><MyBookings /></LayoutRoute>} path="/bookings" />
                      <Route element={<LayoutRoute><MyBookings /></LayoutRoute>} path="/my-bookings" />
                      <Route element={<LayoutRoute><ReferFriend /></LayoutRoute>} path="/refer" />
                      <Route element={<LayoutRoute><Detail /></LayoutRoute>} path="/account-information/see-details" />
                      <Route element={<LayoutRoute><MyFamily /></LayoutRoute>} path="/my-family" />
                      <Route element={<LayoutRoute><PlansAndPayments /></LayoutRoute>} path="/payments" />
                      <Route element={<LayoutRoute><PlanDetails /></LayoutRoute>} path="/payments/see-details/:bookingType/:id" />
                      <Route element={<LayoutRoute><PlanDetails /></LayoutRoute>} path="/payments/see-details/:id" />
                      <Route element={<LayoutRoute><PlanDetails /></LayoutRoute>} path="/payments/details/:bookingType/:id" />
                      <Route element={<LayoutRoute><PlanDetails /></LayoutRoute>} path="/payments/details/:id" />
                      <Route element={<LayoutRoute><ReferFriend /></LayoutRoute>} path="/rewards" />
                      <Route element={<LayoutRoute><HolidayCamps /></LayoutRoute>} path="/holiday-camps" />
                      <Route element={<LayoutRoute><HolidayCampBooking /></LayoutRoute>} path="/holiday-camps/booking" />
                      <Route element={<LayoutRoute><HolidayCampBooking /></LayoutRoute>} path="/holiday-camps/booked" />
                      <Route element={<LayoutRoute><HolidayCampBooking /></LayoutRoute>} path="/book-camp" />
                      <Route element={<LayoutRoute><SkillDetail /></LayoutRoute>} path="/skills/:id" />
                      <Route element={<LayoutRoute><Skills /></LayoutRoute>} path="/skills" />
                      <Route element={<LayoutRoute><Feedback /></LayoutRoute>} path="/feedback" />
                      <Route element={<LayoutRoute><Settings /></LayoutRoute>} path="/settings" />

                    </Routes>
                  </CommonProvider>
                </BrowserRouter>
              </ToastProvider>
            </PhoneInputProvider>
          </FeedbackProvider>
        </SkillProvider>
      </ProfileProvider>
    </StepProvider>
  );
}

export default App;
