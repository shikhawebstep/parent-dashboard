import React from 'react';
import { useProfile } from '../../../context/ProfileContext';

const BookedHeroBanner = ({ selectedChild, email }) => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = (typeof selectedChild === 'string' && selectedChild) || student?.studentFirstName || student?.firstName || 'Leo';
    const parentEmail = email || profile?.accountInfo?.email || profile?.adminMeta?.parents?.[0]?.parentEmail || localStorage.getItem('parentEmail') || 'sarah@email.com';

    return (
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-[#00A6E3] p-5 sm:p-8 lg:p-10 text-white shadow-xs min-h-[220px] sm:min-h-[270px] flex flex-col md:flex-row items-center md:items-center justify-between gap-4 sm:gap-6">
            {/* Green diagonal turf pitch in bottom right corner */}
            <div
                className="absolute right-0 bottom-0 w-full h-full bg-[#00D084] pointer-events-none"
                style={{ clipPath: 'polygon(72% 100%, 100% 48%, 100% 100%, 72% 100%)' }}
            />

            {/* Confetti decorations */}
            <div className="absolute top-4 left-6 w-2 h-2 rounded-full bg-[#FFDE14] pointer-events-none opacity-80" />
            <div className="absolute top-8 left-12 w-1.5 h-3 rounded-sm bg-white rotate-45 pointer-events-none opacity-70" />
            <div className="absolute top-5 right-14 w-2 h-2 rounded-full bg-white pointer-events-none opacity-80" />
            <div className="absolute top-10 right-20 w-1.5 h-3 rounded-sm bg-[#FFDE14] -rotate-12 pointer-events-none opacity-80" />
            <div className="absolute bottom-8 left-8 w-2 h-2 rounded-full bg-[#042C89] pointer-events-none opacity-40" />

            {/* Content: Centered on mobile, left-aligned on desktop */}
            <div className="relative z-10 w-full flex flex-col items-center text-center md:items-start md:text-left space-y-1.5 sm:space-y-2.5 max-w-lg lg:max-w-xl py-1 sm:py-2">
                {/* White circle with checkmark */}
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white flex items-center justify-center shadow-xs mb-1.5 sm:mb-3">
                    <svg
                        className="w-4 h-4 sm:w-5 sm:h-5 text-[#00D084]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <polyline points="20 6 9 17 4 12" />
                    </svg>
                </div>

                <span className="text-[10px] sm:text-[12px] font-bold text-[#FFDE14] tracking-wider uppercase block">
                    CAMP CONFIRMED
                </span>

                <h1 className="text-[24px] sm:text-[36px] lg:text-[38px] font-recline font-bold text-white leading-tight">
                    {childName ? `${childName}’s camp is` : 'Your camp is'} <br />
                    <span className="text-[36px] sm:text-[50px] lg:text-[52px] font-gasoek font-normal text-[#FFDE14] tracking-tight uppercase leading-none highlight-line-white inline-block mt-0.5">
                        BOOKED!
                    </span>
                </h1>

                <div className="pt-2 sm:pt-3">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-5 sm:py-2.5 rounded-full bg-white/20 text-white text-[11px] sm:text-[13px] font-bold backdrop-blur-xs">
                        <svg
                            className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <rect x="2" y="4" width="20" height="16" rx="2.5" />
                            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                        <span>{parentEmail ? `Details sent to ${parentEmail}` : 'Details sent to your email'}</span>
                    </div>
                </div>
            </div>

            {/* Coach & Child Cutout standing directly on bottom edge (Desktop only) */}
            <div className="absolute right-4 sm:right-6 md:right-8 lg:right-12 bottom-0 z-10 pointer-events-none hidden md:block h-[86%] lg:h-[92%] max-h-[290px]">
                <img
                    src="/Samba-connect-images/samba-holiday-booked.png"
                    alt="Coach and player"
                    className="h-full w-auto object-contain object-bottom"
                />
            </div>
        </div>
    );
};

export default BookedHeroBanner;
