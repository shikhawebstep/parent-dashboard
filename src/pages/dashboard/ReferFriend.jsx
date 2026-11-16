import React, { useState, useEffect } from 'react';
import ReferFriendTab from '../../components/referral/ReferFriendTab';
import YourReferralsTab from '../../components/referral/YourReferralsTab';
import LoyaltyClubTab from '../../components/referral/LoyaltyClubTab';
import { useProfile } from '../../context/ProfileContext';

const ReferFriend = () => {
    const [activeTab, setActiveTab] = useState('Refer a friend');
    const { fetchProfileData } = useProfile();

    useEffect(() => {
        fetchProfileData();
    }, []);

    const tabs = [
        { id: 'Refer a friend', label: 'Refer a friend', mobileLabel: 'Refer' },
        { id: 'Your referrals', label: 'Your referrals', mobileLabel: 'Referrals' },
        { id: 'Points & rewards', label: 'Points & rewards', mobileLabel: 'Points' },
    ];

    const heading = {
        'Refer a friend': { line1: 'Refer a friend,', line2: 'get a free month.' },
        'Your referrals': { line1: 'Your', line2: 'referrals.' },
        'Points & rewards': { line1: 'Points and', line2: 'rewards.' },
    }[activeTab];

    return (
        <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
            {/* Heading */}
            <div className="pt-2 sm:pt-8 pb-5">
                <h1 className="text-[28px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-[1]">
                    {heading.line1}
                    <br />
                    <span className="highlight-line text-[34px] sm:text-[42px] font-gasoek font-normal text-[#00D084] mt-1">
                        {heading.line2}
                    </span>
                </h1>
            </div>

            {/* Tabs (segmented pill container) */}
            <div className="w-full sm:w-auto inline-flex  items-center gap-1 p-1 sm:p-1.5 rounded-full bg-[#EAF0F9] sm:bg-white sm:border sm:border-[#042C89]/10">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-1 sm:flex-none px-3.5 sm:px-5 py-2 rounded-full text-[12px] min-h-[44px] sm:text-[15px] font-bold transition-all cursor-pointer text-center ${
                            activeTab === tab.id
                                ? 'bg-[#042C89] text-white shadow-xs'
                                : 'bg-transparent text-[#042C89] hover:bg-gray-50/50'
                        }`}
                    >
                        <span className="sm:hidden">{tab.mobileLabel}</span>
                        <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div>
                {activeTab === 'Refer a friend' && <ReferFriendTab />}
                {activeTab === 'Your referrals' && <YourReferralsTab />}
                {activeTab === 'Points & rewards' && <LoyaltyClubTab />}
            </div>
        </div>
    );
};

export default ReferFriend;