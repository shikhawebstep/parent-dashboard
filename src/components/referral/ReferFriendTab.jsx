import React, { useState } from 'react';
import { Copy, ArrowRight, MessageCircle, Mail } from 'lucide-react';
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

// Inline brand glyphs (no PNG available for these)
const FacebookGlyph = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
);

const InstagramGlyph = ({ size = 18 }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#E1306C"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
);

const socialBtn =
    'w-10 h-10 rounded-full bg-white hover:bg-[#FFDE14] flex items-center justify-center transition-colors shadow-sm cursor-pointer';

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

    const inputCls =
        'w-full px-4 py-2.5 min-h-[54px] rounded-[18px] border-[1.2px] border-[#C9D3F0] text-sm font-medium focus:border-[#042C89] focus:outline-none';

    return (
        <div className="space-y-6 ">
            <div className="flex justify-between gap-6 items-stretch">
                {/* LEFT CARD: Give a month, GET A MONTH! */}
                <div className="relative lg:w-[40%] overflow-hidden rounded-3xl bg-[#042C89] text-white p-7 sm:p-9 flex flex-col shadow-xs">
                    {/* Bottom-right green diagonal corner */}
                    <div
                        className="absolute bottom-0 right-0 w-[55%] h-[45%] bg-[#00D084] pointer-events-none"
                        style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                    />

                    <div className="relative z-10 flex flex-col items-center text-center">
                        {/* Circular Yellow Gift Badge */}
                        <div className="w-16 h-16 rounded-full bg-[#FFDE14] flex items-center justify-center mb-6 shadow-sm">
                            <Icon name="icon-gift-rewards-navy" size={32} />
                        </div>

                        {/* Heading */}
                        <h2 className="text-2xl sm:text-3xl font-recline font-medium text-white mb-1">
                            Give a month,
                        </h2>
                        <div className="text-3xl sm:text-4xl font-gasoek text-[#FFDE14] tracking-tight uppercase mb-4">
                            GET A MONTH!
                        </div>

                        <p className="text-sm text-blue-100 font-medium max-w-xs mb-7 leading-relaxed">
                            When a friend joins as a member, you both get one month free.
                        </p>
                    </div>

                    <div className="relative z-10 mt-auto">
                        {/* Referral Link Box */}
                        <div className="mb-6">
                            <label className="block text-[14px] font-semibold text-blue-200 mb-2">
                                Your link
                            </label>
                            <div className="flex items-center bg-[#07369E] rounded-2xl p-1.5 border border-blue-400/30">
                                <input
                                    type="text"
                                    readOnly
                                    value={referralCode}
                                    className="bg-transparent text-white px-3 py-2 text-sm font-semibold flex-1 min-w-0 outline-none select-all"
                                />
                                <button
                                    onClick={handleCopy}
                                    type="button"
                                    className="w-8 h-8 rounded-lg bg-white hover:bg-[#FFDE14] text-[#042C89] flex items-center justify-center transition-all cursor-pointer shrink-0"
                                    title="Copy link"
                                >
                                    {copied
                                        ? <Icon name="icon-check-navy" size={16} />
                                        : <Copy size={16} strokeWidth={2.2} />}
                                </button>
                            </div>
                        </div>

                        {/* Social Share Buttons */}
                        <div className="flex items-center gap-3">
                            <a
                                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Join me on Samba Connect! Use my link: ${referralCode}`)}`}
                                target="_blank"
                                rel="noreferrer"
                                className={socialBtn}
                                title="Share via WhatsApp"
                            >
                                <MessageCircle size={18} className="text-[#25D366]" />
                            </a>
                            <a
                                href={`mailto:?subject=${encodeURIComponent("Join Samba Connect")}&body=${encodeURIComponent(`Check out Samba Connect: ${referralCode}`)}`}
                                className={socialBtn}
                                title="Share via Email"
                            >
                                <Mail size={18} className="text-[#042C89]" />
                            </a>
                            <a
                                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralUrl)}`}
                                target="_blank"
                                rel="noreferrer"
                                className={socialBtn}
                                title="Share on Facebook"
                            >
                                <FacebookGlyph size={18} />
                            </a>
                            {/* Instagram has no web share link, so this copies the link */}
                            <button
                                onClick={handleCopy}
                                type="button"
                                className={socialBtn}
                                title="Copy link for Instagram"
                            >
                                <InstagramGlyph size={18} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* RIGHT CARD: Or send us their details */}
                <div className="bg-white lg:w-[60%] rounded-3xl p-7 sm:p-9 border border-[#042C89]/10 shadow-xs flex flex-col justify-between">
                    <div>
                        <h2 className="text-[18px] font-bold text-[#042C89] ">
                            Or send us their details
                        </h2>
                        <p className="text-[13px] text-[#797A88] font-normal mb-6">
                            We&apos;ll get in touch with your friend and let you know if they join.
                        </p>

                        <form onSubmit={handleSubmit} className="space-y-4">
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
                                    <Icon name="icon-arrow-right-white" size={15} />
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            {/* BOTTOM 3-STEP EXPLAINER */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#042C89]/10 shadow-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-sm">
                            1
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-[#042C89]">Share your link</h3>
                            <p className="text-xs text-[#797A88] font-medium">By WhatsApp, email or social</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-sm">
                            2
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-[#042C89]">Your friend joins</h3>
                            <p className="text-xs text-[#797A88] font-medium">Any membership plan</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-[#00D084] text-[#042C89] font-extrabold flex items-center justify-center shrink-0 text-sm">
                            3
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-[#042C89]">You both get a month free</h3>
                            <p className="text-xs text-[#797A88] font-medium">Taken off your next payment</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReferFriendTab;