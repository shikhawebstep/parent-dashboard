import React, { useMemo } from 'react';
import { Check, Info, UserPlus, Users } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';

/**
 * Normalizes student list from profile context or fallback to AVAILABLE_CHILDREN
 */
export function useSavedStudents() {
  const { profile } = useProfile();

  const students = useMemo(() => {
    let raw = profile?.adminMeta?.students || profile?.students || [];

    // Fallback to localStorage parentData if profile isn't populated yet
    if (!Array.isArray(raw) || raw.length === 0) {
      try {
        const local = JSON.parse(localStorage.getItem('parentData') || '{}');
        raw = local?.adminMeta?.students || local?.students || local?.children || [];
      } catch (_) {}
    }

    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((s, idx) => {
        const firstName = s.studentFirstName || s.firstName || s.first_name || (s.name ? s.name.split(' ')[0] : `Child ${idx + 1}`);
        const lastName = s.studentLastName || s.lastName || s.last_name || (s.name && s.name.split(' ').length > 1 ? s.name.split(' ').slice(1).join(' ') : '');
        const name = s.name || `${firstName} ${lastName}`.trim();
        const age = Number(s.age) || (idx === 0 ? 5 : 7);
        const group = s.group || (age <= 5 ? '4–5 years · Beginners' : age <= 7 ? '6–7 years · Intermediate' : `${age} years`);

        let dobYear = s.dobYear || '';
        let dobMonth = s.dobMonth || '';
        let dobDay = s.dobDay || '';
        if (!dobYear && (s.dateOfBirth || s.dob)) {
          const parts = String(s.dateOfBirth || s.dob).split(/[-/]/);
          if (parts.length === 3) {
            if (parts[0].length === 4) {
              dobYear = parts[0];
              dobMonth = parts[1].padStart(2, '0');
              dobDay = parts[2].padStart(2, '0');
            } else {
              dobDay = parts[0].padStart(2, '0');
              dobMonth = parts[1].padStart(2, '0');
              dobYear = parts[2];
            }
          }
        }
        if (!dobYear) {
          dobYear = String(new Date().getFullYear() - age);
          dobMonth = '05';
          dobDay = '12';
        }

        return {
          id: String(s.id || s._tmpId || s._id || firstName),
          name,
          firstName,
          lastName,
          age,
          gender: s.gender || (idx % 2 === 0 ? 'boy' : 'girl'),
          dobYear,
          dobMonth,
          dobDay,
          group,
          initial: (firstName[0] || 'C').toUpperCase(),
          avatarBg: s.avatarBg || (idx % 2 === 0 ? 'bg-[#00A6E3]' : 'bg-[#00D084]'),
          hasMedical: s.medicalInfo ? 'yes' : 'no',
          medicalDetails: s.medicalInfo || ''
        };
      });
    }

    // No static fallback: return empty array so real saved children or user inputs are always used
    return [];
  }, [profile]);

  return students;
}

/**
 * Reusable child selector matching Holiday Camps' StepWhoIsComing
 */
export function SavedChildrenSelector({
  selectedChildIds = [],
  onToggleChild,
  isManualCount = false,
  setIsManualCount,
  childrenCount = 1,
  setChildrenCount,
  showSiblingCallout = true
}) {
  const students = useSavedStudents();

  const options = [
    { count: 1, label: 'child', displayNum: '1' },
    { count: 2, label: 'children', displayNum: '2' },
    { count: 3, label: 'children', displayNum: '3' },
    { count: 4, label: 'children', displayNum: '4+' }
  ];

  if (isManualCount || !students || students.length === 0) {
    return (
      <div className="space-y-4">
        {students && students.length > 0 && (
          <div className="flex items-center justify-between pb-1">
            <span className="text-[13px] font-bold text-[#797A88]">
              Booking for new / other children
            </span>
            <button
              type="button"
              onClick={() => setIsManualCount?.(false)}
              className="text-[13px] font-bold text-[#00A6E3] hover:underline cursor-pointer"
            >
              ← Choose from saved children
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
          {options.map((opt) => {
            const isSelected = childrenCount === opt.count;
            return (
              <button
                key={opt.count}
                type="button"
                onClick={() => setChildrenCount(opt.count)}
                className={`rounded-[22px] p-5 sm:p-6 sm:py-7 text-center transition-all cursor-pointer relative ${
                  isSelected
                    ? 'border-2 border-[#002B9A] bg-[#E6F4FB] shadow-xs'
                    : 'border border-[#C9D3F0] bg-white hover:border-slate-300'
                }`}
              >
                {isSelected && (
                  <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#002B9A] text-white flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3 stroke-[3.5]" />
                  </div>
                )}
                <div
                  className={`text-[36px] sm:text-[44px] font-bold ${
                    isSelected ? 'text-[#002B9A]' : 'text-[#282829]'
                  }`}
                >
                  {opt.displayNum || opt.count}
                </div>
                <div className="text-[11px] sm:text-[12px] font-normal text-[#797A88]">
                  {opt.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Saved children cards */}
      <div className="space-y-3">
        {students.map((child) => {
          const isSelected = selectedChildIds.includes(child.id);
          return (
            <div
              key={child.id}
              onClick={() => onToggleChild(child)}
              className={`p-4 sm:p-5 rounded-[24px] transition-all cursor-pointer flex items-center justify-between ${
                isSelected
                  ? 'bg-[#EBF7FD] border-2 border-[#042C89] shadow-xs'
                  : 'bg-white border border-[#D9DEEF] hover:border-[#B8C1DE]'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={`w-11 h-11 rounded-full ${child.avatarBg || 'bg-[#00A6E3]'} text-white flex items-center justify-center font-bold text-sm shrink-0`}
                >
                  {child.initial}
                </span>
                <div>
                  <h4 className="text-[16px] font-bold text-[#042C89]">
                    {child.name} · age {child.age}
                  </h4>
                  <span className="text-[13px] text-[#797A88] font-medium block mt-0.5">
                    {child.group}
                  </span>
                </div>
              </div>

              {isSelected ? (
                <div className="w-6 h-6 rounded-full bg-[#042C89] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Check size={14} strokeWidth={3} />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full border-2 border-[#D0D9EC] bg-transparent shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* Switch to manual count toggle */}
      <div className="pt-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsManualCount?.(true)}
          className="text-[14px] font-bold text-[#00A6E3] hover:underline cursor-pointer flex items-center gap-1.5"
        >
          <span>+ Book for another child / count manually</span>
        </button>
      </div>

      {/* Sibling callout if >1 child exists or is selected */}
      {showSiblingCallout && selectedChildIds.length > 1 && (
        <div className="bg-[#EEF1F8] rounded-2xl px-4 py-3 flex items-center gap-3 mt-4">
          <span className="w-6 h-6 rounded-full bg-[#2B2D42] text-white flex items-center justify-center shrink-0">
            <Info size={13} strokeWidth={4} />
          </span>
          <span className="text-[13px] font-bold text-[#34353B]">
            Booking multiple children? Siblings get 10% discount automatically applied.
          </span>
        </div>
      )}
    </div>
  );
}
