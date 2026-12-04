import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Clock,
  Calendar,
  MapPin,
  Check,
  CheckCircle2,
  AlertTriangle,
  Lock,
  LogOut,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Phone,
  Star,
} from 'lucide-react';
import {
  bookParentOffer,
  clearParentAuthSession,
  fetchParentOffer,
  getStoredParentToken,
} from '../../services/offerService';
import { exchangeHandoff, getMyWaitingListOffers } from '../../services/venueService';
import { showSuccess } from '../../../utils/swalHelper';
import { LegalDocumentModal } from '../../components/modals/LegalDocumentModal';
import { OfferSummarySidebar } from './components/OfferSummarySidebar';
import { OfferPaymentModal } from './components/OfferPaymentModal';
import { OfferBookedView } from './components/OfferBookedView';

const RELATIONS = ['Mother', 'Father', 'Guardian', 'Other'];
const GENDERS = ['Male', 'Female', 'Other'];

const WIZARD_STEPS = [
  { id: 'details', num: 1, title: 'Your details', progress: 25 },
  { id: 'package', num: 2, title: 'Package', progress: 50 },
  { id: 'schedule', num: 3, title: 'Date and time', progress: 75 },
  { id: 'check', num: 4, title: 'Check and pay', progress: 100 },
];

const createEmptyStudent = () => ({
  id: Date.now() + Math.random(),
  studentFirstName: '',
  studentLastName: '',
  dateOfBirth: '',
  dobText: '',
  age: '',
  gender: '',
  medicalInfo: 'None',
});

const createEmptyParent = () => ({
  id: Date.now() + Math.random(),
  parentFirstName: '',
  parentLastName: '',
  parentEmail: '',
  phoneNumber: '',
  relationChild: 'Mother',
  howDidHear: 'Website',
});

const isoToSpacedDmy = (val = '') => {
  const str = String(val || '').trim();
  if (!str) return '';
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[3]} / ${isoMatch[2]} / ${isoMatch[1]}`;
  const dmyMatch = str.match(/^(\d{2})\s*[/-]\s*(\d{2})\s*[/-]\s*(\d{4})/);
  if (dmyMatch) return `${dmyMatch[1]} / ${dmyMatch[2]} / ${dmyMatch[3]}`;
  return str;
};

const formatSpacedDmyInput = (raw = '') => {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} / ${digits.slice(2, 4)} / ${digits.slice(4)}`;
};

const spacedDmyToIso = (val = '') => {
  const digits = String(val || '').replace(/\D/g, '');
  if (digits.length !== 8) return '';
  const dd = parseInt(digits.slice(0, 2), 10);
  const mm = parseInt(digits.slice(2, 4), 10);
  const yyyy = parseInt(digits.slice(4, 8), 10);
  if (yyyy < 1900 || yyyy > 2100 || mm < 1 || mm > 12 || dd < 1 || dd > 31) return '';
  const dt = new Date(yyyy, mm - 1, dd);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getFullYear() !== yyyy ||
    dt.getMonth() !== mm - 1 ||
    dt.getDate() !== dd
  ) {
    return '';
  }
  return `${digits.slice(4, 8)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`;
};

const calcAgeFromDob = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age -= 1;
  return age >= 0 ? String(age) : '';
};

const formatDateFriendly = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatWeekdayPlural = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const day = d.toLocaleDateString('en-GB', { weekday: 'long' });
  return day.endsWith('s') ? day : `${day}s`;
};

const formatValidUntilLabel = (expiresAt, totalSeconds) => {
  let dt = expiresAt ? new Date(expiresAt) : null;
  if ((!dt || Number.isNaN(dt.getTime())) && typeof totalSeconds === 'number') {
    dt = new Date(Date.now() + totalSeconds * 1000);
  }
  if (!dt || Number.isNaN(dt.getTime())) return '';
  const timeStr = dt
    .toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/\s+/g, '')
    .toLowerCase();
  const weekday = dt.toLocaleDateString('en-GB', { weekday: 'long' });
  return `Offer valid until ${timeStr} ${weekday}`;
};

const formatCardNumber = (value = '') => {
  const digits = value.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
};

const formatExpiryMmYy = (value = '') => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
};

const formatSessionShortDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

const parsePkgFeatures = (pkg) => {
  if (!pkg) return [];
  if (Array.isArray(pkg.features) && pkg.features.length > 0) {
    return pkg.features.map((f) => String(f).trim()).filter(Boolean);
  }
  const raw = pkg.packageDescription || pkg.description || '';
  if (!raw) return [];
  const prepared = String(raw)
    .replace(/<br\s*\/?>/gi, '|||')
    .replace(/<\/?(?:li|p|div)>/gi, '|||')
    .replace(/[\r\n]+/g, '|||');
  const stripped = stripHtmlText(prepared);
  return stripped
    .split(/\|\|\||\+|•/)
    .map((part) => part.replace(/^[-*]\s*/, '').replace(/\.$/, '').trim())
    .filter(Boolean);
};

const buildWeeklyFallbackSessions = (slot, count) => {
  if (!slot?.date || !count || count < 1) return [];
  const base = new Date(slot.date);
  if (Number.isNaN(base.getTime())) return [];
  const list = [];
  for (let i = 0; i < count; i += 1) {
    const dt = new Date(base.getTime());
    dt.setDate(base.getDate() + i * 7);
    list.push({
      sessionNumber: i + 1,
      sessionDate: dt.toISOString().split('T')[0],
      sessionTime: slot.time,
    });
  }
  return list;
};

const formatCountdownParts = (totalSeconds) => {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const totalHours = Math.floor(s / 3600);
  const days = Math.floor(s / 86400);
  const hrs = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return {
    totalHours: String(totalHours).padStart(2, '0'),
    days: String(days).padStart(2, '0'),
    hrs: String(hrs).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
    secs: String(secs).padStart(2, '0'),
  };
};

const resolveSlotPreview = (pkg, slot) => {
  if (!pkg || !slot) return [];
  const map = pkg.sessionsPreviewBySlot;
  if (!map) return [];

  if (Array.isArray(map)) {
    const match = map.find(
      (item) =>
        (item?.date === slot.date && item?.time === slot.time) ||
        (item?.slotKey && item.slotKey === slot.key)
    );
    return Array.isArray(match?.sessions) ? match.sessions : Array.isArray(match) ? match : [];
  }

  if (typeof map === 'object') {
    const candidateKeys = [
      slot.key,
      slot.id,
      `${slot.date} ${slot.time}`,
      `${slot.date}|${slot.time}`,
      `${slot.date}_${slot.time}`,
      `${slot.date}T${slot.time}`,
      slot.date,
    ].filter(Boolean);

    for (const key of candidateKeys) {
      if (Array.isArray(map[key])) return map[key];
      if (Array.isArray(map[key]?.sessions)) return map[key].sessions;
    }
  }

  return [];
};

const sanitizeParamToken = (val) => {
  const trimmed = String(val || '').trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return '';
  return trimmed;
};

