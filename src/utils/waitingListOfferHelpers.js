import { useCallback, useEffect, useRef, useState } from "react";
import { getMyWaitingListOffers, getParentAuth } from "../services/venueService";

export const WAITING_LIST_OFFERS_EVENT = "waiting-list-offers-updated";

export function emitWaitingListOffersUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(WAITING_LIST_OFFERS_EVENT));
  }
}

const pad2 = (n) => String(Math.max(0, n)).padStart(2, "0");

const capitalize = (val = "") =>
  val ? String(val).charAt(0).toUpperCase() + String(val).slice(1) : "";

/**
 * Normalizes offer payload from both /offer-by-token and /my-offers.
 */
export function normalizeOffer(offer) {
  if (!offer) return null;

  const child = offer.child || offer.student || {};
  const parent = offer.parent || {};
  const schedule = offer.classSchedule || offer.schedule || {};
  const venue = offer.venue || {};

  const childFirstName =
    child.firstName || child.studentFirstName || offer.childName || "your child";
  const childFullName =
    [child.firstName || child.studentFirstName, child.lastName || child.studentLastName]
      .filter(Boolean)
      .join(" ") || childFirstName;

  const dayLabel = schedule.day ? capitalize(schedule.day) : "";
  const timeRange =
    [schedule.startTime, schedule.endTime].filter(Boolean).join(" – ") ||
    schedule.time ||
    "";
  const className = schedule.className || schedule.ageGroup || "";
  const venueAddress = [venue.address, venue.postalCode]
    .filter(Boolean)
    .join(", ");

  const remainingSeconds =
    typeof offer.remainingSeconds === "number"
      ? offer.remainingSeconds
      : Number(offer.remainingSeconds || 0);

  const isExpiredFlag =
    Boolean(offer.isExpired) ||
    offer.status === "expired" ||
    (offer.status === "offered" && remainingSeconds <= 0 && !offer.expiresAt);

  return {
    raw: offer,
    id: offer.id,
    offerToken: offer.offerToken || offer.token || "",
    status: offer.status || "offered",
    isActive: Boolean(offer.isActive) && !isExpiredFlag,
    isExpired: isExpiredFlag,
    isAccepted: Boolean(offer.isAccepted) || offer.status === "accepted",
    isDeclined: Boolean(offer.isDeclined) || offer.status === "declined",
    remainingSeconds,
    expiresAt: offer.expiresAt || null,
    deadlineTime: offer.deadlineTime || "",
    deadlineDate: offer.deadlineDate || "",
    nextClassDate: offer.nextClassDate || "",
    nextClassDateFormatted: offer.nextClassDateFormatted || offer.nextClassDate || "",
    bookingId: offer.bookingId,
    bookingRef: offer.bookingRef || "",
    queuePosition: offer.queuePosition || "Priority queue",
    parentFirstName: parent.firstName || "",
    childFirstName,
    childFullName,
    childAge: child.age,
    className,
    dayLabel,
    timeRange,
    venueName: venue.name || "Samba Venue",
    venueAddress,
  };
}

/**
 * 1-second live countdown synced to remainingSeconds or expiresAt.
 */
export function useOfferCountdown(offer, onExpire) {
  const expiresAt = offer?.expiresAt || null;
  const remainingSeconds = offer?.remainingSeconds;
  const offerKey = `${offer?.id || ""}-${offer?.offerToken || ""}-${remainingSeconds ?? ""}-${expiresAt || ""}`;

  const [state, setState] = useState(() => {
    const nowMs = Date.now();
    let targetMs = nowMs + Math.max(0, Number(remainingSeconds || 0)) * 1000;
    if (expiresAt) {
      const parsed = new Date(expiresAt).getTime();
      if (!Number.isNaN(parsed)) targetMs = parsed;
    }
    return { targetMs, nowMs };
  });

  const firedExpireRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    let targetMs = Date.now() + Math.max(0, Number(remainingSeconds || 0)) * 1000;
    if (expiresAt) {
      const parsed = new Date(expiresAt).getTime();
      if (!Number.isNaN(parsed)) targetMs = parsed;
    }

    firedExpireRef.current = targetMs <= Date.now();

    const syncTimer = setTimeout(() => {
      setState({ targetMs, nowMs: Date.now() });
    }, 0);

    const interval = setInterval(() => {
      const current = Date.now();
      setState({ targetMs, nowMs: current });
      if (current >= targetMs && !firedExpireRef.current) {
        firedExpireRef.current = true;
        if (typeof onExpireRef.current === "function") {
          onExpireRef.current();
        }
      }
    }, 1000);

    return () => {
      clearTimeout(syncTimer);
      clearInterval(interval);
    };
  }, [offerKey, expiresAt, remainingSeconds]);

  const secondsLeft = Math.max(0, Math.floor((state.targetMs - state.nowMs) / 1000));

  return {
    hours: pad2(Math.floor(secondsLeft / 3600)),
    mins: pad2(Math.floor((secondsLeft % 3600) / 60)),
    secs: pad2(secondsLeft % 60),
    secondsLeft,
    expired: secondsLeft <= 0,
  };
}

/**
 * Shared hook to load & subscribe to parent's waiting-list offers (my-offers).
 */
export function useWaitingListOffers() {
  const [offersData, setOffersData] = useState({
    activeOffers: [],
    history: [],
    all: [],
  });
  const [loading, setLoading] = useState(false);

  const refreshOffers = useCallback(async () => {
    const { token } = getParentAuth();
    if (!token) {
      setOffersData({ activeOffers: [], history: [], all: [] });
      return;
    }

    setLoading(true);
    try {
      const data = await getMyWaitingListOffers();
      setOffersData(data);
    } catch (err) {
      if (err?.status === 401) {
        setOffersData({ activeOffers: [], history: [], all: [] });
      } else {
        console.warn("Could not load waiting list offers:", err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshOffers();
  }, [refreshOffers]);

  useEffect(() => {
    const handleSync = () => {
      refreshOffers();
    };
    window.addEventListener(WAITING_LIST_OFFERS_EVENT, handleSync);
    window.addEventListener("parent-auth-cleared", handleSync);
    return () => {
      window.removeEventListener(WAITING_LIST_OFFERS_EVENT, handleSync);
      window.removeEventListener("parent-auth-cleared", handleSync);
    };
  }, [refreshOffers]);

  return {
    activeOffers: offersData.activeOffers,
    history: offersData.history,
    allOffers: offersData.all,
    activeCount: offersData.activeOffers.length,
    loading,
    refreshOffers,
  };
}

export function useActiveWaitingListOffersCount() {
  const { activeCount } = useWaitingListOffers();
  return activeCount;
}
