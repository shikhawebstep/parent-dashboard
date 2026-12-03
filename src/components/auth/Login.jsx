import { useState, useEffect, useRef } from "react";
import { Eye, EyeOff, Check, ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from "react-router-dom";
import TextLoginCodeModal from "./TextLoginCodeModal";
import { showError, ThemeSwal } from "../../../utils/swalHelper";
import {
  setPendingRedirectUrl,
  getPendingRedirectUrl,
  clearPendingRedirectUrl,
  isBookMembershipUrl,
  hasCompletedOnboarding,
} from "../../../utils/redirectHelper";
import {
  verifyParent2FALogin,
  resendParent2FALoginCode,
} from "../../services/venueService";
import axios from "axios";

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    remember: false,
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isTextCodeModalOpen, setIsTextCodeModalOpen] = useState(false);

  // 2FA login state (kept strictly in React state, never localStorage)
  const [twoFactorState, setTwoFactorState] = useState(null); // { tempToken, maskedTarget, method }
  const [twoFactorOtp, setTwoFactorOtp] = useState(["", "", "", "", "", ""]);
  const [twoFactorError, setTwoFactorError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendingCode, setResendingCode] = useState(false);
  const otpInputRefs = useRef([]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const redirectParam = params.get("redirect");
    if (redirectParam && isBookMembershipUrl(redirectParam)) {
      setPendingRedirectUrl(redirectParam);
    }

    const token = localStorage.getItem("parentToken");
    if (token) {
      const pendingUrl = getPendingRedirectUrl();
      if (pendingUrl && isBookMembershipUrl(pendingUrl)) {
        clearPendingRedirectUrl();
        window.location.replace(pendingUrl);
        return;
      }
      window.location.replace(redirectParam || "/");
    }
  }, []);

  useEffect(() => {
    const email = localStorage.getItem("parentEmail");
    const password = localStorage.getItem("parentPassword");
    if (email && password) {
      setFormData({
        email: email || "",
        password: password || "",
      })
    }
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const validate = () => {
    let newErrors = {};

    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Invalid email address";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const completeLoginSession = async (result, redirectTo) => {
    const token = result?.data?.token || result?.token || result?.data?.accessToken;
    const resetToken = result?.data?.resetToken || result?.data?.accessToken;
    if (!token) throw new Error("TOKEN_MISSING");

    localStorage.setItem("parentToken", token);
    localStorage.setItem("token", token);
    localStorage.setItem("parentData", JSON.stringify(result?.data?.admin || result?.admin || {}));
    if (formData.remember) {
      localStorage.setItem("parentEmail", formData.email);
      localStorage.setItem("parentPassword", formData.password);
    }

    const isFirstLogin =
      result?.data?.isFirstLogin !== undefined
        ? result?.data?.isFirstLogin
        : result?.data?.admin?.isFirstLogin;

    if (isFirstLogin === true || isFirstLogin === "true") {
      const promptResult = await ThemeSwal.fire({
        title: "Temporary Password",
        text: "You are currently using a temporary password. For security, would you like to change your password now?",
        icon: "info",
        showCancelButton: true,
        confirmButtonText: "Change Password",
        cancelButtonText: "Skip for Now",
        reverseButtons: true,
      });

      if (promptResult.isConfirmed) {
        localStorage.removeItem("parentToken");
        localStorage.removeItem("token");
        localStorage.removeItem("parentPassword");
        const changePasswordUrl = `/auth/set-password?token=${encodeURIComponent(resetToken)}`;
        try {
          navigate(changePasswordUrl);
        } catch {
          window.location.href = changePasswordUrl;
        }
        return;
      }
    }

    const params = new URLSearchParams(window.location.search);
    const explicitRedirect = params.get("redirect");
    const admin = result?.data?.admin || result?.admin || {};
    const tourCompleted = hasCompletedOnboarding(admin);
    const pendingUrl = getPendingRedirectUrl();

    if (explicitRedirect && !isBookMembershipUrl(explicitRedirect)) {
      window.location.replace(explicitRedirect);
      return;
    }

    if (pendingUrl && isBookMembershipUrl(pendingUrl)) {
      if (tourCompleted) {
        clearPendingRedirectUrl();
        window.location.replace(pendingUrl);
        return;
      } else {
        setPendingRedirectUrl(pendingUrl);
        window.location.replace("/bookings");
        return;
      }
    }

    window.location.replace(redirectTo);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    const rawApiUrl = import.meta.env.VITE_API_BASE_URL || "https://api.grabbite.com";
    const cleanApiUrl = rawApiUrl.replace(/\/+$/, "");

    const params = new URLSearchParams(window.location.search);
    const redirectTo = params.get("redirect") || "/bookings";

    setLoading(true);
    try {
      const response = await axios.post(
        `${cleanApiUrl}/api/parent/auth/login`,
        {
          email: formData.email,
          password: formData.password,
        },
        { headers: { "Content-Type": "application/json" } }
      );
      const result = response?.data;
      const requires2FA = Boolean(result?.requires2FA || result?.data?.requires2FA);

      if (requires2FA) {
        const tempToken = result?.data?.tempToken || result?.tempToken || "";
        if (!tempToken) throw new Error("TEMP_TOKEN_MISSING");
        setTwoFactorState({
          tempToken,
          maskedTarget: result?.data?.maskedTarget || result?.maskedTarget || "",
          method: result?.data?.method || result?.method || "sms",
        });
        setTwoFactorOtp(["", "", "", "", "", ""]);
        setTwoFactorError("");
        setResendCooldown(60);
        setLoading(false);
        return;
      }

      setLoading(false);
      await completeLoginSession(result, redirectTo);
    } catch (error) {
      setLoading(false);

      let message = "Something went wrong. Please try again.";

      if (error.code === "ERR_NETWORK") {
        message = "Cannot connect to server.";
      } else if (error.message === "TOKEN_MISSING" || error.message === "TEMP_TOKEN_MISSING") {
        message = "Token not returned by API.";
      } else if (error.response) {
        message =
          error.response.data?.message ||
          error.response.data?.error ||
          "Invalid email or password.";
      }

      showError("Login Failed", message);
    }
  };

  const handleOtpDigitChange = (index, rawVal) => {
    const digits = rawVal.replace(/\D/g, "");
    if (!digits) {
      const next = [...twoFactorOtp];
      next[index] = "";
      setTwoFactorOtp(next);
      setTwoFactorError("");
      return;
    }

    if (digits.length > 1) {
      const next = [...twoFactorOtp];
      digits.slice(0, 6 - index).split("").forEach((d, offset) => {
        next[index + offset] = d;
      });
      setTwoFactorOtp(next);
      setTwoFactorError("");
      const focusIdx = Math.min(5, index + digits.length);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...twoFactorOtp];
    next[index] = digits;
    setTwoFactorOtp(next);
    setTwoFactorError("");
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !twoFactorOtp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    const code = twoFactorOtp.join("");
    if (code.length < 6) {
      setTwoFactorError("Please enter all 6 digits of your SMS code.");
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const redirectTo = params.get("redirect") || "/bookings";

    setLoading(true);
    setTwoFactorError("");
    try {
      const result = await verifyParent2FALogin({
        tempToken: twoFactorState?.tempToken,
        code,
      });
      setLoading(false);
      setTwoFactorState(null);
      await completeLoginSession(result, redirectTo);
    } catch (err) {
      setLoading(false);
      setTwoFactorError(err?.message || "Invalid or expired verification code.");
    }
  };

  const handleResend2FA = async () => {
    if (!twoFactorState?.tempToken || resendCooldown > 0 || resendingCode) return;
    setResendingCode(true);
    setTwoFactorError("");
    try {
      await resendParent2FALoginCode({ tempToken: twoFactorState.tempToken });
      setResendCooldown(60);
    } catch (err) {
      if (err?.status === 429 && err?.retryAfterSeconds) {
        setResendCooldown(Number(err.retryAfterSeconds));
      }
      setTwoFactorError(err?.message || "Could not resend verification code.");
    } finally {
      setResendingCode(false);
    }
  };

  if (twoFactorState) {
    return (
      <div className="w-full">
        <div className="text-center mb-6">
          <img
            src="/Samba-connect-images/samba-connect-logo-navy.png"
            alt="Samba Connect"
            className="w-[145px] sm:w-[207px] mb-8 md:mb-10 mx-auto object-contain"
          />
          <div className="w-12 h-12 rounded-full bg-[#EBF2FF] text-[#042C89] flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-[26px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-tight">
            Two-factor verification
          </h2>
          <p className="text-[#797A88] text-[13px] sm:text-[15px] mt-2 font-medium">
            Enter the 6-digit SMS code sent to{" "}
            <span className="font-bold text-[#042C89]">
              {twoFactorState.maskedTarget || "your mobile number"}
            </span>
            .
          </p>
        </div>

        <form onSubmit={handleVerify2FA} className="space-y-5">
          <div className="grid grid-cols-6 gap-2 sm:gap-3">
            {twoFactorOtp.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  otpInputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={digit}
                onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                aria-label={`Digit ${idx + 1}`}
                className={`h-12 sm:h-14 text-center text-lg sm:text-xl font-bold rounded-xl border bg-white text-[#042C89] outline-none transition ${
                  twoFactorError
                    ? "border-red-500 focus:border-red-600"
                    : "border-[#C9D3F0] focus:border-[#042C89] focus:ring-2 focus:ring-[#042C89]/20"
                }`}
              />
            ))}
          </div>

          {twoFactorError && (
            <p className="text-red-500 text-xs sm:text-sm font-medium text-center">
              {twoFactorError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[48px] sm:min-h-[58px] py-3 px-6 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[14px] sm:text-[17px] flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-70 cursor-pointer"
          >
            {loading && (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            <span>{loading ? "Verifying..." : "Verify & Log in"}</span>
          </button>

          <div className="flex items-center justify-between gap-3 pt-1 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => {
                setTwoFactorState(null);
                setTwoFactorOtp(["", "", "", "", "", ""]);
                setTwoFactorError("");
              }}
              className="inline-flex items-center gap-1.5 text-[#797A88] hover:text-[#042C89] font-bold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to login</span>
            </button>

            <button
              type="button"
              disabled={resendCooldown > 0 || resendingCode}
              onClick={handleResend2FA}
              className="text-[#00A6E3] hover:underline font-bold disabled:opacity-50 cursor-pointer"
            >
              {resendingCode
                ? "Sending..."
                : resendCooldown > 0
                ? `Resend code in ${resendCooldown}s`
                : "Resend code"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="text-center mb-4 sm:mb-6">
        <img
          src="/Samba-connect-images/samba-connect-logo-navy.png"
          alt="Samba Connect"
          className="w-[145px] sm:w-[207px] mb-8 md:mb-10 sm:mb-14 mx-auto object-contain"
        />
        <h2 className="text-[28px] sm:text-[40px] font-recline font-bold text-[#042C89] leading-[1.05] sm:leading-[1]">
          Welcome<br/>
          <span className="highlight-line font-normal text-[38px] sm:text-[50px] font-gasoek text-[#00D084] relative inline-block select-none mt-0.5 sm:mt-0">
            back!
          </span>
        </h2>
        <p className="text-[#797A88] text-[13px] sm:text-[16px] mt-3 sm:mt-4 font-medium">
          Log in to manage your bookings.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full">
        <div className="mb-3 sm:mb-4">
          <label className="text-[13px] sm:text-[14px] font-bold text-[#042C89] mb-1 sm:mb-1.5 block">
            Email
          </label>
          <input
            type="email"
            name="email"
            placeholder="sarah@email.com"
            value={formData.email}
            onChange={handleChange}
            className={`w-full h-[46px] sm:h-auto px-3.5 sm:px-4 py-2.5 sm:py-3 bg-white border ${
              errors.email ? "border-red-500" : "border-[#C9D3F0]"
            } rounded-xl text-[14px] sm:text-[16px] placeholder:text-[#797A88] text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#042C89]/20 focus:border-[#042C89] transition`}
          />
          {errors.email && (
            <p className="text-red-500 text-xs mt-1">{errors.email}</p>
          )}
        </div>

        <div className="mb-2.5 sm:mb-3">
          <label className="text-[13px] sm:text-[14px] font-bold text-[#042C89] mb-1 sm:mb-1.5 block">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="•••••••••"
              value={formData.password}
              onChange={handleChange}
              className={`w-full h-[46px] sm:h-auto px-3.5 sm:px-4 py-2.5 sm:py-3 bg-white border ${
                errors.password ? "border-red-500" : "border-[#C9D3F0]"
              } rounded-xl text-[14px] sm:text-[16px] placeholder:text-[#797A88] text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#042C89]/20 focus:border-[#042C89] transition pr-10 sm:pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 sm:right-3.5 top-1/2 -translate-y-1/2 text-[#797A88] hover:text-[#042C89] transition cursor-pointer flex items-center justify-center"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              ) : (
                <Eye className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-red-500 text-xs mt-1">{errors.password}</p>
          )}
        </div>

        {/* Keep me logged in + Forgot password */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 mt-3.5 sm:mt-4 mb-6">
          <label className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none text-[#34353B] font-bold text-[12px] sm:text-[13px]">
            <input
              type="checkbox"
              name="remember"
              checked={formData.remember}
              onChange={handleChange}
              className="sr-only peer"
            />
            <span
              className={`w-[18px] h-[18px] sm:w-6 sm:h-6 rounded-[5px] sm:rounded-lg shrink-0 flex items-center justify-center border-[1.5px] sm:border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-[#042C89]/30 ${
                formData.remember
                  ? "bg-[#042C89] border-[#042C89]"
                  : "bg-white border-[#C9D3F0]"
              }`}
            >
              {formData.remember && (
                <Check strokeWidth={3.5} className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
              )}
            </span>
            <span>Keep me logged in</span>
          </label>
          <Link
            to="/auth/forgot-password"
            className="text-[#00A6E3] hover:underline font-bold text-[12px] sm:text-[13px] whitespace-nowrap"
          >
            Forgot password?
          </Link>
        </div>

        {/* Log in button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full h-[46px] sm:h-auto min-h-[46px] sm:min-h-[64px] py-2.5 sm:py-3.5 px-5 sm:px-6 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[14px] sm:text-[17px] flex items-center justify-center gap-2 sm:gap-2.5 shadow-sm hover:shadow-md transition disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading && (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          )}
          <span>{loading ? "Logging in..." : "Log in"}</span>
          {!loading && (
            <img
              src="/Samba-connect-images/icon-arrow-right-white.png"
              alt=""
              className="w-3.5 sm:w-[15px] object-contain"
            />
          )}
        </button>
      </form>

      {/* or divider */}
      <div className="flex items-center gap-3 sm:gap-4 my-5">
        <span className="flex-1 h-px bg-[#E4E9F4]" />
        <span className="text-[12px] sm:text-[15px] text-[#797A88] font-normal sm:font-bold">or</span>
        <span className="flex-1 h-px bg-[#E4E9F4]" />
      </div>

      {/* Text me a login code */}
      <button
        type="button"
        onClick={() => setIsTextCodeModalOpen(true)}
        className="w-full h-[46px] sm:h-auto min-h-[46px] sm:min-h-[60px] py-2.5 sm:py-3 px-5 sm:px-6 rounded-full border-[1.5px] sm:border-2 border-[#042C89] text-[#042C89] bg-white hover:bg-gray-50 font-bold text-[13px] sm:text-[15px] flex items-center justify-center gap-2 sm:gap-2.5 transition cursor-pointer"
      >
        <img
          src="/Samba-connect-images/icon-phone-navy.png"
          alt=""
          className="w-3 sm:w-[15px] object-contain"
        />
        <span>Text me a login code</span>
      </button>

      {/* Text Login Code Modal */}
      <TextLoginCodeModal
        isOpen={isTextCodeModalOpen}
        onClose={() => setIsTextCodeModalOpen(false)}
      />

      {/* New to Samba */}
      <div className="mt-8 sm:mt-10 text-center text-[12px] sm:text-[14px] text-[#797A88] pb-2 sm:pb-0">
        <div>New to Samba?</div>
        <Link
          to="/book-free-trial"
          className="text-[#00A6E3] font-bold hover:underline block mt-0.5 sm:mt-1 text-[13.5px] sm:text-[16px]"
        >
          Book a FREE trial
        </Link>
      </div>
    </div>
  );
};

export default Login;