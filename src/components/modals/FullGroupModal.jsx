import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Info, Check } from 'lucide-react';
import { showSuccess, showError } from '../../../utils/swalHelper';
import { useSavedStudents } from '../booking/SavedChildrenSelector';

const FullGroupModal = ({ isOpen, onClose, campName = "Easter Skills Accelerator", group = "Mini Samba · 4-7 years" }) => {
    const savedStudents = useSavedStudents();
    const [selectedChild, setSelectedChild] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!selectedChild && savedStudents.length > 0) {
            setSelectedChild(savedStudents[0].name || savedStudents[0].firstName || '');
        }
    }, [selectedChild, savedStudents]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!selectedChild.trim()) {
            showError('Child Name Required', 'Please select or enter a child to join the waiting list.');
            return;
        }

        setSubmitting(true);
        setTimeout(() => {
            setSubmitting(false);
            showSuccess(
                'Added to Waiting List!',
                `We've added ${selectedChild} to the queue for ${group}. If a spot opens up, we'll text and email you!`
            );
            onClose();
        }, 500);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
            <div className="bg-white w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
                >
                    <X size={18} />
                </button>

                {/* Header */}
                <div className="mb-6">
                    <h2 className="text-2xl font-poppins font-bold text-[#042C89] mb-1">
                        Join the waiting list?
                    </h2>
                    <p className="text-xs text-[#797A88] font-medium">
                        {group} is fully booked. Join the queue and we&apos;ll tell you.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Child Selector */}
                    <div className="space-y-2.5">
                        {savedStudents.length > 0 ? (
                            savedStudents.map((child) => {
                                const childKey = child.name || child.firstName;
                                const isSelected = selectedChild === childKey || selectedChild === child.id;
                                return (
                                    <label
                                        key={child.id}
                                        onClick={() => setSelectedChild(childKey)}
                                        className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                            isSelected
                                                ? 'bg-[#EBF7FD] border-[#042C89] shadow-xs'
                                                : 'bg-white border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className={`w-8 h-8 rounded-full ${child.avatarBg || 'bg-[#00A6E3]'} text-white flex items-center justify-center text-xs font-bold`}>
                                                {child.initial || 'C'}
                                            </span>
                                            <div>
                                                <div className="text-xs sm:text-sm font-bold text-[#042C89]">
                                                    {child.name || child.firstName} {child.age ? `· age ${child.age}` : ''}
                                                </div>
                                                <span className="text-[11px] text-[#797A88] font-medium">
                                                    {child.group || group}
                                                </span>
                                            </div>
                                        </div>
                                        {isSelected && (
                                            <div className="w-6 h-6 rounded-full bg-[#042C89] text-white flex items-center justify-center">
                                                <Check size={14} strokeWidth={3} />
                                            </div>
                                        )}
                                    </label>
                                );
                            })
                        ) : (
                            <div>
                                <label className="block text-xs font-bold text-[#042C89] mb-1.5">Child Name</label>
                                <input
                                    type="text"
                                    value={selectedChild}
                                    onChange={(e) => setSelectedChild(e.target.value)}
                                    placeholder="Enter child's full name"
                                    className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-xs sm:text-sm text-[#042C89] focus:outline-none focus:border-[#042C89]"
                                    required
                                />
                            </div>
                        )}
                    </div>

                    {/* Notice */}
                    <div className="bg-gray-50 rounded-2xl p-4 flex items-start gap-3 border border-[#042C89]/10">
                        <Info size={18} className="text-[#042C89] shrink-0 mt-0.5" />
                        <p className="text-xs text-[#042C89] font-medium leading-relaxed">
                            If a place opens, we text + email you. You&apos;ll have 3 hours to book (offers go out 7am - 7pm).
                        </p>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3.5 px-6 rounded-full bg-[#00D084] hover:bg-[#00b572] text-[#042C89] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                    >
                        <span>{submitting ? 'Joining...' : 'Join the waiting list'}</span>
                        <ArrowRight size={16} />
                    </button>

                    <div className="text-center">
                        <button
                            type="button"
                            onClick={onClose}
                            className="text-xs font-bold text-[#797A88] hover:text-[#042C89]"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default FullGroupModal;
