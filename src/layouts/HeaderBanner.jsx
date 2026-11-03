import React from 'react';

const HeaderBanner = () => {
    const parentData = JSON.parse(localStorage.getItem("parentData") || "null");
    const firstName = parentData?.firstName || "NA";

    return (
        <>
            <h5 className="text-[15px] sm:text-[18px] font-medium text-[#282829]">Hi {firstName}!</h5>
            <h4 className="text-[20px] sm:text-[24px] font-semibold text-[#282829]">Account Information</h4>
        </>
    );
};

export default HeaderBanner;
