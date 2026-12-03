import React, { useState, useRef, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  MapPin,
  Truck,
  AlertTriangle,
  Check,
  Star,
  ArrowUp,
  Calendar as CalendarIcon,
  Mail,
  User,
  PartyPopper,
  Zap,
} from "lucide-react";
import { showErrorToast } from "../../../utils/swalHelper";
import { AnimatePresence, motion } from "framer-motion";
import Select from "react-select";
import PhoneNumberInput from "../../commom/PhoneNumberInput";
import { useCommon } from "../../context/CommonContext";
import { useProfile } from "../../context/ProfileContext";
import { getAddressesByPostcode } from "../../commom/getAddressesByPostcode";
import Loader from "../Loader";
import { GiCheckMark } from "react-icons/gi";
import { LegalDocumentModal } from "../modals/LegalDocumentModal";

// ── react-select shared styles ─────────────────────────────
const rsStyles = (hasError) => ({
  control: (base, state) => ({
    ...base,
    minHeight: 30,
    borderRadius: 10,
    borderColor: hasError ? "#e53e3e" : state.isFocused ? "#3b7df6" : "#e7ebf1",
    boxShadow: state.isFocused
      ? `0 0 0 2px ${hasError ? "rgba(229,62,62,0.3)" : "rgba(59,125,246,0.3)"}`
      : "none",
    backgroundColor: hasError ? "#fff5f5" : "#fff",
    "&:hover": { borderColor: hasError ? "#e53e3e" : "#3b7df6" },
    fontSize: 13,
    fontFamily: "inherit",
  }),
  valueContainer: (base) => ({ ...base, padding: "2px 14px" }),
  placeholder: (base) => ({ ...base, color: "#6b7685" }),
  menu: (base) => ({
    ...base,
    borderRadius: 10,
    overflow: "hidden",
    zIndex: 50,
  }),
  option: (base, state) => ({
    ...base,
    fontSize: 13,
    backgroundColor: state.isSelected
      ? "#3b7df6"
      : state.isFocused
        ? "#eaf1fe"
        : "#fff",
    color: state.isSelected ? "#fff" : "#1f2733",
    cursor: "pointer",
  }),
  singleValue: (base) => ({ ...base, color: "#1f2733" }),
  indicatorSeparator: () => ({ display: "none" }),
});

// ── DOB / Age helpers for Add Child modal ─────────────────
const formatDOBInput = (raw = "") => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return digits.slice(0, 2) + "/" + digits.slice(2);
  return digits.slice(0, 2) + "/" + digits.slice(2, 4) + "/" + digits.slice(4);
};

const isValidDOB = (val = "") => {
  const iso = toDateOnly(val);
  if (!iso) return false;
  const [y, m, d] = iso.split("-").map(Number);
  const dob = new Date(y, m - 1, d);
  if (Number.isNaN(dob.getTime())) return false;
  return dob <= new Date(); // not in the future
};

const calculateAge = (val = "") => {
  if (!isValidDOB(val)) return "";
  const iso = toDateOnly(val);
  const [y, m, d] = iso.split("-").map(Number);
  const dob = new Date(y, m - 1, d);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate()))
    age--;
  return age >= 0 ? age : "";
};

const genderOptions = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
];

const relationOptions = [
  { value: "Mother", label: "Mother" },
  { value: "Father", label: "Father" },
  { value: "Guardian", label: "Guardian" },
  { value: "Grandparent", label: "Grandparent" },
  { value: "Other", label: "Other" },
];

const hearOptions = [
  { value: "Friend or family", label: "Friend or family" },
  { value: "Google search", label: "Google search" },
  { value: "Social media (Facebook, Instagram, TikTok)", label: "Social media (Facebook, Instagram, TikTok)" },
  { value: "Flyer / Banner at venue", label: "Flyer / Banner at venue" },
  { value: "School / Nursery recommendation", label: "School / Nursery recommendation" },
  { value: "Other", label: "Other" },
];

const interestReasonOptions = [
  { value: "To build their confidence", label: "To build their confidence" },
  { value: "To improve their technical football skills", label: "To improve their technical football skills" },
  { value: "To make new friends and socialise", label: "To make new friends and socialise" },
  { value: "To stay active and healthy", label: "To stay active and healthy" },
  { value: "To prepare for joining a team", label: "To prepare for joining a team" },
  { value: "Other", label: "Other" },
];

const getRecommendedSize = (age) => {
  const num = Number(age);
  if (!num || Number.isNaN(num)) return "M";
  if (num <= 5) return "S";
  if (num <= 7) return "M";
  if (num <= 9) return "L";
  if (num <= 12) return "XL";
  return "XXL";
};

// ── Inits ─────────────────────────────────────────────────
const INIT_STUDENT = () => ({
  _tmpId: Date.now() + Math.random(),
  studentFirstName: "",
  studentLastName: "",
  dateOfBirth: "",
  age: null,
  gender: "",
  medicalInformation: "",
  selectedClassId: null,
  selectedClassData: null,
  starterPackSize: "M",
  size: "M",
  error: null,
});

const INIT_PARENT = () => ({
  id: Date.now() + Math.random(),
  parentFirstName: "",
  parentLastName: "",
  parentEmail: "",
  parentPhoneNumber: "",
  interestReason: "",
  interestReasonOther: "",
  relationToChild: "",
  howDidYouHear: "",
  isCustomReason: false,
  starterPackSize: "",
  emailMessage: "",
  emailStatus: "",
});

const INIT_EMERGENCY = () => ({
  sameAsAbove: false,
  emergencyFirstName: "",
  emergencyLastName: "",
  emergencyPhoneNumber: "",
  emergencyRelation: "",
});

const INIT_PAYMENT = () => ({
  email: "",
  account_holder_name: "",
  firstName: "",
  lastName: "",
  branch_code: "",
  account_number: "",
  line1: "",
  city: "",
  postalCode: "",
  authorise: false,
  nameOnCard: "",
  cardNumber: "",
  expiryDate: "",
  cvc: "",
  country: "United Kingdom",
  zipCode: "",
});

// ── Small helpers ─────────────────────────────────────────
const toDateOnly = (str) => {
  if (!str || typeof str !== "string") return null;
  if (str.includes("/")) {
    const parts = str.split("/").map(Number);
    const [d, m, y] = parts;
    if (!d || !m || !y || Number.isNaN(d) || Number.isNaN(m) || Number.isNaN(y))
      return null;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  return str;
};

// ── Payment field formatters ──────────────────────────────
const formatCardNumber = (raw = "") => {
  const digits = (raw || "").replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
};

const formatExpiry = (raw = "", prev = "") => {
  const safeRaw = raw || "";
  const safePrev = prev || "";
  const digits = safeRaw.replace(/\D/g, "").slice(0, 4);
  if (digits.length === 0) return "";
  if (digits.length >= 2) {
    const mm = parseInt(digits.slice(0, 2), 10);
    if (mm > 12) return safePrev;
  }
  if (digits.length <= 2) {
    if (safePrev.endsWith(" / ") && safeRaw.length < safePrev.length) {
      return digits.slice(0, 1);
    }
    return digits.length === 2 ? digits + " / " : digits;
  }
  return digits.slice(0, 2) + " / " + digits.slice(2);
};

const formatSortCode = (raw = "") => {
  const digits = (raw || "").replace(/\D/g, "").slice(0, 6);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return digits.slice(0, 2) + "-" + digits.slice(2);
  return digits.slice(0, 2) + "-" + digits.slice(2, 4) + "-" + digits.slice(4);
};

const formatCVC = (raw = "") => (raw || "").replace(/\D/g, "").slice(0, 4);
const formatAccountNumber = (raw = "") =>
  (raw || "").replace(/\D/g, "").slice(0, 8);

// ── Validation helpers ────────────────────────────────────
const isValidExpiry = (val = "") => {
  const digits = (val || "").replace(/\D/g, "");
  if (digits.length < 4) return false;
  const mm = parseInt(digits.slice(0, 2), 10);
  const yy = parseInt(digits.slice(2, 4), 10);
  if (Number.isNaN(mm) || Number.isNaN(yy)) return false;
  if (mm < 1 || mm > 12) return false;
  const now = new Date();
  const expDate = new Date(2000 + yy, mm - 1, 1);
  return expDate >= new Date(now.getFullYear(), now.getMonth(), 1);
};

const isValidCardNumber = (val = "") =>
  (val || "").replace(/\s/g, "").length === 16;
const isValidCVC = (val = "") => (val || "").length >= 3;
const isValidSortCode = (val = "") =>
  (val || "").replace(/\D/g, "").length === 6;
const isValidAccountNumber = (val = "") =>
  (val || "").replace(/\D/g, "").length === 8;

// ── Working days helper (skips Sat/Sun) ───────────────────
const addWorkingDays = (date, days) => {
  const result = new Date(date);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return result;
};

// ── First Direct Debit date ───────────────────────────────
// - franchise venues: 4 working days buffer, others: 10
// - full month charge: collect from the 1st of the start month
//   (if that's still after the buffer), otherwise the next month's 1st
const calculateFirstPaymentDate = (
  startDateStr,
  isFranchise,
  isFullMonth = false,
) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const bufferDays = isFranchise ? 4 : 10;
  const earliestDebitDate = addWorkingDays(today, bufferDays);
  earliestDebitDate.setHours(0, 0, 0, 0);

  let targetYear = today.getFullYear();
  let targetMonth = today.getMonth() + 1;

  if (startDateStr) {
    let start = null;
    if (startDateStr instanceof Date) {
      start = new Date(
        startDateStr.getFullYear(),
        startDateStr.getMonth(),
        startDateStr.getDate(),
      );
    } else if (typeof startDateStr === "string") {
      const parts = startDateStr.split("T")[0].split("-").map(Number);
      if (
        parts.length === 3 &&
        !isNaN(parts[0]) &&
        !isNaN(parts[1]) &&
        !isNaN(parts[2])
      ) {
        start = new Date(parts[0], parts[1] - 1, parts[2]);
      } else {
        const parsed = new Date(startDateStr);
        if (!isNaN(parsed.getTime())) {
          start = new Date(
            parsed.getFullYear(),
            parsed.getMonth(),
            parsed.getDate(),
          );
        }
      }
    }
    if (start) {
      targetYear = start.getFullYear();
      targetMonth = isFullMonth ? start.getMonth() : start.getMonth() + 1;
    }
  }

  const firstPayment = new Date(targetYear, targetMonth, 1);
  firstPayment.setHours(0, 0, 0, 0);

  while (firstPayment < earliestDebitDate) {
    firstPayment.setMonth(firstPayment.getMonth() + 1);
  }

  return firstPayment;
};

const formatDate = (date) =>
  date instanceof Date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

// ── Size options ──────────────────────────────────────────
const sizeOptions = [
  { value: "Small", label: "Small" },
  { value: "Medium", label: "Medium" },
  { value: "Large", label: "Large" },
  { value: "XL", label: "Extra Large" },
  { value: "XXL", label: "XXL" },
];

const countryOptions = [
  { value: "United Kingdom", label: "United Kingdom" },
  { value: "Ireland", label: "Ireland" },
  { value: "United States", label: "United States" },
  { value: "Canada", label: "Canada" },
  { value: "Australia", label: "Australia" },
];

const VARIANT_SIZE_MAP = {
  S: 'Small',
  M: 'Medium',
  L: 'Large',
  XL: 'XL',
  XXL: 'XXL',
  SMALL: 'Small',
  MEDIUM: 'Medium',
  LARGE: 'Large',
  'X-LARGE': 'XL',
  'XX-LARGE': 'XXL',
  'EXTRA LARGE': 'XL',
};

const toVariantSize = (size) => {
  if (!size) return 'Small';
  const clean = String(size).trim().toUpperCase();
  return VARIANT_SIZE_MAP[clean] || size;
};

