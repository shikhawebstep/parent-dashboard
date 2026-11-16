import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Loader from '../../components/Loader';
import useFamily from '../../components/family/hooks/useFamily';
import FamilyHeader from '../../components/family/common/FamilyHeader';
import FamilyTabs from '../../components/family/common/FamilyTabs';
import ParentsTab from '../../components/family/tabs/ParentsTab';
import ChildrenTab from '../../components/family/tabs/ChildrenTab';
import EmergencyContactsTab from '../../components/family/tabs/EmergencyContactsTab';
import StudentModal from '../../components/family/modals/StudentModal';
import ParentModal from '../../components/family/modals/ParentModal';
import EmergencyModal from '../../components/family/modals/EmergencyModal';

const MyFamily = () => {
  const {
    activeTab,
    setActiveTab,
    loading,
    error,
    familyData,
    fetchFamilyData,
    consents,
    toggleConsent,
  } = useFamily();

  // Modal States
  const [studentModal, setStudentModal] = useState({ open: false, student: null });
  const [parentModal, setParentModal] = useState({ open: false, parent: null });
  const [emergencyModal, setEmergencyModal] = useState({ open: false, contact: null });

  if (loading) {
    return <Loader />;
  }

  const handleEditParent = (parent) => {
    setParentModal({ open: true, parent });
  };

  const handleAddParent = () => {
    setParentModal({ open: true, parent: null });
  };

  const handleEditStudent = (student) => {
    setStudentModal({ open: true, student });
  };

  const handleAddStudent = () => {
    setStudentModal({ open: true, student: null });
  };

  const handleEditEmergency = (contact) => {
    setEmergencyModal({ open: true, contact });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* HEADER */}
      <FamilyHeader activeTab={activeTab} onAddChild={handleAddStudent} />

      {/* ERROR BANNER IF ANY */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-[24px] p-6 text-center max-w-xl mx-auto mb-8 shadow-sm">
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3 text-red-600">
            <AlertCircle size={22} />
          </div>
          <h3 className="text-lg font-bold text-red-900 mb-1 font-poppins">
            Unable to load family details
          </h3>
          <p className="text-sm text-red-700 mb-4">{error}</p>
          <button
            onClick={fetchFamilyData}
            className="h-10 px-6 rounded-full bg-[#042C89] hover:bg-[#032063] text-white font-bold text-xs transition cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* TABS PILL CONTAINER */}
      <FamilyTabs activeTab={activeTab} onTabChange={setActiveTab} />

      {/* TAB CONTENT: PARENTS */}
      {activeTab === 'Parents' && (
        <ParentsTab
          parents={familyData.parents}
          childrenList={familyData.students}
          onEditParent={handleEditParent}
          onAddParent={handleAddParent}
        />
      )}

      {/* TAB CONTENT: CHILDREN */}
      {activeTab === 'Children' && (
        <ChildrenTab
          students={familyData.students}
          consents={consents}
          onToggleConsent={toggleConsent}
          onEditStudent={handleEditStudent}
          onAddStudent={handleAddStudent}
        />
      )}

      {/* TAB CONTENT: EMERGENCY CONTACTS */}
      {activeTab === 'Emergency contacts' && (
        <EmergencyContactsTab
          emergency={familyData.emergency}
          onEditEmergency={handleEditEmergency}
        />
      )}

      {/* MODALS */}
      <StudentModal
        isOpen={studentModal.open}
        student={studentModal.student}
        onClose={() => setStudentModal({ open: false, student: null })}
        onSuccess={fetchFamilyData}
      />

      <ParentModal
        isOpen={parentModal.open}
        parent={parentModal.parent}
        onClose={() => setParentModal({ open: false, parent: null })}
        onSuccess={fetchFamilyData}
      />

      <EmergencyModal
        isOpen={emergencyModal.open}
        contact={emergencyModal.contact}
        onClose={() => setEmergencyModal({ open: false, contact: null })}
        onSuccess={fetchFamilyData}
      />
    </div>
  );
};

export default MyFamily;
