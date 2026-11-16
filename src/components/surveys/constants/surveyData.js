export const SURVEY_TABS = ["Surveys", "Your feedback", "Issues"];

export const INITIAL_FEEDBACK_LIST = [
  {
    id: "fb-1",
    date: "20 Oct 2026",
    about: "Coach",
    childVenue: "Leo · Wimbledon",
    topic: "Coach",
    child: "Leo",
    venue: "Wimbledon",
    message: "Ethan was brilliant with Leo.",
    status: "Thanks sent",
  },
  {
    id: "fb-2",
    date: "13 Oct 2026",
    about: "Timing",
    childVenue: "Mia · Greenwich",
    topic: "Timing",
    child: "Mia",
    venue: "Greenwich",
    message: "Could the 9am class start later?",
    status: "In progress",
  },
  {
    id: "fb-3",
    date: "2 Sep 2026",
    about: "Venue",
    childVenue: "Mia · Greenwich",
    topic: "Venue",
    child: "Mia",
    venue: "Greenwich",
    message: "Parking was hard to find.",
    status: "Resolved",
  },
];

export const DEFAULT_REGARDING_OPTIONS = [
  { id: "coaching", label: "Coaching & Class Quality", priority: "normal" },
  { id: "venue", label: "Venue & Facilities", priority: "normal" },
  { id: "payments", label: "Billing & Payments", priority: "normal" },
  { id: "attendance", label: "Attendance & Missed Session", priority: "normal" },
  { id: "kit", label: "Kit & Merchandise", priority: "normal" },
  { id: "safety", label: "Safety / Safeguarding", priority: "urgent" },
  { id: "other", label: "Other Feedback or Query", priority: "normal" },
];

export const INITIAL_ISSUES_LIST = [];

export const COMPLETED_SURVEYS = [];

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

export const BOOKING_OPTIONS = [];
