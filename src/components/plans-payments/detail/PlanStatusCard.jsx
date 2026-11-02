import React from 'react';
import { Mail } from 'lucide-react';
import { showSuccess } from '../../../../utils/swalHelper';

const PlanStatusCard = ({
  status,
  accountHolderName,
  accountHolderRelation,
  accountInitial,
  venueName,
  classDay,
  planTitle,
  childName,
  monthlyPrice,
  nextPaymentDate,
  directDebitRef,
  progress,
  progressPercentage,
}) => {
  return (
    <div className="bg-[#042C89] rounded-[24px] p-4 text-white">
      {/* Green status box */}
      {status && (
        <div className="relative overflow-hidden rounded-[20px] bg-[#10D184] h-20 px-6 flex flex-col justify-center text-[#042C89]">
          <div className="absolute top-[26px] -right-[115px] w-[244px] h-[244px] rounded-full bg-[#0AAE6B] pointer-events-none" />
          <div className="relative z-10">
            <p className="text-[16px] font-bold leading-tight">Plan status</p>
            <p className="text-[14px] font-bold capitalize">{status}</p>
          </div>
        </div>
      )}

      <div className="px-5">
        {/* Account holder */}
        {accountHolderName && (
          <div className="flex items-center gap-3 mt-6">
            <div className="w-14 h-14 rounded-full bg-[#0A9BDC] text-white text-xl font-bold flex items-center justify-center shrink-0">
              {accountInitial}
            </div>
            <div>
              <p className="text-[16px] font-bold text-white leading-tight">Account holder</p>
              <p className="text-[13px] text-[#C9D3F0] mt-0.5">
                {[accountHolderName, accountHolderRelation].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
        )}

        {/* Details list */}
        <div className="mt-5">
          {venueName && (
            <div className="py-2.5 border-b border-white/15">
              <span className="text-[13px] font-semibold text-[#C9D3F0] block mb-0.5">Venue</span>
              <span className="text-[16px] font-bold text-white block">
                {[venueName, classDay].filter(Boolean).join(' · ')}
              </span>
            </div>
          )}

          {planTitle && (
            <div className="py-2.5 border-b border-white/15">
              <span className="text-[13px] font-semibold text-[#C9D3F0] block mb-0.5">Plan</span>
              <span className="text-[16px] font-bold text-white block">
                {[planTitle, childName].filter(Boolean).join(' · ')}
              </span>
            </div>
          )}

          {monthlyPrice !== undefined && monthlyPrice !== null && (
            <div className="py-2.5 border-b border-white/15">
              <span className="text-[13px] font-semibold text-[#C9D3F0] block mb-0.5">Monthly price</span>
              <span className="text-[16px] font-bold text-white block">
                £{Number(monthlyPrice).toFixed(2)}
              </span>
            </div>
          )}

          {nextPaymentDate && (
            <div className="py-2.5 border-b border-white/15">
              <span className="text-[13px] font-semibold text-[#C9D3F0] block mb-0.5">Next payment</span>
              <span className="text-[16px] font-bold text-white block">{nextPaymentDate}</span>
            </div>
          )}

          {directDebitRef && (
            <div className="py-2.5 border-b border-white/15">
              <span className="text-[13px] font-semibold text-[#C9D3F0] block mb-0.5">Direct Debit ref</span>
              <span className="text-[16px] font-bold text-white block truncate">{directDebitRef}</span>
            </div>
          )}

          {progress && (
            <div className="py-2.5">
              <span className="text-[13px] font-semibold text-[#C9D3F0] mb-[0.5px] block">Progress</span>
              <div className="flex items-center justify-between text-[16px] font-bold text-white">
                <span>{progress}</span>
                {progressPercentage !== undefined && (
                  <span className="text-[13px] text-[#C9D3F0] font-bold">{progressPercentage}%</span>
                )}
              </div>
              {progressPercentage !== undefined && (
                <div className="w-full h-[8px] bg-white/20 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-[#00D084] rounded-full"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Email button */}
        <button
          onClick={() => showSuccess('Support', 'Opening support email...')}
          className="mt-7 -mx-1.5 w-[calc(100%+12px)] h-[52px] rounded-full bg-white border-2 border-[#00D084] text-[#0A7A4B] hover:bg-gray-50 font-bold text-[14px] flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Mail size={12} className="stroke-[3]" />
          <span>Questions? Email us</span>
        </button>
      </div>
    </div>
  );
};

export default PlanStatusCard;
