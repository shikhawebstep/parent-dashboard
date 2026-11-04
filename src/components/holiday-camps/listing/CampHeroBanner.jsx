import React from 'react';

const CampHeroBanner = ({ onScrollToCamps }) => (
    <div className="relative overflow-hidden rounded-[28px] bg-[#042C89] text-white min-h-[220px]">
        {/* Banner layer image uploaded by user */}
        <img
            src="/Samba-connect-images/holiday-banner-layer.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="hidden md:block absolute top-0 right-0 h-full w-[40%] object-fill pointer-events-none z-0"
        />

        <div className="relative z-10 px-7 sm:px-12 py-12 md:max-w-[55%]">
            {/* Eyebrow */}
            <span className="block text-[11px] sm:text-[12px] font-bold uppercase text-[#FFDE14] tracking-wider">
                HOLIDAY CAMPS · AGES 4–12
            </span>

            {/* Heading: Skills in white, Accelerator camps. in yellow with yellow underline under camps. */}
            <h1 className="text-[28px] sm:text-[36px] font-recline font-bold text-white mt-1.5 leading-tight">
                Skills
            </h1>
            <div className="text-[34px] sm:text-[46px] font-gasoek text-[#FFDE14] leading-none mt-0.5 flex items-baseline flex-wrap gap-x-2">
                Accelerator
                <span className="relative font-gasoek inline-block">
                    camps.
                    <img
                        src="/Samba-connect-images/Swoosh.png"
                        alt=""
                        className="absolute left-0 -bottom-2 w-full h-auto pointer-events-none"
                    />
                </span>
            </div>

            {/* Subtext and countdown */}
            <div className="mt-12">
                <p className="text-[12px] sm:text-[14px] text-[#C9D3F0] font-bold">
                    Members&apos; first pick · opens to everyone in
                </p>
                <div className="text-[26px] sm:text-[30px] font-gasoek font-normal text-white leading-none mt-1">
                    47h 59m
                </div>
            </div>
        </div>

        {/* Player Image on top of the banner layer */}
        <img
            src="/Samba-connect-images/holiday-camp.png"
            alt="Kids playing football"
            className="hidden md:block absolute top-0 right-[2%] z-10 h-full w-auto max-w-[58%] object-contain object-bottom pointer-events-none"
        />
    </div>
);

export default CampHeroBanner;
