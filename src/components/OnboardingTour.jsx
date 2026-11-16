import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    getPendingRedirectUrl,
    clearPendingRedirectUrl,
    isBookMembershipUrl,
    getTourKey,
    hasCompletedOnboarding,
    markOnboardingCompleted,
    getSavedOnboardingStep,
    saveOnboardingStep
} from '../../utils/redirectHelper';

const OnboardingTour = () => {
    let initialParentData = null;
    try {
        initialParentData = JSON.parse(localStorage.getItem("parentData"));
    } catch {
        initialParentData = null;
    }

    const [isOpen, setIsOpen] = useState(() => {
        if (typeof window === "undefined") return false;
        if (window.location.pathname.startsWith('/book-membership') || window.location.pathname.startsWith('/book-a-membership')) {
            return false;
        }
        return !hasCompletedOnboarding(initialParentData);
    });

    const [currentStep, setCurrentStep] = useState(() => {
        return getSavedOnboardingStep(initialParentData);
    });

    const navigate = useNavigate();
    const location = useLocation();

    let parentData = null;
    try {
        parentData = JSON.parse(localStorage.getItem("parentData"));
    } catch {
        parentData = null;
    }

    // Save step progress whenever currentStep changes
    useEffect(() => {
        if (isOpen) {
            saveOnboardingStep(parentData, currentStep);
        }
    }, [currentStep, isOpen]);

    // Listen for manual restart event (e.g. from Settings)
    useEffect(() => {
        const handleRestart = () => {
            setCurrentStep(0);
            setIsOpen(true);
        };
        window.addEventListener('restart-onboarding-tour', handleRestart);
        return () => window.removeEventListener('restart-onboarding-tour', handleRestart);
    }, []);

    const handleClose = () => {
        setIsOpen(false);
        markOnboardingCompleted(parentData);
        const pendingUrl = getPendingRedirectUrl();
        if (pendingUrl && isBookMembershipUrl(pendingUrl)) {
            clearPendingRedirectUrl();
            window.location.replace(pendingUrl);
        } else {
            navigate('/bookings');
        }
    };

    const handleSkip = () => {
        handleClose();
    };

    const handleNext = () => {
        setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1));
    };

    const handleBack = () => {
        setCurrentStep((prev) => Math.max(0, prev - 1));
    };

    const userName = parentData?.firstName || "NA";

    const steps = [
        {
            title: userName && userName !== "NA" ? `Welcome to Samba Connect, ${userName}!` : "Welcome to Samba Connect!",
            description: "A quick tour of everything in one place.",
            icon: '/Samba-connect-images/icon-home-white.png',
            route: null,
            isGreenBadge: false,
        },
        {
            title: "Your bookings",
            description: "Classes, trials and camps, with dates, venues and coaches.",
            icon: '/Samba-connect-images/icon-calendar-white.png',
            route: '/bookings',
            isGreenBadge: false,
        },
        {
            title: "Skills tracker",
            description: "Watch the videos and tick off each skill your child learns.",
            icon: '/Samba-connect-images/icon-skills-bar-chart-white.png',
            route: '/skills',
            isGreenBadge: false,
        },
        {
            title: "Rewards",
            description: "Refer friends and collect points for free kit.",
            icon: '/Samba-connect-images/icon-gift-white.png',
            route: '/rewards',
            isGreenBadge: false,
        },
        {
            title: "Surveys & feedback",
            description: "Tell us how it's going. Every survey earns points.",
            icon: '/Samba-connect-images/icon-survey-form-white.png',
            route: '/surveys',
            isGreenBadge: false,
        },
        {
            title: "You're all set!",
            description: "You can replay this tour any time in Settings.",
            icon: null,
            route: null,
            isGreenBadge: true,
        }
    ];

    // Navigate to the real page for each step so the actual screen shows behind the modal
    useEffect(() => {
        if (!isOpen) return;
        const route = steps[currentStep]?.route;
        if (route && location.pathname !== route) {
            navigate(route);
        }
    }, [currentStep, isOpen]);

    // Don't show modal during checkout/membership reservation
    if (location.pathname.startsWith('/book-membership') || location.pathname.startsWith('/book-a-membership')) {
        return null;
    }
    if (!isOpen) return null;

    const currentStepData = steps[currentStep] || steps[0];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white rounded-[24px] sm:rounded-[28px] p-3 sm:p-5 overflow-hidden max-w-[310px] xs:max-w-[330px] sm:max-w-[480px] w-full flex flex-col items-center text-center shadow-2xl relative border border-[#042C89]/10 animate-scaleIn">
                {/* Mint top header with yellow wave */}
                <div className="w-full bg-[#EAF7EE] p-3 sm:p-5 relative h-[124px] sm:h-auto min-h-[124px] sm:min-h-[190px] rounded-[18px] sm:rounded-[24px] flex flex-col items-center justify-center overflow-hidden">
                    {/* Yellow wave at the bottom */}
                    <img
                        src="/Samba-connect-images/bg-shape-yellow-wave.png"
                        alt=""
                        className="w-full absolute bottom-0 left-0 h-[46px] sm:h-auto min-h-[46px] sm:min-h-[80px] object-cover object-bottom pointer-events-none"
                    />

                    {/* Centered circular icon badge */}
                    {currentStepData.isGreenBadge ? (
                        <div className="w-[64px] h-[64px] sm:w-[104px] sm:h-[104px] rounded-full bg-[#00D084] flex items-center justify-center relative z-10 shadow-md">
                            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-[#042C89] stroke-[3.5]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                    ) : (
                        <div className="w-[64px] h-[64px] sm:w-[104px] sm:h-[104px] rounded-full bg-[#042C89] flex items-center justify-center relative z-10 shadow-md p-2.5 sm:p-4">
                            <img
                                src={currentStepData.icon}
                                alt=""
                                className="w-5 h-5 sm:w-[29px] sm:h-[29px] object-contain"
                            />
                        </div>
                    )}
                </div>

                {/* Content Section */}
                <div className="px-2 pt-3.5 pb-0 sm:p-6 sm:pb-0 sm:pt-8 w-full flex flex-col items-center">
                    <h2 className="text-[14.5px] xs:text-[15px] sm:text-[19px] font-bold text-[#042C89] mb-1 sm:mb-1.5 leading-snug max-w-[260px] sm:max-w-none">
                        {currentStepData.title}
                    </h2>
                    <p className="text-[10.5px] xs:text-[11px] sm:text-[13.5px] font-normal text-[#797A88] mb-2 sm:mb-6 leading-relaxed max-w-[250px] sm:max-w-none">
                        {currentStepData.description}
                    </p>

                    {/* Dots Indicator */}
                    <div className="flex gap-1.5 my-2.5 sm:my-6">
                        {steps.map((_, idx) => (
                            <div
                                key={idx}
                                className={`h-[6px] sm:h-[9px] rounded-full transition-all duration-300 ${idx === currentStep ? 'bg-[#00D084] w-[6px] sm:w-[9px]' : 'bg-[#E2E8F0] w-[6px] sm:w-[9px]'
                                    }`}
                            />
                        ))}
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-2.5 sm:gap-3 w-full">
                        {currentStep === 0 ? (
                            <button
                                type="button"
                                onClick={handleSkip}
                                className="flex-1 h-[38px] sm:h-auto min-h-[38px] sm:min-h-[48px] py-1.5 sm:py-2.5 rounded-full border-[1.5px] sm:border-2 border-[#042C89] text-[12.5px] sm:text-[14px] font-bold text-[#042C89] hover:bg-gray-50 transition cursor-pointer flex items-center justify-center"
                            >
                                Skip
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleBack}
                                className="flex-1 h-[38px] sm:h-auto min-h-[38px] sm:min-h-[48px] py-1.5 sm:py-2.5 rounded-full border-[1.5px] sm:border-2 border-[#042C89] text-[12.5px] sm:text-[14px] font-bold text-[#042C89] hover:bg-gray-50 transition cursor-pointer flex items-center justify-center"
                            >
                                Back
                            </button>
                        )}

                        {currentStep < steps.length - 1 ? (
                            <button
                                type="button"
                                onClick={handleNext}
                                className="flex-1 h-[38px] sm:h-auto min-h-[38px] sm:min-h-[48px] py-1.5 sm:py-2.5 rounded-full bg-[#042C89] hover:bg-[#032063] text-white text-[12.5px] sm:text-sm font-bold transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <span>Next</span>
                                <img
                                    src="/Samba-connect-images/icon-arrow-right-white.png"
                                    alt=""
                                    className="w-2.5 sm:w-[10px] ms-1 object-contain"
                                />
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleClose}
                                className="flex-1 h-[38px] sm:h-auto min-h-[38px] sm:min-h-[48px] py-1.5 sm:py-2.5 rounded-full bg-[#00D084] hover:bg-[#00ba76] text-[#042C89] text-[12.5px] sm:text-sm font-bold transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <span>Let&apos;s go</span>
                                <img
                                    src="/Samba-connect-images/icon-arrow-right-navy.png"
                                    alt=""
                                    className="w-2.5 sm:w-[10px] ms-1 object-contain"
                                />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OnboardingTour;
