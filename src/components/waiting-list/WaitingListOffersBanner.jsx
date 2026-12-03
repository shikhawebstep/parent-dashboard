import React, { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, CheckCircle2, Clock, ArrowRight, X } from "lucide-react";
import { useToast } from "../common/Toaster";
import { addToCalendar } from "../../utils/calendarHelper";
import {
  acceptWaitingListOffer,
  declineWaitingListOffer,
} from "../../services/venueService";
import { OfferActiveView } from "./WaitingListOfferViews";
import {
  emitWaitingListOffersUpdated,
  normalizeOffer,
  useWaitingListOffers,
} from "../../utils/waitingListOfferHelpers";

const WaitingListOffersBanner = ({ onOfferResolved }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const { activeOffers, refreshOffers } = useWaitingListOffers();

  // Track offers transitioned locally to Step 4 (accepted) or Step 5 (expired/passed/left)
  // keyed by offerToken or id so the user sees immediate confirmation in place.
  const [resolvedStates, setResolvedStates] = useState({});
  const [busyMap, setBusyMap] = useState({}); // { [key]: 'accept' | 'decline' }

  const getOfferKey = (offer) =>
    offer?.offerToken || String(offer?.id || offer?.bookingId || "");

  const setBusy = (key, action) =>
    setBusyMap((prev) => ({ ...prev, [key]: action }));

  const clearBusy = (key) =>
    setBusyMap((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const handleAccept = async (norm) => {
    const key = getOfferKey(norm);
    if (!norm?.offerToken) return;

    setBusy(key, "accept");
    try {
      const res = await acceptWaitingListOffer(
        norm.offerToken,
        norm.nextClassDate || undefined
      );

      if (res.expired) {
        setResolvedStates((prev) => ({
          ...prev,
          [key]: {
            type: "moved_on",
            reason: "expired",
            message: res.message,
            offer: res.data || norm.raw,
          },
        }));
        emitWaitingListOffersUpdated();
        return;
      }

      setResolvedStates((prev) => ({
        ...prev,
        [key]: {
          type: "booked",
          bookingResult: res.data,
          offer: res.data?.offer || norm.raw,
        },
      }));
      toast.success(res.message || "Your FREE trial is booked!");
      emitWaitingListOffersUpdated();
      if (typeof onOfferResolved === "function") onOfferResolved("accepted", res.data);
    } catch (err) {
      toast.error(err?.message || "Could not book trial. Please try again.");
    } finally {
      clearBusy(key);
    }
  };

  const handleDecline = async (norm, leaveWaitingList) => {
    const key = getOfferKey(norm);
    if (!norm?.offerToken) return;

    setBusy(key, "decline");
    try {
      const res = await declineWaitingListOffer(norm.offerToken, leaveWaitingList);
      setResolvedStates((prev) => ({
        ...prev,
        [key]: {
          type: "moved_on",
          reason: leaveWaitingList ? "left" : "passed",
          message: res.message,
          offer: norm.raw,
        },
      }));
      toast.success(
        leaveWaitingList
          ? "You have been removed from the waiting list."
          : "Space passed to the next family — you kept your place in line."
      );
      emitWaitingListOffersUpdated();
      if (typeof onOfferResolved === "function") onOfferResolved("declined", res);
    } catch (err) {
      toast.error(err?.message || "Could not update waiting list offer.");
    } finally {
      clearBusy(key);
    }
  };

  const handleExpire = useCallback((offer) => {
    const key = getOfferKey(offer);
    setResolvedStates((prev) => {
      if (prev[key]) return prev;
      return {
        ...prev,
        [key]: {
          type: "moved_on",
          reason: "expired",
          message:
            "This space has moved on to the next family, but you've kept your place on the waiting list for the next space.",
          offer,
        },
      };
    });
    emitWaitingListOffersUpdated();
  }, []);

  const dismissResolved = (key) => {
    setResolvedStates((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    refreshOffers();
  };

  // Merge active offers from server with any locally resolved feedback cards
  const resolvedEntries = Object.entries(resolvedStates);
  const unresolvedActive = activeOffers.filter(
    (offer) => !resolvedStates[getOfferKey(offer)]
  );

  if (unresolvedActive.length === 0 && resolvedEntries.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {resolvedEntries.map(([key, entry]) => {
        const norm = normalizeOffer(entry.offer);
        if (!norm) return null;

        if (entry.type === "booked") {
          const trialDateFormatted =
            entry.bookingResult?.trialDateFormatted ||
            norm.nextClassDateFormatted ||
            "Confirmed";
          const trialDateRaw =
            entry.bookingResult?.trialDate || norm.nextClassDate || "";
          const trialBookingId =
            entry.bookingResult?.trialBookingId || norm.bookingId || "";

          return (
            <div
              key={`booked-${key}`}
              className="relative rounded-[24px] bg-[#E8FAF2] border border-[#0DD180] p-5 sm:p-6 shadow-sm"
            >
              <button
                type="button"
                onClick={() => dismissResolved(key)}
                aria-label="Dismiss"
                className="absolute top-4 right-4 text-[#067A4B]/70 hover:text-[#067A4B] cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-6">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-[#0DD180] text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 size={24} />
                  </div>
                  <div className="space-y-1">
                    <span className="poppins inline-block text-[11px] font-bold uppercase tracking-wider text-[#067A4B]">
                      Free Trial Confirmed
                    </span>
                    <h3 className="recline text-[20px] sm:text-[24px] font-bold text-[#042C89] leading-tight">
                      {norm.childFirstName}&apos;s trial is BOOKED!
                    </h3>
                    <p className="poppins text-[13px] text-[#34353B]">
                      <strong>{norm.venueName}</strong> · {trialDateFormatted}
                      {norm.timeRange ? ` · ${norm.timeRange}` : ""}
                      {trialBookingId ? ` · Ref #${trialBookingId}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {trialDateRaw && (
                    <button
                      type="button"
                      onClick={() =>
                        addToCalendar({
                          title: `${norm.childFirstName}'s FREE Samba Trial`,
                          description: `${norm.className || "Weekly Class"} at ${norm.venueName}`,
                          location: [norm.venueName, norm.venueAddress]
                            .filter(Boolean)
                            .join(", "),
                          date: trialDateRaw,
                          time: norm.timeRange,
                        })
                      }
                      className="poppins h-[42px] px-4 rounded-full bg-white border border-[#0DD180] text-[#042C89] font-bold text-[12px] sm:text-[13px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Calendar size={14} />
                      <span>Add to calendar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate("/bookings")}
                    className="poppins h-[42px] px-5 rounded-full bg-[#042C89] text-white font-bold text-[12px] sm:text-[13px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>View bookings</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        }

        const isLeft = entry.reason === "left";
        return (
          <div
            key={`moved-${key}`}
            className="relative rounded-[24px] bg-[#EEF6FC] border border-[#00A6E3]/35 p-5 sm:p-6 shadow-sm"
          >
            <button
              type="button"
              onClick={() => dismissResolved(key)}
              aria-label="Dismiss"
              className="absolute top-4 right-4 text-[#042C89]/60 hover:text-[#042C89] cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-6">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#00A6E3] text-white flex items-center justify-center shrink-0">
                  <Clock size={22} />
                </div>
                <div className="space-y-1">
                  <span className="poppins inline-block text-[11px] font-bold uppercase tracking-wider text-[#00A6E3]">
                    {isLeft ? "Removed from waiting list" : "Kept your place in queue"}
                  </span>
                  <h3 className="recline text-[20px] sm:text-[22px] font-bold text-[#042C89] leading-tight">
                    This space has MOVED ON
                  </h3>
                  <p className="poppins text-[13px] text-[#34353B]">
                    {entry.message}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate("/find-a-class")}
                className="poppins h-[42px] px-5 rounded-full bg-[#042C89] text-white font-bold text-[12px] sm:text-[13px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-center"
              >
                <span>Find another class</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        );
      })}

      {unresolvedActive.map((offer) => {
        const key = getOfferKey(offer);
        const busyAction = busyMap[key];

        return (
          <OfferActiveView
            key={key}
            offer={offer}
            variant="banner"
            submittingAccept={busyAction === "accept"}
            submittingDecline={busyAction === "decline"}
            onAccept={handleAccept}
            onPassSpace={(n) => handleDecline(n, false)}
            onLeaveList={(n) => handleDecline(n, true)}
            onExpire={() => handleExpire(offer)}
          />
        );
      })}
    </div>
  );
};

export default WaitingListOffersBanner;
