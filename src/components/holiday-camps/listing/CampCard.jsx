import React from 'react';
import { MapPin, ParkingSquare } from 'lucide-react';
import ImageIcon from '../../common/ImageIcon';
import HeaderChip from './HeaderChip';
import { statusStyles } from '../constants/campData';

const CampCard = ({
    camp,
    onBook,
    onWaitlist,
    onOpenPrices,
    onOpenCampInfo,
    onOpenTermDates,
    onOpenDirections,
    onOpenParking
}) => (
    <div className="bg-white rounded-3xl border border-[#D5DBF0] overflow-hidden shadow-xs">
        {/* Navy header */}
        <div className="bg-[#042C89] text-white px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
                <span className="text-[11px] font-bold uppercase text-[#FFDE14] block mb-1">
                    {camp.category || camp.title || 'Easter Skills Accelerator'}
                </span>
                <div className="flex items-center gap-2">
                    <h4 className="text-[22px] font-bold leading-tight">{camp.name || 'NA'}</h4>
                    {camp.distance && camp.distance !== '-' && (
                        <span className="px-2.5 py-1 rounded-full bg-[#FFDE14] text-[#042C89] text-[12px] font-bold">
                            {camp.distance}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-1.5 text-[14px] text-[#C9D3F0] mt-1">
                    <MapPin size={13} />
                    <span>{camp.address || 'NA'}</span>
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <HeaderChip icon="icon-currency-pound-navy" onClick={() => onOpenPrices?.(camp)}>
                    Prices
                </HeaderChip>
                <HeaderChip icon="icon-camp-sun-navy" onClick={() => (onOpenCampInfo ? onOpenCampInfo(camp) : onOpenTermDates?.(camp))}>
                    Camp info
                </HeaderChip>
                <HeaderChip icon="icon-directions-sign-navy" onClick={() => onOpenDirections?.(camp)}>
                    Directions
                </HeaderChip>
                <HeaderChip lucide={ParkingSquare} onClick={() => onOpenParking?.(camp)}>
                    Parking
                </HeaderChip>
            </div>
        </div>

        {/* Body */}
        <div className="px-6 pt-6 pb-8 grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-6 lg:gap-8 items-start">
            {/* Date + info */}
            <div className="flex items-start gap-5">
                <div className="rounded-2xl bg-[#FFDE14] text-[#042C89] px-3 py-3.5 text-center w-[120px] shrink-0">
                    <span className="block text-[13px] font-bold uppercase">{camp.month || '-'}</span>
                    <span className="block text-[38px] font-gasoek leading-none my-2">{camp.dates || '-'}</span>
                    <span className="block text-[13px] font-bold">{camp.days || '-'}</span>
                </div>

                <div className="space-y-2 pt-1 min-w-0">
                    <div className="flex items-center gap-2 text-[15px] font-bold text-[#042C89]">
                        <ImageIcon name="icon-clock-time-cyan" size={16} />
                        <span>10am – 2pm each day</span>
                    </div>
                    <div className="flex items-center gap-2 text-[15px] font-bold text-[#042C89]">
                        <ImageIcon name="icon-calendar-navy" size={16} />
                        <span>4 days of camp</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
                        <span className="text-[30px] text-[#042C89] leading-none">
                            <span className="font-gasoek font-bold">£</span>
                            <span className="font-gasoek">99</span>
                        </span>
                        <span className="text-[13px] font-bold text-[#797A88]">per child</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#E6FAF2] text-[#00A368] text-[11px] font-bold whitespace-nowrap">
                            Sibling discount
                        </span>
                    </div>
                </div>
            </div>

            {/* Age groups */}
            <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#797A88] mb-1.5">Choose an age group</p>
                {Array.isArray(camp.groups) && camp.groups.length > 0 ? (
                    <div className="space-y-2">
                        {camp.groups.map((g, idx) => {
                            const s = statusStyles[g.status] || statusStyles.spaces || { text: 'Spaces', pill: 'bg-[#E6FAF2] text-[#00A368]', dot: 'bg-[#00D084]' };
                            const isFull = g.status === 'full';
                            return (
                                <div
                                    key={g.id || g.age || idx}
                                    className="rounded-xl border border-[#D5DBF0] bg-white px-4 py-2.5 flex items-center justify-between gap-3"
                                >
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[17px] font-bold text-[#042C89]">{g.age || '-'}</span>
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[13px] font-bold ${s.pill}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                                                {s.text}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5">
                                        {g.label && <span className="text-[12px] text-[#797A88] font-medium">{g.label}</span>}
                                        {g.time && g.time !== '-' && <span className="text-[12px] text-[#042C89] font-bold">· {g.time}</span>}
                                    </div>
                                    </div>

                                    {isFull ? (
                                        <button
                                            type="button"
                                            onClick={() => onWaitlist?.(g)}
                                            className="min-w-[125px] px-6 py-2.5 rounded-full bg-[#E6F4FC] hover:bg-[#d6ecf9] text-[#042C89] text-[15px] font-bold transition-colors cursor-pointer"
                                        >
                                            Waiting list
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => onBook?.(g)}
                                            className="min-w-[100px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[15px] font-bold transition-all cursor-pointer outline-none hover:ring-2 hover:ring-[#FFDE14] hover:ring-offset-2 focus-visible:ring-2 focus-visible:ring-[#FFDE14] focus-visible:ring-offset-2"
                                        >
                                            <span>Book</span>
                                            <ImageIcon name="icon-arrow-right-white" size={14} />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex items-center justify-between p-4 rounded-xl border border-[#D5DBF0] bg-[#F8FAFC]">
                        <span className="text-[14px] text-[#042C89] font-bold">Holiday camp session</span>
                        <button
                            type="button"
                            onClick={() => onBook?.(g)}
                            className="min-w-[100px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[15px] font-bold transition-all cursor-pointer outline-none hover:ring-2 hover:ring-[#FFDE14] hover:ring-offset-2"
                        >
                            <span>Book</span>
                            <ImageIcon name="icon-arrow-right-white" size={14} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    </div>
);

export default CampCard;
