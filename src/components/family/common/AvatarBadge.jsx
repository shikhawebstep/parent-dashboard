import React from 'react';

const AvatarBadge = ({ letter, color }) => (
  <div
    className="w-[46px] h-[46px] rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0"
    style={{ background: color }}
  >
    {letter}
  </div>
);

export default AvatarBadge;
