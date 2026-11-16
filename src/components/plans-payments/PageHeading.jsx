import React from 'react';

const PageHeading = ({ line1, line2 }) => (
  <div className="mb-4 sm:mb-8">
    <h1 className="text-2xl sm:text-[34px] font-recline font-bold text-[#042C89] leading-tight">
      {line1}
    </h1>
    <div className="font-gasoek gasoek text-[30px] sm:text-[42px] text-[#00D084] leading-tight">
      <span className="relative inline-block">
        <span className="relative z-10 gasoek">{line2}</span>
        <img
          src="/Samba-connect-images/swoosh-underline-yellow.png"
          className="absolute left-0 right-0 -bottom-1 sm:-bottom-2 w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
          alt=""
        />
      </span>
    </div>
  </div>
);

export default PageHeading;
