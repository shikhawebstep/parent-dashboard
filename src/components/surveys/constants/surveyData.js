export const SURVEY_TABS = ["Surveys", "Your feedback", "Issues"];

export const INITIAL_FEEDBACK_LIST = [
  {
    id: 1,
    date: "20 Oct 2026",
    about: "Coach",
    childVenue: "Leo · Wimbledon",
    message: "Ethan was brilliant with Leo on his first day.",
    status: "Thanks!",
  },
  {
    id: 2,
    date: "13 Oct 2026",
    about: "Timing",
    childVenue: "Mia · Greenwich",
    message: "Could the 9am class start 15 mins later?",
    status: "In progress",
  },
  {
    id: 3,
    date: "2 Sep 2026",
    about: "Venue",
    childVenue: "Mia · Greenwich",
    message: "Parking was hard to find.",
    status: "Resolved",
  },
  {
    id: 4,
    date: "15 Jul 2026",
    about: "Kit",
    childVenue: "Leo · Wimbledon",
    message: "Shorts were too big, swapped for an S.",
    status: "Resolved",
  },
];

export const INITIAL_ISSUES_LIST = [
  {
    id: 1,
    title: "Charged twice in October",
    badge: "New",
    badgeColor: "bg-[#E0F2FE] text-[#00A6E3]",
    meta: "Just now · Payment",
  },
  {
    id: 2,
    title: "Shorts too big",
    badge: "Resolved",
    badgeColor: "bg-[#E6FAF2] text-[#00A368]",
    meta: "15 Jul 2026 · Kit",
  },
  {
    id: 3,
    title: "Parking at Greenwich",
    badge: "Resolved",
    badgeColor: "bg-[#E6FAF2] text-[#00A368]",
    meta: "2 Sep 2026 · Venue",
  },
];

export const COMPLETED_SURVEYS = [
  { id: "mia", title: "Mia’s summer term", meta: "Completed 20 Jul 2026 · 100 points earned" },
  { id: "party", title: "Birthday party feedback", meta: "Completed 15 Sep 2026 · 100 points earned" },
];

export const ISSUE_CATEGORIES = [
  "Payment",
  "Coach",
  "Venue",
  "Kit or delivery",
  "Booking",
  "Samba Connect",
  "Safety",
  "Other",
];

export const REPLY_METHODS = ["Email", "Phone call", "Text"];

export const BOOKING_OPTIONS = [
  "Leo · 12-month membership · Wimbledon, Tuesdays",
  "Mia · Easter Skills Accelerator · Wimbledon",
];
