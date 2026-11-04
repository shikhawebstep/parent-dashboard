import React, { useState, useEffect, useMemo } from 'react';
import { Info, ArrowRight, ArrowLeft, Check, Phone, X, UserPlus, HeartPulse } from 'lucide-react';
import { useSavedStudents } from '../../../components/booking/SavedChildrenSelector';

const YELLOW_SPLASH = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class/yellow.png';

export function Step1ChildrenCount({
  childrenCount,
  setChildrenCount,
  onContinue,
  onBack,
  updateChildData,
  childrenData = [],
  parentData = {},
  updateParentData,
  selectedClass,
  isTrialOffer = false,
  trialCountdown = null,
  trialChildName = ''
}) {
  const savedStudents = useSavedStudents();
  const [customStudents, setCustomStudents] = useState([]);

  // Merge saved students with any newly added custom students
  const allStudents = useMemo(() => {
    const list = Array.isArray(savedStudents) && savedStudents.length > 0 ? [...savedStudents] : [];
    customStudents.forEach((cs) => {
      if (!list.some((s) => String(s.id) === String(cs.id))) {
        list.push(cs);
      }
    });
    return list;
  }, [savedStudents, customStudents]);

  // Selected children IDs: default to existing child from childrenData or first student in allStudents
  const [selectedChildIds, setSelectedChildIds] = useState(() => {
    const existingIds = (childrenData || [])
      .slice(0, childrenCount || 1)
      .map((c) => c?.id)
      .filter(Boolean);
    const validExisting = existingIds.filter((id) =>
      allStudents.some((s) => String(s.id) === String(id))
    );
    if (validExisting.length > 0) {
      return validExisting;
    }
    if (allStudents.length > 0) {
      return [allStudents[0].id];
    }
    return [];
  });

  // Modal states
  const [isAddChildOpen, setIsAddChildOpen] = useState(false);
  const [isEditMedicalOpen, setIsEditMedicalOpen] = useState(false);
  const [isEditEmergencyOpen, setIsEditEmergencyOpen] = useState(false);

  // New Child Form State
  const [newChild, setNewChild] = useState({
    firstName: '',
    lastName: '',
    dob: '',
    gender: 'boy',
    medicalInfo: ''
  });
  const [newChildError, setNewChildError] = useState('');

  // Medical Edit State
  const [medicalForm, setMedicalForm] = useState({
    details: '',
    hasNone: true
  });

  // Emergency Edit State
  const [emergencyForm, setEmergencyForm] = useState({
    firstName: parentData?.firstName || '',
    lastName: parentData?.lastName || '',
    relationship: parentData?.relationship || 'Mum',
    phone: parentData?.phone || ''
  });

  // Sync selected children to parent booking state
  const syncSelectedChildrenToData = (ids, studentList = allStudents) => {
    if (!updateChildData) return;
    const selectedObjs = studentList.filter((s) =>
      ids.some((id) => String(id) === String(s.id))
    );
    selectedObjs.forEach((child, index) => {
      updateChildData(index, {
        id: child.id,
        firstName: child.firstName,
        lastName: child.lastName,
        name: child.name || `${child.firstName || ''} ${child.lastName || ''}`.trim(),
        dobYear: child.dobYear || '2021',
        dobMonth: child.dobMonth || '05',
        dobDay: child.dobDay || '12',
        age: child.age || 5,
        gender: child.gender || 'boy',
        hasMedical: child.hasMedical === 'yes' || child.hasMedical === 'Yes' || child.medicalDetails ? 'Yes' : 'No',
        medicalDetails: child.medicalDetails || '',
        avatarBg: child.avatarBg || (index % 2 === 0 ? 'bg-[#00A6E3]' : 'bg-[#00D084]'),
        initial: (child.firstName?.[0] || 'C').toUpperCase(),
        group: child.group || ''
      });
    });
  };

  // Sync on initial mount or when allStudents changes
  useEffect(() => {
    if (allStudents.length > 0) {
      // Find IDs from current selectedChildIds that exist in allStudents
      const validSelected = selectedChildIds.filter((id) =>
        allStudents.some((s) => String(s.id) === String(id))
      );

      let finalIds = validSelected;
      if (validSelected.length === 0) {
        // Auto-select the first real student
        finalIds = [allStudents[0].id];
        setSelectedChildIds(finalIds);
      }

      if (setChildrenCount) {
        setChildrenCount(finalIds.length);
      }
      syncSelectedChildrenToData(finalIds, allStudents);
    }
  }, [allStudents]);

  const handleContinueClick = () => {
    if (allStudents.length === 0) {
      setIsAddChildOpen(true);
      return;
    }
    if (selectedChildIds.length === 0 && allStudents.length > 0) {
      const defaultIds = [allStudents[0].id];
      setSelectedChildIds(defaultIds);
      if (setChildrenCount) setChildrenCount(1);
      syncSelectedChildrenToData(defaultIds, allStudents);
    }
    onContinue?.();
  };

  // Toggle child selection
  const handleToggleChild = (child) => {
    const currentValidIds = selectedChildIds.filter((id) =>
      allStudents.some((s) => String(s.id) === String(id))
    );

    let nextIds;
    if (currentValidIds.some((id) => String(id) === String(child.id))) {
      if (currentValidIds.length === 1) {
        // Keep at least 1 child selected
        return;
      }
      nextIds = currentValidIds.filter((id) => String(id) !== String(child.id));
    } else {
      nextIds = [...currentValidIds, child.id];
    }
    setSelectedChildIds(nextIds);
    if (setChildrenCount) {
      setChildrenCount(nextIds.length);
    }
    syncSelectedChildrenToData(nextIds, allStudents);
  };

  // Primary selected child for medical card info
  const primaryStudent =
    allStudents.find((s) => selectedChildIds.some((id) => String(id) === String(s.id))) ||
    allStudents[0] ||
    {};
  const primaryChildData = childrenData?.[0] || {};
  const currentMedicalText = primaryChildData.medicalDetails || primaryStudent?.medicalDetails || '';
  const hasMedicalCondition =
    (primaryChildData.hasMedical === 'Yes' || primaryStudent?.hasMedical === 'yes') &&
    currentMedicalText.trim().length > 0;
  const medicalDisplay = hasMedicalCondition ? `Medical: ${currentMedicalText}` : 'Medical: none';
  const primaryChildName = primaryStudent.firstName || primaryChildData.firstName || 'your child';

  // Parent emergency info
  const emergencyContactName =
    [parentData?.firstName, parentData?.lastName].filter(Boolean).join(' ') ||
    'Emergency Contact';
  const emergencyRelationship = parentData?.relationship || 'Parent';
  const emergencyPhone = parentData?.phone || 'Not provided';

  // Sibling discount note
  const unselectedChild = allStudents.find(
    (s) => !selectedChildIds.some((id) => String(id) === String(s.id))
  );

  // Handle adding new child
  const handleSaveNewChild = (e) => {
    e.preventDefault();
    if (!newChild.firstName.trim()) {
      setNewChildError('Please enter child first name');
      return;
    }
    setNewChildError('');

    let age = 5;
    let dobYear = '2021';
    let dobMonth = '05';
    let dobDay = '12';

    if (newChild.dob) {
      const parts = newChild.dob.split('-');
      if (parts.length === 3) {
        dobYear = parts[0];
        dobMonth = parts[1];
        dobDay = parts[2];
        const birthDate = new Date(Number(dobYear), Number(dobMonth) - 1, Number(dobDay));
        const diffYears = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
        if (diffYears > 0 && diffYears < 18) {
          age = diffYears;
        }
      }
    }

    const createdId = `custom-${Date.now()}`;
    const finalLastName = newChild.lastName.trim() || parentData?.lastName || '';
    const newStudentObj = {
      id: createdId,
      name: `${newChild.firstName.trim()} ${finalLastName}`.trim(),
      firstName: newChild.firstName.trim(),
      lastName: finalLastName,
      age,
      dobYear,
      dobMonth,
      dobDay,
      gender: newChild.gender || 'boy',
      group: selectedClass ? `${selectedClass.className || selectedClass.ageGroup} · ${selectedClass.level || 'Weekly Class'}` : `${age} years · Beginners`,
      initial: (newChild.firstName.trim()[0] || 'C').toUpperCase(),
      avatarBg: 'bg-[#00D084]',
      hasMedical: newChild.medicalInfo.trim() ? 'yes' : 'no',
      medicalDetails: newChild.medicalInfo.trim()
    };

    const nextCustom = [...customStudents, newStudentObj];
    setCustomStudents(nextCustom);

    const nextSelected = [...selectedChildIds, createdId];
    setSelectedChildIds(nextSelected);
    if (setChildrenCount) {
      setChildrenCount(nextSelected.length);
    }

    syncSelectedChildrenToData(nextSelected, [...allStudents, newStudentObj]);
    setIsAddChildOpen(false);
    setNewChild({
      firstName: '',
      lastName: '',
      dob: '',
      gender: 'boy',
      medicalInfo: ''
    });
  };

  // Open Medical Edit Modal with existing values
  const handleOpenEditMedical = () => {
    setMedicalForm({
      details: currentMedicalText,
      hasNone: !hasMedicalCondition
    });
    setIsEditMedicalOpen(true);
  };

  // Save Medical Edit
  const handleSaveMedical = (e) => {
    e.preventDefault();
    const isNone = medicalForm.hasNone || !medicalForm.details.trim();
    const updatedMed = isNone ? '' : medicalForm.details.trim();

    // Update primary child in childrenData
    if (updateChildData) {
      updateChildData(0, {
        hasMedical: isNone ? 'No' : 'Yes',
        medicalDetails: updatedMed
      });
    }
    // Update local student object
    if (primaryStudent) {
      primaryStudent.hasMedical = isNone ? 'no' : 'yes';
      primaryStudent.medicalDetails = updatedMed;
    }
    setIsEditMedicalOpen(false);
  };

  // Open Emergency Edit Modal
  const handleOpenEditEmergency = () => {
    setEmergencyForm({
      firstName: parentData?.firstName || '',
      lastName: parentData?.lastName || '',
      relationship: parentData?.relationship || 'Mum',
      phone: parentData?.phone || ''
    });
    setIsEditEmergencyOpen(true);
  };

  // Save Emergency Edit
  const handleSaveEmergency = (e) => {
    e.preventDefault();
    if (updateParentData) {
      updateParentData({
        firstName: emergencyForm.firstName.trim() || parentData?.firstName || 'Parent',
        lastName: emergencyForm.lastName.trim() || parentData?.lastName || 'Guardian',
        relationship: emergencyForm.relationship || 'Mum',
        phone: emergencyForm.phone.trim() || parentData?.phone || ''
      });
    }
    setIsEditEmergencyOpen(false);
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-badge-fade-in">
      {/* 24-Hour Trial Offer Countdown Banner (if trial-to-membership) */}
      {isTrialOffer && trialCountdown && (
        <div className="bg-[#042C89] text-white rounded-[20px] p-4 sm:p-5 shadow-sm border border-[#0B2A8A]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-block bg-[#FFE600] text-[#042C89] font-extrabold text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-1">
                24-Hour Special Offer
              </span>
              <h3 className="text-[16px] sm:text-[18px] font-bold text-white leading-tight">
                {trialChildName ? `Space reserved for ${trialChildName}!` : 'Trial Completed – Space Reserved!'}
              </h3>
              <p className="text-white/80 text-[12px] sm:text-[13px] mt-0.5">
                Sign up before the timer expires to claim your <strong>£40 starter pack discount</strong>.
              </p>
            </div>

            {/* Countdown timer pill */}
            <div className="flex items-center gap-1.5 bg-white/10 px-3.5 py-2 rounded-2xl border border-white/20 shrink-0 self-start sm:self-center">
              <div className="text-center">
                <span className="text-[18px] sm:text-[20px] font-black text-[#FFE600] leading-none block">
                  {trialCountdown.hours}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-white/70">hrs</span>
              </div>
              <span className="text-white/40 font-bold text-sm">:</span>
              <div className="text-center">
                <span className="text-[18px] sm:text-[20px] font-black text-[#FFE600] leading-none block">
                  {trialCountdown.mins}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-white/70">min</span>
              </div>
              <span className="text-white/40 font-bold text-sm">:</span>
              <div className="text-center">
                <span className="text-[18px] sm:text-[20px] font-black text-[#FFE600] leading-none block">
                  {trialCountdown.secs}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-white/70">sec</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Heading: Matches Screenshot typography */}
      <div>
        <h1 className="text-[34px] sm:text-[38px] lg:text-[42px] font-recline font-bold text-[#042C89] leading-[1.0] block">
          Who&apos;s coming
        </h1>
        <div className="relative inline-block mt-1">
          <span className="text-[38px] sm:text-[44px] font-gasoek font-normal text-[#00D084] leading-none block">
            to class?
          </span>
          <img
            src={YELLOW_SPLASH}
            alt=""
            className="absolute -bottom-2 left-0 w-[98%] object-fill pointer-events-none"
          />
        </div>
        <p className="text-[13px] sm:text-[16px] text-[#797A88] font-bold mt-4 sm:mt-5 mb-5">
          Pick from your children. Details are already saved.
        </p>
      </div>

      {/* Children Cards List: Matches Screenshot pixel-perfect */}
      <div className="space-y-3.5">
        {allStudents.length === 0 && (
          <div className="p-6 rounded-[24px] border-2 border-dashed border-[#D9DEEF] text-center bg-slate-50/50">
            <p className="text-[15px] font-bold text-[#042C89] mb-1">No children added yet</p>
            <p className="text-[13px] text-[#797A88] mb-4">Add your child to continue with membership</p>
            <button
              type="button"
              onClick={() => setIsAddChildOpen(true)}
              className="px-5 py-2.5 rounded-full bg-[#042C89] text-white text-[13px] font-bold hover:bg-[#032066] transition-colors cursor-pointer"
            >
              + Add child
            </button>
          </div>
        )}
        {allStudents.map((child) => {
          const isSelected = selectedChildIds.some((id) => String(id) === String(child.id));
          const classSubtitle =
            child.group ||
            (selectedClass
              ? `${selectedClass.className || selectedClass.ageGroup || 'NA'} · ${selectedClass.level || 'NA'}`
              : 'NA');

          return (
            <div
              key={child.id}
              onClick={() => handleToggleChild(child)}
              className={`p-4 sm:p-5 rounded-[24px] transition-all cursor-pointer flex items-center justify-between ${
                isSelected
                  ? 'bg-[#EBF7FD] border-2 border-[#042C89] shadow-xs'
                  : 'bg-white border border-[#D9DEEF] hover:border-[#B8C1DE]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`w-11 h-11 rounded-full ${child.avatarBg || 'bg-[#00A6E3]'} text-white flex items-center justify-center font-bold text-sm shrink-0`}
                >
                  {child.initial || (child.firstName?.[0] || 'C').toUpperCase()}
                </span>
                <div className="min-w-0">
                  <h4 className="text-[16px] font-bold text-[#042C89] truncate">
                    {child.name || `${child.firstName} ${child.lastName || ''}`.trim()}{child.age ? ` · age ${child.age}` : ''}
                  </h4>
                  <span className="text-[13px] text-[#797A88] font-medium block mt-0.5 truncate">
                    {classSubtitle}
                  </span>
                </div>
              </div>

              {isSelected ? (
                <div className="w-6 h-6 rounded-full bg-[#042C89] text-white flex items-center justify-center shrink-0 ml-3 shadow-xs">
                  <Check size={14} strokeWidth={3} />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full border-2 border-[#D0D9EC] bg-transparent shrink-0 ml-3" />
              )}
            </div>
          );
        })}
      </div>

      {/* + Add another child link */}
      <div className="pt-2">
        <button
          type="button"
          onClick={() => setIsAddChildOpen(true)}
          className="text-[15px] font-bold text-[#00A6E3] hover:underline cursor-pointer inline-flex items-center gap-1"
        >
          + Add another child
        </button>
      </div>

      {/* Sibling discount callout banner */}
      {allStudents.length > 1 && (
        <div className="bg-[#EEF1F8] rounded-2xl px-4 py-3.5 flex items-center gap-3 mt-4">
          <span className="w-6 h-6 rounded-full bg-[#2B2D42] text-white flex items-center justify-center shrink-0">
            <Info size={13} strokeWidth={4} />
          </span>
          <span className="text-[13px] font-bold text-[#34353B]">
            {unselectedChild
              ? `Adding ${unselectedChild.firstName}? Siblings get 10% off.`
              : 'Adding siblings? 10% sibling discount applies automatically.'}
          </span>
        </div>
      )}

      {/* Medical info and emergency contact section */}
      <div className="pt-5 mt-7 mb-3.5 border-t border-[#E4E9F4]">
        <h4 className="text-[16px] font-bold text-[#042C89] mb-3.5">
          Medical info and emergency contact
        </h4>

        <div className="bg-white rounded-3xl border border-[#D9DEEF] p-5 sm:p-6 shadow-xs space-y-5">
          {/* Medical row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-full bg-[#F3F6FB] flex items-center justify-center shrink-0 text-[#042C89]">
                <Info size={16} strokeWidth={3.5} />
              </span>
              <div>
                <p className="text-[15px] font-bold text-[#042C89]">
                  {medicalDisplay}
                </p>
                <p className="text-[13px] text-[#797A88] font-normal mt-0.5">
                  From {primaryChildName}&apos;s profile
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenEditMedical}
              className="text-[14px] font-bold text-[#00A6E3] hover:underline cursor-pointer shrink-0"
            >
              Edit
            </button>
          </div>

          {/* Emergency row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-full bg-[#F3F6FB] flex items-center justify-center shrink-0 text-[#042C89]">
                <Phone size={14} strokeWidth={3.5} />
              </span>
              <div>
                <p className="text-[15px] font-bold text-[#042C89]">
                  Emergency: {emergencyContactName} ({emergencyRelationship})
                </p>
                <p className="text-[13px] text-[#797A88] font-normal mt-0.5">
                  {emergencyPhone}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenEditEmergency}
              className="text-[14px] font-bold text-[#00A6E3] hover:underline cursor-pointer shrink-0"
            >
              Edit
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Buttons Row */}
      <div className="border-t border-[#E4E9F4] pt-7 mt-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[15px] font-bold text-[#042C89] hover:underline cursor-pointer"
        >
          <ArrowLeft size={16} strokeWidth={2.5} />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={handleContinueClick}
          className="w-[240px] sm:w-[280px] min-h-[56px] sm:min-h-[60px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[16px] sm:text-[17px] font-bold transition-all shadow-xs cursor-pointer active:scale-95"
        >
          <span>Continue</span>
          <ArrowRight size={16} strokeWidth={2.5} />
        </button>
      </div>

      {/* ── Modal: Add Another Child ── */}
      {isAddChildOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[9999] flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAddChildOpen(false)}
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
                onClick={() => setIsAddChildOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#0F172A] rounded-full hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveNewChild} className="mt-4 space-y-4">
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
                    value={newChild.firstName}
                    onChange={(e) => setNewChild({ ...newChild, firstName: e.target.value })}
                    placeholder="Enter first name"
                    className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#042C89] mb-1">Last Name</label>
                  <input
                    type="text"
                    value={newChild.lastName}
                    onChange={(e) => setNewChild({ ...newChild, lastName: e.target.value })}
                    placeholder="Enter last name"
                    className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#042C89] mb-1">Date of Birth</label>
                <input
                  type="date"
                  placeholder="DD/MM/YYYY"
                  value={newChild.dob}
                  onChange={(e) => setNewChild({ ...newChild, dob: e.target.value })}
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
                      onClick={() => setNewChild({ ...newChild, gender: g })}
                      className={`h-10 rounded-xl font-bold text-xs capitalize border transition-all ${
                        newChild.gender === g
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
                <label className="block text-xs font-bold text-[#042C89] mb-1">Medical Conditions or Allergies</label>
                <input
                  type="text"
                  value={newChild.medicalInfo}
                  onChange={(e) => setNewChild({ ...newChild, medicalInfo: e.target.value })}
                  placeholder="Enter any medical conditions or allergies (optional)"
                  className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddChildOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#64748B] hover:text-[#042C89]"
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

      {/* ── Modal: Edit Medical Info ── */}
      {isEditMedicalOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[9999] flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsEditMedicalOpen(false)}
        >
          <div
            className="bg-white rounded-[24px] w-full max-w-[460px] p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-[#EBF7FD] text-[#00A6E3] flex items-center justify-center">
                  <HeartPulse size={16} />
                </span>
                <h3 className="text-[17px] font-bold text-[#042C89]">Medical Information</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditMedicalOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#0F172A] rounded-full hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveMedical} className="mt-4 space-y-3.5">
              <p className="text-xs text-[#64748B]">
                Updating medical information for <strong>{primaryChildName}</strong>:
              </p>

              <div>
                <label className="flex items-center gap-2 mb-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={medicalForm.hasNone}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setMedicalForm({
                        details: checked ? '' : medicalForm.details,
                        hasNone: checked
                      });
                    }}
                    className="w-4 h-4 rounded text-[#042C89] accent-[#042C89]"
                  />
                  <span className="text-xs font-bold text-[#042C89]">
                    No known medical conditions or allergies
                  </span>
                </label>
              </div>

              {!medicalForm.hasNone && (
                <div>
                  <label className="block text-xs font-bold text-[#042C89] mb-1">
                    Describe condition or allergies
                  </label>
                  <textarea
                    rows={3}
                    value={medicalForm.details}
                    onChange={(e) => setMedicalForm({ ...medicalForm, details: e.target.value })}
                    placeholder="e.g. Carries inhaler for mild asthma, allergic to peanuts..."
                    className="w-full p-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                  />
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditMedicalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#64748B] hover:text-[#042C89]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Edit Emergency Contact ── */}
      {isEditEmergencyOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[9999] flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsEditEmergencyOpen(false)}
        >
          <div
            className="bg-white rounded-[24px] w-full max-w-[460px] p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-[#EBF7FD] text-[#00A6E3] flex items-center justify-center">
                  <Phone size={15} />
                </span>
                <h3 className="text-[17px] font-bold text-[#042C89]">Emergency Contact</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditEmergencyOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#0F172A] rounded-full hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEmergency} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#042C89] mb-1">First Name</label>
                  <input
                    type="text"
                    value={emergencyForm.firstName}
                    onChange={(e) => setEmergencyForm({ ...emergencyForm, firstName: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#042C89] mb-1">Last Name</label>
                  <input
                    type="text"
                    value={emergencyForm.lastName}
                    onChange={(e) => setEmergencyForm({ ...emergencyForm, lastName: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#042C89] mb-1">Relationship</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Mum', 'Dad', 'Guardian'].map((rel) => (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => setEmergencyForm({ ...emergencyForm, relationship: rel })}
                      className={`h-10 rounded-xl font-bold text-xs border transition-all ${
                        emergencyForm.relationship === rel
                          ? 'border-[#042C89] bg-[#EBF7FD] text-[#042C89]'
                          : 'border-[#D9DEEF] text-[#64748B] hover:border-slate-300'
                      }`}
                    >
                      {rel}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#042C89] mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={emergencyForm.phone}
                  onChange={(e) => setEmergencyForm({ ...emergencyForm, phone: e.target.value })}
                  placeholder="07700 900458"
                  className="w-full h-11 px-3 rounded-xl border border-[#D9DEEF] text-sm focus:outline-none focus:border-[#042C89]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditEmergencyOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#64748B] hover:text-[#042C89]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Step1ChildrenCount;
