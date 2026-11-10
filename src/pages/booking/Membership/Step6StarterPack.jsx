import React, { useState, useMemo, useEffect } from 'react';
import { Check, ArrowRight, ArrowLeft, Ruler, MapPin, Truck, Sparkles } from 'lucide-react';
import { KitSizeGuideModal } from './KitSizeGuideModal';
import { ChildAvatar } from './ChildAvatar';
import { getAddressesByPostcode } from '../../../commom/getAddressesByPostcode';

const YELLOW_SPLASH = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class/yellow.png';
const STARTER_BOX_IMG = '/images/find-a-class/starter-box.png';

const Tick = () => (
  <Check className="w-3.5 h-3.5 text-[#00D084] shrink-0 mt-[3px]" strokeWidth={3.5} />
);

const SIZES = [
  { id: 'S', label: 'S', age: '4–5 yrs', name: 'Small' },
  { id: 'M', label: 'M', age: '6–7 yrs', name: 'Medium' },
  { id: 'L', label: 'L', age: '8–9 yrs', name: 'Large' },
  { id: 'XL', label: 'XL', age: '10–12 yrs', name: 'X-Large' },
  { id: 'XXL', label: 'XXL', age: '13–14 yrs', name: 'XX-Large' }
];

function getRecommendedSize(age) {
  const num = Number(age) || 5;
  if (num <= 5) return 'S';
  if (num <= 7) return 'M';
  if (num <= 9) return 'L';
  if (num <= 12) return 'XL';
  return 'XXL';
}

function getBookLevel(age) {
  const num = Number(age) || 5;
  if (num <= 5) return { level: 'Beginners', bracket: '4–5s' };
  if (num <= 8) return { level: 'Intermediate', bracket: '6–8s' };
  return { level: 'Advanced', bracket: '9–12s' };
}

