import React from 'react';
import { DETAIL_CARD, formatDate } from '../helpers';

const AllPaymentsTab = ({ allPayments = [] }) => {
  return (
    <div className={DETAIL_CARD}>
      <h2 className="text-lg sm:text-[22px] font-poppins font-bold text-[#042C89] leading-snug">
        All Payments
      </h2>
      <p className="text-xs sm:text-[15px] text-[#797A88] font-medium mt-0.5 mb-3.5 sm:mb-5">
        History and upcoming payment transactions
      </p>

      {allPayments.length === 0 ? (
        <div className="py-8 sm:py-12 text-center">
          <p className="text-xs sm:text-sm text-[#797A88] font-medium">
            No payments recorded yet.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card / List View (sm:hidden) */}
          <div className="sm:hidden flex flex-col divide-y divide-[#042C89]/10">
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

              const studentPlan = [row.studentName, row.bookingTitle].filter(Boolean).join(' · ');
              const status = row.paymentStatus || 'Scheduled';
              const statusLower = status.toLowerCase();

              const statusBadgeStyle =
                statusLower === 'paid'
                  ? 'bg-green-100 text-green-700'
                  : statusLower === 'pending' || statusLower === 'submitted'
                    ? 'bg-yellow-100 text-yellow-700'
                    : statusLower === 'failed'
                      ? 'bg-red-100 text-red-700'
                      : statusLower === 'refunded'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-700';

              return (
                <div key={row.id || idx} className="py-3.5 first:pt-1 last:pb-1 flex flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-bold text-[#042C89] leading-tight truncate">
                        {desc}
                      </p>
                      {studentPlan && (
                        <p className="text-[11.5px] text-[#797A88] truncate font-medium mt-0.5">
                          {studentPlan}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[14px] font-bold text-[#042C89] leading-tight">
                        £{Number(row.amount || row.price || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11.5px] font-medium text-[#797A88]">{dateStr}</span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold capitalize ${statusBadgeStyle}`}
                    >
                      {status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop / Tablet Table View (hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto -mx-1 sm:mx-0">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-[44px] sm:h-[48px] text-[12px] sm:text-[14px] font-bold text-[#797A88]">
                  <th className="pl-4 sm:pl-5 bg-[#F5F7FC] rounded-l-xl font-bold whitespace-nowrap">Date</th>
                  <th className="px-3 bg-[#F5F7FC] font-bold">Description</th>
                  <th className="px-3 bg-[#F5F7FC] font-bold">Student / Plan</th>
                  <th className="px-3 bg-[#F5F7FC] font-bold whitespace-nowrap">Amount</th>
                  <th className="pr-4 sm:pr-5 bg-[#F5F7FC] rounded-r-xl font-bold whitespace-nowrap">Status</th>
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

                  const studentPlan = [row.studentName, row.bookingTitle].filter(Boolean).join(' · ');
                  const status = row.paymentStatus || 'Scheduled';
                  const statusLower = status.toLowerCase();

                  const statusBadgeStyle =
                    statusLower === 'paid'
                      ? 'bg-green-100 text-green-700'
                      : statusLower === 'pending' || statusLower === 'submitted'
                        ? 'bg-yellow-100 text-yellow-700'
                        : statusLower === 'failed'
                          ? 'bg-red-100 text-red-700'
                          : statusLower === 'refunded'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-700';

                  return (
                    <tr
                      key={row.id || idx}
                      className={`h-[54px] sm:h-[60px] ${
                        idx !== allPayments.length - 1 ? 'border-b border-[#042C89]/10' : ''
                      }`}
                    >
                      <td className="pl-4 sm:pl-5 text-[13px] sm:text-[14px] font-bold text-[#042C89] whitespace-nowrap">
                        {dateStr}
                      </td>
                      <td className="px-3 text-[13px] sm:text-[14px] text-[#34353B] font-medium max-w-[200px] truncate">
                        {desc}
                      </td>
                      <td className="px-3 text-[12px] sm:text-[13px] text-[#797A88] font-medium max-w-[200px] truncate">
                        {studentPlan || '—'}
                      </td>
                      <td className="px-3 text-[13px] sm:text-[14px] font-bold text-[#042C89] whitespace-nowrap">
                        £{Number(row.amount || row.price || 0).toFixed(2)}
                      </td>
                      <td className="pr-4 sm:pr-5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-semibold capitalize ${statusBadgeStyle}`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default AllPaymentsTab;