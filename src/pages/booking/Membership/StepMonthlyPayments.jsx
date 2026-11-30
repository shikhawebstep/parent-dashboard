import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, Check, Building2, AlertCircle } from 'lucide-react';
import Loader from '../../../components/Loader';

const YELLOW_SPLASH = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class/yellow.png';

export function StepMonthlyPayments({
  selectedPlan,
  selectedDate,
  childrenCount = 1,
  paymentBreakdown = null,
  parentData = {},
  paidTodayAmount = '',
  paymentProvider = '',
  onBack,
  onConfirm,
  isSubmitting = false,
  submitError = ''
}) {
  const normalizedProvider = String(paymentProvider || '').toLowerCase();
  const providerLabel =
    normalizedProvider.includes('access') || normalizedProvider === 'bank'
      ? 'Access PaySuite'
      : 'GoCardless';
  const defaultHolderName = [parentData?.firstName, parentData?.lastName].filter(Boolean).join(' ') || '';
  const [accountHolderName, setAccountHolderName] = useState(defaultHolderName);
  const [sortCode, setSortCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [authorise, setAuthorise] = useState(true);
  const [errors, setErrors] = useState({});

  const planDuration = selectedPlan?.duration || 0;
  const baseMonthlyPrice = Number(
    selectedPlan?.monthlyPrice ||
    (selectedPlan?.price && planDuration ? (selectedPlan.price / planDuration) : 0)
  );
  const totalMonthlyPrice = (baseMonthlyPrice * (childrenCount || 1)).toFixed(2);
  const nextDebitDate = paymentBreakdown?.nextMonthDirectDebit || 'NA';

  const sessionsCount = Number(paymentBreakdown?.sessionsLeft) || 0;
  const pricePerSession = Number(
    paymentBreakdown?.singlePerSession ||
    paymentBreakdown?.perSession ||
    (selectedPlan?.priceLesson ? Number(selectedPlan.priceLesson) : 0)
  );
  const proRataAmount =
    Number(paymentBreakdown?.proratedAmount || paymentBreakdown?.proRataAmount) ||
    Math.min(sessionsCount * pricePerSession * (childrenCount || 1), baseMonthlyPrice || Infinity);
  const startMonthName = paymentBreakdown?.monthName || selectedDate?.monthFull || '';

  // Format sort code XX-XX-XX
  const handleSortCodeChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 6);
    let formatted = raw;
    if (raw.length > 2 && raw.length <= 4) {
      formatted = `${raw.slice(0, 2)}-${raw.slice(2)}`;
    } else if (raw.length > 4) {
      formatted = `${raw.slice(0, 2)}-${raw.slice(2, 4)}-${raw.slice(4)}`;
    }
    setSortCode(formatted);
    if (errors.sortCode) {
      setErrors((prev) => ({ ...prev, sortCode: '' }));
    }
  };

  // Format 8-digit account number
  const handleAccountNumberChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 8);
    setAccountNumber(raw);
    if (errors.accountNumber) {
      setErrors((prev) => ({ ...prev, accountNumber: '' }));
    }
  };

  const handleHolderNameChange = (e) => {
    setAccountHolderName(e.target.value);
    if (errors.accountHolderName) {
      setErrors((prev) => ({ ...prev, accountHolderName: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!accountHolderName.trim()) {
      newErrors.accountHolderName = 'Please enter the account holder name';
    }
    const cleanSort = sortCode.replace(/\D/g, '');
    if (cleanSort.length !== 6) {
      newErrors.sortCode = 'Sort code must be 6 digits (e.g. 12-34-56)';
    }
    const cleanAccount = accountNumber.replace(/\D/g, '');
    if (cleanAccount.length !== 8) {
      newErrors.accountNumber = 'Account number must be exactly 8 digits';
    }
    if (!authorise) {
      newErrors.authorise = 'You must authorise direct debit payments to proceed';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (!validate()) return;

    if (onConfirm) {
      onConfirm({
        accountHolderName: accountHolderName.trim(),
        sortCode: sortCode.replace(/\D/g, ''),
        accountNumber: accountNumber.replace(/\D/g, ''),
        authorise
      });
    }
  };

  const inputBase =
    'w-full h-[52px] rounded-[14px] border px-5 text-[15px] sm:text-[16px] font-medium text-[#1E1E2E] placeholder-[#94A3B8] bg-white focus:outline-none focus:border-[#0B2A8A] transition-all';

  return (
    <div className="space-y-6 sm:space-y-7 animate-badge-fade-in">
      {/* Step Heading */}
      <div className="pb-2">
        <h1 className="text-[32px] sm:text-[36px] lg:text-[42px] font-bold text-[#042C89] leading-[1.05] recline">
          Last step: <br />
          <span className="relative text-[44px] sm:text-[50px] gasoek font-normal inline-block text-[#0DD180] mt-1">
            monthly payments.
            <img
              src={YELLOW_SPLASH}
              alt=""
              className="absolute -bottom-2 left-0 w-[98%] object-fill pointer-events-none"
            />
          </span>
        </h1>
        <p className="text-[#797A88] font-bold text-[14px] sm:text-[15px] mt-4 sm:mt-5">
          £{totalMonthlyPrice} on the 1st of each month, from {nextDebitDate}.
        </p>
      </div>

      {/* Green "Paid Today" confirmation banner */}
      <div className="bg-[#E8FAF2] border border-[#C2EED9] rounded-[20px] px-5 py-4 flex items-center gap-4">
        <div className="w-9 h-9 rounded-full bg-[#00D084] text-white flex items-center justify-center shrink-0">
          <Check className="w-5 h-5 stroke-[3]" />
        </div>
        <div className="min-w-0">
          <p className="font-extrabold text-[#08784A] text-[15px] sm:text-[16px] leading-snug">
            £{paidTodayAmount} paid today by card
          </p>
          <p className="text-[#08784A] text-[13px] sm:text-[14px] font-medium leading-snug truncate">
            Starter pack & delivery receipt sent to: {parentData?.email || 'NA'}
          </p>
        </div>
      </div>

      {/* Direct Debit Breakdown Card */}
      <div className="bg-white border border-[#CBD5E1] rounded-[20px] p-5 space-y-3 shadow-2xs">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#042C89]">
          Direct Debit Schedule
        </h3>

        {proRataAmount > 0 && (
          <div className="flex items-center justify-between text-[14px] sm:text-[15px]">
            <div>
              <span className="font-bold text-[#042C89] block">
                {sessionsCount} {sessionsCount === 1 ? 'session' : 'sessions'} left in {startMonthName || 'this month'} (Pro Rata)
              </span>
              <span className="text-xs text-[#64748B] block mt-0.5">
                Collected by Direct Debit within 3–5 working days
              </span>
            </div>
            <span className="font-bold text-[#042C89] text-[15px]">
              £{proRataAmount.toFixed(2)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-[14px] sm:text-[15px] pt-3 border-t border-[#F1F5F9]">
          <div>
            <span className="font-bold text-[#042C89] block">
              Monthly membership
            </span>
            <span className="text-xs text-[#64748B] block mt-0.5">
              Collected on the 1st of each month starting from {nextDebitDate}
            </span>
          </div>
          <span className="font-bold text-[#042C89] text-[15px]">
            £{totalMonthlyPrice}/mo
          </span>
        </div>
      </div>

      {/* Backend API Error Banner if any */}
      {submitError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-start gap-3 text-sm">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Unable to confirm membership</p>
            <p className="text-xs sm:text-sm mt-0.5">{submitError}</p>
          </div>
        </div>
      )}

      {/* Direct Debit Form */}
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        {/* Account holder name */}
        <div>
          <label className="block text-[14px] sm:text-[15px] font-bold text-[#042C89] mb-2">
            Account holder name
          </label>
          <input
            type="text"
            value={accountHolderName}
            onChange={handleHolderNameChange}
            placeholder={defaultHolderName || "Account holder name"}
            className={`${inputBase} ${
              errors.accountHolderName ? 'border-red-400 bg-red-50/20' : 'border-[#C9D3F0]'
            }`}
          />
          {errors.accountHolderName && (
            <p className="text-xs text-red-500 font-bold mt-1.5">{errors.accountHolderName}</p>
          )}
        </div>

        {/* Sort code + Account number Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {/* Sort code */}
          <div>
            <label className="block text-[14px] sm:text-[15px] font-bold text-[#042C89] mb-2">
              Sort code
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={sortCode}
                onChange={handleSortCodeChange}
                placeholder="12-34-56"
                className={`${inputBase} pr-12 tracking-wide ${
                  errors.sortCode ? 'border-red-400 bg-red-50/20' : 'border-[#C9D3F0]'
                }`}
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#797A88]">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            {errors.sortCode && (
              <p className="text-xs text-red-500 font-bold mt-1.5">{errors.sortCode}</p>
            )}
          </div>

          {/* Account number */}
          <div>
            <label className="block text-[14px] sm:text-[15px] font-bold text-[#042C89] mb-2">
              Account number
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={accountNumber}
                onChange={handleAccountNumberChange}
                placeholder="12345678"
                className={`${inputBase} pr-12 tracking-wide ${
                  errors.accountNumber ? 'border-red-400 bg-red-50/20' : 'border-[#C9D3F0]'
                }`}
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#797A88]">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            {errors.accountNumber && (
              <p className="text-xs text-red-500 font-bold mt-1.5">{errors.accountNumber}</p>
            )}
          </div>
        </div>

        {/* Authorisation Checkbox */}
        <div className="pt-2">
          <label className="flex items-center gap-3 cursor-pointer group select-none">
            <div className="relative flex items-center justify-center">
              <input
                type="checkbox"
                checked={authorise}
                onChange={(e) => setAuthorise(e.target.checked)}
                className="sr-only"
              />
              <div
                className={`w-5 h-5 rounded-[6px] border flex items-center justify-center transition-all ${
                  authorise
                    ? 'bg-[#00D084] border-[#00D084] text-white'
                    : 'bg-white border-[#C9D3F0] group-hover:border-[#94A3B8]'
                }`}
              >
                {authorise && <Check className="w-3.5 h-3.5 stroke-[3.5]" />}
              </div>
            </div>
            <span className="text-[14px] sm:text-[15px] text-[#1E1E2E] font-bold leading-snug">
              I’m the account holder and can authorise this
            </span>
          </label>
          {errors.authorise && (
            <p className="text-xs text-red-500 font-bold mt-1.5 pl-8">{errors.authorise}</p>
          )}
        </div>

        {/* Direct Debit Guarantee Info */}
        <div className="pt-3 pl-1">
          <div className="flex items-center gap-2.5 text-[#042C89]">
            <Building2 className="w-4 h-4 shrink-0" />
            <h4 className="text-[14px] sm:text-[15px] font-bold leading-tight">
              The Direct Debit Guarantee
            </h4>
          </div>
          <p className="text-[13px] sm:text-[14px] text-[#1E1E2E] mt-1.5 leading-snug">
            Your payments are protected by the Direct Debit Guarantee. Collected by {providerLabel}.
          </p>
        </div>

        {/* Footer Navigation */}
        <div className="pt-6 mt-2 border-t border-[#E2E4EC]">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBack}
              disabled={isSubmitting}
              className="flex items-center gap-2 text-[#002B9A] hover:underline font-bold text-[14px] sm:text-[15px] cursor-pointer disabled:opacity-50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#00D084] hover:bg-[#00b875] disabled:opacity-50 text-[#042C89] font-bold text-[14px] sm:text-[16px] w-[180px] sm:w-[260px] h-[46px] sm:h-[52px] rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              {isSubmitting ? (
                <>
                  <Loader inline size="w-4 h-4" />
                  <span>Confirming...</span>
                </>
              ) : (
                <>
                  <span>Confirm membership</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </>
              )}
            </button>
          </div>

          <p className="text-right text-[12px] sm:text-[13px] text-[#94A3B8] mt-3">
            Protected by the Direct Debit Guarantee
          </p>
        </div>
      </form>
    </div>
  );
}

export default StepMonthlyPayments;