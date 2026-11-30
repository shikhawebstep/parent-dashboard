import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin, Shirt, Search, Loader2 } from 'lucide-react';
import { getAddressesByPostcode } from '../../../../commom/getAddressesByPostcode';

const AGE_BY_SIZE = {
    'S': '4–5 yrs',
    'M': '6–7 yrs',
    'L': '8–9 yrs',
    'XL': '10–12 yrs',
    'XXL': '13–14 yrs',
};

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
    uniformProduct = null,
    isUniformLoading = false,
    onContinue,
    onBack,
}) => {
    const isNew = uniformChoice === 'new';
    const isExisting = uniformChoice === 'existing';
    const childName = (typeof selectedChild === 'string' && selectedChild) || selectedChild?.firstName || 'Leo';

    const uniformTitle = uniformProduct?.title || 'Add the Samba uniform';
    const uniformDescription = uniformProduct?.description
        ? (uniformProduct.description.includes('Includes:')
            ? 'Shirt, shorts + socks'
            : uniformProduct.description.split('\n')[0])
        : 'Shirt, shorts + socks';

    const uniformPriceNum = uniformProduct?.price != null ? Number(uniformProduct.price) : 15;
    const uniformComparePriceNum = uniformProduct?.compareAtPrice != null ? Number(uniformProduct.compareAtPrice) : 32.99;
    const uniformImage = uniformProduct?.image || uniformProduct?.imageUrl || uniformProduct?.images?.[0] || '/Samba-connect-images/samba-uniform.png';

    const renderedSizes = Array.isArray(uniformProduct?.sizes) && uniformProduct.sizes.length > 0
        ? uniformProduct.sizes.map((s) => {
            const id = typeof s === 'string' ? s : s.size || s.id;
            return {
                id,
                label: id,
                age: AGE_BY_SIZE[id] || (typeof s === 'object' ? s.age : '') || '',
            };
        })
        : SIZES;

    const [postcodeInput, setPostcodeInput] = useState(deliveryAddress?.postcode || '');
    const [addressLine, setAddressLine] = useState(deliveryAddress?.street || deliveryAddress?.line1 || '');
    const [cityLine, setCityLine] = useState(deliveryAddress?.city || '');
    const [buildingNumber, setBuildingNumber] = useState(deliveryAddress?.buildingNumber || '');
    const [addressLoading, setAddressLoading] = useState(false);
    const [addressError, setAddressError] = useState('');
    const [addressList, setAddressList] = useState([]);
    const [showAddressDropdown, setShowAddressDropdown] = useState(false);
    const [isEditingAddress, setIsEditingAddress] = useState(false);

    useEffect(() => {
        const nextPostcode = deliveryAddress?.postcode || '';
        const nextStreet = deliveryAddress?.street || deliveryAddress?.line1 || '';
        const nextCity = deliveryAddress?.city || '';
        const nextBuilding = deliveryAddress?.buildingNumber || '';
        setPostcodeInput((prev) => prev || nextPostcode);
        setAddressLine((prev) => prev || nextStreet);
        setCityLine((prev) => prev || nextCity);
        setBuildingNumber((prev) => prev || nextBuilding);
    }, [deliveryAddress?.postcode, deliveryAddress?.street, deliveryAddress?.line1, deliveryAddress?.city, deliveryAddress?.buildingNumber]);

    const handleAddressChange = (field, value) => {
        if (field === 'postcode') setPostcodeInput(value);
        if (field === 'street' || field === 'line1') setAddressLine(value);
        if (field === 'city') setCityLine(value);
        if (field === 'buildingNumber') setBuildingNumber(value);
        if (addressError) setAddressError('');

        if (setDeliveryAddress) {
            setDeliveryAddress((prev) => ({
                ...(prev || {}),
                [field]: value,
                ...(field === 'street' ? { line1: value } : {}),
                ...(field === 'line1' ? { street: value } : {}),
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
        setAddressError('');
    };

    const handleSaveManualAddress = () => {
        const cleanPostcode = (postcodeInput || '').trim();
        const cleanStreet = (addressLine || '').trim();
        const cleanCity = (cityLine || '').trim();

        if (!cleanPostcode || !cleanStreet || !cleanCity) {
            setAddressError('Please enter your street address, city / town, and postcode.');
            return;
        }

        setAddressError('');
        if (setDeliveryAddress) {
            setDeliveryAddress({
                buildingNumber: buildingNumber.trim(),
                street: cleanStreet,
                line1: cleanStreet,
                city: cleanCity,
                postcode: cleanPostcode,
                country: 'GB'
            });
        }
        setIsEditingAddress(false);
    };

    const handleContinueClick = () => {
        if (isNew) {
            const cleanPostcode = (postcodeInput || deliveryAddress?.postcode || '').trim();
            const cleanStreet = (addressLine || deliveryAddress?.street || deliveryAddress?.line1 || '').trim();
            const cleanCity = (cityLine || deliveryAddress?.city || '').trim();

            if (!cleanPostcode || !cleanStreet || !cleanCity) {
                setAddressError(
                    !cleanPostcode
                        ? 'Please enter your postcode and select or enter your uniform delivery address.'
                        : 'Please complete your uniform delivery address (street address and city / town) before continuing.'
                );
                setIsEditingAddress(true);
                return;
            }

            if (setDeliveryAddress) {
                setDeliveryAddress({
                    buildingNumber: (buildingNumber || deliveryAddress?.buildingNumber || '').trim(),
                    street: cleanStreet,
                    line1: cleanStreet,
                    city: cleanCity,
                    postcode: cleanPostcode,
                    country: deliveryAddress?.country || 'GB'
                });
            }
        }
        if (onContinue) onContinue();
    };

    return (
        <div className="pt-2 sm:pt-6">
            {/* Camp Pill Chip */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F4FC] text-[#042C89] text-[11px] sm:text-[12px] font-bold mb-3 sm:mb-4">
                <MapPin size={12} className="shrink-0 text-[#00A6E3]" />
                <span>Easter camp · Wimbledon · 6–9 Apr</span>
            </div>

            {/* Heading */}
            <div>
                <h1 className="text-[26px] sm:text-[40px] font-recline font-bold text-[#042C89] leading-tight block">
                    {childName ? `${childName}'s camp` : 'Camp'}
                </h1>
                <div className="text-[30px] sm:text-[44px] font-gasoek font-normal text-[#00D084] highlight-line leading-none block mt-0.5 sm:mt-1">
                    uniform.
                </div>
                <p className="text-[12px] sm:text-[16px] text-[#797A88] font-bold mt-2 sm:mt-4 mb-4 sm:mb-6">
                    Every camper plays in Samba kit.
                </p>
            </div>

            {/* Options */}
            <div className="space-y-3 sm:space-y-3.5">
                {/* Option 1: Buy new kit */}
                <div
                    onClick={() => setUniformChoice('new')}
                    className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-[24px] transition-all cursor-pointer flex items-center justify-between ${
                        isNew
                            ? 'bg-[#EBF7FD] border-2 border-[#042C89]'
                            : 'bg-white border border-[#D9DEEF] hover:border-[#B8C1DE]'
                    }`}
                >
                    <div className="flex items-center min-w-0">
                        {/* Uniform image box */}
                        <div className="w-[56px] h-[72px] sm:w-[72px] sm:h-[88px] rounded-xl bg-[#F6F8FC] flex items-center justify-center p-1.5 shrink-0">
                            <img
                                src={uniformImage}
                                alt={uniformTitle}
                                className="h-full w-auto object-contain"
                            />
                        </div>

                        <div className="ml-3 sm:ml-4 min-w-0">
                            <span className="bg-[#FFDE14] text-[#042C89] text-[9px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 rounded-full inline-block mb-1.5 sm:mb-3">
                                Compulsory
                            </span>
                            <h4 className="text-[15px] sm:text-[19px] font-bold text-[#042C89] leading-tight truncate">
                                {uniformTitle}
                            </h4>
                            <p className="text-[11px] sm:text-[14px] text-[#797A88] font-normal mt-0.5 truncate">
                                {uniformDescription}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col items-end justify-between self-stretch shrink-0 pl-2 sm:pl-3">
                        <div
                            className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center ${
                                isNew
                                    ? 'bg-[#042C89] text-white'
                                    : 'border-2 border-[#D0D9EC] bg-transparent'
                            }`}
                        >
                            {isNew && <Check size={12} strokeWidth={3} />}
                        </div>

                        <div className="text-right mt-2 sm:mt-3">
                            <div className="text-[24px] sm:text-[34px] font-gasoek font-normal text-[#042C89] leading-none">
                                £{Number.isInteger(uniformPriceNum) ? uniformPriceNum : uniformPriceNum.toFixed(2)}
                            </div>
                            {uniformComparePriceNum > 0 && (
                                <div className="text-[11px] sm:text-[14px] font-bold text-[#797A88] line-through mt-0.5">
                                    £{uniformComparePriceNum.toFixed(2)}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sub-section: Size Selector & Delivery Address */}
                {isNew && (
                    <div className="bg-white rounded-2xl sm:rounded-[24px] border border-[#042C89]/15 p-4 sm:p-6 space-y-4 sm:space-y-6 animate-fadeIn">
                        {/* Size Selection */}
                        <div>
                            <div className="flex items-center gap-2 mb-1.5">
                                <Shirt size={15} className="text-[#042C89]" />
                                <h5 className="text-[14px] sm:text-[15px] font-bold text-[#042C89]">
                                    Select uniform size
                                </h5>
                                <span className="text-[10px] sm:text-[11px] font-bold text-[#00A368] bg-[#E6FAF2] px-2 py-0.5 rounded-full">
                                    Required
                                </span>
                            </div>
                            <p className="text-[11px] sm:text-[12px] text-[#797A88] mb-3">
                                Choose the best fit for {childName || 'your child'}:
                            </p>

                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-2.5">
                                {renderedSizes.map((s) => {
                                    const isSelected = uniformSize === s.id;
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => setUniformSize && setUniformSize(s.id)}
                                            className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border text-center transition-all cursor-pointer ${
                                                isSelected
                                                    ? 'bg-[#042C89] border-[#042C89] text-white shadow-xs'
                                                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#042C89] hover:border-[#042C89]/40'
                                            }`}
                                        >
                                            <div className="text-[15px] sm:text-[17px] font-gasoek leading-tight">
                                                {s.label}
                                            </div>
                                            <div
                                                className={`text-[10px] sm:text-[11px] font-medium mt-0.5 ${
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
                        <div className="pt-3 sm:pt-4 border-t border-[#E4E9F4] space-y-3 sm:space-y-3.5">
                            <div className="flex items-center justify-between gap-2 mb-1">
                                <div className="flex items-center gap-2">
                                    <MapPin size={15} className="text-[#042C89]" />
                                    <h5 className="text-[14px] sm:text-[15px] font-bold text-[#042C89]">
                                        Uniform delivery address <span className="text-red-500">*</span>
                                    </h5>
                                </div>
                                <span className="text-[11px] font-semibold text-[#797A88]">Required</span>
                            </div>
                            <p className="text-[11px] sm:text-[12px] text-[#797A88]">
                                We&apos;ll post the kit directly to your door before camp starts.
                            </p>

                            {/* Search Location by Postcode */}
                            <div className="space-y-1.5 sm:space-y-2">
                                <label className="block text-[10px] sm:text-[11px] font-bold text-[#042C89] uppercase tracking-wide">
                                    Search address by postcode <span className="text-red-500">*</span>
                                </label>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <MapPin className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                                            className="w-full h-10 sm:h-11 pl-9 sm:pl-10 pr-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[12px] sm:text-[13px] font-medium text-[#042C89] uppercase outline-none focus:border-[#042C89] focus:bg-white transition"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleFindAddress}
                                        disabled={addressLoading || !postcodeInput.trim()}
                                        className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-[#042C89] hover:bg-[#032066] disabled:opacity-50 text-white font-bold text-[11px] sm:text-[13px] flex items-center gap-1.5 transition cursor-pointer shrink-0"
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

                            {/* Selected Address Summary */}
                            {(addressLine || cityLine) && !isEditingAddress && (
                                <div className="bg-white rounded-xl border border-[#D9DEEF] px-3.5 py-2.5 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <MapPin size={14} className="text-[#042C89] shrink-0" />
                                        <div className="min-w-0">
                                            <p className="text-[12px] sm:text-[13px] font-bold text-[#042C89] truncate">
                                                {[buildingNumber, addressLine].filter(Boolean).join(', ') || 'No street address'}
                                            </p>
                                            <p className="text-[11px] text-[#797A88] truncate">
                                                {[cityLine, postcodeInput].filter(Boolean).join(', ')}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsEditingAddress(true)}
                                        className="text-xs font-bold text-[#00A6E3] hover:underline shrink-0 cursor-pointer"
                                    >
                                        Change
                                    </button>
                                </div>
                            )}

                            {/* Address dropdown */}
                            {showAddressDropdown && addressList.length > 0 && (
                                <div className="bg-white rounded-xl sm:rounded-2xl border border-[#CBD5E1] p-3 shadow-md space-y-2 animate-fadeIn">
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
                                        className="underline text-xs"
                                    >
                                        Enter manually
                                    </button>
                                </div>
                            )}

                            {/* Manual Address Edit Fallback */}
                            {isEditingAddress && (
                                <div className="space-y-3 pt-2">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-bold text-[#042C89] mb-1">
                                                Building / House No.
                                            </label>
                                            <input
                                                type="text"
                                                value={buildingNumber}
                                                onChange={(e) => handleAddressChange('buildingNumber', e.target.value)}
                                                placeholder="e.g. Flat 4 or 12"
                                                className="w-full h-10 px-3 rounded-xl border border-[#D9DEEF] bg-[#F8FAFC] text-[12px] font-medium text-[#042C89] outline-none focus:border-[#042C89] focus:bg-white transition"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-bold text-[#042C89] mb-1">
                                                Street Address <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={addressLine}
                                                onChange={(e) => handleAddressChange('street', e.target.value)}
                                                placeholder="e.g. Pelham Road"
                                                aria-required="true"
                                                className={`w-full h-10 px-3 rounded-xl border bg-[#F8FAFC] text-[12px] font-medium text-[#042C89] outline-none focus:bg-white transition ${
                                                    addressError && !addressLine.trim()
                                                        ? 'border-red-500 focus:border-red-600'
                                                        : 'border-[#D9DEEF] focus:border-[#042C89]'
                                                }`}
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-bold text-[#042C89] mb-1">
                                                City / Town <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={cityLine}
                                                onChange={(e) => handleAddressChange('city', e.target.value)}
                                                placeholder="e.g. London"
                                                aria-required="true"
                                                className={`w-full h-10 px-3 rounded-xl border bg-[#F8FAFC] text-[12px] font-medium text-[#042C89] outline-none focus:bg-white transition ${
                                                    addressError && !cityLine.trim()
                                                        ? 'border-red-500 focus:border-red-600'
                                                        : 'border-[#D9DEEF] focus:border-[#042C89]'
                                                }`}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-bold text-[#042C89] mb-1">
                                                Postcode <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={postcodeInput}
                                                onChange={(e) => handleAddressChange('postcode', e.target.value.toUpperCase())}
                                                placeholder="e.g. SW19 1NX"
                                                aria-required="true"
                                                className={`w-full h-10 px-3 rounded-xl border bg-[#F8FAFC] text-[12px] font-medium text-[#042C89] outline-none focus:bg-white transition uppercase ${
                                                    addressError && !postcodeInput.trim()
                                                        ? 'border-red-500 focus:border-red-600'
                                                        : 'border-[#D9DEEF] focus:border-[#042C89]'
                                                }`}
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
                    className={`p-3.5 sm:p-6 rounded-2xl sm:rounded-[24px] transition-all cursor-pointer flex items-center justify-between ${
                        isExisting
                            ? 'bg-[#EBF7FD] border-2 border-[#042C89]'
                            : 'bg-white border border-[#D9DEEF] hover:border-[#B8C1DE]'
                    }`}
                >
                    <div className="flex gap-3 sm:gap-4 items-center min-w-0">
                        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs">
                            <Check size={14} strokeWidth={3} className="text-[#042C89]" />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-[14px] sm:text-[17px] font-bold text-[#042C89] leading-tight truncate">
                                I already have a Samba uniform
                            </h4>
                            <p className="text-[11px] sm:text-[13px] text-[#797A88] font-medium mt-0.5 truncate">
                                {childName ? `${childName} wears his 2026 kit to camp` : 'Campers wear their own kit to camp'}
                            </p>
                        </div>
                    </div>

                    <div
                        className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center shrink-0 ${
                            isExisting
                                ? 'bg-[#042C89] text-white'
                                : 'border-2 border-[#D0D9EC] bg-transparent'
                        }`}
                    >
                        {isExisting && <Check size={12} strokeWidth={3} />}
                    </div>
                </div>
            </div>

            {/* Membership Perk Banner */}
            <div className="bg-[#E7FAF2] rounded-xl sm:rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3.5 flex items-center gap-2.5 sm:gap-3 mt-4 sm:mt-5">
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#00A368] text-white flex items-center justify-center shrink-0">
                    <Check size={12} strokeWidth={3} className="text-white" />
                </div>
                <div className="text-[11px] sm:text-[13px] font-bold text-[#067A4B] leading-snug">
                    <span>{childName ? `${childName} got his Samba kit with his membership, ` : 'Samba kit included with membership, '}</span>
                    <span className="font-normal">so we&apos;ve selected this for you.</span>
                </div>
            </div>

            {/* Footer actions */}
            <div className="border-t border-[#E4E9F4] pt-5 sm:pt-7 mt-4 sm:mt-5 flex items-center justify-between gap-4">
                <button
                    type="button"
                    onClick={onBack}
                    className="hidden sm:inline-flex items-center gap-2 text-sm font-bold text-[#042C89] hover:underline cursor-pointer"
                >
                    <ArrowLeft size={16} strokeWidth={2.5} />
                    <span>Back</span>
                </button>

                <button
                    type="button"
                    onClick={handleContinueClick}
                    className="w-full sm:w-[280px] min-h-[48px] sm:min-h-[54px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[15px] sm:text-[17px] font-bold transition-all shadow-xs cursor-pointer"
                >
                    <span>Continue</span>
                    <ArrowRight size={16} strokeWidth={2.5} />
                </button>
            </div>
        </div>
    );
};

export default StepUniform;
