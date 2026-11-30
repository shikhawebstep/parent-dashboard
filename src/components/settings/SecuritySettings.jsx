import React, { useState, useEffect } from "react";
import {
    Lock,
    Shield,
    ShieldCheck,
    Eye,
    EyeOff,
    Smartphone,
    CheckCircle2,
    AlertCircle,
    Loader2,
} from "lucide-react";
import { useProfile } from "../../context/ProfileContext";
import {
    setupParent2FA,
    enableParent2FA,
    disableParent2FA,
} from "../../services/venueService";

const SecuritySettings = () => {
    const { profile, loading: profileLoading, fetchProfileData } = useProfile();

    const [showPassword, setShowPassword] = useState({
        current: false,
        new: false,
        confirm: false,
        disable2fa: false,
    });

    // 2FA UI states: 'idle' | 'setup-otp' | 'disable-confirm'
    const [twoFaMode, setTwoFaMode] = useState("idle");
    const [otpCode, setOtpCode] = useState("");
    const [disablePassword, setDisablePassword] = useState("");
    const [disableCode, setDisableCode] = useState("");
    const [twoFaBusy, setTwoFaBusy] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [twoFaFeedback, setTwoFaFeedback] = useState({ type: "", text: "" });

    useEffect(() => {
        if (!profile) {
            fetchProfileData();
        }
    }, [profile, fetchProfileData]);

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = setInterval(() => {
            setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [resendCooldown]);

    const accountInfo = profile?.accountInfo || {};
    const twoFactorEnabled = Boolean(accountInfo.twoFactorEnabled);
    const twoFactorMethod = accountInfo.twoFactorMethod || "sms";
    const maskedPhone =
        accountInfo.maskedPhone ||
        accountInfo.phoneNumber ||
        accountInfo.phone ||
        "";

    const togglePassword = (key) => {
        setShowPassword((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleStartEnable2FA = async () => {
        setTwoFaBusy(true);
        setTwoFaFeedback({ type: "", text: "" });
        try {
            const res = await setupParent2FA("sms");
            setTwoFaMode("setup-otp");
            setOtpCode("");
            setResendCooldown(60);
            setTwoFaFeedback({
                type: "success",
                text:
                    res?.message ||
                    `6-digit SMS verification code sent${maskedPhone ? ` to ${maskedPhone}` : ""}.`,
            });
        } catch (err) {
            setTwoFaFeedback({
                type: "error",
                text: err?.message || "Could not start 2FA setup. Please try again.",
            });
        } finally {
            setTwoFaBusy(false);
        }
    };

    const handleVerifyAndEnable2FA = async (e) => {
        e.preventDefault();
        const cleanCode = otpCode.replace(/\D/g, "").slice(0, 6);
        if (cleanCode.length < 6) {
            setTwoFaFeedback({
                type: "error",
                text: "Please enter the 6-digit SMS verification code.",
            });
            return;
        }

        setTwoFaBusy(true);
        setTwoFaFeedback({ type: "", text: "" });
        try {
            const res = await enableParent2FA({ method: "sms", code: cleanCode });
            await fetchProfileData();
            setTwoFaMode("idle");
            setOtpCode("");
            setTwoFaFeedback({
                type: "success",
                text: res?.message || "Two-factor authentication is now enabled.",
            });
        } catch (err) {
            setTwoFaFeedback({
                type: "error",
                text: err?.message || "Invalid verification code. Please try again.",
            });
        } finally {
            setTwoFaBusy(false);
        }
    };

    const handleConfirmDisable2FA = async (e) => {
        e.preventDefault();
        if (!disablePassword) {
            setTwoFaFeedback({
                type: "error",
                text: "Please enter your current password to disable 2FA.",
            });
            return;
        }

        setTwoFaBusy(true);
        setTwoFaFeedback({ type: "", text: "" });
        try {
            const res = await disableParent2FA({
                password: disablePassword,
                code: disableCode.replace(/\D/g, "").slice(0, 6),
            });
            await fetchProfileData();
            setTwoFaMode("idle");
            setDisablePassword("");
            setDisableCode("");
            setTwoFaFeedback({
                type: "success",
                text: res?.message || "Two-factor authentication has been disabled.",
            });
        } catch (err) {
            setTwoFaFeedback({
                type: "error",
                text: err?.message || "Could not disable 2FA. Please check your password.",
            });
        } finally {
            setTwoFaBusy(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="grid md:grid-cols-2 gap-6">
                <div className="">
                    <h3 className="text-xl font-bold text-[#282829] mb-6 flex items-center gap-2">
                        <Lock size={20} className="text-[#00A6E3]" />
                        Change Password
                    </h3>
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-[14px] font-semibold text-[#282829]">Current Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-8/12 -translate-y-1/2 text-[#717073]" size={18} />
                                <input
                                    type={showPassword.current ? "text" : "password"}
                                    className="w-full pl-12 pr-12 py-3 bg-[#FAFAFA] border border-[#E2E1E5] rounded-[14px] focus:outline-none focus:border-[#00A6E3] transition-colors font-medium text-[#282829]"
                                    placeholder="Enter current password"
                                />
                                <button
                                    type="button"
                                    onClick={() => togglePassword('current')}
                                    className="absolute right-4 top-8/12 -translate-y-1/2 text-[#717073] hover:text-[#282829]"
                                >
                                    {showPassword.current ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-[14px] font-semibold text-[#282829]">New Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-8/12 -translate-y-1/2 text-[#717073]" size={18} />
                                    <input
                                        type={showPassword.new ? "text" : "password"}
                                        className="w-full pl-12 pr-12 py-3 bg-[#FAFAFA] border border-[#E2E1E5] rounded-[14px] focus:outline-none focus:border-[#00A6E3] transition-colors font-medium text-[#282829]"
                                        placeholder="Enter new password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => togglePassword('new')}
                                        className="absolute right-4 top-8/12 -translate-y-1/2 text-[#717073] hover:text-[#282829]"
                                    >
                                        {showPassword.new ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-[14px] font-semibold text-[#282829]">Confirm New Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-4 top-8/12 -translate-y-1/2 text-[#717073]" size={18} />
                                    <input
                                        type={showPassword.confirm ? "text" : "password"}
                                        className="w-full pl-12 pr-12 py-3 bg-[#FAFAFA] border border-[#E2E1E5] rounded-[14px] focus:outline-none focus:border-[#00A6E3] transition-colors font-medium text-[#282829]"
                                        placeholder="Confirm new password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => togglePassword('confirm')}
                                        className="absolute right-4 top-8/12 -translate-y-1/2 text-[#717073] hover:text-[#282829]"
                                    >
                                        {showPassword.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Two-Factor Authentication Card */}
                <div className="pt-6 md:pt-0 md:border-l md:border-[#042C89]/10 md:pl-6 space-y-4">
                    <div
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-[20px] border ${
                            twoFactorEnabled
                                ? "bg-[#ECFDF5] border-[#A7F3D0]"
                                : "bg-[#EBF2FF] border-[#4B84FF]/20"
                        }`}
                    >
                        <div className="flex items-start sm:items-center gap-4 min-w-0">
                            <div
                                className={`w-12 h-12 rounded-full bg-white flex items-center justify-center border shadow-sm shrink-0 ${
                                    twoFactorEnabled
                                        ? "border-[#10B981]/30 text-[#10B981]"
                                        : "border-[#4B84FF]/20 text-[#4B84FF]"
                                }`}
                            >
                                {twoFactorEnabled ? <ShieldCheck size={24} /> : <Shield size={24} />}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="font-bold text-[#282829]">Two-Factor Authentication</h4>
                                    <span
                                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                            twoFactorEnabled
                                                ? "bg-[#10B981] text-white"
                                                : "bg-slate-200 text-slate-700"
                                        }`}
                                    >
                                        {profileLoading && !profile
                                            ? "Checking..."
                                            : twoFactorEnabled
                                            ? `Enabled (${twoFactorMethod.toUpperCase()})`
                                            : "Disabled"}
                                    </span>
                                </div>
                                <p className="text-[13px] text-[#717073] mt-0.5">
                                    {twoFactorEnabled
                                        ? `SMS verification is active${maskedPhone ? ` on ${maskedPhone}` : ""}.`
                                        : `Protect your account with a 6-digit SMS code${maskedPhone ? ` sent to ${maskedPhone}` : ""}.`}
                                </p>
                            </div>
                        </div>

                        {twoFactorEnabled ? (
                            <button
                                type="button"
                                disabled={twoFaBusy || profileLoading}
                                onClick={() => {
                                    setTwoFaFeedback({ type: "", text: "" });
                                    setTwoFaMode((prev) => (prev === "disable-confirm" ? "idle" : "disable-confirm"));
                                }}
                                className="bg-white hover:bg-red-50 text-red-600 border border-red-200 px-5 py-2.5 rounded-full font-bold transition-all text-sm shrink-0 cursor-pointer disabled:opacity-50"
                            >
                                Disable 2FA
                            </button>
                        ) : (
                            <button
                                type="button"
                                disabled={twoFaBusy || profileLoading}
                                onClick={handleStartEnable2FA}
                                className="bg-[#042C89] hover:bg-[#032066] text-white px-5 py-2.5 rounded-full font-bold transition-all text-sm shrink-0 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {twoFaBusy && twoFaMode !== "setup-otp" && (
                                    <Loader2 size={15} className="animate-spin" />
                                )}
                                <span>Enable 2FA</span>
                            </button>
                        )}
                    </div>

                    {/* Status Feedback Banner */}
                    {twoFaFeedback.text && (
                        <div
                            className={`flex items-start gap-2.5 p-3.5 rounded-xl text-xs sm:text-sm font-medium border ${
                                twoFaFeedback.type === "success"
                                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                    : "bg-red-50 border-red-200 text-red-700"
                            }`}
                        >
                            {twoFaFeedback.type === "success" ? (
                                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />
                            ) : (
                                <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
                            )}
                            <span>{twoFaFeedback.text}</span>
                        </div>
                    )}

                    {/* Step B: Verify & Enable 2FA Form */}
                    {!twoFactorEnabled && twoFaMode === "setup-otp" && (
                        <form
                            onSubmit={handleVerifyAndEnable2FA}
                            className="bg-white border border-[#C9D3F0] rounded-[18px] p-4 sm:p-5 space-y-4"
                        >
                            <div className="flex items-center gap-2 text-[#042C89]">
                                <Smartphone size={18} />
                                <h5 className="font-bold text-sm">Enter 6-digit SMS OTP</h5>
                            </div>
                            <p className="text-xs text-[#717073]">
                                Enter the 6-digit code sent to your mobile{maskedPhone ? ` (${maskedPhone})` : ""} to activate 2FA.
                            </p>
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                placeholder="e.g. 123456"
                                className="w-full h-11 px-4 rounded-xl border border-[#C9D3F0] bg-[#FAFAFA] text-base font-bold tracking-[0.25em] text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                <button
                                    type="button"
                                    disabled={twoFaBusy || resendCooldown > 0}
                                    onClick={handleStartEnable2FA}
                                    className="text-xs font-bold text-[#00A6E3] hover:underline disabled:opacity-50 cursor-pointer"
                                >
                                    {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend SMS code"}
                                </button>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTwoFaMode("idle");
                                            setOtpCode("");
                                        }}
                                        className="px-4 py-2 text-xs font-bold text-[#717073] hover:text-[#282829] cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={twoFaBusy || otpCode.length < 6}
                                        className="bg-[#00D084] hover:bg-[#00b875] text-[#042C89] px-5 py-2 rounded-full text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                                    >
                                        {twoFaBusy && <Loader2 size={14} className="animate-spin" />}
                                        <span>Verify &amp; Enable</span>
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}

                    {/* Disable 2FA Password Confirmation Form */}
                    {twoFactorEnabled && twoFaMode === "disable-confirm" && (
                        <form
                            onSubmit={handleConfirmDisable2FA}
                            className="bg-white border border-red-200 rounded-[18px] p-4 sm:p-5 space-y-4"
                        >
                            <div>
                                <h5 className="font-bold text-sm text-[#282829]">Confirm disabling 2FA</h5>
                                <p className="text-xs text-[#717073] mt-0.5">
                                    Enter your current password to turn off SMS two-factor authentication.
                                </p>
                            </div>
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-semibold text-[#282829] mb-1">
                                        Current password <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword.disable2fa ? "text" : "password"}
                                            value={disablePassword}
                                            onChange={(e) => setDisablePassword(e.target.value)}
                                            placeholder="Enter current password"
                                            className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-[#E2E1E5] bg-[#FAFAFA] text-sm font-medium outline-none focus:border-[#042C89] focus:bg-white"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => togglePassword("disable2fa")}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#717073] hover:text-[#282829]"
                                        >
                                            {showPassword.disable2fa ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#282829] mb-1">
                                        SMS verification code (optional)
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={6}
                                        value={disableCode}
                                        onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                        placeholder="Optional 6-digit code"
                                        className="w-full h-10 px-3.5 rounded-xl border border-[#E2E1E5] bg-[#FAFAFA] text-sm font-medium outline-none focus:border-[#042C89] focus:bg-white"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTwoFaMode("idle");
                                        setDisablePassword("");
                                        setDisableCode("");
                                    }}
                                    className="px-4 py-2 text-xs font-bold text-[#717073] hover:text-[#282829] cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={twoFaBusy || !disablePassword}
                                    className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-full text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                                >
                                    {twoFaBusy && <Loader2 size={14} className="animate-spin" />}
                                    <span>Confirm Disable 2FA</span>
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            <div className="flex justify-end pt-4">
                <button
                    type="button"
                    className="bg-[#00A6E3] hover:bg-sky-600 text-white px-8 py-3 rounded-[14px] font-bold transition-all shadow-md active:scale-95"
                >
                    Update Security
                </button>
            </div>
        </div>
    );
};

export default SecuritySettings;
