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
  const durationMatch = (planTitle || '').match(/\d+/);
  const durationText = durationMatch ? `${durationMatch[0]} months` : '12 months';
  const mobileStatusSubtitle = [status || 'Active', durationText, childName].filter(Boolean).join(' · ');

  return (
    <div className="bg-[#042C89] rounded-[24px] p-3.5 sm:p-4 text-white">
      {/* Green status box */}
      {status && (
        <div className="relative overflow-hidden rounded-[16px] bg-[#10D184] p-3 sm:px-6 h-auto sm:h-20 flex flex-col justify-center text-[#042C89]">
          <div className="hidden sm:block absolute top-[26px] -right-[115px] w-[244px] h-[244px] rounded-full bg-[#0AAE6B] pointer-events-none" />
          <div className="relative z-10">
            <p className="text-[11px] sm:text-[16px] font-bold leading-tight">Plan status</p>
            <p className="text-[11px] font-bold sm:hidden">{mobileStatusSubtitle}</p>
            <p className="hidden sm:block text-[14px] font-bold capitalize">{status}</p>
          </div>
        </div>
      )}

      <div className="px-1.5 sm:px-5">
        {/* Account holder (Desktop only) */}
        {accountHolderName && (
          <div className="hidden sm:flex items-center gap-3 mt-6">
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

        {/* Mobile 2-column details grid */}
        <div className="sm:hidden grid grid-cols-2 gap-x-4 gap-y-2.5 mt-3.5 mb-2.5">
          {venueName && (
            <div>
              <span className="text-[10px] font-semibold text-[#C9D3F0] block mb-0.5">Venue</span>
              <span className="text-[11.5px] font-bold text-white block">
                {[venueName, classDay].filter(Boolean).join(' · ')}
              </span>
            </div>
          )}

          {monthlyPrice !== undefined && monthlyPrice !== null && (
            <div>
              <span className="text-[10px] font-semibold text-[#C9D3F0] block mb-0.5">Monthly price</span>
              <span className="text-[11.5px] font-bold text-white block">
                £{Number(monthlyPrice).toFixed(2)}
              </span>
            </div>
          )}

          {nextPaymentDate && (
            <div>
              <span className="text-[10px] font-semibold text-[#C9D3F0] block mb-0.5">Next payment</span>
              <span className="text-[11.5px] font-bold text-white block">{nextPaymentDate}</span>
            </div>
          )}

          {directDebitRef && (
            <div>
              <span className="text-[10px] font-semibold text-[#C9D3F0] block mb-0.5">Direct Debit ref</span>
              <span className="text-[11.5px] font-bold text-white block truncate">{directDebitRef}</span>
            </div>
          )}
        </div>

        {/* Desktop vertical details list */}
        <div className="hidden sm:block mt-5">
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
        </div>

        {/* Progress bar */}
        {progress && (
          <div className="py-1.5 sm:py-2.5">
            <span className="hidden sm:block text-[13px] font-semibold text-[#C9D3F0] mb-[0.5px]">Progress</span>
            <div className="flex items-center justify-between text-[10px] sm:text-[16px] font-bold text-white">
              <span>{progress}</span>
              {progressPercentage !== undefined && (
                <span className="text-[10px] sm:text-[13px] text-[#C9D3F0] font-bold">{progressPercentage}%</span>
              )}
            </div>
            {progressPercentage !== undefined && (
              <div className="w-full h-1 sm:h-[8px] bg-white/20 rounded-full overflow-hidden mt-1 sm:mt-1.5">
                <div
                  className="h-full bg-[#00D084] rounded-full"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Email button */}
        <button
          onClick={() => showSuccess('Support', 'Opening support email...')}
          className="mt-3.5 sm:mt-7 w-full h-10 border-[1.5px] border-[#0DD180] sm:h-[52px] rounded-full bg-white text-[#0A7A4B] hover:bg-gray-50 font-bold text-[12px] sm:text-[14px] flex items-center justify-center gap-1.5 sm:gap-2 transition cursor-pointer"
        >
          <Mail size={12} className="stroke-[3]" />
          <span>Questions? Email us</span>
        </button>
      </div>
    </div>
  );
};

export default PlanStatusCard;
