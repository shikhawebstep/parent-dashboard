import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Clock, Check } from 'lucide-react';
import { Container } from '../../../components/common/Container';
import { VENUES_DATA } from '../../../data/findAClassData';
import {
  fetchDynamicVenues,
  fetchClassById,
  fetchVenueByIdOrName,
  bookMembership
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

  const { profile } = useProfile?.() || {};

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

  // Fetch dynamic venues & class details
  useEffect(() => {
    fetchDynamicVenues()
      .then((dynamicVenues) => {
        if (Array.isArray(dynamicVenues) && dynamicVenues.length > 0) {
          const match = dynamicVenues.find(
            (v) =>
              String(v.id) === String(venueParam) ||
              String(v.venueId) === String(venueParam) ||
              (v.name && v.name.toLowerCase().includes(venueParam.toLowerCase()))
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

    if (venueParam) {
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
  }, [venueParam, classIdParam]);

  // Fallback class loader if no classId in URL
  useEffect(() => {
    if (classIdParam || selectedClass) return;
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
  }, [venue, classIdParam, selectedClass]);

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
      const venueId = Number(venue?.venueId || venue?.id) || 0;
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

      const students = childrenData.slice(0, childrenCount).map((c, idx) => {
        const y = c.dobYear || '';
        const m = c.dobMonth ? String(c.dobMonth).padStart(2, '0') : '';
        const d = c.dobDay ? String(c.dobDay).padStart(2, '0') : '';
        const dateOfBirth = y && m && d ? `${y}-${m}-${d}` : (c.dateOfBirth || '');

        let gender = 'male';
        if (c.gender) {
          const gLower = c.gender.toLowerCase();
          if (gLower.includes('girl') || gLower.includes('female')) gender = 'female';
        }

        const medicalInformation =
          c.hasMedical === 'Yes' && c.medicalDetails ? c.medicalDetails : (c.medicalInformation || 'NA');
        const classScheduleId = Number(
          selectedClass?.id || selectedClass?.classScheduleId || venue?.schedule?.classes?.[0]?.classId || 0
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
          classScheduleId,
          id: c.id !== undefined && c.id !== null ? String(c.id) : '',
          starterPackSize: studentKitSize,
          starterPackPrice: isTransfer ? 0 : Number((resolvedStarterPackAmount / totalStudents).toFixed(2))
        };
      });

      const fullParentPhone = formatInternationalPhone(parentData.phone || '', '+44');

      let relation = (parentData.relationship || '').toLowerCase();
      if (relation.includes('mum') || relation.includes('mom')) relation = 'mother';
      else if (relation.includes('dad')) relation = 'father';
      else if (!['mother', 'father', 'guardian'].includes(relation)) relation = 'guardian';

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

      const emergency = {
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

      const resolvedProRataAmount = Number(
        cardPaymentDetails?.proRataAmount !== undefined && cardPaymentDetails?.proRataAmount !== null
          ? cardPaymentDetails.proRataAmount
          : (cardPaymentDetails?.sessionsTotal !== undefined && cardPaymentDetails?.sessionsTotal !== null
              ? cardPaymentDetails.sessionsTotal
              : (paymentBreakdown?.proRataAmount ?? paymentBreakdown?.proratedAmount ?? computedProRata ?? 0))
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

      const payload = {
        venueId,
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
        starterPack: resolvedStarterPackAmount,
        discountId: resolvedDiscountId,
        deliveryFee: deliveryFeeAmount,
        starterPackDeliveryAddress: {
          line1: deliveryAddress?.street || deliveryAddress?.line1 || '',
          city: deliveryAddress?.city || '',
          postcode: deliveryAddress?.postcode || '',
          country: 'United Kingdom'
        },
        emergency,
        paymentPlanId: Number(selectedPlan?.id) || undefined,
        payment: {
          paymentType: 'bank',
          firstName: ddFirstName,
          lastName: ddLastName,
          account_number: directDebitData?.accountNumber || '',
          branch_code: (directDebitData?.sortCode || '').replace(/\D/g, ''),
          account_holder_name: directDebitData?.accountHolderName || `${parentData.firstName || ''} ${parentData.lastName || ''}`.trim(),
          authorise: directDebitData?.authorise ?? true,
          price: Number(selectedPlan?.monthlyPrice || (selectedPlan?.price && selectedPlan.duration ? selectedPlan.price / selectedPlan.duration : 0)),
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
      const errorMsg = err?.message || 'Membership booking failed. Please check your bank details and try again.';
      setSubmitError(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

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
                    onContinue={goToNextStep}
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
