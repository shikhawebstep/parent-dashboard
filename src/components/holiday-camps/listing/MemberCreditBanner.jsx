import React from 'react';
import ImageIcon from '../../common/ImageIcon';
import { useProfile } from '../../../context/ProfileContext';

const MemberCreditBanner = () => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = student?.studentFirstName || student?.firstName || 'Leo';

    return (
        <div className="rounded-2xl sm:rounded-3xl bg-[#E7FAF2]  px-5 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 sm:gap-4">
                <div className="w-10 h-10 rounded-full bg-[#00D084] flex items-center justify-center shrink-0 text-white shadow-xs">
                    <ImageIcon name="icon-gift-white" className="stroke-[3]" size={20} />
                </div>
                <div>
                    <h3 className="text-[14px] sm:text-[16px] font-bold text-[#067A4B] leading-tight">
                        {childName} has £20 camp credit
                    </h3>
                    <p className="text-[13px] text-[#067A4B] font-normal mt-0.5">
                        12-month member perk · used at checkout
                    </p>
                </div>
            </div>
            <span className="text-[13px] font-bold text-[#067A4B] text-right shrink-0">
                Members&apos; first pick ends Thu 10am
            </span>
        </div>
    );
};

export default MemberCreditBanner;
