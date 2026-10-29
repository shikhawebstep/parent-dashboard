import React from 'react';
import InfoField from '../common/InfoField';
import FamilyCardHeader from '../common/FamilyCardHeader';
import AddCardButton from '../common/AddCardButton';
import { CARD_CLASS, GRID_CLASS, SECOND_PARENT } from '../constants/familyData';
import { showSuccess } from '../../../../utils/swalHelper';

const ParentsTab = ({
  primaryParentName,
  primaryParentEmail,
  primaryParentPhone,
  parentData,
}) => (
  <div className="space-y-5">
    {/* Main Account Holder */}
    <div className={CARD_CLASS}>
      <FamilyCardHeader title={primaryParentName} subtitle="Main account holder · Mum" />
      <div className={GRID_CLASS}>
        <InfoField label="First name" value={parentData?.firstName || "Sarah"} />
        <InfoField label="Last name" value={parentData?.lastName || "Smith"} />
        <InfoField
          label="Email (your login)"
          value={primaryParentEmail}
          action={
            <button
              type="button"
              className="text-[11px] font-bold text-[#00A6E3] hover:underline cursor-pointer shrink-0"
            >
              Change
            </button>
          }
        />
        <InfoField label="Mobile" value={primaryParentPhone} />
        <InfoField label="Relationship to Leo and Mia" value="Mum" />
        <InfoField label="How did you hear about us?" value="Google search" />
      </div>
    </div>

    {/* Second Parent */}
    <div className={CARD_CLASS}>
      <FamilyCardHeader title={SECOND_PARENT.name} subtitle={SECOND_PARENT.subtitle} />
      <div className={GRID_CLASS}>
        <InfoField label="Email" value={SECOND_PARENT.email} />
        <InfoField label="Mobile" value={SECOND_PARENT.mobile} />
      </div>
    </div>

    <AddCardButton
      label="Add another parent or carer"
      onClick={() => showSuccess("Add Parent", "Opening parent registration...")}
    />
  </div>
);

export default ParentsTab;
