import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin, Shirt, Search, Loader2 } from 'lucide-react';
import { getAddressesByPostcode } from '../../../../commom/getAddressesByPostcode';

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

    const [postcodeInput, setPostcodeInput] = useState(deliveryAddress?.postcode || '');
    const [addressLine, setAddressLine] = useState(deliveryAddress?.street || deliveryAddress?.line1 || '');
    const [cityLine, setCityLine] = useState(deliveryAddress?.city || '');
    const [buildingNumber, setBuildingNumber] = useState(deliveryAddress?.buildingNumber || '');
    const [addressLoading, setAddressLoading] = useState(false);
    const [addressError, setAddressError] = useState('');
    const [addressList, setAddressList] = useState([]);
    const [showAddressDropdown, setShowAddressDropdown] = useState(false);
    const [isEditingAddress, setIsEditingAddress] = useState(false);

    const handleAddressChange = (field, value) => {
        if (field === 'postcode') setPostcodeInput(value);
        if (field === 'street' || field === 'line1') setAddressLine(value);
        if (field === 'city') setCityLine(value);
        if (field === 'buildingNumber') setBuildingNumber(value);

        if (setDeliveryAddress) {
            setDeliveryAddress((prev) => ({
                ...(prev || {}),
                [field]: value,
            }));
        }
    };

    const handleFindAddress = async () => {
        const clean = (postcodeInput || '').trim();
        if (!clean) {
            setAddressError('Please enter a postcode');
            return;
        }
        setAddressLoading(true);
        setAddressError('');
        setShowAddressDropdown(false);
        try {
            const res = await getAddressesByPostcode(clean);
            if (res?.success && Array.isArray(res.addresses) && res.addresses.length > 0) {
                setAddressList(res.addresses);
                setShowAddressDropdown(true);
                setIsEditingAddress(false);
            } else {
                setAddressError(res?.message || 'No addresses found for this postcode.');
                setShowAddressDropdown(false);
                setIsEditingAddress(true);
            }
        } catch (err) {
            setAddressError(err?.message || 'Could not fetch addresses for this postcode.');
            setShowAddressDropdown(false);
            setIsEditingAddress(true);
        } finally {
            setAddressLoading(false);
        }
    };

    const handleSelectAddress = (addr) => {
        const street = addr.line1 || addr.address || '';
        const city = addr.city || '';
        const code = addr.postcode || postcodeInput;
        const bNo = addr.buildingNumber || '';
        setAddressLine(street);
        setCityLine(city);
        setPostcodeInput(code);
        setBuildingNumber(bNo);
        if (setDeliveryAddress) {
            setDeliveryAddress({
                buildingNumber: bNo,
                street,
                line1: street,
                city,
                postcode: code,
                country: 'GB'
            });
        }
        setShowAddressDropdown(false);
        setIsEditingAddress(false);
    };

    const handleSaveManualAddress = (e) => {
        if (e) e.preventDefault();
        if (setDeliveryAddress) {
            setDeliveryAddress({
                buildingNumber,
                street: addressLine,
                line1: addressLine,
                city: cityLine,
                postcode: postcodeInput,
                country: 'GB'
            });
        }
        setIsEditingAddress(false);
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
                        <div className="pt-4 border-t border-[#E4E9F4] space-y-3.5">
                            <div className="flex items-center gap-2 mb-1">
                                <MapPin size={16} className="text-[#042C89]" />
                                <h5 className="text-[15px] font-bold text-[#042C89]">
                                    Uniform delivery address
                                </h5>
                            </div>
                            <p className="text-[12px] text-[#797A88]">
                                We&apos;ll post the kit directly to your door before camp starts.
                            </p>

                            {/* Search Location by Postcode (Weekly Class style) */}
                            <div className="space-y-2">
                                <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide">
                                    Search address by postcode
                                </label>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <MapPin className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            type="text"
                                            value={postcodeInput}
                                            onChange={(e) => {
                                                setPostcodeInput(e.target.value.toUpperCase());
                                                setAddressError('');
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleFindAddress();
                                                }
                                            }}
                                            placeholder="e.g. SW19 1NX"
                                            className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] uppercase outline-none focus:border-[#042C89] focus:bg-white transition"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleFindAddress}
                                        disabled={addressLoading || !postcodeInput.trim()}
                                        className="h-11 px-5 rounded-xl bg-[#042C89] hover:bg-[#032066] disabled:opacity-50 text-white font-bold text-xs sm:text-[13px] flex items-center gap-1.5 transition cursor-pointer shrink-0"
                                    >
                                        {addressLoading ? (
                                            <>
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                <span>Searching...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Search className="w-3.5 h-3.5" />
                                                <span>Find address</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Address dropdown */}
                            {showAddressDropdown && addressList.length > 0 && (
                                <div className="bg-white rounded-2xl border border-[#CBD5E1] p-3 shadow-md space-y-2 animate-fadeIn">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-bold text-[#042C89]">
                                            Select your address ({addressList.length} found):
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowAddressDropdown(false);
                                                setIsEditingAddress(true);
                                            }}
                                            className="text-xs text-[#00A6E3] hover:underline font-bold cursor-pointer"
                                        >
                                            Enter manually
                                        </button>
                                    </div>
                                    <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
                                        {addressList.map((addr, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => handleSelectAddress(addr)}
                                                className="w-full text-left px-3 py-2.5 hover:bg-[#EBF7FD] transition-colors text-xs font-medium text-[#1E1E2E] flex items-center justify-between group cursor-pointer"
                                            >
                                                <span className="truncate">{addr.address || `${addr.line1}, ${addr.city}`}</span>
                                                <span className="text-[#00A6E3] font-bold opacity-0 group-hover:opacity-100 text-xs shrink-0 ml-2">
                                                    Select
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Address error */}
                            {addressError && (
                                <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 text-xs font-semibold flex items-center justify-between gap-2">
                                    <span>{addressError}</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAddressError('');
                                            setIsEditingAddress(true);
                                        }}
                                        className="text-xs underline font-bold hover:text-red-800 shrink-0 cursor-pointer"
                                    >
                                        Enter manually
                                    </button>
                                </div>
                            )}

                            {/* Confirmed / Selected Address display */}
                            {(addressLine || deliveryAddress?.street || deliveryAddress?.line1) && !isEditingAddress && !showAddressDropdown && (
                                <div className="bg-[#F8FAFC] rounded-xl p-3.5 border border-[#D9DEEF] flex items-center justify-between gap-3 text-xs">
                                    <div>
                                        <span className="font-bold text-[#042C89] block">Selected delivery address:</span>
                                        <p className="text-[#34353B] font-medium mt-0.5">
                                            {[deliveryAddress?.buildingNumber || buildingNumber, deliveryAddress?.street || addressLine, deliveryAddress?.city || cityLine, deliveryAddress?.postcode || postcodeInput].filter(Boolean).join(', ')}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditingAddress(true)}
                                        className="text-xs font-bold text-[#00A6E3] hover:underline cursor-pointer shrink-0"
                                    >
                                        Edit
                                    </button>
                                </div>
                            )}

                            {/* Manual address entry form (editable or fallback) */}
                            {isEditingAddress && (
                                <div className="bg-white rounded-2xl border border-[#CBD5E1] p-4 space-y-3 animate-fadeIn">
                                    <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                                        <span className="text-xs font-bold text-[#042C89]">Enter address details</span>
                                        <button
                                            type="button"
                                            onClick={() => setIsEditingAddress(false)}
                                            className="text-xs text-[#797A88] hover:text-[#042C89] cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                                Building / Flat No.
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="e.g. 14B or Flat 2"
                                                value={buildingNumber}
                                                onChange={(e) => handleAddressChange('buildingNumber', e.target.value)}
                                                className="w-full h-10 px-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                                Street Address *
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="e.g. High Street"
                                                value={addressLine}
                                                onChange={(e) => handleAddressChange('street', e.target.value)}
                                                className="w-full h-10 px-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                                Town / City *
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="e.g. London"
                                                value={cityLine}
                                                onChange={(e) => handleAddressChange('city', e.target.value)}
                                                className="w-full h-10 px-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold text-[#042C89] uppercase tracking-wide mb-1">
                                                Postcode *
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="e.g. SW19 1NX"
                                                value={postcodeInput}
                                                onChange={(e) => handleAddressChange('postcode', e.target.value.toUpperCase())}
                                                className="w-full h-10 px-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[13px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition uppercase"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-end pt-1">
                                        <button
                                            type="button"
                                            onClick={handleSaveManualAddress}
                                            className="px-5 py-2 text-xs font-bold bg-[#042C89] text-white rounded-full hover:bg-[#032066] transition cursor-pointer"
                                        >
                                            Save Address
                                        </button>
                                    </div>
                                </div>
                            )}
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
