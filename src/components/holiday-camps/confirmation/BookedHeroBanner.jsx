import React from 'react';
import { useProfile } from '../../../context/ProfileContext';

const BookedHeroBanner = ({ selectedChild, email }) => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = (typeof selectedChild === 'string' && selectedChild) || student?.studentFirstName || student?.firstName || '';
    const parentEmail = email || profile?.accountInfo?.email || profile?.adminMeta?.parents?.[0]?.parentEmail || localStorage.getItem('parentEmail') || '';

    return (
        <div className="relative overflow-hidden rounded-3xl bg-[#00A6E3] p-6 sm:p-8 lg:p-10 text-white shadow-xs min-h-[250px] sm:min-h-[270px] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            {/* Green diagonal turf pitch in bottom right corner */}
            <div
                className="absolute right-0 bottom-0 w-full h-full bg-[#00D084] pointer-events-none hidden md:block"
                style={{ clipPath: 'polygon(74% 100%, 100% 45%, 100% 100%, 74% 100%)' }}
            />

            {/* Content on left */}
            <div className="relative z-10 space-y-2 sm:space-y-2.5 max-w-lg lg:max-w-xl py-1 sm:py-2">
                {/* White circle with checkmark */}
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white flex items-center justify-center shadow-xs mb-3">
                    <svg
                        className="w-5 h-5 text-[#00D084]"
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

                <span className="text-[11px] sm:text-[12px] font-bold text-[#FFDE14] tracking-wider uppercase block">
                    CAMP CONFIRMED
                </span>

                <h1 className="text-[30px] sm:text-[36px] lg:text-[38px] font-recline font-bold text-white leading-tight">
                    {childName ? `${childName}’s camp is` : 'Your camp is'} <br />
                    <span className="text-[44px] sm:text-[50px] lg:text-[52px] font-gasoek font-normal text-[#FFDE14] tracking-tight uppercase leading-none highlight-line-white inline-block mt-0.5">
                        BOOKED!
                    </span>
                </h1>

                <div className="pt-2 sm:pt-3">
                    <div className="inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-white/20 text-white text-[12px] sm:text-[13px] font-bold backdrop-blur-xs">
                        <svg
                            className="w-4 h-4 text-white shrink-0"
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

            {/* Coach & Child Cutout standing directly on bottom edge */}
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
