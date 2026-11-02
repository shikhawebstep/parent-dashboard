import { useState, useEffect, useCallback } from 'react';

export const useFamily = () => {
  const [activeTab, setActiveTab] = useState('Parents');
  const [familyData, setFamilyData] = useState({
    parents: [],
    students: [],
    emergency: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [consents, setConsents] = useState({});

  const fetchFamilyData = useCallback(async () => {
    setLoading(true);
    setError(null);

    const token =
      localStorage.getItem("parentToken") ||
      localStorage.getItem("parent_token") ||
      localStorage.getItem("token");

    if (!token) {
      setLoading(false);
      setError("Authentication required. Please log in again.");
      return;
    }

    const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
    const primaryBase = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

    try {
      let response;
      try {
        response = await fetch(`${primaryBase}api/parent/my-family`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      } catch (fetchErr) {
        if (!primaryBase.includes("localhost:5000")) {
          try {
            response = await fetch("http://localhost:5000/api/parent/my-family", {
              method: "GET",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            });
          } catch {
            throw fetchErr;
          }
        } else {
          throw fetchErr;
        }
      }

      let resJson = {};
      try {
        resJson = await response.json();
      } catch {
        resJson = {};
      }

      if (!response.ok || resJson?.status === false) {
        throw new Error(resJson?.message || "Failed to load family data.");
      }

      const data = resJson?.data || resJson;

      // Extract parents
      let parents = [];
      if (Array.isArray(data?.parents)) {
        parents = data.parents;
      } else if (Array.isArray(data?.adminMeta?.parents)) {
        parents = data.adminMeta.parents;
      } else if (data?.parent) {
        parents = [data.parent];
      }

      // Extract students
      let students = [];
      if (Array.isArray(data?.students)) {
        students = data.students;
      } else if (Array.isArray(data?.children)) {
        students = data.children;
      } else if (Array.isArray(data?.adminMeta?.students)) {
        students = data.adminMeta.students;
      }

      // Extract emergency contact
      let emergency = null;
      if (data?.emergency) {
        emergency = data.emergency;
      } else if (Array.isArray(data?.emergencyContacts) && data.emergencyContacts.length > 0) {
        emergency = data.emergencyContacts[0];
      } else if (data?.adminMeta?.emergency) {
        emergency = data.adminMeta.emergency;
      }

      setFamilyData({
        parents,
        students,
        emergency,
      });

      // Initialize consents map for students
      const initialConsents = {};
      students.forEach((s, idx) => {
        const id = s.id || s.adminMetaId || idx;
        initialConsents[id] = s.photoConsent !== undefined ? !!s.photoConsent : true;
      });
      setConsents(initialConsents);
    } catch (err) {
      console.error("Error loading family data:", err);
      setError(err?.message || "Unable to load family data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFamilyData();
  }, [fetchFamilyData]);

  const toggleConsent = (studentId) => {
    setConsents((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
  };

  return {
    activeTab,
    setActiveTab,
    loading,
    error,
    familyData,
    fetchFamilyData,
    consents,
    toggleConsent,
  };
};

export default useFamily;
