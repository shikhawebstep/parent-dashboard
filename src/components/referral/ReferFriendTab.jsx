import React, { useState } from 'react';
import { Copy, ArrowRight, Mail } from 'lucide-react';
import { showSuccess, showError } from "../../../utils/swalHelper";
import { useProfile } from "../../context/ProfileContext";

// ─────────────────────────────────────────────────────────────
// Image icon helper (PNG icons from /Samba-connect-images)
// `white` turns a navy/cyan icon white.
// ─────────────────────────────────────────────────────────────
const IMG = '/Samba-connect-images';

const Icon = ({ name, size = 16, white = false, className = '' }) => (
    <img
        src={`${IMG}/${name}.png`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`shrink-0 object-contain ${white ? 'brightness-0 invert' : ''} ${className}`}
        style={{ width: size, height: size }}
    />
);

const ReferFriendTab = () => {
    const { profile } = useProfile();
    const [copied, setCopied] = useState(false);
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        mobile: '',
        childAge: '',
    });
    const [mobileFriendName, setMobileFriendName] = useState('');
    const [mobileOrEmail, setMobileOrEmail] = useState('');
    const [loading, setLoading] = useState(false);

    const referralCode = profile?.accountInfo?.referralLink || 'samba.ss/r/SARAH24';
    const referralUrl = referralCode.startsWith('http') ? referralCode : `https://${referralCode}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(referralCode);
        setCopied(true);
        showSuccess('Copied!', 'Referral link copied to clipboard.');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.firstName) {
            showError('Missing Information', "Please enter your friend's first name.");
            return;
        }
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            showSuccess('Invitation Sent!', `We've noted ${formData.firstName}'s details and will get in touch!`);
            setFormData({ firstName: '', lastName: '', email: '', mobile: '', childAge: '' });
        }, 600);
    };

    const handleMobileSubmit = async (e) => {
        e.preventDefault();
        if (!mobileFriendName.trim()) {
            showError('Missing Information', "Please enter your friend's name.");
            return;
        }
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            showSuccess('Invitation Sent!', `We've noted ${mobileFriendName.trim()}'s details and will get in touch!`);
            setMobileFriendName('');
            setMobileOrEmail('');
        }, 600);
    };

    const inputCls =
        'w-full px-4 py-2.5 min-h-[54px] rounded-[18px] border-[1.2px] border-[#C9D3F0] text-sm font-medium focus:border-[#042C89] focus:outline-none';

    return (
        <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-col lg:flex-row justify-between gap-4 sm:gap-6 items-stretch">
                {/* LEFT CARD: Give a month, GET A MONTH! */}
                <div className="relative w-full lg:w-[40%] overflow-hidden rounded-[24px] sm:rounded-3xl bg-[#042C89] text-white p-6 sm:p-9 flex flex-col shadow-xs">
                    {/* Bottom-right green diagonal corner */}
                    <div
                        className="absolute bottom-0 right-0 w-[55%] h-[40%] sm:w-[55%] sm:h-[45%] bg-[#00D084] pointer-events-none"
                        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                    />

                    <div className="relative z-10 flex flex-col items-center text-center">
                        {/* Circular Yellow Gift Badge */}
                        <div className="w-[72px] h-[72px] sm:w-[92px] sm:h-[92px] rounded-full bg-[#FFDE14] flex items-center justify-center mb-4 sm:mb-6 shadow-sm">
                            <Icon name="icon-gift-rewards-navy" size={28} />
                        </div>

                        {/* Heading */}
                        <h2 className="text-xl sm:text-3xl font-recline font-medium text-white mb-0.5 sm:mb-1">
                            Give a month,
                        </h2>
                        <div className="text-2xl sm:text-4xl font-gasoek text-[#FFDE14] tracking-tight uppercase mb-2 sm:mb-4">
                            GET A MONTH!
                        </div>

                        <p className="text-xs sm:text-sm text-blue-100 md:font-medium max-w-xs mb-5 sm:mb-7 leading-relaxed">
                          When a friend joins as a member, you both <br className="block md:hidden" /> one month free.
                        </p>
                    </div>

                    <div className="relative z-10 mt-auto">
                        {/* Referral Link Box */}
                        <div className="mb-4 sm:mb-6">
                            <label className="hidden sm:block text-[14px] font-semibold text-blue-200 mb-2">
                                Your link
                            </label>
                            <div className="flex items-center bg-[#ffffff26] min-h-[54px] rounded-2xl p-1.5 pl-4">
                                <input
                                    type="text"
                                    readOnly
                                    value={referralCode}
                                    className="bg-transparent text-white px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold flex-1 min-w-0 outline-none select-all"
                                />
                                <button
                                    onClick={handleCopy}
                                    type="button"
                                    className="w-[30px] h-[30px] sm:w-8 sm:h-8 rounded-full sm:rounded-lg bg-white hover:bg-[#FFDE14] text-[#042C89] flex items-center justify-center transition-all cursor-pointer shrink-0"
                                    title="Copy link"
                                >
                                    {copied
                                        ? <Icon name="icon-check-navy" size={14} />
                                        : <Copy size={12} strokeWidth={3} />}
                                </button>
                            </div>
                        </div>

                        {/* Social Share Buttons */}
                        <div className="flex items-center gap-4 sm:gap-3">
                            <a
                                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Join me on Samba Connect! Use my link: ${referralCode}`)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="md:w-[48px] md:h-[48px] w-[44px] h-[44px] rounded-full bg-white hover:bg-[#FFDE14] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                                title="Share via WhatsApp"
                            >
                                <Icon name="wa" size={18} />
                            </a>
                            <a
                                href={`mailto:?subject=${encodeURIComponent("Join Samba Connect")}&body=${encodeURIComponent(`Check out Samba Connect: ${referralCode}`)}`}
                                className="md:w-[48px] md:h-[48px] w-[44px] h-[44px] rounded-full bg-white hover:bg-[#FFDE14] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                                title="Share via Email"
                            >
                                <Mail size={17} className="text-[#042C89]" />
                            </a>
                            <a
                                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralUrl)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="md:w-[48px] md:h-[48px] w-[44px] h-[44px] rounded-full bg-white hover:bg-[#FFDE14] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                                title="Share on Facebook"
                            >
                                <Icon name="fb" size={18} />
                            </a>
                            {/* Instagram has no web share link, so this copies the link */}
                            <button
                                onClick={handleCopy}
                                type="button"
                                className="md:w-[48px] md:h-[48px] w-[44px] h-[44px] rounded-full bg-white hover:bg-[#FFDE14] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                                title="Copy link for Instagram"
                            >
                                <Icon name="insta" size={18} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* RIGHT CARD: Or send us their details */}
                <div className="bg-white w-full lg:w-[60%] rounded-[24px] sm:rounded-[24px] p-5 sm:p-7 sm:p-9 border border-[#042C89]/10 shadow-xs flex flex-col justify-between">
                    <div>
                        <h2 className="text-[15px] sm:text-[18px] font-bold text-[#042C89]">
                            Or send us their details
                        </h2>
                        <p className="text-[11px] sm:text-[13px] text-[#797A88] font-normal mb-4 sm:mb-6">
                            <span className="sm:hidden">We&apos;ll get in touch and let you know if they join.</span>
                            <span className="hidden sm:inline">We&apos;ll get in touch with your friend and let you know if they join.</span>
                        </p>

                        {/* Mobile Form (< sm) */}
                        <form onSubmit={handleMobileSubmit} className="sm:hidden space-y-3">
                            <div>
                                <label className="block text-[14px] font-bold text-[#042C89] mb-1">
                                    Friend&apos;s name
                                </label>
                                <input
                                    type="text"
                                    value={mobileFriendName}
                                    onChange={(e) => setMobileFriendName(e.target.value)}
                                    required
                                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#CBD5E1] text-[13px] text-[#042C89] focus:border-[#042C89] focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-[14px] font-bold text-[#042C89] mb-1">
                                    Mobile or email
                                </label>
                                <input
                                    type="text"
                                    value={mobileOrEmail}
                                    onChange={(e) => setMobileOrEmail(e.target.value)}
                                    required
                                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#CBD5E1] text-[13px] text-[#042C89] focus:border-[#042C89] focus:outline-none"
                                />
                            </div>
                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full min-h-[44px] rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-60 text-white text-[14px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                                >
                                    <span>{loading ? 'Sending...' : 'Send'}</span>
                                    <ArrowRight size={15} strokeWidth={2.5} />
                                </button>
                            </div>
                        </form>

                        {/* Desktop Form (sm+) */}
                        <form onSubmit={handleSubmit} className="hidden sm:block space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[14px] font-bold text-[#042C89] mb-1.5">
                                        Friend&apos;s first name
                                    </label>
                                    <input
                                        type="text"
                                        name="firstName"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        required
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[14px] font-bold text-[#042C89] mb-1.5">
                                        Last name
                                    </label>
                                    <input
                                        type="text"
                                        name="lastName"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        className={inputCls}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[14px] font-bold text-[#042C89] mb-1.5">
                                        Email (if known)
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        className={inputCls}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[14px] font-bold text-[#042C89] mb-1.5">
                                        Mobile
                                    </label>
                                    <input
                                        type="tel"
                                        name="mobile"
                                        value={formData.mobile}
                                        onChange={handleChange}
                                        className={inputCls}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[14px] font-bold text-[#042C89] mb-1.5">
                                    Their child&apos;s age
                                </label>
                                <input
                                    type="text"
                                    name="childAge"
                                    value={formData.childAge}
                                    onChange={handleChange}
                                    className={inputCls}
                                />
                            </div>

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="inline-flex items-center min-w-[200px] justify-center gap-2 px-9 py-3 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-60 text-white text-[16px] min-h-[56px] sm:text-sm font-bold transition-all cursor-pointer shadow-sm"
                                >
                                    <span>{loading ? 'Sending...' : 'Send'}</span>
                                    <Icon name="icon-arrow-right-white" size={12} />
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            {/* BOTTOM 3-STEP EXPLAINER */}
            {/* Mobile View (< sm) */}
            <div className="sm:hidden px-2 pt-2 space-y-6">
                <div className="flex items-center gap-3.5">
                    <div className="w-[32px] h-[32px] rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-xs">
                        1
                    </div>
                    <div>
                        <h3 className="text-[13px] font-bold text-[#042C89] leading-tight">Share your link</h3>
                        <p className="text-[11px] text-[#797A88] font-medium mt-0.5">WhatsApp, email or social</p>
                    </div>
                </div>
                <div className="flex items-center gap-3.5">
                    <div className="w-[32px] h-[32px] rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-xs">
                        2
                    </div>
                    <div>
                        <h3 className="text-[13px] font-bold text-[#042C89] leading-tight">Your friend joins</h3>
                        <p className="text-[11px] text-[#797A88] font-medium mt-0.5">Any membership plan</p>
                    </div>
                </div>
                <div className="flex items-center gap-3.5">
                    <div className="w-[32px] h-[32px] rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-xs">
                        3
                    </div>
                    <div>
                        <h3 className="text-[13px] font-bold text-[#042C89] leading-tight">You both get a free month</h3>
                        <p className="text-[11px] text-[#797A88] font-medium mt-0.5">Off your next payment</p>
                    </div>
                </div>
            </div>

            {/* Desktop View (sm+) */}
            <div className="hidden min-h-[140px] sm:flex flex-col  justify-center w-full bg-white rounded-3xl p-6 sm:p-7 border border-[#042C89]/10 shadow-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="flex items-center gap-4">
                        <div className="w-[44px] h-[44px] rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-sm">
                            1
                        </div>
                        <div>
                            <h3 className="text-[16px] font-bold text-[#042C89]">Share your link</h3>
                            <p className="text-[13px] text-[#797A88] font-medium">WhatsApp, email or social</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-[44px] h-[44px] rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-sm">
                            2
                        </div>
                        <div>
                            <h3 className="text-[16px] font-bold text-[#042C89]">Your friend joins</h3>
                            <p className="text-[13px] text-[#797A88] font-medium">Any membership plan</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-[44px] h-[44px] rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-sm">
                            3
                        </div>
                        <div>
                            <h3 className="text-[16px] font-bold text-[#042C89]">You both get a free month</h3>
                            <p className="text-[13px] text-[#797A88] font-medium">Off your next payment</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReferFriendTab;