import { formatInternationalPhone } from '../../utils/phoneHelper';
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

import { VENUES_DATA } from '../data/findAClassData.js';

export const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'https://api.grabbite.com';

export const API_URL = `${BASE_URL}api/open/find-class`;

let cachedRawVenues = {};
let cachedDynamicVenues = {};
let fetchPromise = null;

/**
 * Fetch dynamic venues list:
 * GET /api/parent/find-class?postal_code=:postal_code (with Authorization: Bearer <token>)
 * Fallback: /api/open/find-class
 * @param {string|boolean} arg1 - postalCode string OR forceRefresh boolean
 * @param {boolean} arg2 - forceRefresh boolean if arg1 was postalCode
 * @returns {Promise<Array>} List of raw venue objects
 */
export async function fetchVenues(arg1 = false, arg2 = false) {
  let postalCode = '';
  let forceRefresh = false;

  if (typeof arg1 === 'boolean') {
    forceRefresh = arg1;
  } else if (typeof arg1 === 'string') {
    postalCode = arg1.trim();
    forceRefresh = Boolean(arg2);
  }

  const cacheKey = postalCode ? `postal_${postalCode.toLowerCase().replace(/\s+/g, '')}` : 'all';
  if (cachedRawVenues && cachedRawVenues[cacheKey] && !forceRefresh) {
    return cachedRawVenues[cacheKey];
  }


  fetchPromise = (async () => {
    try {
      const requestOptions = {
        method: 'GET',
        redirect: 'follow'
      };

      const response = await fetch(API_URL, requestOptions);
      if (!response.ok) {
        throw new Error(`Failed to fetch venues: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      const venues = Array.isArray(result?.data) ? result.data : [];
      cachedRawVenues = venues;
      return venues;
    } catch (error) {
      console.error('Error fetching dynamic venues from', API_URL, error);
      throw error;
    } finally {
      fetchPromise = null;
    }
  })();

  return fetchPromise;
}

/**
 * Fetch a single class and its venue details by classId: /api/open/find-class/:id
 * e.g. GET https://api.grabbite.com/api/open/find-class/115 (or classId)
 * @param {string|number} classId
 * @returns {Promise<Object|null>}
 */
export async function fetchClassById(classId) {
  if (!classId) return null;

  try {
    const requestOptions = {
      method: 'GET',
      redirect: 'follow'
    };

    const url = `${BASE_URL}api/open/find-class/${classId}`;
    const response = await fetch(url, requestOptions);

    if (!response.ok) {
      throw new Error(`Failed to fetch class ${classId}: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    return result?.data || null;
  } catch (error) {
    console.error(`Error fetching class by ID (${classId}) from ${BASE_URL}:`, error);
    throw error;
  }
}

/**
 * Transform an API venue from /api/open/find-class into the rich format
 * expected by FindAClass UI components (VenueCardList, VenueCardCompact, Modals, Map).
 * @param {Object} raw - Raw venue from API
 * @returns {Object} Transformed venue object
 */
export function transformApiVenue(raw) {
  if (!raw) return null;

  const rawId = raw.venueId != null ? raw.venueId : raw.id;
  const venueIdStr = String(rawId || 'venue');

  // Format clean venue name
  const formattedName = raw.venueName
    ? raw.venueName
        .split(' ')
        .map((w) => (w.length > 0 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''))
        .join(' ')
    : raw.name || '-';

  // Process classes & days
  const scheduleClasses = [];
  let primaryDay = '-';

  if (raw.classes && typeof raw.classes === 'object') {
    const dayKeys = Object.keys(raw.classes);
    if (dayKeys.length > 0) {
      primaryDay = dayKeys[0].charAt(0).toUpperCase() + dayKeys[0].slice(1);
    }

    dayKeys.forEach((dayKey) => {
      const capDay = dayKey.charAt(0).toUpperCase() + dayKey.slice(1);
      const dayClasses = Array.isArray(raw.classes[dayKey]) ? raw.classes[dayKey] : [];

      dayClasses.forEach((c) => {
        const cap = Number(c.capacity) || 0;
        const total = Number(c.totalCapacity) || 20;
        const spotsLeft = Math.max(0, total - cap);

        let statusType = 'available';
        let statusText = 'Spaces available';
        if (spotsLeft === 0) {
          statusType = 'full';
          statusText = 'Full';
        } else if (spotsLeft <= 5) {
          statusType = 'few_left';
          statusText = `Only ${spotsLeft} place${spotsLeft === 1 ? '' : 's'} left`;
        }

        // Determine age group id: '4-5' | '6-7' | '8-9' | '10-12'
        const nameLower = (c.className || '').toLowerCase();
        let ageId = '4-5';
        if (nameLower.includes('4') || nameLower.includes('5')) ageId = '4-5';
        else if (nameLower.includes('6') || nameLower.includes('7')) ageId = '6-7';
        else if (nameLower.includes('8') || nameLower.includes('9')) ageId = '8-9';
        else if (nameLower.includes('10') || nameLower.includes('11') || nameLower.includes('12')) ageId = '10-12';

        scheduleClasses.push({
          id: String(c.classId || `${venueIdStr}-${dayKey}-${scheduleClasses.length}`),
          classId: c.classId,
          time: c.time || '-',
          timeShort: `${capDay} ${c.time || ''}`.trim(),
          day: capDay,
          ageId,
          ageGroup: c.className ? `${c.className} · ${c.level || 'Beginner'}` : (c.level || '-'),
          ageSimple: c.className || '-',
          level: c.level || '-',
          capacity: cap,
          totalCapacity: total,
          spacesLeft: spotsLeft,
          statusType,
          statusText,
          allowFreeTrial: c.allowFreeTrial === true,
          canBookTrial: c.allowFreeTrial === true,
          canBookMembership: true,
          rawClass: c
        });
      });
    });
  }

  // Pricing structure for PricesModal (for 1, 2, 3 children)
  const pricing = {};
  const paymentGroup = raw.paymentGroups?.[0] || null;
  const plans = paymentGroup?.paymentPlans || [];
  [1, 2, 3].forEach((studentCount) => {
    const p12 = plans.find((p) => p.students === studentCount && p.duration === 12);
    const p6 = plans.find((p) => p.students === studentCount && p.duration === 6);
    const p1 = plans.find((p) => p.students === studentCount && p.duration === 1);

    // 12-Month Calculations
    const m12PerChild =
      p12 && p12.price != null
        ? (Number(p12.price) / 12 / studentCount).toFixed(2)
        : '-';
    const m12TotalMonthly =
      p12 && p12.price != null
        ? (Number(p12.price) / 12).toFixed(2)
        : '-';
    const m12TotalPrice = p12 && p12.price != null ? Number(p12.price) : null;

    // 6-Month Calculations
    const m6PerChild =
      p6 && p6.price != null
        ? (Number(p6.price) / 6 / studentCount).toFixed(2)
        : '-';
    const m6TotalMonthly =
      p6 && p6.price != null
        ? (Number(p6.price) / 6).toFixed(2)
        : '-';
    const m6TotalPrice = p6 && p6.price != null ? Number(p6.price) : null;

    // 1-Month Calculations
    const m1TotalPrice = p1 && p1.price != null ? Number(p1.price) : null;
    const m1PerChild =
      p1 && p1.price != null
        ? (Number(p1.price) / studentCount).toFixed(2)
        : '-';

    // Savings compared to rolling 1-month plan over 12 months
    const saveVal =
      m1TotalPrice != null && m12TotalPrice != null
        ? Math.round(m1TotalPrice * 12 - m12TotalPrice)
        : null;

    pricing[studentCount] = {
      m12: m12PerChild,
      m12PerChild,
      m12TotalMonthly,
      m12TotalPrice,
      m6: m6PerChild,
      m6PerChild,
      m6TotalMonthly,
      m6TotalPrice,
      m1TotalPrice,
      m1PerChild,
      save: saveVal != null && saveVal > 0 ? saveVal : null,
      plans: { p12, p6, p1 }
    };
  });

  // Starter pack from API
  const starterPackItem = raw.starterPacks?.[0];
  const regularPrice = starterPackItem?.price != null ? Number(starterPackItem.price) : 89.99;
  const offerPrice = starterPackItem?.offerPrice != null ? Number(starterPackItem.offerPrice) : 49.99;
  const starterPack = starterPackItem
    ? {
        id: starterPackItem.id,
        title: starterPackItem.title || 'Starter Pack',
        price: regularPrice.toFixed(2),
        was: regularPrice.toFixed(2),
        now: offerPrice.toFixed(2),
        description: starterPackItem.description || '-',
        paymentRouting: starterPackItem.paymentRouting || '-',
        items: Array.isArray(starterPackItem.items) ? starterPackItem.items : []
      }
    : null;

  // Term dates from API
  const terms = Array.isArray(raw.terms)
    ? raw.terms.map((t) => ({
        id: String(t.id != null ? t.id : (t.name || 'term').toLowerCase()),
        name: t.name ? (t.name.toLowerCase().includes('term') ? t.name : `${t.name} term`) : '-',
        day: t.day ? t.day.charAt(0).toUpperCase() + t.day.slice(1) : primaryDay,
        startDate: t.startDate || null,
        endDate: t.endDate || null,
        start: t.startDate || null,
        end: t.endDate || null,
        exclusionDates: Array.isArray(t.exclusionDates) ? t.exclusionDates : [],
        totalSessions: t.totalSessions != null ? t.totalSessions : (t.sessionsMap?.length || 0),
        sessionsMap: Array.isArray(t.sessionsMap) ? t.sessionsMap : []
      }))
    : [];

  // Parking info
  const parkingInfo = {
    hasParking: Boolean(raw.hasParking),
    parkingNote: raw.parkingNote || '',
    isCongested: Boolean(raw.isCongested)
  };

  const distMiles = typeof raw.distanceMiles === 'number' ? raw.distanceMiles : null;
  const distDisplay = distMiles != null ? `${distMiles.toLocaleString()} mi` : '-';

  return {
    id: venueIdStr,
    venueId: rawId,
    name: formattedName,
    venueName: raw.venueName || formattedName,
    area: raw.area || '-',
    address: raw.address || '-',
    postcode: raw.postal_code || raw.postcode || '-',
    postal_code: raw.postal_code || raw.postcode || '-',
    lat: Number(raw.latitude) || null,
    lng: Number(raw.longitude) || null,
    facility: raw.facility || '-',
    parkingNote: raw.parkingNote || '',
    hasParking: Boolean(raw.hasParking),
    isCongested: Boolean(raw.isCongested),
    distanceMiles: distMiles,
    distanceDisplay: distDisplay,
    mapDistanceDisplay: distDisplay,
    parkingInfo,
    schedule: {
      day: primaryDay,
      classes: scheduleClasses
    },
    pricing,
    starterPack,
    starterPacks: raw.starterPacks || [],
    terms,
    termGroups: raw.termGroups || [],
    paymentGroups: raw.paymentGroups || [],
    raw
  };
}

/**
 * Fetch dynamic venues and transform them into FindAClass UI format
 * @param {boolean} forceRefresh
 * @returns {Promise<Array>} List of transformed venues
 */
export async function fetchDynamicVenues(arg1 = false, arg2 = false) {
  let postalCode = '';
  let forceRefresh = false;

  if (typeof arg1 === 'boolean') {
    forceRefresh = arg1;
  } else if (typeof arg1 === 'string') {
    postalCode = arg1.trim();
    forceRefresh = Boolean(arg2);
  }

  const cacheKey = postalCode ? `postal_${postalCode.toLowerCase().replace(/\s+/g, '')}` : 'all';
  if (cachedDynamicVenues && cachedDynamicVenues[cacheKey] && !forceRefresh) {
    return cachedDynamicVenues[cacheKey];
  }

  try {
    const rawVenues = await fetchVenues(postalCode || false, forceRefresh);
    if (Array.isArray(rawVenues) && rawVenues.length > 0) {
      const transformed = rawVenues.map(transformApiVenue).filter(Boolean);
      if (!cachedDynamicVenues) cachedDynamicVenues = {};
      cachedDynamicVenues[cacheKey] = transformed;
      return transformed;
    }
  } catch (error) {
    console.warn('Falling back to static VENUES_DATA due to fetch error:', error);
  }

  return VENUES_DATA;
}

/**
 * Group venues by area for accordion navigation
 * @param {Array} venues - Array of venue objects
 * @returns {Array<{ name: string, count: number, venues: Array }>}
 */
export function groupVenuesByArea(venues = []) {
  const groups = {};

  venues.forEach((venue) => {
    const area = (venue.area || 'Other Locations').trim();
    if (!groups[area]) {
      groups[area] = [];
    }
    groups[area].push(venue);
  });

  return Object.entries(groups)
    .map(([name, venueList]) => ({
      name,
      count: venueList.length,
      venues: venueList
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/**
 * Search venues by keyword/postcode across venueName, area, address, postal_code
 * @param {Array} venues
 * @param {string} query
 * @returns {Array} Matching venues
 */
export function searchVenues(venues = [], query = '') {
  const q = query.trim().toLowerCase();
  if (!q) return venues;

  return venues.filter((venue) => {
    const name = (venue.venueName || venue.name || '').toLowerCase();
    const area = (venue.area || '').toLowerCase();
    const address = (venue.address || '').toLowerCase();
    const postal = (venue.postal_code || venue.postcode || '').toLowerCase();

    return (
      name.includes(q) ||
      area.includes(q) ||
      address.includes(q) ||
      postal.includes(q)
    );
  });
}

/**
 * Calculate distance between two lat/lng points using Haversine formula (in miles)
 */
export function getDistanceMiles(lat1, lon1, lat2, lon2) {
  const R = 3958.8; // Radius of Earth in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Find the closest venue to a given lat/lon
 * @param {Array} venues
 * @param {number} userLat
 * @param {number} userLng
 * @returns {Object|null} Nearest venue
 */
export function findNearestVenue(venues = [], userLat, userLng) {
  let nearest = null;
  let minDistance = Infinity;

  venues.forEach((venue) => {
    const lat = venue.lat != null ? venue.lat : venue.latitude;
    const lng = venue.lng != null ? venue.lng : venue.longitude;
    if (lat && lng) {
      const dist = getDistanceMiles(userLat, userLng, Number(lat), Number(lng));
      if (dist < minDistance) {
        minDistance = dist;
        nearest = { ...venue, calculatedDistanceMiles: dist };
      }
    }
  });

  return nearest;
}

/**
 * Fetch venue details dynamically by ID or fallback by name.
 * @param {string|number} [venueId=78]
 * @param {string} [venueName]
 * @returns {Promise<Object|null>}
 */
export async function fetchVenueByIdOrName(venueId = 78, venueName = '') {
  const targetId = venueId || 78;

  // 1. Try direct venue endpoint: /api/open/find-class/venue/:id
  try {
    const response = await fetch(`${BASE_URL}/api/open/find-class/venue/${targetId}`, {
      method: 'GET',
      redirect: 'follow'
    });
    if (response.ok) {
      const json = await response.json();
      if (json?.data) {
        return json.data;
      }
    }
  } catch (err) {
    // fallback
  }

  // 2. Fallback to /api/open/find-class list
  const venues = await fetchVenues();
  if (Array.isArray(venues) && venues.length > 0) {
    if (targetId) {
      const match = venues.find(
        (v) => String(v.venueId) === String(targetId) || String(v.id) === String(targetId)
      );
      if (match) return match;
    }
    if (venueName) {
      const nameLower = venueName.toLowerCase();
      const match = venues.find(
        (v) =>
          (v.venueName && v.venueName.toLowerCase().includes(nameLower)) ||
          (v.name && v.name.toLowerCase().includes(nameLower)) ||
          (v.area && v.area.toLowerCase().includes(nameLower))
      );
      if (match) return match;
    }
    return venues.find((v) => String(v.venueId) === '78') || venues[0];
  }

  return null;
}

/**
 * Helper to get authenticated parent information and token
 */
export function getParentAuth() {
  let parentData = null;
  try {
    const raw = localStorage.getItem('parentData');
    if (raw) parentData = JSON.parse(raw);
  } catch (e) {
    parentData = null;
  }
  const rawToken =
    localStorage.getItem('parentToken') ||
    localStorage.getItem('parent_token') ||
    localStorage.getItem('token') ||
    '';
  const token =
    rawToken && rawToken !== 'null' && rawToken !== 'undefined'
      ? rawToken.replace(/^"|"$/g, '').trim()
      : '';
  let parentId = parentData?.id || parentData?._id || parentData?.parentAdminId || null;
  if (!parentId && token) {
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const decoded = JSON.parse(atob(parts[1]));
        parentId = decoded.id || decoded.userId || decoded.parentId || null;
      }
    } catch (_) {}
  }
  return { parentId, parentData, token };
}

/**
 * Book a free trial:
 * Uses parent API: POST /api/parent/booking/free-trial/create/:parentId
 * Fallback (if not signed in): POST /api/open/book-free-trial/create
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function bookFreeTrial(payload) {
  const { parentId, token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');

  // If this is a waiting-list conversion to trial:
  if (payload.isWaitingListConversion || payload.conversionType === 'waiting-list') {
    return convertWaitingListToTrial(payload);
  }

  // If this is a rebook action:
  if (payload.bookingId || payload.isRebook) {
    return rebookTrial(payload.bookingId, payload);
  }

  // Primary endpoint for creating free trial:
  // POST /api/parent/actions/weekly-classes/trial/create/:parentAdminId
  const url = parentId
    ? `${cleanBase}/api/parent/actions/weekly-classes/trial/create/${parentId}`
    : `${cleanBase}/api/open/book-free-trial/create`;

  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  // Payload structure requested for trial creation:
  const enrichedPayload = {
    venueId: Number(payload.venueId),
    trialDate: payload.trialDate,
    totalStudents: Number(payload.totalStudents || payload.students?.length || 1),
    students: (payload.students || []).map((s) => ({
      studentFirstName: s.studentFirstName || s.firstName,
      studentLastName: s.studentLastName || s.lastName || 'Student',
      dateOfBirth: s.dateOfBirth,
      age: Number(s.age) || 5,
      gender: s.gender || 'male',
      medicalInformation: s.medicalInformation || 'None',
      classScheduleId: Number(s.classScheduleId || s.selectedClassId),
    })),
    parents: (payload.parents || []).map((p) => ({
      parentFirstName: p.parentFirstName || p.firstName,
      parentLastName: p.parentLastName || p.lastName,
      parentEmail: p.parentEmail || p.email,
      parentPhoneNumber: formatInternationalPhone(p.parentPhoneNumber || p.phone || '', '+44'),
      relationToChild: p.relationToChild || 'Father',
      howDidYouHear: p.howDidYouHear || 'Social Media',
    })),
    emergency: {
      emergencyFirstName: payload.emergency?.emergencyFirstName || payload.parents?.[0]?.parentFirstName || 'Parent',
      emergencyLastName: payload.emergency?.emergencyLastName || payload.parents?.[0]?.parentLastName || 'Guardian',
      emergencyPhoneNumber: payload.emergency?.emergencyPhoneNumber || payload.parents?.[0]?.parentPhoneNumber || '',
      emergencyRelation: payload.emergency?.emergencyRelation || payload.parents?.[0]?.relationToChild || 'Father',
    },
  };

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(enrichedPayload),
    redirect: 'follow',
  };

  console.log(`[bookFreeTrial] Calling trial create API: ${url}`, enrichedPayload);
  let response = await fetch(url, requestOptions);

  // Fallback to localhost or legacy endpoint if 404
  if (!response.ok && response.status === 404 && parentId) {
    const fallbackUrls = [
      `https://api.grabbite.com/api/parent/actions/weekly-classes/trial/create/${parentId}`,
      `${cleanBase}/api/parent/booking/free-trial/create/${parentId}`,
    ];
    for (const fbUrl of fallbackUrls) {
      try {
        const fbRes = await fetch(fbUrl, requestOptions);
        if (fbRes.ok) {
          response = fbRes;
          break;
        }
      } catch (_) {}
    }
  }

  let result = null;
  const text = await response.text();
  try {
    result = JSON.parse(text);
  } catch (parseErr) {
    console.error('Non-JSON response from free-trial create:', text);
    throw new Error(`Unexpected server response (${response.status}). Please try again.`);
  }

  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || result?.error || `Booking failed with status ${response.status}`);
  }

  return result;
}

/**
 * Check whether a parent account exists: POST /api/check-parent-email/
 * @param {string} email
 * @returns {Promise<{ exists: boolean, message: string, data?: any }>}
 */
export async function checkParentEmail(email) {
  if (!email || !email.trim()) {
    throw new Error('Please enter an email address.');
  }

  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/check-parent-email/`;
  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
    redirect: 'follow'
  };

  try {
    const response = await fetch(url, requestOptions);
    let result = null;
    const text = await response.text();
    try {
      result = JSON.parse(text);
    } catch (parseErr) {
      console.error('Non-JSON response from check-parent-email:', text);
      throw new Error(`Unexpected server response (${response.status}). Please try again.`);
    }

    if (!response.ok && response.status !== 400 && response.status !== 404) {
      throw new Error(result?.message || `Failed to verify email (${response.status}).`);
    }

    if (result?.status === false && result?.message) {
      throw new Error(result.message);
    }

    return {
      exists: Boolean(result?.exists),
      message: result?.message || '',
      data: result?.data || null
    };
  } catch (error) {
    console.error('Error in checkParentEmail:', error);
    throw error;
  }
}

/**
 * Authenticate existing parent account: POST /api/parent/login/
 * @param {string} email
 * @param {string} password
 * @returns {Promise<Object>}
 */
export async function loginParent(email, password) {
  if (!email || !email.trim()) {
    throw new Error('Please enter your email address.');
  }
  if (!password) {
    throw new Error('Please enter your password.');
  }

  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/login/`;
  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    redirect: 'follow'
  };

  try {
    const response = await fetch(url, requestOptions);
    let result = null;
    const text = await response.text();
    try {
      result = JSON.parse(text);
    } catch (parseErr) {
      console.error('Non-JSON response from parent login:', text);
      throw new Error(`Unexpected server response (${response.status}). Please try again.`);
    }

    if (!response.ok) {
      throw new Error(result?.message || 'Login failed. Please check your credentials.');
    }

    return result;
  } catch (error) {
    console.error('Error in loginParent:', error);
    throw error;
  }
}

/**
 * Send parent SMS login code: POST /api/parent/auth/send-login-code
 */
export async function sendParentLoginCode(phoneNumber) {
  if (!phoneNumber || !String(phoneNumber).trim()) {
    throw new Error('Please enter your mobile number.');
  }

  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const response = await fetch(`${cleanBase}/api/parent/auth/send-login-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phoneNumber: String(phoneNumber).trim() })
  });
  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    throw new Error(`Unexpected server response (${response.status}). Please try again.`);
  }
  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || 'Failed to send login code. Please try again.');
  }
  return result;
}

/**
 * Verify parent SMS login code: POST /api/parent/auth/verify-login-code
 */
export async function verifyParentLoginCode(phoneNumber, code) {
  if (!phoneNumber || !String(phoneNumber).trim()) {
    throw new Error('Please enter your mobile number.');
  }
  if (!code || String(code).trim().length < 6) {
    throw new Error('Please enter the 6-digit code.');
  }

  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const response = await fetch(`${cleanBase}/api/parent/auth/verify-login-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phoneNumber: String(phoneNumber).trim(),
      code: String(code).trim()
    })
  });
  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    throw new Error(`Unexpected server response (${response.status}). Please try again.`);
  }
  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || 'Invalid login code. Please check and try again.');
  }

  const token = result?.token || result?.data?.token;
  if (token && typeof localStorage !== 'undefined') {
    localStorage.setItem('token', token);
    localStorage.setItem('parentToken', token);
    localStorage.setItem('parent_token', token);
  }

  return result;
}

