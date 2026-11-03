import { useState, useEffect } from "react";
import { Eye, EyeOff, Check } from 'lucide-react';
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    const API_URL = import.meta.env.VITE_API_BASE_URL;

    // ✅ This correctly decodes a fully-encoded redirect param,
    // e.g. redirect=%2Fbook-membership%3FbookingId%3D1396%26venueId%3D65%26createdAt%3D...
    const params = new URLSearchParams(window.location.search);
    const redirectTo = params.get("redirect") || "/bookings";

    setLoading(true);
    try {
      const response = await axios.post(
        `${API_URL}api/parent/auth/login`,
        {
          email: formData.email,
          password: formData.password,
        },
        { headers: { "Content-Type": "application/json" } }
      );
      const result = response?.data;
      const token = result?.data?.token || result?.data?.accessToken;
      const resetToken = result?.data?.resetToken || result?.data?.accessToken;
      if (!token) throw new Error("TOKEN_MISSING");

      localStorage.setItem("parentToken", token);
      localStorage.setItem("parentData", JSON.stringify(result?.data?.admin));
      if (formData.remember) {
        localStorage.setItem("parentEmail", formData.email);
        localStorage.setItem("parentPassword", formData.password);
      }

      setLoading(false);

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

      // Check for pending Book Membership redirect
      const admin = result?.data?.admin || {};
      const tourCompleted = hasCompletedOnboarding(admin);
      const pendingUrl = getPendingRedirectUrl();

      if (pendingUrl && isBookMembershipUrl(pendingUrl)) {
        if (tourCompleted) {
          clearPendingRedirectUrl();
          window.location.replace(pendingUrl);
          return;
        } else {
          // Onboarding required: preserve pending redirect URL and start onboarding flow
          setPendingRedirectUrl(pendingUrl);
          window.location.replace("/bookings");
          return;
        }
      }

      window.location.replace(redirectTo);

    } catch (error) {
      setLoading(false);

      let message = "Something went wrong. Please try again.";

      if (error.code === "ERR_NETWORK") {
        message = "Cannot connect to server.";
      } else if (error.message === "TOKEN_MISSING") {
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

  return (
    <div className="w-full">
      <div className="text-center mb-6">
        <img
          src="/Samba-connect-images/samba-connect-logo-navy.png"
          alt="Samba Connect"
          className="w-[207px] mb-14 mx-auto object-contain"
        />
        <h2 className="text-3xl sm:text-[40px] font-recline font-bold text-[#042C89] leading-[1]">
          Welcome<br/>
        <span className="highlight-line font-normal text-[45px] sm:text-[50px] font-gasoek text-[#00D084]  relative inline-block select-none">
          back!
        </span>
        </h2>
        <p className="text-[#797A88] text-[16px] mt-4 font-medium">
          Log in to manage your bookings.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full">
        <div className="mb-4">
          <label className="text-[14px] font-bold text-[#042C89] mb-1.5 block">
            Email
          </label>
          <input
            type="email"
            name="email"
            placeholder="sarah@email.com"
            value={formData.email}
            onChange={handleChange}
            className={`w-full px-4 py-3 border ${
              errors.email ? "border-red-500" : "border-[#C9D3F0]"
            } rounded-xl text-[16px] placeholder:text-[#797A88] text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#042C89]/20 focus:border-[#042C89] transition`}
          />
          {errors.email && (
            <p className="text-red-500 text-xs mt-1">{errors.email}</p>
          )}
        </div>

        <div className="mb-3">
          <label className="text-[14px] font-bold text-[#042C89] mb-1.5 block">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="•••••••••"
              value={formData.password}
              onChange={handleChange}
              className={`w-full px-4 py-3 border ${
                errors.password ? "border-red-500" : "border-[#C9D3F0]"
              } rounded-xl text-[16px] placeholder:text-[#797A88] text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#042C89]/20 focus:border-[#042C89] transition pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#797A88] hover:text-[#042C89] transition cursor-pointer"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password && (
            <p className="text-red-500 text-xs mt-1">{errors.password}</p>
          )}
        </div>

        {/* Keep me logged in + Forgot password */}
        <div className="flex items-center justify-between gap-3 mt-4 mb-6">
          <label className="flex items-center gap-3 cursor-pointer select-none text-[#34353B] font-bold text-[14px] sm:text-[16px]">
            <input
              type="checkbox"
              name="remember"
              checked={formData.remember}
              onChange={handleChange}
              className="sr-only peer"
            />
            <span
              className={`w-6 h-6 rounded-lg shrink-0 flex items-center justify-center border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-[#042C89]/30 ${
                formData.remember
                  ? "bg-[#042C89] border-[#042C89]"
                  : "bg-white border-[#C9D3F0]"
              }`}
            >
              {formData.remember && (
                <Check size={14} strokeWidth={3.5} className="text-white" />
              )}
            </span>
            Keep me logged in
          </label>
          <Link
            to="/auth/forgot-password"
            className="text-[#00A6E3] hover:underline font-bold text-[14px] sm:text-[16px] whitespace-nowrap"
          >
            Forgot password?
          </Link>
        </div>

        {/* Log in button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-6 min-h-[64px] rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[18px] sm:text-[20px] flex items-center justify-center gap-2.5 shadow-sm hover:shadow-md transition disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading && (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          )}
          <span>{loading ? "Logging in..." : "Log in"}</span>
          {!loading && (
            <img
              src="/Samba-connect-images/icon-arrow-right-white.png"
              alt=""
              className="w-[15px] object-contain"
            />
          )}
        </button>
      </form>

      {/* or divider */}
      <div className="flex items-center gap-4 my-5">
        <span className="flex-1 h-px bg-[#E4E9F4]" />
        <span className="text-[15px] text-[#797A88] font-bold">or</span>
        <span className="flex-1 h-px bg-[#E4E9F4]" />
      </div>

      {/* Text me a login code */}
      <button
        type="button"
        onClick={() => setIsTextCodeModalOpen(true)}
        className="w-full py-3 min-h-[60px] px-6 rounded-full border-2 border-[#042C89] text-[#042C89] bg-white hover:bg-gray-50 font-bold text-[16px] sm:text-[18px] flex items-center justify-center gap-2.5 transition cursor-pointer"
      >
        <img
          src="/Samba-connect-images/icon-phone-navy.png"
          alt=""
          className="w-[15px] object-contain"
        />
        <span>Text me a login code</span>
      </button>

      {/* Text Login Code Modal */}
      <TextLoginCodeModal
        isOpen={isTextCodeModalOpen}
        onClose={() => setIsTextCodeModalOpen(false)}
      />

      {/* New to Samba */}
      <div className="mt-10 text-center text-[16px] text-[#797A88]">
        <div>New to Samba?</div>
        <Link
          to="/book-free-trial"
          className="text-[#00A6E3] font-bold hover:underline block mt-1 text-[16px]"
        >
          Book a FREE trial
        </Link>
      </div>
    </div>
  );
};

export default Login;