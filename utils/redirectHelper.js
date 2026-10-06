const PENDING_REDIRECT_KEY = "pendingRedirectUrl";

/**
 * Checks whether a URL is a Book Membership URL (path or full URL).
 */
export const isBookMembershipUrl = (url) => {
  if (!url || typeof url !== "string") return false;
  return url.startsWith("/book-membership") || url.includes("/book-membership");
};

/**
 * Safely extracts relative path + search from a potential full URL or relative URL.
 */
export const formatRedirectUrl = (url) => {
  if (!url || typeof url !== "string") return null;
  try {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      const parsed = new URL(url);
      return parsed.pathname + parsed.search;
    }
  } catch {
    // ignore
  }
  return url;
};

/**
 * Stores the pending redirect URL in localStorage if it's a Book Membership URL.
 */
export const setPendingRedirectUrl = (url) => {
  if (!url) return;
  const formatted = formatRedirectUrl(url);
  if (isBookMembershipUrl(formatted)) {
    try {
      localStorage.setItem(PENDING_REDIRECT_KEY, formatted);
    } catch {
      // ignore
    }
  }
};

/**
 * Retrieves the pending redirect URL from localStorage or query parameters.
 */
export const getPendingRedirectUrl = () => {
  try {
    const fromStorage = localStorage.getItem(PENDING_REDIRECT_KEY);
    if (fromStorage && isBookMembershipUrl(fromStorage)) {
      return formatRedirectUrl(fromStorage);
    }
  } catch {
    // ignore
  }

  if (typeof window !== "undefined" && window.location?.search) {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromParam = params.get("redirect");
      if (fromParam && isBookMembershipUrl(fromParam)) {
        return formatRedirectUrl(fromParam);
      }
    } catch {
      // ignore
    }
  }

  return null;
};

/**
 * Clears the pending redirect URL from localStorage.
 */
export const clearPendingRedirectUrl = () => {
  try {
    localStorage.removeItem(PENDING_REDIRECT_KEY);
  } catch {
    // ignore
  }
};

/**
 * Generates the tour storage key for a parent.
 */
export const getTourKey = (parentData) => {
  const id = parentData?.id || parentData?.email;
  return id ? `hasSeenOnboardingTour_${id}` : null;
};

/**
 * Checks if the parent has already completed the onboarding tour.
 */
export const hasCompletedOnboarding = (parentData) => {
  const key = getTourKey(parentData);
  if (!key) return false;
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
};