/**
 * Request password reset link: POST /api/parent/auth/password/forget
 */
export async function requestPasswordReset(email) {
  if (!email || !String(email).trim()) {
    throw new Error('Please enter your email address.');
  }

  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const response = await fetch(`${cleanBase}/api/parent/auth/password/forget`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: String(email).trim().toLowerCase() })
  });
  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    throw new Error(`Unexpected server response (${response.status}). Please try again.`);
  }
  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || 'Failed to send reset link. Please try again.');
  }
  return result;
}

/**
 * Helper to call parent 2FA JSON endpoints cleanly
 */
async function postParent2FA(path, body, requireAuth = false) {
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const headers = { 'Content-Type': 'application/json' };
  if (requireAuth) {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('parentToken') : '';
    if (!token) throw new Error('You need to be logged in to manage 2FA.');
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${cleanBase}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body || {})
  });
  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    throw new Error(`Unexpected server response (${response.status}). Please try again.`);
  }

  if (!response.ok || result?.status === false) {
    const err = new Error(result?.message || result?.error || `Request failed (${response.status}).`);
    err.status = response.status;
    err.retryAfterSeconds = result?.retryAfterSeconds ?? result?.data?.retryAfterSeconds ?? null;
    err.data = result;
    throw err;
  }

  return result;
}

