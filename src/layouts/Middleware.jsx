import React, { useEffect, useState } from "react";
import axios from "axios";
import Loader from "../components/Loader";
import { setPendingRedirectUrl, clearPendingRedirectUrl } from "../../utils/redirectHelper";

const readUrlAuthToken = () => {
    try {
        // 1. Check URL hash (#authToken=...)
        const rawHash = window.location.hash || "";
        if (rawHash) {
            const hashParams = new URLSearchParams(rawHash.replace(/^#/, ""));
            const hashToken = hashParams.get("authToken") || "";
            if (hashToken && hashToken !== "null" && hashToken !== "undefined") {
                const clean = String(hashToken).replace(/^"|"$/g, "").trim();
                if (clean) {
                    localStorage.setItem("parentToken", clean);
                    localStorage.setItem("parent_token", clean);
                    localStorage.setItem("token", clean);
                    hashParams.delete("authToken");
                    const remainingHash = hashParams.toString();
                    const cleanUrl = `${window.location.pathname}${window.location.search}${remainingHash ? `#${remainingHash}` : ""}`;
                    window.history.replaceState(null, "", cleanUrl);
                    return clean;
                }
            }
        }

        // 2. Check query string (?authToken=...)
        const searchParams = new URLSearchParams(window.location.search || "");
        const queryToken = searchParams.get("authToken") || "";
        if (queryToken && queryToken !== "null" && queryToken !== "undefined") {
            const clean = String(queryToken).replace(/^"|"$/g, "").trim();
            if (clean) {
                localStorage.setItem("parentToken", clean);
                localStorage.setItem("parent_token", clean);
                localStorage.setItem("token", clean);
                searchParams.delete("authToken");
                const remainingSearch = searchParams.toString();
                const cleanUrl = `${window.location.pathname}${remainingSearch ? `?${remainingSearch}` : ""}${window.location.hash || ""}`;
                window.history.replaceState(null, "", cleanUrl);
                return clean;
            }
        }
        return "";
    } catch {
        return "";
    }
};

const readSanitizedToken = () => {
    const urlToken = readUrlAuthToken();
    if (urlToken) return urlToken;
    try {
        const raw =
            localStorage.getItem("parentToken") ||
            localStorage.getItem("parent_token") ||
            localStorage.getItem("token") ||
            "";
        if (!raw || raw === "null" || raw === "undefined") return "";
        return String(raw).replace(/^"|"$/g, "").trim();
    } catch {
        return "";
    }
};

const Middleware = ({ children }) => {
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const verifyAuth = async () => {
            const token = readSanitizedToken();
            const rawApiUrl = import.meta.env.VITE_API_BASE_URL || "https://api.grabbite.com";
            const cleanApiUrl = String(rawApiUrl).replace(/\/+$/, "");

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

            const isWaitingListOfferRoute =
                window.location.pathname.startsWith("/waiting-list-offer");
            const isOfferHandoffRoute =
                window.location.pathname.startsWith("/offer") ||
                window.location.pathname.startsWith("/my-offer") ||
                window.location.pathname.startsWith("/one-to-one/offer") ||
                window.location.pathname.startsWith("/birthday-party/offer");

            // Allow /book-membership, /holiday-camps/booking and offer routes through when ?code= is present so exchange-handoff can auto-login
            if ((isBookMembershipRoute || isHolidayCampHandoffRoute || isOfferHandoffRoute) && hasHandoffCode) {
                clearPendingRedirectUrl();
                setLoading(false);
                return;
            }

            if (!token) {
                if (isWaitingListOfferRoute) {
                    setLoading(false);
                    return;
                }
                setPendingRedirectUrl(currentPath);
                window.location.replace(
                    `/auth/login?redirect=${encodeURIComponent(currentPath)}`
                );
                return;
            }

            try {
                const result = await axios.get(
                    `${cleanApiUrl}/api/parent/auth/login/verify`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );
                localStorage.setItem("parentToken", token);
                localStorage.setItem("parent_token", token);
                localStorage.setItem("token", token);
                const verifiedUser =
                    result?.data?.admin ||
                    result?.data?.data?.admin ||
                    result?.data?.user ||
                    result?.data;
                if (verifiedUser && typeof verifiedUser === "object") {
                    localStorage.setItem("parentData", JSON.stringify(verifiedUser));
                }
                if (window.location.pathname.startsWith("/book-membership")) {
                    clearPendingRedirectUrl();
                }
                setLoading(false);
            } catch {
                localStorage.removeItem("parentToken");
                localStorage.removeItem("token");
                localStorage.removeItem("parent_token");
                if (isWaitingListOfferRoute) {
                    window.dispatchEvent(new CustomEvent("parent-auth-cleared"));
                    setLoading(false);
                    return;
                }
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