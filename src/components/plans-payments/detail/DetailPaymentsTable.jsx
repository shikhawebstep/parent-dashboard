import React from 'react';
import { DETAIL_CARD, formatDate } from '../helpers';

const DetailPaymentsTable = ({ paymentsList = [], planTitle, paymentMethod }) => {
  if (paymentsList.length === 0) return null;

  return (
    <div className={`${DETAIL_CARD} lg:pb-[60px]`}>
      <h2 className="text-[13px] sm:text-[18px] font-poppins font-bold text-[#042C89] leading-snug">Payments</h2>
      <p className="text-[9.5px] sm:text-[13px] text-[#797A88] font-normal mt-0.5 mb-2.5 sm:mb-5">
        <span className="sm:hidden">Direct Debit on the 1st of each month</span>
        <span className="hidden sm:inline">{[paymentMethod, 'transactions'].filter(Boolean).join(' ')}</span>
      </p>

      {/* Mobile list view */}
      <div className="sm:hidden flex flex-col divide-y divide-[#042C89]/5">
        {paymentsList.map((row, idx) => {
          const dateStr = formatDate(row.chargeDate || row.dueDate || row.createdAt);
          const desc =
            row.description ||
            (row.paymentCategory === 'starter_pack'
              ? 'Starter Pack Fee'
              : row.paymentCategory === 'pro_rata'
                ? 'Oct sessions + starter pack'
                : row.paymentCategory === 'recurring'
                  ? 'Monthly membership'
                  : planTitle || 'Monthly membership');

          const isPaid = /paid/i.test(row.paymentStatus || '');
          const isSubmitted = /submitted/i.test(row.paymentStatus || '');
          const statusText = isPaid ? 'Paid' : isSubmitted ? 'Scheduled' : (row.paymentStatus || 'Scheduled');

          return (
            <div key={row.id || idx} className="py-2 flex items-center justify-between">
              <div className="min-w-0 pr-2">
                <p className="text-[11.5px] font-bold text-[#042C89] truncate">{desc}</p>
                <p className="text-[9.5px] text-[#797A88] mt-0.5">{dateStr}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11.5px] font-bold text-[#042C89]">
                  £{Number(row.amount || row.price || 0).toFixed(2)}
                </p>
                <p className={`text-[9.5px] font-bold mt-0.5 ${isPaid ? 'text-[#00A870]' : 'text-[#797A88]'}`}>
                  {statusText}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table view */}
      <div className="hidden sm:block overflow-x-auto -mx-1 sm:mx-0">
        <table className="w-full text-left">
          <colgroup>
            <col className="w-[26%]" />
            <col className="w-[40%]" />
            <col className="w-[18%]" />
            <col className="w-[16%]" />
          </colgroup>
          <thead>
            <tr className="h-[40px] text-[12px] font-bold text-[#797A88]">
              <th className="pl-4 sm:pl-5 bg-[#F5F7FC] rounded-l-xl font-bold whitespace-nowrap">Date</th>
              <th className="px-2 bg-[#F5F7FC] font-bold">Description</th>
              <th className="px-2 bg-[#F5F7FC] font-bold whitespace-nowrap">Amount</th>
              <th className="pr-4 sm:pr-5 bg-[#F5F7FC] rounded-r-xl font-bold whitespace-nowrap">Status</th>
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
                      ? planTitle || '-'
                      : 'Lesson Fee');

              const isPaid = /paid/i.test(row.paymentStatus || '');
              const isSubmitted = /submitted/i.test(row.paymentStatus || '');

              return (
                <tr
                  key={row.id || idx}
                  className={`h-[54px] sm:h-[60px] ${idx !== paymentsList.length - 1 ? 'border-b border-[#042C89]/10' : ''
                    }`}
                >
                  <td className="pl-4 sm:pl-5 text-[13px] sm:text-[14px] font-bold text-[#042C89] whitespace-nowrap">{dateStr}</td>
                  <td className="px-2 text-[13px] sm:text-[14px] text-[#34353B] pr-2 truncate">{desc}</td>
                  <td className="px-2 text-[13px] sm:text-[14px] font-bold text-[#042C89] whitespace-nowrap">
                    £{Number(row.amount || row.price || 0).toFixed(2)}
                  </td>
                  <td className="pr-4 sm:pr-5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-semibold
      ${row.paymentStatus?.toLowerCase() === "paid"
                          ? "bg-green-100 text-green-700"
                          : row.paymentStatus?.toLowerCase() === "pending" || row.paymentStatus?.toLowerCase() === "submitted"
                            ? "bg-yellow-100 text-yellow-700"
                            : row.paymentStatus?.toLowerCase() === "failed"
                              ? "bg-red-100 text-red-700"
                              : row.paymentStatus?.toLowerCase() === "refunded"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-700"
                        }`}
                    >
                      {row.paymentStatus}
                    </span>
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
