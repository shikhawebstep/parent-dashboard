import React from 'react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import ImageIcon from '../../common/ImageIcon';
import { useProfile } from '../../../context/ProfileContext';

const MemberCreditBanner = ({ variant = 'credit', childName: propChildName }) => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = propChildName || student?.studentFirstName || student?.firstName || 'Leo';

    if (variant === 'promo') {
        return (
            <div className="rounded-2xl sm:rounded-3xl bg-[#F0F6FD] border border-[#D5E5F8] px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3 sm:gap-4">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#042C89]/10 flex items-center justify-center shrink-0 text-[#042C89]">
                    <Info size={16} className="stroke-[2.5]" />
                </div>
                <div className="text-[12px] sm:text-[14px] text-[#042C89] font-medium leading-snug">
                    <span>12-month members get £20 camp credit and first pick. </span>
                    <Link to="/plans-and-payments" className="font-bold underline text-[#042C89]">
                        See plans.
                    </Link>
                </div>
            </div>
        );
    }

    if (variant === 'bottom-credit') {
        return (
            <div className="rounded-2xl sm:rounded-3xl bg-[#E7FAF2] px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3 sm:gap-4">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#00D084] flex items-center justify-center shrink-0 text-white shadow-xs">
                    <ImageIcon name="icon-gift-white" className="stroke-[3]" size={18} />
                </div>
                <div>
                    <h3 className="text-[12px] sm:text-[16px] font-bold text-[#067A4B] leading-tight">
                        {childName} has £20 camp credit
                    </h3>
                    <p className="text-[11px] sm:text-[13px] text-[#067A4B] font-normal mt-0.5">
                        Applies at checkout on your next camp
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-2xl sm:rounded-3xl bg-[#E7FAF2] px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#00D084] flex items-center justify-center shrink-0 text-white shadow-xs">
                    <ImageIcon name="icon-gift-white" className="stroke-[3]" size={18} />
                </div>
                <div>
                    <h3 className="text-[12px] sm:text-[16px] font-bold text-[#067A4B] leading-tight">
                        {childName} has £20 camp credit
                    </h3>
                    <p className="text-[11px] sm:text-[13px] text-[#067A4B] font-normal mt-0.5">
                        <span className="sm:hidden">12-month perk · added at checkout</span>
                        <span className="hidden sm:inline">12-month member perk · used at checkout</span>
                    </p>
                </div>
            </div>
            <span className="hidden sm:inline text-[13px] font-bold text-[#067A4B] text-right shrink-0">
                Members&apos; first pick ends Thu 10am
            </span>
        </div>
    );
};

export default MemberCreditBanner;
