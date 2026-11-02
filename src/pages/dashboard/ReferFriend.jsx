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

    const tabs = ['Refer a friend', 'Your referrals', 'Points & rewards'];

    const heading = {
        'Refer a friend': { line1: 'Refer a friend,', line2: 'get a free month.' },
        'Your referrals': { line1: 'Your', line2: 'referrals.' },
        'Points & rewards': { line1: 'Points and', line2: 'rewards.' },
    }[activeTab];

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
            {/* Heading */}
            <div className="pt-8 pb-5">
                <h1 className="text-[30px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-[1]">
                    {heading.line1}
                    <br />
                    <span className="highlight-line text-[38px] sm:text-[42px] font-gasoek font-normal text-[#00D084] mt-1">
                        {heading.line2}
                    </span>
                </h1>
            </div>

            {/* Tabs (segmented pill container) */}
            <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-white border border-[#042C89]/10 max-w-full overflow-x-auto">
                {tabs.map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-5 py-2 rounded-full text-[13px] min-h-[44px] sm:text-[15px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                            activeTab === tab
                                ? 'bg-[#042C89] text-white'
                                : 'bg-transparent text-[#042C89] hover:bg-gray-50'
                        }`}
                    >
                        {tab}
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