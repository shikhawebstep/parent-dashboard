import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Check, Target } from 'lucide-react';
import Loader from '../../Loader';
import { showSuccess, showError } from '../../../../utils/swalHelper';
import { useSavedStudents } from '../../booking/SavedChildrenSelector';
import { useProfile } from '../../../context/ProfileContext';
import { createHolidayWaitingList, createWaitingListBooking } from '../../../services/venueService';

export const WaitingListModal = ({
    isOpen,
    onClose,
    camp,
    group,
    venue,
    classItem,
    selectedClass,
    isWeekly,
    onSuccess,
}) => {
    const savedStudents = useSavedStudents();
    const { profile } = useProfile();
    const [selectedChildId, setSelectedChildId] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const displayStudents = Array.isArray(savedStudents) ? savedStudents : [];

    const activeVenue = venue || camp;
    const activeClass = selectedClass || classItem || group;
    const isWeeklyClass = isWeekly ?? !(camp?.holidayCampId || camp?.holidayCamps?.length > 0 || camp?.holidayCampDates?.length > 0);

    const groupName = activeClass?.className || activeClass?.label || activeClass?.name || activeClass?.ageGroup || "Class";
    const ageGroup = activeClass?.age || (activeClass?.minAge != null && activeClass?.maxAge != null ? `${activeClass.minAge}–${activeClass.maxAge} years` : (activeClass?.ageGroup || ""));
    const subtitle = ageGroup
        ? `${groupName} · ${ageGroup} is fully booked. Join the queue and we'll tell you.`
        : `${groupName} is fully booked. Join the queue and we'll tell you.`;

    useEffect(() => {
        if (!selectedChildId && displayStudents.length > 0) {
            setSelectedChildId(String(displayStudents[0].id || displayStudents[0].name));
        }
    }, [selectedChildId, displayStudents]);

    if (!isOpen) return null;

    const selectedChildObj = displayStudents.find(
        (s) => String(s.id) === String(selectedChildId) || s.name === selectedChildId
    ) || displayStudents[0] || null;
    const selectedChildName = selectedChildObj?.name || selectedChildObj?.firstName || '';

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!selectedChildObj) {
            showError('No child selected', 'Please add or select a child to join the waiting list.');
            return;
        }

        const venueId = Number(activeVenue?.venueId || activeVenue?.id || camp?.venueId || camp?.id);
        const classScheduleId = Number(
            activeClass?.classScheduleId ||
            activeClass?.classId ||
            activeClass?.id ||
            activeClass?.rawClass?.id ||
            group?.id ||
            group?.classId
        );

        if (!venueId || !classScheduleId) {
            showError('Unable to join waiting list', 'Venue or class details are missing. Please try again.');
            return;
        }

        setSubmitting(true);
        try {
            const parentData = JSON.parse(localStorage.getItem("parentData") || "{}");
            const parent = profile || parentData;

            // Student Name
            const nameParts = selectedChildName.trim().split(' ');
            const firstName = selectedChildObj?.firstName || selectedChildObj?.studentFirstName || nameParts[0] || '';
            const lastName = selectedChildObj?.lastName || selectedChildObj?.studentLastName || (nameParts.length > 1 ? nameParts.slice(1).join(' ') : '');

            // Format dateOfBirth: YYYY-MM-DD
            let dob = selectedChildObj?.dateOfBirth || selectedChildObj?.dob || '';
            if (!dob && selectedChildObj?.dobYear && selectedChildObj?.dobMonth && selectedChildObj?.dobDay) {
                dob = `${selectedChildObj.dobYear}-${String(selectedChildObj.dobMonth).padStart(2, '0')}-${String(selectedChildObj.dobDay).padStart(2, '0')}`;
            } else if (dob && dob.includes('/')) {
                const parts = dob.split('/');
                if (parts.length === 3) {
                    if (parts[2].length === 4) {
                        dob = `${parts[2]}-${String(parts[1]).padStart(2, '0')}-${String(parts[0]).padStart(2, '0')}`;
                    } else if (parts[0].length === 4) {
                        dob = `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
                    }
                }
            }

            let age = Number(selectedChildObj?.age);
            if (!age && dob) {
                const birth = new Date(dob);
                if (!Number.isNaN(birth.getTime())) {
                    const today = new Date();
                    age = today.getFullYear() - birth.getFullYear();
                    const m = today.getMonth() - birth.getMonth();
                    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
                }
            }

            const rawGender = (selectedChildObj?.gender || '').toLowerCase();
            const gender = (rawGender === 'female' || rawGender === 'girl')
                ? 'female'
                : (rawGender === 'male' || rawGender === 'boy')
                ? 'male'
                : rawGender;

            const pFirst = parentData.firstName || parentData.parentFirstName || parent?.firstName || parent?.parentFirstName || "";
            const pLast = parentData.lastName || parentData.parentLastName || parent?.lastName || parent?.parentLastName || "";
            const pEmail = parentData.email || parentData.parentEmail || parent?.email || parent?.parentEmail || "";
            const pPhone = parentData.phone || parentData.phoneNumber || parentData.parentPhoneNumber || parent?.phone || parent?.phoneNumber || "";
            const relation = parentData.relationToChild || parentData.relationship || parent?.relationToChild || "";

            const payload = {
                venueId,
                classScheduleId,
                trialDate: activeVenue?.trialDate || activeVenue?.startDate || new Date().toISOString().split('T')[0],
                totalStudents: 1,
                students: [
                    {
                        studentFirstName: firstName,
                        studentLastName: lastName,
                        dateOfBirth: dob,
                        age: age || undefined,
                        gender,
                        medicalInformation: selectedChildObj?.medicalInformation || selectedChildObj?.medicalInfo || selectedChildObj?.medicalDetails || "",
                        classScheduleId,
                    }
                ],
                parents: [
                    {
                        parentFirstName: pFirst,
                        parentLastName: pLast,
                        parentEmail: pEmail,
                        parentPhoneNumber: pPhone,
                        relationToChild: relation,
                        howDidYouHear: parentData.howDidYouHear || parentData.hearAbout || "",
                    }
                ],
                emergency: {
                    emergencyFirstName: parentData.emergencyFirstName || pFirst,
                    emergencyLastName: parentData.emergencyLastName || pLast,
                    emergencyPhoneNumber: parentData.emergencyPhoneNumber || pPhone,
                    emergencyRelation: parentData.emergencyRelation || parent?.emergencyRelation || relation,
                }
            };

            let result;
            if (isWeeklyClass) {
                result = await createWaitingListBooking(payload);
            } else {
                const holidayCampId = Number(
                    camp?.holidayCampId ||
                    camp?.holidayCamps?.[0]?.id ||
                    camp?.raw?.holidayCamps?.[0]?.id ||
                    activeVenue?.holidayCampId ||
                    activeVenue?.holidayCamps?.[0]?.id
                );
                if (!holidayCampId) {
                    showError('Unable to join waiting list', 'Holiday camp details are missing. Please try again.');
                    return;
                }
                payload.holidayCampId = holidayCampId;
                result = await createHolidayWaitingList(payload);
            }

            showSuccess(
                'Added to Waiting List!',
                result?.message || `We've added ${firstName} to the queue for ${groupName}${ageGroup ? ` (${ageGroup})` : ''}. If a spot opens up, we'll text and email you!`
            );
            onSuccess?.(result);
            onClose();
        } catch (err) {
            console.error("Waiting list error:", err);
            showError('Unable to join waiting list', err?.message || 'Something went wrong. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#061838]/60 backdrop-blur-[2px] animate-fadeIn"
            role="dialog"
            aria-modal="true"
        >
            <div className="bg-white w-full max-w-[480px] rounded-t-[32px] sm:rounded-[32px] p-5 sm:p-8 shadow-2xl relative overflow-hidden animate-slideUp sm:animate-scaleIn max-h-[90vh] overflow-y-auto">
                {/* Mobile Handle bar */}
                <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-3 sm:hidden" />

                {/* Close Button */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#797A88] hover:text-[#042C89] flex items-center justify-center transition-colors cursor-pointer"
                >
                    <X size={16} strokeWidth={2.5} />
                </button>

                {/* Header */}
                <div className="mb-5 pr-8">
                    <h2 className="text-[22px] font-bold text-[#042C89] leading-tight">
                        Join the waiting list?
                    </h2>
                    <p className="text-[12px] sm:text-[13px] text-[#797A88] font-medium mt-1 leading-snug">
                        {subtitle}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Children List */}
                    <div className="space-y-2.5">
                        {displayStudents.length > 0 ? (
                            displayStudents.map((child, idx) => {
                                const childKey = String(child.id || child.name);
                                const isSelected = String(selectedChildId) === String(childKey);
                                const avatarColor = idx % 2 === 0 ? 'bg-[#00A6E3]' : 'bg-[#00D084]';

                                return (
                                    <div
                                        key={childKey}
                                        onClick={() => setSelectedChildId(childKey)}
                                        className={`flex items-center justify-between p-3.5 sm:p-4 rounded-2xl transition-all cursor-pointer ${
                                            isSelected
                                                ? 'bg-white border-2 border-[#042C89] shadow-xs'
                                                : 'bg-white border border-[#E2E8F0] hover:border-slate-300'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            {/* Circular Avatar */}
                                            <div className={`w-9 h-9 rounded-full ${child.avatarBg || avatarColor} text-white flex items-center justify-center text-[14px] font-bold shrink-0`}>
                                                {child.initial || (child.name ? child.name[0] : (child.firstName ? child.firstName[0] : 'C'))}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-[14px] font-bold text-[#042C89] truncate">
                                                    {child.name || child.firstName} {child.age ? `· age ${child.age}` : ''}
                                                </div>
                                                <div className="text-[12px] text-[#797A88] font-medium mt-0.5 truncate">
                                                    {ageGroup ? `${ageGroup} · ` : ''}{groupName}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Radio indicator */}
                                        <div className="shrink-0 ml-3">
                                            {isSelected ? (
                                                <div className="w-6 h-6 rounded-full bg-[#042C89] text-white flex items-center justify-center">
                                                    <Check size={14} strokeWidth={3} />
                                                </div>
                                            ) : (
                                                <div className="w-6 h-6 rounded-full border-2 border-[#CBD5E1]" />
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="bg-white rounded-2xl py-8 px-6 text-center border border-[#E2E8F0]">
                                <p className="text-[14px] font-semibold text-[#797A88]">
                                    No children found
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Notice Box */}
                    <div className="bg-[#F0F2F7] rounded-2xl p-4 flex items-center gap-3.5">
                        <div className="w-8 h-8 rounded-full bg-[#2B2D42] flex items-center justify-center shrink-0 text-white">
                            <Target size={16} strokeWidth={2.5} />
                        </div>
                        <div className="min-w-0 text-left">
                            <p className="text-[12px] font-bold text-[#1E293B] leading-tight">
                                If a place opens, we text + email you.
                            </p>
                            <p className="text-[11px] text-[#64748B] font-medium mt-0.5 leading-snug">
                                You&apos;ll have 3 hours to book (offers go out 7am – 7pm).
                            </p>
                        </div>
                    </div>

                    {/* Submit & Cancel Buttons */}
                    <div className="pt-1">
                        <button
                            type="submit"
                            disabled={submitting || displayStudents.length === 0}
                            className="w-full py-3.5 px-6 rounded-full bg-[#00D084] hover:bg-[#00b875] text-white text-[14px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {submitting ? (
                                <>
                                    <Loader inline size="w-4 h-4" />
                                    <span>Joining queue...</span>
                                </>
                            ) : (
                                <>
                                    <span>Join the waiting list</span>
                                    <ArrowRight size={16} strokeWidth={2.5} />
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full text-center text-[#00A6E3] hover:underline text-[13px] font-bold mt-3.5 cursor-pointer block"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default WaitingListModal;