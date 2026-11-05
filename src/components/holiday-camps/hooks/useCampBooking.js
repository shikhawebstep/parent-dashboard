import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE_CAMP_PRICE, UNIFORM_PRICE, MEMBER_CREDIT } from '../constants/campData';
import { showSuccess, showError } from '../../../../utils/swalHelper';
import { fetchHolidayCampById, bookHolidayCamp, applyHolidayDiscount, createHolidayWaitingList } from '../../../services/venueService';

export const useCampBooking = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const isBookedUrl = location.pathname.includes('/booked');
    const isBookingUrl = location.pathname.includes('/booking');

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
                buildingNumber: pData.buildingNumber || pData.houseNumber || "10",
                line1: pData.line1 || pData.address || pData.street || "Downing Street",
                city: pData.city || "London",
                postcode: pData.postcode || pData.postal_code || "SW1A 2AA",
                country: "GB",
            };
        } catch (_) {
            return {
                buildingNumber: "10",
                line1: "Downing Street",
                city: "London",
                postcode: "SW1A 2AA",
                country: "GB",
            };
        }
    });

    // Dynamic payment state
    const [paymentData, setPaymentData] = useState(() => {
        try {
            const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
            return {
                nameOnCard: `${pData.firstName || 'Veena'} ${pData.lastName || 'Devi'}`.trim(),
                cardNumber: "",
                expiryDate: "",
                securityCode: "",
                billingAddress: pData.address || pData.line1 || "10 Downing Street, London",
                line1: pData.line1 || pData.address || "10 Downing Street",
                city: pData.city || "London",
                postcode: pData.postcode || pData.postal_code || "SW1A 2AA",
            };
        } catch (_) {
            return {
                nameOnCard: "Veena Devi",
                cardNumber: "",
                expiryDate: "",
                securityCode: "",
                billingAddress: "10 Downing Street, London",
                line1: "10 Downing Street",
                city: "London",
                postcode: "SW1A 2AA",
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

    // Pricing
    const basePrice = selectedCamp?.price != null ? Number(selectedCamp.price) : BASE_CAMP_PRICE;
    const uniformPrice = uniformChoice === 'new' ? UNIFORM_PRICE : 0.0;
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
            const childName = (typeof selectedChild === 'string' ? selectedChild : selectedChild?.name) || 'Vishal Kumar';
            const nameParts = childName.trim().split(' ');
            const firstName = nameParts[0] || 'Vishal';
            const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : (parentData.lastName || 'Kumar');

            const isNewUniform = uniformChoice === 'new';

            const namePartsOnCard = (paymentData?.nameOnCard || `${parentData.firstName || 'Veena'} ${parentData.lastName || 'Devi'}`).trim().split(' ');
            const cardFirst = namePartsOnCard[0] || parentData.firstName || "Veena";
            const cardLast = namePartsOnCard.length > 1 ? namePartsOnCard.slice(1).join(' ') : (parentData.lastName || "Devi");

            const cleanCardNum = (paymentData?.cardNumber || "").replace(/\s/g, "");
            const cleanExpiry = (paymentData?.expiryDate || "").replace(/\s|\//g, "");
            const cleanCvc = (paymentData?.securityCode || paymentData?.cvc || "").trim();

            // Construct payload according to backend specification
            const payload = {
                venueId: Number(selectedCamp?.venueId || selectedCamp?.id || 1),
                holidayCampId: Number(selectedCamp?.holidayCampId || selectedCamp?.holidayCamps?.[0]?.id || 1),
                paymentPlanId: Number(selectedCamp?.paymentPlanId || selectedCamp?.paymentGroups?.[0]?.holidayPaymentPlans?.[0]?.id || selectedCamp?.holidayPaymentPlans?.[0]?.id || 1),
                totalStudents: 1,
                includeUniform: isNewUniform,
                uniformAmount: isNewUniform ? 15 : 0,
                uniformOption: isNewUniform ? 'add_uniform' : 'existing_uniform',
                uniformSize: isNewUniform ? uniformSize : null,
                discountCode: discountCode?.trim() || null,
                discountId: appliedDiscount?.data?.id || appliedDiscount?.id || null,
                students: [
                    {
                        studentFirstName: firstName,
                        studentLastName: lastName,
                        dateOfBirth: selectedChild?.dateOfBirth || "2020-02-25",
                        age: Number(selectedChild?.age) || 6,
                        gender: selectedChild?.gender || "male",
                        medicalInformation: selectedChild?.medicalInformation || selectedChild?.medicalInfo || "NA",
                        classScheduleId: Number(selectedCamp?.classId || selectedCamp?.selectedGroup?.id || selectedCamp?.classes?.[0]?.id || 1),
                        size: isNewUniform ? uniformSize : (selectedChild?.size || "M"),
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
                },
                payment: {
                    firstName: cardFirst,
                    lastName: cardLast,
                    email: parentData.email || "kapilakshu848@gmail.com",
                    cardNumber: cleanCardNum || "4242424242424242",
                    expiryDate: cleanExpiry || "1228",
                    securityCode: cleanCvc || "123",
                    billingAddress: paymentData?.billingAddress || parentData.address || "10 Downing Street, London",
                    line1: paymentData?.line1 || parentData.line1 || "10 Downing Street",
                    city: paymentData?.city || parentData.city || "London",
                    postcode: paymentData?.postcode || parentData.postcode || "SW1A 2AA",
                },
                uniformDeliveryAddress: {
                    buildingNumber: deliveryAddress?.buildingNumber || parentData.buildingNumber || "10",
                    line1: deliveryAddress?.line1 || deliveryAddress?.street || parentData.line1 || "Downing Street",
                    city: deliveryAddress?.city || parentData.city || "London",
                    postcode: deliveryAddress?.postcode || parentData.postcode || "SW1A 2AA",
                    country: deliveryAddress?.country || "GB",
                }
            };

            const result = await bookHolidayCamp(payload);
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
