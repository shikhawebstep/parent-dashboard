import React from 'react';
import Loader from '../../components/Loader';
import useFamily from '../../components/family/hooks/useFamily';
import FamilyHeader from '../../components/family/common/FamilyHeader';
import FamilyTabs from '../../components/family/common/FamilyTabs';
import ParentsTab from '../../components/family/tabs/ParentsTab';
import ChildrenTab from '../../components/family/tabs/ChildrenTab';
import EmergencyContactsTab from '../../components/family/tabs/EmergencyContactsTab';

const MyFamily = () => {
  const {
    activeTab,
    setActiveTab,
    loading,
    parentData,
    primaryParentName,
    primaryParentEmail,
    primaryParentPhone,
    leoConsent,
    setLeoConsent,
    miaConsent,
    setMiaConsent,
  } = useFamily();

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* HEADER */}
      <FamilyHeader activeTab={activeTab} />

      {/* TABS PILL CONTAINER */}
      <FamilyTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {/* TAB CONTENT: PARENTS */}
      {activeTab === 'Parents' && (
        <ParentsTab
          primaryParentName={primaryParentName}
          primaryParentEmail={primaryParentEmail}
          primaryParentPhone={primaryParentPhone}
          parentData={parentData}
        />
      )}

      {/* TAB CONTENT: CHILDREN */}
      {activeTab === 'Children' && (
        <ChildrenTab
          leoConsent={leoConsent}
          setLeoConsent={setLeoConsent}
          miaConsent={miaConsent}
          setMiaConsent={setMiaConsent}
        />
      )}

      {/* TAB CONTENT: EMERGENCY CONTACTS */}
      {activeTab === 'Emergency contacts' && <EmergencyContactsTab />}
    </div>
  );
};

export default MyFamily;