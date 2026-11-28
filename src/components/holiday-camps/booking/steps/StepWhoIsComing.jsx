import React, { useEffect } from 'react';
import { Info, ArrowLeft, ArrowRight, Check, Phone, MapPin } from 'lucide-react';
import { useSavedStudents } from '../../../booking/SavedChildrenSelector';
import { useProfile } from '../../../../context/ProfileContext';
import { showSuccess } from '../../../../../utils/swalHelper';

const StepWhoIsComing = ({
    selectedChild = '',
    setSelectedChild,
    onContinue,
    onBack,
}) => {
    const savedStudents = useSavedStudents();
    const { profile } = useProfile();

    const draftChildObj =
        selectedChild && typeof selectedChild === 'object'
            ? {
                id: selectedChild.id || 'draft-child-0',
                name: selectedChild.name || `${selectedChild.studentFirstName || selectedChild.firstName || ''} ${selectedChild.studentLastName || selectedChild.lastName || ''}`.trim(),
                firstName: selectedChild.firstName || selectedChild.studentFirstName || '',
                lastName: selectedChild.lastName || selectedChild.studentLastName || '',
                age: selectedChild.age,
                dateOfBirth: selectedChild.dateOfBirth,
                gender: selectedChild.gender,
                medicalInformation: selectedChild.medicalInformation,
                classScheduleId: selectedChild.classScheduleId,
            }
            : null;

    const displayStudents =
        savedStudents.length > 0
            ? savedStudents
            : draftChildObj
                ? [draftChildObj]
                : [];

    const selectedChildKey =
        typeof selectedChild === 'string'
            ? selectedChild
            : (selectedChild?.id || selectedChild?.name || selectedChild?.firstName || selectedChild?.studentFirstName || '');

    useEffect(() => {
        if (!selectedChild && displayStudents.length > 0) {
            setSelectedChild(displayStudents[0].name || displayStudents[0].firstName || displayStudents[0].id);
        }
    }, [selectedChild, displayStudents, setSelectedChild]);

    const activeChildObj = displayStudents.find(
        (s) => s.id === selectedChildKey || s.name === selectedChildKey || s.firstName === selectedChildKey
    ) || displayStudents[0];

    const emergency = profile?.adminMeta?.emergency || profile?.emergency;
    const emergencyName = emergency?.emergencyFirstName
        ? `${emergency.emergencyFirstName} ${emergency.emergencyLastName || ''} (${emergency.emergencyRelation || 'Dad'})`.trim()
        : 'James Smith (Dad)';
    const emergencyPhone = emergency?.emergencyPhoneNumber || '07700 900456';

    return (
        <div className="pt-2 sm:pt-6">
            {/* Camp Pill Chip */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F4FC] text-[#042C89] text-[11px] sm:text-[12px] font-bold mb-3 sm:mb-4">
                <MapPin size={12} className="shrink-0 text-[#00A6E3]" />
                <span>Easter camp · Wimbledon · 6–9 Apr</span>
            </div>

            {/* Heading */}
            <div>
                <h1 className="text-[26px] sm:text-[36px] font-recline font-bold text-[#042C89] leading-tight block">
                    Who&apos;s coming
                </h1>
                <div className="text-[30px] sm:text-[44px] font-gasoek font-normal text-[#00D084] highlight-line leading-none block mt-0.5 sm:mt-1">
                    to camp?
                </div>
                <p className="text-[12px] sm:text-[16px] text-[#797A88] font-bold mt-2 sm:mt-4 mb-4 sm:mb-6">
                    Pick from your children. Details are already saved.
                </p>
            </div>

            {/* Children Cards */}
            {displayStudents.length === 0 ? (
                <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#D9DEEF] p-6 sm:p-8 text-center space-y-3">
                    <p className="text-[15px] sm:text-[16px] font-bold text-[#042C89]">No saved children found on your account</p>
                    <p className="text-[12px] sm:text-[13px] text-[#797A88]">Please add a child below to continue booking.</p>
                </div>
            ) : (
                <div className="space-y-2.5 sm:space-y-3.5">
                    {displayStudents.map((child, idx) => {
                        const isSelected = selectedChildKey === child.id || selectedChildKey === child.name || selectedChildKey === child.firstName;
                        const avatarBg = idx === 0 ? 'bg-[#00A6E3]' : 'bg-[#00D084]';

                        return (
                            <div
                                key={child.id}
                                onClick={() => setSelectedChild(child.name || child.firstName || child.id)}
                                className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-[24px] transition-all cursor-pointer flex items-center justify-between ${
                                    isSelected
                                        ? 'bg-[#EBF7FD] border-2 border-[#042C89]'
                                        : 'bg-white border border-[#D9DEEF] hover:border-[#B8C1DE]'
                                }`}
                            >
                                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                                    <span
                                        className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full ${child.avatarBg || avatarBg} text-white flex items-center justify-center font-bold text-xs sm:text-sm shrink-0`}
                                    >
                                        {child.initial || (child.name ? child.name[0] : 'C')}
                                    </span>
                                    <div className="min-w-0">
                                        <h4 className="text-[14px] sm:text-[16px] font-bold text-[#042C89] truncate">
                                            {child.name || child.firstName} {child.age ? `· age ${child.age}` : ''}
                                        </h4>
                                        <span className="text-[11px] sm:text-[13px] text-[#797A88] font-medium block mt-0.5 truncate">
                                            {child.group || '4–7 years · Mini Samba'}
                                        </span>
                                    </div>
                                </div>

                                {isSelected ? (
                                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#042C89] text-white flex items-center justify-center shrink-0">
                                        <Check size={12} strokeWidth={3} />
                                    </div>
                                ) : (
                                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 border-[#D0D9EC] bg-transparent shrink-0" />
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add another child link */}
            <div className="pt-3">
                <button
                    type="button"
                    onClick={() => showSuccess('Add Child', 'Opening child registration form...')}
                    className="text-[13px] sm:text-[15px] font-bold text-[#00A6E3] hover:underline cursor-pointer"
                >
                    + Add another child
                </button>
            </div>

            {/* Sibling discount callout */}
            <div className="bg-[#EEF1F8] rounded-xl sm:rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3.5 flex items-center gap-2.5 sm:gap-3 mt-4 sm:mt-5">
                <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2B2D42] text-white flex items-center justify-center shrink-0">
                    <Info size={11} strokeWidth={4} />
                </span>
                <span className="text-[12px] sm:text-[13px] font-bold text-[#34353B]">
                    Adding a sibling? Siblings get 10% off.
                </span>
            </div>

            {/* Medical info and emergency contact */}
            <div className="pt-4 sm:pt-5 mt-5 sm:mt-8 mb-3.5 border-t border-[#E4E9F4]">
                <h4 className="text-[14px] sm:text-[16px] font-bold text-[#042C89] mb-3">
                    Medical info and emergency contact
                </h4>

                <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#D9DEEF] p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5">
                    {/* Medical row */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F3F6FB] flex items-center justify-center shrink-0 text-[#042C89]">
                                <Info size={14} strokeWidth={3} />
                            </span>
                            <div className="min-w-0">
                                <p className="text-[13px] sm:text-[15px] font-bold text-[#042C89] truncate">
                                    Medical: {activeChildObj?.medicalDetails || (activeChildObj?.hasMedical === 'yes' ? activeChildObj.medicalDetails : 'none')}
                                </p>
                                <p className="text-[11px] sm:text-[13px] text-[#797A88] font-normal mt-0.5 truncate">
                                    {activeChildObj?.firstName ? `From ${activeChildObj.firstName}'s profile` : "From Leo's profile"}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => showSuccess('Edit Info', 'Opening medical profile editor...')}
                            className="text-[13px] sm:text-[14px] font-bold text-[#00A6E3] hover:underline cursor-pointer shrink-0"
                        >
                            Edit
                        </button>
                    </div>

                    {/* Emergency row */}
                    <div className="flex items-start gap-2.5 sm:gap-3">
                        <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F3F6FB] flex items-center justify-center shrink-0 text-[#042C89]">
                            <Phone size={13} strokeWidth={3} />
                        </span>
                        <div>
                            <p className="text-[13px] sm:text-[15px] font-bold text-[#042C89]">
                                Emergency: {emergencyName}
                            </p>
                            {emergencyPhone && (
                                <p className="text-[11px] sm:text-[13px] text-[#797A88] font-normal mt-0.5">
                                    {emergencyPhone}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer actions */}
            <div className="border-t border-[#E4E9F4] pt-5 sm:pt-7 mt-4 sm:mt-5 flex items-center justify-between gap-4">
                <button
                    type="button"
                    onClick={onBack}
                    className="hidden sm:inline-flex items-center gap-2 text-[15px] font-bold text-[#042C89] hover:underline cursor-pointer"
                >
                    <ArrowLeft size={16} strokeWidth={2.5} />
                    <span>Back</span>
                </button>

                <button
                    type="button"
                    onClick={onContinue}
                    className="w-full sm:w-[280px] min-h-[48px] sm:min-h-[60px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[15px] sm:text-[17px] font-bold transition-all shadow-xs cursor-pointer"
                >
                    <span>Continue</span>
                    <ArrowRight size={16} strokeWidth={2.5} />
                </button>
            </div>
        </div>
    );
};

export default StepWhoIsComing;
