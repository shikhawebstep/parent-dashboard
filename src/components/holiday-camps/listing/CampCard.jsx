import React from 'react';
import { MapPin, Clock, Calendar, ArrowRight, Sun, Navigation, SquareParking } from 'lucide-react';

const CampCard = ({
    camp,
    onBook,
    onWaitlist,
    onOpenPrices,
    onOpenCampInfo,
    onOpenDirections,
    onOpenParking
}) => {
    if (!camp) return null;

    // Show only what the API returns (no hardcoded fake fallbacks)
    const categoryTitle = camp.category || camp.title || '';
    const venueName = camp.name || camp.venueName || '';
    const addressStr = camp.address || '';
    const distanceStr = camp.distance && camp.distance !== '-' ? camp.distance : (camp.distanceMiles ? `${camp.distanceMiles} mi` : '');

    // Date values from API
    const month = camp.month && camp.month !== '-' ? camp.month : '';
    const dates = camp.dates && camp.dates !== '-' ? camp.dates : '';
    const days = camp.days && camp.days !== '-' ? camp.days : '';

    // Daily hours & duration from API
    const dailyHours = camp.time && camp.time !== '-' ? camp.time : '';
    const totalDaysText = camp.totalDays ? `${camp.totalDays} days of camp` : (camp.durationText || '');

    // Price from API
    const priceVal = camp.price != null && camp.price !== '' ? camp.price : null;

    // Groups / Classes from API
    const groups = Array.isArray(camp.groups) ? camp.groups : [];

    // Find the first bookable row index for the yellow ring highlight
    const firstBookableIdx = groups.findIndex(
        (g) => !(g.status === 'full' || g.isFull || g.capacity === 0)
    );

    return (
        <div className="bg-white mt-3 rounded-2xl sm:rounded-[28px] border border-[#D5DBF0] overflow-hidden shadow-xs">
            {/* Top Navy Header (#042C89) */}
            <div className="bg-[#042C89] text-white px-4 sm:px-6 py-3.5 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                    {categoryTitle && (
                        <span className="text-[10px] sm:text-[11px] font-bold uppercase text-[#FFDE14] tracking-wider block mb-0.5">
                            {categoryTitle}
                        </span>
                    )}
                    <div className="flex items-center gap-2 sm:gap-2.5">
                        <h4 className="text-[18px] sm:text-[22px] font-bold leading-tight text-white truncate">
                            {venueName}
                        </h4>
                        {distanceStr && (
                            <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-[#FFDE14] text-[#042C89] text-[11px] sm:text-[12px] min-h-[24px] sm:min-h-[28px] font-bold inline-flex items-center shrink-0">
                                {distanceStr}
                            </span>
                        )}
                    </div>
                    {addressStr && (
                        <div className="flex items-center gap-1.5 text-[12px] sm:text-[14px] text-[#C9D3F0] mt-1 font-normal">
                            <MapPin size={13} className="shrink-0 text-[#C9D3F0]" />
                            <span className="truncate">{addressStr}</span>
                        </div>
                    )}
                </div>

                {/* Header Action Pills (Desktop only): bg-white/10, NO border, rounded-full, px-4 py-2 */}
                <div className="hidden sm:flex flex-wrap items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => onOpenPrices?.(camp)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-[13px] min-h-[40px] font-bold transition-colors cursor-pointer"
                    >
                        <span className="font-bold text-[14px] leading-none">£</span>
                        <span>Prices</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onOpenCampInfo?.(camp)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-[13px] min-h-[40px] font-bold transition-colors cursor-pointer"
                    >
                        <Sun size={15} className="shrink-0 text-white" />
                        <span>Camp info</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onOpenDirections?.(camp)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-[13px] min-h-[40px] font-bold transition-colors cursor-pointer"
                    >
                        <Navigation size={14} className="shrink-0 text-white" />
                        <span>Directions</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onOpenParking?.(camp)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-[13px] min-h-[40px] font-bold transition-colors cursor-pointer"
                    >
                        <SquareParking size={15} className="shrink-0 text-white" />
                        <span>Parking</span>
                    </button>
                </div>
            </div>

            {/* Body Section */}
            <div className="p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-[1.1fr_1.3fr] gap-4 sm:gap-6 lg:gap-8 items-start">
                {/* Left Column: Yellow date tile + timing & price */}
                <div className="flex items-center gap-3.5 sm:gap-6">
                    {/* Yellow Date Tile */}
                    {(dates || month) && (
                        <div className="rounded-2xl sm:rounded-[28px] bg-[#FFDE14] text-[#042C89] min-w-[85px] sm:min-w-[126px] min-h-[92px] sm:min-h-[132px] flex flex-col items-center justify-center p-2 shrink-0 shadow-xs">
                            {month && (
                                <span className="block text-[11px] sm:text-[13px] font-bold uppercase tracking-wider leading-tight">
                                    {month}
                                </span>
                            )}
                            <span className="block text-[26px] sm:text-[34px] font-normal leading-none my-0.5 sm:my-1 whitespace-nowrap font-gasoek">
                                {dates}
                            </span>
                            {days && (
                                <span className="block text-[10px] sm:text-[13px] font-bold leading-tight whitespace-nowrap">
                                    {days}
                                </span>
                            )}
                        </div>
                    )}

                    <div className="space-y-1.5 sm:space-y-2 min-w-0">
                        {dailyHours && (
                            <div className="flex items-center gap-1.5 sm:gap-2 text-[12px] sm:text-[15px] font-bold text-[#042C89]">
                                <Clock size={15} className="text-[#00A6E3] stroke-[3] shrink-0" />
                                <span>{dailyHours}</span>
                            </div>
                        )}
                        {totalDaysText && (
                            <div className="flex items-center gap-1.5 sm:gap-2 text-[12px] sm:text-[15px] font-bold text-[#042C89]">
                                <Calendar size={15} className="text-[#00A6E3] stroke-[3] shrink-0" />
                                <span>{totalDaysText}</span>
                            </div>
                        )}
                        {priceVal != null && (
                            <div className="flex items-center flex-wrap gap-x-2 gap-y-1 pt-1.5 sm:pt-4">
                                <span className="text-[22px] sm:text-[30px] font-normal text-[#042C89] leading-none gasoek">
                                    £{priceVal}
                                </span>
                                <span className="text-[11px] sm:text-[13px] font-bold text-[#797A88]">per child</span>
                                {camp.hasSiblingDiscount !== false && (
                                    <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-[#E6FAF2] text-[#08784A] min-h-[22px] sm:min-h-[24px] text-[10px] sm:text-[11px] font-bold whitespace-nowrap">
                                        Sibling discount
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column: Age group cards */}
                <div className="min-w-0 space-y-2 mt-2 sm:mt-0">
                    <p className="text-[11px] sm:text-[13px] font-bold text-[#797A88] mb-1.5">Choose an age group</p>
                    {groups.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#D5DBF0] p-4 text-center text-[#797A88] text-[12px] sm:text-[13px]">
                            No age groups currently available for this camp.
                        </div>
                    ) : (
                        groups.map((g, idx) => {
                            const isFull = g.status === 'full' || g.isFull || g.capacity === 0;
                            const isLeft = !isFull && g.capacity != null && g.capacity <= 3 && g.capacity > 0;
                            const ageText = g.age || '';
                            const labelText = g.label || '';
                            const isFirstBookable = !isFull && idx === firstBookableIdx;

                            return (
                                <div
                                    key={g.id || g.classId || idx}
                                    className="rounded-[16px] sm:rounded-[18px] border border-[#C9D3F0] bg-white p-3 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:border-slate-300 transition-colors"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 sm:gap-2">
                                            {ageText && (
                                                <span className="text-[13px] sm:text-[17px] font-bold text-[#042C89]">
                                                    {ageText}
                                                </span>
                                            )}
                                            {isFull ? (
                                                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#FEECEC] text-[#E53E3E]">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#E53E3E]" />
                                                    <span>Full</span>
                                                </span>
                                            ) : isLeft ? (
                                                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[12px] font-bold bg-[#FEF3C7] text-[#D97706]">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
                                                    <span>{g.capacity} left</span>
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[12px] font-bold bg-[#E6FAF2] text-[#08784A]">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                                                    <span>Spaces</span>
                                                </span>
                                            )}
                                        </div>
                                        {labelText && (
                                            <div className="text-[11px] sm:text-[13px] text-[#797A88] font-normal mt-0.5 truncate">
                                                {labelText}
                                            </div>
                                        )}
                                    </div>

                                    <div className="shrink-0">
                                        {isFull ? (
                                            <button
                                                type="button"
                                                onClick={() => onWaitlist?.(g)}
                                                className="bg-[#E6EEFB] hover:bg-[#d8e6f8] text-[#042C89] px-4 sm:px-7 py-2 sm:py-2.5 rounded-full text-[12px] sm:text-[15px] min-h-[38px] sm:min-h-[44px] font-bold transition-all cursor-pointer whitespace-nowrap"
                                            >
                                                Waiting list
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => onBook?.(g)}
                                                className={`bg-[#042C89] hover:bg-[#032066] text-white px-4 sm:px-7 py-2 sm:py-2.5 rounded-full text-[12px] sm:text-[15px] min-h-[38px] sm:min-h-[44px] font-bold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-all shadow-xs cursor-pointer whitespace-nowrap ${
                                                    isFirstBookable ? 'ring-2 sm:ring-[3px] ring-[#FFDE14] ring-offset-1 sm:ring-offset-2' : ''
                                                }`}
                                            >
                                                <span>Book</span>
                                                <ArrowRight size={14} strokeWidth={2.5} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Mobile Action Pills at Bottom of Card (matching Screen 19 mobile) */}
            <div className="sm:hidden border-t border-[#E8ECF5] pt-3 px-4 pb-3.5 mt-2 grid grid-cols-4 gap-1.5">
                <button
                    type="button"
                    onClick={() => onOpenPrices?.(camp)}
                    className="flex flex-col items-center justify-center py-2 px-1 rounded-xl border border-[#E8ECF5] hover:bg-slate-50 text-[#042C89] transition-colors cursor-pointer"
                >
                    <span className="font-bold text-[13px] leading-none mb-1">£</span>
                    <span className="text-[10px] font-bold">Prices</span>
                </button>
                <button
                    type="button"
                    onClick={() => onOpenCampInfo?.(camp)}
                    className="flex flex-col items-center justify-center py-2 px-1 rounded-xl border border-[#E8ECF5] hover:bg-slate-50 text-[#042C89] transition-colors cursor-pointer"
                >
                    <Sun size={14} className="shrink-0 text-[#042C89] mb-1" />
                    <span className="text-[10px] font-bold">Camp info</span>
                </button>
                <button
                    type="button"
                    onClick={() => onOpenDirections?.(camp)}
                    className="flex flex-col items-center justify-center py-2 px-1 rounded-xl border border-[#E8ECF5] hover:bg-slate-50 text-[#042C89] transition-colors cursor-pointer"
                >
                    <Navigation size={14} className="shrink-0 text-[#042C89] mb-1" />
                    <span className="text-[10px] font-bold">Directions</span>
                </button>
                <button
                    type="button"
                    onClick={() => onOpenParking?.(camp)}
                    className="flex flex-col items-center justify-center py-2 px-1 rounded-xl border border-[#E8ECF5] hover:bg-slate-50 text-[#042C89] transition-colors cursor-pointer"
                >
                    <SquareParking size={14} className="shrink-0 text-[#042C89] mb-1" />
                    <span className="text-[10px] font-bold">Parking</span>
                </button>
            </div>
        </div>
    );
};

export default CampCard;
