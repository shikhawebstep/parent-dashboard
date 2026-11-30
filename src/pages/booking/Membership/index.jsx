import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Clock, Check, AlertTriangle } from 'lucide-react';
import { Container } from '../../../components/common/Container';
import { VENUES_DATA } from '../../../data/findAClassData';
import {
  fetchDynamicVenues,
  fetchClassById,
  fetchVenueByIdOrName,
  bookMembership,
  exchangeHandoff,
  fetchMembershipDraftByCode,
  updateMembershipDraft,
  fetchMembershipPaymentPreview
} from '../../../services/venueService';

import { MembershipHeader } from './MembershipHeader';
import { MembershipSidebar } from './MembershipSidebar';
import { Step1ChildrenCount } from './Step1ChildrenCount';
import { Step2PickPlan } from './Step2PickPlan';
import { Step3StartDate } from './Step3StartDate';
import { Step4ChildDetails } from './Step4ChildDetails';
import { Step5ParentDetails } from './Step5ParentDetails';
import { Step6StarterPack } from './Step6StarterPack';
import { Step7CheckAndPay } from './Step7CheckAndPay';
import { StepMonthlyPayments } from './StepMonthlyPayments';
import { Step8Success } from './Step8Success';
import { SambaLoginModal } from './SambaLoginModal';
import { useProfile } from '../../../context/ProfileContext';
import { formatInternationalPhone } from '../../../../utils/phoneHelper';

const pad = (n) => String(Math.max(0, n)).padStart(2, '0');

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
  'EXTRA LARGE': 'XL'
};

const toVariantSize = (size) => {
  if (!size) return 'Small';
  const clean = String(size).trim().toUpperCase();
  return VARIANT_SIZE_MAP[clean] || size;
};

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const FULL_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const buildSelectedDateObj = (dateVal) => {
  if (!dateVal) return null;
  const raw = String(dateVal).trim();
  let dateObj = null;
  let cleanIso = '';

  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const dmyMatch = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10) - 1;
    const d = parseInt(isoMatch[3], 10);
    dateObj = new Date(y, m, d, 12, 0, 0);
    cleanIso = `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  } else if (dmyMatch) {
    const d = parseInt(dmyMatch[1], 10);
    const m = parseInt(dmyMatch[2], 10) - 1;
    const y = parseInt(dmyMatch[3], 10);
    dateObj = new Date(y, m, d, 12, 0, 0);
    cleanIso = `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  } else {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      dateObj = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0);
      cleanIso = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
    }
  }

  if (!dateObj || Number.isNaN(dateObj.getTime())) return null;
  const m = dateObj.getMonth();
  const d = dateObj.getDate();
  const y = dateObj.getFullYear();
  const dayAbbr = SHORT_DAYS[dateObj.getDay()];
  const dayName = FULL_DAYS[dateObj.getDay()];
  const monthAbbr = SHORT_MONTHS[m];
  const monthFull = FULL_MONTHS[m];
  return {
    isoDate: cleanIso,
    dateObj,
    dayAbbr,
    dayNum: d,
    monthAbbr,
    monthFull,
    year: y,
    displayShort: `${dayAbbr} ${d} ${monthAbbr}`,
    formattedDate: `${dayName} ${d} ${monthFull} ${y}`
  };
};

