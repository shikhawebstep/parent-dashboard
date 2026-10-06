import React, { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Loader from "../../components/Loader";
import ParentProfile from "../../components/profile/ParentProfile";
import StudentProfile from "../../components/profile/StudentProfile";
import Skills from "../../components/profile/Skills";
import Feedback from "../../components/profile/Feedback";
import ServiceHistory from "../../components/profile/ServiceHistory";
import { useProfile } from "../../context/ProfileContext";
const tabs = [
  { name: "Parent Profile", component: <ParentProfile /> },
  { name: "Child's Profile", component: <StudentProfile /> },
  { name: "Service History", component: <ServiceHistory /> },
  { name: "Feedback", component: <Feedback /> },
  { name: "Skills tracker", component: <Skills /> },
];

const AccountInformation = () => {

  const { fetchProfileData, loading, } = useProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || tabs[0].name;

  useEffect(() => {
    fetchProfileData();
  }, []);


  if (loading) {
    return <Loader />
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 relative">

      <div className="flex lg:w-max items-center overflow-x-auto bg-white p-1.5 sm:p-2 gap-1 rounded-[12px] sm:rounded-[14px] shadow-sm">

        {tabs.map((tab) => (
          <button
            key={tab.name}
            onClick={() => setSearchParams({ tab: tab.name })}
            className={`w-max relative flex-1 whitespace-nowrap px-3 sm:px-3.5 md:px-4 2xl:text-[18px] lg:text-[16px] text-[13.5px] sm:text-[15px] font-semibold py-2 sm:py-2.5 md:py-3 rounded-[10px] sm:rounded-[12px] transition-all ${activeTab === tab.name
              ? "bg-[#042C89] shadow text-white "
              : "text-[#282829] hover:text-[#282829]"
              }`}
          >
            {tab.name}

          </button>
        ))}
      </div>

      <div className="mt-3.5 sm:mt-5 lg:mt-6">
        {tabs.find((tab) => tab.name === activeTab)?.component}
      </div>
    </div>
  );
};

export default AccountInformation;