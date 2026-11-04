import React, { useState, useEffect, useMemo } from 'react';
import { Check, Info, UserPlus, X } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';

/**
 * Normalizes student list from profile context, localStorage parentData, or custom_students
 */
export function useSavedStudents() {
  const { profile } = useProfile();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setVersion((v) => v + 1);
    window.addEventListener('custom_students_updated', handleUpdate);
    return () => window.removeEventListener('custom_students_updated', handleUpdate);
  }, []);

  const students = useMemo(() => {
    let raw = profile?.adminMeta?.students || profile?.students || [];

    // Fallback to localStorage parentData if profile isn't populated yet
    if (!Array.isArray(raw) || raw.length === 0) {
      try {
        const local = JSON.parse(localStorage.getItem('parentData') || '{}');
        raw = local?.adminMeta?.students || local?.students || local?.children || [];
      } catch (_) {}
    }

    // Merge any locally added custom students
    let custom = [];
    try {
      custom = JSON.parse(localStorage.getItem('custom_students') || '[]');
    } catch (_) {}

    const combined = [
      ...(Array.isArray(raw) ? raw : []),
      ...(Array.isArray(custom) ? custom : [])
    ];

    // Deduplicate by id / name
    const seen = new Set();
    const uniqueRaw = [];
    for (const item of combined) {
      const key = String(
        item?.id || item?._tmpId || item?._id || item?.studentFirstName || item?.firstName || item?.name || ''
      );
      if (key && !seen.has(key)) {
        seen.add(key);
        uniqueRaw.push(item);
      }
    }

    if (uniqueRaw.length > 0) {
      return uniqueRaw.map((s, idx) => {
        const firstName =
          s.studentFirstName ||
          s.firstName ||
          s.first_name ||
          (s.name ? s.name.split(' ')[0] : `Child ${idx + 1}`);
        const lastName =
          s.studentLastName ||
          s.lastName ||
          s.last_name ||
          (s.name && s.name.split(' ').length > 1 ? s.name.split(' ').slice(1).join(' ') : '');
        const name = s.name || `${firstName} ${lastName}`.trim();
        const age = Number(s.age) || (idx === 0 ? 5 : 7);
        const group =
          s.group ||
          (age <= 5
            ? '4–5 years · Beginners'
            : age <= 7
            ? '6–7 years · Intermediate'
            : `${age} years`);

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
          hasMedical:
            s.medicalInfo || s.hasMedical === 'yes' || s.hasMedical === 'Yes' ? 'yes' : 'no',
          medicalDetails: s.medicalInfo || s.medicalDetails || s.medicalInformation || ''
        };
      });
    }

    return [];
  }, [profile, version]);

  return students;
}

/**
 * Reusable child selector with "+ Add another child" modal
 */
