import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, ArrowLeft, CheckCircle2 } from "lucide-react";
import { showError, showSuccess } from "../../../utils/swalHelper";
import axios from "axios";

const SetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [passwords, setPasswords] = useState({
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!token) {
      showError(
        "Invalid Link",
        "Reset token is missing. Please request a new password reset link."
      ).then(() => {
        navigate("/auth/login");
      });
    }
  }, [token, navigate]);

  const safeNavigate = (path) => {
    try {
      navigate(path);
    } catch {
      window.location.href = path;
    }
  };

  const handleChange = (e) => {
    setPasswords({
      ...passwords,
      [e.target.name]: e.target.value,
    });
    if (errors[e.target.name]) {
      setErrors((prev) => ({ ...prev, [e.target.name]: "" }));
    }
  };

  const validate = () => {
    let newErrors = {};

    if (!passwords.password) {
      newErrors.password = "Password is required";
    } else if (passwords.password.length < 6) {
      newErrors.password = "Minimum 6 characters required";
    }

    if (!passwords.confirmPassword) {
      newErrors.confirmPassword = "Confirm password is required";
    } else if (passwords.password !== passwords.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    const API_URL = import.meta.env.VITE_API_BASE_URL;

    setLoading(true);

    try {
      await axios.post(
        `${API_URL}api/parent/auth/password/reset`,
        {
          token,
          newPassword: passwords.password,
          confirmPassword: passwords.confirmPassword,
        },
        { headers: { "Content-Type": "application/json" } }
      );

      await showSuccess(
        "Password Reset Successful",
        "You can now login with your new password."
      );
      safeNavigate("/auth/login");
    } catch (error) {
      console.error("RESET PASS ERROR:", error);

      let message = "Something went wrong. Please try again.";

      if (error.response) {
        message =
          error.response.data?.message ||
          error.response.data?.error ||
          "Could not reset password.";
      }

      showError("Reset Failed", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-white flex flex-col lg:flex-row overflow-x-hidden">
      {/* LEFT SECTION (HERO ON DESKTOP & TABLET) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#042C89] flex-col justify-between p-8 xl:p-14 xl:pb-4 overflow-hidden select-none min-h-screen">
        {/* Background textured animal-spot pattern */}
        <img
          src="/Samba-connect-images/bg-samba-pattern-navy-optimized.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
        />

        {/* Cyan curved shape swooping upwards */}
        <img
          src="/Samba-connect-images/bg-shape-cyan-curve.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Brand & Content */}
        <div className="relative z-10 max-w-lg">
          <img
            src="/Samba-connect-images/samba-connect-logo.png"
            alt="Samba Connect"
            className="w-[194px] mb-14 object-contain"
          />

          <span className="text-[13px] font-bold text-[#FFDE14] uppercase block mb-4 tracking-wider">
            SAMBA CONNECT
          </span>

          <h1 className="text-[36px] xl:text-[46px] font-recline font-bold text-white leading-[1.15]">
            Set new,
          </h1>
          <div className="relative inline-block mb-8">
            <span className="text-[45px] xl:text-[56px] font-gasoek text-[#FFDE14] leading-[1.15] block">
              password.
            </span>
            <img
              src="/Samba-connect-images/swoosh-underline-white.png"
              alt=""
              className="w-full h-2.5 object-cover"
            />
          </div>

          {/* Bullet points with green checkmarks */}
          <div className="space-y-4 pt-4 text-white text-sm xl:text-[16px] font-bold">
            <div className="flex items-center gap-3">
              <img
                src="/Samba-connect-images/icon-check-green.png"
                alt=""
                className="w-4 h-4 object-contain flex-shrink-0"
              />
              <span>Choose a strong, memorable password</span>
            </div>
            <div className="flex items-center gap-3">
              <img
                src="/Samba-connect-images/icon-check-green.png"
                alt=""
                className="w-4 h-4 object-contain flex-shrink-0"
              />
              <span>Instant access to your bookings &amp; profile</span>
            </div>
            <div className="flex items-center gap-3">
              <img
                src="/Samba-connect-images/icon-check-green.png"
                alt=""
                className="w-4 h-4 object-contain flex-shrink-0"
              />
              <span>Keep your family&apos;s details protected</span>
            </div>
          </div>
        </div>

        {/* Kids Cutout Image anchored at bottom */}
        <div className="relative z-10 w-full flex justify-center mt-auto pt-12">
          <img
            src="/Samba-connect-images/photo-kids-soccer-training-cutout.png"
            alt="Kids soccer training"
            className="w-full max-w-[420px] xl:max-w-[460px] object-contain drop-shadow-2xl"
          />
        </div>
      </div>

      {/* MOBILE HEADER FOR SMALL SCREENS */}
      <div className="lg:hidden bg-[#042C89] px-6 py-8 relative overflow-hidden flex flex-col items-center text-center">
        <img
          src="/Samba-connect-images/bg-samba-pattern-navy-optimized.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col items-center">
          <img
            src="/Samba-connect-images/samba-connect-logo.png"
            alt="Samba Connect"
            className="w-36 mb-2 object-contain"
          />
          <p className="text-white text-xs font-semibold">Set password</p>
        </div>
      </div>

      {/* RIGHT SECTION: FORM */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-white min-h-screen">
        <div className="w-full max-w-[450px] animate-fadeIn">
          {/* Heading */}
          <div className="mb-8">
            <h2 className="text-[30px] sm:text-[34px] font-bold font-recline text-[#042C89] leading-tight mb-2">
              Set new password
            </h2>
            <p className="text-[#797A88] text-[15px] sm:text-[16px] font-normal">
              Enter your new password below to secure your account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* New Password */}
            <div>
              <label className="text-[14px] sm:text-[15px] font-bold text-[#042C89] block mb-2">
                New password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  placeholder="Enter new password"
                  value={passwords.password}
                  onChange={handleChange}
                  className={`w-full h-[54px] sm:h-[58px] px-4 pr-12 rounded-xl border ${
                    errors.password
                      ? "border-red-400 bg-red-50/20"
                      : "border-[#C9D3F0] bg-white"
                  } text-[15px] sm:text-[16px] text-[#1E293B] placeholder:text-[#9AA3B8] focus:outline-none focus:ring-2 focus:ring-[#042C89]/15 focus:border-[#042C89] transition font-medium`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#797A88] hover:text-[#042C89] transition cursor-pointer p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs sm:text-[13px] font-semibold mt-1.5">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-[14px] sm:text-[15px] font-bold text-[#042C89] block mb-2">
                Confirm new password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={passwords.confirmPassword}
                  onChange={handleChange}
                  className={`w-full h-[54px] sm:h-[58px] px-4 pr-12 rounded-xl border ${
                    errors.confirmPassword
                      ? "border-red-400 bg-red-50/20"
                      : "border-[#C9D3F0] bg-white"
                  } text-[15px] sm:text-[16px] text-[#1E293B] placeholder:text-[#9AA3B8] focus:outline-none focus:ring-2 focus:ring-[#042C89]/15 focus:border-[#042C89] transition font-medium`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#797A88] hover:text-[#042C89] transition cursor-pointer p-1"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-red-500 text-xs sm:text-[13px] font-semibold mt-1.5">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 min-h-[60px] rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[17px] sm:text-[18px] flex items-center justify-center gap-2.5 shadow-sm hover:shadow-md transition disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer mt-6"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Set Password</span>
                  <img
                    src="/Samba-connect-images/icon-arrow-right-white.png"
                    alt=""
                    className="w-4 h-4 object-contain"
                  />
                </>
              )}
            </button>

            {/* Back to login */}
            <div className="pt-4 text-center">
              <Link
                to="/auth/login"
                className="inline-flex items-center gap-2 text-[#00A6E3] hover:underline font-bold text-[15px] sm:text-[16px]"
              >
                <ArrowLeft size={16} strokeWidth={2.5} />
                <span>Back to Login</span>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SetPassword;
