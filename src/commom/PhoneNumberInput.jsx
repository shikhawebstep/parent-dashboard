import React, { useState, useEffect, useMemo } from 'react';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { stripDialCode, detectCountryFromPhone, formatInternationalPhone } from '../../utils/phoneHelper';

const PhoneNumberInput = ({
  value = '',
  onChange,
  readOnly = false,
  placeholder = '7700 900123',
  className = '',
  id,
  defaultCountry = 'gb',
  defaultDialCode = '+44'
}) => {
  // Detect dial code and country from incoming value if present
  const detected = useMemo(() => {
    if (value && typeof value === 'string') {
      const d = detectCountryFromPhone(value.trim());
      if (d) return { dialCode: d.dialCode, countryCode: d.countryCode };
    }
    return null;
  }, [value]);

  const [dialCode, setDialCode] = useState(detected?.dialCode || defaultDialCode);
  const [country, setCountry] = useState(detected?.countryCode || defaultCountry);

  // Sync if value externally changes with a different country prefix
  useEffect(() => {
    if (detected) {
      setDialCode(detected.dialCode);
      setCountry(detected.countryCode);
    }
  }, [detected]);

  // When user selects a different country from the dropdown
  const handleCountryChange = (val, countryData) => {
    if (!countryData || !countryData.dialCode) return;
    const newDialCode = '+' + countryData.dialCode;
    const newCountry = countryData.countryCode || 'gb';
    setDialCode(newDialCode);
    setCountry(newCountry);

    const raw = stripDialCode(value || '');
    if (onChange) {
      onChange(formatInternationalPhone(raw, newDialCode));
    }
  };

  // When user types in the input field
  const handleInputChange = (e) => {
    if (readOnly) return;
    const raw = e.target.value.replace(/[^0-9]/g, '');
    if (onChange) {
      onChange(formatInternationalPhone(raw, dialCode));
    }
  };

  // Raw number to display in the input box
  const displayValue = stripDialCode(value || '');

  return (
    <div
      className={`relative flex items-center h-[50px] sm:h-[52px] bg-white border border-[#C9D3F0] rounded-[14px] sm:rounded-[16px] px-3 transition-all focus-within:border-[#042C89] focus-within:ring-2 focus-within:ring-[#042C89]/10 ${
        readOnly ? 'bg-gray-50 opacity-80 cursor-not-allowed' : ''
      } ${className}`}
    >
      {/* Flag Dropdown Button */}
      <div className="shrink-0 flex items-center">
        <PhoneInput
          country={country}
          value={dialCode.replace('+', '')}
          onChange={handleCountryChange}
          disableDropdown={readOnly}
          enableSearch
          disableSearchIcon
          searchPlaceholder="Search country..."
          containerClass="!w-auto !inline-flex !items-center"
          buttonClass="!bg-transparent !border-none !p-0 !h-auto !static hover:!bg-transparent"
          dropdownClass="!z-[9999] !rounded-xl !shadow-2xl !border !border-gray-200 !text-sm"
          inputStyle={{ display: 'none' }}
        />
      </div>

      {/* Visible Dial Code (+44 default) */}
      <div className="shrink-0 flex items-center pl-1.5 pr-2.5 mr-2 border-r border-[#C9D3F0]">
        <span className="text-[#042C89] font-bold text-[13.5px] sm:text-[14px] select-none tracking-tight">
          {dialCode}
        </span>
      </div>

      {/* Phone Number Input */}
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        value={displayValue}
        readOnly={readOnly}
        onChange={handleInputChange}
        placeholder={placeholder}
        className="flex-1 min-w-0 h-full bg-transparent text-[14px] sm:text-[15px] font-medium text-[#1E1E2E] placeholder:text-[#9AA3B8] outline-none"
      />
    </div>
  );
};

export default PhoneNumberInput;
