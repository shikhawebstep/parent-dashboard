import React, { useState } from 'react';
import { X, Lock, Loader2, AlertCircle } from 'lucide-react';

export function OfferPaymentModal({
  isOpen,
  onClose,
  amount = 0,
  packageName = '',
  sessionsCount = 0,
  isBirthday = false,
  payment,
  setPayment,
  modalError = '',
  submitting = false,
  onSubmit,
  formatCardNumber,
  formatExpiryMmYy,
}) {
  const [applePayNotice, setApplePayNotice] = useState('');
  const [localErrors, setLocalErrors] = useState({});

  // Simple validation: sirf length check, koi Luhn / expiry-date check nahi
  const handleSubmit = (e) => {
    e.preventDefault();

    const cardDigits = (payment.cardNumber || '').replace(/\D/g, '');
    const expiryDigits = (payment.expiryDate || '').replace(/\D/g, '');
    const cvc = payment.securityCode || '';

    const errs = {};
    if (cardDigits.length < 13 || cardDigits.length > 19) {
      errs['pay.cardNumber'] = 'Enter your card number';
    }
    if (expiryDigits.length !== 4) {
      errs['pay.expiryDate'] = 'Enter expiry as MM / YY';
    }
    if (cvc.length < 3) {
      errs['pay.securityCode'] = 'Enter your CVC';
    }

    setLocalErrors(errs);
    if (Object.keys(errs).length > 0) return;

    onSubmit?.(e);
  };

  if (!isOpen) return null;

  const inputStyle = (err) =>
    `w-full h-[54px] px-4 rounded-[14px] border text-[13.5px] font-medium text-[#0E1530] placeholder:text-[#94A3B8] outline-none transition bg-white ${
      err ? 'border-red-500 bg-red-50/40' : 'border-[#C9D3F0] focus:border-[#042C89]'
    }`;

  const subtitleText = [
    packageName
      ? `${packageName} ${isBirthday ? 'birthday party' : 'one to one'}`
      : isBirthday
      ? 'Birthday party'
      : 'One to one',
    sessionsCount ? `${sessionsCount} sessions` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-payment-modal-title"
    >
      <div
        className="absolute inset-0"
        onClick={() => !submitting && onClose?.()}
      />

      <div className="relative bg-white w-full sm:max-w-[440px] rounded-t-[26px] rounded-b-none sm:rounded-[24px] shadow-2xl border border-[#E6EAF3] p-5 pb-7 sm:p-7 my-0 sm:my-6 animate-fadeIn z-10">
        {/* Mobile drag handle */}
        <div className="w-10 h-1 rounded-full bg-[#DCE5F3] mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3
              id="offer-payment-modal-title"
              className="text-[20px] sm:text-[24px] font-bold text-[#042C89] leading-tight"
            >
              Pay £{Number(amount || 0).toFixed(2)}
            </h3>
            <p className="text-[14px] text-[#797A88] mt-0.5">{subtitleText}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close payment modal"
            className="w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] flex items-center justify-center text-[#042C89] cursor-pointer disabled:opacity-50 shrink-0 transition"
          >
            <X size={15} strokeWidth={2.5} />
          </button>
        </div>

        {/* Apple Pay Button */}
        <button
          type="button"
          onClick={() =>
            setApplePayNotice(
              'Apple Pay is available on supported Safari devices — please pay by card below.'
            )
          }
          disabled={submitting}
          className="w-full h-[58px] bg-black hover:bg-neutral-900 text-white rounded-full font-bold text-[17px] flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 fill-current mb-0.5" viewBox="0 0 170 170">
            <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.66-7.74-11.89-14.1-6.19-9.35-11.08-20.08-14.67-32.22-3.59-12.14-5.39-23.77-5.39-34.9 0-14.28 3.55-26.31 10.66-36.08 7.1-9.77 16.27-14.76 27.5-14.98 5.48 0 11.23 1.41 17.25 4.23 6.02 2.83 10.16 4.3 12.42 4.43 1.95 0 6.22-1.54 12.8-4.63 6.58-3.08 12.56-4.47 17.94-4.17 13.9.76 24.87 5.67 32.92 14.74-12.18 7.39-18.17 17.51-17.96 30.34.22 10.22 4.13 18.77 11.75 25.64 7.61 6.87 16.65 10.74 27.12 11.61-2.4 7.18-5.32 14.13-8.74 20.84zM119.22 33.09c0-7.39 2.65-14.48 7.96-21.28 5.3-6.8 11.89-11.06 19.76-12.79.76 1.74 1.14 3.49 1.14 5.23 0 7.39-2.73 14.7-8.19 21.93-5.46 7.23-12.18 11.45-20.16 12.67-.11-1.74-.51-3.66-.51-5.76z" />
          </svg>
          <span>Pay</span>
        </button>

        {/* Divider */}
        <div className="relative my-4 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#E6EAF3]" />
          </div>
          <span className="relative bg-white px-3 text-[12px] text-[#797A88] font-semibold">
            or pay by card
          </span>
        </div>

        {applePayNotice && (
          <div className="mb-3 rounded-xl bg-[#EEF5FF] border border-[#C9D3F0] px-3.5 py-2 text-[12px] text-[#042C89] font-medium">
            {applePayNotice}
          </div>
        )}

        {modalError && (
          <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-[12.5px] text-red-700 flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{modalError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[14px] font-semibold text-[#042C89] mb-1.5">
              Card number
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={payment.cardNumber}
              onChange={(e) =>
                setPayment((p) => ({ ...p, cardNumber: formatCardNumber(e.target.value) }))
              }
              className={inputStyle(localErrors['pay.cardNumber'])}
              placeholder="1234 1234 1234 1234"
            />
            {localErrors['pay.cardNumber'] && (
              <p className="text-red-500 text-[11px] mt-1">{localErrors['pay.cardNumber']}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[14px] font-semibold text-[#042C89] mb-1.5">
                Expiry
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={payment.expiryDate}
                onChange={(e) =>
                  setPayment((p) => ({ ...p, expiryDate: formatExpiryMmYy(e.target.value) }))
                }
                className={inputStyle(localErrors['pay.expiryDate'])}
                placeholder="MM / YY"
              />
              {localErrors['pay.expiryDate'] && (
                <p className="text-red-500 text-[11px] mt-1">{localErrors['pay.expiryDate']}</p>
              )}
            </div>
            <div>
              <label className="block text-[14px] font-semibold text-[#042C89] mb-1.5">
                CVC
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={payment.securityCode}
                onChange={(e) =>
                  setPayment((p) => ({
                    ...p,
                    securityCode: e.target.value.replace(/\D/g, '').slice(0, 4),
                  }))
                }
                className={inputStyle(localErrors['pay.securityCode'])}
                placeholder="123"
              />
              {localErrors['pay.securityCode'] && (
                <p className="text-red-500 text-[11px] mt-1">{localErrors['pay.securityCode']}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[60px] rounded-full bg-[#0DD180] hover:bg-[#0bbb71] disabled:opacity-60 text-[#042C89] font-bold text-[17px] inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-xs mt-1"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Lock size={14} />}
            <span>
              {submitting
                ? 'Processing payment...'
                : `Pay £${Number(amount || 0).toFixed(2)}`}
            </span>
          </button>

          <p className="text-center text-[12px] text-[#94A3B8] flex items-center justify-center gap-1.5 pt-0.5">
            <Lock className="w-3 h-3 text-[#94A3B8]" />
            <span>Secured by Stripe</span>
          </p>
        </form>
      </div>
    </div>
  );
}