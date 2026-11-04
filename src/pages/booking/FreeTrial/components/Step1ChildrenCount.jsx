import React, { useState, useEffect } from 'react';
import { Info, ArrowRight, ArrowLeft } from 'lucide-react';
import { SavedChildrenSelector, useSavedStudents } from '../../../../components/booking/SavedChildrenSelector';

const IMG_BASE = 'https://webstepdev.com/demo/syncoWebsiteImages/find-a-class';
const YELLOW_SPLASH = `${IMG_BASE}/yellow.png`;

export function Step1ChildrenCount({
  childrenCount,
  setChildrenCount,
  onContinue,
  onBack,
  updateChildData
}) {
  const students = useSavedStudents();
  const hasSavedStudents = Array.isArray(students) && students.length > 0;

  const [selectedChildIds, setSelectedChildIds] = useState(() => {
    if (hasSavedStudents) {
      return [students[0].id];
    }
    return [];
  });

  // Apply selected child details to parent state
  const syncSelectedChildrenToData = (ids, list = students) => {
    if (!updateChildData) return;
    const selectedObjs = list.filter((s) => ids.includes(s.id));
    selectedObjs.forEach((child, index) => {
      updateChildData(index, {
        firstName: child.firstName,
        lastName: child.lastName,
        name: child.name,
        dobYear: child.dobYear,
        dobMonth: child.dobMonth,
        dobDay: child.dobDay,
        age: child.age,
        gender: child.gender,
        hasMedical: child.hasMedical,
        medicalDetails: child.medicalDetails,
        group: child.group,
        ageGroupText: child.group || (child.age ? `${child.age} Years` : ''),
        avatarBg: child.avatarBg,
        initial: child.initial
      });
    });
  };

  // Sync on initial mount or when saved students load
  useEffect(() => {
    if (hasSavedStudents) {
      if (selectedChildIds.length === 0) {
        const defaultIds = [students[0].id];
        setSelectedChildIds(defaultIds);
        syncSelectedChildrenToData(defaultIds, students);
      } else {
        syncSelectedChildrenToData(selectedChildIds, students);
      }
    }
  }, [hasSavedStudents, students]);

  const handleToggleChild = (child) => {
    let nextIds;
    if (selectedChildIds.includes(child.id)) {
      if (selectedChildIds.length === 1) {
        // keep at least 1 selected
        return;
      }
      nextIds = selectedChildIds.filter((id) => id !== child.id);
    } else {
      nextIds = [...selectedChildIds, child.id];
    }
    setSelectedChildIds(nextIds);
    setChildrenCount(nextIds.length);
    syncSelectedChildrenToData(nextIds, students);
  };

  const handleAddChild = (newChild) => {
    const nextIds = [...selectedChildIds, newChild.id];
    setSelectedChildIds(nextIds);
    setChildrenCount(nextIds.length);
    const updatedList = [...students, newChild];
    syncSelectedChildrenToData(nextIds, updatedList);
  };

  return (
    <div className="space-y-6 sm:space-y-7 md:pt-0 pt-4 animate-badge-fade-in">
      {/* Step Heading */}
      <div className="pb-3">
        <h1 className="text-[28px] sm:text-[30px] lg:text-[38px] font-bold text-[#042C89] leading-[1] recline">
          Who's coming <br />
          <span className="relative text-[42px] sm:text-[46px] gasoek font-normal inline-block text-[#0DD180] mt-1">
            to play?
            <img
              src={YELLOW_SPLASH}
              alt=""
              className="absolute -bottom-2 left-0 w-[97%] object-fill pointer-events-none"
            />
          </span>
        </h1>

        <p className="text-[#797A88] font-bold text-[14px] sm:text-[16px] mt-4 sm:mt-5">
          Pick from your children. Details are already saved.
        </p>
      </div>

      {/* Children Selection: Saved Children Cards with "+ Add another child" modal */}
      <SavedChildrenSelector
        selectedChildIds={selectedChildIds}
        onToggleChild={handleToggleChild}
        onAddChild={handleAddChild}
        childrenCount={childrenCount}
        setChildrenCount={setChildrenCount}
      />

      {/* Pre-selected Notification Banner */}
      <div className="bg-[#EEF1F8] rounded-[20px] p-4 py-3 flex items-center gap-3.5 ">
        <div className="w-7 h-7 rounded-full bg-[#34353B] text-white flex items-center justify-center shrink-0">
          <Info className="w-4 h-4 stroke-[3.5]" />
        </div>
        <div className="text-[11px] md:text-[13px] text-[#34353B]">
          <strong className="font-bold text-[#34353B]">
            We've pre-selected {childrenCount} from your profile.
          </strong>{' '}
          <span className="font-normal text-[#34353B] block">Each child gets their own age group & kit.</span>
        </div>
      </div>

      {/* Desktop / Tablet Navigation Buttons Row */}
      <div className="hidden sm:flex items-center justify-between pt-6 border-t border-[#E4E9F4]">
        <button
          type="button"
          onClick={onBack}
          className="text-[#042C89] hover:text-[#002B9A] font-bold text-[14px] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onContinue}
          className="bg-[#042C89] hover:bg-[#00227A] min-w-[290px] text-white font-bold text-[17px] py-3.5 px-10 rounded-full flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* Mobile Sticky / Full-width Button */}
      <div className="block sm:hidden pt-2">
        <button
          type="button"
          onClick={onContinue}
          className="w-full h-[54px] rounded-full bg-[#002B9A] hover:bg-[#00227A] text-white font-semibold text-[17px] flex items-center justify-center gap-2 shadow-sm active:scale-98 cursor-pointer"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4 stroke-[3]" />
        </button>
      </div>
    </div>
  );
}

export default Step1ChildrenCount;
