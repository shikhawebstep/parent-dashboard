import React from "react";
import { Phone } from "lucide-react";

const UrgentSafetyCard = () => (
  <div className="bg-[#FFF2F2] rounded-3xl p-6 text-left border border-[#FFD5D5]">
    <h4 className="text-[15px] sm:text-[16px] font-bold text-[#E53E3E] leading-snug">
      Something urgent?
    </h4>
    <p className="text-[12.5px] sm:text-[13px] text-[#E53E3E] font-medium mt-1 mb-4">
      If it&apos;s about a child&apos;s safety, call us now.
    </p>
    <a
      href="tel:02072052723"
      className="w-full py-3 px-4 rounded-full bg-white border-2 border-[#042C89] text-[#042C89] hover:bg-[#F8FAFD] font-bold text-[13.5px] sm:text-[14px] inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-2xs"
    >
      <Phone size={15} strokeWidth={2.5} />
      <span>Call 020 7205 2723</span>
    </a>
  </div>
);

export default UrgentSafetyCard;
