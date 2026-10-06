import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import Swal from "sweetalert2";
import { showError, showSuccess } from "../../../utils/swalHelper";
import axios from "axios";

const ResetPassword = () => {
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
        "Reset token is missing. Please request a new password reset link.",
      ).then(() => {
        navigate("/auth/login");
      });
    }
  }, [token]); // navigate ko dependency se hatao
  const safeNavigate = (path) => {
    try {
      navigate(path);
    } catch (e) {
      window.location.href = path;
    }
  };

  const handleChange = (e) => {
    setPasswords({
      ...passwords,
      [e.target.name]: e.target.value,
    });
  };

  const validate = () => {
    let newErrors = {};

    if (!passwords.password) {
      newErrors.password = "Password is required";
    } else if (passwords.password.length < 6) {
      newErrors.password = "Minimum 6 characters required";
    }

    if (passwords.password !== passwords.confirmPassword) {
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
        { headers: { "Content-Type": "application/json" } },
      );

      await showSuccess(
        "Password Reset Successful",
        "You can now login with your new password.",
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

  if (!token) return null;

  return (
    <div className="w-full min-h-screen flex items-center p-3 sm:p-5 lg:p-10 xl:p-0">
      <div className="w-full flex flex-col 2xl:max-w-[25%] xl:max-w-[33%] max-w-md bg-white shadow-md border border-gray-200 rounded-[20px] p-5 sm:p-8 md:p-10 m-auto items-center justify-center">
        <div className="text-center w-full mb-5 sm:mb-8">
          <div className="text-5xl font-bold text-blue-700 2xl:max-w-[80px] lg:w-[50px] w-[44px] sm:w-[50px] m-auto">
            <img src="/assets/sambaLogoBlue.png" alt="" className="w-full" />
          </div>
          <h2 className="2xl:text-[36px] text-[22px] sm:text-[26px] md:text-[28px] lg:text-[32px] font-semibold mt-2 sm:mt-3">
            Reset Password
          </h2>
          <p className="text-black text-[14px] sm:text-[16px] xl:text-[20px] font-semibold mt-1">
            Enter your new password below.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="w-full">
          {/* NEW PASSWORD */}
          <div className="my-3.5 sm:my-5">
            <label className="text-[13.5px] sm:text-[15px] lg:text-[16px] 2xl:text-[18px] font-medium">
              New Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter new password"
                value={passwords.password}
                onChange={handleChange}
                className={`w-full mt-1 px-3.5 sm:px-4 py-2 sm:py-2.5 border ${
                  errors.password ? "border-red-500" : "border-[#D0CFD1]"
                } placeholder:text-[#717073] text-[13.5px] sm:text-base rounded-[10px] sm:rounded-[14px] focus:outline-none focus:ring-2 focus:ring-blue-500`}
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

          {/* CONFIRM PASSWORD */}
          <div className="mb-6 sm:mb-8">
            <label className="text-[13.5px] sm:text-[15px] lg:text-[16px] 2xl:text-[18px] font-medium">
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Confirm new password"
                value={passwords.confirmPassword}
                onPaste={(e) => e.preventDefault()}
                onChange={handleChange}
                className={`w-full mt-1 px-3.5 sm:px-4 py-2 sm:py-2.5 border ${
                  errors.confirmPassword ? "border-red-500" : "border-[#D0CFD1]"
                } placeholder:text-[#717073] text-[13.5px] sm:text-base rounded-[10px] sm:rounded-[14px] focus:outline-none focus:ring-2 focus:ring-blue-500`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-2.5 sm:top-3 text-gray-500 2xl:text-[18px] lg:text-[16px]"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-red-500 text-xs mt-1">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          {/* BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#237FEA] text-white text-[14px] sm:text-[16px] 2xl:text-[18px] font-bold py-2.5 sm:py-3 rounded-[10px] sm:rounded-[14px] hover:bg-blue-700 transition disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
          >
            {loading && (
              <span className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            )}
            {loading ? "Resetting..." : "Reset Password"}
          </button>

          <div className="text-center mt-4 sm:mt-5">
            <Link
              to="/auth/login"
              className="text-[#237FEA] text-[13.5px] sm:text-base font-semibold hover:underline"
            >
              Back to Login
            </Link>
          </div>
        </form>

        <div className="mt-6 sm:mt-8 max-w-[120px] sm:max-w-[130px] m-auto">
          <img src="/assets/sss-logo-parents.png" alt="" className="w-full" />
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
