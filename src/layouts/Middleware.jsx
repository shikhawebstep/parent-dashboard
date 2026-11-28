import React, { useEffect, useState } from "react";
import axios from "axios";
import Loader from "../components/Loader";
import { setPendingRedirectUrl, clearPendingRedirectUrl } from "../../utils/redirectHelper";

const Middleware = ({ children }) => {
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const verifyAuth = async () => {
            const token = localStorage.getItem("parentToken");
            const API_URL = import.meta.env.VITE_API_BASE_URL;

            // ✅ include the query string, not just the path
            const currentPath = window.location.pathname + window.location.search;
            const searchParams = new URLSearchParams(window.location.search);
            const isBookMembershipRoute =
                window.location.pathname.startsWith("/book-membership") ||
                window.location.pathname.startsWith("/book-a-membership");
            const isHolidayCampHandoffRoute =
                window.location.pathname.startsWith("/holiday-camps") ||
                window.location.pathname.startsWith("/book-camp") ||
                window.location.pathname.startsWith("/waiting-list/confirmed") ||
                window.location.pathname.startsWith("/holiday-waiting-list/confirmed");
            const hasHandoffCode = Boolean(searchParams.get("code"));

            // Allow /book-membership and /holiday-camps/booking through when ?code= is present so exchange-handoff can auto-login
            if ((isBookMembershipRoute || isHolidayCampHandoffRoute) && hasHandoffCode) {
                clearPendingRedirectUrl();
                setLoading(false);
                return;
            }

            if (!token) {
                setPendingRedirectUrl(currentPath);
                window.location.replace(
                    `/auth/login?redirect=${encodeURIComponent(currentPath)}`
                );
                return;
            }

            try {
                const result = await axios.get(
                    `${API_URL}api/parent/auth/login/verify`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );
                localStorage.setItem("parentData", JSON.stringify(result?.data?.admin));
                if (window.location.pathname.startsWith("/book-membership")) {
                    clearPendingRedirectUrl();
                }
                setLoading(false);
            } catch {
                localStorage.removeItem("parentToken");
                setPendingRedirectUrl(currentPath);
                window.location.replace(
                    `/auth/login?redirect=${encodeURIComponent(currentPath)}`
                );
            }
        };

        verifyAuth();
    }, []);

    if (loading) return <Loader />;

    return <>{children}</>;
};

export default Middleware;