const stripHtmlText = (html = '') =>
  String(html || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const inputCls = (err) =>
  `w-full h-[48px] sm:h-[54px] px-3.5 sm:px-4 rounded-[14px] border-[1.5px] text-[15px] sm:text-[16px] font-normal text-[#282829] placeholder:text-[#94A3B8] outline-none transition bg-white ${
    err ? 'border-red-500 bg-red-50/40' : 'border-[#C9D3F0] focus:border-[#042C89]'
  }`;

const labelCls = 'block text-[13px] sm:text-[14px] font-semibold text-[#042C89] mb-1';

export default function OfferBookingPage() {
  const { offerToken: paramOfferToken } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const offerToken =
    sanitizeParamToken(paramOfferToken) ||
    sanitizeParamToken(searchParams.get('offerToken')) ||
    sanitizeParamToken(searchParams.get('token')) ||
    sanitizeParamToken(searchParams.get('offer'));
  const handoffCode = sanitizeParamToken(searchParams.get('code'));
  const urlServiceHint = searchParams.get('service') || '';

  const [loading, setLoading] = useState(true);
  const [fetchResult, setFetchResult] = useState(null);
  const [myOffersState, setMyOffersState] = useState({
    activeOffers: [],
    history: [],
    error: '',
  });
  const [remainingSeconds, setRemainingSeconds] = useState(null);

  // Step flow: hero -> details -> package -> schedule -> check
  const [wizardStep, setWizardStep] = useState('hero');
  const [hasVisitedSchedule, setHasVisitedSchedule] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentModalError, setPaymentModalError] = useState('');

  // Booking wizard data state
  const [selectedPackageId, setSelectedPackageId] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [locationValue, setLocationValue] = useState('');
  const [addressValue, setAddressValue] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [totalStudents, setTotalStudents] = useState(1);
  const [capacity, setCapacity] = useState(15);
  const [areaWorkOn, setAreaWorkOn] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [students, setStudents] = useState([createEmptyStudent()]);
  const [parents, setParents] = useState([createEmptyParent()]);
  const [emergency, setEmergency] = useState({
    emergencyFirstName: '',
    emergencyLastName: '',
    emergencyPhoneNumber: '',
    emergencyRelation: 'Father',
  });
  const [payment, setPayment] = useState({
    firstName: '',
    lastName: '',
    email: '',
    billingAddress: '',
    cardNumber: '',
    expiryDate: '',
    securityCode: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingConfirmation, setBookingConfirmation] = useState(null);

  const loadOffer = useCallback(async () => {
    setLoading(true);
    try {
      // Support optional ?code= handoff from website account creation
      if (handoffCode) {
        try {
          const exRes = await exchangeHandoff({ code: handoffCode });
          const exToken = exRes?.data?.token || exRes?.token || exRes?.data?.accessToken;
          if (exToken && typeof localStorage !== 'undefined') {
            localStorage.setItem('parentToken', exToken);
            localStorage.setItem('parent_token', exToken);
            localStorage.setItem('token', exToken);
            const userObj = exRes?.data?.admin || exRes?.admin || exRes?.data?.user;
            if (userObj) {
              localStorage.setItem('parentData', JSON.stringify(userObj));
            }
          }
          const nextParams = new URLSearchParams(searchParams);
          nextParams.delete('code');
          setSearchParams(nextParams, { replace: true });
        } catch {
          // If handoff exchange fails and no token exists, redirect to login cleanly below
        }
      }

      if (!offerToken) {
        setFetchResult(null);
        const storedToken = getStoredParentToken();
        if (!storedToken) {
          const currentPath = window.location.pathname + window.location.search;
          window.location.replace(`/auth/login?redirect=${encodeURIComponent(currentPath)}`);
          return;
        }
        try {
          const wlRes = await getMyWaitingListOffers();
          setMyOffersState({
            activeOffers: Array.isArray(wlRes?.activeOffers) ? wlRes.activeOffers : [],
            history: Array.isArray(wlRes?.history) ? wlRes.history : [],
            error: '',
          });
        } catch (wlErr) {
          setMyOffersState({
            activeOffers: [],
            history: [],
            error: wlErr?.message || 'Unable to load your offers right now.',
          });
        }
        return;
      }

      const res = await fetchParentOffer(offerToken);
      const data = res?.data;

      // Account creation & login are handled on Website (/auth/login fallback if unauthenticated)
      if (data?.account?.requiresLogin) {
        const currentPath = window.location.pathname + window.location.search;
        window.location.replace(`/auth/login?redirect=${encodeURIComponent(currentPath)}`);
        return;
      }

      setFetchResult(res);

      if (data) {
        if (typeof data.remainingSeconds === 'number') {
          setRemainingSeconds(Math.max(0, data.remainingSeconds));
        } else if (data.expiresAt) {
          const secs = Math.floor((new Date(data.expiresAt).getTime() - Date.now()) / 1000);
          setRemainingSeconds(Number.isFinite(secs) ? Math.max(0, secs) : null);
        }

        const offerObj = data.offer || {};
        const pkgs = Array.isArray(data.packageOptions) ? data.packageOptions : [];
        const defaultPkg =
          data.recommendedPackage || pkgs.find((p) => p.isRecommended) || pkgs[0] || null;
        if (defaultPkg) {
          setSelectedPackageId(defaultPkg.packageId ?? defaultPkg.id);
        }

        const serviceTypeResolved = data.serviceType || urlServiceHint || 'one_to_one';
        const slots =
          serviceTypeResolved === 'birthday_party' ||
          serviceTypeResolved === 'birthday-party' ||
          serviceTypeResolved === 'birthday_parties'
            ? offerObj.availableDates || offerObj.timesToOffer || []
            : offerObj.timesToOffer || offerObj.availableDates || [];
        if (Array.isArray(slots) && slots.length > 0) {
          setSelectedSlot(slots[0]);
        }

        setLocationValue(offerObj.location || '');
        setAddressValue(offerObj.address || '');
        setTotalStudents(Number(offerObj.totalStudents || 1));
        setCapacity(Number(offerObj.capacity || 15));
        setAreaWorkOn(
          offerObj.areaWorkOn && String(offerObj.areaWorkOn).toUpperCase() !== 'NA'
            ? offerObj.areaWorkOn
            : ''
        );
        setDiscountCode(
          offerObj.discountCode ||
            (typeof offerObj.discount === 'string' ? offerObj.discount : offerObj.discount?.code) ||
            ''
        );

        const prefill = data.prefill || {};
        const preStudents = Array.isArray(prefill.students) ? prefill.students : [];
        const leadChildren = Array.isArray(data.leadEnquiry?.children)
          ? data.leadEnquiry.children
          : data.leadEnquiry?.childName
          ? [{ childName: data.leadEnquiry.childName, age: data.leadEnquiry.age }]
          : [];
        const preParents = Array.isArray(prefill.parents)
          ? prefill.parents
          : prefill.parent
          ? [prefill.parent]
          : [];
        const resolvedHomeAddress =
          prefill.homeAddress ||
          prefill.address ||
          preParents?.[0]?.address ||
          data.account?.address ||
          offerObj.address ||
          '';
        setHomeAddress(resolvedHomeAddress);

        if (preStudents.length > 0) {
          setStudents(
            preStudents.map((s) => {
              const dobIso = s.dateOfBirth ? String(s.dateOfBirth).split('T')[0] : '';
              return {
                id: Date.now() + Math.random(),
                studentFirstName: s.studentFirstName || s.firstName || '',
                studentLastName: s.studentLastName || s.lastName || '',
                dateOfBirth: dobIso,
                dobText: isoToSpacedDmy(dobIso),
                age: s.age != null ? String(s.age) : '',
                gender: s.gender || '',
                medicalInfo: s.medicalInfo || s.medicalInformation || 'None',
              };
            })
          );
        } else if (leadChildren.length > 0) {
          setStudents(
            leadChildren.map((c) => {
              const parts = String(c.childName || '').trim().split(/\s+/);
              return {
                id: Date.now() + Math.random(),
                studentFirstName: parts[0] || '',
                studentLastName: parts.slice(1).join(' ') || '',
                dateOfBirth: '',
                dobText: '',
                age: c.age != null ? String(c.age) : '',
                gender: '',
                medicalInfo: 'None',
              };
            })
          );
        }

        if (preParents.length > 0) {
          const mappedParents = preParents.map((p) => ({
            id: Date.now() + Math.random(),
            parentFirstName: p.parentFirstName || p.firstName || '',
            parentLastName: p.parentLastName || p.lastName || '',
            parentEmail: p.parentEmail || p.email || '',
            phoneNumber: p.phoneNumber || p.parentPhoneNumber || '',
            relationChild: p.relationChild || p.relationToChild || 'Mother',
            howDidHear: p.howDidHear || p.howDidYouHear || 'Website',
          }));
          setParents(mappedParents);
          const primary = mappedParents[0];
          setPayment((prev) => ({
            ...prev,
            firstName: prev.firstName || primary.parentFirstName || '',
            lastName: prev.lastName || primary.parentLastName || '',
            email: prev.email || primary.parentEmail || '',
            billingAddress: prev.billingAddress || resolvedHomeAddress || '',
          }));
        } else if (data.account) {
          const acc = data.account;
          const accParent = {
            id: Date.now() + Math.random(),
            parentFirstName: acc.firstName || String(acc.parentName || '').split(' ')[0] || '',
            parentLastName:
              acc.lastName || String(acc.parentName || '').split(' ').slice(1).join(' ') || '',
            parentEmail: acc.email || '',
            phoneNumber: acc.phoneNumber || '',
            relationChild: 'Mother',
            howDidHear: 'Website',
          };
          setParents([accParent]);
          setPayment((prev) => ({
            ...prev,
            firstName: prev.firstName || accParent.parentFirstName || '',
            lastName: prev.lastName || accParent.parentLastName || '',
            email: prev.email || accParent.parentEmail || '',
            billingAddress: prev.billingAddress || resolvedHomeAddress || '',
          }));
        }

        if (prefill.emergency && typeof prefill.emergency === 'object') {
          setEmergency({
            emergencyFirstName: prefill.emergency.emergencyFirstName || '',
            emergencyLastName: prefill.emergency.emergencyLastName || '',
            emergencyPhoneNumber: prefill.emergency.emergencyPhoneNumber || '',
            emergencyRelation: prefill.emergency.emergencyRelation || 'Father',
          });
        }
      }
    } catch (err) {
      setFetchResult({
        httpStatus: 500,
        ok: false,
        message: err?.message || 'Unable to load offer.',
        data: null,
      });
    } finally {
      setLoading(false);
    }
  }, [offerToken, handoffCode, searchParams, setSearchParams, urlServiceHint]);

  useEffect(() => {
    setWizardStep('hero');
    setHasVisitedSchedule(false);
    setBookingConfirmation(null);
    setIsPaymentModalOpen(false);
    setPaymentModalError('');
  }, [offerToken]);

  useEffect(() => {
    loadOffer();
  }, [loadOffer]);

  useEffect(() => {
    if (remainingSeconds === null || remainingSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingSeconds]);

  const offerData = fetchResult?.data || null;
  const serviceType = offerData?.serviceType || urlServiceHint || 'one_to_one';
  const isBirthday =
    serviceType === 'birthday_party' ||
    serviceType === 'birthday-party' ||
    serviceType === 'birthday_parties';

  const packageOptions = useMemo(
    () => (Array.isArray(offerData?.packageOptions) ? offerData.packageOptions : []),
    [offerData?.packageOptions]
  );

  const selectedPackage = useMemo(
    () =>
      packageOptions.find(
        (p) => String(p.packageId ?? p.id) === String(selectedPackageId)
      ) ||
      packageOptions[0] ||
      null,
    [packageOptions, selectedPackageId]
  );

  const slotsList = useMemo(() => {
    const offerObj = offerData?.offer || {};
    const list = isBirthday
      ? offerObj.availableDates || offerObj.timesToOffer || []
      : offerObj.timesToOffer || offerObj.availableDates || [];
    return Array.isArray(list) ? list : [];
  }, [offerData?.offer, isBirthday]);

  const weeklySchedulePreview = useMemo(() => {
    if (isBirthday || !selectedPackage || !selectedSlot) return [];
    const fromApi = resolveSlotPreview(selectedPackage, selectedSlot);
    if (fromApi.length > 0) return fromApi;
    const count = Number(selectedPackage?.numberOfSessions) || 0;
    return buildWeeklyFallbackSessions(selectedSlot, count);
  }, [isBirthday, selectedPackage, selectedSlot]);

  const handleSwitchAccount = () => {
    clearParentAuthSession();
    const currentPath = window.location.pathname + window.location.search;
    window.location.replace(`/auth/login?redirect=${encodeURIComponent(currentPath)}`);
  };

  // ── Step Validation ──────────────────────────────────────────────────────────
  const validateDetailsStep = () => {
    const errs = {};
    students.forEach((s, idx) => {
      if (!s.studentFirstName.trim()) errs[`s.${idx}.firstName`] = 'Required';
      if (!s.studentLastName.trim()) errs[`s.${idx}.lastName`] = 'Required';
      if (!s.dateOfBirth) errs[`s.${idx}.dob`] = 'Enter DD / MM / YYYY';
      if (!s.gender) errs[`s.${idx}.gender`] = 'Required';
    });
    parents.slice(0, 1).forEach((p, idx) => {
      if (!p.parentFirstName.trim()) errs[`p.${idx}.firstName`] = 'Required';
      if (!p.parentLastName.trim()) errs[`p.${idx}.lastName`] = 'Required';
      if (!p.phoneNumber.trim()) errs[`p.${idx}.phone`] = 'Required';
    });

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validatePackageStep = () => {
    const errs = {};
    if (!selectedPackage) errs.package = 'Please choose a package.';
    if (!locationValue.trim()) errs.location = 'Location is required.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateScheduleStep = () => {
    const errs = {};
    if (!selectedSlot?.date || !selectedSlot?.time) errs.slot = 'Please select a date and time.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleStepContinue = () => {
    if (wizardStep === 'details') {
      if (validateDetailsStep()) {
        setWizardStep('package');
      }
      return;
    }
    if (wizardStep === 'package') {
      if (validatePackageStep()) {
        setHasVisitedSchedule(true);
        setWizardStep('schedule');
      }
      return;
    }
    if (wizardStep === 'schedule') {
      if (validateScheduleStep()) setWizardStep('check');
    }
  };

  const handleOpenPaymentModal = () => {
    if (!validateDetailsStep()) {
      setWizardStep('details');
      return;
    }
    if (!validatePackageStep()) {
      setWizardStep('package');
      return;
    }
    if (!validateScheduleStep()) {
      setWizardStep('schedule');
      return;
    }
    if (!agreedToTerms) {
      setFormErrors({ terms: 'Please accept the booking terms before proceeding.' });
      return;
    }
    setFormErrors({});
    setPaymentModalError('');
    setIsPaymentModalOpen(true);
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();

    const rawCoachId =
      offerData?.offer?.coachId ??
      offerData?.offer?.coach?.id ??
      offerData?.coachId ??
      offerData?.coach?.id;
    const numericCoachId =
      rawCoachId !== undefined &&
      rawCoachId !== null &&
      rawCoachId !== '' &&
      !Number.isNaN(Number(rawCoachId))
        ? Number(rawCoachId)
        : undefined;

    const basePayload = {
      packageId: Number(selectedPackage.packageId ?? selectedPackage.id),
      ...(numericCoachId !== undefined ? { coachId: numericCoachId } : {}),
      location: locationValue.trim(),
      address: (addressValue || homeAddress).trim(),
      date: selectedSlot.date,
      time: selectedSlot.time,
      ...(discountCode.trim() ? { discountCode: discountCode.trim() } : {}),
      students: students.map((s) => ({
        studentFirstName: s.studentFirstName.trim(),
        studentLastName: s.studentLastName.trim(),
        dateOfBirth: s.dateOfBirth,
        age: Number(s.age || calcAgeFromDob(s.dateOfBirth)) || undefined,
        ...(s.gender ? { gender: s.gender } : {}),
        medicalInfo: (s.medicalInfo || 'None').trim(),
      })),
      parents: parents.map((p) => ({
        parentFirstName: p.parentFirstName.trim(),
        parentLastName: p.parentLastName.trim(),
        parentEmail: (p.parentEmail || payment.email || '').trim(),
        phoneNumber: p.phoneNumber.trim(),
        relationChild: p.relationChild || 'Mother',
        howDidHear: p.howDidHear || 'Website',
      })),
      emergency: {
        emergencyFirstName: (emergency.emergencyFirstName || parents[0]?.parentFirstName || '').trim(),
        emergencyLastName: (emergency.emergencyLastName || parents[0]?.parentLastName || '').trim(),
        emergencyPhoneNumber: (emergency.emergencyPhoneNumber || parents[0]?.phoneNumber || '').trim(),
        emergencyRelation: emergency.emergencyRelation || parents[0]?.relationChild || 'Mother',
      },
      payment: {
        firstName: (payment.firstName || parents[0]?.parentFirstName || '').trim(),
        lastName: (payment.lastName || parents[0]?.parentLastName || '').trim(),
        email: (payment.email || parents[0]?.parentEmail || '').trim(),
        billingAddress: (payment.billingAddress || homeAddress || addressValue || '').trim(),
        cardNumber: payment.cardNumber.replace(/\s+/g, ''),
        expiryDate: payment.expiryDate.replace(/\D/g, ''),
        securityCode: payment.securityCode.trim(),
      },
    };

    const fullPayload = isBirthday
      ? {
          ...basePayload,
          capacity: Number(capacity) || 15,
        }
      : {
          ...basePayload,
          totalStudents: Number(totalStudents) || students.length || 1,
          ...(areaWorkOn.trim() ? { areaWorkOn: areaWorkOn.trim() } : {}),
        };

    setSubmittingBooking(true);
    setPaymentModalError('');
    try {
      const result = await bookParentOffer(offerToken, fullPayload);
      setIsPaymentModalOpen(false);
      setBookingConfirmation(result?.data || result || {});
      await showSuccess(
        'Booking Confirmed!',
        result?.message || 'Your payment was processed and your booking is confirmed.'
      );
    } catch (err) {
      setPaymentModalError(
        err?.message ||
          'Your card could not be charged. Your offer is still active—please check your details and try again.'
      );
    } finally {
      setSubmittingBooking(false);
    }
  };

  const cd = formatCountdownParts(remainingSeconds ?? 0);
  const countdownText =
    remainingSeconds !== null
      ? `${cd.days !== '00' ? `${cd.days}d ` : ''}${cd.hrs}:${cd.mins}:${cd.secs}`
      : '';
  const validUntilText = formatValidUntilLabel(offerData?.expiresAt, remainingSeconds);
  const isExpiredState =
    offerData?.offerStatus === 'expired' ||
    (offerData?.canBook === false && remainingSeconds === 0);

  const primaryChildName =
    students?.[0]?.studentFirstName ||
    offerData?.prefill?.students?.[0]?.studentFirstName ||
    '';

  const currentStepMeta =
    WIZARD_STEPS.find((s) => s.id === wizardStep) || WIZARD_STEPS[0];

  const handleStepBack = () => {
    if (wizardStep === 'details') setWizardStep('hero');
    else if (wizardStep === 'package') setWizardStep('details');
    else if (wizardStep === 'schedule') setWizardStep('package');
    else if (wizardStep === 'check') setWizardStep('schedule');
  };

  const finalPayAmount = Number(
    selectedPackage?.finalAmount ??
      selectedPackage?.baseAmount ??
      selectedPackage?.price ??
      0
  );

  const heroPrimarySlot = selectedSlot || slotsList[0] || null;
  const heroDayPlural = formatWeekdayPlural(heroPrimarySlot?.date);
  const heroWhereAndWhen = [locationValue, heroDayPlural].filter(Boolean).join(' · ') || 'To be confirmed';

  // "Chelsea Park · Lots Road, London SW10" (avoid duplicating the venue name)
  const heroAddressLine = (() => {
    const loc = String(locationValue || '').trim();
    const addr = String(addressValue || '').trim();
    if (loc && addr) {
      return addr.toLowerCase().includes(loc.toLowerCase()) ? addr : `${loc} · ${addr}`;
    }
    return addr || loc;
  })();

  const heroDisplayPrice = Number(
    selectedPackage?.pricePerSession ??
      selectedPackage?.finalAmount ??
      selectedPackage?.baseAmount ??
      selectedPackage?.price ??
      0
  );
  const heroPriceSuffix = selectedPackage?.pricePerSession ? 'a session' : 'package';

  const heroDiscountPercent =
    selectedPackage?.discountPercent ??
    selectedPackage?.discountPercentage ??
    offerData?.offer?.discountPercent ??
    offerData?.offer?.discountPercentage ??
    offerData?.offer?.discount?.percentage ??
    offerData?.offer?.discount?.percent ??
    null;
  const heroDiscountText = discountCode
    ? `${heroDiscountPercent ? `${heroDiscountPercent}% off with` : 'Discount code'} ${discountCode}, already applied`
    : selectedPackage?.discountAmount > 0
    ? `£${Number(selectedPackage.discountAmount).toFixed(2)} off, already applied`
    : '';

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#0E1530] pb-12">
      <div className=" mx-auto px-4 py-6 sm:py-8">
        {/* LOADING */}
        {loading && (
          <div className="bg-white rounded-[28px] border border-[#E2E8F0] p-14 flex flex-col items-center justify-center gap-3 shadow-xs">
            <Loader2 className="w-8 h-8 animate-spin text-[#042C89]" />
            <p className="text-[94px] font-semibold text-[#4B5470]">
.......            </p>
          </div>
        )}

        {/* NO-TOKEN /MY-OFFERS LIST VIEW (logged-in parent) */}
        {!loading && !offerToken && (
          <div className="bg-white rounded-[28px] border border-[#E2E8F0] p-8 max-w-2xl mx-auto space-y-5 shadow-xs">
            <div>
              <h1 className="text-[22px] font-bold text-[#042C89] font-recline">My Offers</h1>
              <p className="text-[13px] text-[#64748B] mt-1">
                {myOffersState.activeOffers.length > 0
                  ? `You have ${myOffersState.activeOffers.length} active offer${
                      myOffersState.activeOffers.length > 1 ? 's' : ''
                    }.`
                  : 'No active waiting list offers were found on your account. For 1-to-1 or Birthday Party offers, open the personalised link sent in your email or SMS.'}
              </p>
            </div>

            {myOffersState.error && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[12.5px] text-amber-800">
                {myOffersState.error}
              </div>
            )}

            {myOffersState.activeOffers.length > 0 && (
              <div className="space-y-3">
                {myOffersState.activeOffers.map((wlOffer, idx) => {
                  const wlToken = wlOffer?.offerToken || wlOffer?.token || '';
                  const childName =
                    wlOffer?.child?.firstName ||
                    wlOffer?.student?.firstName ||
                    wlOffer?.childName ||
                    'Your child';
                  const venueName = wlOffer?.venue?.name || 'Samba Soccer Schools';
                  return (
                    <div
                      key={wlToken || wlOffer?.id || idx}
                      className="rounded-2xl border border-[#DCE4F2] bg-[#F8FAFD] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-[14px] font-bold text-[#042C89]">
                          {childName} — {venueName}
                        </div>
                        <div className="text-[12px] text-[#64748B]">
                          {wlOffer?.classSchedule?.className ||
                            wlOffer?.classSchedule?.ageGroup ||
                            'Waiting List Offer'}
                        </div>
                      </div>
                      {wlToken && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/waiting-list-offer?token=${encodeURIComponent(wlToken)}`)
                          }
                          className="px-4 py-2 rounded-full bg-[#00D084] text-[#042C89] text-[12.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                        >
                          <span>View Offer</span>
                          <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/bookings')}
                className="px-6 py-2.5 rounded-full bg-[#042C89] text-white text-[13px] font-bold cursor-pointer"
              >
                Go to My Bookings
              </button>
              <button
                type="button"
                onClick={() => navigate('/find-a-class')}
                className="px-6 py-2.5 rounded-full border border-[#DCE2EE] text-[13px] font-bold text-[#042C89] cursor-pointer"
              >
                Find a Class
              </button>
            </div>
          </div>
        )}

        {/* 404 INVALID LINK */}
        {!loading && offerToken && fetchResult?.httpStatus === 404 && (
          <div className="bg-white rounded-[28px] border border-[#E2E8F0] p-10 text-center max-w-lg mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={26} />
            </div>
            <h1 className="text-[20px] font-bold text-[#042C89]">Invalid offer link</h1>
            <p className="text-[13.5px] text-[#64748B]">
              {fetchResult?.message ||
                'This offer link could not be found or is no longer valid. Please contact our team for a fresh link.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="px-6 py-2.5 rounded-full bg-[#042C89] text-white text-[13px] font-bold cursor-pointer"
            >
              Go to Samba Connect
            </button>
          </div>
        )}

        {/* GENERIC LOAD ERROR FALLBACK */}
        {!loading &&
          offerToken &&
          fetchResult &&
          !fetchResult.ok &&
          fetchResult.httpStatus !== 404 &&
          fetchResult.httpStatus !== 403 &&
          !offerData && (
            <div className="bg-white rounded-[28px] border border-[#E2E8F0] p-10 text-center max-w-lg mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <AlertTriangle size={26} />
              </div>
              <h1 className="text-[20px] font-bold text-[#042C89]">Unable to load offer</h1>
              <p className="text-[13.5px] text-[#64748B]">
                {fetchResult?.message || 'Something went wrong while loading this offer.'}
              </p>
              <button
                type="button"
                onClick={loadOffer}
                className="px-6 py-2.5 rounded-full bg-[#042C89] text-white text-[13px] font-bold cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

        {/* 403 WRONG ACCOUNT */}
        {!loading && fetchResult?.httpStatus === 403 && (
          <div className="bg-white rounded-[28px] border border-[#E2E8F0] p-10 text-center max-w-lg mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Lock size={26} />
            </div>
            <h1 className="text-[20px] font-bold text-[#042C89]">
              This offer belongs to a different account
            </h1>
            <p className="text-[13.5px] text-[#64748B]">
              {fetchResult?.message ||
                'You are currently signed in with another parent account. Log out and sign in with the email or phone number this offer was sent to.'}
            </p>
            <button
              type="button"
              onClick={handleSwitchAccount}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032063] text-white text-[13px] font-bold cursor-pointer"
            >
              <LogOut size={15} />
              <span>Switch Account / Logout</span>
            </button>
          </div>
        )}

        {/* ALREADY BOOKED */}
        {!loading && offerData?.offerStatus === 'accepted' && !bookingConfirmation && (
          <div className="bg-white rounded-[28px] border border-[#E2E8F0] p-10 text-center max-w-lg mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#E8FAF2] text-[#059669] flex items-center justify-center mx-auto">
              <CheckCircle2 size={28} />
            </div>
            <h1 className="text-[20px] font-bold text-[#042C89]">Already booked!</h1>
            <p className="text-[13.5px] text-[#64748B]">
              Great news — this offer has already been accepted and paid
              {offerData?.bookingId ? ` (Booking #${offerData.bookingId})` : ''}.
            </p>
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#042C89] text-white text-[13px] font-bold cursor-pointer"
            >
              <span>View My Bookings</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}

        {/* EXPIRED OFFER */}
        {!loading &&
          offerData &&
          offerData.offerStatus !== 'accepted' &&
          !bookingConfirmation &&
          isExpiredState && (
            <div className="bg-white rounded-[28px] border border-[#E2E8F0] p-10 text-center max-w-lg mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                <Clock size={26} />
              </div>
              <h1 className="text-[20px] font-bold text-[#042C89]">Offer expired</h1>
              <p className="text-[13.5px] text-[#64748B]">
                This booking offer has passed its expiry deadline. Speak with our team and we can send you an updated link right away.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <a
                  href="tel:02072052723"
                  className="px-6 py-2.5 rounded-full bg-[#042C89] text-white text-[13px] font-bold inline-flex items-center gap-2"
                >
                  <Phone size={14} />
                  <span>Contact Samba (020 7205 2723)</span>
                </a>
                <button
                  type="button"
                  onClick={() => navigate('/bookings')}
                  className="px-6 py-2.5 rounded-full border border-[#DCE2EE] text-[13px] font-bold text-[#042C89] cursor-pointer"
                >
                  Go to Samba Connect
                </button>
              </div>
            </div>
          )}

        {/* BOOKED SCREEN (P8) */}
        {!loading && bookingConfirmation && (
          <OfferBookedView
            isBirthday={isBirthday}
            bookingConfirmation={bookingConfirmation}
            selectedPackage={selectedPackage}
            selectedSlot={selectedSlot}
            locationValue={locationValue}
            addressValue={addressValue}
            students={students}
            parents={parents}
            formatDateFriendly={formatDateFriendly}
            onGoToBookings={() => navigate('/bookings')}
          />
        )}

        {/* OFFER FLOW: HERO LANDING -> 4-STEP WIZARD -> PAYMENT MODAL */}
        {!loading &&
          offerData &&
          !bookingConfirmation &&
          !isExpiredState &&
          offerData.offerStatus !== 'accepted' &&
          offerData.canBook && (
            <>
              {/* HERO START SCREEN (matches uploaded Figma screen) */}
              {wizardStep === 'hero' && (
                <div className="space-y-4 sm:space-y-5 px-0 sm:px-5 animate-fadeIn">
                  {/* Navy banner */}
                  <div className="relative overflow-hidden -mx-4 -mt-6 sm:mx-0 sm:mt-0 rounded-none sm:rounded-[24px] bg-[#042C89] min-h-[260px] text-white px-5 py-7 sm:px-9 sm:py-8 shadow-[0_14px_34px_rgba(4,44,137,0.16)]">
                    {/* Bottom-right green corner accent curve */}
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      preserveAspectRatio="none"
                      viewBox="0 0 100 100"
                    >
                      <path d="M 74 100 Q 87 78 100 42 L 100 100 Z" fill="#00D084" />
                    </svg>

                    <div className="relative z-10 flex mt-0 sm:mt-6 flex-col lg:flex-row lg:items-center justify-between gap-6 text-center lg:text-left">
                      <div className="space-y-1.5 max-w-xl mx-auto lg:mx-0">
                        <span className="block text-[#FFDE14] text-[12px] font-bold uppercase tracking-wide">
                          {isBirthday ? 'BIRTHDAY PARTY BOOKING' : 'ONE TO ONE COACHING'}
                        </span>

                        <p className="text-[22px] sm:text-[34px] font-recline font-bold recline text-white leading-snug">
                          {primaryChildName
                            ? `${primaryChildName}’s ${isBirthday ? 'birthday party' : 'one to one'}`
                            : isBirthday
                            ? 'Your birthday party'
                            : 'Your one to one'}
                        </p>

                        <h1 className="font-gasoek font-normal text-[#FFDE14] text-[34px] sm:text-[40px] uppercase leading-none ">
                          LET&apos;S GO{primaryChildName ? `, ${primaryChildName.toUpperCase()}` : ''}!
                        </h1>
                      </div>

                      {remainingSeconds !== null && (
                        <div className="flex flex-col items-center shrink-0 w-full lg:w-auto">
                          <div className="flex items-center justify-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                            {[
                              { value: cd.totalHours, label: 'hours' },
                              { value: cd.mins, label: 'mins' },
                              { value: cd.secs, label: 'secs' },
                            ].map((box) => (
                              <div
                                key={box.label}
                                className="flex-1 max-w-[106px] sm:flex-none sm:w-[136px] h-[70px] sm:h-[96px] bg-white rounded-[14px] sm:rounded-[16px] flex flex-col items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.14)]"
                              >
                                <span className="font-gasoek text-[#042C89] text-[28px] sm:text-[40px] leading-none">
                                  {box.value}
                                </span>
                                <span className="text-[11px] sm:text-[12px] text-[#64748B] font-semibold mt-1">
                                  {box.label}
                                </span>
                              </div>
                            ))}
                          </div>
                          {validUntilText && (
                            <p className="text-[13px] sm:text-[14px] font-semibold text-[#C9D3F0] mt-3.5 text-center">
                              {validUntilText}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Two Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 py-2 sm:py-5 gap-4 sm:gap-5 items-stretch">
                    {/* Left Card: Where and when */}
                    <div className="bg-white rounded-[22px] sm:rounded-[26px] border border-[#042C89]/10 px-5 py-4 sm:px-6 sm:py-6 flex flex-col">
                      <div className="flex items-center gap-3.5 pb-4 sm:pb-5 border-b border-[#E4E9F4]">
                        <div className="w-[48px] h-[48px] sm:w-[56px] sm:h-[56px] rounded-full bg-[#F3F6FF] text-[#00A6E3] flex items-center justify-center shrink-0">
                          <Calendar size={18} />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-[12.5px] sm:text-[13px] font-bold text-[#797A88] leading-tight">
                            Where and when
                          </span>
                          <h2 className="text-[17px] sm:text-[19px] font-bold text-[#042C89] leading-snug">
                            {heroWhereAndWhen}
                          </h2>
                        </div>
                      </div>

                      <div className="pt-4 sm:pt-5 space-y-2 text-[13.5px] sm:text-[14px] text-[#34353B] font-semibold">
                        {heroAddressLine && (
                          <div className="flex items-center gap-2.5">
                            <MapPin size={14} className="text-[#00A6E3] stroke-[3] shrink-0" />
                            <span>{heroAddressLine}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2.5">
                          <Star size={14} className="text-[#00A6E3] stroke-[3] shrink-0" />
                          <span>
                            {isBirthday
                              ? `Capacity: ${capacity} children`
                              : `Focus: ${areaWorkOn || 'Tailored 1-to-1 coaching'}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right Card: Recommended package mint card */}
                    <div className="bg-[#E7FAF2] rounded-[22px] sm:rounded-[26px] px-5 py-5 sm:px-6 sm:py-6 flex items-center gap-4 sm:gap-8">
                      <div className="w-[72px] h-[72px] sm:w-[124px] sm:h-[124px] rounded-full bg-white text-[#00A6E3] flex items-center justify-center shrink-0">
                        <Star size={28} strokeWidth={1.5} className="sm:w-[30px] sm:h-[30px]" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <span className="block text-[12.5px] sm:text-[13px] font-bold text-[#067A4B]">
                          Recommended for {primaryChildName || 'you'}
                        </span>
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-gasoek text-[#042C89] text-[30px] sm:text-[40px] leading-none">
                            £{heroDisplayPrice.toFixed(2)}
                          </span>
                          <span className="text-[14px] sm:text-[15px] font-semibold text-[#797A88]">
                            {heroPriceSuffix}
                          </span>
                        </div>
                        <p className="text-[13.5px] sm:text-[14px] font-bold text-[#042C89]">
                          {selectedPackage?.packageName || selectedPackage?.name || 'Gold'} package
                          {selectedPackage?.numberOfSessions
                            ? ` · ${selectedPackage.numberOfSessions} x ${
                                selectedPackage.sessionDuration || 60
                              }-minute sessions`
                            : ''}
                        </p>
                        {selectedPackage?.packageDescription ? (
                          <p className="text-[12.5px] sm:text-[13px] text-[#34353B] leading-snug">
                            {stripHtmlText(selectedPackage.packageDescription)}
                          </p>
                        ) : (
                          offerData.offer?.notes && (
                            <p className="text-[12.5px] sm:text-[13px] text-[#067A4B] leading-snug">
                              {offerData.offer.notes}
                            </p>
                          )
                        )}
                        {heroDiscountText && (
                          <p className="text-[12.5px] sm:text-[13px] font-semibold text-[#059669]">
                            {heroDiscountText}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom CTA Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-center pt-1 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => setWizardStep('details')}
                      className="w-full h-[56px] sm:h-[62px] rounded-full bg-[#0DD180] hover:bg-[#00bc77] text-[#042C89] font-bold text-[16px] sm:text-[17px] inline-flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                    >
                      <span>Start booking</span>
                      <ArrowRight size={16} className="text-[#042C89] stroke-[3]" />
                    </button>

                    <a
                      href="https://wa.me/447400000000?text=Hi%2C%20I%20would%20like%20to%20adjust%20my%20Samba%20offer"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block md:pl-1 text-center md:text-left group"
                    >
                      <span className="md:hidden text-[14px] font-bold text-[#00A6E3] group-hover:underline">
                        Not right? WhatsApp us
                      </span>
                      <span className="hidden md:block text-[15px] font-bold text-[#00A6E3] group-hover:underline">
                        Not right for you?
                      </span>
                      <span className="hidden md:block text-[13px] text-[#64748B]">
                        WhatsApp us and we&apos;ll change the offer.
                      </span>
                    </a>
                  </div>
                </div>
              )}

              {/* WIZARD STEPS 1–4 */}
              {wizardStep !== 'hero' && (
                <div className="px-0 sm:px-5 mx-auto animate-fadeIn">
                  {/* 2-Column Step Content + Sticky Summary */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                    <div className="lg:col-span-8 space-y-5 sm:space-y-6">
                      {/* Top Back Circle + Time Estimate + Progress Bar */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={handleStepBack}
                            aria-label="Back"
                            className="w-9 h-9 rounded-full bg-white border border-[#D4DCEB] hover:border-[#042C89] flex items-center justify-center text-[#042C89] shadow-2xs transition cursor-pointer"
                          >
                            <ArrowLeft size={15} strokeWidth={2.2} />
                          </button>

                          <div className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#042C89]">
                            {wizardStep === 'check' ? (
                              <>
                                <Check size={14} strokeWidth={3} className="text-[#00D084]" />
                                <span>Last step</span>
                              </>
                            ) : (
                              <>
                                <Clock size={14} strokeWidth={2.2} className="text-[#00A6E3]" />
                                <span>{wizardStep === 'details' ? 'About 2 min' : 'About 1 min'}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="w-full h-1.5 rounded-full bg-[#DCE5F3] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#00D084] transition-all duration-300"
                            style={{ width: `${currentStepMeta.progress}%` }}
                          />
                        </div>

                        {/* Mobile Countdown Pill */}
                        {countdownText && (
                          <div className="lg:hidden pt-0.5">
                            <div className="bg-[#FDF5DC] rounded-full px-3.5 py-1.5 inline-flex items-center gap-1.5 text-[12px] font-bold text-[#9A5B00]">
                              <Clock className="w-3.5 h-3.5 text-[#92561A] shrink-0" />
                              <span>
                                {primaryChildName ? `${primaryChildName}'s offer` : 'Your offer'} · {countdownText} left
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* STEP 1: TELL US ABOUT {CHILD} */}
                      {wizardStep === 'details' && (
                        <div className="space-y-6">
                          <div className="pt-1">
                            <h1 className="text-[28px] sm:text-[36px] font-recline font-bold text-[#042C89] leading-[1.08]">
                              Tell us about
                            </h1>
                            <div className="mt-0.5">
                              <span className="relative inline-block font-gasoek font-normal text-[#00D084] text-[38px] sm:text-[44px] leading-none">
                                {primaryChildName || 'your child'}.
                                <img
                                  src="/Samba-connect-images/swoosh-underline-yellow.png"
                                  alt=""
                                  className="block w-full h-[10px] object-fill -mt-0.5 pointer-events-none select-none"
                                />
                              </span>
                            </div>
                            <p className="text-[16px] font-semibold text-[#797A88] mt-3">
                              We&apos;ve filled in what we already have.
                            </p>
                          </div>

                          {/* Child section */}
                          <div className="space-y-3">
                            <h2 className="text-[15px] font-bold text-[#042C89]">Child</h2>
                            {students.map((st, idx) => (
                              <div
                                key={st.id}
                                className={
                                  idx > 0
                                    ? 'pt-4 border-t border-[#E6EAF3] space-y-3'
                                    : 'space-y-3'
                                }
                              >
                                {students.length > 1 && (
                                  <div className="text-[16px] font-bold text-[#64748B]">
                                    Child {idx + 1}
                                  </div>
                                )}
                                <div className="grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-3 sm:gap-y-3.5">
                                  <div>
                                    <label className={labelCls}>First name</label>
                                    <input
                                      type="text"
                                      value={st.studentFirstName}
                                      onChange={(e) =>
                                        setStudents((prev) =>
                                          prev.map((item, i) =>
                                            i === idx
                                              ? { ...item, studentFirstName: e.target.value }
                                              : item
                                          )
                                        )
                                      }
                                      className={inputCls(formErrors[`s.${idx}.firstName`])}
                                    />
                                    {formErrors[`s.${idx}.firstName`] && (
                                      <p className="text-red-500 text-[11px] mt-1 font-medium">
                                        {formErrors[`s.${idx}.firstName`]}
                                      </p>
                                    )}
                                  </div>
                                  <div>
                                    <label className={labelCls}>Last name</label>
                                    <input
                                      type="text"
                                      value={st.studentLastName}
                                      onChange={(e) =>
                                        setStudents((prev) =>
                                          prev.map((item, i) =>
                                            i === idx
                                              ? { ...item, studentLastName: e.target.value }
                                              : item
                                          )
                                        )
                                      }
                                      className={inputCls(formErrors[`s.${idx}.lastName`])}
                                    />
                                    {formErrors[`s.${idx}.lastName`] && (
                                      <p className="text-red-500 text-[11px] mt-1 font-medium">
                                        {formErrors[`s.${idx}.lastName`]}
                                      </p>
                                    )}
                                  </div>
                                  <div>
                                    <label className={labelCls}>Date of birth</label>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      placeholder="DD / MM / YYYY"
                                      maxLength={14}
                                      value={st.dobText ?? isoToSpacedDmy(st.dateOfBirth)}
                                      onChange={(e) => {
                                        const formatted = formatSpacedDmyInput(e.target.value);
                                        const iso = spacedDmyToIso(formatted);
                                        const derived = iso ? calcAgeFromDob(iso) : '';
                                        setStudents((prev) =>
                                          prev.map((item, i) =>
                                            i === idx
                                              ? {
                                                  ...item,
                                                  dobText: formatted,
                                                  dateOfBirth: iso,
                                                  age: derived || item.age,
                                                }
                                              : item
                                          )
                                        );
                                      }}
                                      className={inputCls(formErrors[`s.${idx}.dob`])}
                                    />
                                    {formErrors[`s.${idx}.dob`] && (
                                      <p className="text-red-500 text-[11px] mt-1 font-medium">
                                        {formErrors[`s.${idx}.dob`]}
                                      </p>
                                    )}
                                  </div>
                                  <div>
                                    <label className={labelCls}>Gender</label>
                                    <select
                                      value={st.gender}
                                      onChange={(e) =>
                                        setStudents((prev) =>
                                          prev.map((item, i) =>
                                            i === idx
                                              ? { ...item, gender: e.target.value }
                                              : item
                                          )
                                        )
                                      }
                                      className={`${inputCls(formErrors[`s.${idx}.gender`])} appearance-none`}
                                    >
                                      <option value="">Select gender</option>
                                      {st.gender && !GENDERS.includes(st.gender) && (
                                        <option value={st.gender}>{st.gender}</option>
                                      )}
                                      {GENDERS.map((g) => (
                                        <option key={g} value={g}>
                                          {g}
                                        </option>
                                      ))}
                                    </select>
                                    {formErrors[`s.${idx}.gender`] && (
                                      <p className="text-red-500 text-[11px] mt-1 font-medium">
                                        {formErrors[`s.${idx}.gender`]}
                                      </p>
                                    )}
                                  </div>
                                  <div className="col-span-2">
                                    <label className={labelCls}>Medical information</label>
                                    <input
                                      type="text"
                                      value={st.medicalInfo}
                                      onChange={(e) =>
                                        setStudents((prev) =>
                                          prev.map((item, i) =>
                                            i === idx
                                              ? { ...item, medicalInfo: e.target.value }
                                              : item
                                          )
                                        )
                                      }
                                      placeholder="None"
                                      className={inputCls(false)}
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* You section */}
                          <div className="space-y-3 pt-1">
                            <h2 className="text-[16px] font-bold text-[#042C89]">You</h2>
                            {parents.slice(0, 1).map((p, idx) => (
                              <div
                                key={p.id}
                                className="grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-3 sm:gap-y-3.5"
                              >
                                <div>
                                  <label className={labelCls}>First name</label>
                                  <input
                                    type="text"
                                    value={p.parentFirstName}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setParents((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, parentFirstName: val } : item
                                        )
                                      );
                                      setPayment((prev) => ({ ...prev, firstName: val }));
                                    }}
                                    className={inputCls(formErrors[`p.${idx}.firstName`])}
                                  />
                                  {formErrors[`p.${idx}.firstName`] && (
                                    <p className="text-red-500 text-[11px] mt-1 font-medium">
                                      {formErrors[`p.${idx}.firstName`]}
                                    </p>
                                  )}
                                </div>
                                <div>
                                  <label className={labelCls}>Last name</label>
                                  <input
                                    type="text"
                                    value={p.parentLastName}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setParents((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, parentLastName: val } : item
                                        )
                                      );
                                      setPayment((prev) => ({ ...prev, lastName: val }));
                                    }}
                                    className={inputCls(formErrors[`p.${idx}.lastName`])}
                                  />
                                  {formErrors[`p.${idx}.lastName`] && (
                                    <p className="text-red-500 text-[11px] mt-1 font-medium">
                                      {formErrors[`p.${idx}.lastName`]}
                                    </p>
                                  )}
                                </div>
                                <div>
                                  <label className={labelCls}>Mobile</label>
                                  <input
                                    type="tel"
                                    value={p.phoneNumber}
                                    onChange={(e) =>
                                      setParents((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, phoneNumber: e.target.value } : item
                                        )
                                      )
                                    }
                                    placeholder="07700 900123"
                                    className={inputCls(formErrors[`p.${idx}.phone`])}
                                  />
                                  {formErrors[`p.${idx}.phone`] && (
                                    <p className="text-red-500 text-[11px] mt-1 font-medium">
                                      {formErrors[`p.${idx}.phone`]}
                                    </p>
                                  )}
                                </div>
                                <div>
                                  <label className={labelCls}>
                                    Relation to {primaryChildName || 'your child'}
                                  </label>
                                  <select
                                    value={p.relationChild}
                                    onChange={(e) =>
                                      setParents((prev) =>
                                        prev.map((item, i) =>
                                          i === idx
                                            ? { ...item, relationChild: e.target.value }
                                            : item
                                        )
                                      )
                                    }
                                    className={`${inputCls(false)} appearance-none`}
                                  >
                                    {!RELATIONS.includes(p.relationChild) && p.relationChild && (
                                      <option value={p.relationChild}>{p.relationChild}</option>
                                    )}
                                    {RELATIONS.map((r) => (
                                      <option key={r} value={r}>
                                        {r}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="col-span-2">
                                  <label className={labelCls}>Home address</label>
                                  <input
                                    type="text"
                                    value={homeAddress}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setHomeAddress(val);
                                      setPayment((prev) => ({ ...prev, billingAddress: val }));
                                    }}
                                    placeholder="12 Lots Road, London SW10 0AB"
                                    className={inputCls(false)}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* STEP 2: PACKAGE (GOLD / SILVER) */}
                      {wizardStep === 'package' && (
                        <div className="space-y-6">
                          <div className="pt-1">
                            <h1 className="text-[28px] sm:text-[36px] font-recline font-bold text-[#042C89] leading-[1.08]">
                              Pick {primaryChildName ? `${primaryChildName}'s` : 'your'}
                            </h1>
                            <div className="mt-0.5">
                              <span className="relative inline-block font-gasoek font-normal text-[#00D084] text-[38px] sm:text-[44px] leading-none">
                                package.
                                <img
                                  src="/Samba-connect-images/swoosh-underline-yellow.png"
                                  alt=""
                                  className="block w-full h-[10px] object-fill -mt-0.5 pointer-events-none select-none"
                                />
                              </span>
                            </div>
                            <p className="text-[16px] font-semibold text-[#797A88] mt-3">
                              We recommend{' '}
                              {(
                                packageOptions.find((p) => p.isRecommended) ||
                                packageOptions[0]
                              )?.packageName ||
                                (
                                  packageOptions.find((p) => p.isRecommended) ||
                                  packageOptions[0]
                                )?.name ||
                                'Gold'}
                              . You can switch.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                            {packageOptions.map((pkg) => {
                              const pkgId = pkg.packageId ?? pkg.id;
                              const active =
                                String(pkgId) ===
                                String(selectedPackage?.packageId ?? selectedPackage?.id);
                              const displayPrice = Number(
                                pkg.pricePerSession ??
                                  pkg.finalAmount ??
                                  pkg.baseAmount ??
                                  pkg.price ??
                                  0
                              );
                              const priceSuffix = pkg.pricePerSession ? '/session' : '/package';
                              const features = parsePkgFeatures(pkg);

                              return (
                                <button
                                  key={pkgId}
                                  type="button"
                                  onClick={() => setSelectedPackageId(pkgId)}
                                  className={`relative text-left rounded-[20px] p-5 sm:p-6 transition-all cursor-pointer flex flex-col justify-start ${
                                    active
                                      ? 'bg-[#EDF7FD] border-2 border-[#042C89] shadow-xs'
                                      : 'bg-white border-[1.5px] border-[#C9D3F0] hover:border-[#042C89]/50'
                                  }`}
                                >
                                  {pkg.isRecommended && (
                                    <span className="absolute -top-3 left-5 px-3 py-1 rounded-full bg-[#FFE600] text-[#042C89] text-[10px] font-bold uppercase tracking-wider shadow-2xs">
                                      RECOMMENDED{primaryChildName ? ` FOR ${primaryChildName.toUpperCase()}` : ''}
                                    </span>
                                  )}

                                  <div className="flex items-start justify-between gap-2 w-full">
                                    <div>
                                      <span className="block text-[20px] font-bold text-[#042C89] leading-snug">
                                        {pkg.packageName || pkg.name}
                                      </span>
                                      <span className="block text-[13px] font-semibold text-[#797A88] mt-0.5">
                                        {pkg.numberOfSessions
                                          ? `${pkg.numberOfSessions} sessions · ${pkg.sessionDuration || 60} minutes`
                                          : pkg.coachesRequired
                                          ? `${pkg.coachesRequired} coaches included`
                                          : 'All-inclusive package'}
                                      </span>
                                    </div>

                                    {/* Mobile: price on top-right */}
                                    <div className="flex sm:hidden items-baseline gap-1 shrink-0">
                                      <span className="font-gasoek font-normal text-[#042C89] text-[28px] leading-none">
                                        £{displayPrice.toFixed(2)}
                                      </span>
                                    </div>

                                    {/* Desktop: check circle on top-right */}
                                    <span
                                      className={`hidden sm:flex w-6 h-6 rounded-full items-center justify-center shrink-0 mt-0.5 ${
                                        active
                                          ? 'bg-[#042C89] text-white'
                                          : 'border border-[#CBD5E1] bg-white'
                                      }`}
                                    >
                                      {active && <Check size={13} strokeWidth={3} />}
                                    </span>
                                  </div>

                                  {/* Desktop: price row */}
                                  <div className="hidden sm:flex items-baseline gap-1.5 mt-4">
                                    <span className="font-gasoek font-normal text-[#042C89] text-[30px] sm:text-[36px] leading-none">
                                      £{displayPrice.toFixed(2)}
                                    </span>
                                    <span className="text-[13px] font-semibold text-[#797A88]">
                                      {priceSuffix}
                                    </span>
                                  </div>

                                  {features.length > 0 && (
                                    <ul className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-[#DCE6F3] space-y-2 w-full">
                                      {features.map((feat, fIdx) => (
                                        <li
                                          key={fIdx}
                                          className="flex items-start gap-2 text-[13.5px] sm:text-[14px] font-semibold text-[#34353B]"
                                        >
                                          <Check
                                            size={14}
                                            strokeWidth={3}
                                            className="text-[#00D084] shrink-0 mt-0.5"
                                          />
                                          <span>{feat}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}

                                  {/* Mobile: check circle on bottom-right */}
                                  <div className="flex sm:hidden justify-end w-full mt-3">
                                    <span
                                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                                        active
                                          ? 'bg-[#042C89] text-white'
                                          : 'border border-[#CBD5E1] bg-white'
                                      }`}
                                    >
                                      {active && <Check size={13} strokeWidth={3} />}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          {(discountCode || selectedPackage?.discountAmount > 0) && (
                            <div className="rounded-[14px] bg-[#E8FAF2] px-4 py-3 flex items-center gap-2.5 text-[13.5px] sm:text-[16px] font-semibold sm:font-normal text-[#067A4B]">
                              <span className="w-5 h-5 rounded-full bg-[#067A4B] text-white flex items-center justify-center shrink-0">
                                <Check size={11} strokeWidth={3} />
                              </span>
                              <span>
                                {discountCode
                                  ? `${discountCode} is already applied: ${
                                      heroDiscountPercent
                                        ? `${heroDiscountPercent}% off your sessions.`
                                        : selectedPackage?.discountAmount > 0
                                        ? `£${Number(selectedPackage.discountAmount).toFixed(2)} off your sessions.`
                                        : 'discount included.'
                                    }`
                                  : `Offer discount applied: £${Number(
                                      selectedPackage.discountAmount
                                    ).toFixed(2)} off your sessions.`}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* STEP 3: WHEN SUITS YOU? */}
                      {wizardStep === 'schedule' && (
                        <div className="space-y-6">
                          <div className="pt-1">
                            <h1 className="text-[28px] sm:text-[36px] font-recline font-bold text-[#042C89] leading-[1.08]">
                              When suits
                            </h1>
                            <div className="mt-0.5">
                              <span className="relative inline-block font-gasoek font-normal text-[#00D084] text-[38px] sm:text-[44px] leading-none">
                                you?
                                <img
                                  src="/Samba-connect-images/swoosh-underline-yellow.png"
                                  alt=""
                                  className="block w-full h-[10px] object-fill -mt-0.5 pointer-events-none select-none"
                                />
                              </span>
                            </div>
                            <p className="text-[16px] font-semibold text-[#64748B] mt-3">
                              {isBirthday
                                ? `Dates available for ${primaryChildName || 'you'}.`
                                : `Times available for ${primaryChildName || 'you'}.`}
                            </p>
                          </div>

                          <div className="space-y-3">
                            <h2 className="text-[15px] font-bold text-[#042C89]">
                              Available times
                            </h2>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              {slotsList.map((slot, idx) => {
                                const active =
                                  selectedSlot?.date === slot.date &&
                                  selectedSlot?.time === slot.time;
                                const dt = slot.date ? new Date(slot.date) : null;
                                const validDt = dt && !Number.isNaN(dt.getTime());
                                const dayAbbr = validDt
                                  ? dt.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase()
                                  : 'DAY';
                                const dayNum = validDt ? String(dt.getDate()) : '--';
                                const monthAbbr = validDt
                                  ? dt.toLocaleDateString('en-GB', { month: 'short' })
                                  : '';

                                return (
                                  <button
                                    key={`${slot.date}-${slot.time}-${idx}`}
                                    type="button"
                                    onClick={() => setSelectedSlot(slot)}
                                    className={`rounded-[18px] py-4 px-3 flex flex-col items-center justify-center text-center transition cursor-pointer ${
                                      active
                                        ? 'bg-[#042C89] text-white shadow-md'
                                        : 'bg-white border border-[#D4DCEB] hover:border-[#042C89]/50'
                                    }`}
                                  >
                                    <span
                                      className={`text-[12px] font-bold uppercase tracking-wider ${
                                        active ? 'text-white' : 'text-[#042C89]'
                                      }`}
                                    >
                                      {dayAbbr}
                                    </span>
                                    <span
                                      className={`font-gasoek font-normal text-[30px] sm:text-[34px] leading-none my-1 ${
                                        active ? 'text-[#FFDE14]' : 'text-[#042C89]'
                                      }`}
                                    >
                                      {dayNum}
                                    </span>
                                    <span
                                      className={`text-[12px] font-bold ${
                                        active ? 'text-white' : 'text-[#042C89]'
                                      }`}
                                    >
                                      {monthAbbr}
                                    </span>
                                    <span
                                      className={`text-[13px] font-bold mt-1.5 ${
                                        active ? 'text-[#FFDE14]' : 'text-[#00A6E3]'
                                      }`}
                                    >
                                      {slot.time}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {!isBirthday && weeklySchedulePreview.length > 0 && (
                            <div className="bg-white rounded-[20px] border border-[#042C89]/10 p-6 space-y-3.5">
                              <h3 className="text-[16px] font-bold text-[#042C89]">
                                Your {weeklySchedulePreview.length} sessions
                              </h3>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {weeklySchedulePreview.map((s, idx) => (
                                  <div key={idx} className="space-y-0.5">
                                    <div className="text-[14px] font-bold text-[#042C89]">
                                      {formatSessionShortDate(s.sessionDate || s.date)}
                                    </div>
                                    <div className="text-[13px] font-normal text-[#797A88]">
                                      {s.sessionTime || s.time || selectedSlot?.time}
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <p className="text-[12px] text-[#797A88] pt-0.5">
                                Same time each week. Your coach can move a session later.
                              </p>
                            </div>
                          )}

                          <div>
                            <a
                              href="tel:02072052723"
                              className="inline-flex items-center font-semibold text-[14px] sm:text-[16px] text-[#00A6E3] hover:underline transition"
                            >
                              None of these work? Call us for other times
                            </a>
                          </div>
                        </div>
                      )}

                      {/* STEP 4: CHECK AND PAY */}
                      {wizardStep === 'check' && (
                        <div className="space-y-5">
                          <div className="pt-1">
                            <h1 className="text-[28px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-[1.08]">
                              Check and
                            </h1>
                            <div className="mt-0.5">
                              <span className="relative inline-block font-gasoek font-normal text-[#00D084] text-[38px] sm:text-[46px] leading-none">
                                pay.
                                <img
                                  src="/Samba-connect-images/swoosh-underline-yellow.png"
                                  alt=""
                                  className="block w-full h-[10px] object-fill -mt-0.5 pointer-events-none select-none"
                                />
                              </span>
                            </div>
                          </div>

                          {/* Mobile-only Compact Navy Summary Card */}
                          <div className="lg:hidden bg-[#042C89] rounded-[18px] p-4 text-white space-y-1.5 shadow-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#FFDE14] text-[10.5px] font-bold uppercase tracking-wider truncate">
                                {primaryChildName ? `${primaryChildName.toUpperCase()} · ` : ''}
                                {(selectedPackage?.packageName || selectedPackage?.name || 'OFFER').toUpperCase()}{' '}
                                {isBirthday ? 'BIRTHDAY PARTY' : 'ONE TO ONE'}
                              </span>
                              <button
                                type="button"
                                onClick={() => setWizardStep('package')}
                                className="text-[12.5px] font-bold text-white/95 hover:underline shrink-0 cursor-pointer"
                              >
                                Edit
                              </button>
                            </div>
                            <div className="text-[17px] font-bold text-white leading-snug">
                              {heroWhereAndWhen}
                            </div>
                            {selectedSlot && (
                              <div className="flex items-center gap-1.5 text-[12.5px] text-[#C9D3F0]">
                                <Calendar size={13} className="shrink-0" />
                                <span>
                                  {formatSessionShortDate(selectedSlot.date)}
                                  {selectedSlot.time ? `, ${selectedSlot.time}` : ''}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* To pay today card */}
                          <div className="bg-white rounded-[20px] border border-[#E6EAF3] p-5 sm:p-6 space-y-3 shadow-2xs">
                            <h2 className="text-[16px] font-bold text-[#042C89]">To pay today</h2>

                            <div className="space-y-2.5 text-[14px]">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-[#4B5470] font-medium">
                                  {selectedPackage?.packageName || selectedPackage?.name || 'Offer'} package
                                  {selectedPackage?.numberOfSessions && selectedPackage?.pricePerSession
                                    ? ` (${selectedPackage.numberOfSessions} × £${Number(
                                        selectedPackage.pricePerSession
                                      ).toFixed(2)})`
                                    : ''}
                                </span>
                                <span className="font-bold text-[#042C89]">
                                  £{Number(
                                    selectedPackage?.baseAmount ??
                                      selectedPackage?.price ??
                                      finalPayAmount
                                  ).toFixed(2)}
                                </span>
                              </div>

                              {Number(selectedPackage?.discountAmount || 0) > 0 && (
                                <div className="flex items-center justify-between gap-3">
                                  <span className="text-[#64748B] font-medium">
                                    Discount{discountCode ? ` · ${discountCode}` : ''}
                                  </span>
                                  <span className="font-bold text-[#059669]">
                                    -£{Number(selectedPackage.discountAmount).toFixed(2)}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="border-t border-[#F1F5F9] pt-3 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-[18px] font-extrabold text-[#042C89]">
                                  Total today
                                </span>
                                <span className="text-[18px] font-extrabold text-[#042C89]">
                                  £{finalPayAmount.toFixed(2)}
                                </span>
                              </div>
                              <p className="text-[12px] text-[#94A3B8]">
                                {isBirthday
                                  ? 'One payment. No Direct Debit.'
                                  : 'One payment. No Direct Debit for one to ones.'}
                              </p>
                            </div>
                          </div>

                          {/* Good to know card */}
                          <div className="bg-white rounded-[20px] border border-[#E6EAF3] p-5 sm:p-6 space-y-3 shadow-2xs">
                            <h2 className="text-[16px] font-bold text-[#042C89]">Good to know</h2>

                            <div className="grid grid-cols-[100px_1fr] sm:grid-cols-[115px_1fr] gap-y-2.5 text-[13.5px] sm:text-[14px]">
                              <span className="font-bold text-[#042C89]">Payment</span>
                              <span className="text-[#64748B]">Non-refundable once booked</span>

                              <span className="font-bold text-[#042C89]">Changes</span>
                              <span className="text-[#64748B]">
                                {isBirthday
                                  ? 'Contact our team for changes'
                                  : 'Move a session with your coach'}
                              </span>

                              <span className="font-bold text-[#042C89]">Coach details</span>
                              <span className="text-[#64748B]">Sent as soon as you&apos;ve paid</span>
                            </div>
                          </div>

                          <label className="flex items-center gap-2.5 text-[14px] text-[#475569] font-medium cursor-pointer pt-1">
                            <input
                              type="checkbox"
                              checked={agreedToTerms}
                              onChange={(e) => setAgreedToTerms(e.target.checked)}
                              className="w-4 h-4 rounded accent-[#0DD180] cursor-pointer"
                            />
                            <span>
                              I agree to the{' '}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setIsTermsOpen(true);
                                }}
                                className="text-[#00A6E3] font-bold underline hover:text-[#042C89] cursor-pointer"
                              >
                                {isBirthday
                                  ? 'birthday party Terms and Conditions'
                                  : 'one to one Terms and Conditions'}
                              </button>
                            </span>
                          </label>
                          {formErrors.terms && (
                            <p className="text-red-500 text-[12px] font-semibold">
                              {formErrors.terms}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Wizard Navigation Action Row */}
                      <div className="border-t border-[#E6EAF3] pt-5 mt-2 flex items-start justify-between gap-4">
                        <button
                          type="button"
                          onClick={handleStepBack}
                          className="hidden sm:inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#042C89] hover:text-[#00A6E3] transition cursor-pointer h-[50px]"
                        >
                          <ArrowLeft size={14} strokeWidth={2.5} />
                          <span>Back</span>
                        </button>

                        {wizardStep !== 'check' ? (
                          <button
                            type="button"
                            onClick={handleStepContinue}
                            className="w-full sm:w-auto px-10 sm:px-14 h-[54px] sm:h-[50px] rounded-full bg-[#042C89] hover:bg-[#032063] text-white text-[15px] sm:text-[14.5px] font-bold inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                          >
                            <span>Continue</span>
                            <ArrowRight size={15} strokeWidth={2.5} />
                          </button>
                        ) : (
                          <div className="w-full sm:w-auto flex flex-col items-center">
                            <button
                              type="button"
                              onClick={handleOpenPaymentModal}
                              className="w-full sm:w-auto px-8 sm:px-10 h-[54px] sm:h-[50px] rounded-full bg-[#0DD180] hover:bg-[#0bbb71] text-[#042C89] text-[15px] sm:text-[14.5px] font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                            >
                              <span>Pay £{finalPayAmount.toFixed(2)} by card</span>
                              <ArrowRight size={15} strokeWidth={2.5} />
                            </button>
                            <span className="text-[11px] text-[#94A3B8] mt-1.5">
                              Secure card payment by Stripe
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* RIGHT STICKY SIDEBAR */}
                    <div className="hidden lg:block lg:col-span-4">
                      <OfferSummarySidebar
                        isBirthday={isBirthday}
                        selectedPackage={selectedPackage}
                        selectedSlot={selectedSlot}
                        locationValue={locationValue}
                        capacity={capacity}
                        discountCode={discountCode}
                        discountPercent={heroDiscountPercent}
                        countdownLabel={countdownText}
                        primaryChildName={primaryChildName}
                        areaWorkOn={areaWorkOn}
                        wizardStep={wizardStep}
                        hasVisitedSchedule={hasVisitedSchedule}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* PAYMENT MODAL */}
              <OfferPaymentModal
                isOpen={isPaymentModalOpen}
                onClose={() => !submittingBooking && setIsPaymentModalOpen(false)}
                amount={finalPayAmount}
                packageName={selectedPackage?.packageName || selectedPackage?.name || ''}
                sessionsCount={selectedPackage?.numberOfSessions || 0}
                isBirthday={isBirthday}
                payment={payment}
                setPayment={setPayment}
                modalError={paymentModalError}
                submitting={submittingBooking}
                onSubmit={handleSubmitBooking}
                formatCardNumber={formatCardNumber}
                formatExpiryMmYy={formatExpiryMmYy}
              />

              {/* TERMS & CONDITIONS MODAL */}
              <LegalDocumentModal
                isOpen={isTermsOpen}
                slug="terms-and-conditions"
                onClose={() => setIsTermsOpen(false)}
                onAgree={() => setAgreedToTerms(true)}
              />
            </>
          )}
      </div>
    </div>
  );
}