import React from 'react';
import ImageIcon from '../../common/ImageIcon';

const CampHeroBanner = ({ onScrollToCamps }) => (
    <div className="relative overflow-hidden rounded-3xl bg-[#042C89] text-white min-h-[220px]">
        <div className="relative z-10 px-7 sm:px-8 py-8 md:max-w-[55%]">
            <span className="block text-[12px] font-bold uppercase text-[#FFDE14]">
                Holiday camps · Ages 4–12
            </span>
            <h1 className="text-[26px] sm:text-[36px] font-recline font-medium text-white mt-3 leading-tight">
                Skills
            </h1>
            <div className="text-[34px] sm:text-[46px] font-gasoek text-[#FFDE14] leading-none mt-1">
                Accelerator{' '}
                <span className="highlight-line-white gasoek">camps.</span>
            </div>
            <p className="text-[15px] text-[#C9D3F0] font-bold mt-6">
                4 days of football, skills and medals.
            </p>
            <button
                type="button"
                onClick={onScrollToCamps}
                className="mt-3 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFDE14] hover:bg-[#f5d400] text-[#042C89] text-[14px] font-bold transition-colors cursor-pointer"
            >
                <ImageIcon name="icon-sun-outline-navy" size={16} />
                <span>Easter camps · Book now</span>
            </button>
        </div>

        <img
            src="/Samba-connect-images/holiday-camp.png"
            alt="Kids playing football"
            className="hidden md:block absolute top-0 right-[0%] z-10 h-[96%] w-auto max-w-[45%] object-contain object-bottom"
        />
    </div>
);

export default CampHeroBanner;