/**
 * Step A (Settings): Setup 2FA & send 6-digit SMS OTP
 * POST /api/parent/auth/2fa/setup
 */
export async function setupParent2FA(method = 'sms') {
  return postParent2FA('/api/parent/auth/2fa/setup', { method }, true);
}

/**
 * Step B (Settings): Verify 6-digit SMS OTP & enable 2FA
 * POST /api/parent/auth/2fa/enable
 */
export async function enableParent2FA({ method = 'sms', code }) {
  if (!code || String(code).trim().length < 6) {
    throw new Error('Please enter the 6-digit verification code.');
  }
  return postParent2FA('/api/parent/auth/2fa/enable', { method, code: String(code).trim() }, true);
}

/**
 * Settings: Disable 2FA with current password (and optional OTP code)
 * POST /api/parent/auth/2fa/disable
 */
export async function disableParent2FA({ password, code = '' }) {
  if (!password) {
    throw new Error('Please enter your current password.');
  }
  const body = { password };
  if (code && String(code).trim()) {
    body.code = String(code).trim();
  }
  return postParent2FA('/api/parent/auth/2fa/disable', body, true);
}

/**
 * Login 2FA Step B: Verify 6-digit login OTP with temporary token
 * POST /api/parent/auth/2fa/verify-login
 */
export async function verifyParent2FALogin({ tempToken, code }) {
  if (!tempToken) {
    throw new Error('Two-factor session expired. Please log in again.');
  }
  if (!code || String(code).trim().length < 6) {
    throw new Error('Please enter the 6-digit verification code.');
  }
  return postParent2FA('/api/parent/auth/2fa/verify-login', {
    tempToken,
    code: String(code).trim()
  });
}

/**
 * Login 2FA Step C: Resend 6-digit login OTP
 * POST /api/parent/auth/2fa/resend-login-code
 */
export async function resendParent2FALoginCode({ tempToken }) {
  if (!tempToken) {
    throw new Error('Two-factor session expired. Please log in again.');
  }
  return postParent2FA('/api/parent/auth/2fa/resend-login-code', { tempToken });
}

