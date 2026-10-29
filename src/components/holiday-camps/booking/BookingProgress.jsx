import React from 'react';
import { ArrowLeft, Clock, Check } from 'lucide-react';

const BookingProgress = ({ bookingStep, onPrevStep }) => {
    const progressPercentage = bookingStep === 1 ? 33 : bookingStep === 2 ? 66 : 90;

    return (
        <div className="space-y-3.5">
            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={onPrevStep}
                    aria-label="Back"
                    className="w-10 h-10 rounded-full bg-white border border-[#D9DEEF] flex items-center justify-center text-[#042C89] hover:bg-gray-50 shadow-xs cursor-pointer transition-colors"
                >
                    <ArrowLeft size={16} strokeWidth={2.5} />
                </button>

                <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#042C89]">
                    {bookingStep === 3 ? (
                        <>
                            <Check size={14} strokeWidth={3} className="text-[#00D084]" />
                            <span>Last step</span>
                        </>
                    ) : (
                        <>
                            <Clock size={15} strokeWidth={2.5} className="text-[#00A6E3]" />
                            <span>About 1 min</span>
                        </>
                    )}
                </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-[#DCE5F3] rounded-full overflow-hidden">
                <div
                    className="h-full bg-[#00D084] rounded-full transition-all duration-300"
                    style={{ width: `${progressPercentage}%` }}
                />
            </div>
        </div>
    );
};

export default BookingProgress;
