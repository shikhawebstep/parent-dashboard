import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE_CAMP_PRICE, UNIFORM_PRICE, MEMBER_CREDIT } from '../constants/campData';
import { showSuccess, showError } from '../../../../utils/swalHelper';
import {
    fetchHolidayCampById,
    bookHolidayCamp,
    applyHolidayDiscount,
    createHolidayWaitingList,
    fetchHolidayUniformProduct,
    exchangeHandoff,
    getParentAuth
} from '../../../services/venueService';
import { useProfile } from '../../../context/ProfileContext';

export const useCampBooking = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { setProfile, fetchProfileData } = useProfile() || {};
    const processedHandoffRef = useRef(null);

    const isBookedUrl = location.pathname.includes('/booked');
    const isBookingUrl = location.pathname.includes('/booking') || location.pathname.includes('/book-camp');

    const [draftLoading, setDraftLoading] = useState(() => {
        const params = new URLSearchParams(location.search);
        return Boolean(params.get('code'));
    });
    const [draftError, setDraftError] = useState(null);

    // Modes: 'listing' | 'booking' | 'booked'
    const [viewMode, setViewMode] = useState(
        isBookedUrl ? 'booked' : isBookingUrl ? 'booking' : 'listing'
    );
    const [bookingStep, setBookingStep] = useState(1); // 1: Who's coming, 2: Uniform, 3: Check & pay
    const [listTab, setListTab] = useState('list'); // 'list' | 'map'

    // Selected Camp & Details from API: GET /api/parent/holiday/find-a-camp/:id
    const [selectedCamp, setSelectedCamp] = useState(() => {
        if (location.state?.selectedCamp) return location.state.selectedCamp;
        try {
            const saved = sessionStorage.getItem('holiday_camp_selected');
            return saved ? JSON.parse(saved) : null;
        } catch (_) {
            return null;
        }
    });

    const [campDetails, setCampDetails] = useState(() => {
        if (location.state?.campDetails) return location.state.campDetails;
        try {
            const saved = sessionStorage.getItem('holiday_camp_details');
            return saved ? JSON.parse(saved) : null;
        } catch (_) {
            return null;
        }
    });

    // Booking state
    const [selectedChild, setSelectedChild] = useState('');
    const [uniformChoice, setUniformChoice] = useState('existing'); // 'existing' | 'new'
    const [uniformSize, setUniformSize] = useState('M');
    const [deliveryAddress, setDeliveryAddress] = useState(() => {
        try {
            const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
            return {
                buildingNumber: pData.buildingNumber || pData.houseNumber || "",
                line1: pData.line1 || pData.address || pData.street || "",
                street: pData.street || pData.line1 || pData.address || "",
                city: pData.city || "",
                postcode: pData.postcode || pData.postal_code || pData.postalCode || "",
                country: "GB",
            };
        } catch (_) {
            return {
                buildingNumber: "",
                line1: "",
                street: "",
                city: "",
                postcode: "",
                country: "GB",
            };
        }
    });

    // Dynamic payment state
    const [paymentData, setPaymentData] = useState(() => {
        try {
            const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
            const fullName = `${pData.firstName || ''} ${pData.lastName || ''}`.trim();
            const addr = pData.line1 || pData.address || pData.street || "";
            return {
                nameOnCard: fullName,
                cardNumber: "",
                expiryDate: "",
                securityCode: "",
                billingAddress: addr,
                line1: addr,
                city: pData.city || "",
                postcode: pData.postcode || pData.postal_code || pData.postalCode || "",
            };
        } catch (_) {
            return {
                nameOnCard: "",
                cardNumber: "",
                expiryDate: "",
                securityCode: "",
                billingAddress: "",
                line1: "",
                city: "",
                postcode: "",
            };
        }
    });

    // Auto-recommend uniform size based on selected child's age
    useEffect(() => {
        const childAge = Number(selectedChild?.age) || 6;
        if (childAge <= 5) setUniformSize('S');
        else if (childAge <= 7) setUniformSize('M');
        else if (childAge <= 9) setUniformSize('L');
        else if (childAge <= 12) setUniformSize('XL');
        else setUniformSize('XXL');
    }, [selectedChild]);

    const [agreedTerms, setAgreedTerms] = useState(true);
    const [photoConsent, setPhotoConsent] = useState(false);
    const [discountCode, setDiscountCode] = useState('');
    const [appliedDiscount, setAppliedDiscount] = useState(null);
    const [isDiscountLoading, setIsDiscountLoading] = useState(false);
    const [isWaitlistModalOpen, setIsWaitlistModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const hydrateFromHolidayDraft = useCallback(async (draftPayload, adminData, paymentPreview = null) => {
        if (!draftPayload && !adminData && !paymentPreview) return;
        const draftData = draftPayload?.payload || draftPayload?.draftData || draftPayload?.data || draftPayload || {};
        const resolvedVenueId = draftData.venueId || draftData.campId || paymentPreview?.venueId;
        const resolvedCampId = draftData.holidayCampId || paymentPreview?.holidayCampId || resolvedVenueId;
        const previewPrice = paymentPreview?.baseAmount ?? paymentPreview?.plan?.price;
        const previewClassTime = paymentPreview?.classSchedule?.startTime && paymentPreview?.classSchedule?.endTime
            ? `${paymentPreview.classSchedule.startTime} – ${paymentPreview.classSchedule.endTime}`
            : undefined;

        if (resolvedCampId) {
            try {
                const details = await fetchHolidayCampById(resolvedVenueId || resolvedCampId);
                if (details) {
                    const campObj = {
                        ...details,
                        id: details.id || resolvedCampId,
                        venueId: details.venueId || resolvedVenueId || details.id,
                        holidayCampId: details.holidayCampId || resolvedCampId,
                        paymentPlanId: draftData.paymentPlanId || paymentPreview?.plan?.id || details.paymentPlanId,
                        classId: draftData.students?.[0]?.classScheduleId || paymentPreview?.classId || details.classId,
                        className: paymentPreview?.classSchedule?.className || details.className,
                        time: previewClassTime || details.time,
                        price: previewPrice != null ? Number(previewPrice) : details.price,
                        name: paymentPreview?.venue?.name || details.name,
                    };
                    setSelectedCamp(campObj);
                    setCampDetails(details);
                    try {
                        sessionStorage.setItem('holiday_camp_selected', JSON.stringify(campObj));
                        sessionStorage.setItem('holiday_camp_details', JSON.stringify(details));
                    } catch (_) {}
                }
            } catch (err) {
                console.warn('[useCampBooking] Could not fetch camp details from draft:', err);
                const fallbackCamp = {
                    id: resolvedCampId,
                    venueId: resolvedVenueId || resolvedCampId,
                    holidayCampId: resolvedCampId,
                    paymentPlanId: draftData.paymentPlanId || paymentPreview?.plan?.id,
                    classId: draftData.students?.[0]?.classScheduleId || paymentPreview?.classId,
                    className: paymentPreview?.classSchedule?.className,
                    time: previewClassTime,
                    price: previewPrice != null ? Number(previewPrice) : BASE_CAMP_PRICE,
                    name: paymentPreview?.venue?.name || paymentPreview?.holidayCamp?.name || 'Holiday Camp',
                    area: paymentPreview?.venue?.area || '',
                };
                setSelectedCamp((prev) => prev || fallbackCamp);
                try {
                    sessionStorage.setItem('holiday_camp_selected', JSON.stringify(fallbackCamp));
                } catch (_) {}
            }
        }

        const firstStudent = Array.isArray(draftData.students) ? draftData.students[0] : null;
        if (firstStudent) {
            const fullName = `${firstStudent.studentFirstName || firstStudent.firstName || ''} ${firstStudent.studentLastName || firstStudent.lastName || ''}`.trim();
            setSelectedChild({
                ...firstStudent,
                firstName: firstStudent.studentFirstName || firstStudent.firstName || '',
                lastName: firstStudent.studentLastName || firstStudent.lastName || '',
                name: fullName,
            });
        }

        if (draftData.uniformOption === 'add_uniform' || draftData.includeUniform === true) {
            setUniformChoice('new');
        } else if (draftData.uniformOption === 'existing_uniform' || draftData.includeUniform === false) {
            setUniformChoice('existing');
        }
        if (draftData.uniformSize) {
            setUniformSize(draftData.uniformSize);
        }

        const addr = draftData.uniformDeliveryAddress || {};
        const pData = adminData || (() => {
            try { return JSON.parse(localStorage.getItem('parentData') || '{}'); } catch { return {}; }
        })();

        setDeliveryAddress((prev) => ({
            ...prev,
            buildingNumber: addr.buildingNumber ?? prev.buildingNumber ?? '',
            line1: addr.line1 || pData.line1 || pData.address || prev.line1 || '',
            street: addr.line1 || addr.street || pData.street || prev.street || '',
            city: addr.city || pData.city || prev.city || '',
            postcode: addr.postcode || pData.postcode || pData.postal_code || prev.postcode || '',
            country: addr.country || prev.country || 'GB',
        }));

        const fullParentName = `${pData.firstName || ''} ${pData.lastName || ''}`.trim();
        const billingLine = addr.line1 || pData.line1 || pData.address || pData.street || '';
        setPaymentData((prev) => ({
            ...prev,
            nameOnCard: prev.nameOnCard || fullParentName,
            billingAddress: prev.billingAddress || billingLine,
            line1: prev.line1 || billingLine,
            city: prev.city || addr.city || pData.city || '',
            postcode: prev.postcode || addr.postcode || pData.postcode || pData.postal_code || '',
        }));
    }, []);

    // Handle one-time handoff (?code=) and page refresh restoration
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const codeFromUrl = params.get('code');
        const shortCodeFromUrl = params.get('short_code');
        const campIdFromUrl = params.get('campId');

        if (codeFromUrl) {
            if (processedHandoffRef.current === codeFromUrl) return;
            processedHandoffRef.current = codeFromUrl;

            const runHandoff = async () => {
                setDraftLoading(true);
                setDraftError(null);
                localStorage.removeItem('parentToken');
                localStorage.removeItem('token');
                localStorage.removeItem('parentData');
                if (typeof setProfile === 'function') setProfile(null);

                try {
                    const res = await exchangeHandoff({
                        code: codeFromUrl,
                        shortCode: shortCodeFromUrl || undefined,
                    });

                    const token = res?.token || res?.data?.token;
                    const admin = res?.data?.admin || res?.admin || res?.data?.parent;
                    const draft = res?.data?.draft || res?.draft || res?.data;
                    const paymentPreview = res?.data?.paymentPreview || res?.paymentPreview || null;

                    if (token) {
                        localStorage.setItem('parentToken', token);
                        localStorage.setItem('token', token);
                    }
                    if (admin) {
                        localStorage.setItem('parentData', JSON.stringify(admin));
                        if (admin.email) localStorage.setItem('parentEmail', admin.email);
                    }
                    if (typeof fetchProfileData === 'function') {
                        fetchProfileData();
                    }

                    if (draft) {
                        try {
                            sessionStorage.setItem('holiday_camp_draft', JSON.stringify({ draft, paymentPreview }));
                        } catch (_) {}
                    }

                    const redirectFor =
                        params.get('redirect_for') ||
                        res?.data?.redirectFor ||
                        paymentPreview?.serviceType;

                    if (redirectFor === 'holiday_camp_waiting_list') {
                        const wlParams = new URLSearchParams();
                        const student0 = draft?.payload?.students?.[0] || draft?.students?.[0];
                        const childName = student0
                            ? `${student0.studentFirstName || student0.firstName || ''} ${student0.studentLastName || student0.lastName || ''}`.trim()
                            : '';
                        if (childName) wlParams.set('childName', childName);
                        if (paymentPreview?.holidayCamp?.name) wlParams.set('campName', paymentPreview.holidayCamp.name);
                        if (paymentPreview?.venue?.name) wlParams.set('venueName', paymentPreview.venue.name);
                        if (admin?.email) wlParams.set('email', admin.email);
                        const bookingId = params.get('booking_id') || res?.data?.holidayBookingId;
                        if (bookingId) wlParams.set('booking_id', String(bookingId));
                        const wlQs = wlParams.toString();
                        navigate(wlQs ? `/holiday-waiting-list/confirmed?${wlQs}` : '/holiday-waiting-list/confirmed', { replace: true });
                        return;
                    }

                    await hydrateFromHolidayDraft(draft, admin, paymentPreview);

                    const nextParams = new URLSearchParams();
                    const resolvedShortCode = res?.data?.shortCode || draft?.shortCode || shortCodeFromUrl;
                    if (resolvedShortCode) nextParams.set('short_code', resolvedShortCode);
                    const resolvedCampId =
                        draft?.payload?.holidayCampId ||
                        draft?.draftData?.holidayCampId ||
                        draft?.holidayCampId ||
                        paymentPreview?.holidayCampId ||
                        campIdFromUrl;
                    if (resolvedCampId) nextParams.set('campId', String(resolvedCampId));
                    const qs = nextParams.toString();
                    navigate(qs ? `${location.pathname}?${qs}` : location.pathname, { replace: true });
                } catch (err) {
                    console.error('[useCampBooking] exchange-handoff failed:', err);
                    if (err?.status === 410) {
                        setDraftError({
                            type: 'expired',
                            message: err?.message || 'Your handoff link has expired. Please start your holiday camp booking again.',
                        });
                    } else {
                        setDraftError({
                            type: 'error',
                            message: err?.message || 'Unable to load your holiday camp booking draft.',
                        });
                    }
                } finally {
                    setDraftLoading(false);
                }
            };

            runHandoff();
            return;
        }

        // Refresh / direct return: restore saved draft from sessionStorage or ?campId=
        try {
            const savedDraft = sessionStorage.getItem('holiday_camp_draft');
            if (savedDraft) {
                const parsed = JSON.parse(savedDraft);
                hydrateFromHolidayDraft(parsed?.draft || parsed, null, parsed?.paymentPreview || null);
            } else if (!selectedCamp && campIdFromUrl) {
                fetchHolidayCampById(campIdFromUrl)
                    .then((details) => {
                        if (details) {
                            setSelectedCamp(details);
                            setCampDetails(details);
                        }
                    })
                    .catch(() => {});
            }
        } catch (_) {}
        setDraftLoading(false);
    }, [location.search, location.pathname, navigate, hydrateFromHolidayDraft, fetchProfileData, setProfile]);

    // Uniform product fetched from GET /api/parent/holiday/uniform-product
    const [uniformProduct, setUniformProduct] = useState(null);
    const [isUniformLoading, setIsUniformLoading] = useState(false);

    useEffect(() => {
        if (draftLoading) return;
        let isMounted = true;
        setIsUniformLoading(true);
        fetchHolidayUniformProduct()
            .then((data) => {
                if (isMounted && data) {
                    setUniformProduct(data);
                    console.log('[useCampBooking] Uniform product fetched from API:', data);
                }
            })
            .catch((err) => {
                console.warn('[useCampBooking] Failed to fetch holiday uniform product:', err);
            })
            .finally(() => {
                if (isMounted) setIsUniformLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [draftLoading]);

    // Pricing
    const basePrice = selectedCamp?.price != null ? Number(selectedCamp.price) : BASE_CAMP_PRICE;
    const uniformPrice = uniformChoice === 'new' ? Number(uniformProduct?.price ?? UNIFORM_PRICE) : 0.0;
    const memberCredit = MEMBER_CREDIT;

    // Derived discount amount
    const discountAmount = appliedDiscount?.data?.discountAmount ??
        appliedDiscount?.data?.discount ??
        appliedDiscount?.data?.finalPrice ??
        appliedDiscount?.discountAmount ??
        appliedDiscount?.discount ??
        (appliedDiscount?.data?.percentage ? (basePrice * Number(appliedDiscount.data.percentage)) / 100 : 0);

    const discountVal = Number(discountAmount || 0);
    const totalToday = Math.max(0, basePrice + uniformPrice - memberCredit - discountVal);

    const handleStartBooking = async (camp, group) => {
        if (camp) {
            const selectedClass = group || camp.groups?.[0] || null;
            const updatedCamp = {
                ...camp,
                selectedGroup: selectedClass,
                classId: selectedClass?.id || selectedClass?.classId,
                className: selectedClass?.label,
                groupAge: selectedClass?.age,
                time: selectedClass?.time || camp.time,
                price: camp.price != null ? Number(camp.price) : BASE_CAMP_PRICE,
            };
            setSelectedCamp(updatedCamp);
            try {
                sessionStorage.setItem('holiday_camp_selected', JSON.stringify(updatedCamp));
            } catch (_) {}

            const campId = camp.venueId || camp.id;
            if (campId) {
                try {
                    const details = await fetchHolidayCampById(campId);
                    if (details) {
                        setCampDetails(details);
                        try {
                            sessionStorage.setItem('holiday_camp_details', JSON.stringify(details));
                        } catch (_) {}
                    }
                } catch (err) {
                    console.warn(`Could not load details for camp ${campId}:`, err);
                }
            }
        }
        setBookingStep(1);
        setViewMode('booking');
        navigate('/holiday-camps/booking');
    };

    /**
     * Hit POST /api/parent/holiday/book-a-camp with full dynamic payload
     */
    const handleConfirmPayment = async () => {
        setIsSubmitting(true);
        try {
            const parentData = JSON.parse(localStorage.getItem("parentData") || "{}");

            // Extract child details
            const childName = (typeof selectedChild === 'string' ? selectedChild : selectedChild?.name) || 'Child';
            const nameParts = childName.trim().split(' ');
            const firstName = selectedChild?.firstName || nameParts[0] || 'Child';
            const lastName = selectedChild?.lastName || (nameParts.length > 1 ? nameParts.slice(1).join(' ') : (parentData.lastName || ''));

            const isNewUniform = uniformChoice === 'new';

            const namePartsOnCard = (paymentData?.nameOnCard || `${parentData.firstName || ''} ${parentData.lastName || ''}`).trim().split(' ');
            const cardFirst = namePartsOnCard[0] || parentData.firstName || "";
            const cardLast = namePartsOnCard.length > 1 ? namePartsOnCard.slice(1).join(' ') : (parentData.lastName || "");

            const cleanCardNum = (paymentData?.cardNumber || "").replace(/\s/g, "");
            const cleanExpiry = (paymentData?.expiryDate || "").replace(/\s|\//g, "");
            const cleanCvc = (paymentData?.securityCode || paymentData?.cvc || "").trim();

            // Validate card payment details
            if (!paymentData?.nameOnCard?.trim()) {
                showError("Payment Details Required", "Please enter the name on your card.");
                setIsSubmitting(false);
                return;
            }
            if (!cleanCardNum || cleanCardNum.length < 15) {
                showError("Payment Details Required", "Please enter a valid card number.");
                setIsSubmitting(false);
                return;
            }
            if (!cleanExpiry || cleanExpiry.length < 4) {
                showError("Payment Details Required", "Please enter a valid card expiry date (MM / YY).");
                setIsSubmitting(false);
                return;
            }
            if (!cleanCvc || cleanCvc.length < 3) {
                showError("Payment Details Required", "Please enter the 3-digit security code (CVC).");
                setIsSubmitting(false);
                return;
            }

            const billingLine1 = (paymentData?.line1 || deliveryAddress?.street || deliveryAddress?.line1 || parentData.address || parentData.line1 || '').trim();
            const billingCity = (paymentData?.city || deliveryAddress?.city || parentData.city || '').trim();
            const billingPostcode = (paymentData?.postcode || deliveryAddress?.postcode || parentData.postcode || '').trim();

            if (!billingLine1) {
                showError("Billing Address Required", "Please enter your billing address line 1.");
                setIsSubmitting(false);
                return;
            }
            if (!billingCity) {
                showError("Billing Address Required", "Please enter your billing city.");
                setIsSubmitting(false);
                return;
            }
            if (!billingPostcode) {
                showError("Billing Address Required", "Please enter your billing postcode.");
                setIsSubmitting(false);
                return;
            }

            const parentFirst = parentData.firstName || parentData.parentFirstName || cardFirst || "Parent";
            const parentLast = parentData.lastName || parentData.parentLastName || cardLast || "Guardian";
            const parentEmail = parentData.email || parentData.parentEmail || localStorage.getItem("parentEmail") || "";
            const parentPhone = parentData.phone || parentData.phoneNumber || parentData.parentPhoneNumber || localStorage.getItem("parentPhone") || "";

            const uniformCost = isNewUniform ? Number(uniformProduct?.price ?? 15) : 0;

            // Construct payload according to backend specification
            const payload = {
                venueId: Number(selectedCamp?.venueId || selectedCamp?.id || 1),
                holidayCampId: Number(selectedCamp?.holidayCampId || selectedCamp?.holidayCamps?.[0]?.id || 1),
                paymentPlanId: Number(selectedCamp?.paymentPlanId || selectedCamp?.paymentGroups?.[0]?.holidayPaymentPlans?.[0]?.id || selectedCamp?.holidayPaymentPlans?.[0]?.id || 1),
                totalStudents: 1,
                includeUniform: isNewUniform,
                uniformAmount: uniformCost,
                uniformProductId: isNewUniform ? (uniformProduct?.id || null) : null,
                uniformOption: isNewUniform ? 'add_uniform' : 'existing_uniform',
                uniformSize: isNewUniform ? uniformSize : null,
                discountCode: discountCode?.trim() || null,
                discountId: appliedDiscount?.data?.id || appliedDiscount?.id || null,
                students: [
                    {
                        studentFirstName: firstName,
                        studentLastName: lastName,
                        dateOfBirth: selectedChild?.dateOfBirth || selectedChild?.dob || "2018-01-01",
                        age: Number(selectedChild?.age) || 6,
                        gender: selectedChild?.gender || "male",
                        medicalInformation: selectedChild?.medicalInformation || selectedChild?.medicalInfo || "NA",
                        classScheduleId: Number(selectedCamp?.classId || selectedCamp?.selectedGroup?.id || selectedCamp?.classes?.[0]?.id || 1),
                        size: isNewUniform ? uniformSize : (selectedChild?.size || "M"),
                    }
                ],
                parents: [
                    {
                        parentFirstName: parentFirst,
                        parentLastName: parentLast,
                        parentEmail: parentEmail,
                        parentPhoneNumber: parentPhone,
                        relationToChild: parentData.relationToChild || "Parent",
                        howDidYouHear: parentData.howDidYouHear || "Online",
                    }
                ],
                emergency: {
                    emergencyFirstName: parentData.emergencyFirstName || parentFirst,
                    emergencyLastName: parentData.emergencyLastName || parentLast,
                    emergencyPhoneNumber: parentData.emergencyPhoneNumber || parentPhone,
                    emergencyRelation: parentData.emergencyRelation || "Parent",
                },
                payment: {
                    firstName: cardFirst,
                    lastName: cardLast,
                    email: parentEmail,
                    cardNumber: cleanCardNum,
                    expiryDate: cleanExpiry,
                    securityCode: cleanCvc,
                    billingAddress: `${billingLine1}, ${billingCity} ${billingPostcode}`.trim(),
                    line1: billingLine1,
                    city: billingCity,
                    postcode: billingPostcode,
                },
                uniformDeliveryAddress: {
                    buildingNumber: deliveryAddress?.buildingNumber || "",
                    line1: deliveryAddress?.line1 || deliveryAddress?.street || billingLine1,
                    city: deliveryAddress?.city || billingCity,
                    postcode: deliveryAddress?.postcode || billingPostcode,
                    country: deliveryAddress?.country || "GB",
                }
            };

            const { parentId } = getParentAuth();
            const parentAdminId = parentId || parentData?.id || parentData?._id || parentData?.parentAdminId || null;
            const result = await bookHolidayCamp(payload, parentAdminId);
            try {
                sessionStorage.removeItem('holiday_camp_draft');
                sessionStorage.removeItem('holiday_camp_selected');
            } catch (_) {}
            showSuccess(
                "Booking Successful!",
                result?.message || "Holiday camp booked successfully"
            );
            setViewMode('booked');
            navigate('/holiday-camps/booked');
        } catch (error) {
            console.error("book-a-camp error:", error);
            showError("Booking Failed", error?.message || "Failed to book holiday camp");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePrevStep = () => {
        if (bookingStep > 1) {
            setBookingStep(bookingStep - 1);
        } else {
            setViewMode('listing');
            navigate('/holiday-camps');
        }
    };

    /**
     * Hit POST /api/open/discount/apply/holiday
     * Body: { code, price }
     */
    const handleApplyDiscount = async () => {
        if (!discountCode || !discountCode.trim()) {
            showError('Discount Code Required', 'Please enter a discount code.');
            return;
        }
        setIsDiscountLoading(true);
        try {
            const result = await applyHolidayDiscount({
                code: discountCode.trim(),
                price: Number(basePrice) || 35
            });

            if (result && result.status !== false) {
                setAppliedDiscount(result);
                showSuccess('Discount Applied!', result?.message || 'Discount has been applied to your booking.');
            } else {
                setAppliedDiscount(null);
                showError('Invalid Discount', result?.message || result?.error || 'Invalid discount code.');
            }
        } catch (err) {
            console.error('Holiday discount error:', err);
            setAppliedDiscount(null);
            showError('Discount Error', err?.message || 'Failed to apply discount code.');
        } finally {
            setIsDiscountLoading(false);
        }
    };


    /**
     * Hit POST /api/parent/holiday/waiting-list/create
     */
    const handleAddToWaitlist = async (campOverride, groupOverride, childOverride) => {
        setIsSubmitting(true);
        try {
            const parentData = JSON.parse(localStorage.getItem("parentData") || "{}");
            const targetCamp = campOverride || selectedCamp;
            const targetGroup = groupOverride || targetCamp?.selectedGroup || targetCamp?.groups?.[0];
            const child = childOverride || selectedChild;

            const childName = (typeof child === 'string' ? child : child?.name || child?.firstName) || 'Vishal Kumar';
            const nameParts = childName.trim().split(' ');
            const firstName = (typeof child === 'object' && child?.firstName) || nameParts[0] || 'Vishal';
            const lastName = (typeof child === 'object' && child?.lastName) || (nameParts.length > 1 ? nameParts.slice(1).join(' ') : (parentData.lastName || 'Kumar'));

            let dob = (typeof child === 'object' && (child?.dateOfBirth || child?.dob)) || "2020-02-25";
            if (dob && dob.includes('/')) {
                const parts = dob.split('/');
                if (parts.length === 3 && parts[2].length === 4) {
                    dob = `${parts[2]}-${String(parts[1]).padStart(2, '0')}-${String(parts[0]).padStart(2, '0')}`;
                }
            }

            const rawGender = (typeof child === 'object' && child?.gender ? child.gender : 'male').toLowerCase();
            const gender = (rawGender === 'female' || rawGender === 'girl') ? 'female' : 'male';

            const payload = {
                venueId: Number(targetCamp?.venueId || targetCamp?.id || 1),
                holidayCampId: Number(targetCamp?.holidayCampId || targetCamp?.holidayCamps?.[0]?.id || 1),
                totalStudents: 1,
                students: [
                    {
                        studentFirstName: firstName,
                        studentLastName: lastName,
                        dateOfBirth: dob,
                        age: Number(typeof child === 'object' && child?.age ? child.age : 6) || 6,
                        gender,
                        medicalInformation: (typeof child === 'object' && (child?.medicalInformation || child?.medicalInfo)) || "NA",
                        classScheduleId: Number(targetGroup?.id || targetGroup?.classId || targetCamp?.classId || 2),
                    }
                ],
                parents: [
                    {
                        parentFirstName: parentData.firstName || parentData.parentFirstName || "Veena",
                        parentLastName: parentData.lastName || parentData.parentLastName || "Devi",
                        parentEmail: parentData.email || parentData.parentEmail || "kapilakshu848@gmail.com",
                        parentPhoneNumber: parentData.phone || parentData.parentPhoneNumber || "07123456789",
                        relationToChild: parentData.relationToChild || "Mother",
                        howDidYouHear: parentData.howDidYouHear || "Google",
                    }
                ],
                emergency: {
                    emergencyFirstName: parentData.emergencyFirstName || parentData.firstName || "Veena",
                    emergencyLastName: parentData.emergencyLastName || parentData.lastName || "Devi",
                    emergencyPhoneNumber: parentData.emergencyPhoneNumber || parentData.phone || "07123456789",
                    emergencyRelation: parentData.emergencyRelation || "Mother",
                }
            };

            const result = await createHolidayWaitingList(payload);
            showSuccess(
                "Added to Waiting List!",
                result?.message || "Successfully added to the holiday camp waiting list."
            );
            return result;
        } catch (error) {
            console.error("Holiday waiting list error:", error);
            showError("Waiting List Error", error?.message || "Failed to join waiting list.");
            throw error;
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        viewMode,
        setViewMode,
        bookingStep,
        setBookingStep,
        listTab,
        setListTab,
        selectedCamp,
        setSelectedCamp,
        campDetails,
        selectedChild,
        setSelectedChild,
        uniformChoice,
        setUniformChoice,
        uniformSize,
        setUniformSize,
        deliveryAddress,
        setDeliveryAddress,
        paymentData,
        setPaymentData,
        agreedTerms,
        setAgreedTerms,
        photoConsent,
        setPhotoConsent,
        discountCode,
        setDiscountCode,
        appliedDiscount,
        setAppliedDiscount,
        isDiscountLoading,
        discountAmount: discountVal,
        isWaitlistModalOpen,
        setIsWaitlistModalOpen,
        isSubmitting,
        draftLoading,
        draftError,
        uniformProduct,
        isUniformLoading,
        basePrice,
        uniformPrice,
        memberCredit,
        totalToday,
        handleStartBooking,
        handleConfirmPayment,
        handlePrevStep,
        handleApplyDiscount,
        handleAddToWaitlist,
    };
};

export default useCampBooking;