export function SavedChildrenSelector({
  selectedChildIds = [],
  onToggleChild,
  onAddChild,
  childrenCount = 1,
  setChildrenCount,
  showSiblingCallout = true
}) {
  const students = useSavedStudents();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newChildError, setNewChildError] = useState('');

  // Get parent's default last name from localStorage or profile
  const defaultLastName = useMemo(() => {
    try {
      const local = JSON.parse(localStorage.getItem('parentData') || '{}');
      return local.lastName || local.last_name || '';
    } catch (_) {
      return '';
    }
  }, []);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    dob: '',
    gender: 'boy',
    medicalInfo: ''
  });

  const handleOpenAddModal = () => {
    setForm({
      firstName: '',
      lastName: '',
      dob: '',
      gender: 'boy',
      medicalInfo: ''
    });
    setNewChildError('');
    setIsAddModalOpen(true);
  };

  const handleSaveChild = (e) => {
    e.preventDefault();
    if (!form.firstName.trim()) {
      setNewChildError('Please enter child first name');
      return;
    }
    setNewChildError('');

    let age = 5;
    let dobYear = String(new Date().getFullYear() - 5);
    let dobMonth = '05';
    let dobDay = '12';

    if (form.dob) {
      const parts = form.dob.split('-');
      if (parts.length === 3) {
        dobYear = parts[0];
        dobMonth = parts[1].padStart(2, '0');
        dobDay = parts[2].padStart(2, '0');
        const birthDate = new Date(Number(dobYear), Number(dobMonth) - 1, Number(dobDay));
        const now = new Date();
        let diffYears = now.getFullYear() - birthDate.getFullYear();
        const md = now.getMonth() - birthDate.getMonth();
        if (md < 0 || (md === 0 && now.getDate() < birthDate.getDate())) diffYears--;
        if (diffYears > 0 && diffYears < 18) {
          age = diffYears;
        }
      }
    }

    const group =
      age <= 5
        ? '4–5 years · Beginners'
        : age <= 7
        ? '6–7 years · Intermediate'
        : age <= 9
        ? '8–9 years · Advanced'
        : `${age} years · Advanced`;

    const createdId = `custom-${Date.now()}`;
    const finalLastName = form.lastName.trim() || defaultLastName || '';
    const newStudent = {
      id: createdId,
      _id: createdId,
      name: `${form.firstName.trim()} ${finalLastName}`.trim(),
      firstName: form.firstName.trim(),
      lastName: finalLastName,
      studentFirstName: form.firstName.trim(),
      studentLastName: finalLastName,
      age,
      dobYear,
      dobMonth,
      dobDay,
      dateOfBirth: `${dobYear}-${dobMonth}-${dobDay}`,
      gender: form.gender || 'boy',
      group,
      initial: (form.firstName.trim()[0] || 'C').toUpperCase(),
      avatarBg: 'bg-[#00D084]',
      hasMedical: form.medicalInfo.trim() ? 'yes' : 'no',
      medicalDetails: form.medicalInfo.trim(),
      medicalInformation: form.medicalInfo.trim() || 'NA'
    };

    // Save to custom_students in localStorage
    try {
      const existing = JSON.parse(localStorage.getItem('custom_students') || '[]');
      existing.push(newStudent);
      localStorage.setItem('custom_students', JSON.stringify(existing));
    } catch (_) {}

    // Also persist in parentData.adminMeta.students so context stays synced
    try {
      const pData = JSON.parse(localStorage.getItem('parentData') || '{}');
      if (!pData.adminMeta) pData.adminMeta = {};
      if (!Array.isArray(pData.adminMeta.students)) pData.adminMeta.students = [];
      pData.adminMeta.students.push(newStudent);
      localStorage.setItem('parentData', JSON.stringify(pData));
    } catch (_) {}

    // Notify all useSavedStudents hooks
    window.dispatchEvent(new Event('custom_students_updated'));

    // Auto-select the newly added child
    if (onAddChild) {
      onAddChild(newStudent);
    } else if (onToggleChild) {
      onToggleChild(newStudent);
    }

    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-3.5">
      {/* If no saved children */}
      {(!students || students.length === 0) && (
        <div className="p-6 rounded-[24px] border-2 border-dashed border-[#D9DEEF] text-center bg-slate-50/50">
          <p className="text-[15px] font-bold text-[#042C89] mb-1">No children added yet</p>
          <p className="text-[13px] text-[#797A88] mb-4">Add your child to continue booking</p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-5 py-2.5 rounded-full bg-[#042C89] text-white text-[13px] font-bold hover:bg-[#032066] transition-colors cursor-pointer"
          >
            + Add child
          </button>
        </div>
      )}

      {/* Saved children cards */}
      {students && students.length > 0 && (
        <div className="space-y-3">
          {students.map((child) => {
            const isSelected = selectedChildIds.includes(child.id);
            return (
              <div
                key={child.id}
                onClick={() => onToggleChild && onToggleChild(child)}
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
      )}

      {/* + Add another child option (Replaces "+ Book for another child / count manually") */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleOpenAddModal}
          className="text-[15px] font-bold text-[#00A6E3] hover:underline cursor-pointer inline-flex items-center gap-1.5"
        >
          <span>+ Add another child</span>
        </button>
      </div>

      {/* Sibling callout if >1 child is selected */}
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

      {/* ── Modal: Add Another Child ── */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[9999] flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="bg-white rounded-[24px] w-full max-w-[480px] p-6 sm:p-7 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-[#EBF7FD] text-[#00A6E3] flex items-center justify-center">
                  <UserPlus size={16} />
                </span>
                <h3 className="text-[18px] font-bold text-[#042C89]">Add another child</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#0F172A] rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveChild} className="mt-4 space-y-4">
              {newChildError && (
                <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">
                  {newChildError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#042C89] mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    placeholder="Enter first name"
                    className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#042C89] mb-1">Last Name</label>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    placeholder="Enter last name"
                    className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#042C89] mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  placeholder="DD/MM/YYYY"
                  className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#042C89] mb-1">Gender</label>
                <div className="grid grid-cols-2 gap-2">
                  {['boy', 'girl'].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setForm({ ...form, gender: g })}
                      className={`h-10 rounded-xl font-bold text-xs capitalize border transition-all cursor-pointer ${
                        form.gender === g
                          ? 'border-[#042C89] bg-[#EBF7FD] text-[#042C89]'
                          : 'border-[#D9DEEF] text-[#64748B] hover:border-slate-300'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#042C89] mb-1">
                  Medical Conditions or Allergies
                </label>
                <input
                  type="text"
                  value={form.medicalInfo}
                  onChange={(e) => setForm({ ...form, medicalInfo: e.target.value })}
                  placeholder="Enter any medical conditions or allergies (optional)"
                  className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#64748B] hover:text-[#042C89] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Add Child
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
