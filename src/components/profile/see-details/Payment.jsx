// components/Payment.jsx

import React from 'react'
import Loader from '../../Loader';

const Section = ({ title, children }) => (
  <div className="bg-white rounded-[20px] sm:rounded-[30px] p-3.5 sm:p-5 mb-3.5 sm:mb-4">
    <h2 className="text-[18px] sm:text-[24px] font-semibold text-[#282829] mb-3 sm:mb-4">{title}</h2>
    {children}
  </div>
)

const Payment = ({ booking, details, loading }) => {

  if (loading) {
    return (
      <Loader />
    );
  }
  if (!details) {
    return (
      <div className="p-4 sm:p-6 text-center bg-white rounded-[20px] sm:rounded-[30px]">
        <p className="text-[#3c3c3d] font-medium">No details available.</p>
      </div>
    )
  }

  const { venue, paymentPlan, status, createdAt, id } = details;

  const payments = details?.payments?.length > 0
    ? details.payments
    : details?.payment
      ? [details.payment]
      : []

  const firstPayment = payments[1] || {};


  const detailss = [
    { label: 'Status', value: firstPayment?.payment_status ?? firstPayment?.paymentStatus ?? '-' },
    { label: 'ID', value: firstPayment?.stripe_payment_intent_id ?? firstPayment?.stripePaymentIntentId ?? firstPayment?.gatewayResponse?.Id ?? '-' },
    { label: 'Created', value: firstPayment?.createdAt ? new Date(firstPayment?.createdAt).toLocaleDateString('en-GB') : '-' },
    { label: 'Address', value: firstPayment?.billingAddress || '-' },
    { label: 'Email', value: firstPayment?.email ?? '-' },
  ]

  const subscription = {
    plan: paymentPlan?.title ?? '-',
    price: paymentPlan ? `${paymentPlan.price} GBP` : '-',
  }


  return (
    <div className="min-h-screen">

      {/* Details */}
      <Section title="Details">
        {detailss.map((item, i) => (
          <div
            key={item.label}
            className={`flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-0 py-2.5 sm:py-4 text-sm ${i < detailss.length - 1 ? 'border-b border-[#042C89]/10' : ''}`}
          >
            <span className="text-[#717073] text-[13px] sm:text-[16px] font-semibold sm:w-32 shrink-0">{item.label}</span>
            <span className="text-[#282829] text-[13.5px] sm:text-[16px] font-semibold capitalize sm:text-right break-all">{item.value}</span>
          </div>
        ))}
      </Section>

      {/* Subscription */}
      {details.serviceType === "weekly class membership" && (
        <Section title="Subscription">
          <div className="flex justify-between items-center gap-3">
            <span className="text-[#282829] text-[13.5px] sm:text-[16px] font-semibold">{subscription.plan}</span>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[#282829] text-[13.5px] sm:text-[16px] font-semibold">{subscription.price}</span>
            </div>
          </div>
        </Section>
      )}

      {/* Payments */}
      <div className="bg-white rounded-[20px] sm:rounded-[30px] py-3.5 sm:py-5 mb-4">
        <h2 className="text-[18px] sm:text-[24px] font-semibold text-[#282829] mb-3 sm:mb-4 px-3.5 sm:px-5">Payments</h2>

        {/* Mobile card view */}
        <div className="block sm:hidden px-3.5 divide-y divide-[#042C89]/5">
          {payments?.map((p, idx) => {
            const amount = p.price ?? p.amount ?? '-';
            const status = p.paymentStatus ?? p.payment_status ?? '-';
            const chargeDateRaw = p?.chargeDate ?? p?.createdAt ?? p?.paymentDate ?? p?.payment_date;
            const chargeDate = chargeDateRaw ? new Date(chargeDateRaw).toLocaleDateString('en-GB') : '-';
            const isPaid = /paid/i.test(status);
            const isFailed = /failed/i.test(status);
            const desc =
              p.description ||
              (p.paymentCategory === 'starter_pack'
                ? 'Starter Pack Fee'
                : p.paymentCategory === 'pro_rata'
                ? 'Oct sessions + starter pack'
                : p.paymentCategory === 'recurring'
                ? 'Monthly membership'
                : 'Monthly membership');

            return (
              <div key={p.id || idx} className="py-2.5 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <p className="text-[11.5px] font-bold text-[#042C89] truncate">{desc}</p>
                  <p className="text-[9.5px] text-[#797A88] mt-0.5">{chargeDate}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11.5px] font-bold text-[#042C89]">
                    £{typeof amount === 'number' || !isNaN(Number(amount)) ? Number(amount).toFixed(2) : amount}
                  </p>
                  <p
                    className={`text-[9.5px] font-bold mt-0.5 capitalize ${
                      isPaid ? 'text-[#00A870]' : isFailed ? 'text-[#E5383B]' : 'text-[#797A88]'
                    }`}
                  >
                    {status}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop table view */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm table-fixed">
            <thead>
              <tr className="bg-[#F5F5F5]">
                {['Status', 'Source', 'Charge', 'Paid out', 'Amount'].map((col) => (
                  <th key={col} className="text-left text-[16px] font-semibold text-gray-500 px-5 py-3">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments?.map((p) => {
                const amount = p.price ?? p.amount ?? '-'
                const status = p.paymentStatus ?? p.payment_status ?? '-'
                const chargeDateRaw = p?.chargeDate ?? p?.createdAt ?? p?.paymentDate ?? p?.payment_date
                const chargeDate = chargeDateRaw ? new Date(chargeDateRaw).toLocaleDateString('en-GB') : '-'
                const dueDateRaw = p?.dueDate ?? (p?.paymentStatus === 'paid' ? (p?.chargeDate ?? p?.createdAt) : null)
                const dueDate = dueDateRaw ? new Date(dueDateRaw).toLocaleDateString('en-GB') : '-'
                const paymentType = p.paymentType ?? (p.stripePaymentIntentId ? 'stripe' : '-')
                const failed = status === 'failed'
                const isPending = status === 'pending' || status === 'pending_submission'

                return (
                  <tr key={p.id} className="border-t border-[#042C89]/10">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${failed ? 'bg-red-500' : isPending ? 'bg-yellow-400' : 'bg-green-500'}`} />
                        <span className="text-[16px] font-semibold text-[#282829] capitalize">
                          {status || '-'}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[16px] font-semibold text-gray-500 capitalize">
                      {paymentType}
                    </td>
                    <td className="px-5 py-3 text-[16px] font-semibold text-gray-800">{chargeDate}</td>
                    <td className="px-5 py-3 text-[16px] font-semibold text-gray-800">
                      {dueDate}
                    </td>
                    <td className="px-5 py-3 text-[16px] font-semibold text-gray-800">
                      {amount} {p.currency}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}

export default Payment