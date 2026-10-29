import React from 'react';
import { Sun, Clock } from 'lucide-react';

const BookingSidebar = ({
    bookingStep = 1,
    selectedChild = 'Leo',
    uniformChoice = 'existing',
    totalToday = 79.0,
}) => (
    <div className="space-y-4">
        {/* Top Camp Pill */}
        <div className="inline-flex min-h-[42px] w-full items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-[#C9D3F0] text-[13px] font-bold text-[#042C89] shadow-xs">
            <Sun size={15} strokeWidth={4} className="text-[#042C89]" />
            <span>Easter camp · Wimbledon · 6–9 Apr</span>
        </div>

        {/* YOUR CAMP Card */}
        <div className="bg-white rounded-3xl border border-[#C9D3F0] overflow-hidden shadow-xs">
            {/* Header */}
            <div className="bg-[#042C89] text-white p-6 sm:p-7">
                <span className="text-[11px] font-bold uppercase  text-[#FFDE14] block">
                    YOUR CAMP
                </span>
                <h4 className="text-[18px] font-bold text-white leading-snug mt-4">
                    Wimbledon · Mon 6 – Thu 9 Apr
                </h4>
                <div className="flex items-center gap-1.5 text-[12px] text-[#C9D3F0] font-normal mt-1">
                    <Clock size={12} strokeWidth={3} />
                    <span>10am – 2pm · 4 days · Easter Skills Accelerator</span>
                </div>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-7 space-y-4 text-[13px]">
                <div className="flex justify-between items-center">
                    <span className="text-[#797A88] font-medium">Child</span>
                    <span className={`font-bold ${bookingStep > 1 ? 'text-[#042C89]' : 'text-[#797A88]'}`}>
                        {bookingStep > 1 ? `${selectedChild} Smith · age 5` : 'Next step'}
                    </span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-[#797A88] font-medium">Group</span>
                    <span className={`font-bold ${bookingStep > 1 ? 'text-[#042C89]' : 'text-[#797A88]'}`}>
                        {bookingStep > 1 ? '4–7 years · Mini Samba' : 'Next step'}
                    </span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-[#797A88] font-medium">Uniform</span>
                    <span className={`font-bold ${bookingStep >= 2 ? 'text-[#042C89]' : 'text-[#797A88]'}`}>
                        {bookingStep >= 2
                            ? uniformChoice === 'new'
                                ? 'Added (£15)'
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

export default BookingSidebar;
