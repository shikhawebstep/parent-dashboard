import React from 'react';
import { useProfile } from '../../../context/ProfileContext';
import { showSuccess } from '../../../../utils/swalHelper';

const BookedCampDetails = ({ selectedChild, selectedCamp }) => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = (typeof selectedChild === 'string' && selectedChild) || student?.studentFirstName || student?.firstName || '';
    const campVenue = selectedCamp?.name || 'NA';
    const campDays = selectedCamp?.days || '-';

    return (
    <div>
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#D9DEEF] shadow-[0_2px_12px_rgba(0,0,0,0.04)] space-y-5">
            <div className="flex items-start gap-4 sm:gap-5">
                {/* Date Box */}
                <div className="w-[66px] h-[74px] sm:w-[70px] sm:h-[78px] rounded-2xl bg-[#FFDE14] text-[#042C89] flex flex-col items-center justify-center shrink-0">
                    <span className="block text-[11px] font-sans font-extrabold uppercase tracking-wider leading-none">
                        MON
                    </span>
                    <span className="block text-[32px] sm:text-[34px] font-gasoek font-normal leading-none my-1">
                        6
                    </span>
                    <span className="block text-[11px] font-sans font-extrabold uppercase tracking-wider leading-none">
                        APR
                    </span>
                </div>

                <div className="space-y-1 min-w-0">
                    <span className="inline-block px-3 py-0.5 rounded-full bg-[#E8FAF2] text-[#08784A] text-[11px] font-bold">
                        4-day camp
                    </span>
                    <h3 className="text-[17px] sm:text-[18px] font-bold text-[#042C89] leading-snug">
                        Easter Skills Accelerator
                    </h3>
                    <p className="text-xs text-[#797A88] font-medium">
                        {campVenue} · {campDays}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#042C89] pt-0.5">
                        <img
                            src="/Samba-connect-images/icon-clock-time-cyan.png"
                            alt="Time"
                            className="w-3.5 h-3.5 object-contain shrink-0"
                        />
                        <span>{childName ? `${childName} · ` : ''}Mini Samba · 10:00am – 2:00pm</span>
                    </div>
                </div>
            </div>

            {/* Calendar & Directions Actions */}
            <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                    type="button"
                    onClick={() => showSuccess('Calendar', 'Camp dates added to your calendar!')}
                    className="h-11 rounded-full bg-[#E8F4FC] hover:bg-[#d8ecf9] text-[#042C89] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                    <img
                        src="/Samba-connect-images/icon-calendar-navy.png"
                        alt="Calendar"
                        className="w-4 h-4 object-contain shrink-0"
                    />
                    <span>Add to calendar</span>
                </button>
                <a
                    href={selectedCamp?.mapQuery ? `https://maps.google.com/?q=${selectedCamp.mapQuery}` : (selectedCamp?.address ? `https://maps.google.com/?q=${encodeURIComponent(selectedCamp.address)}` : "#")}
                    target="_blank"
                    rel="noreferrer"
                    className="h-11 rounded-full bg-[#E8F4FC] hover:bg-[#d8ecf9] text-[#042C89] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                    <img
                        src="/Samba-connect-images/icon-directions-sign-navy.png"
                        alt="Directions"
                        className="w-4 h-4 object-contain shrink-0"
                    />
                    <span>Directions</span>
                </a>
            </div>
        </div>

        {/* Below-card Receipt Note */}
        <p className="text-xs sm:text-[13px] font-bold text-[#08784A] mt-4">
            £79.00 paid · £20 camp credit used · receipt emailed
        </p>
    </div>
    );
};

export default BookedCampDetails;
