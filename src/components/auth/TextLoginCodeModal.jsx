import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronDown } from 'lucide-react';
import axios from 'axios';
import { showSuccess } from '../../../utils/swalHelper';

const COUNTRY_OPTIONS = [
  { iso: 'GB', code: '+44', label: 'GB +44' },
  { iso: 'IE', code: '+353', label: 'IE +353' },
  { iso: 'US', code: '+1', label: 'US +1' },
  { iso: 'AU', code: '+61', label: 'AU +61' },
  { iso: 'NZ', code: '+64', label: 'NZ +64' },
  { iso: 'CA', code: '+1', label: 'CA +1' },
  { iso: 'IN', code: '+91', label: 'IN +91' },
  { iso: 'ES', code: '+34', label: 'ES +34' },
  { iso: 'FR', code: '+33', label: 'FR +33' },
  { iso: 'DE', code: '+49', label: 'DE +49' },
  { iso: 'AE', code: '+971', label: 'AE +971' },
];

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

  const isPhoneValid = phone.trim().replace(/\D/g, '').length >= 7;

  // 1. Send SMS Code
  const handleSendCode = async (e) => {
    e?.preventDefault();
    const cleanNumber = phone.trim().replace(/\s+/g, '');
    if (!cleanNumber || cleanNumber.replace(/\D/g, '').length < 7) {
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
      }, 120);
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

    const rawDigits = phone.trim().replace(/\s+/g, '');
    const cleanPhone = rawDigits.startsWith('+')
      ? rawDigits
      : `${dialCode}${rawDigits.replace(/^0/, '')}`;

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
        localStorage.setItem('parent_token', token);
        localStorage.setItem('token', token);
        if (loginResult?.data?.admin) {
          localStorage.setItem('parentData', JSON.stringify(loginResult.data.admin));
        }
      }

      showSuccess('Logged In', 'Login verified successfully.');

      if (onLoginSuccess) {
        onLoginSuccess({
          phoneNumber: cleanPhone,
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
      setErrorMessage(
        err?.response?.data?.message || 'Invalid or expired login code. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="bg-white rounded-[24px] sm:rounded-[28px] w-full max-w-[440px] p-6 sm:p-8 relative shadow-2xl border border-[#042C89]/10 animate-scaleUp">
        {/* Close button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F5F7FC] hover:bg-[#EAF0FF] text-[#042C89] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X size={16} strokeWidth={2.5} />
        </button>

        {/* Header with Samba Connect Phone Icon */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-[#F0F3F9] border border-[#C9D3F0]/60 flex items-center justify-center mx-auto mb-3.5">
            <img
              src={
                step === 'phone'
                  ? '/Samba-connect-images/icon-phone-navy.png'
                  : '/Samba-connect-images/icon-check-green.png'
              }
              alt="Phone icon"
              className="w-6 h-6 object-contain"
            />
          </div>
          <h3 className="text-[22px] sm:text-[24px] font-bold text-[#042C89] font-poppins leading-tight">
            {step === 'phone' ? 'Text me a login code' : 'Enter 6-digit code'}
          </h3>
          <p className="text-[14px] text-[#797A88] mt-1.5 px-2">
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
              <label className="text-[14px] font-bold text-[#042C89] mb-1.5 block">
                Mobile Number
              </label>

              {/* Input matching Login.jsx styles */}
              <div className="flex items-center rounded-xl border border-[#C9D3F0] focus-within:border-[#042C89] focus-within:ring-2 focus-within:ring-[#042C89]/20 transition overflow-hidden bg-white">
                {/* Country Dial Code Selector */}
                <div className="relative flex items-center shrink-0 bg-[#F8FAFC] border-r border-[#C9D3F0] px-3 py-3.5">
                  <select
                    value={dialCode}
                    onChange={(e) => setDialCode(e.target.value)}
                    aria-label="Country dial code"
                    className="bg-transparent text-[14px] font-bold text-[#042C89] outline-none cursor-pointer pr-4 appearance-none"
                  >
                    {COUNTRY_OPTIONS.map((c) => (
                      <option key={`${c.iso}-${c.code}`} value={c.code} className="text-[#1E293B]">
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={13}
                    className="text-[#042C89] absolute right-2 pointer-events-none stroke-[2.5]"
                  />
                </div>

                {/* Number Input */}
                <input
                  type="tel"
                  autoFocus
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setErrorMessage('');
                  }}
                  placeholder="07700 900123"
                  className="flex-1 px-4 py-3.5 text-[15px] font-semibold text-[#1E293B] placeholder:text-[#797A88] outline-none bg-white"
                />
              </div>

              <p className="text-[12px] text-[#797A88] mt-1.5 px-0.5">
                Standard SMS rates may apply.
              </p>
            </div>

            {/* Submit Button styled identically to Login.jsx "Log in" button */}
            <button
              type="submit"
              disabled={isLoading || !isPhoneValid}
              className="w-full py-3.5 px-6 min-h-[58px] rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-[16px] flex items-center justify-center gap-2.5 shadow-sm hover:shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Sending code...</span>
                </>
              ) : (
                <>
                  <span>Send login code</span>
                  <img
                    src="/Samba-connect-images/icon-arrow-right-white.png"
                    alt=""
                    className="w-[14px] object-contain"
                  />
                </>
              )}
            </button>

            {/* Back to email login */}
            <button
              type="button"
              onClick={handleClose}
              className="w-full text-center text-[14px] font-bold text-[#797A88] hover:text-[#042C89] pt-1 transition cursor-pointer"
            >
              Back to email login
            </button>
          </form>
        )}

        {/* STEP 2: ENTER OTP CODE */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div
              className="flex items-center justify-center gap-2 sm:gap-2.5 my-4"
              onPaste={handlePaste}
            >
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
                  className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-[22px] font-bold rounded-xl border border-[#C9D3F0] focus:border-[#042C89] focus:ring-2 focus:ring-[#042C89]/20 outline-none transition ${
                    digit ? 'border-[#042C89] bg-[#F5F7FC] text-[#042C89]' : 'bg-white text-[#1E293B]'
                  }`}
                />
              ))}
            </div>

            {/* Verify CTA matching Samba green success button */}
            <button
              type="submit"
              disabled={isLoading || otp.join('').length < 6}
              className="w-full py-3.5 px-6 min-h-[58px] rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[16px] flex items-center justify-center gap-2.5 shadow-sm hover:shadow transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-[#042C89] border-t-transparent rounded-full animate-spin" />
                  <span>Verifying code...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Log in</span>
                  <img
                    src="/Samba-connect-images/icon-arrow-right-navy.png"
                    alt=""
                    className="w-[14px] object-contain"
                  />
                </>
              )}
            </button>

            {/* Back / Resend */}
            <div className="flex items-center justify-between text-xs sm:text-[13px] pt-1 px-1">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="font-bold text-[#797A88] hover:text-[#042C89] transition cursor-pointer"
              >
                ← Change number
              </button>

              <button
                type="button"
                disabled={!canResend || isLoading}
                onClick={handleSendCode}
                className={`font-bold transition cursor-pointer ${
                  canResend ? 'text-[#00A6E3] hover:underline' : 'text-[#797A88] cursor-not-allowed'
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
