import { useState } from "react";
import { Link } from "react-router-dom";
import { showError, showSuccess } from "../../../utils/swalHelper";
import axios from "axios";
import { CheckCircle2, ArrowLeft } from "lucide-react";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Validation
  const validate = () => {
    let newErrors = {};

    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    const API_URL = import.meta.env.VITE_API_BASE_URL;

    setLoading(true);
    try {
      await axios.post(
        `${API_URL}api/parent/auth/password/forget`,
        { email: email.trim() },
        { headers: { "Content-Type": "application/json" } }
      );

      setIsSubmitted(true);
      showSuccess(
        "Link Sent!",
        "Please check your email for password reset instructions."
      );
    } catch (error) {
      console.error("FORGOT PASS ERROR:", error);

      let message = "Something went wrong. Please try again.";

      if (error.response) {
        message =
          error.response.data?.message ||
          error.response.data?.error ||
          "Could not send reset link.";
      }

      showError("Request Failed", message);
    } finally {
      setLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="w-full text-center space-y-6 animate-fadeIn">
        <div className="w-16 h-16 rounded-full bg-[#EDFDF5] text-[#00D084] flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 size={36} strokeWidth={2.5} />
        </div>

        <div>
          <h2 className="text-[28px] sm:text-[32px] font-bold font-recline text-[#1E1E2E] leading-tight mb-2">
            Check your email
          </h2>
          <p className="text-[#797A88] text-[15px] sm:text-[16px] leading-relaxed max-w-[340px] mx-auto">
            We have sent password reset instructions to <strong className="text-[#042C89] font-bold">{email}</strong>.
          </p>
        </div>

        <div className="pt-2 space-y-4">
          <button
            type="button"
            onClick={() => setIsSubmitted(false)}
            className="w-full py-3 min-h-[56px] px-6 rounded-full border-2 border-[#042C89] text-[#042C89] bg-white hover:bg-gray-50 font-bold text-[16px] transition cursor-pointer"
          >
            Send again
          </button>

          <div>
            <Link
              to="/auth/login"
              className="inline-flex items-center gap-2 text-[#00A6E3] hover:underline font-bold text-[15px] sm:text-[16px]"
            >
              <ArrowLeft size={16} strokeWidth={2.5} />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full animate-fadeIn">
      {/* Heading */}
      <div className="mb-8">
        <h2 className="text-[30px] sm:text-[34px] font-bold font-recline text-[#042C89] leading-tight mb-2">
          Forgot password?
        </h2>
        <p className="text-[#797A88] text-[15px] sm:text-[16px] font-normal">
          Enter your registered email and we&apos;ll send you a reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Email Field */}
        <div>
          <label className="text-[14px] sm:text-[15px] font-bold text-[#042C89] block mb-2">
            Email address
          </label>
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="sarah@email.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors({});
            }}
            className={`w-full h-[54px] sm:h-[58px] px-4 rounded-xl border ${
              errors.email
                ? "border-red-400 bg-red-50/20"
                : "border-[#C9D3F0] bg-white"
            } text-[15px] sm:text-[16px] text-[#1E293B] placeholder:text-[#9AA3B8] focus:outline-none focus:ring-2 focus:ring-[#042C89]/15 focus:border-[#042C89] transition font-medium`}
          />
          {errors.email && (
            <p className="text-red-500 text-xs sm:text-[13px] font-semibold mt-1.5">
              {errors.email}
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
              <span>Send reset link</span>
              <img
                src="/Samba-connect-images/icon-arrow-right-white.png"
                alt=""
                className="w-4 h-4 object-contain"
              />
            </>
          )}
        </button>

        {/* Back to login link */}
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
  );
};

export default ForgotPassword;
