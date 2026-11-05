import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";
import { showError } from "../../utils/swalHelper";

const FeedbackContext = createContext();

export const useFeedback = () => useContext(FeedbackContext);

export const FeedbackProvider = ({ children }) => {
    const [feedback, setFeedback] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchFeedbackData = useCallback(async () => {
        const token =
            localStorage.getItem("parentToken") ||
            localStorage.getItem("token") ||
            localStorage.getItem("parent_token");
        const rawBase = import.meta.env.VITE_API_BASE_URL || "https://api.grabbite.com/";
        const API_URL = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

        if (!token) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const response = await axios.get(`${API_URL}api/parent/feedback/list`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const resData = response?.data;
            const feedbacksList =
                resData?.data?.feedbacks ??
                resData?.data?.rows ??
                resData?.feedbacks ??
                resData?.data ??
                (Array.isArray(resData) ? resData : []);

            setFeedback(feedbacksList);
        } catch (err) {
            console.error("Error fetching feedback:", err);
            const errorMessage =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Something went wrong while fetching feedback.";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    }, []);

    return (
        <FeedbackContext.Provider
            value={{
                feedback,
                loading,
                error,
                fetchFeedbackData,
                setFeedback,
            }}
        >
            {children}
        </FeedbackContext.Provider>
    );
};
