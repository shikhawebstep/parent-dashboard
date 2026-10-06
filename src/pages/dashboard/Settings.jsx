import React, { useState } from "react";
import ProfileSettings from "../../components/settings/ProfileSettings";
import NotificationSettings from "../../components/settings/NotificationSettings";
import SecuritySettings from "../../components/settings/SecuritySettings";

const tabs = [
    { id: "profile", name: "Profile Settings" },
    // { id: "notifications", name: "Notifications" },
    // { id: "security", name: "Security" },
];

const Settings = () => {
    const [activeTab, setActiveTab] = useState("profile");

    const renderContent = () => {
        switch (activeTab) {
            case "profile":
                return <ProfileSettings />;
            case "notifications":
                return <NotificationSettings />;
            case "security":
                return <SecuritySettings />;
            default:
                return <ProfileSettings />;
        }
    };

    return (
        <div className="lg:p-6 md:p-4 p-3 relative">
            {/* Header section could be added here if needed, but Layout usually handles it */}

            <div className="flex lg:w-max items-center overflow-x-auto bg-white p-1.5 sm:p-2 gap-1 rounded-[12px] lg:rounded-[14px] mb-4 sm:mb-6">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-max relative whitespace-nowrap md:px-6 px-3.5 2xl:text-[18px] lg:text-[16px] text-[13.5px] sm:text-[15px] font-semibold md:py-3 py-2 rounded-[10px] sm:rounded-[14px] transition-all ${activeTab === tab.id
                                ? "bg-[#042C89] shadow-lg text-white"
                                : "text-[#717073] hover:text-[#282829] hover:bg-gray-50"
                            }`}
                    >
                        {tab.name}
                    </button>
                ))}
            </div>

            <div className="bg-white p-4 sm:p-6 lg:p-10 rounded-[20px] sm:rounded-[28px] border border-[#E2E1E5] shadow-sm">
                {renderContent()}
            </div>
        </div>
    );
};

export default Settings;
