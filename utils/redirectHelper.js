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
  const id =
    parentData?.id ||
    parentData?._id ||
    parentData?.userId ||
    parentData?.parentAdminId ||
    parentData?.email ||
    (typeof window !== "undefined" ? localStorage.getItem("parentEmail") : null);
  return id ? `hasSeenOnboardingTour_${id}` : "hasSeenOnboardingTour_default";
};

export const getOnboardingStepKey = (parentData) => {
  const id =
    parentData?.id ||
    parentData?._id ||
    parentData?.userId ||
    parentData?.parentAdminId ||
    parentData?.email ||
    (typeof window !== "undefined" ? localStorage.getItem("parentEmail") : null);
  return id ? `onboardingTourStep_${id}` : "onboardingTourStep_default";
};

/**
 * Checks if the parent has already completed the onboarding tour.
 */
export const hasCompletedOnboarding = (parentData) => {
  let data = parentData;
  if (!data) {
    try {
      data = JSON.parse(localStorage.getItem("parentData") || "{}");
    } catch {
      data = {};
    }
  }

  // If backend account status explicitly marks onboarding complete
  if (
    data?.isOnboarded === true ||
    data?.hasCompletedOnboarding === true ||
    data?.hasSeenTour === true ||
    data?.adminMeta?.hasSeenTour === true
  ) {
    return true;
  }

  const key = getTourKey(data);
  if (!key) return false;
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
};

/**
 * Marks onboarding completed for the parent.
 */
export const markOnboardingCompleted = (parentData) => {
  const key = getTourKey(parentData);
  const stepKey = getOnboardingStepKey(parentData);
  try {
    if (key) localStorage.setItem(key, "true");
    if (stepKey) localStorage.removeItem(stepKey);
  } catch {
    // ignore
  }
};

/**
 * Retrieves the user's saved onboarding step progress.
 */
export const getSavedOnboardingStep = (parentData) => {
  const stepKey = getOnboardingStepKey(parentData);
  try {
    const val = localStorage.getItem(stepKey);
    if (val !== null && !Number.isNaN(Number(val))) {
      return Number(val);
    }
  } catch {
    // ignore
  }
  return 0;
};

/**
 * Saves current onboarding step progress.
 */
export const saveOnboardingStep = (parentData, step) => {
  const stepKey = getOnboardingStepKey(parentData);
  try {
    localStorage.setItem(stepKey, String(step));
  } catch {
    // ignore
  }
};
