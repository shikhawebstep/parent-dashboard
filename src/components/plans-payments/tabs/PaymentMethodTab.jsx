import React from 'react';
import { CreditCard, CheckCircle2 } from 'lucide-react';

const PaymentMethodTab = ({ directDebitBooking, profile }) => {
  return (
    <div className="space-y-6">
      {directDebitBooking ? (
        <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#042C89]/10 max-w-2xl">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#00D084]/15 text-[#00A870] flex items-center justify-center shrink-0">
              <CreditCard size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#042C89]">Direct Debit Mandate</h3>
              <p className="text-xs sm:text-[13px] text-[#797A88]">Managed via GoCardless</p>
            </div>
            <span className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DDF8EC] text-[#067A4B] text-xs font-bold">
              <CheckCircle2 size={13} />
              Active
            </span>
          </div>

          <div className="space-y-3.5 border-t border-b border-[#042C89]/10 py-5 text-xs sm:text-sm">
            <div className="flex justify-between items-center">
              <span className="text-[#797A88] font-medium">Payment Provider</span>
              <span className="font-bold text-[#042C89]">GoCardless Direct Debit</span>
            </div>
            {(directDebitBooking.plan?.directDebitRef ||
              directDebitBooking.payments?.find((p) => p.goCardlessMandateId)?.goCardlessMandateId) && (
              <div className="flex justify-between items-center">
                <span className="text-[#797A88] font-medium">Mandate Reference</span>
                <span className="font-bold text-[#042C89] truncate max-w-[220px]">
                  {directDebitBooking.plan?.directDebitRef ||
                    directDebitBooking.payments?.find((p) => p.goCardlessMandateId)?.goCardlessMandateId}
                </span>
              </div>
            )}
            {(directDebitBooking.payments?.[0]?.firstName || profile?.firstName) && (
              <div className="flex justify-between items-center">
                <span className="text-[#797A88] font-medium">Account Holder</span>
                <span className="font-bold text-[#042C89]">
                  {[
                    directDebitBooking.payments?.[0]?.firstName || profile?.firstName,
                    directDebitBooking.payments?.[0]?.lastName || profile?.lastName,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                </span>
              </div>
            )}
          </div>

          <p className="text-xs text-[#797A88] mt-4">
            Direct Debit payments are covered by the Direct Debit Guarantee. Recurring payments are automatically processed on scheduled dates.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-[28px] p-8 border border-[#042C89]/10 text-center max-w-lg">
          <CreditCard size={32} className="text-[#797A88] mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#042C89] mb-1">No payment method on file</h3>
          <p className="text-xs text-[#797A88]">
            Payment details will appear here once an active Direct Debit mandate is created.
          </p>
        </div>
      )}
    </div>
  );
};

export default PaymentMethodTab;
