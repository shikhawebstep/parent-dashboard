import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  ShieldCheck,
  User,
} from "lucide-react";
import Loader from "../../../components/Loader";
import { useToast } from "../../../components/common/Toaster";
import {
  acceptWaitingListOffer,
  declineWaitingListOffer,
  getMyWaitingListOffers,
  getParentAuth,
  getWaitingListOfferByToken,
  loginParentAuth,
  resendParent2FALoginCode,
  verifyParent2FALogin,
} from "../../../services/venueService";
import {
  OfferActiveView,
  OfferMovedOnView,
  OfferTrialBookedView,
} from "../../../components/waiting-list/WaitingListOfferViews";
import {
  emitWaitingListOffersUpdated,
  normalizeOffer,
  useOfferCountdown,
} from "../../../utils/waitingListOfferHelpers";

const WL_IMG_BASE = "https://webstepdev.com/demo/syncoWebsiteImages/waitinglist";
const WHITE_LINE = `${WL_IMG_BASE}/whiteunderline.png`;
const HERO_BG = `${WL_IMG_BASE}/offerpageherobg.png`;
const HERO_BG_MOBILE = `${WL_IMG_BASE}/offerpageherobgmobile.png`;
const GIFT_ICON = `${WL_IMG_BASE}/gift.png`;

const hasParentToken = () => Boolean(getParentAuth().token);

