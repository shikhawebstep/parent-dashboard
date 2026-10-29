import React from 'react';
import InfoField from '../common/InfoField';
import FamilyCardHeader from '../common/FamilyCardHeader';
import AvatarBadge from '../common/AvatarBadge';
import SwitchToggle from '../common/SwitchToggle';
import { CARD_CLASS, GRID_CLASS } from '../constants/familyData';

const ChildrenTab = ({
  leoConsent,
  setLeoConsent,
  miaConsent,
  setMiaConsent,
}) => (
  <div className="space-y-5">
    {/* Leo */}
    <div className={CARD_CLASS}>
      <FamilyCardHeader
        avatar={<AvatarBadge letter="L" color="linear-gradient(135deg,#00B4F0,#0095D6)" />}
        title="Leo Smith"
        subtitle="Age 5 · Boy · Member since Oct 2026"
      />
      <div className={GRID_CLASS}>
        <InfoField label="Date of birth" value="14 / 03 / 2021" />
        <InfoField label="Class" value="Wimbledon · Tue 4:00pm · 4–5 Years" />
        <InfoField label="Level" value="Beginners" />
        <InfoField label="Kit size" value="S (4–5 yrs)" />

        {/* Allergy Alert */}
        <div className="sm:col-span-2 bg-[#FEF3D9] rounded-xl p-3 flex items-center gap-3 text-xs text-[#92400E]">
          <span className="w-[22px] h-[22px] rounded-full bg-[#B45309] text-white text-[12px] font-extrabold flex items-center justify-center shrink-0">
            !
          </span>
          <p className="leading-snug">
            <span className="font-bold block">Nut allergy. EpiPen in his bag.</span>
            <span className="font-medium block">Only shared with Leo&apos;s coaches.</span>
          </p>
        </div>
      </div>

      <SwitchToggle
        spacing="mt-2.5"
        on={leoConsent}
        onChange={() => setLeoConsent(!leoConsent)}
        label="Leo can appear in Samba photos and videos"
      />
    </div>

    {/* Mia */}
    <div className={CARD_CLASS}>
      <FamilyCardHeader
        avatar={<AvatarBadge letter="M" color="#00D084" />}
        title="Mia Smith"
        subtitle="Age 7 · Girl · Member since Sep 2025"
      />
      <div className={GRID_CLASS}>
        <InfoField label="Date of birth" value="02 / 06 / 2019" />
        <InfoField label="Class" value="Greenwich · Sat 9:00am · 6–7 Years" />
        <InfoField label="Level" value="Intermediate" />
        <InfoField label="Kit size" value="M (6–7 yrs)" />
      </div>

      <SwitchToggle
        spacing="mt-7"
        on={miaConsent}
        onChange={() => setMiaConsent(!miaConsent)}
        label="Mia can appear in Samba photos and videos"
      />
    </div>
  </div>
);

export default ChildrenTab;
