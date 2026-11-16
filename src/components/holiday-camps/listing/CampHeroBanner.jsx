import React from 'react';

const CampHeroBanner = ({ onScrollToCamps, mode = 'first-pick' }) => (
  <div className="relative overflow-hidden rounded-2xl sm:rounded-[28px] bg-[#042C89] text-white min-h-[155px] sm:min-h-[220px]">
    {/* Banner layer image */}
    <img
      src="/Samba-connect-images/holiday-banner-layer.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className="absolute top-0 right-0 h-full w-[50%] sm:w-[40%] object-fill pointer-events-none z-0"
    />

    {/* Player Image on top of the banner layer */}
    <div className="absolute top-0 right-0 bottom-0 w-[50%] sm:w-[58%] overflow-hidden pointer-events-none z-10">
      <img
        src="/Samba-connect-images/holiday-camp.png"
        alt="Kids playing football"
        className="absolute bottom-0 right-[-6px] sm:right-[2%] h-[105%] sm:h-full w-auto max-w-none sm:max-w-full object-contain object-bottom-right"
      />
    </div>

    <div className="relative z-10 px-3.5 sm:px-12 py-3.5 sm:py-12 max-w-[54%] md:max-w-[55%]">
      {/* Eyebrow */}
      <span className="block text-[8px] sm:text-[12px] font-extrabold uppercase text-[#FFDE14] tracking-wider">
        HOLIDAY CAMPS · AGES 4–12
      </span>

      {/* Heading: Skills in white, Accelerator camps. in yellow with yellow underline under camps. */}
      <h1 className="text-[16px] sm:text-[36px] font-recline font-bold text-white mt-0.5 sm:mt-1.5 leading-tight">
        Skills
      </h1>
      <div className="text-[16px] sm:text-[46px] font-gasoek text-[#FFDE14] leading-none mt-0.5 flex items-baseline whitespace-nowrap">
        <span>Accelerator</span>
        <span className="relative font-gasoek inline-block ml-1 sm:ml-2">
          camps.
          <img
            src="/Samba-connect-images/Swoosh.png"
            alt=""
            className="absolute left-0 -bottom-1 sm:-bottom-2 w-full h-auto pointer-events-none"
          />
        </span>
      </div>

      {/* Subtext and countdown */}
      {mode === 'first-pick' ? (
        <div className="mt-2.5 sm:mt-8">
          <p className="text-[9px] sm:text-[14px] text-[#C9D3F0] font-bold leading-tight">
            <span className="sm:hidden">Opens to everyone in</span>
            <span className="hidden sm:inline">Members&apos; first pick · opens to everyone in</span>
          </p>
          <div className="text-[18px] sm:text-[30px] font-gasoek font-normal text-white leading-none mt-0.5 sm:mt-1">
            47h 59m
          </div>
        </div>
      ) : mode === 'open' ? (
        <div className="mt-2 sm:mt-6 space-y-1.5 sm:space-y-2">
          <p className="text-[8.5px] sm:text-[13px] text-[#C9D3F0] font-bold leading-tight">
            4 days of football, skills and matches.
          </p>
          <button
            type="button"
            onClick={onScrollToCamps}
            className="h-6 sm:h-9 px-3 sm:px-5 rounded-full bg-[#FFDE14] hover:bg-[#ebd010] text-[#042C89] text-[9.5px] sm:text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer"
          >
            <span>Book now</span>
            <span>→</span>
          </button>
        </div>
      ) : (
        <div className="mt-2.5 sm:mt-8">
          <p className="text-[8.5px] sm:text-[13px] text-[#C9D3F0] font-bold leading-tight max-w-[200px]">
            4 days of football, skills and matches every school holiday.
          </p>
        </div>
      )}
    </div>
  </div>
);

export default CampHeroBanner;