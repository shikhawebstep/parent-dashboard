import React from 'react';
import { DETAIL_CARD, formatDate } from '../helpers';

const AllPaymentsTab = ({ allPayments = [] }) => {
  return (
    <div className={DETAIL_CARD}>
      <h2 className="text-[18px] font-poppins font-bold text-[#042C89] leading-snug">All Payments</h2>
      <p className="text-[13px] text-[#797A88] font-medium mt-0.5 mb-5">
        History and upcoming payment transactions
      </p>

      {allPayments.length === 0 ? (
        <p className="text-xs text-[#797A88] font-medium py-8 text-center">
          No payments recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] table-fixed text-left">
            <colgroup>
              <col className="w-[18%]" />
              <col className="w-[34%]" />
              <col className="w-[24%]" />
              <col className="w-[12%]" />
              <col />
            </colgroup>
            <thead>
              <tr className="h-[38px] text-[12px] font-bold text-[#797A88]">
                <th className="pl-5 bg-[#F5F7FC] rounded-l-xl font-bold">Date</th>
                <th className="bg-[#F5F7FC] font-bold">Description</th>
                <th className="bg-[#F5F7FC] font-bold">Student / Plan</th>
                <th className="bg-[#F5F7FC] font-bold">Amount</th>
                <th className="bg-[#F5F7FC] rounded-r-xl font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {allPayments.map((row, idx) => {
                const dateStr = formatDate(row.chargeDate || row.dueDate || row.createdAt);
                const desc =
                  row.description ||
                  (row.paymentCategory === 'starter_pack'
                    ? 'Starter Pack Fee'
                    : row.paymentCategory === 'pro_rata'
                    ? 'Pro-rata session fee'
                    : row.paymentCategory === 'recurring'
                    ? 'Monthly membership'
                    : 'Payment');

                const isPaid = /paid/i.test(row.paymentStatus || '');
                const isSubmitted = /submitted/i.test(row.paymentStatus || '');

                return (
                  <tr
                    key={row.id || idx}
                    className={`h-[60px] ${
                      idx !== allPayments.length - 1 ? 'border-b border-[#042C89]/10' : ''
                    }`}
                  >
                    <td className="pl-5 text-[14px] font-bold text-[#042C89]">{dateStr}</td>
                    <td className="text-[14px] text-[#34353B] pr-2 truncate">{desc}</td>
                    <td className="text-[13px] text-[#797A88] truncate font-medium">
                      {[row.studentName, row.bookingTitle].filter(Boolean).join(' · ')}
                    </td>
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
      )}
    </div>
  );
};

export default AllPaymentsTab;
