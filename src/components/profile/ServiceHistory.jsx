import { useState, useRef, useEffect } from "react";

import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BookingCard from "./BookingCard";
import Calendar from "./Calender";
import EmptyState from "./EmptyState";
import { useProfile } from "../../context/ProfileContext";
import BookSomethingNewModal from "../booking/BookSomethingNewModal";

export default function ServiceHistory({ activeServiceType }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const ref = useRef(null);
  const { profile, loading } = useProfile();

  const [filterOptions, setFilterOptions] = useState(["All time"]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [appliedOptions, setAppliedOptions] = useState(["All time"]);
  const [appliedStartDate, setAppliedStartDate] = useState(null);
  const [appliedEndDate, setAppliedEndDate] = useState(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const allBookings = Array.isArray(profile?.bookings)
    ? profile.bookings
    : [];
  const handleApplyFilter = () => {
    setAppliedOptions(filterOptions);
    setAppliedStartDate(startDate);
    setAppliedEndDate(endDate);
    setOpen(false);
  };

  const filteredBookings = allBookings.filter((booking) => {
    if (!booking) return false;

    if (appliedStartDate && appliedEndDate) {
      if (!booking.createdAt) return false;

      const bDate = new Date(booking.createdAt).getTime();
      const sDate = new Date(appliedStartDate).setHours(0, 0, 0, 0);
      const eDate = new Date(appliedEndDate).setHours(23, 59, 59, 999);

      if (bDate < sDate || bDate > eDate) return false;
    }

    if (
      !appliedOptions?.length ||
      appliedOptions.includes("All time") ||
      appliedOptions.includes("All purchases")
    ) {
      return true;
    }

    const type = (booking?.serviceType || "").toLowerCase();

    const mappedTypes = appliedOptions.map(
      (opt) => (opt || "").toLowerCase()
    );

    if (mappedTypes.includes(type)) return true;

    if (
      mappedTypes.includes("weekly classes") &&
      (type === "weekly class membership" ||
        type === "weekly class trial")
    ) {
      return true;
    }

    if (
      mappedTypes.includes("birthday") &&
      type.includes("birthday")
    ) {
      return true;
    }

    return false;
  });
  const visibleBookings = filteredBookings;
  return (
    <>
      <div className="text-right lg:absolute lg:top-6 lg:right-6 lg:h-[64px] flex items-center mb-4 lg:mb-0 z-20">

        <div className="flex gap-2.5 sm:gap-3 flex-wrap items-center justify-end p-2.5 sm:p-3 md:p-0">
          <div className="relative inline-block" ref={ref}>
            {/* Filter Button */}
            <button
              onClick={() => setOpen((prev) => !prev)}
              className="bg-white border border-[#E2E1E5] px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-[10px] sm:rounded-[12px]
                   text-[#717073] text-[13.5px] sm:text-sm font-semibold flex items-center gap-2"
            >
              <img src="/assets/filter-vertical.png" className="w-4.5 sm:w-5" alt="filter" />
              Filters
            </button>

            {/* Calendar Popup */}
            {open && (
              <div className="sm:absolute right-0 mt-3 z-50">
                <Calendar
                  selected={filterOptions}
                  setSelected={setFilterOptions}
                  startDate={startDate}
                  setStartDate={setStartDate}
                  endDate={endDate}
                  setEndDate={setEndDate}
                  onApply={handleApplyFilter}
                />
              </div>
            )}
          </div>
          <button
            onClick={() => navigate('/booking')}
            className="inline-flex items-center gap-1.5 sm:gap-2 font-semibold lg:text-[18px] text-[14px] sm:text-[16px] px-3.5 sm:px-4 py-2 sm:py-2 bg-[#0DD180] text-white rounded-[10px] sm:rounded-[12px] hover:bg-green-700 transition"
          >
            <Plus size={18} className="text-white font-bold" />
            Add Booking
          </button>
        </div>
      </div>
      <div className="p-3 sm:p-4 xl:px-0 py-4 sm:py-6 bg-gray-100 min-h-screen">
        {allBookings?.length > 0 ? (
          visibleBookings?.length > 0 ? (
            visibleBookings.map((b, idx) => (
              <BookingCard
                key={b?.id || idx}
                booking={b}
                onSeeDetails={setSelectedBooking}
              />
            ))
          ) : (
            <EmptyState
              message="No matching services found"
              subMessage="Try adjusting your filters or selecting a different date range."
            />
          )
        ) : (
          <EmptyState />
        )}
      </div>

      <BookSomethingNewModal
        isOpen={isBookModalOpen}
        onClose={() => setIsBookModalOpen(false)}
      />
    </>
  );
}
