import React from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin, Shirt } from 'lucide-react';

const SIZES = [
    { id: 'S', label: 'S', age: '4–5 yrs' },
    { id: 'M', label: 'M', age: '6–7 yrs' },
    { id: 'L', label: 'L', age: '8–9 yrs' },
    { id: 'XL', label: 'XL', age: '10–12 yrs' },
    { id: 'XXL', label: 'XXL', age: '13–14 yrs' },
];

const StepUniform = ({
    uniformChoice = 'existing',
    setUniformChoice,
    uniformSize = 'M',
    setUniformSize,
    deliveryAddress = {},
    setDeliveryAddress,
    selectedChild = '',
    onContinue,
    onBack,
}) => {
    const isNew = uniformChoice === 'new';
    const isExisting = uniformChoice === 'existing';
    const childName = (typeof selectedChild === 'string' && selectedChild) || selectedChild?.firstName || '';

    const handleAddressChange = (field, value) => {
        if (setDeliveryAddress) {
            setDeliveryAddress((prev) => ({
                ...(prev || {}),
                [field]: value,
            }));
        }
    };

    return (
        <div className="pt-10">
            {/* Heading */}
            <div>
                <h1 className="text-[34px] sm:text-[40px] font-recline font-bold text-[#042C89] leading-[0.6] block">
                    {childName ? `${childName}'s camp` : 'Camp'}
                </h1>
                <div className="text-[38px] sm:text-[44px] font-gasoek font-normal text-[#00D084] highlight-line leading-none block mt-1">
                    uniform.
                </div>
                <p className="text-[13px] sm:text-[16px] text-[#797A88] font-bold mt-5 mb-6">
                    Every camper plays in Samba kit.
                </p>
            </div>

            {/* Options */}
            <div className="space-y-3.5">
                {/* Option 1: Buy new kit */}
                <div
                    onClick={() => setUniformChoice('new')}
                    className={`p-4 sm:p-5 rounded-[24px] transition-all cursor-pointer flex items-center justify-between ${
                        isNew
                            ? 'bg-[#EBF7FD] border-2 border-[#042C89]'
                            : 'bg-white border border-[#D9DEEF] hover:border-[#B8C1DE]'
                    }`}
                >
                    <div className="flex items-center min-w-0">
                        {/* Uniform image box */}
                        <div className="w-[72px] h-[88px] rounded-xl bg-[#F6F8FC] flex items-center justify-center p-1.5 shrink-0">
                            <img
                                src="/Samba-connect-images/samba-uniform.png"
                                alt="Samba uniform"
                                className="h-full w-auto object-contain"
                            />
                        </div>

                        <div className="ml-4 min-w-0">
                            <span className="bg-[#FFDE14] text-[#042C89] text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-block mb-3">
                                Compulsory
                            </span>
                            <h4 className="text-[19px] font-bold text-[#042C89] leading-tight">
                                Add the Samba uniform
                            </h4>
                            <p className="text-[14px] text-[#797A88] font-normal mt-0.5">
                                Shirt, shorts + socks
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-end justify-between self-stretch shrink-0 pl-3">
                        <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                isNew
                                    ? 'bg-[#042C89] text-white'
                                    : 'border-2 border-[#D0D9EC] bg-transparent'
                            }`}
                        >
                            {isNew && <Check size={14} strokeWidth={3} />}
                        </div>

                        <div className="text-right mt-3">
                            <div className="text-[34px] font-gasoek font-normal text-[#042C89] leading-none">
                                £15
                            </div>
                            <div className="text-[14px] font-bold text-[#797A88] line-through mt-0.5">
                                £32.99
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sub-section: Size Selector & Delivery Address (Shown when "Add the Samba uniform" is selected) */}
                {isNew && (
                    <div className="bg-white rounded-[24px] border border-[#042C89]/15 p-5 sm:p-6 space-y-6 animate-fadeIn">
                        {/* Size Selection */}
                        <div>
                            <div className="flex items-center gap-2 mb-1.5">
                                <Shirt size={16} className="text-[#042C89]" />
                                <h5 className="text-[15px] font-bold text-[#042C89]">
                                    Select uniform size
                                </h5>
                                <span className="text-[11px] font-bold text-[#00A368] bg-[#E6FAF2] px-2 py-0.5 rounded-full">
                                    Required
                                </span>
                            </div>
                            <p className="text-[12px] text-[#797A88] mb-3">
                                Choose the best fit for {childName || 'your child'}:
                            </p>

                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                                {SIZES.map((s) => {
                                    const isSelected = uniformSize === s.id;
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => setUniformSize && setUniformSize(s.id)}
                                            className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                                                isSelected
                                                    ? 'bg-[#042C89] border-[#042C89] text-white shadow-xs'
                                                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#042C89] hover:border-[#042C89]/40'
                                            }`}
                                        >
                                            <div className="text-[17px] font-gasoek leading-tight">
                                                {s.label}
                                            </div>
                                            <div
                                                className={`text-[11px] font-medium mt-0.5 ${
                                                    isSelected ? 'text-white/80' : 'text-[#797A88]'
                                                }`}
                                            >
                                                {s.age}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Delivery Address */}
                        <div className="pt-4 border-t border-[#E4E9F4]">
                            <div className="flex items-center gap-2 mb-1.5">
                                <MapPin size={16} className="text-[#042C89]" />
                                <h5 className="text-[15px] font-bold text-[#042C89]">
                                    Uniform delivery address
                                </h5>
                            </div>
                            <p className="text-[12px] text-[#797A88] mb-4">
                                We&apos;ll post the kit directly to your door before camp starts.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                        Building / Flat No.
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. 14B or Flat 2"
                                        value={deliveryAddress?.buildingNumber || ''}
                                        onChange={(e) => handleAddressChange('buildingNumber', e.target.value)}
                                        className="w-full h-11 px-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                        Street Address
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. High Street"
                                        value={deliveryAddress?.street || ''}
                                        onChange={(e) => handleAddressChange('street', e.target.value)}
                                        className="w-full h-11 px-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                        Town / City
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. London"
                                        value={deliveryAddress?.city || ''}
                                        onChange={(e) => handleAddressChange('city', e.target.value)}
                                        className="w-full h-11 px-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                        Postcode
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. SW19 1NX"
                                        value={deliveryAddress?.postcode || ''}
                                        onChange={(e) => handleAddressChange('postcode', e.target.value)}
                                        className="w-full h-11 px-3.5 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition uppercase"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Option 2: Already have kit */}
                <div
                    onClick={() => setUniformChoice('existing')}
                    className={`p-4 sm:p-6 rounded-[24px] sm:px-8 transition-all cursor-pointer flex items-center justify-between ${
                        isExisting
                            ? 'bg-[#EBF7FD] border-2 border-[#042C89]'
                            : 'bg-white border border-[#D9DEEF] hover:border-[#B8C1DE]'
                    }`}
                >
                    <div className="flex gap-4 items-center min-w-0">
                        <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs">
                            <Check size={16} strokeWidth={3} className="text-[#042C89]" />
                        </div>
                        <div className="ml-4 min-w-0">
                            <h4 className="text-[17px] font-bold text-[#042C89] leading-tight">
                                I already have a Samba uniform
                            </h4>
                            <p className="text-[13px] text-[#797A88] font-medium mt-0.5">
                                {childName ? `${childName} wears their own kit to camp` : 'Campers wear their own kit to camp'}
                            </p>
                        </div>
                    </div>

                    <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            isExisting
                                ? 'bg-[#042C89] text-white'
                                : 'border-2 border-[#D0D9EC] bg-transparent'
                        }`}
                    >
                        {isExisting && <Check size={14} strokeWidth={3} />}
                    </div>
                </div>
            </div>

            {/* Membership Perk Banner */}
            <div className="bg-[#E7FAF2] rounded-2xl px-4 py-3.5 flex items-center gap-3 mt-5">
                <div className="w-6 h-6 rounded-full bg-[#00A368] text-white flex items-center justify-center shrink-0">
                    <Check size={14} strokeWidth={3} className="text-white" />
                </div>
                <div className="text-[13px] font-bold text-[#067A4B] leading-snug">
                    <div>{childName ? `${childName} got their Samba kit with their membership,` : 'Samba kit included with membership,'}</div>
                    <div className="font-normal">so we&apos;ve selected this for you.</div>
                </div>
            </div>

            {/* Footer actions */}
            <div className="border-t border-[#E4E9F4] pt-7 mt-5 flex items-center justify-between gap-4">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#042C89] hover:underline cursor-pointer"
                >
                    <ArrowLeft size={16} strokeWidth={2.5} />
                    <span>Back</span>
                </button>

                <button
                    type="button"
                    onClick={onContinue}
                    className="w-[280px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[15px] font-bold transition-all shadow-xs cursor-pointer"
                >
                    <span>Continue</span>
                    <ArrowRight size={16} strokeWidth={2.5} />
                </button>
            </div>
        </div>
    );
};

export default StepUniform;
