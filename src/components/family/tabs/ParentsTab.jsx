import React from 'react';
import InfoField from '../common/InfoField';
import FamilyCardHeader from '../common/FamilyCardHeader';
import AddCardButton from '../common/AddCardButton';
import { CARD_CLASS, GRID_CLASS } from '../constants/familyData';

const formatNames = (names = []) => {
  const list = names.filter(Boolean);
  if (list.length === 0) return "child";
  if (list.length === 1) return list[0];
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
};

const ParentsTab = ({
  parents = [],
  childrenList = [],
  onEditParent,
  onAddParent,
}) => {
  const childNames = formatNames(
    childrenList.map((c) => c.firstName || c.studentFirstName || c.childFirstName || c.name)
  );

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {parents.length > 0 ? (
        parents.map((parent, index) => {
          const firstName = parent.parentFirstName || parent.firstName || "";
          const lastName = parent.parentLastName || parent.lastName || "";
          const fullName = [firstName, lastName].filter(Boolean).join(" ") || "Parent";
          const email = parent.parentEmail || parent.email || "-";
          const phone = parent.parentPhoneNumber || parent.phoneNumber || parent.phone || "-";
          const relation = parent.relationToChild || parent.relationship || "Parent";
          const hearAbout =
            parent.howDidYouHear || parent.hearAboutUs || parent.referralSource || "-";
          const canBookAndPay = !!(parent.canBookAndPay || parent.canBook);
          const isMain = index === 0;

          const subtitle = isMain
            ? `Main account holder · ${relation}`
            : ["Second parent", relation, canBookAndPay ? "can book and pay" : null]
                .filter(Boolean)
                .join(" · ");

          return (
            <div key={parent.id || parent.parentId || index} className={CARD_CLASS}>
              <FamilyCardHeader
                title={fullName}
                subtitle={subtitle}
                onEdit={() => onEditParent?.(parent)}
              />

              {/* Desktop layout: multi-column grid */}
              <div className={`hidden sm:grid ${GRID_CLASS}`}>
                {isMain && (
                  <>
                    <InfoField label="First name" value={firstName || "-"} />
                    <InfoField label="Last name" value={lastName || "-"} />
                  </>
                )}

                <InfoField
                  label={isMain ? "Email (your login)" : "Email"}
                  value={email}
                  action={
                    isMain ? (
                      <button
                        type="button"
                        onClick={() => onEditParent?.(parent)}
                        className="text-[13px] font-bold text-[#00A6E3] hover:underline cursor-pointer shrink-0"
                      >
                        Change
                      </button>
                    ) : undefined
                  }
                />
                <InfoField label="Mobile" value={phone} />

                {isMain && (
                  <>
                    <InfoField label={`Relationship to ${childNames}`} value={relation} />
                    <InfoField label="How did you hear about us?" value={hearAbout} />
                  </>
                )}
              </div>

              {/* Mobile layout: single-column exact match to screenshot */}
              <div className="sm:hidden flex flex-col gap-2.5">
                {isMain ? (
                  <>
                    <InfoField label="First name" value={firstName || "-"} />
                    <InfoField
                      label="Email (your login)"
                      value={email}
                      action={
                        <button
                          type="button"
                          onClick={() => onEditParent?.(parent)}
                          className="text-[11px] font-bold text-[#00A6E3] hover:underline cursor-pointer shrink-0"
                        >
                          Change
                        </button>
                      }
                    />
                    <InfoField label="Mobile" value={phone} />
                    <InfoField label="How did you hear about us?" value={hearAbout} />
                  </>
                ) : (
                  <InfoField label="Mobile" value={phone} />
                )}
              </div>
            </div>
          );
        })
      ) : (
        <div className={`${CARD_CLASS} text-center py-10`}>
          <p className="text-[#797A88] text-sm">No parents or carers registered yet.</p>
        </div>
      )}

      <AddCardButton
        label="Add another parent or carer"
        mobileLabel="Add a parent or carer"
        onClick={onAddParent}
      />
    </div>
  );
};

export default ParentsTab;