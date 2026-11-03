import React from 'react';
import ImageIcon from '../../common/ImageIcon';
import { useProfile } from '../../../context/ProfileContext';

const MemberCreditBanner = () => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = student?.studentFirstName || student?.firstName || '';

    return (
        <div className="rounded-3xl bg-[#E8F8F0] border border-[#CDEFDD] px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-[#00D084] flex items-center justify-center shrink-0">
                    <ImageIcon name="icon-gift-white" size={22} />
                </div>
                <div>
                    <h3 className="text-[16px] font-bold text-[#08784A]">
                        {childName ? `${childName} has £20 camp credit` : 'You have £20 camp credit'}
                    </h3>
                    <p className="text-[13px] text-[#08784A] font-normal">
                        12-month member perk · used at checkout
                    </p>
                </div>
            </div>
            <span className="hidden sm:block text-[12px] font-bold text-[#08784A] text-right">
                Members&apos; first pick ends Thu 10am
            </span>
        </div>
    );
};

export default MemberCreditBanner;
