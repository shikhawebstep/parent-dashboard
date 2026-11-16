import React from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import InfoField from '../common/InfoField';
import FamilyCardHeader from '../common/FamilyCardHeader';
import AvatarBadge from '../common/AvatarBadge';
import SwitchToggle from '../common/SwitchToggle';
import AddCardButton from '../common/AddCardButton';
import { CARD_CLASS, GRID_CLASS } from '../constants/familyData';

const formatDob = (student) => {
  if (student.dateOfBirthFormatted) return student.dateOfBirthFormatted;
  const dob = student.dateOfBirth;
  if (!dob) return "-";
  const parts = String(dob).split(/[-/]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      return `${parts[2]} / ${parts[1]} / ${parts[0]}`;
    }
    return `${parts[0]} / ${parts[1]} / ${parts[2]}`;
  }
  return dob;
};

const formatDay = (day) => {
  if (!day) return "";
  const d = String(day).trim();
  return d.charAt(0).toUpperCase() + d.slice(1, 3).toLowerCase();
};

const formatTime = (time) => {
  if (!time) return "";
  return String(time).replace(/\s+/g, "").toLowerCase();
};

const formatClass = (activeClass) => {
  if (!activeClass) return "-";
  const dayTime = [formatDay(activeClass.day), formatTime(activeClass.startTime)]
    .filter(Boolean)
    .join(" ");
  const label = [
    activeClass.venueName,
    dayTime,
    activeClass.className || activeClass.ageGroup,
  ]
    .filter(Boolean)
    .join(" · ");
  return label || "-";
};

const formatMemberSince = (value) => {
  if (!value) return "";
  const text = String(value).trim();
  return /^member since/i.test(text) ? text : `Member since ${text}`;
};

const NO_MEDICAL_VALUES = ["na", "n/a", "none", "no", "nil", "-"];

const ChildrenTab = ({
  students = [],
  consents = {},
  onToggleConsent,
  onEditStudent,
  onAddStudent,
}) => (
  <div className="space-y-3.5 sm:space-y-5">
    {students.length > 0 ? (
      students.map((student, index) => {
        const firstName = student.studentFirstName || student.firstName || "";
        const lastName = student.studentLastName || student.lastName || "";
        const fullName = [firstName, lastName].filter(Boolean).join(" ") || "Child";
        const studentId = student.adminMetaId || student.id || student._id || index;

        const age = student.age;
        const gender = student.gender
          ? student.gender.toLowerCase() === "male"
            ? "Boy"
            : student.gender.toLowerCase() === "female"
            ? "Girl"
            : student.gender
          : "";

        const subtitleParts = [];
        if (age) subtitleParts.push(`Age ${age}`);
        if (gender) subtitleParts.push(gender);
        const memberSince = formatMemberSince(student.memberSince);
        if (memberSince) subtitleParts.push(memberSince);
        const subtitle = subtitleParts.join(" · ") || "Registered student";

        const classLabel = formatClass(student.activeClass);
        const level = student.level || "-";
        const kitSize = student.kitSize || "-";
        const levelKitSize = [student.level, student.kitSize].filter((v) => v && v !== "-").join(" · ") || "-";

        const medicalInfo = (student.medicalInformation || "").trim();
        const hasMedicalAlert =
          medicalInfo && !NO_MEDICAL_VALUES.includes(medicalInfo.toLowerCase());

        const pronoun =
          gender.toLowerCase() === "boy"
            ? "his"
            : gender.toLowerCase() === "girl"
            ? "her"
            : firstName
            ? `${firstName}'s`
            : "their";

        const letter = (firstName || "C").charAt(0).toUpperCase();
        const avatarBg =
          index % 2 === 0
            ? "#00A6E3"
            : "#00D084";

        const consentOn = consents[studentId] ?? student.photoConsent ?? true;

        return (
          <div key={studentId} className={CARD_CLASS}>
            <FamilyCardHeader
              avatar={<AvatarBadge letter={letter} color={avatarBg} />}
              title={fullName}
              subtitle={subtitle}
              onEdit={() => onEditStudent?.(student)}
            />

            {/* Desktop Fields Grid */}
            <div className={`hidden sm:grid ${GRID_CLASS}`}>
              <InfoField label="Date of birth" value={formatDob(student)} />
              <InfoField label="Class" value={classLabel} />
              <InfoField label="Level" value={level} />
              <InfoField label="Kit size" value={kitSize} />

              {hasMedicalAlert && (
                <div className="sm:col-span-2 bg-[#FEF3D9] rounded-xl px-4 py-3 flex items-center gap-3 text-xs text-[#92400E]">
                  <span className="w-[22px] h-[22px] rounded-full bg-[#B45309] text-white text-[12px] font-extrabold flex items-center justify-center shrink-0">
                    !
                  </span>
                  <p className="leading-snug">
                    <span className="font-bold block">{medicalInfo}</span>
                    <span className="font-medium block">
                      Only shared with {firstName || "child"}&apos;s coaches.
                    </span>
                  </p>
                </div>
              )}
            </div>

            {/* Mobile Fields: Class, Level · kit size, and Medical alert */}
            <div className="sm:hidden flex flex-col gap-2.5">
              <InfoField label="Class" value={classLabel} />
              <InfoField label="Level · kit size" value={levelKitSize} />

              {hasMedicalAlert && (
                <div className="bg-[#FFF8E6] rounded-xl p-2.5 flex items-center gap-2.5 text-[#9A5B00]">
                  <span className="w-5 h-5 rounded-full bg-[#9A5B00] text-white flex items-center justify-center shrink-0">
                    <AlertCircle size={13} className="text-white" strokeWidth={2.5} />
                  </span>
                  <p className="leading-tight">
                    <span className="font-bold text-[11px] block text-[#8A4A00]">
                      {medicalInfo}
                    </span>
                    <span className="text-[10px] block text-[#B07228] font-medium">
                      Only shared with {pronoun} coaches.
                    </span>
                  </p>
                </div>
              )}
            </div>

            <SwitchToggle
              spacing="mt-3.5 sm:mt-4"
              on={consentOn}
              onChange={() => onToggleConsent?.(studentId)}
              label={
                <>
                  <span className="sm:hidden">{firstName || "Child"} can appear in Samba photos/videos</span>
                  <span className="hidden sm:inline">{firstName || "Child"} can appear in Samba photos and videos</span>
                </>
              }
            />
          </div>
        );
      })
    ) : (
      <div className={`${CARD_CLASS} text-center py-10`}>
        <p className="text-[#797A88] text-sm">No children registered yet.</p>
      </div>
    )}

    {/* Mobile CTA: Solid green Add a child button */}
    <div className="sm:hidden pt-1">
      <button
        type="button"
        onClick={onAddStudent}
        className="w-full h-12 bg-[#00D084] hover:bg-[#00b875] text-[#042C89] font-bold text-sm rounded-full flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99] cursor-pointer"
      >
        <Plus size={16} strokeWidth={2.5} />
        <span>Add a child</span>
      </button>
    </div>

    {/* Desktop CTA: Dashed button */}
    <div className="hidden sm:block">
      <AddCardButton
        label="Add another child"
        onClick={onAddStudent}
      />
    </div>
  </div>
);

export default ChildrenTab;