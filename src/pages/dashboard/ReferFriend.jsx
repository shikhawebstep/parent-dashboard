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
    const tabs = ['Refer a friend', 'Your referrals', 'Loyalty Club'];

    return (
        <div className="2xl:p-8 md:p-6 p-3 sm:p-4 space-y-5 sm:space-y-8 min-h-screen xl:bg-[#F9F9F9] animate-fadeIn">
            {/* Tabs */}
            <div className="flex items-center overflow-x-auto bg-white gap-1 md:w-max w-full p-1.5 sm:p-2.5 rounded-[12px] sm:rounded-[14px]">
                {tabs.map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`sm:px-6 px-3 py-1.5 sm:py-2 rounded-[10px] sm:rounded-[14px] whitespace-nowrap md:text-[18px] text-[13.5px] sm:text-[16px] font-semibold transition-all ${activeTab === tab
                            ? 'bg-[#042C89] text-white shadow-md'
                            : 'text-[#717073] hover:text-[#042C89] hover:bg-gray-50'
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
                {activeTab === 'Loyalty Club' && <LoyaltyClubTab />}
            </div>
        </div>
    );
};

export default ReferFriend;