/**
 * Create a waiting list entry:
 * Uses parent API: POST /api/parent/actions/weekly-classes/waiting-list/create/:parentAdminId
 * Fallback (if not signed in): POST /api/open/waiting-list/create
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function createWaitingListBooking(payload) {
  const { parentId, token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');

  const url = parentId
    ? `${cleanBase}/api/parent/actions/weekly-classes/waiting-list/create/${parentId}`
    : `${cleanBase}/api/open/waiting-list/create`;

  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const enrichedPayload = {
    venueId: Number(payload.venueId),
    classScheduleId: Number(payload.classScheduleId || payload.students?.[0]?.classScheduleId || 155),
    trialDate: payload.trialDate || payload.startDate || new Date().toISOString().split('T')[0],
    totalStudents: Number(payload.totalStudents || payload.students?.length || 1),
    students: (payload.students || []).map((s) => ({
      studentFirstName: s.studentFirstName || s.firstName || 'Student',
      studentLastName: s.studentLastName || s.lastName || '',
      dateOfBirth: s.dateOfBirth,
      age: Number(s.age) || 7,
      gender: s.gender || 'Male',
      medicalInformation: s.medicalInformation || 'None',
    })),
    parents: (payload.parents || []).map((p) => ({
      parentFirstName: p.parentFirstName || p.firstName || 'Parent',
      parentLastName: p.parentLastName || p.lastName || '',
      parentEmail: p.parentEmail || p.email || '',
      parentPhoneNumber: p.parentPhoneNumber || p.phone || '',
      relationToChild: p.relationToChild || 'Mother',
      howDidYouHear: p.howDidYouHear || '',
    })),
    emergency: {
      emergencyFirstName: payload.emergency?.emergencyFirstName || payload.parents?.[0]?.parentFirstName || '',
      emergencyLastName: payload.emergency?.emergencyLastName || payload.parents?.[0]?.parentLastName || '',
      emergencyPhoneNumber: payload.emergency?.emergencyPhoneNumber || payload.parents?.[0]?.parentPhoneNumber || '',
      emergencyRelation: payload.emergency?.emergencyRelation || payload.parents?.[0]?.relationToChild || '',
    },
  };

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(enrichedPayload),
    redirect: 'follow',
  };

  console.log(`[createWaitingListBooking] Calling parent waiting list API: ${url}`, enrichedPayload);
  try {
    let response = await fetch(url, requestOptions);

    // Fallback if 404
    if (!response.ok && response.status === 404 && parentId) {
      const fallbackUrls = [
        `https://api.grabbite.com/api/parent/actions/weekly-classes/waiting-list/create/${parentId}`,
        `${cleanBase}/api/parent/booking/waiting-list/create/${parentId}`,
      ];
      for (const fbUrl of fallbackUrls) {
        try {
          const fbRes = await fetch(fbUrl, requestOptions);
          if (fbRes.ok) {
            response = fbRes;
            break;
          }
        } catch (_) {}
      }
    }

    let result = null;
    const text = await response.text();
    try {
      result = JSON.parse(text);
    } catch (parseErr) {
      console.error('Non-JSON response from waiting-list create:', text);
      throw new Error(`Unexpected server response (${response.status}). Please try again.`);
    }

    if (!response.ok || result?.status === false) {
      throw new Error(result?.message || result?.error || `Waiting list submission failed with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error('Error in createWaitingListBooking:', error);
    throw error;
  }
}

/**
 * Create a membership booking:
 * Uses parent API:
 *   Trial Conversion: PUT /api/parent/actions/weekly-classes/trial/start-membership/:bookingId
 *   New Membership:   POST /api/parent/actions/weekly-classes/membership/create/:parentAdminId
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function bookMembership(payload) {
  const { parentId, token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');

  // If waiting-list conversion to membership:
  if (payload.isWaitingListConversion || payload.conversionType === 'waiting-list') {
    return convertWaitingListToMembership(payload);
  }

  const isStartMembership = Boolean(payload.bookingId || payload.isTrialConversion);
  const isDraftCheckout = Boolean(payload.shortCode || payload.draftId);
  const method = isStartMembership ? 'PUT' : 'POST';
  const resolvedConversionToken =
    payload.conversionToken ||
    payload.conversion_token ||
    payload.payment?.conversionToken ||
    payload.payment?.conversion_token ||
    null;

  const url = isStartMembership
    ? `${cleanBase}/api/parent/actions/weekly-classes/trial/start-membership/${payload.bookingId}`
    : `${cleanBase}/api/parent/actions/weekly-classes/membership/create/${parentId || ''}`;

  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  const effectiveAuthToken = token || (resolvedConversionToken && resolvedConversionToken.startsWith('ey') ? resolvedConversionToken : null);
  if (effectiveAuthToken) {
    myHeaders.append('Authorization', `Bearer ${effectiveAuthToken}`);
  }

  const resolvedStarterPackSize = toVariantSize(
    payload.starterPackSize ||
    payload.kitSize ||
    payload.students?.[0]?.starterPackSize ||
    payload.students?.[0]?.size ||
    payload.kitsData?.[0]?.kitSize ||
    'Small'
  );

  const defaultStarterPackPrice = payload.isTrialOffer ? 44.99 : 89.99;
  const calculatedStarterPackAmount = Number(
    payload.starterPackPrice !== undefined && payload.starterPackPrice !== null
      ? payload.starterPackPrice
      : payload.starterPack !== undefined && payload.starterPack !== null && typeof payload.starterPack !== 'boolean'
        ? payload.starterPack
        : payload.starterPackTotal !== undefined && payload.starterPackTotal !== null
          ? payload.starterPackTotal
          : (defaultStarterPackPrice * (payload.totalStudents || payload.students?.length || 1))
  );

  const resolvedProRataAmount = Number(
    payload.proRataAmount !== undefined && payload.proRataAmount !== null
      ? payload.proRataAmount
      : (payload.proratedAmount !== undefined && payload.proratedAmount !== null
          ? payload.proratedAmount
          : (payload.payment?.proRataAmount ?? payload.paymentDetails?.proRataAmount ?? 0))
  );

  const resolvedDeliveryFee = Number(
    payload.deliveryFee !== undefined
      ? payload.deliveryFee
      : (payload.isTransfer ? 0 : 3.99)
  );

  const resolvedClassScheduleId = Number(
    payload.classScheduleId ||
    payload.students?.[0]?.classScheduleId ||
    payload.students?.[0]?.selectedClassId ||
    0
  );

  const totalCount = Number(payload.totalStudents || payload.students?.length || 1);
  const perChildStarterPack = payload.isTransfer
    ? 0
    : (typeof payload.starterPack === 'number'
        ? payload.starterPack
        : Number((calculatedStarterPackAmount / totalCount).toFixed(2)));

  const enrichedPayload = isDraftCheckout
    ? {
        ...(payload.shortCode ? { shortCode: payload.shortCode } : {}),
        ...(payload.draftId ? { draftId: payload.draftId } : {}),
        venueId: Number(payload.venueId),
        classScheduleId: resolvedClassScheduleId,
        paymentPlanId: Number(payload.paymentPlanId),
        startDate: payload.startDate,
        totalStudents: totalCount,
        starterPack: perChildStarterPack,
        starterPackSize: payload.starterPackSize || resolvedStarterPackSize,
        starterPackPrice: calculatedStarterPackAmount,
        starterPackDeliveryAddress: payload.starterPackDeliveryAddress || {
          line1: payload.deliveryAddress?.street || payload.deliveryAddress?.line1 || payload.payment?.line1 || '',
          city: payload.deliveryAddress?.city || payload.payment?.city || '',
          postcode: payload.deliveryAddress?.postcode || payload.payment?.postalCode || '',
          country: 'United Kingdom'
        },
        proRataAmount: resolvedProRataAmount,
        firstPaymentAmount: Number(
          payload.firstPaymentAmount ??
          payload.payment?.price ??
          resolvedProRataAmount ??
          0
        ),
        deliveryFee: resolvedDeliveryFee,
        ...(payload.discountId ? { discountId: payload.discountId } : {}),
        ...(payload.discountCode ? { discountCode: payload.discountCode } : {}),
        students: (payload.students || []).map((s, idx) => {
          const childKit = payload.kitsData?.[idx] || payload.kitsData?.find((k) => k.childIndex === idx);
          const studentKitSize = toVariantSize(
            s.starterPackSize ||
            s.size ||
            childKit?.kitSize ||
            resolvedStarterPackSize
          );
          const classId = Number(s.classScheduleId || s.selectedClassId || resolvedClassScheduleId);
          return {
            studentFirstName: s.studentFirstName || s.firstName,
            studentLastName: s.studentLastName || s.lastName || 'Student',
            dateOfBirth: s.dateOfBirth,
            age: Number(s.age) || 5,
            gender: s.gender || 'Male',
            medicalInformation: s.medicalInformation || 'None',
            selectedClassId: classId,
            classScheduleId: classId,
            starterPackSize: studentKitSize,
          };
        }),
        parents: (payload.parents || []).map((p) => ({
          parentFirstName: p.parentFirstName || p.firstName,
          parentLastName: p.parentLastName || p.lastName,
          parentEmail: p.parentEmail || p.email,
          parentPhoneNumber: formatInternationalPhone(p.parentPhoneNumber || p.phone || '', '+44'),
          relationToChild: p.relationToChild || 'Father',
          howDidYouHear: p.howDidYouHear || 'Friend or family',
        })),
        emergency: payload.emergency || {
          emergencyFirstName: payload.parents?.[0]?.parentFirstName || 'Parent',
          emergencyLastName: payload.parents?.[0]?.parentLastName || 'Guardian',
          emergencyPhoneNumber: formatInternationalPhone(payload.emergency?.emergencyPhoneNumber || payload.parents?.[0]?.parentPhoneNumber || '', '+44'),
          emergencyRelation: payload.parents?.[0]?.relationToChild || 'Father',
        },
        payment: {
          paymentType: payload.payment?.paymentType || 'accesspaysuite',
          price: Number(
            payload.payment?.price ??
            payload.firstPaymentAmount ??
            0
          ),
          proRataAmount: resolvedProRataAmount,
          accountHolderName: payload.payment?.accountHolderName || payload.payment?.account_holder_name || '',
          accountNumber: payload.payment?.accountNumber || payload.payment?.account_number || '',
          branchCode: (payload.payment?.branchCode || payload.payment?.branch_code || '').replace(/\D/g, ''),
          account_holder_name: payload.payment?.account_holder_name || payload.payment?.accountHolderName || '',
          account_number: payload.payment?.account_number || payload.payment?.accountNumber || '',
          branch_code: (payload.payment?.branch_code || payload.payment?.branchCode || '').replace(/\D/g, ''),
          authorise: payload.payment?.authorise ?? true,
          firstName: payload.payment?.firstName || payload.parents?.[0]?.parentFirstName || '',
          lastName: payload.payment?.lastName || payload.parents?.[0]?.parentLastName || '',
          line1: payload.payment?.line1 || payload.starterPackDeliveryAddress?.line1 || '',
          city: payload.payment?.city || payload.starterPackDeliveryAddress?.city || '',
          postalCode: payload.payment?.postalCode || payload.starterPackDeliveryAddress?.postcode || '',
          postCode: payload.payment?.postCode || payload.starterPackDeliveryAddress?.postcode || '',
          country: payload.payment?.country || 'United Kingdom',
          nameOnCard: payload.payment?.nameOnCard || '',
          cardNumber: payload.payment?.cardNumber || '',
          expiryDate: payload.payment?.expiryDate || '',
          cvc: payload.payment?.cvc || '',
          zipCode: payload.payment?.zipCode || payload.starterPackDeliveryAddress?.postcode || '',
        },
      }
    : {
    venueId: Number(payload.venueId),
    conversionToken: resolvedConversionToken,
    conversion_token: resolvedConversionToken,
    bookingId: payload.bookingId !== undefined ? Number(payload.bookingId) : undefined,
    id: payload.id !== undefined ? Number(payload.id) : (payload.bookingId !== undefined ? Number(payload.bookingId) : undefined),
    isTrialConversion: payload.isTrialConversion,
    isWaitingListConversion: payload.isWaitingListConversion,
    startDate: payload.startDate,
    totalStudents: Number(payload.totalStudents || payload.students?.length || 1),
    students: (payload.students || []).map((s, idx) => {
      const childKit = payload.kitsData?.[idx] || payload.kitsData?.find((k) => k.childIndex === idx);
      const studentKitSize = toVariantSize(
        s.starterPackSize ||
        s.size ||
        childKit?.kitSize ||
        resolvedStarterPackSize
      );

      const studentStarterPrice = Number(
        s.starterPackPrice ?? (calculatedStarterPackAmount / (payload.totalStudents || payload.students?.length || 1))
      );

      return {
        studentFirstName: s.studentFirstName || s.firstName,
        studentLastName: s.studentLastName || s.lastName || 'Student',
        dateOfBirth: s.dateOfBirth,
        age: Number(s.age) || 5,
        gender: s.gender || 'male',
        medicalInformation: s.medicalInformation || 'NA',
        classScheduleId: Number(s.classScheduleId || s.selectedClassId),
        id: s.id !== undefined && s.id !== null ? String(s.id) : '',
        starterPackSize: studentKitSize,
        starterPackPrice: studentStarterPrice,
      };
    }),
    parents: (payload.parents || []).map((p) => ({
      parentFirstName: p.parentFirstName || p.firstName,
      parentLastName: p.parentLastName || p.lastName,
      parentEmail: p.parentEmail || p.email,
      parentPhoneNumber: formatInternationalPhone(p.parentPhoneNumber || p.phone || '', '+44'),
      interestReason: p.interestReason || 'To improve their technical football skills',
      interestReasonOther: p.interestReasonOther || 'NA',
      relationToChild: p.relationToChild || 'Father',
      howDidYouHear: p.howDidYouHear || 'Instagram',
      isCustomReason: Boolean(p.isCustomReason),
      id: p.id !== undefined && p.id !== null ? p.id : undefined,
    })),
    proRataAmount: resolvedProRataAmount,
    proratedAmount: resolvedProRataAmount,
    starterPack: calculatedStarterPackAmount,
    starterPackOriginalPrice: payload.starterPackOriginalPrice !== undefined ? payload.starterPackOriginalPrice : (89.99 * Number(payload.totalStudents || payload.students?.length || 1)),
    starterPackSize: resolvedStarterPackSize,
    discountId: payload.discountId !== undefined ? payload.discountId : (payload.discount_id ?? null),
    discountCode: payload.discountCode || payload.code || undefined,
    starterPackDiscount: payload.starterPackDiscount !== undefined ? payload.starterPackDiscount : (payload.isTrialOffer ? 44.99 : 0),
    deliveryFee: resolvedDeliveryFee,
    starterPackDeliveryFee: resolvedDeliveryFee,
    totalAmountToday: Number(payload.totalPaid || payload.totalAmountToday || payload.payment?.totalPaid || 0),
    totalAmount: Number(payload.totalPaid || payload.totalAmount || payload.payment?.totalPaid || 0),
    totalPaid: Number(payload.totalPaid || payload.payment?.totalPaid || 0),
    deliveryAddress: payload.deliveryAddress || {
      street: payload.payment?.line1 || '',
      line1: payload.payment?.line1 || '',
      city: payload.payment?.city || '',
      postcode: payload.payment?.postalCode || '',
      postalCode: payload.payment?.postalCode || '',
      country: 'United Kingdom'
    },
    starterPackDeliveryAddress: payload.starterPackDeliveryAddress || {
      line1: payload.deliveryAddress?.street || payload.deliveryAddress?.line1 || payload.payment?.line1 || '',
      city: payload.deliveryAddress?.city || payload.payment?.city || '',
      postcode: payload.deliveryAddress?.postcode || payload.payment?.postalCode || '',
      country: 'United Kingdom'
    },
    emergency: payload.emergency || {
      sameAsAbove: true,
      emergencyFirstName: payload.parents?.[0]?.parentFirstName || 'Parent',
      emergencyLastName: payload.parents?.[0]?.parentLastName || 'Guardian',
      emergencyPhoneNumber: formatInternationalPhone(payload.emergency?.emergencyPhoneNumber || payload.parents?.[0]?.parentPhoneNumber || '', '+44'),
      emergencyRelation: payload.parents?.[0]?.relationToChild || 'Father',
    },
    paymentPlanId: Number(payload.paymentPlanId) || 58,
    payment: {
      paymentType: payload.payment?.paymentType || payload.paymentDetails?.paymentType || 'bank',
      conversionToken: resolvedConversionToken,
      conversion_token: resolvedConversionToken,
      firstName: payload.payment?.firstName || payload.paymentDetails?.firstName || payload.parents?.[0]?.parentFirstName || 'Parent',
      lastName: payload.payment?.lastName || payload.paymentDetails?.lastName || payload.parents?.[0]?.parentLastName || 'Guardian',
      account_number: payload.payment?.account_number || payload.paymentDetails?.account_number || '',
      branch_code: (payload.payment?.branch_code || payload.paymentDetails?.branch_code || '').replace(/\D/g, ''),
      account_holder_name: payload.payment?.account_holder_name || payload.paymentDetails?.account_holder_name || '',
      authorise: payload.payment?.authorise ?? payload.paymentDetails?.authorise ?? true,
      price: Number(payload.payment?.price ?? payload.paymentDetails?.price ?? payload.selectedPlan?.monthlyPrice ?? 1000),
      proRataAmount: resolvedProRataAmount,
      proratedAmount: resolvedProRataAmount,
      totalPaid: Number(payload.payment?.totalPaid ?? payload.totalPaid ?? 0),
      totalAmount: Number(payload.payment?.totalPaid ?? payload.totalPaid ?? 0),
      line1: payload.payment?.line1 || payload.deliveryAddress?.street || payload.paymentDetails?.line1 || '',
      city: payload.payment?.city || payload.deliveryAddress?.city || payload.paymentDetails?.city || '',
      postalCode: payload.payment?.postalCode || payload.deliveryAddress?.postcode || payload.paymentDetails?.postCode || '',
      postCode: payload.payment?.postalCode || payload.deliveryAddress?.postcode || payload.paymentDetails?.postCode || '',
      country: payload.payment?.country || payload.paymentDetails?.country || 'United Kingdom',
      nameOnCard: payload.payment?.nameOnCard || payload.paymentDetails?.nameOnCard || '',
      cardNumber: payload.payment?.cardNumber || payload.paymentDetails?.cardNumber || '',
      expiryDate: payload.payment?.expiryDate || payload.paymentDetails?.expiryDate || payload.payment?.expiry || '',
      cvc: payload.payment?.cvc || payload.paymentDetails?.cvc || '',
      zipCode: payload.payment?.zipCode || payload.payment?.postCode || payload.paymentDetails?.zipCode || payload.paymentDetails?.postCode || payload.deliveryAddress?.postcode || '',
    },
  };

  const requestOptions = {
    method,
    headers: myHeaders,
    body: JSON.stringify(enrichedPayload),
    redirect: 'follow',
  };

  console.log(`[bookMembership] Calling parent membership API (${method}): ${url}`, enrichedPayload);
  try {
    let response = await fetch(url, requestOptions);

    // Fallback if 404
    if (!response.ok && response.status === 404) {
      const fallbackUrls = isStartMembership
        ? [`https://api.grabbite.com/api/parent/actions/weekly-classes/trial/start-membership/${payload.bookingId}`]
        : [
            `${cleanBase}/api/parent/booking/membership/create/${parentId || ''}`,
            `https://api.grabbite.com/api/parent/actions/weekly-classes/membership/create/${parentId || ''}`,
          ];

      for (const fbUrl of fallbackUrls) {
        try {
          const fallbackRes = await fetch(fbUrl, requestOptions);
          if (fallbackRes.ok) {
            response = fallbackRes;
            break;
          }
        } catch (_) {}
      }
    }

    let result = null;
    const text = await response.text();
    try {
      result = JSON.parse(text);
    } catch (parseErr) {
      console.error('Non-JSON response from membership create:', text);
      throw new Error(`Unexpected server response (${response.status}). Please try again.`);
    }

    if (!response.ok || result?.status === false) {
      const err = new Error(result?.message || result?.error || `Membership booking failed with status ${response.status}`);
      err.status = response.status;
      err.data = result;
      throw err;
    }

    return result;
  } catch (error) {
    console.error('Error in bookMembership:', error);
    throw error;
  }
}

/**
 * Exchange single-use cross-domain handoff code for JWT + admin + draft + paymentPreview:
 * POST /api/parent/auth/exchange-handoff
 * @param {{ code: string, shortCode?: string }} params
 * @returns {Promise<Object>}
 */
