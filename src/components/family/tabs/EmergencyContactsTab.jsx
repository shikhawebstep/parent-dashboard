import React from 'react';
import InfoField from '../common/InfoField';
import FamilyCardHeader from '../common/FamilyCardHeader';
import AddCardButton from '../common/AddCardButton';
import { CARD_CLASS, GRID_CLASS, EMERGENCY_CONTACT } from '../constants/familyData';
import { showSuccess } from '../../../../utils/swalHelper';

const EmergencyContactsTab = () => (
  <div className="space-y-5">
    <div className={CARD_CLASS}>
      <FamilyCardHeader
        title={EMERGENCY_CONTACT.name}
        subtitle={EMERGENCY_CONTACT.subtitle}
      />
      <div className={GRID_CLASS}>
        <InfoField label="Mobile" value={EMERGENCY_CONTACT.mobile} />
        <InfoField label="Relationship to child" value={EMERGENCY_CONTACT.relationship} />
      </div>
    </div>

    <AddCardButton
      label="Add another emergency contact"
      onClick={() => showSuccess("Add Emergency Contact", "Opening form...")}
    />
  </div>
);

export default EmergencyContactsTab;