export function Step6StarterPack({
  childrenData = [],
  kitsData = [],
  setKitsData,
  kitSize,
  setKitSize,
  deliveryAddress,
  setDeliveryAddress,
  isTransfer = false,
  isTrialOffer = false,
  onContinue,
  onBack
}) {
  const [activeChildIdx, setActiveChildIdx] = useState(0);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [postcodeInput, setPostcodeInput] = useState(deliveryAddress?.postcode || '');
  const [addressLine, setAddressLine] = useState(deliveryAddress?.street || '');
  const [cityLine, setCityLine] = useState(deliveryAddress?.city || '');
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [addressList, setAddressList] = useState([]);
  const [showAddressDropdown, setShowAddressDropdown] = useState(false);

  const totalChildren = childrenData.length || 1;

  // Initialize kitsData if empty or length mismatch
  useEffect(() => {
    if (!setKitsData) return;
    if (!kitsData || kitsData.length !== totalChildren) {
      const initialKits = childrenData.map((c, i) => {
        const cAge = Number(c.age) || 5;
        const rec = getRecommendedSize(cAge);
        const book = getBookLevel(cAge);
        return {
          childIndex: i,
          kitSize: (i === 0 && kitSize) ? kitSize : rec,
          bookLevel: book.level,
          bracket: book.bracket
        };
      });
      setKitsData(initialKits);
    }
  }, [childrenData, totalChildren, kitsData, setKitsData, kitSize]);

  // Current active child
  const currentChild = childrenData[activeChildIdx] || childrenData[0] || {};
  const currentName = currentChild.firstName || `Child ${activeChildIdx + 1}`;
  const currentAge = Number(currentChild.age) || 5;
  const currentGender = (currentChild.gender || '').toLowerCase();
  const pronoun = currentGender.includes('girl') || currentGender.includes('female') ? 'her' : 'his';

  const bookInfo = useMemo(() => getBookLevel(currentAge), [currentAge]);
  const recSize = useMemo(() => getRecommendedSize(currentAge), [currentAge]);
  const recSizeObj = SIZES.find((s) => s.id === recSize) || SIZES[0];

  // Active child's selected kit size
  const activeKitSize = (kitsData?.[activeChildIdx]?.kitSize) || (activeChildIdx === 0 ? kitSize : recSize) || recSize;

  const handleSelectSize = (sizeId) => {
    if (activeChildIdx === 0 && setKitSize) {
      setKitSize(sizeId);
    }
    if (setKitsData) {
      setKitsData((prev) => {
        const updated = [...(prev || [])];
        if (!updated[activeChildIdx]) {
          updated[activeChildIdx] = {
            childIndex: activeChildIdx,
            kitSize: sizeId,
            bookLevel: bookInfo.level,
            bracket: bookInfo.bracket
          };
        } else {
          updated[activeChildIdx] = {
            ...updated[activeChildIdx],
            kitSize: sizeId
          };
        }
        return updated;
      });
    }
  };

  // Delivery calculation based on children count
  const deliveryCharge = totalChildren === 1 ? '4.99' : (4.99 + (totalChildren - 1) * 2.0).toFixed(2);

  const handleSaveAddress = (e) => {
    if (e) e.preventDefault();
    if (setDeliveryAddress) {
      setDeliveryAddress({
        postcode: postcodeInput,
        street: addressLine,
        city: cityLine
      });
    }
    setIsEditingAddress(false);
  };

  // Postcode lookup via getAddressesByPostcode API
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
    setAddressLine(street);
    setCityLine(city);
    setPostcodeInput(code);
    if (setDeliveryAddress) {
      setDeliveryAddress({
        postcode: code,
        postalCode: code,
        street: street,
        line1: street,
        city: city,
        buildingNumber: addr.buildingNumber || ''
      });
    }
    setShowAddressDropdown(false);
    setIsEditingAddress(false);
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-badge-fade-in">
      {/* Step Heading */}
      <div className="pb-1">
        <h1 className="text-[32px] sm:text-[36px] lg:text-[42px] font-bold text-[#042C89] leading-[1.05] recline">
          {totalChildren > 1 ? 'Select starter packs' : `${currentName}’s`} <br />
          <span className="relative text-[44px] sm:text-[50px] gasoek font-normal inline-block text-[#0DD180] mt-1">
            starter pack.
            <img
              src={YELLOW_SPLASH}
              alt=""
              className="absolute -bottom-2 left-0 w-[98%] object-fill pointer-events-none"
            />
          </span>
        </h1>

        <p className="text-[#797A88] font-bold text-[13px] sm:text-[16px] mt-4 sm:mt-5">
          {totalChildren > 1
            ? 'We aim to deliver all kit boxes before their first session.'
            : `We aim to deliver it before ${pronoun} first session.`}
        </p>
      </div>

      {/* Transfer Information Banner */}
      {isTransfer && (
        <div className="bg-[#E6F4FB] border border-[#00A6E3] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#00A6E3] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-[#042C89] text-[14px]">
              Transfer Booking · £0 Starter Pack
            </p>
            <p className="text-[12px] text-[#555660]">
              As an existing Samba student transferring classes, your current uniform and skills tracker book carry over. No new starter pack charge applies.
            </p>
          </div>
        </div>
      )}

      {/* 24-Hour Special Offer Banner */}
      {!isTransfer && isTrialOffer && (
        <div className="bg-[#FFF4E0] border border-[#FFD9A0] rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">⚡</span>
            <div>
              <p className="text-[13px] sm:text-[14px] font-bold text-[#92561A]">
                24-Hour Offer: 50% Off Starter Pack Applied!
              </p>
              <p className="text-[11px] sm:text-[12px] text-[#A26829]">
                50% discount automatically applied to your starter pack.
              </p>
            </div>
          </div>
          <span className="font-extrabold text-xs sm:text-sm text-[#0D7A4A] bg-white px-3 py-1 rounded-full border border-[#A7F3D0]">
            50% OFF
          </span>
        </div>
      )}

      {/* Multi-Child Tab Selector (Shown if 2+ children) */}
      {totalChildren > 1 && (
        <div className="bg-[#EEF1F8] p-1.5 rounded-2xl">
          <p className="text-xs font-bold text-[#042C89] px-2 py-1 mb-1">
            Select kit size for each child ({totalChildren} children):
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {childrenData.map((child, idx) => {
              const isSelected = activeChildIdx === idx;
              const chName = child.firstName || `Child ${idx + 1}`;
              const chKit = kitsData?.[idx]?.kitSize || getRecommendedSize(child.age);

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveChildIdx(idx)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white shadow-xs border border-[#042C89] text-[#042C89]'
                      : 'bg-transparent hover:bg-white/50 text-[#64748B]'
                  }`}
                >
                  <ChildAvatar
                    firstName={chName}
                    lastName={child.lastName}
                    size="sm"
                    bgColor={isSelected ? 'bg-[#002B9A]' : 'bg-slate-400'}
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold block truncate leading-tight">{chName}</span>
                    <span className="text-[10px] text-[#00A3E0] font-bold block mt-0.5">
                      Size: {chKit}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Starter Box Card */}
      <div className="bg-white rounded-[20px] border border-[#E2E8F0] px-4 py-4 sm:px-5 sm:py-5 ">
        <div className="flex flex-row items-center gap-4 sm:gap-6">
          {/* Box Image */}
          <div className="shrink-0 w-[120px] sm:w-[160px]">
            <img
              src={STARTER_BOX_IMG}
              alt="Starter Kit Box"
              className="w-full object-contain drop-shadow-sm"
            />
          </div>

          {/* Checklist */}
          <div className="flex-1 min-w-0 space-y-2.5">
            {totalChildren > 1 && (
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#002B9A] bg-[#EBF7FC] px-2.5 py-1 rounded-full">
                For {currentName} (Age {currentAge})
              </span>
            )}

            <div className="flex items-start gap-2.5 text-[12px] sm:text-[15px] font-bold text-[#34353B] leading-snug">
              <Tick />
              <span>Full kit: shirt, shorts, socks</span>
            </div>
            <div className="flex items-start gap-2.5 text-[12px] sm:text-[15px] font-bold text-[#34353B] leading-snug">
              <Tick />
              <span>Samba skills ball</span>
            </div>
            <div className="flex items-start gap-2.5 text-[12px] sm:text-[15px] font-bold text-[#34353B] leading-snug">
              <Tick />
              <span>Skills Tracker book: {bookInfo.level}</span>
            </div>
            <div className="flex items-start gap-2.5 text-[12px] sm:text-[15px] font-bold text-[#34353B] leading-snug">
              <Tick />
              <span>Samba string bag</span>
            </div>
          </div>
        </div>
      </div>

      <p className="text-[11px] sm:text-[13px] text-[#797A88] -mt-2">
        Skills Tracker book picked by age ({bookInfo.bracket}: {bookInfo.level}).
      </p>

      {/* Kit Size Selection */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-[13px] sm:text-[16px] font-bold text-[#042C89]">
            Kit size
          </label>
          <button
            type="button"
            onClick={() => setIsSizeGuideOpen(true)}
            className="flex items-center gap-1.5 text-[11px] sm:text-[14px] font-bold text-[#00A6E3] hover:underline cursor-pointer"
          >
            <Ruler className="w-4 h-4 stroke-[3] rotate-[135deg]" />
            <span>Size guide</span>
          </button>
        </div>

        {/* 5 Size Tiles */}
        <div className="grid grid-cols-5 gap-4">
          {SIZES.map((s) => {
            const isSelected = activeKitSize === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSize(s.id)}
                className={`rounded-[22px]  py-2.5 min-h-[90px] px-1 text-center transition-all cursor-pointer ${
                  isSelected
                    ? 'border-2 border-[#0B2A8A] bg-[#E6F5FC]'
                    : 'border border-[#C9D3F0] bg-white hover:border-slate-400'
                }`}
              >
                <div className="text-[14px] sm:text-[19px] font-extrabold text-[#0B2A8A] leading-tight">
                  {s.label}
                </div>
                <div className="text-[9px] sm:text-[12px] font-medium text-[#797A88] mt-0.5 whitespace-nowrap">
                  {s.age}
                </div>
              </button>
            );
          })}
        </div>

        {/* Recommended note */}
        <p className="text-[11px] sm:text-[13px] font-bold text-[#0A7A4A]">
          Recommended for {currentName} (age {currentAge}): {recSizeObj.name}. Bag is one size.
        </p>
      </div>

      {/* All Children Kit Summary Review (if multi-child) */}
      {totalChildren > 1 && (
        <div className="bg-white border border-[#E2E8F0] rounded-[20px] p-4 space-y-2">
          <h4 className="text-xs font-bold text-[#042C89] uppercase tracking-wider">
            Starter Packs Summary ({totalChildren} children)
          </h4>
          <div className="divide-y divide-[#F1F5F9] text-xs">
            {childrenData.map((c, i) => {
              const k = kitsData?.[i]?.kitSize || getRecommendedSize(c.age);
              const b = getBookLevel(c.age);
              return (
                <div key={i} className="py-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ChildAvatar firstName={c.firstName || `Child ${i + 1}`} lastName={c.lastName} size="xs" />
                    <span className="font-bold text-[#042C89]">{c.firstName || `Child ${i + 1}`} (Age {c.age || 5})</span>
                  </div>
                  <span className="text-[#64748B] font-medium">
                    Kit Size: <strong className="text-[#042C89]">{k}</strong> · Book: <strong className="text-[#042C89]">{b.level}</strong>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Delivery Address Section */}
      <div className="space-y-2.5">
        <label className="block text-[13px] sm:text-[16px] font-bold text-[#042C89]">
          Delivery address
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5 items-center">
          {/* Postcode input with inline Find address */}
          <div className="relative">
            <input
              type="text"
              value={postcodeInput}
              onChange={(e) => setPostcodeInput(e.target.value)}
              placeholder="e.g. SW19 1AB"
              className="w-full h-11 pl-4 pr-28 rounded-xl border border-[#C9D3F0] bg-white min-h-[56px] text-[13px] font-semibold text-[#1E1E2E] outline-none focus:border-[#0B2A8A]"
            />
            <button
              type="button"
              onClick={handleFindAddress}
              disabled={addressLoading || !postcodeInput.trim()}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-[#00A3E0] hover:underline cursor-pointer disabled:opacity-50"
            >
              {addressLoading ? 'Searching...' : 'Find address'}
            </button>
          </div>

          {/* Selected address */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <MapPin className="w-4 h-4 stroke-[3] text-[#042C89] shrink-0" />
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#0B2A8A] leading-tight truncate">
                  {addressLine || 'NA'}
                </p>
                <p className="text-[12px] text-[#797A88] mt-0.5 truncate">
                  {cityLine || postcodeInput || '-'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsEditingAddress((v) => !v)}
              className="text-[#00A3E0] hover:underline font-bold text-[11px] sm:text-[13px] shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>
        </div>

        {/* Address lookup results dropdown */}
        {showAddressDropdown && addressList.length > 0 && (
          <div className="bg-white rounded-2xl border-2 border-[#0B2A8A]/20 p-4 shadow-lg space-y-2.5 animate-fadeIn">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#0B2A8A]">
                Select your address ({addressList.length} found):
              </p>
              <button
                type="button"
                onClick={() => {
                  setShowAddressDropdown(false);
                  setIsEditingAddress(true);
                }}
                className="text-xs text-[#00A3E0] hover:underline font-bold cursor-pointer"
              >
                Enter manually
              </button>
            </div>
            <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
              {addressList.map((addr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectAddress(addr)}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-[#EBF7FD] transition-colors text-xs sm:text-[13px] font-medium text-[#1E1E2E] flex items-center justify-between group cursor-pointer"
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

        {/* Address lookup error */}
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

        {/* Edit panel */}
        {isEditingAddress && (
          <div className="bg-white rounded-[16px] border border-[#C9D3F0] p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#797A88] mb-1">Street address</label>
                <input
                  type="text"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="e.g. 12 Merton Road"
                  className="w-full h-10 px-3 rounded-xl border border-[#C9D3F0] text-[13px] font-medium outline-none focus:border-[#0B2A8A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#797A88] mb-1">Town / City</label>
                <input
                  type="text"
                  value={cityLine}
                  onChange={(e) => setCityLine(e.target.value)}
                  placeholder="e.g. London SW19 1AB"
                  className="w-full h-10 px-3 rounded-xl border border-[#C9D3F0] text-[13px] font-medium outline-none focus:border-[#0B2A8A]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingAddress(false)}
                className="px-4 py-2 text-xs font-bold text-[#64748B] hover:text-[#0B2A8A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAddress}
                className="px-5 py-2 text-xs font-bold bg-[#0B2A8A] text-white rounded-full hover:bg-[#001f70] cursor-pointer"
              >
                Save address
              </button>
            </div>
          </div>
        )}

        {/* Royal Mail Delivery badge */}
        <div className="flex items-center gap-2 text-[11px] sm:text-[14px] font-bold text-[#34353B] pt-0.5">
          <Truck className="w-3.5 h-3.5 stroke-[3] text-[#00A6E3] shrink-0" />
          <span>
            Delivery by Royal Mail · £{deliveryCharge}
            {totalChildren > 1 && ` (combined for ${totalChildren} children)`} · 3–5 working days
          </span>
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-7 mt-2 border-t border-[#E2E4EC]">
             <button
               type="button"
               onClick={onBack}
               className="flex items-center gap-1.5 text-[#002B9A] hover:underline font-bold text-[11px] sm:text-[15px] cursor-pointer"
             >
               <ArrowLeft className="w-3.5 h-3.5" />
               <span>Back</span>
             </button>
     
             <button
               type="button"
               onClick={onContinue}
               className="bg-[#002B9A] hover:bg-[#001f70] text-white font-bold text-[13px] sm:text-[17px] w-[200px] sm:w-[260px] h-[60px] rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
             >
               <span>Continue</span>
               <ArrowRight className="w-3.5 h-3.5" />
             </button>
           </div>

      {/* Size Guide Modal */}
      <KitSizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
      />
    </div>
  );
}

export default Step6StarterPack;