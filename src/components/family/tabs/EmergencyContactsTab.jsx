import React from 'react';
import InfoField from '../common/InfoField';
import FamilyCardHeader from '../common/FamilyCardHeader';
import { CARD_CLASS, GRID_CLASS } from '../constants/familyData';

const EmergencyContactsTab = ({ emergency, onEditEmergency }) => {
  const contacts = Array.isArray(emergency)
    ? emergency
    : emergency && typeof emergency === 'object' && Object.keys(emergency).length > 0
    ? [emergency]
    : [];

  return (
    <div className="space-y-5">
      {contacts.length > 0 ? (
        contacts.map((contact, index) => {
          const firstName = contact.emergencyFirstName || contact.firstName || "";
          const lastName = contact.emergencyLastName || contact.lastName || "";
          const fullName = [firstName, lastName].filter(Boolean).join(" ") || "Emergency Contact";
          const mobile = contact.emergencyPhoneNumber || contact.phoneNumber || contact.phone || "-";
          const relation = contact.emergencyRelation || contact.relationship || "Emergency Contact";

          return (
            <div key={contact.id || contact.emergencyId || index} className={CARD_CLASS}>
              <FamilyCardHeader
                title={fullName}
                subtitle={`${relation} · Primary emergency contact`}
                onEdit={() => onEditEmergency?.(contact)}
              />
              <div className={GRID_CLASS}>
                <InfoField label="Mobile" value={mobile} />
                <InfoField label="Relationship to child" value={relation} />
              </div>
            </div>
          );
        })
      ) : (
        <div className={`${CARD_CLASS} text-center py-10`}>
          <p className="text-[#797A88] text-sm">No emergency contact details on file.</p>
        </div>
      )}

      {/* Note: Per specification, emergency contacts cannot be added, so Add button is removed */}
    </div>
  );
};

export default EmergencyContactsTab;
