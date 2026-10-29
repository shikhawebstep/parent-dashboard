import { useState } from 'react';
import { useProfile } from '../../../context/ProfileContext';

export const useFamily = () => {
  const [activeTab, setActiveTab] = useState('Parents');
  const { profile, loading } = useProfile();
  const [leoConsent, setLeoConsent] = useState(true);
  const [miaConsent, setMiaConsent] = useState(false);

  let parentData = null;
  try {
    parentData = JSON.parse(localStorage.getItem("parentData"));
  } catch {
    parentData = null;
  }

  const primaryParentName = parentData?.firstName
    ? `${parentData.firstName} ${parentData.lastName || "Smith"}`
    : "Sarah Smith";

  const primaryParentEmail = parentData?.email || "sarah@email.com";
  const primaryParentPhone = parentData?.phoneNumber || "+44 07700 900123";

  return {
    activeTab,
    setActiveTab,
    loading,
    profile,
    parentData,
    primaryParentName,
    primaryParentEmail,
    primaryParentPhone,
    leoConsent,
    setLeoConsent,
    miaConsent,
    setMiaConsent,
  };
};

export default useFamily;
