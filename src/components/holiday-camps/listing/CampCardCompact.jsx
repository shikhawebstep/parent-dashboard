import React from 'react';
import { MapPin, Clock, ArrowRight } from 'lucide-react';

const CampCardCompact = ({
    camp,
    isSelected,
    onSelect,
    onBook,
    onWaitlist,
    onOpenPrices,
    onOpenCampInfo,
    onOpenDirections,
    onOpenParking
}) => {
    if (!camp) return null;

    const categoryTitle = camp.category || camp.holidayCampName || 'Holiday Camp';
    const venueName = camp.name || camp.venueName || '';
    const distanceStr = camp.distance || '';
    const addressStr = camp.address || '';
    const groups = Array.isArray(camp.groups) ? camp.groups : [];

    const firstBookableIdx = groups.findIndex(
        (g) => !(g.status === 'full' || g.isFull || g.capacity === 0)
    );

    return (
        <div
            onClick={() => onSelect?.(camp)}
            className={`rounded-2xl p-4 sm:p-5 transition-all cursor-pointer bg-white space-y-3.5 ${
                isSelected
                    ? 'border-2 border-[#042C89] shadow-md ring-2 ring-[#042C89]/10'
                    : 'border border-[#D5DBF0] hover:border-[#042C89]/50 shadow-xs'
            }`}
        >
            {/* Top Row: Camp tag, Venue Name, Distance */}
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    {categoryTitle && (
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#00A6E3] block mb-0.5 truncate">
                            {categoryTitle}
                        </span>
                    )}
                    <h4 className="text-[17px] sm:text-[18px] font-bold text-[#042C89] leading-tight">
                        {venueName}
                    </h4>
                    {addressStr && (
                        <div className="flex items-center gap-1.5 text-[13px] text-[#797A88] mt-1">
                            <MapPin size={13} className="text-[#00A6E3] shrink-0" />
                            <span className="truncate">{addressStr}</span>
                        </div>
                    )}
                </div>

                {distanceStr && distanceStr !== '-' && (
                    <span className="bg-[#E6F4FB] text-[#042C89] font-bold text-[12px] px-2.5 py-1 rounded-full shrink-0">
                        {distanceStr}
                    </span>
                )}
            </div>

            {/* Date & Price Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#F1F4FA]">
                <div className="flex items-center gap-2">
                    {(camp.dates || camp.month) && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#FFDE14] text-[#042C89] text-[12px] font-bold">
                            {camp.month ? `${camp.month} ` : ''}{camp.dates ? camp.dates : ''}{camp.days ? ` · ${camp.days}` : ''}
                        </span>
                    )}
                </div>

                {camp.price != null && (
                    <div className="flex items-baseline gap-1">
                        <span className="text-[18px] font-black font-sans text-[#042C89]">
                            £{camp.price}
                        </span>
                        <span className="text-[11px] font-bold text-[#797A88]">per child</span>
                    </div>
                )}
            </div>

            {/* Classes List */}
            {groups.length > 0 && (
                <div className="space-y-2 pt-0.5">
                    {groups.slice(0, 3).map((g, idx) => {
                        const isFull = g.isFull || g.status === 'full' || g.capacity === 0;
                        const isFirstBookable = !isFull && idx === firstBookableIdx;

                        return (
                            <div
                                key={g.id || g.classId || idx}
                                className="bg-[#F6F8FC] rounded-xl p-3 flex items-center justify-between gap-2.5"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#042C89]">
                                        <Clock className="w-3.5 h-3.5 text-[#00A6E3] shrink-0" />
                                        <span>{g.time || 'Session'}</span>
                                    </div>
                                    <p className="text-[#797A88] text-[12px] font-medium mt-0.5 truncate">
                                        {g.age || ''}{g.label ? ` · ${g.label}` : ''}
                                    </p>
                                </div>

                                {isFull ? (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onWaitlist?.(g);
                                        }}
                                        className="bg-[#E6EEFB] hover:bg-[#d8e6f8] text-[#042C89] px-3.5 py-1.5 rounded-full text-[12px] font-bold shrink-0 transition cursor-pointer"
                                    >
                                        Waiting list
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onBook?.(g);
                                        }}
                                        className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[12px] font-bold shrink-0 transition shadow-xs cursor-pointer ${
                                            isFirstBookable ? 'ring-[2px] ring-[#FFDE14] ring-offset-1' : ''
                                        }`}
                                    >
                                        <span>Book</span>
                                        <ArrowRight size={12} strokeWidth={2.5} />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Quick Action Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#F1F4FA]">
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onOpenPrices?.(camp);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#F6F8FC] hover:bg-[#E9EEF9] text-[#042C89] text-[11px] font-bold transition cursor-pointer"
                >
                    Prices
                </button>
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onOpenCampInfo?.(camp);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#F6F8FC] hover:bg-[#E9EEF9] text-[#042C89] text-[11px] font-bold transition cursor-pointer"
                >
                    Camp info
                </button>
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onOpenDirections?.(camp);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#F6F8FC] hover:bg-[#E9EEF9] text-[#042C89] text-[11px] font-bold transition cursor-pointer"
                >
                    Directions
                </button>
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onOpenParking?.(camp);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#F6F8FC] hover:bg-[#E9EEF9] text-[#042C89] text-[11px] font-bold transition cursor-pointer"
                >
                    Parking
                </button>
            </div>
        </div>
    );
};

export default CampCardCompact;
