import React from 'react';
import { DETAIL_CARD, formatDate } from '../helpers';

const DetailPaymentsTable = ({ paymentsList = [], planTitle, paymentMethod }) => {
  if (paymentsList.length === 0) return null;

  return (
    <div className={`${DETAIL_CARD} lg:pb-[60px]`}>
      <h2 className="text-[18px] font-poppins font-bold text-[#042C89] leading-snug">Payments</h2>
      <p className="text-[13px] text-[#797A88] font-medium mt-0.5 mb-5">
        {[paymentMethod, 'transactions'].filter(Boolean).join(' ')}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] table-fixed text-left">
          <colgroup>
            <col className="w-[24%]" />
            <col className="w-[42%]" />
            <col className="w-[18%]" />
            <col />
          </colgroup>
          <thead>
            <tr className="h-[38px] text-[12px] font-bold text-[#797A88]">
              <th className="pl-5 bg-[#F5F7FC] rounded-l-xl font-bold">Date</th>
              <th className="bg-[#F5F7FC] font-bold">Description</th>
              <th className="bg-[#F5F7FC] font-bold">Amount</th>
              <th className="bg-[#F5F7FC] rounded-r-xl font-bold">Status</th>
            </tr>
          </thead>
          <tbody>
            {paymentsList.map((row, idx) => {
              const dateStr = formatDate(row.chargeDate || row.dueDate || row.createdAt);
              const desc =
                row.description ||
                (row.paymentCategory === 'starter_pack'
                  ? 'Starter Pack Fee'
                  : row.paymentCategory === 'pro_rata'
                  ? 'Pro-rata session fee'
                  : row.paymentCategory === 'recurring'
                  ? planTitle || 'Monthly membership'
                  : 'Lesson Fee');

              const isPaid = /paid/i.test(row.paymentStatus || '');
              const isSubmitted = /submitted/i.test(row.paymentStatus || '');

              return (
                <tr
                  key={row.id || idx}
                  className={`h-[60px] ${
                    idx !== paymentsList.length - 1 ? 'border-b border-[#042C89]/10' : ''
                  }`}
                >
                  <td className="pl-5 text-[14px] font-bold text-[#042C89]">{dateStr}</td>
                  <td className="text-[14px] text-[#34353B] pr-2 truncate">{desc}</td>
                  <td className="text-[14px] font-bold text-[#042C89]">
                    £{Number(row.amount || row.price || 0).toFixed(2)}
                  </td>
                  <td>
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#DDF8EC] text-[#067A4B] text-[12px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                        Paid
                      </span>
                    ) : isSubmitted ? (
                      <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#FEF5E7] text-[#B45309] text-[12px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
                        Submitted
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#EEF1F6] text-[#4B5563] text-[12px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#797A88]" />
                        Scheduled
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DetailPaymentsTable;
