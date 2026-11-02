import { createContext, useContext, useState, useCallback } from "react";

const SkillContext = createContext();

export const useSkill = () => useContext(SkillContext);

export const SkillProvider = ({ children }) => {
    const [skills, setSkills] = useState([]);
    const [apiSummary, setApiSummary] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const getBaseUrl = () => {
        const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/";
        return rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;
    };

    /**
     * Fetch skills strictly from the provided GET /api/parent/skills API
     * Query params: ?studentId=...&level=...
     */
    const fetchSkills = useCallback(async (studentId, level) => {
        const token = localStorage.getItem("parentToken");
        const primaryBase = getBaseUrl();

        setLoading(true);
        setError(null);

        const params = new URLSearchParams();
        if (studentId) params.append("studentId", studentId);
        if (level) params.append("level", level);
        const queryString = params.toString() ? `?${params.toString()}` : "";

        const headers = {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };

        let responseData = null;
        let lastError = null;

        try {
            const res = await fetch(`${primaryBase}api/parent/skills${queryString}`, {
                method: "GET",
                headers,
            });
            if (res.ok) {
                const json = await res.json();
                responseData = json?.data ?? json;
            } else if (!primaryBase.includes("localhost:5000")) {
                // If primary base fails, try local port 5000
                try {
                    const localRes = await fetch(`http://localhost:5000/api/parent/skills${queryString}`, {
                        method: "GET",
                        headers,
                    });
                    if (localRes.ok) {
                        const localJson = await localRes.json();
                        responseData = localJson?.data ?? localJson;
                    } else {
                        const errJson = await localRes.json().catch(() => null);
                        lastError = errJson?.message || errJson?.error || `Request failed (${localRes.status})`;
                    }
                } catch (e) {
                    lastError = e?.message;
                }
            } else {
                const errJson = await res.json().catch(() => null);
                lastError = errJson?.message || errJson?.error || `Request failed (${res.status})`;
            }
        } catch (err) {
            lastError = err?.message || "Network error fetching skills.";
            if (!primaryBase.includes("localhost:5000")) {
                try {
                    const localRes = await fetch(`http://localhost:5000/api/parent/skills${queryString}`, {
                        method: "GET",
                        headers,
                    });
                    if (localRes.ok) {
                        const localJson = await localRes.json();
                        responseData = localJson?.data ?? localJson;
                        lastError = null;
                    }
                } catch (_) {}
            }
        }

        if (responseData) {
            if (responseData.summary) {
                setApiSummary(responseData.summary);
            }
            setSkills(responseData);
            setLoading(false);
            return responseData;
        } else {
            setError(lastError || "Failed to load skills.");
            setSkills([]);
            setLoading(false);
            return null;
        }
    }, []);

    /**
     * PUT /api/parent/skills/progress
     */
    const updateSkillProgress = useCallback(async (progressPayload) => {
        const token = localStorage.getItem("parentToken");
        const primaryBase = getBaseUrl();

        const headers = {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };

        try {
            const res = await fetch(`${primaryBase}api/parent/skills/progress`, {
                method: "PUT",
                headers,
                body: JSON.stringify(progressPayload),
            });
            if (res.ok) {
                return await res.json();
            }
            if (!primaryBase.includes("localhost:5000")) {
                const localRes = await fetch("http://localhost:5000/api/parent/skills/progress", {
                    method: "PUT",
                    headers,
                    body: JSON.stringify(progressPayload),
                });
                if (localRes.ok) {
                    return await localRes.json();
                }
            }
            const errJson = await res.json().catch(() => null);
            throw new Error(errJson?.message || errJson?.error || "Failed to update skill progress.");
        } catch (err) {
            console.error("Error updating skill progress:", err);
            throw err;
        }
    }, []);

    return (
        <SkillContext.Provider
            value={{
                skills,
                apiSummary,
                loading,
                error,
                fetchSkills,
                updateSkillProgress,
                setSkills,
            }}
        >
            {children}
        </SkillContext.Provider>
    );
};