function PreLoginOfferView({ offer, tokenParam }) {
  const toast = useToast();
  const norm = useMemo(() => normalizeOffer(offer), [offer]);
  const { hours, mins, secs, expired } = useOfferCountdown(offer);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Optional 2FA state
  const [twoFactorState, setTwoFactorState] = useState(null);
  const [twoFactorOtp, setTwoFactorOtp] = useState(["", "", "", "", "", ""]);
  const [twoFactorError, setTwoFactorError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const finishLogin = (result) => {
    const authToken =
      result?.data?.token || result?.token || result?.data?.accessToken;
    if (!authToken) {
      throw new Error("Authentication token not returned by server.");
    }

    const admin = result?.data?.admin || result?.admin || {};
    localStorage.setItem("parentToken", authToken);
    localStorage.setItem("parent_token", authToken);
    localStorage.setItem("token", authToken);
    localStorage.setItem("parentData", JSON.stringify(admin));
    if (admin?.email || email) {
      localStorage.setItem("parentEmail", admin?.email || email.trim().toLowerCase());
    }

    emitWaitingListOffersUpdated();
    toast.success("Logged in! Loading your waiting list offer...");

    const targetToken = norm?.offerToken || tokenParam;
    const targetUrl = targetToken
      ? `/waiting-list-offer?token=${encodeURIComponent(targetToken)}`
      : "/waiting-list-offer";
    window.location.replace(targetUrl);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setFormError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginParentAuth(email, password);
      const requires2FA = Boolean(
        result?.requires2FA || result?.data?.requires2FA
      );

      if (requires2FA) {
        const tempToken = result?.data?.tempToken || result?.tempToken || "";
        if (!tempToken) {
          throw new Error("Two-factor verification token missing.");
        }
        setTwoFactorState({
          tempToken,
          maskedTarget: result?.data?.maskedTarget || result?.maskedTarget || "",
        });
        setTwoFactorOtp(["", "", "", "", "", ""]);
        setTwoFactorError("");
        setResendCooldown(60);
        return;
      }

      finishLogin(result);
    } catch (err) {
      const msg = err?.message || "Invalid email or password.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpChange = (index, raw) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      const next = [...twoFactorOtp];
      next[index] = "";
      setTwoFactorOtp(next);
      setTwoFactorError("");
      return;
    }

    if (digits.length > 1) {
      const next = [...twoFactorOtp];
      digits
        .slice(0, 6 - index)
        .split("")
        .forEach((d, offset) => {
          next[index + offset] = d;
        });
      setTwoFactorOtp(next);
      setTwoFactorError("");
      const focusIdx = Math.min(5, index + digits.length);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...twoFactorOtp];
    next[index] = digits;
    setTwoFactorOtp(next);
    setTwoFactorError("");
    if (index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !twoFactorOtp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    const code = twoFactorOtp.join("");
    if (code.length < 6) {
      setTwoFactorError("Please enter all 6 digits.");
      return;
    }

    setSubmitting(true);
    setTwoFactorError("");
    try {
      const result = await verifyParent2FALogin({
        tempToken: twoFactorState?.tempToken,
        code,
      });
      finishLogin(result);
    } catch (err) {
      setTwoFactorError(err?.message || "Invalid or expired verification code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend2FA = async () => {
    if (!twoFactorState?.tempToken || resendCooldown > 0 || resending) return;
    setResending(true);
    setTwoFactorError("");
    try {
      await resendParent2FALoginCode({ tempToken: twoFactorState.tempToken });
      setResendCooldown(60);
    } catch (err) {
      setTwoFactorError(err?.message || "Could not resend code.");
    } finally {
      setResending(false);
    }
  };

  if (!norm) return null;

  const isOfferUnavailable =
    norm.isExpired || norm.isDeclined || norm.isAccepted || expired;
  const deadlineStr =
    norm.deadlineTime && norm.deadlineDate
      ? `${norm.deadlineTime} (${norm.deadlineDate})`
      : norm.deadlineTime || norm.deadlineDate;

  return (
    <div className="min-h-screen bg-[#F6F8FC] flex flex-col">
      {/* Top Brand Bar */}
      <header className="bg-white border-b border-[#E6EAF3] px-4 sm:px-8 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <img
            src="/Samba-connect-images/samba-connect-logo-navy.png"
            alt="Samba Connect"
            className="h-8 sm:h-9 w-auto object-contain"
          />
          {norm.queuePosition && (
            <span className="poppins text-[12px] font-bold bg-[#E6F4FB] text-[#042C89] px-3.5 py-1.5 rounded-full">
              {norm.queuePosition}
            </span>
          )}
        </div>
      </header>

      {/* Hero Strip */}
      <section className="relative w-full bg-[#042C89] overflow-hidden">
        <picture>
          <source media="(min-width: 640px)" srcSet={HERO_BG} />
          <img
            src={HERO_BG_MOBILE}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />
        </picture>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center py-9 sm:py-12">
          <span className="poppins block text-[#FFDE14] font-semibold text-[12px] sm:text-[13px] tracking-wide uppercase mb-2">
            {isOfferUnavailable
              ? "Waiting list update"
              : "Space held for 3 hours"}
          </span>

          <h1 className="mb-4">
            <span className="recline block text-white font-bold text-[26px] sm:text-[34px] leading-[1.15]">
              Welcome back, {norm.parentFirstName || "Parent"}
            </span>
            <span className="inline-block mt-1">
              <span className="gasoek block text-[#FFDE14] uppercase text-[32px] sm:text-[44px] leading-[1.05]">
                {isOfferUnavailable
                  ? `${norm.childFirstName}'s offer`
                  : `A space is ready for ${norm.childFirstName}!`}
              </span>
              <img src={WHITE_LINE} alt="" className="block w-0 min-w-full h-auto -mt-1" />
            </span>
          </h1>

          {!isOfferUnavailable && (
            <>
              <div className="flex items-center justify-center gap-3 max-w-[440px] mx-auto mb-3">
                {[
                  { v: hours, l: "hours" },
                  { v: mins, l: "mins" },
                  { v: secs, l: "secs" },
                ].map((b) => (
                  <div
                    key={b.l}
                    className="flex-1 bg-white rounded-[16px] py-3 px-2 flex flex-col items-center justify-center shadow-md"
                  >
                    <span className="gasoek text-[#042C89] text-[26px] sm:text-[32px] leading-none">
                      {b.v}
                    </span>
                    <span className="poppins text-[#797A88] text-[11px] mt-1">
                      {b.l}
                    </span>
                  </div>
                ))}
              </div>
              {deadlineStr && (
                <p className="poppins text-white/95 text-[13px] font-semibold">
                  Book by {deadlineStr}
                </p>
              )}
            </>
          )}
        </div>
      </section>

      {/* Main Content: Side Card Preview + Login Form */}
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-6 lg:gap-8 items-start">
          {/* LEFT: Offer Preview Card */}
          <div className="bg-white rounded-[24px] border border-[#E6EAF3] shadow-[0_8px_24px_rgba(4,44,137,0.06)] p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-4 pb-4 border-b border-[#E6EAF3]">
              <div className="w-[68px] h-[78px] bg-[#FFDE14] rounded-[14px] flex flex-col items-center justify-center shrink-0">
                <span className="poppins text-[#042C89] text-[10px] font-bold leading-none">
                  OFFER
                </span>
                <span className="gasoek text-[#042C89] text-[26px] leading-none my-1">
                  3H
                </span>
                <span className="poppins text-[#042C89] text-[10px] font-bold leading-none">
                  FREE
                </span>
              </div>

              <div className="min-w-0 space-y-1">
                <h2 className="poppins text-[#042C89] font-bold text-[18px] leading-tight">
                  {norm.venueName}
                </h2>
                {norm.venueAddress && (
                  <p className="poppins text-[#797A88] text-[12px] flex items-center gap-1.5">
                    <MapPin size={13} className="text-[#00A6E3] shrink-0" />
                    <span>{norm.venueAddress}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2.5 text-[13px] sm:text-[14px]">
              <p className="poppins flex items-center gap-2 text-[#34353B] font-bold">
                <User size={15} className="text-[#00A6E3] shrink-0" />
                <span>
                  {norm.childFirstName}
                  {norm.className ? ` · ${norm.className}` : ""}
                </span>
              </p>

              {(norm.dayLabel || norm.timeRange) && (
                <p className="poppins flex items-center gap-2 text-[#34353B] font-bold">
                  <Clock size={15} className="text-[#00A6E3] shrink-0" />
                  <span>
                    {[norm.dayLabel, norm.timeRange].filter(Boolean).join(" · ")}
                  </span>
                </p>
              )}

              {norm.nextClassDateFormatted && (
                <p className="poppins flex items-center gap-2 text-[#042C89] font-bold">
                  <Calendar size={15} className="text-[#00A6E3] shrink-0" />
                  <span>Next class: {norm.nextClassDateFormatted}</span>
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-[#E6EAF3] flex items-center justify-between gap-2">
              <span className="poppins inline-flex items-center gap-2 text-[#067A4B] text-[13px] font-bold">
                <img src={GIFT_ICON} alt="" className="w-4 h-4 object-contain" />
                <span>First trial session is FREE</span>
              </span>
              {norm.bookingRef && (
                <span className="poppins text-[11px] text-[#797A88]">
                  {norm.bookingRef}
                </span>
              )}
            </div>
          </div>

          {/* RIGHT: Login Form */}
          <div className="bg-white rounded-[24px] border border-[#E6EAF3] shadow-[0_8px_24px_rgba(4,44,137,0.06)] p-5 sm:p-8">
            {twoFactorState ? (
              <form onSubmit={handleVerify2FA} className="space-y-5">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[#EBF2FF] text-[#042C89] flex items-center justify-center mx-auto">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h3 className="recline text-[22px] font-bold text-[#042C89]">
                    Two-factor verification
                  </h3>
                  <p className="poppins text-[13px] text-[#797A88]">
                    Enter the 6-digit SMS code sent to{" "}
                    <strong className="text-[#042C89]">
                      {twoFactorState.maskedTarget || "your mobile number"}
                    </strong>
                  </p>
                </div>

                <div className="grid grid-cols-6 gap-2">
                  {twoFactorOtp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="h-12 text-center text-lg font-bold text-[#042C89] border border-[#C9D3F0] rounded-xl focus:border-[#042C89] outline-none"
                    />
                  ))}
                </div>

                {twoFactorError && (
                  <p className="text-xs text-red-600 font-semibold text-center">
                    {twoFactorError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="poppins w-full h-[50px] rounded-full bg-[#0DD180] hover:bg-[#0bbb71] text-white font-bold text-[15px] transition cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Verifying..." : "Verify & Continue"}
                </button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => setTwoFactorState(null)}
                    className="text-[#797A88] font-semibold hover:text-[#042C89] cursor-pointer"
                  >
                    ← Back to login
                  </button>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || resending}
                    onClick={handleResend2FA}
                    className="text-[#00A6E3] font-bold hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : resending
                      ? "Sending..."
                      : "Resend code"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h3 className="recline text-[20px] sm:text-[24px] font-bold text-[#042C89]">
                    Log in to continue
                  </h3>
                  <p className="poppins text-[#797A88] text-[13px] mt-1">
                    {isOfferUnavailable
                      ? `Log in to check ${norm.childFirstName}'s waiting list status.`
                      : `Log in to book ${norm.childFirstName}'s FREE trial in 1 click.`}
                  </p>
                </div>

                {formError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold rounded-2xl px-4 py-3">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block poppins text-[13px] font-bold text-[#042C89] mb-1.5">
                    Account email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@email.com"
                    className="w-full h-[50px] bg-white border border-[#C9D3F0] rounded-[14px] px-4 text-[15px] text-[#34353B] poppins outline-none focus:border-[#042C89]"
                  />
                </div>

                <div>
                  <label className="block poppins text-[13px] font-bold text-[#042C89] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Your password"
                      className="w-full h-[50px] bg-white border border-[#C9D3F0] rounded-[14px] px-4 pr-12 text-[15px] text-[#34353B] poppins outline-none focus:border-[#042C89]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#797A88] hover:text-[#042C89] cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <Link
                    to="/auth/forgot-password"
                    className="poppins text-[#00A6E3] text-[13px] font-bold hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="poppins w-full h-[52px] bg-[#0DD180] hover:bg-[#0bbb71] text-white font-bold text-[16px] rounded-full transition cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  {submitting
                    ? "Logging in..."
                    : isOfferUnavailable
                    ? "Log in to view status"
                    : `Log in & view ${norm.childFirstName}'s space`}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

const WaitingListOfferPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const tokenParam = searchParams.get("token") || searchParams.get("offerToken") || "";
  const [isLoggedIn, setIsLoggedIn] = useState(hasParentToken);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [offer, setOffer] = useState(null);

  // Step transitions after actions or timer expiry
  const [bookedResult, setBookedResult] = useState(null);
  const [movedOnState, setMovedOnState] = useState(null); // { reason: 'expired' | 'passed' | 'left', message }
  const [submittingAccept, setSubmittingAccept] = useState(false);
  const [submittingDecline, setSubmittingDecline] = useState(false);

  const loadOffer = useCallback(async () => {
    setLoading(true);
    setError("");
    setBookedResult(null);
    setMovedOnState(null);

    try {
      if (tokenParam) {
        const data = await getWaitingListOfferByToken(tokenParam);
        setOffer(data);
        return;
      }

      if (hasParentToken()) {
        const res = await getMyWaitingListOffers();
        const firstActive = res.activeOffers?.[0] || res.all?.[0] || null;
        setOffer(firstActive);
        return;
      }

      setError("Offer link token is missing or invalid.");
    } catch (err) {
      if (err?.status === 401) {
        try {
          localStorage.removeItem("parentToken");
          localStorage.removeItem("parent_token");
          localStorage.removeItem("token");
        } catch {
          // ignore storage access issues
        }
        setIsLoggedIn(false);
        if (tokenParam) {
          try {
            const data = await getWaitingListOfferByToken(tokenParam);
            setOffer(data);
            return;
          } catch {
            // fall through to standard offer error
          }
        }
      }
      setError(err?.message || "Unable to load waiting list offer.");
    } finally {
      setLoading(false);
    }
  }, [tokenParam]);

  useEffect(() => {
    setIsLoggedIn(hasParentToken());
    loadOffer();
  }, [loadOffer]);

  useEffect(() => {
    const onAuthCleared = () => setIsLoggedIn(false);
    window.addEventListener("parent-auth-cleared", onAuthCleared);
    return () => window.removeEventListener("parent-auth-cleared", onAuthCleared);
  }, []);

  const norm = useMemo(() => normalizeOffer(offer), [offer]);

  const handleExpire = useCallback(() => {
    setMovedOnState((prev) =>
      prev || {
        reason: "expired",
        message: "",
      }
    );
  }, []);

  const handleAccept = async (normalized) => {
    const activeToken = normalized?.offerToken || tokenParam;
    if (!activeToken) return;

    setSubmittingAccept(true);
    try {
      const res = await acceptWaitingListOffer(
        activeToken,
        normalized?.nextClassDate || undefined
      );

      if (res.expired) {
        setMovedOnState({
          reason: "expired",
          message: res.message,
        });
        if (res.data) setOffer(res.data);
        emitWaitingListOffersUpdated();
        return;
      }

      setBookedResult(res.data);
      if (res.data?.offer) setOffer(res.data.offer);
      emitWaitingListOffersUpdated();
      toast.success(res.message || "Your FREE trial is booked!");
    } catch (err) {
      if (err?.status === 401) {
        localStorage.removeItem("parentToken");
        localStorage.removeItem("token");
        setIsLoggedIn(false);
        toast.error("Please log in to confirm your FREE trial.");
        return;
      }
      toast.error(err?.message || "Could not book trial. Please try again.");
    } finally {
      setSubmittingAccept(false);
    }
  };

  const handleDecline = async (normalized, leaveWaitingList) => {
    const activeToken = normalized?.offerToken || tokenParam;
    if (!activeToken) return;

    setSubmittingDecline(true);
    try {
      const res = await declineWaitingListOffer(activeToken, leaveWaitingList);
      setMovedOnState({
        reason: leaveWaitingList ? "left" : "passed",
        message: res.message,
      });
      emitWaitingListOffersUpdated();
      toast.success(
        leaveWaitingList
          ? "Removed from the waiting list."
          : "Space passed to the next family — you kept your place in line."
      );
    } catch (err) {
      if (err?.status === 401) {
        localStorage.removeItem("parentToken");
        localStorage.removeItem("token");
        setIsLoggedIn(false);
        return;
      }
      toast.error(err?.message || "Could not update waiting list offer.");
    } finally {
      setSubmittingDecline(false);
    }
  };

  if (loading) return <Loader />;

  if (error) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 bg-[#F6F8FC]">
        <div className="bg-white border border-[#E6EAF3] rounded-[24px] p-8 text-center max-w-md w-full shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle size={24} />
          </div>
          <h2 className="recline text-[22px] font-bold text-[#042C89]">
            Offer unavailable
          </h2>
          <p className="poppins text-[13px] text-[#797A88]">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={loadOffer}
              className="poppins h-[44px] px-6 rounded-full bg-[#042C89] text-white font-bold text-[13px] cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(
                  isLoggedIn
                    ? "/bookings"
                    : `/auth/login?redirect=${encodeURIComponent(
                        window.location.pathname + window.location.search
                      )}`
                )
              }
              className="poppins h-[44px] px-6 rounded-full bg-[#E6F4FB] text-[#042C89] font-bold text-[13px] cursor-pointer"
            >
              {isLoggedIn ? "Go to My Bookings" : "Log in"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!offer || !norm) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 bg-[#F6F8FC]">
        <div className="bg-white border border-[#E6EAF3] rounded-[24px] p-8 text-center max-w-md w-full shadow-sm space-y-4">
          <h2 className="recline text-[22px] font-bold text-[#042C89]">
            No active waiting list offers
          </h2>
          <p className="poppins text-[13px] text-[#797A88]">
            You don&apos;t have any pending waiting list spaces right now.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/bookings")}
              className="poppins h-[44px] px-6 rounded-full bg-[#042C89] text-white font-bold text-[13px] cursor-pointer"
            >
              Go to My Bookings
            </button>
            <button
              type="button"
              onClick={() => navigate("/find-a-class")}
              className="poppins h-[44px] px-6 rounded-full bg-[#E6F4FB] text-[#042C89] font-bold text-[13px] cursor-pointer"
            >
              Find a class
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Logged-out parent sees pre-login preview + login form
  if (!isLoggedIn) {
    return <PreLoginOfferView offer={offer} tokenParam={tokenParam} />;
  }

  // Step 4: Accepted -> "Leo's trial is BOOKED!"
  if (bookedResult || norm.isAccepted) {
    return (
      <OfferTrialBookedView
        offer={offer}
        bookingResult={bookedResult}
        onDone={() => navigate("/bookings")}
      />
    );
  }

  // Step 5: Expired / Passed / Declined -> "This space has MOVED ON"
  if (movedOnState || norm.isExpired || norm.isDeclined) {
    const reason =
      movedOnState?.reason || (norm.isDeclined ? "passed" : "expired");
    return (
      <OfferMovedOnView
        offer={offer}
        reason={reason}
        message={movedOnState?.message}
        submittingLeave={submittingDecline}
        onLeaveWaitingList={
          reason !== "left"
            ? () => handleDecline(norm, true)
            : undefined
        }
        onBackToBookings={() => navigate("/bookings")}
      />
    );
  }

  // Step 3: Active offer -> "A space is ready FOR LEO!" + 3-hour countdown
  return (
    <OfferActiveView
      offer={offer}
      variant="full"
      submittingAccept={submittingAccept}
      submittingDecline={submittingDecline}
      onAccept={handleAccept}
      onPassSpace={(n) => handleDecline(n, false)}
      onLeaveList={(n) => handleDecline(n, true)}
      onExpire={handleExpire}
    />
  );
};

export default WaitingListOfferPage;