export async function exchangeHandoff({ code, shortCode }) {
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/auth/exchange-handoff`;

  const body = { code };
  if (shortCode) body.shortCode = shortCode;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    redirect: 'follow',
  });

  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    throw new Error(`Unexpected server response (${response.status}). Please try again.`);
  }

  if (!response.ok || result?.status === false) {
    const err = new Error(result?.message || result?.error || `Handoff exchange failed (${response.status})`);
    err.status = response.status;
    err.data = result;
    throw err;
  }

  return result;
}

/**
 * Fetch saved membership draft + paymentPreview by shortCode (authenticated):
 * GET /api/parent/actions/weekly-classes/membership/draft/by-code/:shortCode
 * @param {string} shortCode
 * @returns {Promise<Object>}
 */
export async function fetchMembershipDraftByCode(shortCode) {
  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/actions/weekly-classes/membership/draft/by-code/${encodeURIComponent(shortCode)}`;

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url, {
    method: 'GET',
    headers,
    redirect: 'follow',
  });

  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    throw new Error(`Unexpected server response (${response.status}). Please try again.`);
  }

  if (!response.ok || result?.status === false) {
    const err = new Error(result?.message || result?.error || `Failed to load booking draft (${response.status})`);
    err.status = response.status;
    err.data = result;
    throw err;
  }

  return result;
}

/**
 * Update membership draft on Parent Portal (e.g. Starter Pack selection):
 * PUT /api/parent/actions/weekly-classes/membership/draft/:draftId
 * @param {string|number} draftId
 * @param {Object} draft
 * @returns {Promise<Object>}
 */
export async function updateMembershipDraft(draftId, draft) {
  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/actions/weekly-classes/membership/draft/${encodeURIComponent(draftId)}`;

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ draft }),
    redirect: 'follow',
  });

  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    return null;
  }

  if (!response.ok || result?.status === false) {
    const err = new Error(result?.message || result?.error || `Failed to update draft (${response.status})`);
    err.status = response.status;
    err.data = result;
    throw err;
  }

  return result;
}

/**
 * Fetch server-calculated payment preview (pro-rata, first payment, recurring):
 * POST /api/open/book-membership/payment-preview
 * @param {{ venueId: number, classId: number, paymentPlanId: number, startDate: string, students: number }} params
 * @returns {Promise<Object|null>}
 */
export async function fetchMembershipPaymentPreview({
  venueId,
  classId,
  paymentPlanId,
  startDate,
  students = 1
}) {
  if (!venueId || !classId || !paymentPlanId || !startDate) return null;

  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/open/book-membership/payment-preview`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      venueId: Number(venueId),
      classId: Number(classId),
      paymentPlanId: Number(paymentPlanId),
      startDate: String(startDate).split('T')[0],
      students: Number(students) || 1
    }),
    redirect: 'follow',
  });

  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    return null;
  }

  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || `Failed to fetch payment preview (${response.status})`);
  }

  return result?.data || result || null;
}

/**
 * Rebook a free trial:
 * POST /api/parent/actions/weekly-classes/trial/rebook-trial/:bookingId
 * @param {string|number} bookingId
 * @param {Object} data - { trialDate, venueId, totalStudents, students }
 * @returns {Promise<Object>}
 */
