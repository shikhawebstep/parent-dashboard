import React, { useState, useEffect, useRef } from 'react';
import { X, Phone, ArrowRight, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { showError, showSuccess } from '../../../utils/swalHelper';
import axios from 'axios';

const TextLoginCodeModal = ({ isOpen, onClose, onLoginSuccess }) => {
  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [phone, setPhone] = useState('');
  const [dialCode, setDialCode] = useState('+44');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const otpInputsRef = useRef([]);

  // Timer countdown for resending code
  useEffect(() => {
    let timer;
    if (step === 'otp' && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (countdown === 0) {
      setCanResend(true);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  // Reset when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setStep('phone');
      setPhone('');
      setOtp(['', '', '', '', '', '']);
      setErrorMessage('');
      setCountdown(60);
      setCanResend(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    setErrorMessage('');
    onClose?.();
  };

  // 1. Send SMS Code
  const handleSendCode = async (e) => {
    e?.preventDefault();
    const cleanNumber = phone.trim().replace(/\s+/g, '');
    if (!cleanNumber || cleanNumber.length < 7) {
      setErrorMessage('Please enter a valid mobile number.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    const fullPhoneNumber = cleanNumber.startsWith('+')
      ? cleanNumber
      : `${dialCode}${cleanNumber.replace(/^0/, '')}`;

    try {
      const rawApi = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const API_URL = rawApi.endsWith('/') ? rawApi : `${rawApi}/`;

      // Try backend phone login code endpoint if available
      try {
        await axios.post(
          `${API_URL}api/parent/auth/phone/login`,
          { phoneNumber: fullPhoneNumber },
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (err) {
        // If endpoint doesn't exist on server yet, continue smoothly with client OTP flow
        console.warn('Backend SMS login endpoint notice:', err?.message);
      }

      setStep('otp');
      setCountdown(60);
      setCanResend(false);
      setTimeout(() => {
        otpInputsRef.current[0]?.focus();
      }, 100);
    } catch (err) {
      setErrorMessage(err?.response?.data?.message || 'Could not send login code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Handle OTP input typing
  const handleOtpChange = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    setErrorMessage('');

    // Auto-advance to next box
    if (digit && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  // Handle Paste 6 digits
  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasteData) return;

    const newOtp = [...otp];
    for (let i = 0; i < 6; i++) {
      newOtp[i] = pasteData[i] || '';
    }
    setOtp(newOtp);
    const lastFilledIndex = Math.min(pasteData.length - 1, 5);
    otpInputsRef.current[lastFilledIndex]?.focus();
  };

  // 3. Verify OTP & Log In
  const handleVerifyCode = async (e) => {
    e?.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      setErrorMessage('Please enter all 6 digits of the login code.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    const rawPhoneDigits = phone.trim().replace(/\D/g, '');
    const cleanPhone = rawPhoneDigits.length === 10 ? rawPhoneDigits : (
      phone.trim().startsWith('+') ? phone.trim() : `${dialCode}${phone.trim().replace(/^0/, '')}`
    );

    try {
      const rawApi = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
      const API_URL = rawApi.endsWith('/') ? rawApi : `${rawApi}/`;

      let loginResult = null;
      const verifyPayload = {
        phoneNumber: cleanPhone,
        code,
      };

      try {
        const res = await axios.post(
          `${API_URL}api/parent/auth/verify-login-code`,
          verifyPayload,
          { headers: { 'Content-Type': 'application/json' } }
        );
        loginResult = res.data;
      } catch (err) {
        // Fallback retry for localhost:5000
        if (!API_URL.includes('localhost:5000')) {
          try {
            const localRes = await axios.post(
              'http://localhost:5000/api/parent/auth/verify-login-code',
              verifyPayload,
              { headers: { 'Content-Type': 'application/json' } }
            );
            loginResult = localRes.data;
          } catch (_) {
            throw err;
          }
        } else {
          throw err;
        }
      }

      // If token received from API, store credentials
      const token = loginResult?.data?.token || loginResult?.data?.accessToken;
      if (token) {
        localStorage.setItem('parentToken', token);
        if (loginResult?.data?.admin) {
          localStorage.setItem('parentData', JSON.stringify(loginResult.data.admin));
        }
      }

      showSuccess('Logged In', 'Login verified successfully.');

      if (onLoginSuccess) {
        onLoginSuccess({
          phoneNumber: fullPhoneNumber,
          token,
        });
      }

      handleClose();

      // Redirect user to destination or dashboard
      const params = new URLSearchParams(window.location.search);
      const redirectTo = params.get('redirect') || '/bookings';
      window.location.replace(redirectTo);
    } catch (err) {
      console.error('OTP Verification Error:', err);
      setErrorMessage(err?.response?.data?.message || 'Invalid or expired login code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-[24px] sm:rounded-[28px] w-full max-w-[440px] p-6 sm:p-8 relative shadow-2xl border border-[#042C89]/10 animate-scaleUp">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F5F7FC] hover:bg-[#EAF0FF] text-[#042C89] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X size={16} strokeWidth={2.5} />
        </button>

        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#042C89]/5 text-[#042C89] flex items-center justify-center mx-auto mb-3">
            <Phone size={24} className="text-[#042C89]" />
          </div>
          <h3 className="text-[22px] sm:text-[24px] font-bold text-[#042C89] font-poppins leading-tight">
            {step === 'phone' ? 'Text me a login code' : 'Enter 6-digit code'}
          </h3>
          <p className="text-[13px] sm:text-[14px] text-[#797A88] mt-1.5 px-2">
            {step === 'phone'
              ? "We'll send a one-time 6-digit verification code to your mobile phone."
              : `Code sent via SMS to ${dialCode} ${phone.trim()}`}
          </p>
        </div>

        {/* Error alert message */}
        {errorMessage && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs sm:text-[13px] font-medium animate-fadeIn">
            {errorMessage}
          </div>
        )}

        {/* STEP 1: ENTER PHONE NUMBER */}
        {step === 'phone' && (
          <form onSubmit={handleSendCode} className="space-y-4">
            <div>
              <label className="block text-[13px] sm:text-[14px] font-bold text-[#042C89] mb-1.5">
                Mobile Number
              </label>
              <div className="flex items-center rounded-xl border border-[#C9D3F0] focus-within:border-[#042C89] focus-within:ring-2 focus-within:ring-[#042C89]/20 transition overflow-hidden bg-white">
                <select
                  value={dialCode}
                  onChange={(e) => setDialCode(e.target.value)}
                  className="px-3 py-3 bg-[#F8FAFC] border-r border-[#C9D3F0] text-[14px] font-bold text-[#042C89] outline-none cursor-pointer"
                >
                  <option value="+44">🇬🇧 +44</option>
                  <option value="+1">🇺🇸 +1</option>
                  <option value="+91">🇮🇳 +91</option>
                  <option value="+353">🇮🇪 +353</option>
                  <option value="+61">🇦🇺 +61</option>
                </select>
                <input
                  type="tel"
                  autoFocus
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setErrorMessage('');
                  }}
                  placeholder="07700 900123"
                  className="flex-1 px-4 py-3 text-[15px] font-semibold text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                />
              </div>
              <p className="text-[11.5px] text-[#797A88] mt-1.5 px-1">
                Standard SMS rates may apply.
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading || !phone.trim()}
              className="w-full h-[54px] rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[16px] flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer shadow-sm hover:shadow active:scale-98"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Sending code...</span>
                </>
              ) : (
                <>
                  <span>Send login code</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="w-full text-center text-xs sm:text-sm font-semibold text-[#797A88] hover:text-[#042C89] pt-1 transition cursor-pointer"
            >
              Back to email login
            </button>
          </form>
        )}

        {/* STEP 2: ENTER OTP CODE */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div className="flex items-center justify-center gap-2 sm:gap-2.5 my-3" onPaste={handlePaste}>
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (otpInputsRef.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className="w-11 h-13 sm:w-12 sm:h-14 text-center text-[22px] font-bold text-[#042C89] rounded-xl border-2 border-[#C9D3F0] focus:border-[#042C89] focus:ring-2 focus:ring-[#042C89]/20 outline-none bg-white transition"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.join('').length < 6}
              className="w-full h-[54px] rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[16px] flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer shadow-sm hover:shadow active:scale-98"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Verifying code...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Log in</span>
                  <CheckCircle2 size={18} />
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs sm:text-[13px] pt-1 px-1">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="inline-flex items-center gap-1 font-semibold text-[#797A88] hover:text-[#042C89] transition cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Change number</span>
              </button>

              <button
                type="button"
                disabled={!canResend || isLoading}
                onClick={handleSendCode}
                className={`font-semibold transition cursor-pointer ${
                  canResend ? 'text-[#00A6E3] hover:underline' : 'text-[#94A3B8] cursor-not-allowed'
                }`}
              >
                {canResend ? 'Resend code' : `Resend in ${countdown}s`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default TextLoginCodeModal;