const extractAllPaymentPlans = (venueObj, clsObj) => {
  const fromGroups = (Array.isArray(venueObj?.paymentGroups) ? venueObj.paymentGroups : [])
    .flatMap((g) => (Array.isArray(g?.paymentPlans) ? g.paymentPlans : []));
  const directVenue = Array.isArray(venueObj?.paymentPlans) ? venueObj.paymentPlans : [];
  const directCls = Array.isArray(clsObj?.paymentPlans) ? clsObj.paymentPlans : [];
  const all = [...fromGroups, ...directVenue, ...directCls];
  const seen = new Set();
  return all.filter((p) => {
    if (!p || p.id == null) return false;
    const key = String(p.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const normalizePlanItem = (p) => {
  if (!p) return null;
  const dur = Number(p.duration) || 1;
  const totalPrice = Number(p.price ?? p.totalPrice ?? 0);
  return {
    id: p.id,
    duration: dur,
    title: p.title || `${dur} month${dur > 1 ? 's' : ''}`,
    totalPrice,
    price: totalPrice,
    monthlyPrice: Number(p.monthlyPrice ?? totalPrice).toFixed(2),
    priceLesson: p.priceLesson ? Number(p.priceLesson).toFixed(2) : null,
    joiningFee: Number(p.joiningFee) || 0,
    raw: p
  };
};

const parseDraftPayload = (raw) => {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
    } catch (e) {
      console.warn('[MembershipPage] Failed to parse draft.payload string:', e);
      return null;
    }
  }
  return typeof raw === 'object' ? raw : null;
};

function useOfferCountdown(deadlineMs) {
  const calc = () => {
    if (!deadlineMs) return 0;
    return Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
  };
  const [left, setLeft] = useState(calc);

  useEffect(() => {
    setLeft(calc());
    if (!deadlineMs) return;
    const timer = setInterval(() => {
      const remaining = calc();
      setLeft(remaining);
      if (remaining <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [deadlineMs]);

  return {
    hours: pad(Math.floor(left / 3600)),
    mins: pad(Math.floor((left % 3600) / 60)),
    secs: pad(left % 60),
    expired: deadlineMs ? left <= 0 : false,
    hasTarget: Boolean(deadlineMs),
    totalSeconds: left
  };
}

export function MembershipPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const conversionToken = useMemo(() => {
    return (
      searchParams.get('token') ||
      searchParams.get('conversionToken') ||
      searchParams.get('conversion_token') ||
      location.state?.conversionToken 
    );
  }, [searchParams, location.state]);

  // If token is in URL (e.g. reservation link), persist it immediately for seamless authentication
  useEffect(() => {
    if (conversionToken && typeof window !== 'undefined') {
      const existing = localStorage.getItem('parentToken');
      if (!existing && conversionToken.startsWith('ey')) {
        localStorage.setItem('parentToken', conversionToken);
      }
    }
  }, [conversionToken]);

  // ── Token validation state ──
  const [tokenValidation, setTokenValidation] = useState(null);
  const [tokenValidationLoading, setTokenValidationLoading] = useState(false);

  useEffect(() => {
    console.log('[MembershipPage] conversionToken in URL / state / storage:', conversionToken);
    if (!conversionToken) {
      setTokenValidation(null);
      return;
    }

    const validateToken = async () => {
      setTokenValidationLoading(true);
      console.log('[MembershipPage] Validating conversionToken with POST /api/parent/validate-token:', conversionToken);
      try {
        const myHeaders = new Headers();
        myHeaders.append("Content-Type", "application/json");
        const token =
          (typeof window !== "undefined"
            ? localStorage.getItem("parentToken") || localStorage.getItem("token")
            : null) || (conversionToken && conversionToken.startsWith("ey") ? conversionToken : "");
        myHeaders.append("Authorization", `Bearer ${token || ""}`);

        const raw = JSON.stringify({ conversionToken });

        const requestOptions = {
          method: "POST",
          headers: myHeaders,
          body: raw,
          redirect: "follow",
        };

        const cleanBase = (import.meta.env.VITE_API_BASE_URL || "https://api.grabbite.com/").replace(/\/+$/, '') + '/';
        const url = `${cleanBase}api/parent/validate-token`;
        console.log('[MembershipPage] Hitting validate-token url:', url);

        const response = await fetch(url, requestOptions);
        const result = await response.json().catch(() => ({}));

        // Trust `valid` explicitly when present. Only fall back to `status`
        // if the API didn't return a `valid` field at all (e.g. older responses).
        const isValid =
          response.ok &&
          Boolean(
            typeof result?.valid === "boolean" ? result.valid : result?.status,
          );

        console.log('[MembershipPage] /api/parent/validate-token response:', {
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
        console.error("[MembershipPage] Token validation failed:", err);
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

  const bookingIdParam = searchParams.get('bookingId') || location.state?.bookingId || location.state?.booking?.id;
  const isWaitingListConversion =
    searchParams.get('isWaitingListConversion') === 'true' ||
    Boolean(location.state?.isWaitingListConversion) ||
    Boolean(location.state?.booking?.bookingType?.toLowerCase()?.includes('waiting'));
  const isTrialConversion =
    !isWaitingListConversion &&
    (searchParams.get('isTrialConversion') === 'true' ||
      Boolean(location.state?.isTrialConversion) ||
      Boolean(bookingIdParam));

  const venueParam = searchParams.get('venue') || searchParams.get('venueId') || location.state?.booking?.venueId || '';
  const classIdParam = searchParams.get('classId') || location.state?.booking?.classScheduleId;

  const initialVenue = useMemo(() => {
    if (!venueParam) return null;
    return (
      VENUES_DATA.find(
        (v) =>
          String(v.id) === String(venueParam) ||
          (v.name && v.name.toLowerCase().includes(venueParam.toLowerCase()))
      ) || null
    );
  }, [venueParam]);

  const [venue, setVenue] = useState(initialVenue);
  const [selectedClass, setSelectedClass] = useState(null);
  const [paymentPlans, setPaymentPlans] = useState([]);
  const [terms, setTerms] = useState([]);
  const [isLoadingClass, setIsLoadingClass] = useState(false);

  // User Selections
  const [childrenCount, setChildrenCount] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);

  const createEmptyChild = () => ({
    firstName: '',
    lastName: '',
    dobDay: '',
    dobMonth: '',
    dobYear: '',
    age: null,
    gender: 'Boy',
    hasMedical: 'No',
    medicalDetails: ''
  });

  const [childrenData, setChildrenData] = useState(() => {
    let initialFirst = createEmptyChild();
    try {
      const raw = localStorage.getItem("parentData");
      if (raw) {
        const parsed = JSON.parse(raw);
        const list = parsed?.adminMeta?.students || parsed?.students || parsed?.children || [];
        if (Array.isArray(list) && list.length > 0) {
          const s = list[0];
          const firstName = s.studentFirstName || s.firstName || s.first_name || (s.name ? s.name.split(' ')[0] : '');
          const lastName = s.studentLastName || s.lastName || s.last_name || (s.name && s.name.split(' ').length > 1 ? s.name.split(' ').slice(1).join(' ') : '');
          initialFirst = {
            id: s.id || s._tmpId,
            firstName,
            lastName,
            dobYear: s.dobYear || '',
            dobMonth: s.dobMonth || '',
            dobDay: s.dobDay || '',
            age: Number(s.age) || null,
            gender: s.gender || 'Boy',
            hasMedical: s.hasMedical || 'No',
            medicalDetails: s.medicalDetails || s.medicalInfo || ''
          };
        }
      }
    } catch (_) {}

    return [
      initialFirst,
      createEmptyChild(),
      createEmptyChild(),
      createEmptyChild()
    ];
  });

  const [parentData, setParentData] = useState(() => {
    let saved = null;
    try {
      const raw = localStorage.getItem("parentData");
      if (raw) saved = JSON.parse(raw);
    } catch (e) {}
    const email = localStorage.getItem("parentEmail") || saved?.email || '';
    return {
      firstName: saved?.firstName || saved?.first_name || '',
      lastName: saved?.lastName || saved?.last_name || '',
      email,
      phone: saved?.phoneNumber || saved?.phone || saved?.mobile || '',
      relationship: saved?.relationship || 'Mum',
      hearAbout: 'Friend or family',
      goal: 'confidence',
      password: ''
    };
  });

  const { profile, fetchProfileData, setProfile } = useProfile?.() || {};

  // Cross-domain handoff & draft state
  const codeFromUrl = searchParams.get('code');
  const shortCodeFromUrl = searchParams.get('short_code') || searchParams.get('shortCode');
  const [draftId, setDraftId] = useState(null);
  const [shortCode, setShortCode] = useState(() => shortCodeFromUrl || null);
  const [draftPlanId, setDraftPlanId] = useState(null);
  const [draftVenueId, setDraftVenueId] = useState(null);
  const [draftClassId, setDraftClassId] = useState(null);
  const [draftEmergency, setDraftEmergency] = useState(null);
  const [paymentPreview, setPaymentPreview] = useState(null);
  const [draftLoading, setDraftLoading] = useState(() => Boolean(codeFromUrl || shortCodeFromUrl));
  const [draftError, setDraftError] = useState(null);
  const processedHandoffRef = useRef(null);
  const hydratedShortCodeRef = useRef(null);
  const lastDraftPayloadRef = useRef({});

  // Auto-sync profile to childrenData & parentData when profile loads from API
  useEffect(() => {
    if (!profile) return;

    // Sync child 1 if not populated
    const list = profile?.adminMeta?.students || profile?.students || [];
    if (Array.isArray(list) && list.length > 0) {
      setChildrenData((prev) => {
        if (prev[0]?.firstName) return prev;
        const s = list[0];
        const firstName = s.studentFirstName || s.firstName || s.first_name || (s.name ? s.name.split(' ')[0] : '');
        const lastName = s.studentLastName || s.lastName || s.last_name || (s.name && s.name.split(' ').length > 1 ? s.name.split(' ').slice(1).join(' ') : '');
        const updated = [...prev];
        updated[0] = {
          ...updated[0],
          id: s.id || s._tmpId,
          firstName,
          lastName,
          dobYear: s.dobYear || '',
          dobMonth: s.dobMonth || '',
          dobDay: s.dobDay || '',
          age: Number(s.age) || null,
          gender: s.gender || 'Boy',
          hasMedical: s.hasMedical || 'No',
          medicalDetails: s.medicalDetails || s.medicalInfo || ''
        };
        return updated;
      });
    }

    // Sync parentData if empty
    const admin = profile?.accountInfo || profile?.admin || profile;
    setParentData((prev) => ({
      ...prev,
      firstName: prev.firstName || admin?.firstName || admin?.first_name || '',
      lastName: prev.lastName || admin?.lastName || admin?.last_name || '',
      email: prev.email || admin?.email || localStorage.getItem('parentEmail') || '',
      phone: prev.phone || admin?.phoneNumber || admin?.phone || admin?.mobile || ''
    }));
  }, [profile]);

  // Starter pack & delivery state (null until user selects in Starter Pack step)
  const [kitSize, setKitSize] = useState(null);
  const [kitsData, setKitsData] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState({
    postcode: '',
    street: '',
    city: ' '
  });

  const [paymentBreakdown, setPaymentBreakdown] = useState(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // ── 24-Hour Starter Pack Discount & Countdown state ─────────────
  // 24-hour offer ONLY applies when URL has token AND date (e.g. reservation link: ?token=...&createdAt=... or &dated=...)
  const urlDateParam = useMemo(() => {
    return (
      searchParams.get('createdAt') ||
      searchParams.get('created_at') ||
      searchParams.get('CreatedAt') ||
      searchParams.get('dated') ||
      searchParams.get('date') ||
      null
    );
  }, [searchParams]);

  const jwtDate = useMemo(() => {
    if (conversionToken && conversionToken.startsWith('ey') && conversionToken.includes('.')) {
      try {
        const parts = conversionToken.split('.');
        if (parts.length === 3) {
          const parsed = JSON.parse(atob(parts[1]));
          if (parsed?.iat) {
            return new Date(parsed.iat * 1000).toISOString();
          }
          if (parsed?.createdAt || parsed?.created_at) {
            return parsed.createdAt || parsed.created_at;
          }
        }
      } catch (_) {}
    }
    return null;
  }, [conversionToken]);

  const effectiveOfferDate = urlDateParam || jwtDate;

  // ── 24-Hour Offer Banner Visibility (Controlled dynamically by Conversation Token Verification API) ──
  // The banner should ONLY be visible when the token verification API explicitly returns true
  const is24HourOfferVisible = Boolean(
    !tokenValidationLoading &&
    tokenValidation &&
    tokenValidation.valid === true
  );

  const DURATION_24H_MS = 24 * 60 * 60 * 1000;

  // Compute 24-hour expiry: active only when token verification API explicitly returns true
  const deadlineMs = useMemo(() => {
    if (!is24HourOfferVisible) return null;

    const baseDate = effectiveOfferDate || new Date().toISOString();
    let t = new Date(baseDate);
    if (Number.isNaN(t.getTime())) {
      try {
        t = new Date(decodeURIComponent(baseDate));
      } catch (_) {}
    }
    if (Number.isNaN(t.getTime())) {
      return Date.now() + DURATION_24H_MS;
    }

    return t.getTime() + DURATION_24H_MS;
  }, [is24HourOfferVisible, effectiveOfferDate]);

  const trialCountdown = useOfferCountdown(deadlineMs);

  // Discount is active ONLY when the token verification API explicitly returns true (and timer not expired)
  const isTrialOffer = Boolean(is24HourOfferVisible && !trialCountdown?.expired);
  const isTransfer = Boolean(
    searchParams.get('transfer') === 'true' ||
    searchParams.get('type') === 'transfer'
  );
  const trialChildName = searchParams.get('child') || searchParams.get('childName') || '';

  // If trialChildName in URL, prefill child 0
  useEffect(() => {
    if (trialChildName) {
      setChildrenData((prev) => {
        const copy = [...prev];
        if (!copy[0].firstName) {
          copy[0] = { ...copy[0], firstName: trialChildName };
        }
        return copy;
      });
    }
  }, [trialChildName]);

  const handleLoginSuccess = (userData) => {
    if (userData.email || userData.phone) {
      setParentData((prev) => ({
        ...prev,
        email: userData.email || prev.email,
        phone: userData.phone || prev.phone,
        firstName: userData.firstName || prev.firstName,
        lastName: userData.lastName || prev.lastName
      }));
    }
    if (Array.isArray(userData.children) && userData.children.length > 0) {
      setChildrenCount(Math.min(userData.children.length, 4));
      setChildrenData((prev) => {
        const copy = [...prev];
        userData.children.forEach((c, idx) => {
          if (idx < copy.length) {
            copy[idx] = {
              ...copy[idx],
              firstName: c.firstName || copy[idx].firstName,
              lastName: c.lastName || copy[idx].lastName,
              age: c.age || copy[idx].age
            };
          }
        });
        return copy;
      });
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookingResult, setBookingResult] = useState(null);

  // Fetch dynamic venues & class details (only for non-draft direct portal flow)
  useEffect(() => {
    if (codeFromUrl || shortCodeFromUrl) return;

    if (venueParam) {
      fetchDynamicVenues()
        .then((dynamicVenues) => {
          if (Array.isArray(dynamicVenues) && dynamicVenues.length > 0) {
            const vpLower = String(venueParam).toLowerCase();
            const match = dynamicVenues.find(
              (v) =>
                String(v.id) === String(venueParam) ||
                String(v.venueId) === String(venueParam) ||
                (vpLower && v.name && v.name.toLowerCase().includes(vpLower))
            );
            if (match) {
              setVenue(match);
              const plans =
                match.paymentGroups?.[0]?.paymentPlans ||
                match.raw?.paymentGroups?.[0]?.paymentPlans ||
                [];
              if (plans.length > 0) setPaymentPlans(plans);
              const termList =
                match.terms ||
                match.termGroups?.[0]?.terms ||
                [];
              if (termList.length > 0) setTerms(termList);
            }
          }
        })
        .catch((err) => console.warn('Could not load dynamic venues in BookMembership:', err));

      fetchVenueByIdOrName(venueParam)
        .then((vData) => {
          if (vData) {
            const plans = vData.paymentGroups?.[0]?.paymentPlans || [];
            if (plans.length > 0) setPaymentPlans(plans);
            const termList = vData.termGroups?.[0]?.terms || vData.terms || [];
            if (termList.length > 0) setTerms(termList);
          }
        })
        .catch((err) => console.warn('Could not load venue details by ID in BookMembership:', err));
    }

    if (classIdParam) {
      setIsLoadingClass(true);
      fetchClassById(classIdParam)
        .then((cls) => {
          if (cls) {
            console.log('BookMembership loaded class by ID:', cls);
            setSelectedClass(cls);

            if (cls.venue) {
              setVenue((prev) => ({
                ...prev,
                ...cls.venue,
                name: cls.venue.name || prev?.name,
                address: cls.venue.address || prev?.address
              }));

              const plans = cls.venue.paymentGroups?.[0]?.paymentPlans || [];
              if (plans.length > 0) setPaymentPlans(plans);

              const termList = [];
              if (Array.isArray(cls.venue.termGroups)) {
                cls.venue.termGroups.forEach((tg) => {
                  if (Array.isArray(tg?.terms)) termList.push(...tg.terms);
                });
              }
              if (Array.isArray(cls.terms)) termList.push(...cls.terms);
              if (Array.isArray(cls.venue.terms)) termList.push(...cls.venue.terms);
              if (termList.length > 0) setTerms(termList);
            }
          }
        })
        .catch((err) => console.warn('Could not load class by ID in BookMembership:', err))
        .finally(() => setIsLoadingClass(false));
    }
  }, [venueParam, classIdParam, codeFromUrl, shortCodeFromUrl]);

  // Fallback class loader if no classId in URL (skip during draft/handoff flow)
  useEffect(() => {
    if (codeFromUrl || shortCodeFromUrl || classIdParam || selectedClass) return;
    const fallbackId =
      venue?.schedule?.classes?.[0]?.classId ||
      venue?.schedule?.classes?.[0]?.id ||
      venue?.classes?.[Object.keys(venue?.classes || {})[0]]?.[0]?.classId;

    if (fallbackId) {
      fetchClassById(fallbackId)
        .then((cls) => {
          if (cls) {
            setSelectedClass(cls);
            if (cls.venue?.paymentGroups?.[0]?.paymentPlans) {
              setPaymentPlans(cls.venue.paymentGroups[0].paymentPlans);
            }
            if (cls.venue?.termGroups) {
              const termList = [];
              if (Array.isArray(cls.venue.termGroups)) {
                cls.venue.termGroups.forEach((tg) => {
                  if (Array.isArray(tg?.terms)) termList.push(...tg.terms);
                });
              }
              if (Array.isArray(cls.terms)) termList.push(...cls.terms);
              if (Array.isArray(cls.venue.terms)) termList.push(...cls.venue.terms);
              if (termList.length > 0) setTerms(termList);
            }
          }
        })
        .catch((err) => console.warn('Could not load fallback class in BookMembership:', err));
    }
  }, [venue, classIdParam, selectedClass, codeFromUrl, shortCodeFromUrl]);

  // Step sequence:
  // 1: children-count (Screenshot 1)
  // 2: pick-plan (Screenshot 2)
  // 3: start-date (Screenshot 3)
  // 4..N: child-0, child-1 ... (Screenshot 4)
  // N+1: parent-details (Screenshot 5)
  // N+2: starter-pack (Screenshot 6 / 1 of new set)
  // N+3: check-and-pay (Screenshot 7 / 3 of new set)
  // N+4: success
  const stepSequence = useMemo(() => {
    return [
      'children-count',
      'pick-plan',
      'start-date',
      'starter-pack',
      'check-and-pay',
      'monthly-payments',
      'success'
    ];
  }, []);

  const [currentStep, setCurrentStep] = useState('children-count');
  const currentStepIdx = stepSequence.indexOf(currentStep);

  // Hydrate booking state from draft + paymentPreview + optional admin object
  const hydrateFromDraft = useCallback((draftObj, previewObj, adminObj) => {
    const parsedPayload = parseDraftPayload(draftObj?.payload);
    const payload = parsedPayload || (typeof draftObj === 'object' && draftObj ? draftObj : {});
    console.log('[MembershipPage] Hydrating draft:', { draftObj, parsedPayload: payload, previewObj, adminObj });
    lastDraftPayloadRef.current = payload;
    if (draftObj?.id) setDraftId(draftObj.id);
    if (draftObj?.shortCode) setShortCode(draftObj.shortCode);
    if (previewObj) setPaymentPreview(previewObj);

    const resolvedVenueId =
      payload.venueId ?? draftObj?.venueId ?? previewObj?.venueId ?? null;
    const resolvedClassId =
      payload.classScheduleId ??
      draftObj?.classScheduleId ??
      payload.students?.[0]?.classScheduleId ??
      payload.students?.[0]?.selectedClassId ??
      null;
    const resolvedPlanId =
      payload.paymentPlanId ??
      payload.planId ??
      draftObj?.paymentPlanId ??
      draftObj?.planId ??
      previewObj?.paymentPlanId ??
      previewObj?.planId ??
      previewObj?.plan?.id ??
      previewObj?.paymentPlan?.id ??
      null;
    const resolvedStartDate =
      payload.startDate ??
      draftObj?.startDate ??
      payload.trialDate ??
      draftObj?.trialDate ??
      previewObj?.startDate ??
      null;

    if (resolvedVenueId) setDraftVenueId(resolvedVenueId);
    if (resolvedClassId) setDraftClassId(resolvedClassId);
    if (resolvedPlanId) setDraftPlanId(resolvedPlanId);

    const total = Number(payload.totalStudents || draftObj?.totalStudents || payload.students?.length || 1);
    setChildrenCount(Math.max(1, Math.min(4, total)));

    if (Array.isArray(payload.students) && payload.students.length > 0) {
      setChildrenData((prev) => {
        const next = [...prev];
        payload.students.forEach((s, idx) => {
          if (idx >= next.length) return;
          const dobParts = s.dateOfBirth ? String(s.dateOfBirth).split('T')[0].split('-') : [];
          const genderLower = String(s.gender || '').toLowerCase();
          const gender = genderLower.includes('girl') || genderLower.includes('female') ? 'Girl' : 'Boy';
          const med = s.medicalInformation && s.medicalInformation !== 'None' && s.medicalInformation !== 'NA';
          next[idx] = {
            ...next[idx],
            id: s.id || next[idx].id || '',
            firstName: s.studentFirstName || s.firstName || '',
            lastName: s.studentLastName || s.lastName || '',
            dobYear: dobParts[0] || '',
            dobMonth: dobParts[1] || '',
            dobDay: dobParts[2] || '',
            dateOfBirth: s.dateOfBirth || '',
            age: Number(s.age) || null,
            gender,
            hasMedical: med ? 'Yes' : 'No',
            medicalDetails: med ? s.medicalInformation : '',
            starterPackSize: s.starterPackSize || next[idx].starterPackSize
          };
        });
        return next;
      });
    }

    const p0 = Array.isArray(payload.parents) ? payload.parents[0] : null;
    if (p0 || adminObj) {
      setParentData((prev) => ({
        ...prev,
        firstName: p0?.parentFirstName || adminObj?.firstName || prev.firstName || '',
        lastName: p0?.parentLastName || adminObj?.lastName || prev.lastName || '',
        email: p0?.parentEmail || adminObj?.email || prev.email || '',
        phone: p0?.parentPhoneNumber || adminObj?.phoneNumber || prev.phone || '',
        relationship: p0?.relationToChild || prev.relationship || 'Mum',
        hearAbout: p0?.howDidYouHear || prev.hearAbout || 'Friend or family'
      }));
    }

    if (payload.emergency) {
      setDraftEmergency(payload.emergency);
    }

    if (resolvedStartDate) {
      const builtDate = buildSelectedDateObj(resolvedStartDate);
      if (builtDate) setSelectedDate(builtDate);
    }

    // Pre-hydrate starter pack choices if already saved on draft
    if (payload.starterPackSize) {
      setKitSize(payload.starterPackSize);
    }
    if (payload.starterPackDeliveryAddress) {
      setDeliveryAddress({
        postcode: payload.starterPackDeliveryAddress.postcode || '',
        street: payload.starterPackDeliveryAddress.line1 || payload.starterPackDeliveryAddress.street || '',
        city: payload.starterPackDeliveryAddress.city || ''
      });
    }

    // Immediate fallback plan from paymentPreview until venue/class plans load
    const previewPlan = previewObj?.plan || previewObj?.paymentPlan;
    const previewPrice =
      previewObj?.planPrice ??
      previewObj?.monthlyPrice ??
      previewObj?.price ??
      previewPlan?.price;
    if (previewPlan) {
      setSelectedPlan((prev) => prev || normalizePlanItem({ id: resolvedPlanId ?? previewPlan.id, ...previewPlan }));
    } else if (previewPrice != null && Number(previewPrice) > 0) {
      setSelectedPlan((prev) =>
        prev ||
        normalizePlanItem({
          id: resolvedPlanId,
          duration: previewObj?.planDuration || 12,
          price: Number(previewPrice),
          priceLesson: previewObj?.priceLesson
        })
      );
    }

    // Fetch class & venue details so sidebar + plans + terms are complete
    if (resolvedClassId) {
      fetchClassById(resolvedClassId)
        .then((cls) => {
          if (!cls) return;
          setSelectedClass(cls);
          if (cls.venue) {
            setVenue((prev) => ({
              ...prev,
              ...cls.venue,
              name: cls.venue.name || prev?.name,
              address: cls.venue.address || prev?.address
            }));
            const plans = extractAllPaymentPlans(cls.venue, cls);
            if (plans.length > 0) {
              setPaymentPlans(plans);
              const matched = resolvedPlanId != null
                ? plans.find((p) => Number(p.id) === Number(resolvedPlanId))
                : null;
              if (matched) {
                setSelectedPlan(normalizePlanItem(matched));
              }
            }
            const termList = [];
            if (Array.isArray(cls.venue.termGroups)) {
              cls.venue.termGroups.forEach((tg) => {
                if (Array.isArray(tg?.terms)) termList.push(...tg.terms);
              });
            }
            if (Array.isArray(cls.terms)) termList.push(...cls.terms);
            if (Array.isArray(cls.venue.terms)) termList.push(...cls.venue.terms);
            if (termList.length > 0) setTerms(termList);
          }
        })
        .catch((err) => console.warn('Could not load draft class:', err));
    } else if (resolvedVenueId) {
      fetchVenueByIdOrName(resolvedVenueId)
        .then((vData) => {
          if (!vData) return;
          setVenue((prev) => ({ ...prev, ...vData }));
          const plans = extractAllPaymentPlans(vData, null);
          if (plans.length > 0) {
            setPaymentPlans(plans);
            const matched = resolvedPlanId != null
              ? plans.find((p) => Number(p.id) === Number(resolvedPlanId))
              : null;
            if (matched) {
              setSelectedPlan(normalizePlanItem(matched));
            }
          }
          const termList = vData.termGroups?.[0]?.terms || vData.terms || [];
          if (termList.length > 0) setTerms(termList);
        })
        .catch((err) => console.warn('Could not load draft venue:', err));
    }

    setCurrentStep('starter-pack');

    // Fetch server-computed pro-rata & Direct Debit schedule when paymentPreview wasn't returned
    const hasPreviewProRata =
      previewObj?.proRata?.amount != null || previewObj?.proRataAmount != null;
    if (!hasPreviewProRata && resolvedVenueId && resolvedClassId && resolvedPlanId && resolvedStartDate) {
      const isoStart = buildSelectedDateObj(resolvedStartDate)?.isoDate || String(resolvedStartDate).split('T')[0];
      fetchMembershipPaymentPreview({
        venueId: resolvedVenueId,
        classId: resolvedClassId,
        paymentPlanId: resolvedPlanId,
        startDate: isoStart,
        students: total
      })
        .then((previewData) => {
          if (previewData) {
            setPaymentPreview(previewData);
          }
        })
        .catch((err) => console.warn('Could not load payment-preview during draft hydration:', err));
    }
  }, []);

  // Match selectedPlan once paymentPlans load asynchronously
  useEffect(() => {
    if (!draftPlanId || !Array.isArray(paymentPlans) || paymentPlans.length === 0) return;
    const matched = paymentPlans.find((p) => Number(p.id) === Number(draftPlanId));
    if (matched) {
      setSelectedPlan(normalizePlanItem(matched));
    }
  }, [draftPlanId, paymentPlans]);

  // Compute paymentBreakdown whenever draft lands directly on starter-pack (skipping Step3StartDate)
  useEffect(() => {
    if (!selectedDate?.dateObj || !selectedPlan) return;
    if (!shortCode && !draftId && paymentBreakdown?.planTotalPrice) return;

    const duration = Number(selectedPlan?.duration) || 12;
    const planTotalPrice = Number(selectedPlan?.totalPrice ?? selectedPlan?.raw?.price ?? selectedPlan?.price ?? 0);
    const monthlyAmount = planTotalPrice > 0 ? planTotalPrice : 0;
    const startMonth = selectedDate.dateObj.getMonth();
    const startYear = selectedDate.dateObj.getFullYear();
    const monthName = FULL_MONTHS[startMonth];

    let sessionsThisMonth = 0;
    const cursor = new Date(selectedDate.dateObj);
    cursor.setHours(0, 0, 0, 0);
    while (cursor.getMonth() === startMonth) {
      sessionsThisMonth++;
      cursor.setDate(cursor.getDate() + 7);
    }
    if (sessionsThisMonth === 0) sessionsThisMonth = 1;

    const count = Number(childrenCount) || 1;
    const singleMonthly = count > 0 ? monthlyAmount / count : monthlyAmount;
    const baseLessonPrice =
      paymentPreview?.plan?.priceLesson != null
        ? Number(paymentPreview.plan.priceLesson)
        : (selectedPlan?.priceLesson ? Number(selectedPlan.priceLesson) : singleMonthly / 4);
    const singleProRata = Math.min(sessionsThisMonth * baseLessonPrice, singleMonthly);
    const totalProRata = Number(Math.min(singleProRata * count, monthlyAmount || Infinity).toFixed(2));
    const nextMonthIdx = (startMonth + 1) % 12;

    const previewProRataRaw = paymentPreview?.proRata?.amount ?? paymentPreview?.proRataAmount;
    const resolvedPreviewProRata =
      previewProRataRaw != null && !Number.isNaN(Number(previewProRataRaw))
        ? Number(previewProRataRaw)
        : totalProRata;

    const resolvedFirstPay =
      paymentPreview?.firstPayment?.amount ??
      paymentPreview?.recurring?.amount ??
      monthlyAmount;

    setPaymentBreakdown({
      sessionsLeft: paymentPreview?.proRata?.remainingSessions ?? sessionsThisMonth,
      monthName: paymentPreview?.proRata?.month || monthName,
      perSession: baseLessonPrice.toFixed(2),
      singlePerSession: baseLessonPrice.toFixed(2),
      totalPerSession: (baseLessonPrice * count).toFixed(2),
      singleProRata: singleProRata.toFixed(2),
      proratedAmount: resolvedPreviewProRata.toFixed(2),
      proRataAmount: resolvedPreviewProRata,
      nextMonthDirectDebit: paymentPreview?.firstPayment?.formattedDate || `1 ${SHORT_MONTHS[nextMonthIdx]}`,
      monthlyPrice: Number(resolvedFirstPay || monthlyAmount).toFixed(2),
      planTotalPrice: Number.isInteger(planTotalPrice) ? String(planTotalPrice) : planTotalPrice.toFixed(2),
      duration: paymentPreview?.recurring?.totalDurationMonths ?? paymentPreview?.plan?.duration ?? duration,
      count
    });
  }, [selectedDate, selectedPlan, childrenCount, paymentPreview, shortCode, draftId]);

  // Cross-domain handoff (?code=) OR Draft resume (?short_code=) on mount
  useEffect(() => {
    if (!codeFromUrl && !shortCodeFromUrl) {
      setDraftLoading(false);
      return;
    }

    const handleDraftFlow = async () => {
      if (codeFromUrl) {
        // Prevent double-calling single-use handoff code in React StrictMode
        if (processedHandoffRef.current === codeFromUrl) return;
        processedHandoffRef.current = codeFromUrl;

        setDraftLoading(true);
        setDraftError(null);
        // Clear any stale previous session before exchanging new handoff code
        localStorage.removeItem('parentToken');
        localStorage.removeItem('token');
        localStorage.removeItem('parentData');
        if (typeof setProfile === 'function') setProfile(null);

        try {
          const res = await exchangeHandoff({
            code: codeFromUrl,
            shortCode: shortCodeFromUrl || undefined
          });

          if (res?.token) {
            localStorage.setItem('parentToken', res.token);
            localStorage.setItem('token', res.token);
          }
          if (res?.data?.admin) {
            localStorage.setItem('parentData', JSON.stringify(res.data.admin));
            if (res.data.admin.email) {
              localStorage.setItem('parentEmail', res.data.admin.email);
            }
          }

          if (typeof fetchProfileData === 'function') {
            fetchProfileData();
          }

          const resolvedShortCode =
            res?.data?.shortCode || res?.data?.draft?.shortCode || shortCodeFromUrl;
          if (resolvedShortCode) {
            setShortCode(resolvedShortCode);
            hydratedShortCodeRef.current = resolvedShortCode;
          }

          hydrateFromDraft(
            res?.data?.draft || res?.data,
            res?.data?.paymentPreview || res?.data?.draft?.paymentPreview || res?.paymentPreview,
            res?.data?.admin
          );

          if (resolvedShortCode) {
            navigate(`${location.pathname}?short_code=${encodeURIComponent(resolvedShortCode)}`, {
              replace: true
            });
          }
        } catch (err) {
          console.error('[MembershipPage] exchange-handoff failed:', err);
          if (err?.status === 410) {
            setDraftError({
              type: 'expired',
              message: err?.message || 'Your booking session has expired. Please start a new booking.'
            });
          } else if (err?.status === 401) {
            const target = shortCodeFromUrl
              ? `/book-membership?short_code=${encodeURIComponent(shortCodeFromUrl)}`
              : '/book-membership';
            window.location.replace(`/auth/login?redirect=${encodeURIComponent(target)}`);
            return;
          } else {
            setDraftError({
              type: 'error',
              message: err?.message || 'Unable to load your booking session. Please try again.'
            });
          }
        } finally {
          setDraftLoading(false);
        }
        return;
      }

      // Case 2: Only ?short_code= present (already logged in + refresh)
      if (shortCodeFromUrl) {
        if (
          hydratedShortCodeRef.current === shortCodeFromUrl ||
          processedHandoffRef.current === `short:${shortCodeFromUrl}`
        ) {
          setDraftLoading(false);
          return;
        }
        processedHandoffRef.current = `short:${shortCodeFromUrl}`;

        setDraftLoading(true);
        setDraftError(null);
        try {
          const res = await fetchMembershipDraftByCode(shortCodeFromUrl);
          hydratedShortCodeRef.current = shortCodeFromUrl;
          hydrateFromDraft(
            res?.data?.draft || res?.data,
            res?.data?.paymentPreview || res?.data?.draft?.paymentPreview || res?.paymentPreview
          );
        } catch (err) {
          console.error('[MembershipPage] fetchMembershipDraftByCode failed:', err);
          if (err?.status === 410) {
            setDraftError({
              type: 'expired',
              message: err?.message || 'Your booking session has expired. Please start a new booking.'
            });
          } else if (err?.status === 401) {
            const target = `/book-membership?short_code=${encodeURIComponent(shortCodeFromUrl)}`;
            window.location.replace(`/auth/login?redirect=${encodeURIComponent(target)}`);
            return;
          } else {
            setDraftError({
              type: 'error',
              message: err?.message || 'Unable to load your saved booking.'
            });
          }
        } finally {
          setDraftLoading(false);
        }
      }
    };

    handleDraftFlow();
  }, [codeFromUrl, shortCodeFromUrl, hydrateFromDraft, navigate, location.pathname, fetchProfileData, setProfile]);

  const goToNextStep = () => {
    if (currentStepIdx < stepSequence.length - 1) {
      const next = stepSequence[currentStepIdx + 1];
      setCurrentStep(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goToPrevStep = () => {
    if (currentStepIdx > 0) {
      const prev = stepSequence[currentStepIdx - 1];
      setCurrentStep(prev);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/bookings');
    }
  };

  const updateChildData = (index, data) => {
    setChildrenData((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], ...data };
      return updated;
    });
  };

  const updateParentData = (data) => {
    setParentData((prev) => ({ ...prev, ...data }));
  };

  // Progress Bar %
  const progressPercent = useMemo(() => {
    if (currentStep === 'success') return 100;
    switch (currentStep) {
      case 'children-count':
        return 20;
      case 'pick-plan':
        return 40;
      case 'start-date':
        return 55;
      case 'starter-pack':
        return 70;
      case 'check-and-pay':
        return 85;
      case 'monthly-payments':
        return 95;
      default:
        return 20;
    }
  }, [currentStep]);

  // Estimate Time label matching screenshots
  const estimateTimeInfo = useMemo(() => {
    switch (currentStep) {
      case 'children-count':
        return { text: 'About 1 min', type: 'clock' };
      case 'pick-plan':
        return { text: 'About 1 min', type: 'clock' };
      case 'start-date':
        return { text: 'About 1 min', type: 'clock' };
      case 'starter-pack':
        return { text: 'About 1 min', type: 'clock' };
      case 'check-and-pay':
        return { text: 'Nearly there', type: 'check' };
      case 'monthly-payments':
        return { text: 'Last step', type: 'check' };
      default:
        return null;
    }
  }, [currentStep]);

  // Intermediate Step 5 handler (stores parent data and moves to starter pack)
  const handleParentDetailsContinue = (formData) => {
    updateParentData(formData);
    goToNextStep();
  };

  // Card payment completion from Step 7 (transitions to direct debit step)
  const [cardPaymentDetails, setCardPaymentDetails] = useState(null);
  const [todayPaidAmount, setTodayPaidAmount] = useState('');
  const [stepTotalToday, setStepTotalToday] = useState(null);

  const handleCardPaymentSuccess = (paymentData) => {
    setCardPaymentDetails(paymentData);
    if (paymentData?.totalPaid) {
      setTodayPaidAmount(paymentData.totalPaid);
    }
    goToNextStep();
  };

  // Final Submit Handler (from StepMonthlyPayments)
  const handleFinalPaymentSubmit = async (directDebitData) => {
    setIsSubmitting(true);
    setSubmitError('');

    try {
      const venueId = Number(venue?.venueId || venue?.id || draftVenueId) || 0;
      const trialDate = selectedDate?.isoDate || '';
      const totalStudents = childrenCount || 1;

      const resolvedPrimarySize = toVariantSize(
        kitSize ||
        kitsData?.[0]?.kitSize ||
        childrenData?.[0]?.starterPackSize ||
        childrenData?.[0]?.kitSize ||
        'Small'
      );

      // Promo discount details from Step 7 (Card payment) or query parameters
      const promoDiscountAmount = Number(cardPaymentDetails?.discountAmount || cardPaymentDetails?.starterDiscount || 0);
      const rawDiscountId =
        cardPaymentDetails?.discountId ??
        (searchParams.get('discountId') || searchParams.get('discount_id') || null);
      const resolvedDiscountId =
        rawDiscountId !== null && rawDiscountId !== undefined && !Number.isNaN(Number(rawDiscountId))
          ? Number(rawDiscountId)
          : (rawDiscountId || null);

      // Starter pack calculation matching UI exactly
      const baseStarterPackPrice = 89.99;
      const trialDiscountAmount = isTrialOffer && !isTransfer ? Number((baseStarterPackPrice * 0.5).toFixed(2)) : 0; // £45.00 for 1 child
      const starterPackBaseTotal = isTransfer ? 0 : Number((baseStarterPackPrice * totalStudents).toFixed(2));
      const totalStarterDiscount = isTransfer ? 0 : Number((trialDiscountAmount + promoDiscountAmount).toFixed(2));
      const resolvedStarterPackAmount = isTransfer
        ? 0
        : (cardPaymentDetails?.starterPackNet !== undefined
            ? Number(Number(cardPaymentDetails.starterPackNet).toFixed(2))
            : Number(Math.max(0, starterPackBaseTotal - totalStarterDiscount).toFixed(2)));

      const deliveryFeeAmount = isTransfer
        ? 0
        : (cardPaymentDetails?.deliveryFee !== undefined
            ? Number(cardPaymentDetails.deliveryFee)
            : 3.99);

      const isWebsiteDraft = Boolean(shortCode || draftId);
      const topClassScheduleId = Number(
        selectedClass?.id || selectedClass?.classScheduleId || draftClassId || venue?.schedule?.classes?.[0]?.classId || 0
      );

      const students = childrenData.slice(0, childrenCount).map((c, idx) => {
        const y = c.dobYear || '';
        const m = c.dobMonth ? String(c.dobMonth).padStart(2, '0') : '';
        const d = c.dobDay ? String(c.dobDay).padStart(2, '0') : '';
        const dateOfBirth = y && m && d ? `${y}-${m}-${d}` : (c.dateOfBirth || '');

        let gender = isWebsiteDraft ? 'Male' : 'male';
        if (c.gender) {
          const gLower = c.gender.toLowerCase();
          if (gLower.includes('girl') || gLower.includes('female')) {
            gender = isWebsiteDraft ? 'Female' : 'female';
          }
        }

        const medicalInformation =
          c.hasMedical === 'Yes' && c.medicalDetails
            ? c.medicalDetails
            : (c.medicalInformation || (isWebsiteDraft ? 'None' : 'NA'));
        const classScheduleId = Number(
          selectedClass?.id || selectedClass?.classScheduleId || draftClassId || venue?.schedule?.classes?.[0]?.classId || 0
        );

        const childKit = kitsData?.[idx] || kitsData?.find((k) => k.childIndex === idx);
        const studentKitSize = toVariantSize(
          childKit?.kitSize ||
          c.starterPackSize ||
          c.kitSize ||
          kitSize ||
          'Small'
        );

        return {
          studentFirstName: c.firstName || c.studentFirstName || `Child ${idx + 1}`,
          studentLastName: c.lastName || c.studentLastName || parentData.lastName || '',
          dateOfBirth,
          age: Number(c.age) || undefined,
          gender,
          medicalInformation,
          ...(isWebsiteDraft ? { selectedClassId: classScheduleId } : {}),
          classScheduleId,
          id: c.id !== undefined && c.id !== null ? String(c.id) : '',
          starterPackSize: studentKitSize,
          starterPackPrice: isTransfer ? 0 : Number((resolvedStarterPackAmount / totalStudents).toFixed(2))
        };
      });

      const fullParentPhone = formatInternationalPhone(parentData.phone || '', '+44');

      let relation = (parentData.relationship || '').toLowerCase();
      if (relation.includes('mum') || relation.includes('mom')) relation = isWebsiteDraft ? 'Mother' : 'mother';
      else if (relation.includes('dad')) relation = isWebsiteDraft ? 'Father' : 'father';
      else if (!['mother', 'father', 'guardian'].includes(relation)) relation = isWebsiteDraft ? 'Guardian' : 'guardian';
      else if (isWebsiteDraft) relation = relation.charAt(0).toUpperCase() + relation.slice(1);

      const REASON_MAP = {
        confidence: 'To build their confidence',
        skills: 'To improve their technical football skills',
        friends: 'To make new friends',
        active: 'To get active and exercise'
      };
      const interestReason = REASON_MAP[parentData.goal] || 'NA';

      const parents = [
        {
          parentFirstName: parentData.firstName || '',
          parentLastName: parentData.lastName || '',
          parentEmail: parentData.email || '',
          parentPhoneNumber: fullParentPhone || '',
          interestReason,
          interestReasonOther: 'NA',
          relationToChild: relation,
          howDidYouHear: parentData.hearAbout || 'Friend or family',
          isCustomReason: false
        }
      ];

      const emergency = draftEmergency || {
        sameAsAbove: true,
        emergencyFirstName: parentData.firstName || '',
        emergencyLastName: parentData.lastName || '',
        emergencyPhoneNumber: fullParentPhone || '',
        emergencyRelation: relation
      };

      const holderParts = (directDebitData?.accountHolderName || '').trim().split(' ').filter(Boolean);
      const ddFirstName = holderParts[0] || parentData.firstName || '';
      const ddLastName = holderParts.slice(1).join(' ') || parentData.lastName || '';

      // Pro-rata session amount matching Step 7 exactly
      const fallbackSessionsCount = Number(paymentBreakdown?.sessionsLeft) || 0;
      const fallbackPricePerSession = Number(
        paymentBreakdown?.singlePerSession ||
        paymentBreakdown?.perSession ||
        (selectedPlan?.priceLesson ? Number(selectedPlan.priceLesson) : 0)
      );
      const computedProRata = Math.min(
        fallbackSessionsCount * fallbackPricePerSession * totalStudents,
        Number(selectedPlan?.monthlyPrice || selectedPlan?.totalPrice || selectedPlan?.price || 0) || Infinity
      );

      const previewProRataAmt = paymentPreview?.proRata?.amount ?? paymentPreview?.proRataAmount;
      const resolvedProRataAmount = Number(
        previewProRataAmt !== undefined && previewProRataAmt !== null
          ? previewProRataAmt
          : (cardPaymentDetails?.proRataAmount !== undefined && cardPaymentDetails?.proRataAmount !== null
              ? cardPaymentDetails.proRataAmount
              : (cardPaymentDetails?.sessionsTotal !== undefined && cardPaymentDetails?.sessionsTotal !== null
                  ? cardPaymentDetails.sessionsTotal
                  : (paymentBreakdown?.proRataAmount ?? paymentBreakdown?.proratedAmount ?? computedProRata ?? 0)))
      );

      const combinedPaymentDetails = {
        ...cardPaymentDetails,
        paymentType: 'bank',
        conversionToken: conversionToken || null,
        conversion_token: conversionToken || null,
        firstName: ddFirstName,
        lastName: ddLastName,
        account_holder_name: directDebitData?.accountHolderName || `${parentData.firstName || ''} ${parentData.lastName || ''}`.trim(),
        account_number: directDebitData?.accountNumber || '',
        branch_code: (directDebitData?.sortCode || '').replace(/\D/g, ''),
        authorise: directDebitData?.authorise ?? true,
        totalPaid: todayPaidAmount,
        discountId: resolvedDiscountId,
        price: Number(selectedPlan?.monthlyPrice || (selectedPlan?.price && selectedPlan.duration ? selectedPlan.price / selectedPlan.duration : 0)),
        proRataAmount: resolvedProRataAmount,
        proratedAmount: resolvedProRataAmount
      };

      const resolvedMonthlyPlanPrice = Number(
        paymentPreview?.recurring?.amount ||
        paymentPreview?.firstPayment?.amount ||
        selectedPlan?.monthlyPrice ||
        (selectedPlan?.price && selectedPlan.duration ? selectedPlan.price / selectedPlan.duration : 0) ||
        paymentPreview?.monthlyPrice ||
        paymentPreview?.planPrice ||
        paymentPreview?.price ||
        0
      );

      const firstPaymentAmt = Number(
        paymentPreview?.firstPayment?.amount ||
        resolvedMonthlyPlanPrice ||
        resolvedProRataAmount ||
        todayPaidAmount ||
        cardPaymentDetails?.totalPaid ||
        0
      );

      if (!(resolvedMonthlyPlanPrice > 0)) {
        setSubmitError('Plan price could not be determined. Please refresh the page or re-select your plan.');
        setIsSubmitting(false);
        return;
      }

      const unitStarterPack = isTransfer
        ? 0
        : Number((resolvedStarterPackAmount / totalStudents).toFixed(2));

      const payload = {
        ...(isWebsiteDraft ? { ...(shortCode ? { shortCode } : {}), ...(draftId ? { draftId } : {}) } : {}),
        venueId,
        ...(isWebsiteDraft ? { classScheduleId: topClassScheduleId } : {}),
        conversionToken: conversionToken || null,
        bookingId: bookingIdParam ? Number(bookingIdParam) : undefined,
        id: bookingIdParam ? Number(bookingIdParam) : undefined,
        isTrialConversion: Boolean(isTrialConversion),
        isWaitingListConversion: Boolean(isWaitingListConversion),
        isTrialOffer: Boolean(isTrialOffer),
        isTransfer: Boolean(isTransfer),
        startDate: trialDate,
        totalStudents,
        students,
        parents,
        starterPack: isWebsiteDraft ? unitStarterPack : resolvedStarterPackAmount,
        starterPackSize: resolvedPrimarySize,
        starterPackPrice: resolvedStarterPackAmount,
        discountId: resolvedDiscountId,
        deliveryFee: deliveryFeeAmount,
        proRataAmount: resolvedProRataAmount,
        firstPaymentAmount: firstPaymentAmt,
        starterPackDeliveryAddress: {
          line1: deliveryAddress?.street || deliveryAddress?.line1 || '',
          city: deliveryAddress?.city || '',
          postcode: deliveryAddress?.postcode || '',
          country: 'United Kingdom'
        },
        emergency,
        paymentPlanId: Number(selectedPlan?.id || draftPlanId) || undefined,
        payment: {
          paymentType: isWebsiteDraft
            ? (directDebitData?.paymentType || paymentPreview?.paymentType || 'accesspaysuite')
            : 'bank',
          firstName: ddFirstName,
          lastName: ddLastName,
          accountHolderName: directDebitData?.accountHolderName || `${parentData.firstName || ''} ${parentData.lastName || ''}`.trim(),
          accountNumber: directDebitData?.accountNumber || '',
          branchCode: (directDebitData?.sortCode || '').replace(/\D/g, ''),
          account_number: directDebitData?.accountNumber || '',
          branch_code: (directDebitData?.sortCode || '').replace(/\D/g, ''),
          account_holder_name: directDebitData?.accountHolderName || `${parentData.firstName || ''} ${parentData.lastName || ''}`.trim(),
          authorise: directDebitData?.authorise ?? true,
          price: resolvedMonthlyPlanPrice,
          proRataAmount: resolvedProRataAmount,
          totalPaid: Number(todayPaidAmount || cardPaymentDetails?.totalPaid || 0),
          discountId: resolvedDiscountId,
          line1: cardPaymentDetails?.line1 || deliveryAddress?.street || deliveryAddress?.line1 || '',
          city: cardPaymentDetails?.city || deliveryAddress?.city || '',
          postalCode: cardPaymentDetails?.postalCode || cardPaymentDetails?.zipCode || deliveryAddress?.postcode || '',
          postCode: cardPaymentDetails?.postalCode || cardPaymentDetails?.zipCode || deliveryAddress?.postcode || '',
          country: cardPaymentDetails?.country || 'United Kingdom',
          nameOnCard: cardPaymentDetails?.nameOnCard || `${parentData.firstName || ''} ${parentData.lastName || ''}`.trim(),
          cardNumber: (cardPaymentDetails?.cardNumber || '').replace(/\s/g, ''),
          expiryDate: cardPaymentDetails?.expiryDate || cardPaymentDetails?.expiry || '',
          cvc: cardPaymentDetails?.cvc || '',
          zipCode: cardPaymentDetails?.postalCode || cardPaymentDetails?.zipCode || deliveryAddress?.postcode || ''
        }
      };

      console.log('Submitting Book Membership payload:', payload);
      const result = await bookMembership(payload);
      console.log('Membership booked successfully:', result);
      setBookingResult(result);
      goToNextStep();
    } catch (err) {
      console.error('Error booking membership:', err);
      if (err?.status === 410) {
        setDraftError({
          type: 'expired',
          message: err?.message || 'Your booking session has expired. Please start a new booking.'
        });
        return;
      }
      const errorMsg = err?.message || 'Membership booking failed. Please check your bank details and try again.';
      setSubmitError(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Persist Starter Pack choice to draft (non-blocking) when advancing from Step6StarterPack
  const handleStarterPackContinue = () => {
    if (draftId) {
      const resolvedSize = toVariantSize(kitSize || kitsData?.[0]?.kitSize || 'Small');
      const starterPackPrice = isTransfer ? 0 : Number((89.99 * (childrenCount || 1)).toFixed(2));
      updateMembershipDraft(draftId, {
        ...lastDraftPayloadRef.current,
        starterPack: !isTransfer,
        starterPackSize: resolvedSize,
        starterPackPrice,
        starterPackDeliveryAddress: {
          line1: deliveryAddress?.street || deliveryAddress?.line1 || '',
          city: deliveryAddress?.city || '',
          postcode: deliveryAddress?.postcode || '',
          country: 'United Kingdom'
        }
      }).catch((err) => console.warn('Optional draft starterPack sync skipped:', err));
    }
    goToNextStep();
  };

  if (draftLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 border-4 border-[#042C89] border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold text-[#042C89]">Loading your booking...</h2>
        <p className="text-sm text-[#64748B] mt-1">Signing you in and restoring your selected class details.</p>
      </div>
    );
  }

  if (draftError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-[24px] border border-[#E2E8F0] p-6 sm:p-8 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#FFF5F5] text-[#C53030] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#042C89]">
            {draftError.type === 'expired' ? 'Booking Session Expired' : 'Unable to Resume Booking'}
          </h2>
          <p className="text-sm text-[#64748B] leading-relaxed">
            {draftError.message}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => navigate('/booking')}
              className="px-6 py-3 rounded-full bg-[#002B9A] hover:bg-[#001f70] text-white font-bold text-sm cursor-pointer transition"
            >
              Start Booking Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans">
      {/* Success screen */}
      {currentStep === 'success' ? (
        <Step8Success
          venue={venue}
          selectedClass={selectedClass}
          selectedPlan={selectedPlan}
          selectedDate={selectedDate}
          childrenData={childrenData.slice(0, childrenCount)}
          parentData={parentData}
          kitsData={kitsData}
          bookingResult={bookingResult}
        />
      ) : (
        /* Main Multi-Step Form Layout (2 Columns) */
        <main className="md:py-8 py-5">
          <Container className="max-w-6xl">
            {/* Top navigation row */}
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={() => navigate('/bookings')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#042C89] hover:text-[#00A6E3] transition cursor-pointer"
              >
              </button>
              <button
                type="button"
                onClick={() => navigate('/booking')}
                className="text-xs sm:text-sm font-semibold text-[#797A88] hover:underline cursor-pointer"
              >
                Find another class
              </button>
            </div>
            {/* If token is invalid or expired according to validate-token API */}
            {conversionToken && tokenValidation && tokenValidation.valid === false && (
              <div className="mb-5 rounded-2xl bg-[#FFF5F5] border border-[#FEB2B2] p-4 flex items-center gap-3 text-[#C53030] text-[13px] sm:text-sm font-medium">
                <span className="text-lg">⚠️</span>
                <span>{tokenValidation?.message || "This booking link is invalid or has expired — please request a new one."}</span>
              </div>
            )}

            {/* 24-Hour Special Offer Countdown Banner: ONLY visible when Conversation Token Verification API explicitly returns true */}
            {is24HourOfferVisible && (
              trialCountdown?.expired ? (
                <div className="mb-5 rounded-2xl bg-[#FFF5F5] border border-[#FEB2B2] p-4 flex items-center gap-3 text-[#C53030] text-[13px] sm:text-sm font-medium">
                  <span className="text-lg">⚠️</span>
                  <span>Your 24-hour reservation discount has expired. You can still continue your membership booking below.</span>
                </div>
              ) : (
                <div className="mb-5 rounded-2xl bg-gradient-to-r from-[#FFF4E0] to-[#FFE9C7] border border-[#FFD9A0] p-4 sm:p-5 flex items-center justify-between gap-4 flex-wrap shadow-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">⚡</span>
                    <div>
                      <h4 className="text-[14px] sm:text-[15px] font-bold text-[#92561A]">
                        Book within 24 hours for <strong className="text-[#B45309]">50% off</strong> the full Samba starter pack!
                      </h4>
                      <p className="text-[12px] sm:text-[13px] text-[#A26829] mt-0.5">
                        Offer automatically applied. Complete your booking before the timer expires.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#7A4310] text-white px-3.5 py-1.5 rounded-xl font-mono font-bold text-[15px] shadow-xs">
                    <span>{trialCountdown.hours}</span>
                    <span className="opacity-70">:</span>
                    <span>{trialCountdown.mins}</span>
                    <span className="opacity-70">:</span>
                    <span>{trialCountdown.secs}</span>
                    <span className="text-[10px] uppercase font-sans font-semibold tracking-wider text-[#FFD9A0] ml-1.5">Left</span>
                  </div>
                </div>
              )
            )}

            <div className="flex flex-col lg:flex-row gap-8 justify-between items-start">
              {/* Left Column: Progress Bar + Step Content */}
              <div className="w-full lg:w-[60%]">
                {/* Progress bar + Back + Estimate */}
                <div className="mb-6 sm:mb-8">
                  <div className="flex items-center justify-between mb-3.5 text-xs font-bold">
                    {/* Circular Back Button */}
                    <button
                      type="button"
                      onClick={goToPrevStep}
                      className="w-8 h-8 rounded-full border border-slate-300 hover:border-slate-400 bg-white flex items-center justify-center text-[#0B2A8A] transition-colors cursor-pointer shadow-2xs"
                      aria-label="Back"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>

                    {/* Estimated time or Nearly there */}
                    {estimateTimeInfo && (
                      <div
                        className={`flex items-center gap-1.5 font-bold text-xs sm:text-[13px] ${
                          estimateTimeInfo.type === 'check'
                            ? 'text-[#0D7A4A]'
                            : 'text-[#00A3E0]'
                        }`}
                      >
                        {estimateTimeInfo.type === 'check' ? (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        <span>{estimateTimeInfo.text}</span>
                      </div>
                    )}
                  </div>

                  {/* Progress Line */}
                  <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#00D084] transition-all duration-300 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Step 1: Children count */}
                {currentStep === 'children-count' && (
                  <Step1ChildrenCount
                    childrenCount={childrenCount}
                    setChildrenCount={setChildrenCount}
                    onContinue={goToNextStep}
                    onBack={goToPrevStep}
                    updateChildData={updateChildData}
                    childrenData={childrenData}
                    parentData={parentData}
                    updateParentData={updateParentData}
                    selectedClass={selectedClass}
                    isTrialOffer={isTrialOffer}
                    trialCountdown={trialCountdown}
                    trialChildName={trialChildName}
                  />
                )}

                {/* Step 2: Pick plan */}
                {currentStep === 'pick-plan' && (
                  <Step2PickPlan
                    paymentPlans={paymentPlans}
                    childrenCount={childrenCount}
                    selectedPlan={selectedPlan}
                    setSelectedPlan={setSelectedPlan}
                    onContinue={goToNextStep}
                    onBack={goToPrevStep}
                  />
                )}

                {/* Step 3: Start date */}
                {currentStep === 'start-date' && (
                  <Step3StartDate
                    selectedClass={selectedClass}
                    terms={terms}
                    selectedPlan={selectedPlan}
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                    childrenCount={childrenCount}
                    onContinue={goToNextStep}
                    onBack={goToPrevStep}
                    onBreakdownChange={setPaymentBreakdown}
                  />
                )}

                {/* Step 4: Starter pack & Delivery */}
                {currentStep === 'starter-pack' && (
                  <Step6StarterPack
                    childrenData={childrenData.slice(0, childrenCount)}
                    kitsData={kitsData}
                    setKitsData={setKitsData}
                    kitSize={kitSize}
                    setKitSize={setKitSize}
                    deliveryAddress={deliveryAddress}
                    setDeliveryAddress={setDeliveryAddress}
                    isTransfer={isTransfer}
                    isTrialOffer={isTrialOffer}
                    onContinue={handleStarterPackContinue}
                    onBack={goToPrevStep}
                  />
                )}

                {/* Step 7: Check and pay today */}
                {currentStep === 'check-and-pay' && (
                  <Step7CheckAndPay
                    selectedPlan={selectedPlan}
                    selectedDate={selectedDate}
                    childrenData={childrenData.slice(0, childrenCount)}
                    paymentBreakdown={paymentBreakdown}
                    deliveryAddress={deliveryAddress}
                    isTrialOffer={isTrialOffer}
                    isTransfer={isTransfer}
                    kitsData={kitsData}
                    onBack={goToPrevStep}
                    onFinalSubmit={handleCardPaymentSuccess}
                    onTotalChange={setStepTotalToday}
                    isSubmitting={isSubmitting}
                  />
                )}

                {/* Last Step: Monthly payments (Direct Debit) */}
                {currentStep === 'monthly-payments' && (
                  <StepMonthlyPayments
                    selectedPlan={selectedPlan}
                    selectedDate={selectedDate}
                    childrenCount={childrenCount}
                    paymentBreakdown={paymentBreakdown}
                    parentData={parentData}
                    paidTodayAmount={todayPaidAmount}
                    paymentProvider={
                      paymentPreview?.paymentType ||
                      paymentPreview?.provider ||
                      venue?.paymentType ||
                      (isWebsiteDraft ? 'accesspaysuite' : 'gocardless')
                    }
                    onBack={goToPrevStep}
                    onConfirm={handleFinalPaymentSubmit}
                    isSubmitting={isSubmitting}
                    submitError={submitError}
                  />
                )}
              </div>

              {/* Right Column: Sticky Summary Sidebar */}
              <div className="w-full lg:w-[35%] lg:sticky lg:top-8">
                <MembershipSidebar
                  venue={venue}
                  selectedClass={selectedClass}
                  selectedPlan={selectedPlan}
                  selectedDate={selectedDate}
                  childrenData={childrenData.slice(0, childrenCount)}
                  childrenCount={childrenCount}
                  kitSize={kitSize}
                  kitsData={kitsData}
                  paymentBreakdown={paymentBreakdown}
                  isTrialOffer={isTrialOffer}
                  isTransfer={isTransfer}
                  totalToday={todayPaidAmount || (currentStep === 'check-and-pay' ? stepTotalToday : undefined)}
                  currentStep={currentStep}
                  showPaymentSummary={
                    currentStep === 'starter-pack' ||
                    currentStep === 'check-and-pay' ||
                    currentStep === 'monthly-payments'
                  }
                />
              </div>
            </div>
          </Container>
        </main>
      )}

      {/* Samba Connect Login, SMS Code & Reactivation Modal */}
      <SambaLoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}

export { MembershipPage as BookMembershipPage };
export default MembershipPage;
