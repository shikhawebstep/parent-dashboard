import React from 'react';
import { Sun, Clock } from 'lucide-react';

const BookingSidebar = ({
    bookingStep = 1,
    selectedChild = '',
    uniformChoice = 'existing',
    uniformSize = 'M',
    uniformPrice = 0.0,
    uniformProduct = null,
    totalToday = 79.0,
    selectedCamp,
    campDetails,
}) => {
    const campName = campDetails?.venueName || campDetails?.name || selectedCamp?.name || 'NA';
    const campDates = campDetails?.dates || selectedCamp?.dates || '-';
    const campDays = campDetails?.days || selectedCamp?.days || '-';
    const campTime = campDetails?.times || selectedCamp?.times || '-';
    const selectedChildLabel =
        typeof selectedChild === 'string'
            ? selectedChild
            : (selectedChild?.name ||
                `${selectedChild?.studentFirstName || selectedChild?.firstName || ''} ${selectedChild?.studentLastName || selectedChild?.lastName || ''}`.trim());

    return (
        <div className="space-y-4">
            {/* Top Camp Pill */}
            <div className="inline-flex min-h-[42px] w-full items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-[#C9D3F0] text-[13px] font-bold text-[#042C89] shadow-xs">
                <Sun size={15} strokeWidth={4} className="text-[#042C89]" />
                <span>{selectedCamp?.category || "Holiday camp"} · {campName} · {campDates}</span>
            </div>

            {/* YOUR CAMP Card */}
            <div className="bg-white rounded-3xl border border-[#C9D3F0] overflow-hidden shadow-xs">
                {/* Header */}
                <div className="bg-[#042C89] text-white p-6 sm:p-7">
                    <span className="text-[11px] font-bold uppercase text-[#FFDE14] block">
                        YOUR CAMP
                    </span>
                    <h4 className="text-[18px] font-bold text-white leading-snug mt-4">
                        {campName} · {campDays}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[12px] text-[#C9D3F0] font-normal mt-1">
                        <Clock size={12} strokeWidth={3} />
                        <span>{campTime} · {selectedCamp?.totalDays || 4} days · {selectedCamp?.category || "Holiday Camp"}</span>
                    </div>
                </div>

                {/* Body */}
                <div className="p-6 sm:p-7 space-y-4 text-[13px]">
                    <div className="flex justify-between items-center">
                        <span className="text-[#797A88] font-medium">Child</span>
                        <span className={`font-bold ${selectedChildLabel ? 'text-[#042C89]' : 'text-[#797A88]'}`}>
                            {selectedChildLabel || (bookingStep > 1 ? 'Child selected' : 'Next step')}
                        </span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-[#797A88] font-medium">Group</span>
                        <span className={`font-bold ${selectedCamp?.selectedGroup || selectedChild ? 'text-[#042C89]' : 'text-[#797A88]'}`}>
                            {selectedCamp?.selectedGroup ? `${selectedCamp.selectedGroup.age} · ${selectedCamp.selectedGroup.label}` : (selectedCamp?.category || 'Camp Group')}
                        </span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-[#797A88] font-medium">Uniform</span>
                        <span className={`font-bold ${bookingStep >= 2 ? 'text-[#042C89]' : 'text-[#797A88]'}`}>
                            {bookingStep >= 2
                                ? uniformChoice === 'new'
                                    ? `Added (£${(uniformPrice || uniformProduct?.price || 15)}${uniformSize ? ` · ${uniformSize}` : ''})`
                                    : 'Has his own'
                                : 'Later step'}
                        </span>
                    </div>

                    {bookingStep === 3 && (
                        <div className="flex justify-between items-center pt-5 text-[14px] font-bold text-[#042C89]">
                            <span>Today</span>
                            <span>£{totalToday.toFixed(2)}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* WhatsApp Link */}
            <div>
                <a
                    href="https://wa.me/447700900123"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-[14px] font-bold text-[#042C89] hover:underline cursor-pointer pt-2"
                >
                    <img src="https://webstepdev.com/demo/syncoWebsiteImages/waitinglist/chat.png" className="w-5 h-5" alt="" />
                    <span>Questions? WhatsApp us</span>
                </a>
            </div>
        </div>
    );
};

export default BookingSidebar;
