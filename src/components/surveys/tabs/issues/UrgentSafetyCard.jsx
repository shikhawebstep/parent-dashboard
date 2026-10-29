import React from "react";
import { Phone } from "lucide-react";

const UrgentSafetyCard = () => (
  <div className="bg-[#FDECEC] rounded-3xl p-6 text-left space-y-1">
    <h4 className="text-sm font-bold text-[#C62828]">Something urgent?</h4>
    <p className="text-xs text-[#C62828] font-medium pb-3">
      If it&apos;s about a child&apos;s safety, call us now.
    </p>
    <a
      href="tel:02072052723"
      className="w-full py-2.5 px-4 rounded-full bg-white border border-[#042C89] text-[#042C89] hover:bg-[#F8FAFD] font-bold text-xs inline-flex items-center justify-center gap-2 transition"
    >
      <Phone size={13} strokeWidth={2.5} />
      <span>Call 020 7205 2723</span>
    </a>
  </div>
);

export default UrgentSafetyCard;
