import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    getPendingRedirectUrl,
    clearPendingRedirectUrl,
    isBookMembershipUrl,
    getTourKey
} from '../../utils/redirectHelper';

const OnboardingTour = () => {
    const [isOpen, setIsOpen] = useState(() => {
        if (typeof window === "undefined") return false;
        if (window.location.pathname.startsWith('/book-membership')) return false;
        let pData = null;
        try {
            pData = JSON.parse(localStorage.getItem("parentData"));
        } catch {
            pData = null;
        }
        const key = getTourKey(pData);
        if (!key) return false;
        return localStorage.getItem(key) !== "true";
    });
    const [currentStep, setCurrentStep] = useState(0);
    const navigate = useNavigate();
    const location = useLocation();

    let parentData = null;
    try {
        parentData = JSON.parse(localStorage.getItem("parentData"));
    } catch {
        parentData = null;
    }

    // Build the same key everywhere so read & write never go out of sync
    const tourKey = getTourKey(parentData);

    const handleClose = () => {
        setIsOpen(false);
        if (tourKey) {
            localStorage.setItem(tourKey, 'true');
        }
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
        setCurrentStep((prev) => prev + 1);
    };

    const handleBack = () => {
        setCurrentStep((prev) => prev - 1);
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
            route: '/refer',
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

    // Navigate to the real page for each step so the actual screen shows behind the card
    useEffect(() => {
        if (!isOpen) return;
        const route = steps[currentStep]?.route;
        if (route) {
            navigate(route);
        }
    }, [currentStep, isOpen]);

    if (location.pathname.startsWith('/book-membership')) return null;
    if (!isOpen) return null;

    const currentStepData = steps[currentStep];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-fadeIn">
            <div className="bg-white rounded-[28px] overflow-hidden max-w-[360px] sm:max-w-[380px] w-full flex flex-col items-center text-center shadow-2xl relative border border-[#042C89]/10 animate-scaleIn">
                {/* Mint top header with yellow wave */}
                <div className="w-full bg-[#EAF7EE] pt-8 pb-5 relative flex flex-col items-center overflow-hidden">
                    {/* Yellow wave at the bottom */}
                    <img
                        src="/Samba-connect-images/bg-shape-yellow-wave.png"
                        alt=""
                        className="w-full absolute bottom-0 left-0 h-12 object-cover object-bottom pointer-events-none"
                    />

                    {/* Centered circular icon badge */}
                    {currentStepData.isGreenBadge ? (
                        <div className="w-16 h-16 rounded-full bg-[#00D084] flex items-center justify-center relative z-10 shadow-md">
                            <svg className="w-8 h-8 text-white stroke-[3.5]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                    ) : (
                        <div className="w-16 h-16 rounded-full bg-[#042C89] flex items-center justify-center relative z-10 shadow-md p-4">
                            <img
                                src={currentStepData.icon}
                                alt=""
                                className="w-7 h-7 object-contain"
                            />
                        </div>
                    )}
                </div>

                {/* Content Section */}
                <div className="p-6 pt-5 w-full flex flex-col items-center">
                    <h2 className="text-xl font-bold text-[#042C89] mb-1.5 leading-snug">
                        {currentStepData.title}
                    </h2>
                    <p className="text-xs sm:text-sm font-medium text-[#797A88] mb-6 max-w-[280px] leading-relaxed">
                        {currentStepData.description}
                    </p>

                    {/* 6 Dots Indicator */}
                    <div className="flex gap-1.5 mb-6">
                        {steps.map((_, idx) => (
                            <div
                                key={idx}
                                className={`h-2 rounded-full transition-all duration-300 ${
                                    idx === currentStep ? 'bg-[#00D084] w-2.5' : 'bg-[#E2E8F0] w-2'
                                }`}
                            />
                        ))}
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3 w-full">
                        {currentStep === 0 ? (
                            <button
                                onClick={handleSkip}
                                className="flex-1 py-2.5 rounded-full border border-[#042C89] text-xs sm:text-sm font-bold text-[#042C89] hover:bg-gray-50 transition cursor-pointer"
                            >
                                Skip
                            </button>
                        ) : (
                            <button
                                onClick={handleBack}
                                className="flex-1 py-2.5 rounded-full border border-[#042C89] text-xs sm:text-sm font-bold text-[#042C89] hover:bg-gray-50 transition cursor-pointer"
                            >
                                Back
                            </button>
                        )}

                        {currentStep < steps.length - 1 ? (
                            <button
                                onClick={handleNext}
                                className="flex-1 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032063] text-white text-xs sm:text-sm font-bold transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <span>Next</span>
                                <span className="text-sm font-bold">→</span>
                            </button>
                        ) : (
                            <button
                                onClick={handleClose}
                                className="flex-1 py-2.5 rounded-full bg-[#00D084] hover:bg-[#00ba76] text-white text-xs sm:text-sm font-bold transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <span>Let&apos;s go</span>
                                <span className="text-sm font-bold">→</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OnboardingTour;