export async function rebookTrial(bookingId, data = {}) {
  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/actions/weekly-classes/trial/rebook-trial/${bookingId}`;

  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const payload = {
    trialDate: data.trialDate,
    venueId: Number(data.venueId),
    totalStudents: Number(data.totalStudents || data.students?.length || 1),
    students: (data.students || []).map((s) => ({
      id: Number(s.id || 0),
      classScheduleId: Number(s.classScheduleId || data.classScheduleId || 1),
      studentFirstName: s.studentFirstName || s.firstName || '',
      studentLastName: s.studentLastName || s.lastName || '',
    })),
  };

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(payload),
    redirect: 'follow',
  };

  try {
    let response = await fetch(url, requestOptions);
    if (!response.ok && response.status === 404) {
      const localhostUrl = `https://api.grabbite.com/api/parent/actions/weekly-classes/trial/rebook-trial/${bookingId}`;
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }

    const text = await response.text();
    let result = null;
    try {
      result = JSON.parse(text);
    } catch (_) {
      throw new Error(`Unexpected server response (${response.status})`);
    }

    if (!response.ok || result?.status === false) {
      throw new Error(result?.message || result?.error || `Rebooking failed with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error('Error in rebookTrial:', error);
    throw error;
  }
}

/**
 * Reschedule a free trial:
 * POST /api/parent/actions/weekly-classes/trial/reschedule-trial/:bookingId
 * @param {string|number} bookingId
 * @param {Object} data - { trialDate, venueId, students, reason }
 * @returns {Promise<Object>}
 */
export async function rescheduleTrial(bookingId, data = {}) {
  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/actions/weekly-classes/trial/reschedule-trial/${bookingId}`;

  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const payload = {
    trialDate: data.trialDate,
    venueId: Number(data.venueId),
    students: (data.students || []).map((s) => ({
      id: Number(s.id || 0),
      classScheduleId: Number(s.classScheduleId || data.classScheduleId || 0),
    })),
    reason: data.reason || '',
  };

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(payload),
    redirect: 'follow',
  };

  try {
    let response = await fetch(url, requestOptions);
    if (!response.ok && !cleanBase.includes('localhost:5000')) {
      const localhostUrl = `http://localhost:5000/api/parent/actions/weekly-classes/trial/reschedule-trial/${bookingId}`;
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }

    const text = await response.text();
    let result = null;
    try {
      result = JSON.parse(text);
    } catch (_) {
      throw new Error(`Unexpected server response (${response.status})`);
    }

    if (!response.ok || result?.status === false) {
      throw new Error(result?.message || result?.error || `Reschedule failed with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error('Error in rescheduleTrial:', error);
    throw error;
  }
}

/**
 * Remove a booking from waiting list:
 * POST /api/parent/actions/weekly-classes/waiting-list//remove/:bookingId
 * @param {string|number} bookingId
 * @param {Object} data - { removedReason, removedNotes }
 * @returns {Promise<Object>}
 */
export async function removeFromWaitingList(bookingId, data = {}) {
  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');

  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const payload = {
    bookingId: Number(bookingId),
    removedReason: data.removedReason || 'Found another schedule',
    removedNotes: data.removedNotes || 'No longer needed',
  };

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(payload),
    redirect: 'follow',
  };

  const urls = [
    `${cleanBase}/api/parent/actions/weekly-classes/waiting-list//remove/${bookingId}`,
    `${cleanBase}/api/parent/actions/weekly-classes/waiting-list/remove/${bookingId}`,
    `https://api.grabbite.com/api/parent/actions/weekly-classes/waiting-list//remove/${bookingId}`,
    `https://api.grabbite.com/api/parent/actions/weekly-classes/waiting-list/remove/${bookingId}`,
  ];

  let lastError = null;
  for (const targetUrl of urls) {
    try {
      const response = await fetch(targetUrl, requestOptions);
      if (response.ok) {
        const text = await response.text();
        try {
          return JSON.parse(text);
        } catch (_) {
          return { success: true };
        }
      }
      if (response.status !== 404) {
        const text = await response.text();
        let result = null;
        try { result = JSON.parse(text); } catch (_) {}
        throw new Error(result?.message || result?.error || `Failed with status ${response.status}`);
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Failed to remove from waiting list');
}

/**
 * Fetch directions between a user's postal code and a venue:
 * GET /api/open/find-class/directions?venueId=:venueId&postal_code=:postal_code
 * @param {string|number} venueId
 * @param {string} postalCode
 * @returns {Promise<Object>}
 */
export async function fetchDirections(venueId, postalCode) {
  if (!venueId) {
    throw new Error('venueId is required to fetch directions.');
  }

  const { token } = getParentAuth();
  const rawBase = BASE_URL || 'https://api.grabbite.com/';
  const cleanBase = rawBase.replace(/\/+$/, '');
  const pCode = postalCode ? `&postal_code=${encodeURIComponent(postalCode.trim())}` : '';

  const myHeaders = new Headers();
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const requestOptions = {
    method: 'GET',
    headers: myHeaders,
    redirect: 'follow'
  };

  // Primary URL matching user spec: GET /api/parent/venues/directions/?venueId=5
  const primaryUrl = `${cleanBase}/api/parent/venues/directions/?venueId=${venueId}${pCode}`;
  const openUrl = `${cleanBase}/api/open/find-class/directions?venueId=${venueId}${pCode ? pCode.replace('&', '') : ''}`;

  try {
    let response;
    try {
      response = await fetch(primaryUrl, requestOptions);
    } catch (_) {}

    if (!response || !response.ok) {
      try {
        response = await fetch(openUrl, { method: 'GET', redirect: 'follow' });
      } catch (_) {}
    }

    if (response && response.ok) {
      const result = await response.json();
      return result?.data || result || null;
    }

    return null;
  } catch (error) {
    console.error('Error fetching directions:', error);
    return null;
  }
}

/**
 * Convert Waiting List Booking to Membership:
 * POST /api/parent/actions/weekly-classes/waiting-list/convert-to-membership
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function convertWaitingListToMembership(payload) {
  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/actions/weekly-classes/waiting-list/convert-to-membership`;

  const resolvedConversionToken =
    payload.conversionToken ||
    payload.conversion_token ||
    payload.payment?.conversionToken ||
    payload.payment?.conversion_token ||
    null;

  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  const effectiveAuthToken = token || (resolvedConversionToken && resolvedConversionToken.startsWith('ey') ? resolvedConversionToken : null);
  if (effectiveAuthToken) {
    myHeaders.append('Authorization', `Bearer ${effectiveAuthToken}`);
  }

  const enrichedPayload = {
    id: Number(payload.id || payload.bookingId || 20),
    bookingId: Number(payload.id || payload.bookingId || 20),
    venueId: Number(payload.venueId || 1),
    conversionToken: resolvedConversionToken,
    conversion_token: resolvedConversionToken,
    startDate: payload.startDate || '2026-11-15',
    paymentPlanId: Number(payload.paymentPlanId || 2),
    totalStudents: Number(payload.totalStudents || payload.students?.length || 1),
    discountId: payload.discountId ?? null,
    proRataDiscountId: payload.proRataDiscountId ?? null,
    starterPack: Number(payload.starterPack ?? 30),
    starterPackDeliveryAddress: payload.starterPackDeliveryAddress || {
      buildingNumber: payload.deliveryAddress?.buildingNumber || '',
      line1: payload.deliveryAddress?.street || payload.deliveryAddress?.line1 || '',
      city: payload.deliveryAddress?.city || '',
      postcode: payload.deliveryAddress?.postcode || '',
      country: payload.deliveryAddress?.country || 'GB',
    },
    students: (payload.students || []).map((s) => ({
      id: s.id ? Number(s.id) : undefined,
      classScheduleId: Number(s.classScheduleId || s.selectedClassId),
      studentFirstName: s.studentFirstName || s.firstName || '',
      studentLastName: s.studentLastName || s.lastName || '',
      dateOfBirth: s.dateOfBirth,
      age: s.age ? Number(s.age) : undefined,
      gender: s.gender || '',
      medicalInformation: s.medicalInformation || 'None',
      size: s.size || '',
      abilityLevel: s.abilityLevel || '',
    })),
    parents: (payload.parents || []).map((p) => ({
      id: p.id ? Number(p.id) : undefined,
      parentFirstName: p.parentFirstName || p.firstName || '',
      parentLastName: p.parentLastName || p.lastName || '',
      parentEmail: p.parentEmail || p.email || '',
      parentPhoneNumber: p.parentPhoneNumber || p.phone || '',
      relationToChild: p.relationToChild || '',
      howDidYouHear: p.howDidYouHear || '',
    })),
    emergency: payload.emergency ? {
      id: payload.emergency.id ? Number(payload.emergency.id) : undefined,
      emergencyFirstName: payload.emergency?.emergencyFirstName || '',
      emergencyLastName: payload.emergency?.emergencyLastName || '',
      emergencyPhoneNumber: payload.emergency?.emergencyPhoneNumber || '',
      emergencyRelation: payload.emergency?.emergencyRelation || '',
    } : undefined,
    payment: {
      paymentType: payload.payment?.paymentType || 'bank',
      conversionToken: resolvedConversionToken,
      conversion_token: resolvedConversionToken,
      account_holder_name: payload.payment?.account_holder_name || payload.paymentDetails?.account_holder_name || '',
      account_number: payload.payment?.account_number || payload.paymentDetails?.account_number || '',
      branch_code: payload.payment?.branch_code || payload.paymentDetails?.branch_code || '',
      price: Number(payload.payment?.price ?? payload.paymentDetails?.price ?? 0),
      proRataAmount: Number(payload.payment?.proRataAmount ?? payload.paymentDetails?.proRataAmount ?? 0),
      email: payload.payment?.email || payload.parents?.[0]?.parentEmail || '',
      firstName: payload.payment?.firstName || payload.paymentDetails?.firstName || '',
      lastName: payload.payment?.lastName || payload.paymentDetails?.lastName || '',
      addressLine1: payload.payment?.addressLine1 || payload.payment?.line1 || payload.deliveryAddress?.street || '',
      city: payload.payment?.city || payload.deliveryAddress?.city || '',
      postalCode: payload.payment?.postalCode || payload.deliveryAddress?.postcode || '',
      countryCode: payload.payment?.countryCode || 'GB',
      cardNumber: payload.payment?.cardNumber || payload.paymentDetails?.cardNumber || '',
      expiryDate: payload.payment?.expiryDate || payload.paymentDetails?.expiryDate || '',
      cvc: payload.payment?.cvc || payload.paymentDetails?.cvc || '123',
    },
  };

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(enrichedPayload),
    redirect: 'follow',
  };

  console.log(`[convertWaitingListToMembership] Calling endpoint: ${url}`, enrichedPayload);
  try {
    let response = await fetch(url, requestOptions);

    if (!response.ok && response.status === 404) {
      const localhostUrl = 'https://api.grabbite.com/api/parent/actions/weekly-classes/waiting-list/convert-to-membership';
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }

    const text = await response.text();
    let result = null;
    try {
      result = JSON.parse(text);
    } catch (_) {
      throw new Error(`Unexpected server response (${response.status})`);
    }

    if (!response.ok || result?.status === false) {
      throw new Error(result?.message || result?.error || `Conversion failed with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error('Error in convertWaitingListToMembership:', error);
    throw error;
  }
}

/**
 * Convert Waiting List Booking to Trial:
 * POST /api/parent/actions/weekly-classes/waiting-list/convert-to-trial
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function convertWaitingListToTrial(payload) {
  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/actions/weekly-classes/waiting-list/convert-to-trial`;

  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const enrichedPayload = {
    bookingId: Number(payload.bookingId || payload.id),
    trialDate: payload.trialDate || '',
    students: (payload.students || []).map((s) => ({
      id: s.id ? Number(s.id) : undefined,
      classScheduleId: Number(s.classScheduleId || s.selectedClassId),
      studentFirstName: s.studentFirstName || s.firstName || '',
      studentLastName: s.studentLastName || s.lastName || '',
      dateOfBirth: s.dateOfBirth,
      age: s.age ? Number(s.age) : undefined,
      gender: s.gender || '',
      medicalInformation: s.medicalInformation || 'None',
      abilityLevel: s.abilityLevel || '',
    })),
    parents: (payload.parents || []).map((p) => ({
      id: p.id ? Number(p.id) : undefined,
      parentFirstName: p.parentFirstName || p.firstName || '',
      parentLastName: p.parentLastName || p.lastName || '',
      parentEmail: p.parentEmail || p.email || '',
      parentPhoneNumber: p.parentPhoneNumber || p.phone || '',
      relationToChild: p.relationToChild || '',
      howDidYouHear: p.howDidYouHear || '',
    })),
    emergency: payload.emergency ? {
      id: payload.emergency.id ? Number(payload.emergency.id) : undefined,
      emergencyFirstName: payload.emergency?.emergencyFirstName || '',
      emergencyLastName: payload.emergency?.emergencyLastName || '',
      emergencyPhoneNumber: payload.emergency?.emergencyPhoneNumber || '',
      emergencyRelation: payload.emergency?.emergencyRelation || '',
    } : undefined,
  };

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(enrichedPayload),
    redirect: 'follow',
  };

  console.log(`[convertWaitingListToTrial] Calling endpoint: ${url}`, enrichedPayload);
  try {
    let response = await fetch(url, requestOptions);

    if (!response.ok && response.status === 404) {
      const localhostUrl = 'https://api.grabbite.com/api/parent/actions/weekly-classes/waiting-list/convert-to-trial';
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }

    const text = await response.text();
    let result = null;
    try {
      result = JSON.parse(text);
    } catch (_) {
      throw new Error(`Unexpected server response (${response.status})`);
    }

    if (!response.ok || result?.status === false) {
      throw new Error(result?.message || result?.error || `Conversion failed with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error('Error in convertWaitingListToTrial:', error);
    throw error;
  }
}

/**
 * Fetch Holiday Camps list:
 * GET /api/parent/holiday/find-a-camp
 * @returns {Promise<Array|Object>}
 */
export async function fetchHolidayCamps() {
  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/holiday/find-a-camp`;

  const myHeaders = new Headers();
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const requestOptions = {
    method: 'GET',
    headers: myHeaders,
    redirect: 'follow',
  };

  console.log(`[fetchHolidayCamps] Calling GET: ${url}`);
  try {
    let response = await fetch(url, requestOptions);

    if (!response.ok && response.status === 404) {
      const localhostUrl = 'https://api.grabbite.com/api/parent/holiday/find-a-camp';
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }

    if (!response.ok) {
      let errJson = null; try { errJson = await response.json(); } catch (_) {} throw new Error(errJson?.message || errJson?.error || `Failed to fetch holiday camps: ${response.status}`);
    }

    const text = await response.text();
    let result = null;
    try {
      result = JSON.parse(text);
    } catch (_) {
      throw new Error(`Invalid JSON response (${response.status})`);
    }

    return result?.data ?? result;
  } catch (error) {
    console.error('Error fetching holiday camps:', error);
    throw error;
  }
}

/**
 * Fetch Holiday Camp Directions:
 * GET /api/parent/holiday/directions?venueId=:venueId
 * @param {string|number} venueId
 * @param {string} [postalCode]
 * @returns {Promise<Object>}
 */
export async function fetchHolidayDirections(venueId, postalCode) {
  if (!venueId) {
    throw new Error('venueId is required to fetch holiday directions.');
  }

  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const pCode = postalCode ? `&postal_code=${encodeURIComponent(postalCode.trim())}` : '';
  const url = `${cleanBase}/api/parent/holiday/directions?venueId=${venueId}${pCode}`;

  const myHeaders = new Headers();
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const requestOptions = {
    method: 'GET',
    headers: myHeaders,
    redirect: 'follow',
  };

  console.log(`[fetchHolidayDirections] Calling GET: ${url}`);
  try {
    let response = await fetch(url, requestOptions);

    if (!response.ok && response.status === 404) {
      const localhostUrl = `https://api.grabbite.com/api/parent/holiday/directions?venueId=${venueId}${pCode}`;
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }

    if (!response.ok) {
      let errJson = null; try { errJson = await response.json(); } catch (_) {} throw new Error(errJson?.message || errJson?.error || `Failed to fetch holiday directions: ${response.status}`);
    }

    const text = await response.text();
    let result = null;
    try {
      result = JSON.parse(text);
    } catch (_) {
      throw new Error(`Invalid JSON response (${response.status})`);
    }

    return result?.data ?? result;
  } catch (error) {
    console.error('Error fetching holiday directions:', error);
    throw error;
  }
}

/**
 * Fetch Holiday Camp Details by ID:
 * GET /api/parent/holiday/find-a-camp/:campId
 * @param {string|number} campId
 * @returns {Promise<Object>}
 */
export async function fetchHolidayCampById(campId) {
  if (!campId) {
    throw new Error('campId is required to fetch camp details.');
  }

  const { token } = getParentAuth();
  const cleanBase = BASE_URL.replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/holiday/find-a-camp/${campId}`;

  const myHeaders = new Headers();
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const requestOptions = {
    method: 'GET',
    headers: myHeaders,
    redirect: 'follow',
  };

  console.log(`[fetchHolidayCampById] Calling GET: ${url}`);
  try {
    let response = await fetch(url, requestOptions);

    if (!response.ok && response.status === 404) {
      const localhostUrl = `https://api.grabbite.com/api/parent/holiday/find-a-camp/${campId}`;
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }

    if (!response.ok) {
      let errJson = null; try { errJson = await response.json(); } catch (_) {} throw new Error(errJson?.message || errJson?.error || `Failed to fetch holiday camp ${campId}: ${response.status}`);
    }

    const text = await response.text();
    let result = null;
    try {
      result = JSON.parse(text);
    } catch (_) {
      throw new Error(`Invalid JSON response (${response.status})`);
    }

    return result?.data ?? result;
  } catch (error) {
    console.error(`Error fetching holiday camp ${campId}:`, error);
    throw error;
  }
}

/**
 * Book a holiday camp: POST /api/parent/holiday/book-a-camp/:parentAdminId
 */
export async function bookHolidayCamp(payload, parentAdminIdParam = null) {
  const { token, parentId } = getParentAuth();
  const parentAdminId = parentAdminIdParam || parentId;
  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const cleanBase = (BASE_URL || 'https://api.grabbite.com/').replace(/\/+$/, '');
  const endpointPath = parentAdminId
    ? `/api/parent/holiday/book-a-camp/${encodeURIComponent(parentAdminId)}`
    : '/api/parent/holiday/book-a-camp';
  const url = `${cleanBase}${endpointPath}`;

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(payload),
    redirect: 'follow',
  };

  console.log(`[bookHolidayCamp] Calling POST: ${url}`, payload);
  let response;
  try {
    response = await fetch(url, requestOptions);
    if (!response.ok && response.status === 404 && !cleanBase.includes('localhost:5000')) {
      const localhostUrl = `https://api.grabbite.com${endpointPath}`;
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }
  } catch (netErr) {
    if (!cleanBase.includes('localhost:5000')) {
      try {
        response = await fetch(`https://api.grabbite.com${endpointPath}`, requestOptions);
      } catch (_) {
        throw netErr;
      }
    } else {
      throw netErr;
    }
  }

  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    result = { message: text };
  }

  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || result?.error || `Failed to book holiday camp: ${response.status}`);
  }

  return result;
}