// ── Component ─────────────────────────────────────────────
const BookMembership = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [legalModalSlug, setLegalModalSlug] = useState(null);

  // ── Reserved booking via URL (?bookingId=&venueId=&createdAt=) ──
  const searchParams = new URLSearchParams(location.search);
  const urlBookingId = searchParams.get("bookingId");
  const conversionToken =
    searchParams.get("token") ||
    searchParams.get("conversionToken") ||
    searchParams.get("conversion_token") ||
    location.state?.conversionToken ||
    location.state?.token ||
    location.state?.booking?.conversionToken ||
    location.state?.booking?.conversion_token ||
    (typeof window !== "undefined"
      ? localStorage.getItem("conversionToken") || localStorage.getItem("conversion_token")
      : null) ||
    null;
  const urlVenueId = searchParams.get("venueId");

  const urlDateParam =
    searchParams.get("createdAt") ||
    searchParams.get("created_at") ||
    searchParams.get("CreatedAt") ||
    searchParams.get("dated") ||
    searchParams.get("date");

  let jwtDate = null;
  if (conversionToken && conversionToken.startsWith("ey") && conversionToken.includes(".")) {
    try {
      const parts = conversionToken.split(".");
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1]));
        if (payload?.iat) {
          jwtDate = new Date(payload.iat * 1000).toISOString();
        } else if (payload?.createdAt || payload?.created_at) {
          jwtDate = payload.createdAt || payload.created_at;
        }
      }
    } catch (_) {}
  }

  const effectiveOfferDate = urlDateParam || jwtDate;
  const hasTokenAndDate = Boolean(conversionToken && effectiveOfferDate);

  // ── 24-Hour Starter Pack Discount: only active when URL has token AND date (e.g. reservation link)
  const hasDiscountParam = useMemo(() => {
    if (!hasTokenAndDate) return false;
    return true;
  }, [hasTokenAndDate]);

  const urlCreatedAt = effectiveOfferDate;

  // If token is in URL (e.g. reservation link), persist it immediately for seamless authentication
  if (conversionToken && typeof window !== "undefined") {
    const existing = localStorage.getItem("parentToken");
    if (!existing && conversionToken.startsWith("ey")) {
      localStorage.setItem("parentToken", conversionToken);
    }
  }

  const token =
    (typeof window !== "undefined"
      ? localStorage.getItem("parentToken") || localStorage.getItem("token")
      : null) || (conversionToken && conversionToken.startsWith("ey") ? conversionToken : null);
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://api.grabbite.com/";
  const [addressList, setAddressList] = useState([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressError, setAddressError] = useState("");
  const { fetchVenues, venues } = useCommon();
  const [submitResultMessage, setSubmitResultMessage] = useState("");
  const { profile, fetchProfileData, loading: profileLoading } = useProfile();
  const [tokenValidation, setTokenValidation] = useState(null); // null = not checked yet, otherwise { valid, data }
  const [tokenValidationLoading, setTokenValidationLoading] = useState(false);

  const allProfileBookings = Array.isArray(profile?.bookings)
    ? profile.bookings
    : profile?.groupedBookings
      ? Object.values(profile.groupedBookings).flat()
      : profile?.combinedBookings || [];

  const matchedBooking = urlBookingId
    ? allProfileBookings.find(
        (b) =>
          String(b?.id || "") === String(urlBookingId) ||
          String(b?.bookingId || "") === String(urlBookingId),
      )
    : null;

  const booking = location?.state?.booking || matchedBooking;
  const bookingSource = location?.state?.bookingsource || null;

  const RESERVATION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hr
  const [reservationTimeLeft, setReservationTimeLeft] = useState(() => {
    if (!hasDiscountParam || !urlCreatedAt) return null;
    const target = urlCreatedAt;
    let t = new Date(target);
    if (Number.isNaN(t.getTime())) {
      try {
        t = new Date(decodeURIComponent(target));
      } catch (_) {}
    }
    if (Number.isNaN(t.getTime())) return null;
    const diff = t.getTime() + 24 * 60 * 60 * 1000 - Date.now();
    return diff > 0 ? diff : 0;
  });
  const [reservationExpired, setReservationExpired] = useState(() => {
    if (!hasDiscountParam || !urlCreatedAt) return false;
    const target = urlCreatedAt;
    let t = new Date(target);
    if (Number.isNaN(t.getTime())) {
      try {
        t = new Date(decodeURIComponent(target));
      } catch (_) {}
    }
    if (Number.isNaN(t.getTime())) return false;
    return t.getTime() + 24 * 60 * 60 * 1000 - Date.now() <= 0;
  });

  // ── 24-Hour Offer Banner Visibility (Controlled dynamically by Conversation Token Verification API) ──
  const is24HourOfferVisible = Boolean(
    !tokenValidationLoading &&
    tokenValidation &&
    tokenValidation.valid === true
  );

  const isLinkExpired = Boolean(
    conversionToken &&
      tokenValidation &&
      tokenValidation.valid === false,
  );

  const isTokenValid = Boolean(!isLinkExpired);

  // Genuine reservation link: active only when token verification API explicitly returns true
  const isReservedBookingFlow = Boolean(
    is24HourOfferVisible && !reservationExpired
  );

  const bookingIdValid = true; // URL-provided booking ID in genuine reservation flow is valid
  const bookingOwnershipChecked = true;

  // { [tmpId]: 'membership' | 'waitlist' } — per-child choice when a class is over capacity
  const [studentAssignment, setStudentAssignment] = useState({});

  const setAssignment = (tmpId, value) => {
    setStudentAssignment((prev) => ({ ...prev, [tmpId]: value }));
  };

  const [editingClassId, setEditingClassId] = useState(null);

  // form
  const [students, setStudents] = useState([INIT_STUDENT()]);
  const [parents, setParents] = useState([INIT_PARENT()]);
  const [emergency, setEmergency] = useState(INIT_EMERGENCY());
  const [payment, setPayment] = useState(INIT_PAYMENT());

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Wizard State
  const [flowStep, setFlowStep] = useState("B");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  // Delivery address state
  const [postcode, setPostcode] = useState("");
  const [showAddrSelect, setShowAddrSelect] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [selectedAddressData, setSelectedAddressData] = useState(null);
  const [isChangingVenue, setIsChangingVenue] = useState(false);
  const [studentSizes, setStudentSizes] = useState({});
  // info
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [numberOfStudents, setNumberOfStudents] = useState(1);
  const [membershipPlan, setMembershipPlan] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [discountSource, setDiscountSource] = useState(null); // 'auto' | 'manual' | null
  // Discount state
  const [discountCode, setDiscountCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [isApplied, setIsApplied] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [isDiscountLoading, setIsDiscountLoading] = useState(false);

  // Size chart modal
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);

  // pricing
  const [pricingBreakdown, setPricingBreakdown] = useState({
    pricePerClassPerChild: 0,
    numberOfLessonsProRated: 0,
    finalProRataCost: 0,
    starterPack: 0,
    totalAmountToday: 0,
    isFullMonthCharge: false,
    stripeAmount: 0,
    nextMonthPayment: 0,
  });

  // Field-level errors for payment screens
  const [cardErrors, setCardErrors] = useState({});
  const [ddErrors, setDdErrors] = useState({});
  const [detailsErrors, setDetailsErrors] = useState({});

  const hasInitialized = useRef(false);

  // ── Derived ───────────────────────────────────────────
  const month = currentDate.getMonth();
  const year = currentDate.getFullYear();

  const [isAddChildOpen, setIsAddChildOpen] = useState(false);
  const [newChildForm, setNewChildForm] = useState({
    studentFirstName: "",
    studentLastName: "",
    dateOfBirth: "",
    gender: "",
    medicalInformation: "",
  });
  const [newChildErrors, setNewChildErrors] = useState({});
  const [isSavingChild, setIsSavingChild] = useState(false);
  const [isDirty, setIsDirty] = useState(false); // tracks unsaved changes
  const DRAFT_KEY = "bookMembership_draft";

  const venueData = selectedVenue?.all || null;

  const allPaymentPlans =
    venueData?.paymentGroups?.[0]?.paymentPlans?.map((p) => ({
      label: `${p?.title || "Plan"} (${p?.students || 0} student${p?.students > 1 ? "s" : ""})`,
      value: p?.id,
      starterPackPrice: p?.starterPackPrice || 0,
      all: p,
    })) || [];

  const paymentPlanOptions = numberOfStudents
    ? allPaymentPlans.filter(
        (p) => Number(p?.all?.students) === Number(numberOfStudents),
      )
    : allPaymentPlans;

  const sessionDates =
    venueData?.terms?.flatMap((t) =>
      (t?.sessionsMap || [])
        .map((s) => s?.sessionDate?.split?.("T")?.[0])
        .filter(Boolean),
    ) || [];

  const availableDatesSet = new Set(sessionDates);

  // Starter pack ko venue ke flag se ya pack data se detect karo
  const showStarterPack = Boolean(
    selectedVenue?.all?.starterPack ||
      selectedVenue?.all?.starterPackData ||
      selectedVenue?.all?.starterPacks?.length ||
      selectedVenue?.starterPack ||
      selectedVenue?.starterPackData ||
      membershipPlan?.starterPackPrice ||
      membershipPlan?.all?.starterPackPrice,
  );
  // Venue API returns the pack under starterPackData, starterPacks[0], starterPack, or on plan
  const starterPackPrice =
    Number(
      membershipPlan?.starterPackPrice ??
        membershipPlan?.all?.starterPackPrice ??
        selectedVenue?.all?.starterPackData?.price ??
        selectedVenue?.all?.starterPack?.price ??
        selectedVenue?.all?.starterPacks?.[0]?.price ??
        selectedVenue?.all?.starterPackPrice ??
        selectedVenue?.starterPackData?.price ??
        selectedVenue?.starterPack?.price ??
        selectedVenue?.starterPacks?.[0]?.price ??
        selectedVenue?.starterPackPrice,
    ) || (showStarterPack ? 89.99 : 0);

  // Starter pack ki image (box). Venue data me aaye to wahi, warna fallback.
  const starterPackImage =
    selectedVenue?.all?.starterPackData?.image ||
    selectedVenue?.all?.starterPackData?.imageUrl ||
    selectedVenue?.all?.starterPacks?.[0]?.image ||
    selectedVenue?.all?.starterPacks?.[0]?.imageUrl ||
    "/assets/Kids-Size-Guide.png";

  // Franchise venues use a shorter Direct Debit buffer (4 working days vs 10)
  const isFranchiseVenue =
    String(selectedVenue?.all?.venueType || "").toLowerCase() === "franchise";

  const firstPaymentDate = useMemo(
    () =>
      calculateFirstPaymentDate(
        selectedDate,
        isFranchiseVenue,
        pricingBreakdown.isFullMonthCharge,
      ),
    [selectedDate, isFranchiseVenue, pricingBreakdown.isFullMonthCharge],
  );

  // Card payment sirf tab chahiye jab aaj kuch collect hona ho (starter pack + delivery).
  // Pro-rata Direct Debit ke saath collect hota hai, aaj nahi.
  const needsCardPayment =
    showStarterPack && Number(pricingBreakdown.totalAmountToday) > 0;

  const formatDOBForDisplay = (isoDate) => {
    if (!isoDate || typeof isoDate !== "string") return "";
    const [y, m, d] = isoDate.split("-");
    if (!y || !m || !d) return "";
    return `${d}/${m}/${y}`;
  };

  const [starterPackStatus, setStarterPackStatus] = useState(null); // null = not checked yet
  const [starterPackStatusLoading, setStarterPackStatusLoading] =
    useState(false);

  // ── Check if this booking already has a starter pack ──────
  useEffect(() => {
    const token = localStorage.getItem("parentToken");
    const parentData = JSON.parse(localStorage.getItem("parentData"));
    const parentId = parentData?.id;

    if (!parentId) {
      setStarterPackStatus(null);
      return;
    }
    setStarterPackStatusLoading(true);
    fetch(`${API_BASE_URL}api/parent/starter-pack-status/${parentId}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token || ""}` },
    })
      .then((res) => res.json())
      .then((result) => {
        const hasStarterPack =
          result?.hasStarterPack ?? result?.data?.hasStarterPack ?? false;
        setStarterPackStatus(Boolean(hasStarterPack));
      })
      .catch((err) => {
        console.error("starter-pack-status check failed:", err);
        setStarterPackStatus(null);
      })
      .finally(() => setStarterPackStatusLoading(false));
  }, [urlBookingId, booking?.id]);

  // ── react-select option builders (null-safe) ──────────
  const venueOptions = (venues?.capacityVenues || [])
    .filter((v) => v && v.venueId !== undefined && v.venueId !== null)
    .map((v) => ({
      value: v.venueId,
      label: v.venueName || "Unnamed venue",
      all: v,
    }));

  const buildClassOptions = () => {
    const classesObj = venueData?.classes;
    if (!classesObj || typeof classesObj !== "object") return [];
    const opts = [];
    Object.keys(classesObj).forEach((day) => {
      (classesObj[day] || []).forEach((c) => {
        if (!c || c.classId === undefined || c.classId === null) return;
        opts.push({
          value: c.classId,
          label:
            `${c.className || "Class"} (${day}) ${c.time || ""} ${c.level ? `- ${c.level}` : ""}`.trim(),
          all: { ...c, day },
        });
      });
    });
    return opts;
  };
  const classOptions = buildClassOptions();
  console.log('[BookMembership] conversionToken:', conversionToken);

  useEffect(() => {
    console.log('[BookMembership] validateToken useEffect triggered with conversionToken:', conversionToken);
    if (!conversionToken) {
      setTokenValidation(null);
      return;
    }

    const validateToken = async () => {
      setTokenValidationLoading(true);
      console.log('[BookMembership] Validating conversionToken with POST /api/parent/validate-token:', conversionToken);
      try {
        const myHeaders = new Headers();
        myHeaders.append("Content-Type", "application/json");
        myHeaders.append("Authorization", `Bearer ${token || ""}`);

        const raw = JSON.stringify({ conversionToken });

        const requestOptions = {
          method: "POST",
          headers: myHeaders,
          body: raw,
          redirect: "follow",
        };

        const cleanBase = (API_BASE_URL || "https://api.grabbite.com/").replace(/\/+$/, '') + '/';
        const url = `${cleanBase}api/parent/validate-token`;
        console.log('[BookMembership] Hitting validate-token url:', url);

        const response = await fetch(
          url,
          requestOptions,
        );
        const result = await response.json().catch(() => ({}));

        // Trust `valid` explicitly when present. Only fall back to `status`
        // if the API didn't return a `valid` field at all (e.g. older responses).
        const isValid =
          response.ok &&
          Boolean(
            typeof result?.valid === "boolean" ? result.valid : result?.status,
          );

        console.log('[BookMembership] /api/parent/validate-token response:', {
          status: response.status,
          ok: response.ok,
          isValid,
          result,
        });

        setTokenValidation({
          valid: isValid,
          message: result?.message || null,
          data: result,
        });
      } catch (err) {
        console.error("[BookMembership] Token validation failed:", err);
        setTokenValidation({
          valid: false,
          message: "Something went wrong validating this link.",
          data: null,
        });
      } finally {
        setTokenValidationLoading(false);
      }
    };

    validateToken();
  }, [conversionToken]);

  // ISO (YYYY-MM-DD) → DD/MM/YYYY (UK format)
  const formatDateForDisplay = (isoDate) => {
    if (!isoDate || typeof isoDate !== "string") return "";
    if (isoDate.includes("/")) return isoDate; // already formatted
    const [y, m, d] = isoDate.split("T")[0].split("-");
    if (!y || !m || !d) return isoDate;
    return `${d}/${m}/${y}`;
  };

  const getProRataLabel = () => {
    if (!selectedDate) return "Pro-rata";
    const parts = selectedDate.split("-");
    let dateObj;
    if (parts.length === 3) {
      dateObj = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2]),
      );
    } else {
      dateObj = new Date(selectedDate);
    }
    const monthShort = dateObj.toLocaleString("default", { month: "short" });
    const sessions = pricingBreakdown.numberOfLessonsProRated || 0;
    return `Pro-rata (${monthShort}: ${sessions} remaining session${sessions !== 1 ? "s" : ""})`;
  };

  const addressOptions = (addressList || [])
    .filter((a) => a && a.address)
    .map((a) => ({ value: a.address, label: a.address, all: a }));

  // ── Effects ───────────────────────────────────────────
  useEffect(() => {
    fetchVenues?.();
    fetchProfileData?.();
  }, [fetchVenues]);

  // ── Mark form dirty whenever key fields change ────────────────────────────
  useEffect(() => {
    if (flowStep === "D") return;
    const hasData =
      selectedVenue ||
      selectedDate ||
      students.some((s) => s.studentFirstName || s.selectedClassId) ||
      parents.some((p) => p.parentFirstName || p.parentEmail);
    setIsDirty(!!hasData);
  }, [selectedVenue, selectedDate, students, parents, flowStep]);

  // ── Save draft to sessionStorage whenever form data changes ───────────────
  useEffect(() => {
    if (!isDirty || flowStep === "D") return;
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          students,
          parents,
          emergency,
          selectedStudentIds,
          savedAt: Date.now(),
        }),
      );
    } catch {
      /* storage quota exceeded — silently ignore */
    }
  }, [isDirty, students, parents, emergency, selectedStudentIds]);

  // ── Warn on browser close/refresh when form has unsaved data ─────────────
  useEffect(() => {
    const handler = (e) => {
      if (!isDirty || flowStep === "D") return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, flowStep]);

  // ── Clear draft on successful submit ──────────────────────────────────────
  const clearDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    setIsDirty(false);
  };

  useEffect(() => {
    if (!profile) return;
    const rawParents = profile?.adminMeta?.parents || [];
    const rawStudents = profile?.adminMeta?.students || [];

    const normalizeDOB = (raw) => {
      if (!raw) return "";
      return raw.includes("-") ? formatDOBForDisplay(raw) : raw;
    };

    const normalizedParents = rawParents.map((p) => ({
      id: null,
      parentFirstName: p?.parentFirstName || "",
      parentLastName: p?.parentLastName || "",
      parentEmail: p?.parentEmail || "",
      parentPhoneNumber: p?.parentPhoneNumber || p?.phoneNumber || "",
      interestReason: p?.interestReason || "",
      interestReasonOther: p?.interestReasonOther || "",
      relationToChild: p?.relationToChild || "",
      howDidYouHear: p?.howDidYouHear || "",
      isCustomReason: p?.isCustomReason || false,
      starterPackSize: p?.starterPackSize || "",
    }));

    const normalizedStudents = rawStudents.map((s, index) => {
      const recSize = getRecommendedSize(s?.age);
      const studentSize = s?.starterPackSize || s?.size || recSize;
      return {
        _tmpId: s?.id ?? index,
        id: null,
        studentFirstName: s?.studentFirstName || "",
        studentLastName: s?.studentLastName || "",
        dateOfBirth: normalizeDOB(s?.dateOfBirth || s?.dob),
        age: s?.age ?? "",
        gender: s?.gender || "",
        medicalInformation: s?.medicalInformation || s?.medicalInfo || "",
        selectedClassId: s?.selectedClassId || null,
        selectedClassData: s?.selectedClassData || null,
        starterPackSize: studentSize,
        size: studentSize,
      };
    });

    setStudentSizes((prev) => {
      const updated = { ...prev };
      normalizedStudents.forEach((st) => {
        if (!updated[st._tmpId]) {
          updated[st._tmpId] = st.starterPackSize || "M";
        }
      });
      return updated;
    });

    setParents(normalizedParents.length ? normalizedParents : [INIT_PARENT()]);
    setStudents(
      normalizedStudents.length ? normalizedStudents : [INIT_STUDENT()],
    );

    if (normalizedStudents.length === 1) {
      setSelectedStudentIds([normalizedStudents[0]._tmpId]);
      setFlowStep("B"); // single child — skip child selector
    } else if (normalizedStudents.length > 1) {
      setSelectedStudentIds(normalizedStudents.map((s) => s._tmpId));
      setFlowStep("A"); // multi child — show child selector first
    }

    const emergencyContact = profile?.adminMeta?.emergency;
    if (emergencyContact) {
      setEmergency({
        sameAsAbove: false,
        emergencyFirstName: emergencyContact?.emergencyFirstName || "",
        emergencyLastName: emergencyContact?.emergencyLastName || "",
        emergencyPhoneNumber: emergencyContact?.emergencyPhoneNumber || "",
        emergencyRelation: emergencyContact?.emergencyRelation || "",
        id: "",
      });
    }
  }, [profile]);

  useEffect(() => {
    if (hasInitialized.current || !availableDatesSet.size) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const future = Array.from(availableDatesSet)
      .map((d) => new Date(d))
      .filter((d) => !Number.isNaN(d.getTime()))
      .filter((d) => {
        const x = new Date(d);
        x.setHours(0, 0, 0, 0);
        return x >= today;
      })
      .sort((a, b) => a - b);
    if (!future.length) return;
    setCurrentDate(new Date(future[0].getFullYear(), future[0].getMonth(), 1));
    hasInitialized.current = true;
  }, [availableDatesSet.size]);

  useEffect(() => {
    if (selectedDate && membershipPlan) calculateAmount(selectedDate);
  }, [
    numberOfStudents,
    membershipPlan,
    selectedDate,
    isApplied,
    appliedDiscount,
    selectedVenue,
    showStarterPack,
    starterPackPrice,
  ]);

  // Derived selected students — true when parent has 2 or more children
  const isMulti = students.length >= 2;
  const activeStudents = isMulti
    ? students.filter((s) => selectedStudentIds.includes(s._tmpId))
    : students.slice(0, 1);

  useEffect(() => {
    setNumberOfStudents(activeStudents.length || 1);
  }, [selectedStudentIds, activeStudents.length]);

  // ── Get ALL over-capacity groups (per selected class) ────────────────────
  const getOverCapacityGroups = () => {
    if (activeStudents.length < 2) return [];

    const byClass = {};
    activeStudents.forEach((s) => {
      if (!s.selectedClassId) return;
      const key = String(s.selectedClassId);
      if (!byClass[key]) byClass[key] = [];
      byClass[key].push(s);
    });

    const groups = [];
    Object.values(byClass).forEach((group) => {
      const classData = group[0]?.selectedClassData;
      const cap = Number(classData?.capacity);
      if (classData && !Number.isNaN(cap) && group.length > cap) {
        groups.push({
          classId: String(group[0].selectedClassId),
          className: classData.className || "Selected Class",
          capacity: cap,
          students: group,
        });
      }
    });

    return groups;
  };

  const overCapacityGroups = getOverCapacityGroups();
  const hasOverCapacity = overCapacityGroups.length > 0;

  // ── clears stale choices when the over-capacity groups themselves change ──
  const overCapacitySignature = overCapacityGroups
    .map((g) => `${g.classId}:${g.students.length}:${g.capacity}`)
    .join("|");

  useEffect(() => {
    const relevantIds = new Set(
      overCapacityGroups.flatMap((g) => g.students.map((s) => s._tmpId)),
    );
    setStudentAssignment((prev) => {
      const next = {};
      Object.keys(prev).forEach((id) => {
        if (relevantIds.has(Number(id))) next[id] = prev[id];
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overCapacitySignature]);

  const isCapacityResolved = overCapacityGroups.every((group) => {
    const allAssigned = group.students.every(
      (s) => studentAssignment[s._tmpId],
    );
    if (!allAssigned) return false;
    const membershipCount = group.students.filter(
      (s) => studentAssignment[s._tmpId] === "membership",
    ).length;
    return membershipCount <= group.capacity;
  });

  // ── 24-Hour Countdown Timer based on persistent deadline ─────────
  useEffect(() => {
    if (!hasDiscountParam) {
      setReservationTimeLeft(null);
      setReservationExpired(false);
      return;
    }

    const storageKey = urlBookingId
      ? `samba_discount_deadline_${urlBookingId}`
      : `samba_discount_deadline_default`;

    let expiryEpoch = null;
    const rawUrlCreatedAt =
      searchParams.get("createdAt") ||
      searchParams.get("created_at") ||
      searchParams.get("CreatedAt");

    if (rawUrlCreatedAt) {
      let createdTime = new Date(rawUrlCreatedAt);
      if (Number.isNaN(createdTime.getTime())) {
        try {
          createdTime = new Date(decodeURIComponent(rawUrlCreatedAt));
        } catch (_) {}
      }
      if (!Number.isNaN(createdTime.getTime())) {
        expiryEpoch = createdTime.getTime() + RESERVATION_DURATION_MS;
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(storageKey, String(expiryEpoch));
          } catch (_) {}
        }
      }
    }

    if (!expiryEpoch && typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed = Number(saved);
          if (!Number.isNaN(parsed) && parsed > 0) {
            expiryEpoch = parsed;
          }
        }
      } catch (_) {}
    }

    if (!expiryEpoch) {
      expiryEpoch = Date.now() + RESERVATION_DURATION_MS;
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(storageKey, String(expiryEpoch));
        } catch (_) {}
      }
    }

    const tick = () => {
      const now = Date.now();
      const diff = expiryEpoch - now;
      if (diff <= 0) {
        setReservationTimeLeft(0);
        setReservationExpired(true);
      } else {
        setReservationTimeLeft(diff);
        setReservationExpired(false);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [hasDiscountParam, urlBookingId, searchParams]);

  // ── Auto-select venue from URL param (?venueId=...) ──────────────────────
  useEffect(() => {
    if (!urlVenueId || selectedVenue) return;
    const venueList = Array.isArray(venues)
      ? venues
      : venues?.capacityVenues || venues?.data || [];
    if (!venueList.length) return;

    const match = venueList.find(
      (v) => String(v.venueId ?? v.id) === String(urlVenueId),
    );
    if (match) {
      setSelectedVenue({
        value: match.venueId ?? match.id,
        label: match.venueName || match.name || "Unnamed venue",
        all: match,
      });
    }
  }, [venues, urlVenueId, selectedVenue]);

  // ── Prefill venue + student class selections from MyBookings navigation ────
  useEffect(() => {
    const venueList = Array.isArray(venues)
      ? venues
      : venues?.capacityVenues || venues?.data || [];
    if (!booking || !venueList.length) return;

    const sourceVenueId = booking?.venue?.id ?? booking?.venueId;
    if (sourceVenueId && !selectedVenue) {
      const match = venueList.find(
        (v) => String(v.venueId ?? v.id) === String(sourceVenueId),
      );
      if (match) {
        setSelectedVenue({
          value: match.venueId ?? match.id,
          label: match.venueName || booking?.venue?.name || match.name || "Venue",
          all: match,
        });
      }
    }

    const bookingStudents = booking?.students || [];
    if (bookingStudents.length) {
      const bookingNames = new Set(
        bookingStudents.map((bs) => (bs?.studentFirstName || "").toLowerCase()),
      );

      setStudents((prev) => {
        const enriched = prev.map((student) => {
          const match = bookingStudents.find(
            (bs) =>
              (bs?.studentFirstName || "").toLowerCase() ===
              (student.studentFirstName || "").toLowerCase(),
          );
          if (!match) return student;
          const sched =
            match?.classSchedule || match?.holidayClassSchedules || null;
          const classId =
            sched?.classScheduleId ?? sched?.id ?? sched?.classId ?? null;
          return {
            ...student,
            id: match?.id ?? student.id,
            selectedClassId: classId
              ? String(classId)
              : student.selectedClassId,
            selectedClassData: sched ?? student.selectedClassData,
          };
        });

        const inBooking = enriched.filter((s) =>
          bookingNames.has((s.studentFirstName || "").toLowerCase()),
        );
        const notInBooking = enriched.filter(
          (s) => !bookingNames.has((s.studentFirstName || "").toLowerCase()),
        );
        const reordered = [...inBooking, ...notInBooking];

        setSelectedStudentIds(inBooking.map((s) => s._tmpId));
        return reordered;
      });
    }

    const bookingParents = booking?.parents || [];
    if (bookingParents.length) {
      setParents((prev) =>
        prev.map((parent) => {
          const match =
            bookingParents.find(
              (bp) =>
                (bp?.parentEmail || "").toLowerCase() &&
                (bp?.parentEmail || "").toLowerCase() ===
                  (parent.parentEmail || "").toLowerCase(),
            ) ||
            bookingParents.find(
              (bp) =>
                (bp?.parentFirstName || "").toLowerCase() ===
                  (parent.parentFirstName || "").toLowerCase() &&
                (bp?.parentLastName || "").toLowerCase() ===
                  (parent.parentLastName || "").toLowerCase(),
            );
          return match ? { ...parent, id: match.id ?? parent.id } : parent;
        }),
      );
    }

    const bookingEmergency = Array.isArray(booking?.emergency)
      ? booking.emergency[0]
      : booking?.emergency;
    if (bookingEmergency?.id) {
      setEmergency((prev) => ({ ...prev, id: bookingEmergency.id }));
    }
  }, [booking, venues, isTokenValid]);

  // ── If link is invalid or expired, clear any automatic prefill from the booking link ──
  useEffect(() => {
    if (!isLinkExpired) return;

    setSelectedVenue(null);
    setSelectedDate(null);
    setMembershipPlan(null);
    setEditingClassId(null);
    if (profile) {
      const rawStudents = profile?.adminMeta?.students || [];
      const normalizeDOB = (raw) => {
        if (!raw) return "";
        return raw.includes("-") ? formatDOBForDisplay(raw) : raw;
      };
      const normalizedStudents = rawStudents.map((s, index) => ({
        _tmpId: s?.id ?? index,
        id: null,
        studentFirstName: s?.studentFirstName || "",
        studentLastName: s?.studentLastName || "",
        dateOfBirth: normalizeDOB(s?.dateOfBirth || s?.dob),
        age: s?.age ?? "",
        gender: s?.gender || "",
        medicalInformation: s?.medicalInformation || s?.medicalInfo || "",
        selectedClassId: null,
        selectedClassData: null,
      }));
      setStudents(
        normalizedStudents.length ? normalizedStudents : [INIT_STUDENT()],
      );
      if (normalizedStudents.length === 1) {
        setSelectedStudentIds([normalizedStudents[0]._tmpId]);
        setFlowStep("B");
      } else if (normalizedStudents.length > 1) {
        setSelectedStudentIds(normalizedStudents.map((s) => s._tmpId));
        setFlowStep("A");
      }
    }
  }, [isLinkExpired, profile]);

  useEffect(() => {
    const eligible =
      isReservedBookingFlow &&
      showStarterPack &&
      !reservationExpired;

    if (eligible && discountSource !== "manual") {
      setAppliedDiscount({
        status: true,
        message: "50% off applied for your reserved booking!",
        data: { type: "percentage", value: 50 },
      });
      setIsApplied(true);
      setIsChecked(true);
      setDiscountSource("auto");
    }

    if (!eligible && discountSource === "auto") {
      setAppliedDiscount(null);
      setIsApplied(false);
      setIsChecked(false);
      setDiscountSource(null);
    }
  }, [
    isReservedBookingFlow,
    showStarterPack,
    reservationExpired,
    discountSource,
  ]);

  const formatTimeLeft = (ms) => {
    if (ms === null) return "--:--:--";
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return { h, m, s };
  };

  // ── Pricing ──────────────────────────────────────────
  // Aaj sirf starter pack (+ delivery) collect hota hai.
  // Pro-rata Direct Debit ke saath 3-5 working days me collect hota hai.
  const calculateAmount = (startDate) => {
    if (!membershipPlan || !startDate) return;
    const monthlyPrice = Number(membershipPlan?.all?.price) || 0;
    const studentCount = activeStudents.length || 1;
    const starterPack = showStarterPack
      ? Number(starterPackPrice) * studentCount
      : 0;

    const parse = (s) => {
      if (!s || typeof s !== "string") return null;
      const [y, m, d] = s.split("-").map(Number);
      if (!y || !m || !d) return null;
      return new Date(y, m - 1, d);
    };

    const selected = parse(startDate);
    if (!selected) return;
    selected.setHours(0, 0, 0, 0);

    const allS = Array.from(availableDatesSet)
      .map((d) => {
        const x = parse(d);
        if (x) x.setHours(0, 0, 0, 0);
        return x;
      })
      .filter(Boolean);

    const inMonth = allS
      .filter(
        (d) =>
          d.getMonth() === selected.getMonth() &&
          d.getFullYear() === selected.getFullYear(),
      )
      .sort((a, b) => a - b);

    const first = inMonth[0];
    const isFirstSelected = first && selected.getTime() === first.getTime();
    const remaining = inMonth.filter((d) => d.getTime() >= selected.getTime());
    const proRataLessons = remaining.length;
    const ppl = Number(membershipPlan?.all?.priceLesson) || 0;
    const proRataCost = Math.min(
      Number((proRataLessons * ppl).toFixed(2)) || 0,
      monthlyPrice || 0,
    );
    const isFullMonth =
      (isFirstSelected && proRataLessons >= 3) || proRataCost >= monthlyPrice;

    let starterDiscount = 0;
    if (isApplied && appliedDiscount?.data) {
      starterDiscount =
        appliedDiscount.data.type === "percentage"
          ? (starterPack * Number(appliedDiscount.data.value)) / 100
          : Number(appliedDiscount.data.finalPrice || 0);
    }

    // Due today = discounted starter pack + delivery fee (delivery fee is NOT discounted)
    const deliveryFee = showStarterPack ? 3.99 : 0;
    const discountedStarterPack = Math.max(starterPack - starterDiscount, 0);
    const totalToday = showStarterPack
      ? Number((discountedStarterPack + deliveryFee).toFixed(2))
      : 0;

    const stripeAmount = totalToday;

    const breakdown = {
      pricePerClassPerChild: ppl,
      numberOfLessonsProRated: proRataLessons,
      finalProRataCost: proRataCost,
      starterPack,
      starterDiscount,
      deliveryFee,
      discountedStarterPack,
      totalAmountToday: totalToday,
      nextMonthPayment: Number(monthlyPrice.toFixed(2)) || 0,
      isFullMonthCharge: isFullMonth,
      stripeAmount,
    };
    setPricingBreakdown(breakdown);
    return { totalToday, breakdown };
  };

  const isStarterPackOptional = starterPackStatus === true;

  // ── Prefill Direct Debit email from first parent ───────────
  useEffect(() => {
    const firstParentEmail = parents[0]?.parentEmail;
    if (firstParentEmail && !payment.email) {
      setPayment((p) => ({ ...p, email: firstParentEmail }));
    }
  }, [parents]);

  // ── Discount handler ─────────────
  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) {
      setIsChecked(true);
      setIsApplied(false);
      return;
    }
    setIsChecked(true);
    setIsDiscountLoading(true);
    try {
      const payload = {
        starterPack: Number(starterPackPrice) || 89.99,
        code: String(discountCode || "").trim(),
      };
      let res;
      try {
        res = await fetch(`${API_BASE_URL}api/open/discount/apply`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok && res.status === 404 && !API_BASE_URL.includes("api.grabbite.com")) {
          const liveRes = await fetch("https://api.grabbite.com/api/open/discount/apply", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }).catch(() => null);
          if (liveRes && liveRes.ok) res = liveRes;
        }
      } catch (netErr) {
        if (!API_BASE_URL.includes("api.grabbite.com")) {
          res = await fetch("https://api.grabbite.com/api/open/discount/apply", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }).catch(() => null);
        }
        if (!res) throw netErr;
      }
      const result = await res.json().catch(() => ({}));
      if (res.ok && result?.status) {
        setAppliedDiscount(result);
        setIsApplied(true);
        setDiscountSource("manual");
      } else {
        setAppliedDiscount(null);
        setIsApplied(false);
        setDiscountSource(null);
        showErrorToast("Discount Error", result?.message || result?.error || "Invalid discount code");
      }
    } catch (err) {
      setIsApplied(false);
      setDiscountSource(null);
      showErrorToast("Discount Error", err?.message || "Network error while applying discount");
    } finally {
      setIsDiscountLoading(false);
    }
  };

  const toggleStudent = (id) => {
    if (id === undefined || id === null) return;
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // ── Payment field handlers ────────────────────────────
  const handleCardNumberChange = (e) => {
    const formatted = formatCardNumber(e?.target?.value);
    setPayment((p) => ({ ...p, cardNumber: formatted }));
    if (cardErrors.cardNumber)
      setCardErrors((errs) => ({ ...errs, cardNumber: "" }));
  };

  const handleExpiryChange = (e) => {
    const formatted = formatExpiry(e?.target?.value, payment.expiryDate);
    setPayment((p) => ({ ...p, expiryDate: formatted }));
    if (cardErrors.expiryDate)
      setCardErrors((errs) => ({ ...errs, expiryDate: "" }));
  };

  const handleCVCChange = (e) => {
    const formatted = formatCVC(e?.target?.value);
    setPayment((p) => ({ ...p, cvc: formatted }));
    if (cardErrors.cvc) setCardErrors((errs) => ({ ...errs, cvc: "" }));
  };

  const handleSortCodeChange = (e) => {
    const formatted = formatSortCode(e?.target?.value);
    setPayment((p) => ({ ...p, branch_code: formatted }));
    if (ddErrors.branch_code)
      setDdErrors((errs) => ({ ...errs, branch_code: "" }));
  };

  const handleAccountNumberChange = (e) => {
    const formatted = formatAccountNumber(e?.target?.value);
    setPayment((p) => ({ ...p, account_number: formatted }));
    if (ddErrors.account_number)
      setDdErrors((errs) => ({ ...errs, account_number: "" }));
  };

  // ── Details validation (Step B) ──────────────────────────
  const validateDetails = () => {
    const errs = {};
    if (!membershipPlan) {
      errs.membershipPlan = "Please select a membership plan";
    }
    if (!selectedDate) {
      errs.selectedDate = "Please choose a start date";
    }

    // Validate active students
    activeStudents.forEach((st, idx) => {
      const pfx = `st_${st._tmpId ?? idx}`;
      if (!(st.studentFirstName || "").trim()) {
        errs[`${pfx}_firstName`] = "First name is required";
      }
      if (!(st.studentLastName || "").trim()) {
        errs[`${pfx}_lastName`] = "Last name is required";
      }
      if (!(st.dateOfBirth || "").trim()) {
        errs[`${pfx}_dob`] = "Date of birth is required";
      } else if (!isValidDOB(st.dateOfBirth)) {
        errs[`${pfx}_dob`] = "Enter a valid date (DD/MM/YYYY)";
      }
      if (!(st.gender || "").trim()) {
        errs[`${pfx}_gender`] = "Gender is required";
      }
      if (!st.selectedClassId && !st.selectedClassData) {
        errs[`${pfx}_class`] = "Please select a class";
      }
      if (showStarterPack && !studentSizes[st._tmpId] && !st.starterPackSize) {
        errs[`${pfx}_kitSize`] = "Please select a uniform size";
      }
    });

    // Validate parent
    const p0 = parents[0] || {};
    if (!(p0.parentFirstName || "").trim()) {
      errs.p_firstName = "First name is required";
    }
    if (!(p0.parentLastName || "").trim()) {
      errs.p_lastName = "Last name is required";
    }
    if (!(p0.parentEmail || "").trim()) {
      errs.p_email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p0.parentEmail.trim())) {
      errs.p_email = "Enter a valid email address";
    }
    if (!(p0.parentPhoneNumber || "").trim()) {
      errs.p_phone = "Phone number is required";
    }

    // Validate emergency
    if (!emergency.sameAsAbove) {
      if (!(emergency.emergencyFirstName || "").trim()) {
        errs.e_firstName = "Emergency first name is required";
      }
      if (!(emergency.emergencyLastName || "").trim()) {
        errs.e_lastName = "Emergency last name is required";
      }
      if (!(emergency.emergencyPhoneNumber || "").trim()) {
        errs.e_phone = "Emergency phone number is required";
      }
      if (!(emergency.emergencyRelation || "").trim()) {
        errs.e_relation = "Relation to child is required";
      }
    }

    // Validate delivery address
    if (showStarterPack && !isStarterPackOptional) {
      if (!selectedAddress && !selectedAddressData?.line1 && !postcode.trim()) {
        errs.deliveryAddress = "Please provide a delivery address for the starter pack";
      }
    }

    if (hasOverCapacity && !isCapacityResolved) {
      errs.capacity = "Please resolve the class capacity choice";
    }

    setDetailsErrors(errs);

    if (Object.keys(errs).length > 0) {
      showErrorToast("Incomplete details", "Please fill in all required fields marked in red.");
      return false;
    }
    return true;
  };

  const handleContinueToPayment = () => {
    if (!validateDetails()) return;
    setFlowStep("C");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // ── DD validation ─────────────────────────────────────
  const validateDD = () => {
    const errs = {};
    if (!(payment.email || "").trim()) errs.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payment.email))
      errs.email = "Enter a valid email address";
    if (!(payment.account_holder_name || "").trim())
      errs.account_holder_name = "Account holder name is required";
    if (!(payment.line1 || "").trim()) errs.line1 = "Address is required";
    if (!(payment.city || "").trim()) errs.city = "City is required";
    if (!isValidSortCode(payment.branch_code || ""))
      errs.branch_code = "Enter a valid 6-digit sort code";
    if (!isValidAccountNumber(payment.account_number || ""))
      errs.account_number = "Enter a valid 8-digit account number";
    if (!payment.authorise)
      errs.authorise = "You must agree to the Direct Debit Guarantee";
    setDdErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Card validation ───────────────────────────────────
  const validateCard = () => {
    const errs = {};
    if (!isValidCardNumber(payment.cardNumber || ""))
      errs.cardNumber = "Enter a valid 16-digit card number";
    if (!isValidExpiry(payment.expiryDate || ""))
      errs.expiryDate = "Enter a valid expiry date (MM / YY)";
    if (!isValidCVC(payment.cvc || ""))
      errs.cvc = "Enter a valid CVC (3–4 digits)";
    if (!(payment.nameOnCard || "").trim())
      errs.nameOnCard = "Name on card is required";
    setCardErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // DD ke baad: always proceed to Card payment screen so card details are captured
  const handleDDContinue = () => {
    if (!validateDD()) return;
    setPayment((prev) => ({
      ...prev,
      nameOnCard:
        prev.nameOnCard ||
        prev.account_holder_name ||
        `${parents[0]?.parentFirstName || ""} ${parents[0]?.parentLastName || ""}`.trim(),
      zipCode:
        prev.zipCode ||
        prev.postCode ||
        prev.postcode ||
        selectedAddressData?.postcode ||
        postcode ||
        "",
    }));
    setFlowStep("E");
  };

  // ── Split students: over-capacity ones go by explicit parent choice,
  // everyone else is confirmed automatically ───────────────────────────────
  const splitStudentsByAssignment = (studentsList) => {
    const overCapacityIds = new Set(
      overCapacityGroups.flatMap((g) => g.students.map((s) => s._tmpId)),
    );

    const confirmed = [];
    const waitlisted = [];

    studentsList.forEach((s) => {
      if (
        overCapacityIds.has(s._tmpId) &&
        studentAssignment[s._tmpId] === "waitlist"
      ) {
        waitlisted.push(s);
      } else {
        confirmed.push(s);
      }
    });

    return { confirmed, waitlisted };
  };

  const handleSubmit = async () => {
    if (!validateCard()) return;
    setIsSubmitting(true);
    try {
      let parentData = {};
      try {
        parentData =
          JSON.parse(localStorage.getItem("parentData") || "{}") || {};
      } catch {
        parentData = {};
      }
      let parentId = parentData?.id;
      if (!parentId && token) {
        try {
          const parts = token.split(".");
          if (parts.length === 3) {
            const tokenPayload = JSON.parse(atob(parts[1]));
            parentId = tokenPayload.id || tokenPayload.userId || tokenPayload.parentId;
          }
        } catch (_) {}
      }
      const holderParts = (payment.account_holder_name || "")
        .trim()
        .split(" ")
        .filter(Boolean);

      const deliveryLine1 =
        selectedAddressData?.line1 || selectedAddress || payment.line1 || "NA";
      const deliveryCity = selectedAddressData?.city || payment.city || "NA";
      const buildingNumber = selectedAddressData?.buildingNumber || "NA";
      const deliveryPostcode =
        selectedAddressData?.postcode || postcode || payment.zipCode || "NA";

      // ── Split: who has a confirmed space vs who needs the waiting list ──
      const { confirmed: membershipStudents, waitlisted: waitlistStudents } =
        splitStudentsByAssignment(activeStudents);

      const studentCount = membershipStudents.length || activeStudents.length || 1;
      const starterPackBaseTotal = showStarterPack
        ? Number(starterPackPrice) * studentCount
        : 0;

      let starterPackDiscountAmount = 0;
      if (showStarterPack && isApplied && appliedDiscount?.data) {
        starterPackDiscountAmount =
          appliedDiscount.data.type === "percentage"
            ? (starterPackBaseTotal * Number(appliedDiscount.data.value)) / 100
            : Number(appliedDiscount.data.finalPrice || 0);
      }

      const discountedStarterPackPrice = showStarterPack
        ? Number(
            Math.max(
              starterPackBaseTotal - starterPackDiscountAmount,
              0,
            ).toFixed(2),
          )
        : 0;

      const deliveryFee = showStarterPack ? 3.99 : 0;
      const totalAmountToday = showStarterPack
        ? Number((discountedStarterPackPrice + deliveryFee).toFixed(2))
        : 0;

      const isBookAgain = urlBookingId && !conversionToken;

      const buildStudentPayload = (student) => {
        const studentSize = toVariantSize(
          studentSizes[student._tmpId] ||
          student?.starterPackSize ||
          student?.size ||
          getRecommendedSize(student?.age)
        );
        return {
          ...(isBookAgain && student?.id ? { id: student.id } : {}),
          studentFirstName: student?.studentFirstName || "",
          studentLastName: student?.studentLastName || "",
          dateOfBirth: toDateOnly(student?.dateOfBirth),
          age: Number(student?.age) || 0,
          gender: student?.gender || "",
          medicalInformation: student?.medicalInformation || "NA",
          classScheduleId: Number(student?.selectedClassId) || 1,
          starterPackSize: studentSize,
        };
      };

      const parentsPayload = parents.map((parent) => ({
        ...(isBookAgain && parent?.id ? { id: parent.id } : {}),
        parentFirstName: parent?.parentFirstName || "NA",
        parentLastName: parent?.parentLastName || "NA",
        parentEmail: parent?.parentEmail || "na@na.com",
        parentPhoneNumber: parent?.parentPhoneNumber || "00000000000",
        interestReason: parent?.interestReason || "Other",
        interestReasonOther: parent?.interestReasonOther || "NA",
        relationToChild: parent?.relationToChild || "Parent",
        howDidYouHear: parent?.howDidYouHear || "Google",
      }));

      const emergencyPayload = {
        ...(isBookAgain && emergency?.id ? { id: emergency.id } : {}),
        sameAsAbove: emergency?.sameAsAbove || false,
        emergencyFirstName: emergency?.emergencyFirstName || "NA",
        emergencyLastName: emergency?.emergencyLastName || "NA",
        emergencyPhoneNumber: emergency?.emergencyPhoneNumber || "00000000000",
        emergencyRelation: emergency?.emergencyRelation || "Parent",
      };

      // ── 1. Create the membership for students who have a confirmed space ──
      if (membershipStudents.length > 0) {
        const primarySize = membershipStudents[0]
          ? studentSizes[membershipStudents[0]._tmpId] ||
            membershipStudents[0].starterPackSize ||
            membershipStudents[0].size ||
            getRecommendedSize(membershipStudents[0]?.age)
          : "M";

        const payload = {
          venueId: selectedVenue?.value,
          conversionToken: conversionToken || null,
          conversion_token: conversionToken || null,
          bookingId: urlBookingId ? Number(urlBookingId) : undefined,
          id: urlBookingId ? Number(urlBookingId) : undefined,
          startDate: selectedDate,
          totalStudents: membershipStudents.length,
          students: membershipStudents.map(buildStudentPayload),
          parents: parentsPayload,
          starterPack: discountedStarterPackPrice,
          starterPackOriginalPrice: showStarterPack ? starterPackBaseTotal : 0, // audit trail
          starterPackDiscount: starterPackDiscountAmount,
          deliveryFee: deliveryFee,
          starterPackDeliveryFee: deliveryFee,
          totalAmountToday: totalAmountToday,
          totalAmount: totalAmountToday,
          amount: totalAmountToday,
          starterPackDeliveryAddress: showStarterPack
            ? {
                line1: deliveryLine1,
                city: deliveryCity,
                postcode: deliveryPostcode,
                buildingNumber,
              }
            : null,
          discountId:
            isApplied && appliedDiscount?.data?.id
              ? appliedDiscount.data.id
              : null,
          emergency: emergencyPayload,
          paymentPlanId: Number(membershipPlan?.value) || null ,
          payment: {
            account_holder_name: payment.account_holder_name || "",
            conversionToken: conversionToken || null,
            conversion_token: conversionToken || null,
            authorise: payment.authorise || false,
            price: Number(pricingBreakdown.nextMonthPayment) || 0,
            amount: totalAmountToday,
            totalAmountToday: totalAmountToday,
            starterPackAmount: discountedStarterPackPrice,
            deliveryCharge: deliveryFee,
            cardCharge: totalAmountToday,
            // Pro-rata Direct Debit ke saath collect hoga (aaj card se nahi)
            proRataAmount: Number(pricingBreakdown.finalProRataCost) || 0,
            line1: deliveryLine1,
            city: deliveryCity,
            postcode: (payment.zipCode || payment.postCode || deliveryPostcode || "").trim(),
            postCode: (payment.zipCode || payment.postCode || deliveryPostcode || "").trim(),
            nameOnCard: (payment.nameOnCard || "").trim(),
            cardNumber: (payment.cardNumber || "").replace(/\s/g, ""),
            expiryDate: (payment.expiryDate || "").trim(),
            cvc: (payment.cvc || "").trim(),
            country: payment.country || "United Kingdom",
            zipCode: (payment.zipCode || payment.postCode || deliveryPostcode || "").trim(),
          },
        };

        const actionEndpoint = `${API_BASE_URL}api/parent/actions/weekly-classes/membership/create/${parentId || ""}`;
        const APIURL = isBookAgain
          ? `${API_BASE_URL}api/parent/booking/start-membership/${urlBookingId}`
          : actionEndpoint;

        let response = await fetch(APIURL, {
          method: isBookAgain ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token || ""}`,
          },
          body: JSON.stringify(payload),
        });

        // Fallback to legacy route if actions route returns 404
        if (!isBookAgain && !response.ok && response.status === 404) {
          const fallbackUrl = `${API_BASE_URL}api/parent/booking/membership/create/${parentId || ""}`;
          try {
            const fallbackRes = await fetch(fallbackUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token || ""}`,
              },
              body: JSON.stringify(payload),
            });
            if (fallbackRes.ok) {
              response = fallbackRes;
            }
          } catch (_) {}
        }
        const data = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(
            data?.message ||
              data?.error ||
              "Something went wrong creating the membership.",
          );
      }

      // ── 2. Add the remaining students (no space) to the waiting list ──
      if (waitlistStudents.length > 0) {
        const waitlistPayload = {
          venueId: selectedVenue?.value,
          totalStudents: waitlistStudents.length,
          students: waitlistStudents.map(buildStudentPayload),
          parents: parentsPayload,
          emergency: emergencyPayload,
        };

        const waitlistRes = await fetch(
          `${API_BASE_URL}api/parent/booking/waiting-list/create/${parentId}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token || ""}`,
            },
            body: JSON.stringify(waitlistPayload),
          },
        );
        const waitlistData = await waitlistRes.json().catch(() => ({}));
        if (!waitlistRes.ok)
          throw new Error(
            waitlistData?.message ||
              waitlistData?.error ||
              "Something went wrong adding your child to the waiting list.",
          );
      }

      // ── 3. Compose one clear message covering both outcomes ──
      const confirmedNames = membershipStudents
        .map((s) => s.studentFirstName || "Child")
        .join(", ");
      const waitlistedNames = waitlistStudents
        .map((s) => s.studentFirstName || "Child")
        .join(", ");

      let message;
      if (membershipStudents.length && waitlistStudents.length) {
        message = `${confirmedNames} ${membershipStudents.length > 1 ? "have" : "has"} been booked onto the membership. ${waitlistedNames} ${waitlistStudents.length > 1 ? "have" : "has"} been added to the waiting list, as the class is currently at capacity — we'll be in touch as soon as a space opens up.`;
      } else if (waitlistStudents.length) {
        message = `${waitlistedNames} ${waitlistStudents.length > 1 ? "have" : "has"} been added to the waiting list, as the class is currently at capacity — we'll be in touch as soon as a space opens up.`;
      } else {
        message = "Your membership is confirmed!";
      }
      setSubmitResultMessage(message);

      clearDraft();
      setFlowStep("D");
    } catch (err) {
      showErrorToast("Error", err?.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // UI Flow Config — card payment step is always included so card details are captured
  const baseFlow = ["B", "C", "E", "D"];
  const baseLabels = ["Confirm & choose", "Direct Debit", "Card payment", "Done"];
  const flowStates = isMulti ? ["A", ...baseFlow] : baseFlow;
  const stepsLabels = isMulti ? ["Children", ...baseLabels] : baseLabels;
  const currentStepIndex = flowStates.indexOf(flowStep);
  const activeNames =
    activeStudents.map((s) => s?.studentFirstName || "Child").join(" & ") ||
    "your child";

  // ── DD button enabled check ───────────────────────────
  const isDDValid =
    (payment.email || "").trim() &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payment.email) &&
    (payment.account_holder_name || "").trim() &&
    (payment.line1 || "").trim() &&
    (payment.city || "").trim() &&
    isValidSortCode(payment.branch_code || "") &&
    isValidAccountNumber(payment.account_number || "") &&
    payment.authorise;
  // ── Card button enabled check ─────────────────────────
  const isCardValid =
    isValidCardNumber(payment.cardNumber || "") &&
    isValidExpiry(payment.expiryDate || "") &&
    isValidCVC(payment.cvc || "") &&
    (payment.nameOnCard || "").trim();

  // ── Input class helper ────────────────────────────────
  const inputClass = (hasErr) =>
    `w-full font-inherit text-[14px] border rounded-[10px] px-3.5 py-3 focus:outline-none focus:ring-2 transition-colors ${
      hasErr
        ? "border-[#e53e3e] focus:ring-[#e53e3e]/30 bg-[#fff5f5]"
        : "border-[#e7ebf1] focus:ring-[#3b7df6]"
    }`;

  const handleAddStudents = () => {
    setNewChildForm({
      studentFirstName: "",
      studentLastName: "",
      dateOfBirth: "",
      gender: "",
      medicalInformation: "",
    });
    setNewChildErrors({});
    setIsAddChildOpen(true);
  };

  const handleNewChildDOBChange = (e) => {
    const formatted = formatDOBInput(e?.target?.value);
    setNewChildForm((f) => ({ ...f, dateOfBirth: formatted }));
    if (newChildErrors.dateOfBirth)
      setNewChildErrors((errs) => ({ ...errs, dateOfBirth: "" }));
  };

  const validateNewChild = () => {
    const errs = {};
    if (!newChildForm.studentFirstName.trim())
      errs.studentFirstName = "First name is required";
    if (!newChildForm.studentLastName.trim())
      errs.studentLastName = "Last name is required";
    if (!isValidDOB(newChildForm.dateOfBirth))
      errs.dateOfBirth = "Enter a valid date (DD/MM/YYYY)";
    if (!newChildForm.gender) errs.gender = "Gender is required";
    setNewChildErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveNewChild = () => {
    if (!validateNewChild()) return;
    setIsSavingChild(true);

    const newStudent = {
      ...INIT_STUDENT(),
      studentFirstName: newChildForm.studentFirstName.trim(),
      studentLastName: newChildForm.studentLastName.trim(),
      dateOfBirth: newChildForm.dateOfBirth,
      age: calculateAge(newChildForm.dateOfBirth),
      gender: newChildForm.gender,
      medicalInformation: newChildForm.medicalInformation.trim() || "NA",
    };

    setStudents((prev) => [...prev, newStudent]);
    setSelectedStudentIds((prev) => [...prev, newStudent._tmpId]);

    setIsSavingChild(false);
    setIsAddChildOpen(false);
  };

  if (
    !venues ||
    starterPackStatusLoading ||
    tokenValidationLoading ||
    (profile === null && profileLoading)
  ) {
    return <Loader />;
  }

  return (
    <div className="min-h-screen booking-page bg-[#f4f6f9] text-[#1f2733] poppins pb-28 sm:pb-16 pt-3">
      {/* Band */}
      <div className="bg-[#1e3a6e] text-white mx-3 sm:mx-6 rounded-[14px] px-3.5 sm:px-5 py-3 sm:py-4 flex items-center gap-2.5 sm:gap-3 font-semibold text-[16px] sm:text-[18px]">
        <span
          className="cursor-pointer opacity-90 flex items-center"
          onClick={() => {
            if (currentStepIndex > 0)
              setFlowStep(flowStates[currentStepIndex - 1]);
          }}
        >
          <ChevronLeft size={20} />
        </span>
        Booking
      </div>

      <div className="max-w-[1100px] mt-3 sm:mt-5 mx-auto md:px-6 pt-3 sm:pt-5 px-2.5 sm:px-4">
        {/* Steps */}
        <div className="hidden md:flex items-center justify-center gap-2 mb-5 flex-wrap">
          {flowStates.map((fs, i) => {
            const isActive = fs === flowStep;
            const isDone = i < currentStepIndex;
            return (
              <React.Fragment key={fs}>
                <div
                  className={`flex items-center gap-2 text-[14px] font-semibold ${isActive ? "text-[#1f2733]" : "text-[#6b7685]"}`}
                >
                  <span
                    className={`w-6 h-6 rounded-full border-[1.5px] flex items-center justify-center text-[14px] ${
                      isActive
                        ? "bg-[#21b573] border-[#21b573] text-white"
                        : isDone
                          ? "bg-[#cdeede] border-[#cdeede] text-[#21b573]"
                          : "bg-white border-[#e7ebf1]"
                    }`}
                  >
                    {isDone ? <Check size={13} /> : i + 1}
                  </span>
                  {stepsLabels[i]}
                </div>
                {i < flowStates.length - 1 && (
                  <span className="w-8 h-[2px] bg-[#e7ebf1] rounded-[2px]" />
                )}
              </React.Fragment>
            );
          })}
        </div>
        {/* 24-Hour Special Offer Countdown Banner: ONLY visible when Conversation Token Verification API explicitly returns true */}
        {is24HourOfferVisible &&
          !reservationExpired &&
          (reservationTimeLeft !== null && reservationTimeLeft > 0 ? (
            (() => {
              const t = formatTimeLeft(reservationTimeLeft);
              const pad = (n) => String(n).padStart(2, "0");
              return (
                <div className="mx-auto md:px-6 px-2 mt-4">
                  <div className="bg-gradient-to-r from-[#fff4e0] to-[#ffe9c7] border border-[#ffd9a0] text-[#92561a] rounded-[14px] p-[12px_18px] flex items-center justify-center gap-[14px] flex-wrap shadow-xs">
                    <div className="text-[14px] font-semibold text-[#92561a]">
                      ⚡ Book within 24 hours for <strong>50% off</strong> the
                      full Samba starter pack
                    </div>
                    <div className="flex items-center gap-[6px]">
                      {[
                        ["h", t.h],
                        ["m", t.m],
                        ["s", t.s],
                      ].map(([unit, val], i) => (
                        <React.Fragment key={unit}>
                          <span className="bg-[#7a4310] text-white font-semibold text-[15px] rounded-[8px] p-[6px_9px] min-w-[38px] text-center tabular-nums">
                            {pad(val)}
                          </span>
                          {i < 2 && (
                            <span className="text-[#7a4310] font-semibold">
                              :
                            </span>
                          )}
                        </React.Fragment>
                      ))}
                      <span className="text-[10px] text-[#92561a] font-semibold uppercase tracking-wide">
                        Left
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : null)}

        {is24HourOfferVisible && reservationExpired && (
          <div className="mx-auto md:px-6 px-2 mt-4">
            <div className="bg-[#fff5f5] border border-[#feb2b2] text-[#c53030] rounded-[14px] px-5 py-3.5 flex items-center gap-2.5 font-semibold text-[14px]">
              <AlertTriangle size={18} />
              Your 24-hour reservation discount has expired — the 50% discount is no longer available, but you can still continue booking.
            </div>
          </div>
        )}

        {conversionToken &&
          tokenValidation &&
          tokenValidation.valid === false && (
            <div className="mx-auto md:px-6 px-2 mt-4">
              <div className="bg-[#fff5f5] border border-[#feb2b2] text-[#c53030] rounded-[14px] px-5 py-3.5 flex items-center gap-2.5 font-semibold text-[14px]">
                <AlertTriangle size={18} />
                {tokenValidation.message ||
                  "This link is invalid or has expired — please request a new one."}
              </div>
            </div>
          )}
        {/* Screens */}
        <div className="bg-white mt-4 sm:mt-6 rounded-[16px] sm:rounded-[18px] shadow-[0_8px_30px_rgba(20,40,80,0.08)] p-3.5 sm:p-6 md:p-10 md:pt-7">
          {/* SCREEN A */}
          {flowStep === "A" && (
            <div>
              <div className="text-center text-[23px] font-semibold mb-1.5 tracking-tight">
                Who's this membership for?
              </div>
              <div className="text-center text-[#6b7685] text-[14px] mb-6">
                Select one or more children to enrol
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-2.5 mb-5 w-full max-w-md mx-auto sm:max-w-none">
                <button className="w-full sm:w-auto font-semibold text-[14px] rounded-[30px] px-4 py-2.5 bg-[#eaf1fe] text-[#3b7df6] border border-[#eaf1fe]">
                  Select an existing child
                </button>
                <button
                  onClick={handleAddStudents}
                  className="w-full sm:w-auto font-semibold text-[14px] rounded-[30px] px-4 py-2.5 bg-white text-[#6b7685] border border-[#e7ebf1]"
                >
                  Add a new child
                </button>
              </div>

              <div className="flex justify-center gap-4 flex-wrap mb-2">
                {students.map((s, i) => {
                  const isSel = selectedStudentIds.includes(s._tmpId);
                  return (
                    <div
                      key={s._tmpId ?? i}
                      onClick={() => toggleStudent(s._tmpId)}
                      className={`w-[230px] border-[1.5px] rounded-[14px] p-4 cursor-pointer transition-all relative ${
                        isSel
                          ? "border-[#3b7df6] ring-4 ring-[#3b7df6]/10"
                          : "border-[#e7ebf1] hover:border-[#bcd0f5]"
                      }`}
                    >
                      <div
                        className={`absolute top-3.5 right-3.5 w-[22px] h-[22px] rounded-full border-2 flex items-center justify-center text-white text-[14px] ${
                          isSel
                            ? "bg-[#3b7df6] border-[#3b7df6]"
                            : "border-[#e7ebf1]"
                        }`}
                      >
                        {isSel && <Check size={13} />}
                      </div>
                      <div className="text-[#3b7df6] font-semibold text-[14px] mb-3">
                        {s.studentFirstName || `Child ${i + 1}`}
                      </div>
                      <div className="grid grid-cols-2 gap-y-3 gap-x-2">
                        <div>
                          <div className="text-[14px] text-[#6b7685]">
                            Date of birth
                          </div>
                          <div className="text-[14px] font-semibold">
                            {s.dateOfBirth || "-"}
                          </div>
                        </div>
                        <div>
                          <div className="text-[14px] text-[#6b7685]">Age</div>
                          <div className="text-[14px] font-semibold">
                            {s.age || "-"}
                          </div>
                        </div>
                        <div>
                          <div className="text-[14px] text-[#6b7685]">
                            Gender
                          </div>
                          <div className="text-[14px] font-semibold">
                            {s.gender || "-"}
                          </div>
                        </div>
                        <div>
                          <div className="text-[14px] text-[#6b7685]">
                            Class
                          </div>
                          <div className="text-[14px] font-semibold">
                            {s.selectedClassData?.className || ""}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#e7ebf1] p-4 z-40 flex gap-3 w-full sm:relative sm:bottom-auto sm:left-auto sm:right-auto sm:bg-transparent sm:border-t-0 sm:p-0 sm:z-auto justify-center sm:mt-[28px] sm:w-auto">
                <button
                  onClick={() => navigate(-1)}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[34px] py-3.5 border border-[#e7ebf1] text-[#1f2733] bg-white"
                >
                  Cancel
                </button>
                <button
                  disabled={selectedStudentIds.length === 0}
                  onClick={() => setFlowStep("B")}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[34px] py-3.5 border border-[#3b7df6] text-white bg-[#3b7df6] disabled:opacity-50 hover:bg-[#2f6ae0]"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {/* SCREEN B */}
          {flowStep === "B" && (
            <div>
              <div className="text-center poppins text-[23px] font-semibold mb-1.5 tracking-tight">
                Book {activeNames}'s membership
              </div>
              <div className="text-center poppins text-[#6b7685] text-[14px] mb-6">
                Confirm the details, choose a plan, and you're done
              </div>

              {/* Venue selector */}
              <div className="mb-6">
                <div
                  style={{
                    background: "linear-gradient(120deg, #1e3a6e, #2f5aa0)",
                  }}
                  className="text-white px-5 py-3 rounded-t-[14px] flex items-center justify-between gap-3 flex-wrap"
                >
                  <div className="flex items-center gap-2.5 font-semibold text-[13px] md:text-[15px]">
                    <MapPin size={16} />{" "}
                    {selectedVenue?.label || "Select a venue..."}
                  </div>
                  <button
                    onClick={() => setIsChangingVenue(!isChangingVenue)}
                    className="bg-white/15 border border-white/35 text-white rounded-[20px] px-3.5 py-1.5 text-[12px] font-semibold"
                  >
                    Change venue
                  </button>
                </div>
                {isChangingVenue && (
                  <div className="border border-t-0 border-[#e7ebf1] px-5 py-3.5 flex gap-6 flex-wrap bg-[#f4f6f9]">
                    <div className="w-full">
                      <Select
                        styles={rsStyles(false)}
                        options={venueOptions}
                        value={
                          venueOptions.find(
                            (o) => o.value === selectedVenue?.value,
                          ) || null
                        }
                        placeholder={
                          venueOptions.length
                            ? "Select a venue to see available details..."
                            : "No venues available"
                        }
                        isDisabled={venueOptions.length === 0}
                        isClearable={false}
                        onChange={(opt) => {
                          if (!opt) return;
                          setSelectedVenue({
                            value: opt.value,
                            label: opt.label,
                            all: opt.all,
                          });
                          setMembershipPlan(null);
                          setSelectedDate(null);
                          setIsChangingVenue(false);
                          setStudents((prev) =>
                            prev.map((s) => ({
                              ...s,
                              selectedClassId: null,
                              selectedClassData: null,
                            })),
                          );

                          setDiscountCode("");
                          setAppliedDiscount(null);
                          setIsApplied(false);
                          setIsChecked(false);
                          setDiscountSource(null);
                        }}
                      />
                    </div>
                  </div>
                )}

                {selectedVenue &&
                  urlBookingId &&
                  !reservationExpired &&
                  isTokenValid &&
                  (() => {
                    const firstClass = activeStudents.find(
                      (s) => s.selectedClassData,
                    )?.selectedClassData;
                    const classDay =
                      firstClass?.day || firstClass?.dayOfWeek || "";
                    const classTime =
                      firstClass?.time ||
                      (firstClass?.startTime && firstClass?.endTime
                        ? `${firstClass.startTime} – ${firstClass.endTime}`
                        : "");
                    return (
                      <div className="flex gap-[26px] flex-wrap p-[14px_20px] border border-t-0 border-[#e7ebf1] bg-white">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[11px] uppercase tracking-[0.04em] text-[#6b7685] font-semibold">
                            Day
                          </span>
                          <span className="text-[14px] capitalize font-semibold text-[#1f2733]">
                            {classDay || "-"}
                          </span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[11px] uppercase tracking-[0.04em] text-[#6b7685] font-semibold">
                            Time
                          </span>
                          <span className="text-[14px] font-semibold text-[#1f2733]">
                            {classTime || "-"}
                          </span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[11px] uppercase tracking-[0.04em] text-[#6b7685] font-semibold">
                            Trial date
                          </span>
                          <span className="text-[14px] font-semibold text-[#1f2733]">
                            {formatDateForDisplay(
                              booking?.trialDate ||
                                matchedBooking?.trialDate ||
                                matchedBooking?.startDate ||
                                booking?.startDate ||
                                selectedDate,
                            ) || "-"}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                {/* Student class selectors */}
                {activeStudents.map((s, idx) => {
                  const isEditingThis = editingClassId === s._tmpId;
                  const showSelector = !s.selectedClassData || isEditingThis;

                  return (
                    <div
                      key={s._tmpId ?? idx}
                      className={`border border-t-0 border-[#e7ebf1] p-3.5 px-5 flex flex-col gap-3.5 ${idx === activeStudents.length - 1 && !showStarterPack ? "rounded-b-[14px]" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-3.5 flex-wrap">
                        <div className="flex items-center gap-2">
                          <div className="w-[35px] h-[35px] rounded-full bg-[#eaf1fe] flex items-center justify-center font-semibold text-[#3b7df6]">
                            {(s.studentFirstName || "?")[0]}
                          </div>
                          <div>
                            <div className="font-semibold text-[16px]">
                              {s.studentFirstName} {s.studentLastName}
                            </div>
                            {s.selectedClassData && !isEditingThis && (
                              <div className="text-[10px] md:text-[12px] text-[#6b7685]">
                                Class:{" "}
                                {`${s.selectedClassData?.className || ""}${s.selectedClassData?.level ? ` (${s.selectedClassData.level})` : ""}`}
                              </div>
                            )}
                          </div>
                        </div>
                        {s.selectedClassData && (
                          <div className="flex items-center gap-2">
                            {!isEditingThis && (
                              <div
                                onClick={() =>
                                  setEditingClassId(
                                    isEditingThis ? null : s._tmpId,
                                  )
                                }
                                className="bg-[#e7f8f0] text-[#0e7a4d] font-semibold text-[12.5px] p-[6px_12px] rounded-[20px] flex items-center gap-2"
                              >
                                <span className="w-4 h-4 rounded-full bg-[#21b573] text-white flex items-center justify-center">
                                  <Star size={10} fill="currentColor" />
                                </span>
                                Coach's verdict: {s?.selectedClassData?.level}{" "}
                                level
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {/* Student personal details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 mt-2 pt-3 border-t border-[#e7ebf1]">
                        <div>
                          <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">
                            First name *
                          </label>
                          <input
                            type="text"
                            placeholder="First name"
                            className={inputClass(!!detailsErrors[`st_${s._tmpId}_firstName`])}
                            value={s.studentFirstName || ""}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^A-Za-z\s]/g, "");
                              setStudents((prev) =>
                                prev.map((item) =>
                                  item._tmpId === s._tmpId ? { ...item, studentFirstName: val } : item
                                )
                              );
                              if (detailsErrors[`st_${s._tmpId}_firstName`]) {
                                setDetailsErrors((errs) => ({ ...errs, [`st_${s._tmpId}_firstName`]: "" }));
                              }
                            }}
                          />
                          {detailsErrors[`st_${s._tmpId}_firstName`] && (
                            <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors[`st_${s._tmpId}_firstName`]}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">
                            Last name *
                          </label>
                          <input
                            type="text"
                            placeholder="Last name"
                            className={inputClass(!!detailsErrors[`st_${s._tmpId}_lastName`])}
                            value={s.studentLastName || ""}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^A-Za-z\s]/g, "");
                              setStudents((prev) =>
                                prev.map((item) =>
                                  item._tmpId === s._tmpId ? { ...item, studentLastName: val } : item
                                )
                              );
                              if (detailsErrors[`st_${s._tmpId}_lastName`]) {
                                setDetailsErrors((errs) => ({ ...errs, [`st_${s._tmpId}_lastName`]: "" }));
                              }
                            }}
                          />
                          {detailsErrors[`st_${s._tmpId}_lastName`] && (
                            <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors[`st_${s._tmpId}_lastName`]}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">
                            Date of birth (DD/MM/YYYY) *
                          </label>
                          <input
                            type="text"
                            placeholder="DD/MM/YYYY"
                            maxLength={10}
                            inputMode="numeric"
                            className={inputClass(!!detailsErrors[`st_${s._tmpId}_dob`])}
                            value={s.dateOfBirth || ""}
                            onChange={(e) => {
                              const formatted = formatDOBInput(e.target.value);
                              const computedAge = calculateAge(formatted);
                              setStudents((prev) =>
                                prev.map((item) =>
                                  item._tmpId === s._tmpId
                                    ? { ...item, dateOfBirth: formatted, age: computedAge || item.age }
                                    : item
                                )
                              );
                              if (detailsErrors[`st_${s._tmpId}_dob`]) {
                                setDetailsErrors((errs) => ({ ...errs, [`st_${s._tmpId}_dob`]: "" }));
                              }
                            }}
                          />
                          {detailsErrors[`st_${s._tmpId}_dob`] && (
                            <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors[`st_${s._tmpId}_dob`]}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">
                            Age
                          </label>
                          <input
                            type="text"
                            placeholder="Age"
                            readOnly
                            disabled
                            className="w-full font-inherit text-[13px] border border-[#e7ebf1] bg-[#f4f6f9] text-[#6b7685] rounded-[10px] px-3.5 py-2.5 cursor-not-allowed"
                            value={s.age ? `${s.age} years` : (calculateAge(s.dateOfBirth) ? `${calculateAge(s.dateOfBirth)} years` : "-")}
                          />
                        </div>

                        <div>
                          <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">
                            Gender *
                          </label>
                          <Select
                            styles={rsStyles(!!detailsErrors[`st_${s._tmpId}_gender`])}
                            options={genderOptions}
                            value={genderOptions.find((o) => o.value.toLowerCase() === (s.gender || "").toLowerCase()) || null}
                            placeholder="Select gender"
                            onChange={(opt) => {
                              setStudents((prev) =>
                                prev.map((item) =>
                                  item._tmpId === s._tmpId ? { ...item, gender: opt?.value || "" } : item
                                )
                              );
                              if (detailsErrors[`st_${s._tmpId}_gender`]) {
                                setDetailsErrors((errs) => ({ ...errs, [`st_${s._tmpId}_gender`]: "" }));
                              }
                            }}
                          />
                          {detailsErrors[`st_${s._tmpId}_gender`] && (
                            <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors[`st_${s._tmpId}_gender`]}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">
                            Medical information
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Asthma, allergies, or None"
                            className={inputClass(false)}
                            value={s.medicalInformation || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setStudents((prev) =>
                                prev.map((item) =>
                                  item._tmpId === s._tmpId ? { ...item, medicalInformation: val } : item
                                )
                              );
                            }}
                          />
                        </div>
                      </div>

                      {showSelector && (
                        <div className="flex items-end gap-3">
                          <div className="flex-1">
                            <label className="block text-[14px] font-semibold mb-1.5">
                              Select class for{" "}
                              {s.studentFirstName || "this child"}
                            </label>
                            <Select
                              styles={rsStyles(false)}
                              options={classOptions}
                              value={
                                classOptions.find(
                                  (o) => o.value === s.selectedClassId,
                                ) || null
                              }
                              isDisabled={
                                !selectedVenue || classOptions.length === 0
                              }
                              placeholder={
                                !selectedVenue
                                  ? "Select a venue first"
                                  : classOptions.length
                                    ? "Choose a class..."
                                    : "No classes available"
                              }
                              onChange={(opt) => {
                                if (!opt) return;
                                setStudents((prev) =>
                                  prev.map((st) =>
                                    st._tmpId === s._tmpId
                                      ? {
                                          ...st,
                                          selectedClassId: opt.value,
                                          selectedClassData: opt.all,
                                        }
                                      : st,
                                  ),
                                );
                                setEditingClassId(null);
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {hasOverCapacity &&
                overCapacityGroups.map((group) => {
                  const membershipCount = group.students.filter(
                    (s) => studentAssignment[s._tmpId] === "membership",
                  ).length;
                  const overLimit = membershipCount > group.capacity;
                  return (
                    <div
                      key={group.classId}
                      className="border border-[#feb2b2] bg-[#fff5f5] rounded-[14px] p-4 mb-4"
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <AlertTriangle
                          size={18}
                          className="text-[#c53030] shrink-0 mt-0.5"
                        />
                        <div>
                          <div className="font-semibold text-[#c53030] text-[14px] mb-1">
                            Not enough space in {group.className}
                          </div>
                          <div className="text-[14px] text-[#7a3030]">
                            Only {group.capacity} spot
                            {group.capacity !== 1 ? "s" : ""} available for{" "}
                            {group.students.length} children in this class.
                            Choose who gets the membership now — anyone else
                            will join the waiting list.
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        {group.students.map((s) => {
                          const choice = studentAssignment[s._tmpId];
                          return (
                            <div
                              key={s._tmpId}
                              className="flex items-center justify-between gap-3 bg-white border border-[#f3d0d0] rounded-[10px] px-3.5 py-2.5 flex-wrap"
                            >
                              <span className="font-semibold text-[14px] md:text-[16px] text-[#1f2733]">
                                {s.studentFirstName || "Child"}{" "}
                                {s.studentLastName}
                              </span>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAssignment(s._tmpId, "membership")
                                  }
                                  className={`text-[14px] font-semibold rounded-[20px] px-3.5 py-1.5 border ${
                                    choice === "membership"
                                      ? "bg-[#21b573] border-[#21b573] text-white"
                                      : "bg-white border-[#e7ebf1] text-[#1f2733]"
                                  }`}
                                >
                                  Book membership
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAssignment(s._tmpId, "waitlist")
                                  }
                                  className={`text-[14px] font-semibold rounded-[20px] px-3.5 py-1.5 border ${
                                    choice === "waitlist"
                                      ? "bg-[#e6a400] border-[#e6a400] text-white"
                                      : "bg-white border-[#e7ebf1] text-[#1f2733]"
                                  }`}
                                >
                                  Waiting list
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div
                        className={`text-[14px] font-semibold mt-3 ${overLimit ? "text-[#c53030]" : "text-[#6b7685]"}`}
                      >
                        {membershipCount} of {group.capacity} membership spot
                        {group.capacity !== 1 ? "s" : ""} selected
                        {overLimit
                          ? " — please move at least one child to the waiting list."
                          : ""}
                      </div>
                    </div>
                  );
                })}
                {/* Parent / Guardian Details Card */}
                <div className="border border-[#e7ebf1] rounded-[14px] p-4 sm:p-5 my-5 bg-[#fdfdfd]">
                  <div className="flex items-center gap-2.5 mb-3.5 pb-2.5 border-b border-[#e7ebf1]">
                    <div className="w-8 h-8 rounded-lg bg-[#f3e8ff] flex items-center justify-center text-[#9333ea]">
                      <User size={16} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-[15px] text-[#1f2733]">Parent / Guardian details</h4>
                      <p className="text-[12px] text-[#6b7685]">Primary contact for booking notifications and updates</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">First name *</label>
                      <input
                        type="text"
                        placeholder="First name"
                        className={inputClass(!!detailsErrors.p_firstName)}
                        value={parents[0]?.parentFirstName || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^A-Za-z\s]/g, "");
                          setParents((prev) => [{ ...prev[0], parentFirstName: val }]);
                          if (detailsErrors.p_firstName) setDetailsErrors((errs) => ({ ...errs, p_firstName: "" }));
                        }}
                      />
                      {detailsErrors.p_firstName && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors.p_firstName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Last name *</label>
                      <input
                        type="text"
                        placeholder="Last name"
                        className={inputClass(!!detailsErrors.p_lastName)}
                        value={parents[0]?.parentLastName || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^A-Za-z\s]/g, "");
                          setParents((prev) => [{ ...prev[0], parentLastName: val }]);
                          if (detailsErrors.p_lastName) setDetailsErrors((errs) => ({ ...errs, p_lastName: "" }));
                        }}
                      />
                      {detailsErrors.p_lastName && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors.p_lastName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Email address *</label>
                      <input
                        type="email"
                        placeholder="email@example.com"
                        className={inputClass(!!detailsErrors.p_email)}
                        value={parents[0]?.parentEmail || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setParents((prev) => [{ ...prev[0], parentEmail: val }]);
                          if (detailsErrors.p_email) setDetailsErrors((errs) => ({ ...errs, p_email: "" }));
                        }}
                      />
                      {detailsErrors.p_email && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors.p_email}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Phone number *</label>
                      <PhoneNumberInput
                        value={parents[0]?.parentPhoneNumber || ""}
                        onChange={(val) => {
                          setParents((prev) => [{ ...prev[0], parentPhoneNumber: val }]);
                          if (detailsErrors.p_phone) setDetailsErrors((errs) => ({ ...errs, p_phone: "" }));
                        }}
                        placeholder="Enter phone number"
                        className={detailsErrors.p_phone ? "border-[#e53e3e] bg-[#fff5f5]" : ""}
                      />
                      {detailsErrors.p_phone && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors.p_phone}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Relation to child</label>
                      <Select
                        styles={rsStyles(false)}
                        options={relationOptions}
                        value={relationOptions.find((o) => o.value.toLowerCase() === (parents[0]?.relationToChild || "").toLowerCase()) || null}
                        placeholder="Select relation"
                        onChange={(opt) => {
                          setParents((prev) => [{ ...prev[0], relationToChild: opt?.value || "" }]);
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">How did you hear about us?</label>
                      <Select
                        styles={rsStyles(false)}
                        options={hearOptions}
                        value={hearOptions.find((o) => o.value.toLowerCase() === (parents[0]?.howDidYouHear || "").toLowerCase()) || null}
                        placeholder="Select option"
                        onChange={(opt) => {
                          setParents((prev) => [{ ...prev[0], howDidYouHear: opt?.value || "" }]);
                        }}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Why are you interested in Samba?</label>
                      {parents[0]?.isCustomReason ? (
                        <div className="relative">
                          <input
                            placeholder="Please specify your reason"
                            className={inputClass(false)}
                            value={parents[0]?.interestReason || ""}
                            onChange={(e) => {
                              setParents((prev) => [{ ...prev[0], interestReason: e.target.value }]);
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setParents((prev) => [{ ...prev[0], interestReason: "", isCustomReason: false }]);
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#3b7df6] font-bold cursor-pointer"
                          >
                            ← Back to List
                          </button>
                        </div>
                      ) : (
                        <Select
                          styles={rsStyles(false)}
                          placeholder="Select your goal / reason"
                          options={interestReasonOptions}
                          value={interestReasonOptions.find((o) => o.value === (parents[0]?.interestReason || "")) || null}
                          onChange={(opt) => {
                            if (opt?.value === "Other") {
                              setParents((prev) => [{ ...prev[0], interestReason: "", isCustomReason: true }]);
                            } else {
                              setParents((prev) => [{ ...prev[0], interestReason: opt?.value || "", isCustomReason: false }]);
                            }
                          }}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Emergency Contact Card */}
                <div className="border border-[#e7ebf1] rounded-[14px] p-4 sm:p-5 mb-5 bg-[#fdfdfd]">
                  <div className="flex items-center gap-2.5 mb-3.5 pb-2.5 border-b border-[#e7ebf1]">
                    <div className="w-8 h-8 rounded-lg bg-[#ffe4e6] flex items-center justify-center text-[#e11d48]">
                      <AlertTriangle size={16} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-[15px] text-[#1f2733]">Emergency contact</h4>
                      <p className="text-[12px] text-[#6b7685]">Required for student safety during training sessions</p>
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer mb-3.5 select-none">
                    <input
                      type="checkbox"
                      checked={emergency.sameAsAbove}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const p0 = parents[0] || {};
                        setEmergency({
                          sameAsAbove: checked,
                          emergencyFirstName: checked ? p0.parentFirstName || "" : "",
                          emergencyLastName: checked ? p0.parentLastName || "" : "",
                          emergencyPhoneNumber: checked ? p0.parentPhoneNumber || "" : "",
                          emergencyRelation: checked ? p0.relationToChild || "Mother" : "",
                        });
                        if (checked) {
                          setDetailsErrors((errs) => {
                            const next = { ...errs };
                            delete next.e_firstName;
                            delete next.e_lastName;
                            delete next.e_phone;
                            delete next.e_relation;
                            return next;
                          });
                        }
                      }}
                      className="rounded border-[#e7ebf1] text-[#3b7df6] focus:ring-[#3b7df6] w-4 h-4 cursor-pointer"
                    />
                    <span className="text-[13px] text-[#6b7685] font-semibold">
                      Same as Parent / Guardian details above
                    </span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Emergency First name *</label>
                      <input
                        type="text"
                        placeholder="First name"
                        disabled={emergency.sameAsAbove}
                        className={inputClass(!!detailsErrors.e_firstName)}
                        value={emergency.emergencyFirstName || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^A-Za-z\s]/g, "");
                          setEmergency((prev) => ({ ...prev, emergencyFirstName: val }));
                          if (detailsErrors.e_firstName) setDetailsErrors((errs) => ({ ...errs, e_firstName: "" }));
                        }}
                      />
                      {detailsErrors.e_firstName && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors.e_firstName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Emergency Last name *</label>
                      <input
                        type="text"
                        placeholder="Last name"
                        disabled={emergency.sameAsAbove}
                        className={inputClass(!!detailsErrors.e_lastName)}
                        value={emergency.emergencyLastName || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^A-Za-z\s]/g, "");
                          setEmergency((prev) => ({ ...prev, emergencyLastName: val }));
                          if (detailsErrors.e_lastName) setDetailsErrors((errs) => ({ ...errs, e_lastName: "" }));
                        }}
                      />
                      {detailsErrors.e_lastName && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors.e_lastName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Emergency Phone number *</label>
                      <PhoneNumberInput
                        value={emergency.emergencyPhoneNumber || ""}
                        readOnly={emergency.sameAsAbove}
                        onChange={(val) => {
                          setEmergency((prev) => ({ ...prev, emergencyPhoneNumber: val }));
                          if (detailsErrors.e_phone) setDetailsErrors((errs) => ({ ...errs, e_phone: "" }));
                        }}
                        placeholder="Enter phone number"
                        className={detailsErrors.e_phone ? "border-[#e53e3e] bg-[#fff5f5]" : ""}
                      />
                      {detailsErrors.e_phone && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors.e_phone}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[13px] font-semibold text-[#1f2733] mb-1">Relation to child</label>
                      <Select
                        styles={rsStyles(!!detailsErrors.e_relation)}
                        options={relationOptions}
                        isDisabled={emergency.sameAsAbove}
                        value={relationOptions.find((o) => o.value.toLowerCase() === (emergency.emergencyRelation || "").toLowerCase()) || null}
                        placeholder="Select relation"
                        onChange={(opt) => {
                          setEmergency((prev) => ({ ...prev, emergencyRelation: opt?.value || "" }));
                          if (detailsErrors.e_relation) setDetailsErrors((errs) => ({ ...errs, e_relation: "" }));
                        }}
                      />
                      {detailsErrors.e_relation && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">{detailsErrors.e_relation}</p>
                      )}
                    </div>
                  </div>
                </div>

              {/* Starter pack section */}
              {showStarterPack && (
                <>
                  <div className="text-[13px] md:text-[15px] tracking-wide font-semibold uppercase text-[#6b7685] mb-3">
                    Starter pack
                  </div>
                  <div className="grid md:grid-cols-[200px_1fr] gap-5 border border-[#e7ebf1] rounded-[14px] p-[18px] mb-[14px] items-center">
                    <div className="bg-gradient-to-br from-[#15336b] to-[#ffd21f] rounded-[12px] h-[150px] flex items-center justify-center text-white text-center font-semibold relative overflow-hidden">
                      <img
                        src={starterPackImage}
                        alt="Samba starter pack"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <h5 className="text-[14px] md:text-[16px] font-semibold mb-2.5 text-[#1f2733]">
                        Every membership includes the Samba starter pack:
                      </h5>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2.5 list-none">
                        {[
                          "Samba T-shirt, shorts & socks",
                          "Drawstring bag",
                          "Skills ball",
                          "Road to Rio skills tracker book",
                        ].map((item, i) => (
                          <li
                            key={i}
                            className="text-[12px] md:text-[13.5px] flex items-center gap-2 text-[#1f2733]"
                          >
                            <GiCheckMark
                              size={14}
                              className="text-[#21b573] shrink-0"
                            />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Starter pack price + discount */}
                  {(() => {
                    return (
                      <div className="border border-[#e7ebf1] rounded-[14px] p-4 mb-4 relative overflow-hidden">
                        {/* Discount code */}
                        <div>
                          <label className="block text-[14px] font-semibold mb-1.5">
                            Discount code (optional)
                          </label>
                          <div className="flex flex-wrap gap-2">
                            <input
                              className="flex-1 font-inherit text-[14px] border border-[#e7ebf1] rounded-[10px] px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b7df6]"
                              value={discountCode}
                              placeholder="Enter discount code"
                              onChange={(e) => {
                                const val = e.target.value;
                                setDiscountCode(val);
                                setIsChecked(false);

                                const eligible =
                                  isReservedBookingFlow &&
                                  showStarterPack &&
                                  !reservationExpired;

                                if (!val.trim() && eligible) {
                                  setAppliedDiscount({
                                    status: true,
                                    message:
                                      "50% off applied for your reserved booking!",
                                    data: { type: "percentage", value: 50 },
                                  });
                                  setIsApplied(true);
                                  setDiscountSource("auto");
                                } else {
                                  setAppliedDiscount(null);
                                  setIsApplied(false);
                                  setDiscountSource(null);
                                }
                              }}
                            />
                            <button
                              onClick={handleApplyDiscount}
                              disabled={
                                isDiscountLoading || !discountCode.trim()
                              }
                              className="bg-[#1e3a6e] text-white rounded-[10px] px-5 py-3 font-semibold text-[14px] disabled:opacity-50"
                            >
                              {isDiscountLoading ? "Applying..." : "Apply"}
                            </button>
                          </div>
                          {isChecked &&
                            !isDiscountLoading &&
                            (isApplied ? (
                              <p className="text-[#21b573] text-[14px] mt-1.5 flex items-center gap-1">
                                <Check size={12} />{" "}
                                {appliedDiscount?.message ||
                                  "Discount applied!"}
                              </p>
                            ) : (
                              <p className="text-[#e53e3e] text-[14px] mt-1.5">
                                Invalid discount code
                              </p>
                            ))}
                        </div>
                      </div>
                    );
                  })()}
                  {/* Kit size per student */}

                  {showStarterPack && (
                    <div className="text-[14px] font-semibold uppercase tracking-[0.5px] text-[#6b7685] mb-1 mt-5">
                      Student & kit size{" "}
                      <button
                        type="button"
                        onClick={() => setIsSizeChartOpen(true)}
                        className="normal-case text-[#3b7df6] font-semibold text-[12px] hover:underline ml-2"
                      >
                        Size chart
                      </button>
                    </div>
                  )}
                  {activeStudents.map((s, idx) => {
                    const currentSize =
                      studentSizes[s._tmpId] ||
                      s.starterPackSize ||
                      s.size ||
                      getRecommendedSize(s.age);
                    return (
                      <div
                        key={s._tmpId ?? idx}
                        className={`border border-[#e7ebf1] rounded-[10px] p-3 mb-3 flex items-center justify-between gap-4 flex-wrap`}
                      >
                        <div>
                          <div className="flex items-center gap-3">
                            <div className="w-[35px] h-[35px] rounded-full bg-[#eaf1fe] flex items-center justify-center font-semibold text-[#3b7df6]">
                              {(s.studentFirstName || "?")[0]}
                            </div>
                            <div className="font-semibold text-[14px] md:text-[16px]">
                              {s.studentFirstName} {s.studentLastName}
                              <div className="font-medium text-gray-400 text-[10px] md:text-[13px]">
                                Age: {s.age} .{" "}
                                {s.selectedClassData?.className ||
                                   "Class not selected"}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex-1 min-w-[150px] max-w-[150px]">
                          <label
                            htmlFor={`size-${s._tmpId}`}
                            className="block text-[11px] uppercase font-semibold text-gray-500"
                          >
                            Kit Size
                          </label>
                          <Select
                            styles={rsStyles(false)}
                            options={sizeOptions}
                            value={
                              sizeOptions.find(
                                (o) => o.value === currentSize,
                              ) || null
                            }
                            placeholder="Select size..."
                            onChange={(opt) => {
                              const size = opt?.value || "";
                              setStudentSizes((prev) => ({
                                ...prev,
                                [s._tmpId]: size,
                              }));
                              setStudents((prev) =>
                                prev.map((st) =>
                                  st._tmpId === s._tmpId
                                    ? { ...st, starterPackSize: size, size: size }
                                    : st,
                                ),
                              );
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {/* Address lookup */}
                  {showStarterPack && (
                    <div className="border border-[#e7ebf1] rounded-[14px] p-4 mt-1 mb-5">
                      <div className="font-semibold text-[14px] mb-3 flex flex-wrap items-center gap-2">
                        <Truck size={16} /> Delivery address
                        <span className="font-medium text-[#6b7685] text-[14px]">
                          {isStarterPackOptional
                            ? "— optional, you already have a starter pack on file"
                            : "— where should we send the starter pack?"}
                        </span>{" "}
                      </div>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                        <div className="flex-1">
                          <label className="block text-[14px] font-semibold mb-1.5">
                            Postcode
                          </label>
                          <input
                            className="w-full font-inherit text-[14px] border border-[#e7ebf1] rounded-[10px] px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b7df6]"
                            value={postcode}
                            onChange={(e) => {
                              setPostcode(e.target.value);
                              setAddressError("");
                              setAddressList([]);
                              setSelectedAddress("");
                              setSelectedAddressData(null);
                            }}
                            placeholder="e.g. OX25 4JT"
                          />
                        </div>
                        <button
                          className="bg-[#3b7df6] text-white rounded-[12px] px-5 py-[11px] font-semibold text-[14px] whitespace-nowrap border border-[#3b7df6] disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto flex items-center justify-center"
                          disabled={!postcode || addressLoading}
                          onClick={async () => {
                            setAddressLoading(true);
                            setAddressError("");
                            try {
                              const result =
                                await getAddressesByPostcode(postcode);
                              if (result?.success) {
                                setAddressList(result.addresses || []);
                                setShowAddrSelect(true);
                              } else {
                                setAddressError(
                                  result?.message ||
                                    "Could not find addresses for this postcode.",
                                );
                                setShowAddrSelect(false);
                              }
                            } catch (err) {
                              setAddressError(
                                err?.message ||
                                  "Could not find addresses for this postcode.",
                              );
                              setShowAddrSelect(false);
                            } finally {
                              setAddressLoading(false);
                            }
                          }}
                        >
                          {addressLoading ? "Searching..." : "Find address"}
                        </button>
                      </div>
                      {addressError && (
                        <div className="mt-3 text-[14px] text-[#e53e3e] bg-[#fff5f5] border border-[#feb2b2] rounded-lg px-3.5 py-2.5 flex items-start gap-2">
                          <AlertTriangle
                            size={16}
                            className="shrink-0 mt-0.5"
                          />
                          <span>{addressError}</span>
                        </div>
                      )}
                      {showAddrSelect && addressOptions.length > 0 && (
                        <div className="mt-3">
                          <label className="block text-[14px] font-semibold mb-1.5">
                            Select your address
                          </label>
                          <Select
                            styles={rsStyles(false)}
                            options={addressOptions}
                            value={
                              addressOptions.find(
                                (o) => o.value === selectedAddress,
                              ) || null
                            }
                            placeholder="Select from the list"
                            onChange={(opt) => {
                              setSelectedAddress(opt?.value || "");
                              setSelectedAddressData(opt?.all || null);
                            }}
                          />
                          {selectedAddress && (
                            <div className="mt-3 text-[12px] md:text-[14px] text-[#0e7a4d] font-semibold bg-[#e7f8f0] rounded-lg px-3.5 py-2.5 flex items-center gap-2">
                              <Check size={14} />
                              Starter pack will ship here.
                              <span
                                className="text-[#3b7df6] cursor-pointer underline ml-1.5"
                                onClick={() => {
                                  setSelectedAddress("");
                                  setSelectedAddressData(null);
                                }}
                              >
                                Change
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                      {showAddrSelect &&
                        addressOptions.length === 0 &&
                        !addressLoading && (
                          <div className="mt-3 text-[14px] text-[#8a6d00] bg-[#fffcf0] border border-[#ffd21f] rounded-lg px-3.5 py-2.5 flex items-center gap-2">
                            <MapPin size={16} />
                            No addresses found for this postcode. Try a
                            different one.
                          </div>
                        )}
                    </div>
                  )}
                </>
              )}

              {/* Membership plan */}
              {selectedVenue ? (
                <>
                  <div className="text-[14px] font-semibold uppercase tracking-[0.5px] text-[#6b7685] mb-4 mt-5">
                    Choose your membership plan
                  </div>
                  {paymentPlanOptions.length === 0 ? (
                    <div className="border border-[#ffd21f] bg-[#fffcf0] text-[#8a6d00] font-medium p-4 rounded-[12px] text-[14px] mb-2 flex items-start gap-3">
                      <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                      <div>
                        No membership plans are available for {numberOfStudents}{" "}
                        student{numberOfStudents > 1 ? "s" : ""} at this venue.
                        <br />
                        <button
                          onClick={() => setIsChangingVenue(true)}
                          className="text-[#3b7df6] font-semibold mt-1.5 underline hover:text-[#2f6ae0]"
                        >
                          Please select a different venue
                        </button>{" "}
                        to continue.
                      </div>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-3.5 mb-2">
                      {paymentPlanOptions.map((plan, idx) => {
                        const isSel = membershipPlan?.value === plan.value;
                        const titleLower = (
                          plan.all?.title || ""
                        ).toLowerCase();
                        const is12Month = titleLower.includes("12");
                        const is6Month = titleLower.includes("6");
                        return (
                          <div
                            key={plan?.value ?? idx}
                            onClick={() => setMembershipPlan(plan)}
                            className={`border-[1.5px] rounded-[18px] p-5 pb-7 cursor-pointer transition-all relative ${isSel ? "border-[#3b7df6] bg-[#f5f9ff] ring-4 ring-[#3b7df6]/10" : "border-[#e7ebf1] hover:border-[#bcd0f5]"}`}
                          >
                            <span
                              className={`absolute top-4 right-4 w-5 h-5 rounded-full border-2 ${isSel ? "border-[#3b7df6] bg-white ring-inset ring-4 ring-[#3b7df6]" : "border-[#e7ebf1]"}`}
                            />
                            <div className="text-[12px] text-[#6b7685] font-semibold">
                              {is12Month
                                ? "Best value"
                                : is6Month
                                  ? "More flexible · not a rolling commitment"
                                  : "Standard Plan"}
                            </div>
                            <div className="text-[17px] font-semibold my-0.5 mb-1.5 text-[#1f2733]">
                              {plan.all?.title || "Plan"}
                            </div>
                            <div className="text-[22px] font-semibold text-[#1e3a6e]">
                              £{plan.all?.price ?? 0}
                              <small className="text-[13px] text-[#6b7685] font-medium">
                                {" "}
                                / month
                              </small>
                            </div>
                            {is12Month && (
                              <span className="inline-block mt-2 bg-[#e7f8f0] text-[#0e7a4d] text-[11px] font-semibold px-2.5 py-[3px] rounded-[20px]">
                                Save £60 / year
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className="text-[14px] font-semibold  tracking-[0.04em] text-[#6b7685] mb-3 mt-5 text-center py-4 flex flex-col items-center gap-2">
                  Select a venue above to view membership plans
                </div>
              )}

              {/* Calendar */}
              {membershipPlan && (
                <>
                  <div className="text-[14px] font-semibold uppercase tracking-[0.5px] text-[#6b7685] mb-1 mt-5">
                    Select your start date
                  </div>
                  {availableDatesSet.size === 0 ? (
                    <div className="border border-[#ffd21f] bg-[#fffcf0] text-[#8a6d00] font-medium p-4 rounded-[12px] text-[14px] mb-6 flex items-start gap-3">
                      <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                      <div>
                        <b>No session dates available</b> at{" "}
                        <b>{selectedVenue?.label || "this venue"}</b>.<br />
                        <button
                          onClick={() => setIsChangingVenue(true)}
                          className="text-[#3b7df6] font-semibold mt-1.5 underline hover:text-[#2f6ae0] block"
                        >
                          Select a different venue to continue
                        </button>
                      </div>
                    </div>
                  ) : (
                    (() => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const hasFutureDates = Array.from(availableDatesSet).some(
                        (dateStr) => {
                          const dateObj = new Date(dateStr);
                          if (Number.isNaN(dateObj.getTime())) return false;
                          dateObj.setHours(0, 0, 0, 0);
                          return dateObj >= today;
                        },
                      );
                      return hasFutureDates ? (
                        <div className="border border-[#e7ebf1] rounded-[14px] p-[18px] max-w-[360px] mb-6">
                          <div className="flex items-center justify-between mb-3">
                            <button
                              onClick={() => {
                                const nd = new Date(currentDate);
                                nd.setMonth(nd.getMonth() - 1);
                                setCurrentDate(nd);
                              }}
                              className="border border-[#e7ebf1] bg-white rounded-full w-[30px] h-[30px] flex items-center justify-center text-[#6b7685] font-semibold hover:bg-[#f4f6f9]"
                            >
                              <ChevronLeft size={16} />
                            </button>
                            <span className="font-semibold text-[15px]">
                              {currentDate.toLocaleString("default", {
                                month: "long",
                              })}{" "}
                              {year}
                            </span>
                            <button
                              onClick={() => {
                                const nd = new Date(currentDate);
                                nd.setMonth(nd.getMonth() + 1);
                                setCurrentDate(nd);
                              }}
                              className="border border-[#e7ebf1] bg-white rounded-full w-[30px] h-[30px] flex items-center justify-center text-[#6b7685] font-semibold hover:bg-[#f4f6f9]"
                            >
                              <ChevronRight size={16} />
                            </button>
                          </div>
                          <div className="grid grid-cols-7 gap-1 text-center">
                            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                              <div
                                key={i}
                                className="text-[11px] text-[#6b7685] font-semibold py-1"
                              >
                                {d}
                              </div>
                            ))}
                            {Array.from({
                              length:
                                (new Date(year, month, 1).getDay() + 6) % 7,
                            }).map((_, i) => (
                              <div key={`e${i}`} />
                            ))}
                            {Array.from({
                              length: new Date(year, month + 1, 0).getDate(),
                            }).map((_, i) => {
                              const d = i + 1;
                              const dateStr = `${year}-${(month + 1).toString().padStart(2, "0")}-${d.toString().padStart(2, "0")}`;
                              const isAvail = availableDatesSet.has(dateStr);
                              const isSel = selectedDate === dateStr;
                              const dateObj = new Date(year, month, d);
                              const todayLocal = new Date();
                              todayLocal.setHours(0, 0, 0, 0);
                              const isPast = dateObj < todayLocal;
                              let styleClass = "text-[#c2c8d2]";
                              if (isAvail) {
                                if (isPast)
                                  styleClass =
                                    "bg-[#ffebee] text-[#d32f2f] font-semibold cursor-not-allowed";
                                else
                                  styleClass =
                                    "bg-[#eef5ff] text-[#1f2733] font-semibold cursor-pointer hover:bg-[#dcebff]";
                              }
                              if (isSel)
                                styleClass =
                                  "!bg-[#3b7df6] !text-white font-semibold cursor-pointer";
                              return (
                                <div
                                  key={d}
                                  onClick={() => {
                                    if (isAvail && !isPast)
                                      setSelectedDate(dateStr);
                                  }}
                                  className={`py-[9px] text-[13px] rounded-lg ${styleClass}`}
                                >
                                  {d}
                                </div>
                              );
                            })}
                          </div>
                          <div className="text-[12px] text-[#6b7685] mt-2.5 flex items-center gap-2">
                            <span className="w-[11px] h-[11px] rounded-[3px] bg-[#eef5ff] border border-[#cfe0fb] inline-block"></span>{" "}
                            Only dates with an available class are selectable
                          </div>
                        </div>
                      ) : (
                        <div className="border border-[#ffd21f] bg-[#fffcf0] text-[#8a6d00] font-medium p-4 rounded-[12px] text-[14px] mb-6 flex items-start gap-3">
                          <AlertTriangle
                            size={18}
                            className="shrink-0 mt-0.5"
                          />
                          <div>
                            <b>All session dates have passed</b> at{" "}
                            <b>{selectedVenue?.label || "this venue"}</b>.<br />
                            <button
                              onClick={() => setIsChangingVenue(true)}
                              className="text-[#3b7df6] font-semibold mt-1.5 underline hover:text-[#2f6ae0] block"
                            >
                              Select a different venue to continue
                            </button>
                          </div>
                        </div>
                      );
                    })()
                  )}
                </>
              )}

              {/* Price breakdown */}
              {selectedDate && (
                <div className="bg-[#f7f9fc] border border-[#e7ebf1] rounded-[14px] p-[18px_20px] mt-5">
                  <h4 className="text-[14px] font-semibold uppercase tracking-[0.5px] text-[#6b7685] mb-4 mt-5">
                    Price breakdown
                  </h4>
                  <div className="flex justify-between items-center text-[14px] py-[6px]  ">
                    <span className="text-[#6b7685]">
                      {membershipPlan?.label || "Plan"} · {numberOfStudents}{" "}
                      student{numberOfStudents > 1 ? "s" : ""}
                    </span>
                    <span className="font-semibold">
                      £{(pricingBreakdown.nextMonthPayment || 0).toFixed(2)} /
                      mo
                    </span>
                  </div>
                  {showStarterPack && (
                    <>
                      {isApplied && pricingBreakdown.starterDiscount > 0 ? (
                        <div className="flex justify-between items-center text-[14px] py-[6px] text-[#0e7a4d] font-semibold">
                          <span>
                            Starter pack
                            {activeStudents.length > 1
                              ? ` × ${activeStudents.length}`
                              : ""}
                            {" – discount applied"}
                          </span>
                          <span className="font-semibold">
                            <span className="text-[#9aa4b2] line-through text-[13px] mr-1.5">
                              £{(pricingBreakdown.starterPack || 0).toFixed(2)}
                            </span>
                            £
                            {(
                              (pricingBreakdown.starterPack || 0) -
                              (pricingBreakdown.starterDiscount || 0)
                            ).toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-between items-center text-[14px] py-[6px]">
                          <span className="text-[#6b7685]">
                            Starter pack
                            {activeStudents.length > 1
                              ? ` × ${activeStudents.length}`
                              : ""}
                          </span>
                          <span className="font-semibold">
                            £{(pricingBreakdown.starterPack || 0).toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-center text-[14px] py-[6px]">
                        <span className="text-[#6b7685]">Delivery fee</span>
                        <span className="font-semibold">£3.99</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between items-center text-[14px] py-[6px]  ">
                    <span className="text-[#6b7685]">
                      {getProRataLabel()}
                      <span className="block text-[11px] text-[#6b7685]/80">
                        Collected by Direct Debit
                      </span>
                    </span>
                    <span className="font-semibold">
                      £{(pricingBreakdown.finalProRataCost || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="h-[1px] bg-[#e7ebf1] my-2.5" />
                  <div className="flex justify-between items-center text-[17px] font-semibold pt-2">
                    <span className="text-[#6b7685] font-semibold">
                      Due today
                    </span>
                    <span className="text-[#1e3a6e] font-semibold">
                      £{(pricingBreakdown.totalAmountToday || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#6b7685] bg-[#eef5ff] rounded-[8px] p-[10px_12px] mt-2.5 leading-[1.6]">
                    <b className="text-[#1f2733]">Today:</b>{" "}
                    {showStarterPack
                      ? "only your starter pack and delivery are paid by card."
                      : "nothing is collected today."}
                    <br />
                    <b className="text-[#1f2733]">By Direct Debit:</b> your
                    pro-rata (£
                    {(pricingBreakdown.finalProRataCost || 0).toFixed(2)}) is
                    collected within 3–5 working days.
                    <br />
                    <b className="text-[#1f2733]">
                      From {formatDate(firstPaymentDate)}:
                    </b>{" "}
                    your first full monthly payment (£
                    {(pricingBreakdown.nextMonthPayment || 0).toFixed(2)}), then
                    on the 1st of each month.
                  </div>
                </div>
              )}

              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#e7ebf1] p-4 z-40 flex gap-3 w-full sm:relative sm:bottom-auto sm:left-auto sm:right-auto sm:bg-transparent sm:border-t-0 sm:p-0 sm:z-auto justify-center sm:mt-[28px] sm:w-auto">
                <button
                  onClick={() => (isMulti ? setFlowStep("A") : navigate(-1))}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[34px] py-3.5 border border-[#e7ebf1] text-[#1f2733] bg-white"
                >
                  Cancel
                </button>
                <button
                  disabled={
                    !membershipPlan ||
                    !selectedDate ||
                    (showStarterPack &&
                      !isStarterPackOptional &&
                      !selectedAddress) ||
                    (showStarterPack &&
                      !isStarterPackOptional &&
                      activeStudents.some((s) => !studentSizes[s._tmpId])) ||
                    activeStudents.some((s) => !s.selectedClassData) ||
                    (hasOverCapacity && !isCapacityResolved)
                  }
                  onClick={handleContinueToPayment}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[34px] py-3.5 border border-[#3b7df6] text-white bg-[#3b7df6] disabled:opacity-50 hover:bg-[#2f6ae0]"
                >
                  Continue to payment
                </button>
              </div>
            </div>
          )}

          {/* SCREEN C — Direct Debit */}
          {flowStep === "C" && (
            <div>
              <div className="text-center text-[23px] font-semibold mb-1.5 tracking-tight">
                Set up your monthly Direct Debit
              </div>
              <div className="text-center text-[#6b7685] text-[14px] mb-6">
                This covers your pro-rata and membership, collected by Direct
                Debit
              </div>

              <div className="grid md:grid-cols-[1fr_1.3fr] gap-8">
                {/* Summary */}
                <div className="bg-[#f1f6ff] rounded-[14px] p-[22px]">
                  <h3 className="text-[#1e3a6e] text-[18px] mb-[14px] font-bold">
                    Your membership
                  </h3>
                  <div className="flex justify-between text-[13.5px] py-1 text-[#6b7685]">
                    <span>{membershipPlan?.label || "Plan"}</span>
                    <span>
                      £{(pricingBreakdown.nextMonthPayment || 0).toFixed(2)} /
                      mo
                    </span>
                  </div>
                  <div className="flex justify-between text-[13.5px] py-1 text-[#6b7685]">
                    <span>Start date</span>
                    <span>{formatDateForDisplay(selectedDate) || "-"}</span>
                  </div>
                  <div className="flex justify-between text-[13.5px] py-1 text-[#6b7685]">
                    <span>Pro-rata (3–5 working days)</span>
                    <span>
                      £{(pricingBreakdown.finalProRataCost || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[13.5px] py-1 text-[#6b7685]">
                    <span>First full payment</span>
                    <span>{formatDate(firstPaymentDate)}</span>
                  </div>
                  <div className="flex justify-between text-[18px] font-bold text-[#1e3a6e] mt-[14px] border-t border-[#d4e0f5] pt-[12px]">
                    <span className="text-[14px] font-bold">
                      Monthly from {formatDate(firstPaymentDate)}
                    </span>
                    <span className="text-[18px] font-bold">
                      £{(pricingBreakdown.nextMonthPayment || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Form */}
                <div>
                  <h3 className="text-[18px] mb-1 font-semibold">
                    Direct Debit details
                  </h3>
                  <p className="text-[13px] text-[#6b7685] mb-[18px]">
                    Your pro-rata is collected within 3–5 working days, then
                    your monthly membership payment on the 1st of each month.
                  </p>

                  <div className="mb-4">
                    <label className="block text-[13px] font-semibold mb-1.5">
                      Email address
                    </label>
                    <input
                      type="email"
                      className={inputClass(!!ddErrors.email)}
                      value={payment.email}
                      onChange={(e) => {
                        setPayment((p) => ({ ...p, email: e.target.value }));
                        if (ddErrors.email)
                          setDdErrors((errs) => ({ ...errs, email: "" }));
                      }}
                      placeholder="Enter email address"
                    />
                    <div className="text-[11px] text-[#6b7685] mt-1">
                      Direct Debit confirmation will be sent here
                    </div>
                    {ddErrors.email && (
                      <p className="text-[11px] text-[#e53e3e] mt-1">
                        {ddErrors.email}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3.5 mb-2">
                    <div className="">
                      <label className="block text-[13px] font-semibold mb-1.5">
                        Account holder name
                      </label>
                      <input
                        className={inputClass(!!ddErrors.account_holder_name)}
                        value={payment.account_holder_name}
                        onChange={(e) => {
                          setPayment((p) => ({
                            ...p,
                            account_holder_name: e.target.value,
                          }));
                          if (ddErrors.account_holder_name)
                            setDdErrors((errs) => ({
                              ...errs,
                              account_holder_name: "",
                            }));
                        }}
                        placeholder="Full name as on bank account"
                      />
                      {ddErrors.account_holder_name && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">
                          {ddErrors.account_holder_name}
                        </p>
                      )}
                    </div>

                    {/* Address + City */}
                    <div className="">
                      <label className="block text-[13px] font-semibold mb-1.5">
                        Address
                      </label>
                      <input
                        className={inputClass(!!ddErrors.line1)}
                        value={payment.line1}
                        onChange={(e) => {
                          setPayment((p) => ({ ...p, line1: e.target.value }));
                          if (ddErrors.line1)
                            setDdErrors((errs) => ({ ...errs, line1: "" }));
                        }}
                        placeholder="Street address"
                        autoComplete="address-line1"
                      />
                      {ddErrors.line1 && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">
                          {ddErrors.line1}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mb-4">
                    <label className="block text-[13px] font-semibold mb-1.5">
                      City
                    </label>
                    <input
                      className={inputClass(!!ddErrors.city)}
                      value={payment.city}
                      onChange={(e) => {
                        setPayment((p) => ({ ...p, city: e.target.value }));
                        if (ddErrors.city)
                          setDdErrors((errs) => ({ ...errs, city: "" }));
                      }}
                      placeholder="City"
                      autoComplete="address-level2"
                    />
                    {ddErrors.city && (
                      <p className="text-[11px] text-[#e53e3e] mt-1">
                        {ddErrors.city}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3.5 mb-2">
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5">
                        Sort code
                      </label>
                      <input
                        className={inputClass(!!ddErrors.branch_code)}
                        value={payment.branch_code}
                        onChange={handleSortCodeChange}
                        placeholder="12-34-56"
                        inputMode="numeric"
                        maxLength={8}
                      />
                      <div className="text-[11px] text-[#6b7685] mt-1">
                        6 digits, auto-formatted
                      </div>
                      {ddErrors.branch_code && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">
                          {ddErrors.branch_code}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5">
                        Account number
                      </label>
                      <input
                        className={inputClass(!!ddErrors.account_number)}
                        value={payment.account_number}
                        onChange={handleAccountNumberChange}
                        placeholder="00000000"
                        inputMode="numeric"
                        maxLength={8}
                      />
                      <div className="text-[11px] text-[#6b7685] mt-1">
                        8 digits
                      </div>
                      {ddErrors.account_number && (
                        <p className="text-[11px] text-[#e53e3e] mt-1">
                          {ddErrors.account_number}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      className={`flex items-start gap-2.5 text-[14px] cursor-pointer ${ddErrors.authorise ? "text-[#e53e3e]" : "text-[#6b7685]"}`}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 cursor-pointer"
                        checked={payment.authorise}
                        onChange={(e) => {
                          setPayment((p) => ({
                            ...p,
                            authorise: e.target.checked,
                          }));
                          if (ddErrors.authorise)
                            setDdErrors((errs) => ({ ...errs, authorise: "" }));
                        }}
                      />
                      <span className="font-medium text-[12px]">
                        I agree to the <strong>Direct Debit Guarantee</strong>,{" "}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setLegalModalSlug("terms-and-conditions");
                          }}
                          className="font-bold text-[#00A6E3] hover:underline cursor-pointer"
                        >
                          Terms &amp; Conditions
                        </button>{" "}
                        and{" "}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setLegalModalSlug("privacy-policy");
                          }}
                          className="font-bold text-[#00A6E3] hover:underline cursor-pointer"
                        >
                          Privacy Policy
                        </button>
                        .
                      </span>
                    </label>
                    {ddErrors.authorise && (
                      <p className="text-[14px] text-[#e53e3e] mt-1 ml-6">
                        {ddErrors.authorise}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#e7ebf1] p-4 z-40 flex gap-3 w-full sm:relative sm:bottom-auto sm:left-auto sm:right-auto sm:bg-transparent sm:border-t-0 sm:p-0 sm:z-auto justify-center sm:mt-[28px] sm:w-auto">
                <button
                  onClick={() => setFlowStep("B")}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[34px] py-3.5 border border-[#e7ebf1] text-[#1f2733] bg-white"
                >
                  Back
                </button>
                <button
                  onClick={handleDDContinue}
                  disabled={!isDDValid || isSubmitting}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[34px] py-3.5 border border-[#3b7df6] text-white bg-[#3b7df6] disabled:opacity-50 hover:bg-[#2f6ae0] flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader inline size="w-4 h-4" />}
                  Continue to card payment
                </button>
              </div>
            </div>
          )}

          {/* SCREEN E — Card */}
          {flowStep === "E" && (
            <div>
              <div className="text-center text-[23px] font-semibold mb-1.5 tracking-tight">
                Card payment details
              </div>
              <div className="text-center text-[#6b7685] text-[14px] mb-6">
                Enter your debit or credit card details to complete your membership setup
              </div>

              <div className="grid md:grid-cols-[1fr_1.3fr] gap-8">
                {/* Summary */}
                <div className="bg-[#f1f6ff] rounded-[14px] p-[22px]">
                  <h3 className="text-[#1e3a6e] text-[16px] mb-[14px] font-semibold">
                    Due today
                  </h3>
                  <div className="font-semibold text-[#1e3a6e] mt-3.5 text-[14px]">
                    Collected now by card
                  </div>
                  {showStarterPack &&
                    (() => {
                      const sCount = activeStudents.length || 1;
                      return (
                        <>
                          <div className="flex justify-between text-[13.5px] py-1 text-[#6b7685]">
                            <span>
                              Starter pack{sCount > 1 ? ` × ${sCount}` : ""}
                            </span>
                            <span>
                              £{(pricingBreakdown.starterPack || 0).toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between text-[13.5px] py-1 text-[#6b7685]">
                            <span>Delivery fee</span>
                            <span>£3.99</span>
                          </div>
                          {isApplied &&
                            pricingBreakdown.starterDiscount > 0 && (
                              <div className="flex justify-between text-[13.5px] py-1 text-[#0e7a4d] font-semibold">
                                <span>Starter pack discount applied</span>
                                <span>
                                  -£
                                  {(
                                    pricingBreakdown.starterDiscount || 0
                                  ).toFixed(2)}
                                </span>
                              </div>
                            )}
                        </>
                      );
                    })()}
                  <div className="flex justify-between text-[15px] font-bold text-[#1e3a6e] mt-[14px] border-t border-[#d4e0f5] pt-[12px]">
                    <span className="text-[15px] font-bold">Total today</span>
                    <span className="text-[15px] font-bold">
                      £{(pricingBreakdown.totalAmountToday || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#6b7685] bg-[#eef5ff] rounded-lg p-3 mt-2 leading-[1.6]">
                    Your pro-rata (£
                    {(pricingBreakdown.finalProRataCost || 0).toFixed(2)}) is
                    collected by Direct Debit within 3–5 working days. Your
                    monthly membership (£
                    {(pricingBreakdown.nextMonthPayment || 0).toFixed(2)})
                    starts from {formatDate(firstPaymentDate)}.
                  </div>
                </div>

                {/* Card form */}
                <div>
                  <h3 className="text-[18px] mb-1 font-semibold">
                    Card details
                  </h3>
                  <p className="text-[13px] text-[#6b7685] mb-[18px]">
                    This card payment covers your starter pack and delivery.
                  </p>

                  <div className="mb-4">
                    <label className="block text-[13px] font-semibold mb-1.5">
                      Card number
                    </label>
                    <div className="relative">
                      <input
                        className={inputClass(!!cardErrors.cardNumber)}
                        value={payment.cardNumber}
                        onChange={handleCardNumberChange}
                        placeholder="1234 5678 9012 3456"
                        inputMode="numeric"
                        maxLength={19}
                        autoComplete="cc-number"
                      />
                      {(payment.cardNumber || "").startsWith("4") && (
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] font-semibold text-[#1a1f71] bg-[#e8eaf6] px-2 py-0.5 rounded">
                          VISA
                        </span>
                      )}
                      {((payment.cardNumber || "").startsWith("5") ||
                        (payment.cardNumber || "").startsWith("2")) && (
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] font-semibold text-[#eb001b] bg-[#fce4ec] px-2 py-0.5 rounded">
                          MC
                        </span>
                      )}
                    </div>
                    {cardErrors.cardNumber ? (
                      <p className="text-[14px] text-[#e53e3e] mt-1">
                        {cardErrors.cardNumber}
                      </p>
                    ) : payment.cardNumber &&
                      isValidCardNumber(payment.cardNumber) ? (
                      <p className="text-[14px] text-[#21b573] mt-1 flex items-center gap-1">
                        <Check size={12} /> Valid card number
                      </p>
                    ) : (
                      <div className="text-[11px] text-[#6b7685] mt-1">
                        {(payment.cardNumber || "").replace(/\s/g, "").length}
                        /16 digits
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3.5 mb-4">
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5">
                        Expiry date
                      </label>
                      <input
                        className={inputClass(!!cardErrors.expiryDate)}
                        value={payment.expiryDate}
                        onChange={handleExpiryChange}
                        placeholder="MM / YY"
                        inputMode="numeric"
                        maxLength={7}
                        autoComplete="cc-exp"
                      />
                      {cardErrors.expiryDate ? (
                        <p className="text-[11px] text-[#e53e3e] mt-1">
                          {cardErrors.expiryDate}
                        </p>
                      ) : payment.expiryDate &&
                        isValidExpiry(payment.expiryDate) ? (
                        <p className="text-[14px] text-[#21b573] mt-1">
                          <Check size={12} />
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5">
                        CVC
                      </label>
                      <input
                        className={inputClass(!!cardErrors.cvc)}
                        value={payment.cvc}
                        onChange={handleCVCChange}
                        placeholder="123"
                        inputMode="numeric"
                        maxLength={4}
                        autoComplete="cc-csc"
                      />
                      {cardErrors.cvc ? (
                        <p className="text-[11px] text-[#e53e3e] mt-1">
                          {cardErrors.cvc}
                        </p>
                      ) : (
                        <div className="text-[11px] text-[#6b7685] mt-1">
                          3–4 digits on back
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-[13px] font-semibold mb-1.5">
                      Name on card
                    </label>
                    <input
                      className={inputClass(!!cardErrors.nameOnCard)}
                      value={payment.nameOnCard}
                      onChange={(e) => {
                        setPayment((p) => ({
                          ...p,
                          nameOnCard: e.target.value,
                        }));
                        if (cardErrors.nameOnCard)
                          setCardErrors((errs) => ({
                            ...errs,
                            nameOnCard: "",
                          }));
                      }}
                      placeholder="Full name as printed on card"
                      autoComplete="cc-name"
                    />
                    {cardErrors.nameOnCard && (
                      <p className="text-[14px] text-[#e53e3e] mt-1">
                        {cardErrors.nameOnCard}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5">
                        Country
                      </label>
                      <Select
                        styles={rsStyles(false)}
                        options={countryOptions}
                        value={
                          countryOptions.find(
                            (o) => o.value === payment.country,
                          ) || countryOptions[0]
                        }
                        onChange={(opt) =>
                          setPayment((p) => ({
                            ...p,
                            country: opt?.value || "United Kingdom",
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5">
                        Postcode / ZIP
                      </label>
                      <input
                        className="w-full font-inherit text-[14px] border border-[#e7ebf1] rounded-[10px] px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b7df6]"
                        value={payment.zipCode}
                        onChange={(e) =>
                          setPayment((p) => ({ ...p, zipCode: e.target.value }))
                        }
                        placeholder="e.g. OX25 4JT"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#e7ebf1] p-4 z-40 flex gap-3 w-full sm:relative sm:bottom-auto sm:left-auto sm:right-auto sm:bg-transparent sm:border-t-0 sm:p-0 sm:z-auto justify-center sm:mt-[28px] sm:w-auto">
                <button
                  onClick={handleContinueToPayment}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[34px] py-3.5 border border-[#e7ebf1] text-[#1f2733] bg-white"
                >
                  Back
                </button>
                <button
                  disabled={isSubmitting || !isCardValid}
                  onClick={handleSubmit}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[44px] py-3.5 border border-[#21b573] text-white bg-[#21b573] disabled:opacity-50 hover:bg-[#1a935d] flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader inline size="w-4 h-4" />}
                  {isSubmitting
                    ? "Processing..."
                    : Number(pricingBreakdown.totalAmountToday) > 0
                      ? `Pay £${Number(pricingBreakdown.totalAmountToday).toFixed(2)} & confirm`
                      : "Confirm membership"}
                </button>
              </div>
            </div>
          )}

          {/* SCREEN D — Success */}
          {flowStep === "D" && (
            <div>
              <div className="text-center text-[23px] font-semibold mb-1.5 tracking-tight flex items-center justify-center gap-2">
                You're all set!
              </div>
              <div className="text-center text-[#6b7685] text-[14px] mb-6">
                {submitResultMessage ||
                  `${activeNames}'s membership is confirmed`}
              </div>

              <div className="max-w-[560px] mx-auto border border-[#e7ebf1] rounded-[16px] overflow-hidden">
                <div className="bg-[#3b7df6] text-white px-4 py-3.5 font-semibold text-[14px] flex items-center gap-2">
                  <MapPin size={16} />{" "}
                  {selectedVenue?.label || "NA"}
                </div>
                <div className="p-4">
                  {activeStudents.map((s, i) => (
                    <div
                      key={s._tmpId ?? i}
                      className="flex items-center gap-3.5 py-2.5 font-semibold text-[14px]"
                    >
                      <User size={16} className="text-[#3b7df6]" />{" "}
                      {s.studentFirstName} {s.studentLastName} —{" "}
                      {s.selectedClassData?.className || "-"}{" "}
                      {showStarterPack
                        ? `· kit ${studentSizes[s._tmpId] || ""}`
                        : ""}
                    </div>
                  ))}
                  <div className="flex items-center gap-3.5 py-2.5 font-semibold text-[14px]">
                    <CalendarIcon size={16} className="text-[#3b7df6]" /> Starts{" "}
                    {formatDateForDisplay(selectedDate) || "-"} ·{" "}
                    {membershipPlan?.label || "Plan"}
                  </div>
                </div>
              </div>
              <div className="max-w-[560px] mx-auto text-[14px] text-[#6b7685] text-start mt-3.5 flex items-center justify-center gap-1.5">
                A confirmation email with your booking details, payment summary
                and Direct Debit schedule has been sent to your inbox.
              </div>

              <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#e7ebf1] p-4 z-40 flex gap-3 w-full sm:relative sm:bottom-auto sm:left-auto sm:right-auto sm:bg-transparent sm:border-t-0 sm:p-0 sm:z-auto justify-center sm:mt-[28px] sm:w-auto">
                <button
                  onClick={() => navigate("/bookings")}
                  className="sm:w-auto font-semibold text-[15px] rounded-[12px] px-[44px] py-3.5 border border-[#21b573] text-white bg-[#21b573] hover:bg-[#1a935d]"
                >
                  Finish
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Size Chart Modal ── */}
      <AnimatePresence>
        {isSizeChartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
            onClick={() => setIsSizeChartOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-5xl shadow-2xl relative flex flex-col max-h-[92vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center px-4 sm:px-8 py-3.5 sm:py-5 border-b border-[#042C89]/10">
                <div>
                  <span className="text-[12px] sm:text-[14px] uppercase tracking-wider text-[#237FEA] font-semibold">
                    Size guides
                  </span>
                  <h2 className="text-lg sm:text-[21px] font-semibold text-gray-900 leading-tight">
                    Kids Size Chart
                  </h2>
                </div>
                <button
                  onClick={() => setIsSizeChartOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors focus:outline-none"
                >
                  <X className="w-6 h-6 text-gray-400 hover:text-gray-600" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-8 space-y-6 overflow-y-auto">
                <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-sm">
                  <table className="w-full text-center border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-900 text-white text-[14px] font-semibold tracking-wider uppercase">
                        <th
                          rowSpan="2"
                          className="py-3 px-4 border-r border-gray-800 align-middle"
                        >
                          Size
                        </th>
                        <th
                          rowSpan="2"
                          className="py-3 px-4 border-r border-gray-800 align-middle"
                        >
                          Age
                        </th>
                        <th
                          colSpan="2"
                          className="py-2 px-4 border-r border-gray-800"
                        >
                          Height
                        </th>
                        <th
                          colSpan="2"
                          className="py-2 px-4 border-r border-gray-800"
                        >
                          Chest
                        </th>
                        <th colSpan="2" className="py-2 px-4">
                          Waist
                        </th>
                      </tr>
                      <tr className="bg-gray-800 text-gray-200 text-[14px] font-semibold uppercase">
                        <th className="py-2 px-4 border-r border-gray-700">
                          cm
                        </th>
                        <th className="py-2 px-4 border-r border-gray-700">
                          in
                        </th>
                        <th className="py-2 px-4 border-r border-gray-700">
                          cm
                        </th>
                        <th className="py-2 px-4 border-r border-gray-700">
                          in
                        </th>
                        <th className="py-2 px-4 border-r border-gray-700">
                          cm
                        </th>
                        <th className="py-2 px-4">in</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 text-gray-700">
                      {[
                        {
                          size: "Small",
                          age: "4-5",
                          height: { cm: "107", in: "42" },
                          chest: { cm: "68", in: "26" },
                          waist: { cm: "46", in: "18" },
                        },
                        {
                          size: "Medium",
                          age: "6-7",
                          height: { cm: "119", in: "46" },
                          chest: { cm: "74", in: "29" },
                          waist: { cm: "50", in: "20" },
                        },
                        {
                          size: "Large",
                          age: "8-9",
                          height: { cm: "131", in: "51" },
                          chest: { cm: "84", in: "33" },
                          waist: { cm: "54", in: "21" },
                        },
                        {
                          size: "Extra Large",
                          age: "10-12",
                          height: { cm: "143", in: "56" },
                          chest: { cm: "89", in: "34" },
                          waist: { cm: "58", in: "23" },
                        },
                        {
                          size: "XXL",
                          age: "13-14",
                          height: { cm: "152", in: "60" },
                          chest: { cm: "98", in: "38" },
                          waist: { cm: "68", in: "26" },
                        },
                      ].map((row, idx) => (
                        <tr
                          key={idx}
                          className="hover:bg-gray-50/70 transition-colors odd:bg-white even:bg-gray-50/30"
                        >
                          <td className="py-3.5 px-4 font-semibold text-gray-900 border-r border-[#042C89]/10">
                            {row.size}
                          </td>
                          <td className="py-3.5 px-4 border-r border-[#042C89]/10">
                            {row.age}
                          </td>
                          <td className="py-3.5 px-4 border-r border-[#042C89]/10">
                            {row.height.cm}
                          </td>
                          <td className="py-3.5 px-4 border-r border-[#042C89]/10">
                            {row.height.in}
                          </td>
                          <td className="py-3.5 px-4 border-r border-[#042C89]/10">
                            {row.chest.cm}
                          </td>
                          <td className="py-3.5 px-4 border-r border-[#042C89]/10">
                            {row.chest.in}
                          </td>
                          <td className="py-3.5 px-4 border-r border-[#042C89]/10">
                            {row.waist.cm}
                          </td>
                          <td className="py-3.5 px-4">{row.waist.in}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border-l-4 border-[#237FEA] pl-4 py-1">
                  <h3 className="text-[14px] font-semibold text-gray-900">
                    How to measure?
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    To choose the correct size, measure your child's body as
                    follows:
                  </p>
                </div>

                <div className="flex justify-center items-center py-6 bg-[#fcfcfc] rounded-2xl border border-[#042C89]/10 shadow-inner">
                  <img
                    src="/assets/Kids-Size-Guide.png"
                    alt="Kids Measuring Guide"
                    className="max-h-[380px] w-auto object-contain rounded-xl hover:scale-[1.01] transition-transform duration-300"
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Add Child Modal ── */}
      <AnimatePresence>
        {isAddChildOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
            onClick={() => !isSavingChild && setIsAddChildOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-[640px] shadow-2xl relative flex flex-col max-h-[92vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex justify-between items-center px-4 sm:px-7 py-3.5 sm:py-5 border-b border-[#042C89]/10">
                <div>
                  <span className="text-[12px] sm:text-[14px] uppercase tracking-wider text-[#3b7df6] font-semibold">
                    New child
                  </span>
                  <h2 className="text-base sm:text-[19px] font-semibold text-gray-900 leading-tight">
                    Add a new child
                  </h2>
                </div>
                <button
                  onClick={() => !isSavingChild && setIsAddChildOpen(false)}
                  className="p-1.5 hover:bg-gray-100 rounded-full transition-colors focus:outline-none"
                >
                  <X className="w-5 h-5 text-gray-400 hover:text-gray-600" />
                </button>
              </div>

              {/* Body */}
              <div className="p-4 sm:p-7 overflow-y-auto">
                <div className="grid grid-cols-2 gap-x-5 gap-y-4">
                  {/* First name */}
                  <div>
                    <label className="block text-[14px] font-semibold mb-1.5">
                      First name
                    </label>
                    <input
                      className={inputClass(!!newChildErrors.studentFirstName)}
                      value={newChildForm.studentFirstName}
                      onChange={(e) => {
                        setNewChildForm((f) => ({
                          ...f,
                          studentFirstName: e.target.value,
                        }));
                        if (newChildErrors.studentFirstName)
                          setNewChildErrors((errs) => ({
                            ...errs,
                            studentFirstName: "",
                          }));
                      }}
                      placeholder="Enter first name"
                    />
                    {newChildErrors.studentFirstName && (
                      <p className="text-[14px] text-[#e53e3e] mt-1">
                        {newChildErrors.studentFirstName}
                      </p>
                    )}
                  </div>

                  {/* Last name */}
                  <div>
                    <label className="block text-[14px] font-semibold mb-1.5">
                      Last name
                    </label>
                    <input
                      className={inputClass(!!newChildErrors.studentLastName)}
                      value={newChildForm.studentLastName}
                      onChange={(e) => {
                        setNewChildForm((f) => ({
                          ...f,
                          studentLastName: e.target.value,
                        }));
                        if (newChildErrors.studentLastName)
                          setNewChildErrors((errs) => ({
                            ...errs,
                            studentLastName: "",
                          }));
                      }}
                      placeholder="Enter last name"
                    />
                    {newChildErrors.studentLastName && (
                      <p className="text-[14px] text-[#e53e3e] mt-1">
                        {newChildErrors.studentLastName}
                      </p>
                    )}
                  </div>

                  {/* Date of birth */}
                  <div>
                    <label className="block text-[14px] font-semibold mb-1.5">
                      Date of birth
                    </label>
                    <input
                      className={inputClass(!!newChildErrors.dateOfBirth)}
                      value={newChildForm.dateOfBirth}
                      onChange={handleNewChildDOBChange}
                      placeholder="DD/MM/YYYY"
                      inputMode="numeric"
                      maxLength={10}
                    />
                    {newChildErrors.dateOfBirth && (
                      <p className="text-[14px] text-[#e53e3e] mt-1">
                        {newChildErrors.dateOfBirth}
                      </p>
                    )}
                  </div>

                  {/* Age (auto) */}
                  <div>
                    <label className="block text-[14px] font-semibold mb-1.5">
                      Age
                    </label>
                    <input
                      className="w-full font-inherit text-[14px] border border-[#e7ebf1] bg-[#f4f6f9] text-[#6b7685] rounded-[10px] px-3.5 py-3 cursor-not-allowed"
                      value={calculateAge(newChildForm.dateOfBirth)}
                      placeholder="Auto calculated"
                      disabled
                      readOnly
                    />
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-[14px] font-semibold mb-1.5">
                      Gender
                    </label>
                    <Select
                      styles={rsStyles(!!newChildErrors.gender)}
                      options={genderOptions}
                      value={
                        genderOptions.find(
                          (o) => o.value === newChildForm.gender,
                        ) || null
                      }
                      placeholder="Select gender"
                      onChange={(opt) => {
                        setNewChildForm((f) => ({
                          ...f,
                          gender: opt?.value || "",
                        }));
                        if (newChildErrors.gender)
                          setNewChildErrors((errs) => ({
                            ...errs,
                            gender: "",
                          }));
                      }}
                    />
                    {newChildErrors.gender && (
                      <p className="text-[14px] text-[#e53e3e] mt-1">
                        {newChildErrors.gender}
                      </p>
                    )}
                  </div>

                  {/* Medical information */}
                  <div>
                    <label className="block text-[14px] font-semibold mb-1.5">
                      Medical information
                    </label>
                    <input
                      className={inputClass(false)}
                      value={newChildForm.medicalInformation}
                      onChange={(e) =>
                        setNewChildForm((f) => ({
                          ...f,
                          medicalInformation: e.target.value,
                        }))
                      }
                      placeholder="e.g. Asthma, None"
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 px-7 py-5 border-t border-[#042C89]/10">
                <button
                  onClick={() => setIsAddChildOpen(false)}
                  disabled={isSavingChild}
                  className="w-full sm:w-auto font-semibold text-[14px] rounded-[12px] px-6 py-3 border border-[#e7ebf1] text-[#1f2733] bg-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveNewChild}
                  disabled={isSavingChild}
                  className="w-full sm:w-auto font-semibold text-[14px] rounded-[12px] px-7 py-3 border border-[#3b7df6] text-white bg-[#3b7df6] disabled:opacity-50 hover:bg-[#2f6ae0] flex items-center justify-center gap-2"
                >
                  {isSavingChild && (
                    <Loader inline size="w-4 h-4" />
                  )}
                  Add child
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <LegalDocumentModal
        isOpen={Boolean(legalModalSlug)}
        slug={legalModalSlug || "terms-and-conditions"}
        onClose={() => setLegalModalSlug(null)}
        onAgree={() => {
          setPayment((p) => ({ ...p, authorise: true }));
          if (ddErrors.authorise)
            setDdErrors((errs) => ({ ...errs, authorise: "" }));
        }}
      />
    </div>
  );
};

export default BookMembership;