import React, { useEffect } from 'react';
import { Info, ArrowLeft, ArrowRight, Check, Phone } from 'lucide-react';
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

    useEffect(() => {
        if (!selectedChild && savedStudents.length > 0) {
            setSelectedChild(savedStudents[0].name || savedStudents[0].firstName || savedStudents[0].id);
        }
    }, [selectedChild, savedStudents, setSelectedChild]);

    const activeChildObj = savedStudents.find(
        (s) => s.id === selectedChild || s.name === selectedChild || s.firstName === selectedChild
    ) || savedStudents[0];

    const emergency = profile?.adminMeta?.emergency || profile?.emergency;
    const emergencyName = emergency?.emergencyFirstName
        ? `${emergency.emergencyFirstName} ${emergency.emergencyLastName || ''} (${emergency.emergencyRelation || 'Contact'})`.trim()
        : 'Emergency contact on file';
    const emergencyPhone = emergency?.emergencyPhoneNumber || '';

    return (
        <div className="pt-10">
            {/* Heading */}
            <div>
                <h1 className="text-[34px] sm:text-[36px] font-recline font-bold text-[#042C89] leading-[0.8] block">
                    Who&apos;s coming
                </h1>
                <div className="text-[38px] sm:text-[44px] font-gasoek font-normal text-[#00D084] highlight-line leading-none block mt-1">
                    to camp?
                </div>
                <p className="text-[13px] sm:text-[16px] text-[#797A88] font-bold mt-5 mb-6">
                    Pick from your children. Details are already saved.
                </p>
            </div>

            {/* Children Cards */}
            {savedStudents.length === 0 ? (
                <div className="bg-white rounded-3xl border border-[#D9DEEF] p-8 text-center space-y-3">
                    <p className="text-[16px] font-bold text-[#042C89]">No saved children found on your account</p>
                    <p className="text-[13px] text-[#797A88]">Please add a child below to continue booking.</p>
                </div>
            ) : (
                <div className="space-y-3.5">
                    {savedStudents.map((child) => {
                        const isSelected = selectedChild === child.id || selectedChild === child.name || selectedChild === child.firstName;
                        return (
                            <div
                                key={child.id}
                                onClick={() => setSelectedChild(child.name || child.firstName || child.id)}
                                className={`p-4 sm:p-5 rounded-[24px] transition-all cursor-pointer flex items-center justify-between ${
                                    isSelected
                                        ? 'bg-[#EBF7FD] border-2 border-[#042C89]'
                                        : 'bg-white border border-[#D9DEEF] hover:border-[#B8C1DE]'
                                }`}
                            >
                                <div className="flex items-center gap-3.5">
                                    <span
                                        className={`w-11 h-11 rounded-full ${child.avatarBg || 'bg-[#00A6E3]'} text-white flex items-center justify-center font-bold text-sm shrink-0`}
                                    >
                                        {child.initial || 'C'}
                                    </span>
                                    <div>
                                        <h4 className="text-[16px] font-bold text-[#042C89]">
                                            {child.name || child.firstName} · age {child.age || '-'}
                                        </h4>
                                        <span className="text-[13px] text-[#797A88] font-medium block mt-0.5">
                                            {child.group || 'Camp Group'}
                                        </span>
                                    </div>
                                </div>

                                {isSelected ? (
                                    <div className="w-6 h-6 rounded-full bg-[#042C89] text-white flex items-center justify-center shrink-0">
                                        <Check size={14} strokeWidth={3} />
                                    </div>
                                ) : (
                                    <div className="w-6 h-6 rounded-full border-2 border-[#D0D9EC] bg-transparent shrink-0" />
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add another child link */}
            <div className="pt-3.5">
                <button
                    type="button"
                    onClick={() => showSuccess('Add Child', 'Opening child registration form...')}
                    className="text-[15px] font-bold text-[#00A6E3] hover:underline cursor-pointer"
                >
                    + Add another child
                </button>
            </div>

            {/* Sibling discount callout */}
            <div className="bg-[#EEF1F8] rounded-2xl px-4 py-3.5 flex items-center gap-3 mt-5">
                <span className="w-6 h-6 rounded-full bg-[#2B2D42] text-white flex items-center justify-center shrink-0">
                    <Info size={13} strokeWidth={4} />
                </span>
                <span className="text-[13px] font-bold text-[#34353B]">
                    Adding a sibling? Siblings get 10% off.
                </span>
            </div>

            {/* Medical info and emergency contact */}
            <div className="pt-5 mt-8 mb-3.5 border-t border-[#E4E9F4]">
                <h4 className="text-[16px] font-bold text-[#042C89] mb-3.5">
                    Medical info and emergency contact
                </h4>

                <div className="bg-white rounded-3xl border border-[#D9DEEF] p-6 shadow-xs space-y-5">
                    {/* Medical row */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                            <span className="w-9 h-9 rounded-full bg-[#F3F6FB] flex items-center justify-center shrink-0 text-[#042C89]">
                                <Info size={16} strokeWidth={4} />
                            </span>
                            <div>
                                <p className="text-[15px] font-bold text-[#042C89]">
                                    Medical: {activeChildObj?.medicalDetails || activeChildObj?.hasMedical === 'yes' ? activeChildObj.medicalDetails : 'none'}
                                </p>
                                <p className="text-[13px] text-[#797A88] font-normal mt-0.5">
                                    {activeChildObj?.firstName ? `From ${activeChildObj.firstName}'s profile` : 'From child profile'}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => showSuccess('Edit Info', 'Opening medical profile editor...')}
                            className="text-[14px] font-bold text-[#00A6E3] hover:underline cursor-pointer"
                        >
                            Edit
                        </button>
                    </div>

                    {/* Emergency row */}
                    <div className="flex items-start gap-3">
                        <span className="w-9 h-9 rounded-full bg-[#F3F6FB] flex items-center justify-center shrink-0 text-[#042C89]">
                            <Phone size={14} strokeWidth={4} />
                        </span>
                        <div>
                            <p className="text-[15px] font-bold text-[#042C89]">
                                Emergency: {emergencyName}
                            </p>
                            {emergencyPhone && (
                                <p className="text-[13px] text-[#797A88] font-normal mt-0.5">
                                    {emergencyPhone}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer actions */}
            <div className="border-t border-[#E4E9F4] pt-7 mt-5 flex items-center justify-between gap-4">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-2 text-[15px] font-bold text-[#042C89] hover:underline cursor-pointer"
                >
                    <ArrowLeft size={16} strokeWidth={2.5} />
                    <span>Back</span>
                </button>

                <button
                    type="button"
                    onClick={onContinue}
                    className="w-[280px] min-h-[60px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[17px] font-bold transition-all shadow-xs cursor-pointer"
                >
                    <span>Continue</span>
                    <ArrowRight size={16} strokeWidth={2.5} />
                </button>
            </div>
        </div>
    );
};

export default StepWhoIsComing;
