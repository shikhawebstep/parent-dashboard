import React from 'react';

const WhatToBringCard = () => (
    <div className="space-y-4">
        <div>
            <h3 className="text-[26px] sm:text-[28px] font-recline font-bold text-[#042C89] leading-tight block">
                What to
            </h3>
            <div className="text-[28px] sm:text-[34px] font-gasoek font-normal text-[#00D084] highlight-line leading-none block mt-0.5">
                bring.
            </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="bg-white rounded-2xl border border-[#D9DEEF] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center gap-3 min-h-[58px]">
                <img
                    src="/Samba-connect-images/samba-kit.png"
                    alt="Samba kit"
                    className="w-5 h-5 object-contain shrink-0"
                />
                <span className="text-[14px] font-bold text-[#042C89]">Samba kit</span>
            </div>

            <div className="bg-white rounded-2xl border border-[#D9DEEF] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center gap-3 min-h-[58px]">
                <img
                    src="/Samba-connect-images/healthy-snack.png"
                    alt="Healthy snack"
                    className="w-5 h-5 object-contain shrink-0"
                />
                <span className="text-[14px] font-bold text-[#042C89]">Healthy snack</span>
            </div>

            <div className="bg-white rounded-2xl border border-[#D9DEEF] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center gap-3 min-h-[58px]">
                <img
                    src="/Samba-connect-images/water-bottle.png"
                    alt="Water bottle"
                    className="w-5 h-5 object-contain shrink-0"
                />
                <span className="text-[14px] font-bold text-[#042C89]">Water bottle</span>
            </div>

            <div className="bg-white rounded-2xl border border-[#D9DEEF] px-3.5 sm:px-4 py-3 sm:py-3.5 flex items-center gap-3 min-h-[58px]">
                <img
                    src="/Samba-connect-images/boots.png"
                    alt="Boots or trainers"
                    className="w-5 h-5 object-contain shrink-0"
                />
                <span className="text-[14px] font-bold text-[#042C89]">Boots or trainers</span>
            </div>
        </div>
    </div>
);

export default WhatToBringCard;
