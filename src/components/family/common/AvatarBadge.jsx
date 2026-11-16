import React from 'react';

const AvatarBadge = ({ letter, color }) => (
  <div
    className="w-8 h-8 sm:w-[46px] sm:h-[46px] rounded-full text-white font-black text-xs sm:text-sm flex items-center justify-center shrink-0"
    style={{ background: color }}
  >
    {letter}
  </div>
);

export default AvatarBadge;
