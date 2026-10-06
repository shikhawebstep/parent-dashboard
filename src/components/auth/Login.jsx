import { useState, useEffect } from "react";
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from "react-router-dom";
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
    <div className="w-full h-full overflow-auto bg-white flex items-center p-5 lg:p-10 xl:p-0">
      <div className="w-full flex flex-col items-center justify-center m-auto ">
        <div className="text-center w-full mb-4 sm:mb-6">
          <div className="text-5xl font-bold text-blue-700 2xl:max-w-[80px] lg:max-w-[50px] max-w-[50px] sm:max-w-[60px] m-auto">
            <img src="/assets/sambaLogoBlue.png" alt="" className="w-full" />
          </div>
          <h2 className="2xl:text-[51px] text-[26px] sm:text-[32px] md:text-[38px] lg:text-[40px] font-semibold md:mt-3 mt-3 sm:mt-7">Welcome</h2>
          <p className="text-black md:text-[20px] text-[14px] sm:text-[16px] font-semibold">Bookings made simple.</p>
        </div>

        <form onSubmit={handleSubmit} className="xl:w-[55%] w-full">
          <div className="my-3.5 sm:my-5">
            <label className="text-[13.5px] sm:text-[15px] lg:text-[16px] 2xl:text-[18px] font-medium">Email</label>
            <input
              type="email"
              name="email"
              placeholder="Enter email"
              value={formData.email}
              onChange={handleChange}
              className={`w-full mt-1 px-3.5 sm:px-4 py-2 sm:py-2.5 border ${errors.email ? "border-red-500" : "border-[#D0CFD1]"
                } placeholder:text-[#717073] text-[13.5px] sm:text-base md:rounded-[14px] rounded-[10px] focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1">{errors.email}</p>
            )}
          </div>

          <div className="mb-1">
            <label className="text-[13.5px] sm:text-[15px] lg:text-[16px] 2xl:text-[18px] font-medium">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
                className={`w-full mt-1 px-3.5 sm:px-4 py-2 sm:py-2.5 border ${errors.password ? "border-red-500" : "border-[#D0CFD1]"
                  } placeholder:text-[#717073] text-[13.5px] sm:text-base md:rounded-[14px] rounded-[10px] focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 sm:top-3 text-gray-500 2xl:text-[18px] lg:text-[16px]"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">{errors.password}</p>
            )}
          </div>

          <div className="flex items-center justify-between mt-2 text-[13px] sm:text-[15px] md:text-[16px] mb-6 sm:mb-10">
            <label className="flex items-center gap-2 m-0 cursor-pointer">
              <input
                type="checkbox"
                name="remember"
                checked={formData.remember}
                onChange={handleChange}
                className="text-[#282829]"
              />
              Remember me
            </label>
            <Link to="/auth/forgot-password" className="text-[#282829] hover:underline m-0">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full my-6 md:my-0 bg-[#237FEA] text-white 2xl:text-[22px] lg:text-[16px] text-[14px] sm:text-base font-bold py-2.5 sm:py-3 md:rounded-[14px] rounded-[10px] hover:bg-blue-700 transition disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
          >
            {loading && <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
            {loading ? "Logging In..." : "Log In"}
          </button>
        </form>

        <div className="mt-6 sm:mt-10 max-w-[120px] sm:max-w-[150px] m-auto">
          <img src="/assets/sss-logo-parents.png" alt="" className="w-full" />
        </div>
      </div>
    </div>
  );
};

export default Login;