/**
 * Apply discount code for Holiday Camp:
 * POST https://api.grabbite.com/api/open/discount/apply/holiday
 * Payload: { "code": "HOLIDAY10", "price": 35 }
 * @param {{ code: string, price: number }} params
 * @returns {Promise<Object>}
 */
export async function applyHolidayDiscount({ code, price }) {
  const myHeaders = new Headers();
  myHeaders.append("Content-Type", "application/json");

  const raw = JSON.stringify({
    code: String(code || "").trim(),
    price: Number(price) || 35
  });

  const cleanBase = (BASE_URL || 'https://api.grabbite.com/').replace(/\/+$/, "");
  const url = cleanBase + "/api/open/discount/apply/holiday";

  const requestOptions = {
    method: "POST",
    headers: myHeaders,
    body: raw,
    redirect: "follow"
  };

  let response;
  try {
    response = await fetch(url, requestOptions);
    if (!response.ok && response.status === 404 && !cleanBase.includes("localhost:5000")) {
      try {
        const localRes = await fetch("https://api.grabbite.com/api/open/discount/apply/holiday", requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }
  } catch (netErr) {
    if (!cleanBase.includes("localhost:5000")) {
      try {
        response = await fetch("https://api.grabbite.com/api/open/discount/apply/holiday", requestOptions);
      } catch (_) {
        throw netErr;
      }
    } else {
      throw netErr;
    }
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || result?.error || "Invalid discount code");
  }

  return result;
}

/**
 * Apply discount code for Book Membership:
 * POST https://api.grabbite.com/api/open/discount/apply
 * Payload: { "starterPack": 89.99, "code": "HZWK5R" }
 * @param {{ starterPack: number, code: string }} params
 * @returns {Promise<Object>}
 */
export async function applyMembershipDiscount({ starterPack, code }) {
  const myHeaders = new Headers();
  myHeaders.append("Content-Type", "application/json");

  const raw = JSON.stringify({
    starterPack: Number(starterPack) || 89.99,
    code: String(code || "").trim()
  });

  const cleanBase = (BASE_URL || 'https://api.grabbite.com/').replace(/\/+$/, "");
  const url = cleanBase + "/api/open/discount/apply";

  const requestOptions = {
    method: "POST",
    headers: myHeaders,
    body: raw,
    redirect: "follow"
  };

  let response;
  try {
    response = await fetch(url, requestOptions);
    if (!response.ok && response.status === 404 && !cleanBase.includes("localhost:5000")) {
      try {
        const localRes = await fetch("https://api.grabbite.com/api/open/discount/apply", requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }
  } catch (netErr) {
    if (!cleanBase.includes("localhost:5000")) {
      try {
        response = await fetch("https://api.grabbite.com/api/open/discount/apply", requestOptions);
      } catch (_) {
        throw netErr;
      }
    } else {
      throw netErr;
    }
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || result?.error || "Invalid discount code");
  }

  return result;
}


/**
 * Add to holiday camp waiting list:
 * POST https://api.grabbite.com/api/parent/holiday/waiting-list/create
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function createHolidayWaitingList(payload) {
  const token = localStorage.getItem('parentToken') || localStorage.getItem('token');
  const myHeaders = new Headers();
  myHeaders.append('Content-Type', 'application/json');
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const cleanBase = (BASE_URL || 'https://api.grabbite.com/').replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/holiday/waiting-list/create`;

  const requestOptions = {
    method: 'POST',
    headers: myHeaders,
    body: JSON.stringify(payload),
    redirect: 'follow',
  };

  console.log(`[createHolidayWaitingList] Calling POST: ${url}`, payload);
  let response;
  try {
    response = await fetch(url, requestOptions);
    if (!response.ok && response.status === 404 && !cleanBase.includes('localhost:5000')) {
      const localhostUrl = 'https://api.grabbite.com/api/parent/holiday/waiting-list/create';
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }
  } catch (netErr) {
    if (!cleanBase.includes('localhost:5000')) {
      try {
        response = await fetch('https://api.grabbite.com/api/parent/holiday/waiting-list/create', requestOptions);
      } catch (_) {
        throw netErr;
      }
    } else {
      throw netErr;
    }
  }

  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    result = { message: text };
  }

  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || result?.error || `Failed to add to holiday waiting list: ${response.status}`);
  }

  return result;
}

/**
 * Fetch Holiday Camp Uniform Product:
 * GET /api/parent/holiday/uniform-product
 * @returns {Promise<Object>}
 */
export async function fetchHolidayUniformProduct() {
  const token = localStorage.getItem('parentToken') || localStorage.getItem('token');
  const myHeaders = new Headers();
  if (token) {
    myHeaders.append('Authorization', `Bearer ${token}`);
  }

  const cleanBase = (BASE_URL || 'https://api.grabbite.com/').replace(/\/+$/, '');
  const url = `${cleanBase}/api/parent/holiday/uniform-product`;

  const requestOptions = {
    method: 'GET',
    headers: myHeaders,
    redirect: 'follow',
  };

  console.log(`[fetchHolidayUniformProduct] Calling GET: ${url}`);
  let response;
  try {
    response = await fetch(url, requestOptions);
    if (!response.ok && response.status === 404 && !cleanBase.includes('localhost:5000')) {
      const localhostUrl = 'https://api.grabbite.com/api/parent/holiday/uniform-product';
      try {
        const localRes = await fetch(localhostUrl, requestOptions);
        if (localRes.ok) response = localRes;
      } catch (_) {}
    }
  } catch (netErr) {
    if (!cleanBase.includes('localhost:5000')) {
      try {
        response = await fetch('https://api.grabbite.com/api/parent/holiday/uniform-product', requestOptions);
      } catch (_) {
        throw netErr;
      }
    } else {
      throw netErr;
    }
  }

  const text = await response.text();
  let result = null;
  try {
    result = JSON.parse(text);
  } catch (_) {
    result = { message: text };
  }

  if (!response.ok || result?.status === false) {
    throw new Error(result?.message || result?.error || `Failed to fetch holiday uniform product: ${response.status}`);
  }

  const uniformData = result?.data ?? result;
  console.log('[fetchHolidayUniformProduct] Uniform product loaded successfully:', uniformData);
  return uniformData;
}

const getWaitingListBaseUrl = () => {
  const cleanBase = (BASE_URL || 'https://api.grabbite.com').replace(/\/+$/, '');
  return `${cleanBase}/api/parent/actions/weekly-classes/waiting-list`;
};

const parseJsonSafe = async (response) => {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { message: text || `Unexpected server response (${response.status})` };
  }
};

/**
 * Parent Auth Login (supports 2FA):
 * POST /api/parent/auth/login
 */
export async function loginParentAuth(email, password) {
  if (!email || !email.trim()) {
    throw new Error('Please enter your email address.');
  }
  if (!password) {
    throw new Error('Please enter your password.');
  }

  const cleanBase = (BASE_URL || 'https://api.grabbite.com').replace(/\/+$/, '');
  const response = await fetch(`${cleanBase}/api/parent/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });

  const result = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(result?.message || result?.error || 'Invalid email or password.');
  }

  return result;
}

/**
 * Pre-login waiting list offer preview (No Auth required):
 * GET /api/parent/actions/weekly-classes/waiting-list/offer-by-token/:token
 */
export async function getWaitingListOfferByToken(offerToken) {
  if (!offerToken || !String(offerToken).trim()) {
    throw new Error('Offer token is missing.');
  }

  const url = `${getWaitingListBaseUrl()}/offer-by-token/${encodeURIComponent(String(offerToken).trim())}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  const result = await parseJsonSafe(response);
  if (!response.ok || result?.status === false) {
    const err = new Error(result?.message || result?.error || `Failed to load offer (${response.status})`);
    err.status = response.status;
    err.code = result?.code;
    err.data = result?.data;
    throw err;
  }

  return result?.data ?? result;
}

/**
 * Fetch logged-in parent's waiting list offers (active + history):
 * GET /api/parent/actions/weekly-classes/waiting-list/my-offers
 */
export async function getMyWaitingListOffers() {
  const { token } = getParentAuth();
  if (!token) {
    return { activeOffers: [], history: [], all: [] };
  }

  const url = `${getWaitingListBaseUrl()}/my-offers`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await parseJsonSafe(response);
  if (!response.ok || result?.status === false) {
    const err = new Error(result?.message || result?.error || `Failed to load waiting list offers (${response.status})`);
    err.status = response.status;
    throw err;
  }

  const data = result?.data ?? {};
  return {
    activeOffers: Array.isArray(data.activeOffers) ? data.activeOffers : [],
    history: Array.isArray(data.history) ? data.history : [],
    all: Array.isArray(data.all) ? data.all : [],
  };
}

/**
 * Accept waiting list offer & book FREE trial in 1 click:
 * POST /api/parent/actions/weekly-classes/waiting-list/offer/:offerToken/accept
 * Returns { ok: true, ... } on 200 or { ok: false, expired: true, ... } on 410 OFFER_EXPIRED
 */
export async function acceptWaitingListOffer(offerToken, trialDate) {
  const { token } = getParentAuth();
  if (!token) {
    const err = new Error('Please log in to book your FREE trial.');
    err.status = 401;
    throw err;
  }
  if (!offerToken) {
    throw new Error('Offer token is missing.');
  }

  const url = `${getWaitingListBaseUrl()}/offer/${encodeURIComponent(String(offerToken).trim())}/accept`;
  const body = trialDate ? { trialDate } : {};

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const result = await parseJsonSafe(response);

  if (response.status === 410 || result?.expired === true || result?.code === 'OFFER_EXPIRED') {
    return {
      ok: false,
      expired: true,
      code: result?.code || 'OFFER_EXPIRED',
      message: result?.message || "This space has moved on to the next family, but you've kept your place on the waiting list for the next space.",
      data: result?.data || null,
    };
  }

  if (!response.ok || result?.status === false) {
    const err = new Error(result?.message || result?.error || `Could not accept offer (${response.status})`);
    err.status = response.status;
    err.code = result?.code;
    throw err;
  }

  return {
    ok: true,
    expired: false,
    message: result?.message || 'Your FREE trial is booked!',
    data: result?.data ?? result,
  };
}

/**
 * Pass / decline waiting list offer:
 * POST /api/parent/actions/weekly-classes/waiting-list/offer/:offerToken/decline
 */
export async function declineWaitingListOffer(offerToken, leaveWaitingList = false) {
  const { token } = getParentAuth();
  if (!token) {
    const err = new Error('Please log in to update your waiting list offer.');
    err.status = 401;
    throw err;
  }
  if (!offerToken) {
    throw new Error('Offer token is missing.');
  }

  const url = `${getWaitingListBaseUrl()}/offer/${encodeURIComponent(String(offerToken).trim())}/decline`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ leaveWaitingList: Boolean(leaveWaitingList) }),
  });

  const result = await parseJsonSafe(response);
  if (!response.ok || result?.status === false) {
    const err = new Error(result?.message || result?.error || `Could not decline offer (${response.status})`);
    err.status = response.status;
    throw err;
  }

  return {
    status: true,
    leaveWaitingList: Boolean(leaveWaitingList),
    message: result?.message || (leaveWaitingList ? 'You have been removed from the waiting list.' : 'Space passed to the next family.'),
    data: result?.data ?? result,
  };
}
