import React from 'react';
import { Lock, Sparkles, Clock } from 'lucide-react';
import { showSuccess, ThemeSwal } from "../../../utils/swalHelper";

const IMG = '/Samba-connect-images';

const Icon = ({ name, size = 16, className = '' }) => (
    <img
        src={`${IMG}/${name}.png`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`shrink-0 object-contain ${className}`}
        style={{ width: size, height: size }}
    />
);

const BottleGlyph = ({ size = 28 }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#00A6E3"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <rect x="10" y="2" width="4" height="3" rx="1" />
        <path d="M9 5h6v2.2c0 .6.3 1.1.8 1.5.8.7 1.2 1.6 1.2 2.6V20a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8.7c0-1 .4-1.9 1.2-2.6.5-.4.8-.9.8-1.5z" />
        <path d="M7 13h10" />
    </svg>
);

const LoyaltyClubTab = () => {
    const currentPoints = 350;
    const targetPoints = 500;

    const earnMethods = [
        { title: 'Pay your monthly membership', points: '50 a month pts' },
        { title: 'Book a holiday camp', points: '100 pts' },
        { title: 'Book a birthday party', points: '100 pts' },
        { title: 'Book one-to-one training', points: '50 pts' },
        { title: 'Complete a survey', points: '100 pts' },
        { title: 'Leave a Google or Trustpilot review', points: '100 pts' },
    ];

    const rewards = [
        { id: 1, title: 'Samba water bottle', points: 200, visual: { type: 'bottle' } },
        { id: 2, title: 'Samba winter hat', points: 300, visual: { type: 'icon', name: 'icon-sun-outline-navy' } },
        { id: 3, title: 'Samba skills ball', points: 400, visual: { type: 'icon', name: 'icon-soccer-ball-navy' } },
        { id: 4, title: 'Samba uniform', points: 500, visual: { type: 'photo', src: `${IMG}/samba-uniform.png` } },
        { id: 5, title: '50% off of a holiday camp', points: 1000, visual: { type: 'navy-icon', name: 'icon-sunburst-rays-yellow' } },
    ];

    const handleComingSoon = () => {
        ThemeSwal.fire({
            title: "Coming Soon (Phase 2)",
            text: "The Samba Points & Rewards redemption system is launching in Phase 2. Your points are currently being accumulated from your bookings and referrals!",
            icon: "info",
            confirmButtonText: "Got it",
        });
    };

    const progress = Math.min(100, (currentPoints / targetPoints) * 100);

    return (
        <div className="space-y-6 animate-fadeIn">
            {/* PHASE 2 COMING SOON NOTICE */}
            <div className="bg-[#FFF9E6] border border-[#FFDE14] rounded-2xl px-5 py-4 flex items-center justify-between gap-4 text-[#7A5200]">
                <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#FFDE14] text-[#042C89] flex items-center justify-center shrink-0">
                        <Clock size={16} strokeWidth={2.5} />
                    </span>
                    <div>
                        <p className="font-bold text-sm text-[#042C89]">Phase 2 · Rewards System Coming Soon</p>
                        <p className="text-xs text-[#7A5200] mt-0.5">
                            We are tracking your family points automatically. Direct redemption will be activated in Phase 2.
                        </p>
                    </div>
                </div>
                <span className="hidden sm:inline-flex bg-[#FFDE14] text-[#042C89] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    Phase 2
                </span>
            </div>

            {/* HERO BANNER: 350 Points */}
            <div className="relative overflow-hidden rounded-3xl bg-[#0DD180] px-6 sm:px-9 py-7 text-[#042C89] shadow-xs">
                {/* Cyan curved shape on the right */}
                <img
                    src={`${IMG}/rewards-blue-layer.png`}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="hidden md:block absolute top-0 right-0 h-full w-[65%] object-cover object-left pointer-events-none"
                />

                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    {/* Left: Yellow Points Circle + Progress */}
                    <div className="flex items-center gap-6 w-full md:w-auto">
                        <div className="w-[172px] h-[172px] rounded-full bg-[#FFDE14] p-4 shrink-0 shadow-xs">
                            <div className="w-full h-full rounded-full bg-[#FFE45C] flex flex-col items-center justify-center font-gasoek text-[#042C89]">
                                <span className="text-[44px] leading-none">{currentPoints}</span>
                                <span className="text-[13px] font-poppins font-bold mt-1">points</span>
                            </div>
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-lg sm:text-[22px] font-bold text-[#042C89] mb-1">
                                You have {currentPoints} points
                            </h2>
                            <p className="text-[15px] font-bold text-[#042C89] mb-3">
                                {Math.max(0, targetPoints - currentPoints)} more for a free Samba uniform
                            </p>
                            {/* Progress bar */}
                            <div className="w-48 sm:w-72 h-[12px] bg-white/40 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-[#042C89] rounded-full transition-all duration-500"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                            <span className="text-[13px] font-bold text-[#042C89] mt-1.5 inline-block">
                                {currentPoints} / {targetPoints}
                            </span>
                        </div>
                    </div>

                    {/* Right: Next Reward Card */}
                    <div className="bg-white rounded-[28px] pl-5 pr-4 py-4 shadow-sm w-full md:w-[320px] shrink-0 flex items-center justify-between gap-3">
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#00A6E3] block mb-1">
                                Next reward
                            </span>
                            <div className="text-[17px] font-bold text-[#042C89] mb-1">
                                Free Samba uniform
                            </div>
                            <span className="text-[14px] font-bold text-[#00A368]">
                                500 points
                            </span>
                        </div>
                        <img
                            src={`${IMG}/samba-uniform.png`}
                            alt="Samba uniform"
                            draggable={false}
                            className="h-[135px] w-auto object-contain"
                        />
                    </div>
                </div>
            </div>

            {/* HOW TO EARN POINTS */}
            <div className="bg-white rounded-3xl px-6 sm:px-8 py-6 sm:py-7 border border-[#D5DBF0] shadow-xs">
                <h3 className="text-[18px] font-bold text-[#042C89] mb-4">
                    How to earn points
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-20">
                    {earnMethods.map((method, idx) => (
                        <div
                            key={idx}
                            className="flex items-center justify-between py-3 border-b border-[#E6EAF5] last:border-b-0 md:[&:nth-last-child(2)]:border-b-0"
                        >
                            <span className="text-xs sm:text-[15px] font-normal text-[#2B2D42]">
                                {method.title}
                            </span>
                            <span className="inline-flex items-center gap-2 text-[12px] font-bold text-[#9A5B00] bg-[#FFF1BF] px-2.5 py-1 rounded-full shrink-0">
                                <Icon name="icon-star-badge-bronze" size={12} />
                                {method.points}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* SPEND YOUR POINTS CATALOGUE */}
            <div className="bg-white rounded-3xl px-6 sm:px-8 py-6 sm:py-7 border border-[#D5DBF0] shadow-xs">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-[18px] font-bold text-[#042C89]">
                        Spend your points
                    </h3>
                    <span className="text-xs font-semibold text-[#797A88]">
                        Redemption unlocks in Phase 2
                    </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {rewards.map((reward) => {
                        return (
                            <div key={reward.id} className="flex flex-col items-center text-center">
                                {/* Image tile */}
                                <div
                                    className={`w-full aspect-square rounded-2xl mb-3 flex items-center justify-center overflow-hidden ${
                                        reward.visual.type === 'navy-icon' ? 'bg-[#042C89]' : 'bg-[#F3F6FB]'
                                    }`}
                                >
                                    {reward.visual.type === 'bottle' && <BottleGlyph size={36} />}
                                    {reward.visual.type === 'icon' && (
                                        <Icon name={reward.visual.name} size={36} />
                                    )}
                                    {reward.visual.type === 'navy-icon' && (
                                        <Icon name={reward.visual.name} size={40} />
                                    )}
                                    {reward.visual.type === 'photo' && (
                                        <img
                                            src={reward.visual.src}
                                            alt={reward.title}
                                            draggable={false}
                                            className="h-[85%] w-auto object-contain"
                                        />
                                    )}
                                </div>

                                <h4 className="text-[15px] font-bold text-[#042C89] mb-1">
                                    {reward.title}
                                </h4>
                                <span className="text-[13px] font-semibold text-[#797A88] mb-3">
                                    {reward.points} points
                                </span>

                                <button
                                    onClick={handleComingSoon}
                                    type="button"
                                    className="w-full max-w-[150px] min-h-[44px] py-2 px-3 rounded-full border border-[#D5DBF0] bg-gray-50 hover:bg-gray-100 text-[#797A88] text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                                >
                                    <Clock size={12} className="stroke-[2.5]" />
                                    <span>Coming Soon</span>
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default LoyaltyClubTab;