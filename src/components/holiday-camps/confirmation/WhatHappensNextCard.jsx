import React from 'react';
import { useNavigate } from 'react-router-dom';

const WhatHappensNextCard = () => {
    const navigate = useNavigate();

    return (
        <div className="space-y-3 sm:space-y-4 pt-1 sm:pt-2">
            <div>
                <h3 className="text-[20px] sm:text-[28px] font-recline font-bold text-[#042C89] leading-tight block">
                    What happens
                </h3>
                <div className="text-[24px] sm:text-[34px] font-gasoek font-normal text-[#00A6E3] highlight-line leading-none block mt-0.5">
                    next.
                </div>
            </div>

            <div className="space-y-0 pt-1 sm:pt-2">
                {/* Step 1 */}
                <div className="flex items-start gap-3 sm:gap-3.5">
                    <div className="flex flex-col items-center">
                        <div className="w-6 h-6 sm:w-[40px] sm:h-[40px] rounded-full bg-[#00D084] text-[#042C89] flex items-center justify-center font-poppins font-bold text-xs sm:text-sm shrink-0">
                            1
                        </div>
                        <div className="w-0.5 h-5 sm:h-7 border-l-2 border-dashed border-[#00D084] my-1" />
                    </div>
                    <div className="pt-0.5 min-w-0">
                        <h4 className="text-[14px] sm:text-[16px] font-bold text-[#042C89] leading-tight">
                            Reminder the day before
                        </h4>
                        <p className="text-[12px] sm:text-[14px] text-[#797A88] font-normal mt-0.5">
                            By text and email, with drop-off info
                        </p>
                    </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-start gap-3 sm:gap-3.5">
                    <div className="flex flex-col items-center">
                        <div className="w-6 h-6 sm:w-[40px] sm:h-[40px] rounded-full bg-[#00D084] text-[#042C89] flex items-center justify-center font-poppins font-bold text-xs sm:text-sm shrink-0">
                            2
                        </div>
                        <div className="w-0.5 h-5 sm:h-7 border-l-2 border-dashed border-[#00D084] my-1" />
                    </div>
                    <div className="pt-0.5 min-w-0">
                        <h4 className="text-[14px] sm:text-[16px] font-bold text-[#042C89] leading-tight">
                            Day 1: his Road to Rio map
                        </h4>
                        <p className="text-[12px] sm:text-[14px] text-[#797A88] font-normal mt-0.5">
                            A sticker for every skill he learns
                        </p>
                    </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-start gap-3 sm:gap-3.5">
                    <div className="w-6 h-6 sm:w-[40px] sm:h-[40px] rounded-full bg-[#00D084] text-[#042C89] flex items-center justify-center font-poppins font-bold text-xs sm:text-sm shrink-0">
                        3
                    </div>
                    <div className="pt-0.5 min-w-0">
                        <h4 className="text-[14px] sm:text-[16px] font-bold text-[#042C89] leading-tight">
                            Day 4: Copa de Samba
                        </h4>
                        <p className="text-[12px] sm:text-[14px] text-[#797A88] font-normal mt-0.5">
                            Tournament, medals and trophies
                        </p>
                    </div>
                </div>
            </div>

            {/* Bottom Actions: Full-width stacked on mobile, row on desktop */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-3 sm:pt-4">
                <button
                    type="button"
                    onClick={() => navigate('/bookings')}
                    className="w-full sm:w-auto h-11 sm:h-12 px-6 sm:px-7 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[13px] sm:text-[14px] font-bold inline-flex items-center justify-center gap-2.5 transition cursor-pointer shadow-xs"
                >
                    <span>Go to my bookings</span>
                    <svg
                        className="w-4 h-4 text-white shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                    </svg>
                </button>

                <a
                    href="https://wa.me/447700900123"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full sm:w-auto h-11 sm:h-12 px-5 sm:px-6 rounded-full bg-white border border-[#00D084] hover:bg-emerald-50/40 text-[#067A4B] text-[13px] sm:text-[14px] font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                >
                    <svg
                        className="w-4 h-4 text-[#25D366] fill-current shrink-0"
                        viewBox="0 0 24 24"
                    >
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                    </svg>
                    <span>Questions? WhatsApp us</span>
                </a>
            </div>
        </div>
    );
};

export default WhatHappensNextCard;
