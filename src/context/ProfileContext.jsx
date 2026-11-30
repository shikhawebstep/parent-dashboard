import { createContext, useContext, useState, useCallback } from "react";
import axios from "axios";
import { showError, showSuccess } from "../../utils/swalHelper";

const ProfileContext = createContext();

export const useProfile = () => useContext(ProfileContext);

export const ProfileProvider = ({ children }) => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);


    const fetchProfileData = useCallback(async () => {
        const token = localStorage.getItem("parentToken");
        let parentData = null;
        try {
            parentData = JSON.parse(localStorage.getItem("parentData") || "null");
        } catch (_) {}
        const parentId = parentData?.id;
        const rawApiUrl = import.meta.env.VITE_API_BASE_URL || "https://api.grabbite.com";
        const cleanApiUrl = rawApiUrl.replace(/\/+$/, "");

        if (!token || !parentId) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const response = await axios.get(
                `${cleanApiUrl}/api/parent/account-profile/${parentId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            setProfile(response.data?.data ?? response.data);
        } catch (err) {
            console.error("Error fetching profile:", err);

            const errorMessage =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Something went wrong while fetching profile.";

            setError(errorMessage);
            showError("Error", errorMessage);
        } finally {
            setLoading(false);
        }
    }, []);

    const updateProfile = useCallback(async (updatedData) => {
        const token = localStorage.getItem("parentToken");
        const parentData = JSON.parse(localStorage.getItem("parentData"));
        const parentId = parentData?.id;
        const API_URL = import.meta.env.VITE_API_BASE_URL;

        if (!token || !parentId) return;

        setLoading(true);
        setError(null);

        try {
            const useAccountProfileEndpoint = updatedData?.serviceType === "weekly class" || updatedData?.serviceType === "holiday camp";
            const url = useAccountProfileEndpoint
                ? `${API_URL}api/parent/account-profile/booking/update`
                : `${API_URL}api/parent/holiday/booking/update/${parentId}`;

            const response = await axios.put(
                url,
                updatedData, // ✅ data goes here
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            await fetchProfileData();
            showSuccess("Profile updated successfully!");
        } catch (err) {
            console.error("Error updating profile:", err);

            const errorMessage =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Something went wrong while updating profile.";

            setError(errorMessage);

            showError("Error", errorMessage);
        } finally {
            setLoading(false);
        }
    }, [fetchProfileData]);

    return (
        <ProfileContext.Provider
            value={{
                profile,
                loading,
                error,
                fetchProfileData,
                setProfile,
                updateProfile
            }}
        >
            {children}
        </ProfileContext.Provider>
    );
};
