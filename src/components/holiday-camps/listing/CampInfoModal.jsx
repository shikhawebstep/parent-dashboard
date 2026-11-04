import React, { useState, useEffect, useMemo } from 'react';
import { X, Users, Clock, Star, Droplet, Map, ArrowRight } from 'lucide-react';
import { showSuccess } from '../../../../utils/swalHelper';

export const DEFAULT_CAMP_DAYS = [
    {
        day: 1,
        title: 'Manaus + Brasília',
        subtitle: 'Control the ball. Learn deception.',
        legend: 'Pelé · Ronaldo',
        isFinale: false,
    },
    {
        day: 2,
        title: 'Recife + São Paulo',
        subtitle: 'Change direction. Get creative.',
        legend: 'Kaká · Neymar Jr.',
        isFinale: false,
    },
    {
        day: 3,
        title: 'Porto Alegre + Rio',
        subtitle: 'Bring the flair. Beat the defender.',
        legend: 'Ronaldinho · Vini Jr.',
        isFinale: false,
    },
    {
        day: 4,
        title: 'Copa de Samba',
        subtitle: 'Showcase, 1v1s, tournament, medals.',
        legend: 'Finale day',
        isFinale: true,
    },
];

// Helper to format Date range nicely e.g. "Mon 6 – Thu 9 Apr"
function formatDateRangeString(startDateStr, endDateStr) {
    if (!startDateStr || !endDateStr) return '';
    try {
        const dStart = new Date(startDateStr);
        const dEnd = new Date(endDateStr);
        if (isNaN(dStart.getTime()) || isNaN(dEnd.getTime())) return '';
        const startDay = dStart.toLocaleString('en-US', { weekday: 'short' });
        const endDay = dEnd.toLocaleString('en-US', { weekday: 'short' });
        const month = dStart.toLocaleString('en-US', { month: 'short' });
        return `${startDay} ${dStart.getDate()} – ${endDay} ${dEnd.getDate()} ${month}`;
    } catch (_) {
        return '';
    }
}

// Helper to calculate hours between time strings like "9:00 AM" and "12:00 PM"
function formatHoursPerDay(classes) {
    if (!Array.isArray(classes) || classes.length === 0) return '4 hours a day';
    const first = classes[0];
    if (first.time) {
        return `${first.time} daily`;
    }
    if (first.startTime && first.endTime) {
        return `${first.startTime} – ${first.endTime}`;
    }
    return '4 hours a day';
}

const CampInfoModal = ({
    isOpen,
    onClose,
    camp,
    onBook,
}) => {
    const [selectedDateIdx, setSelectedDateIdx] = useState(0);

    // Keyboard Escape and body scroll lock
    useEffect(() => {
        if (!isOpen) return undefined;
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [isOpen, onClose]);

    // Reset selected date tab when camp changes
    useEffect(() => {
        setSelectedDateIdx(0);
    }, [camp?.id, camp?.venueId]);

    // Extract all holiday camp dates from API response
    const campDatesList = useMemo(() => {
        if (!camp) return [];
        const dates = Array.isArray(camp.holidayCampDates) && camp.holidayCampDates.length > 0
            ? camp.holidayCampDates
            : (Array.isArray(camp.terms) ? camp.terms : []);

        const campsList = Array.isArray(camp.holidayCamps) ? camp.holidayCamps : [];

        return dates.map((d, idx) => {
            const matchedCamp = campsList.find((c) => c.id === d.holidayCampId) || campsList[idx] || campsList[0];
            return {
                ...d,
                campName: matchedCamp?.name || camp.category || camp.name || 'Easter Skills Accelerator',
            };
        });
    }, [camp]);

    const activeDateObj = campDatesList[selectedDateIdx] || campDatesList[0] || null;

    if (!isOpen || !camp) return null;

    // Venue name & Camp Title matching Image 1
    const venueName = camp.venueName || camp.name || camp.raw?.venueName || camp.raw?.name || 'Camp Venue';
    const activeCampTitle = activeDateObj?.campName || camp.category || camp.holidayCamps?.[0]?.name || camp.raw?.holidayCamps?.[0]?.name || camp.name || 'Holiday Camp';

    // Dates text formatting matching Image 1
    let datesText = formatDateRangeString(activeDateObj?.startDate, activeDateObj?.endDate);
    if (!datesText || datesText.includes('NaN')) {
        if (camp.days && camp.dates && camp.dates !== '-') {
            datesText = camp.month && camp.month !== '-' ? `${camp.days} ${camp.dates} ${camp.month}` : `${camp.days} ${camp.dates}`;
        } else {
            datesText = 'Mon 6 – Thu 9 Apr';
        }
    }

    const subtitle = `${activeCampTitle} · ${venueName} · ${datesText}`;

    // Extract dynamic total days
    const totalDays = activeDateObj?.totalDays || activeDateObj?.sessionsMap?.length || camp.totalDays || 4;
    const totalDaysWord = totalDays === 7 ? 'Seven' : totalDays === 5 ? 'Five' : totalDays === 4 ? 'Four' : String(totalDays);

    // Age range computed from classes
    let ageRange = 'Ages 4–12';
    const classes = Array.isArray(camp.classes) ? camp.classes : [];
    if (classes.length > 0) {
        const minAges = classes.map((c) => c.minAge).filter((a) => typeof a === 'number');
        const maxAges = classes.map((c) => c.maxAge).filter((a) => typeof a === 'number');
        if (minAges.length > 0 && maxAges.length > 0) {
            const minA = Math.min(...minAges);
            const maxA = Math.max(...maxAges);
            ageRange = `Ages ${minA}–${maxA}`;
        }
    } else if (camp.groups?.[0]?.age) {
        ageRange = camp.groups[0].age.includes('years') ? `Ages ${camp.groups[0].age.replace(' years', '')}` : camp.groups[0].age;
    }

    // Daily hours
    const dailyHours = formatHoursPerDay(classes);

    // Build timeline sessions list dynamically from API sessionsMap, or fallback to Brazilian legends curriculum
    const rawSessions = Array.isArray(activeDateObj?.sessionsMap) && activeDateObj.sessionsMap.length > 0
        ? activeDateObj.sessionsMap
        : (Array.isArray(camp.sessionsMap) && camp.sessionsMap.length > 0 ? camp.sessionsMap : []);

    const sessionsList = rawSessions.length > 0
        ? rawSessions.map((s, idx) => {
            const isLast = idx === (rawSessions.length - 1);
            const plan = s.sessionPlan;
            const defItem = DEFAULT_CAMP_DAYS[idx] || DEFAULT_CAMP_DAYS[DEFAULT_CAMP_DAYS.length - 1];

            // Clean title
            let title = plan?.groupName
                ? plan.groupName.replace(/^Holiday Camp\s*-\s*Day \d+:\s*/i, '').trim()
                : defItem.title;

            // Extract skill of the day and description from levels
            const lvls = plan?.levels;
            const primaryLvl = lvls?.beginner?.[0] || lvls?.intermediate?.[0] || lvls?.advanced?.[0] || lvls?.pro?.[0];
            let sub = '';
            if (primaryLvl?.skillOfTheDay && primaryLvl?.description) {
                sub = `${primaryLvl.skillOfTheDay}. ${primaryLvl.description}`;
            } else if (primaryLvl?.description) {
                sub = primaryLvl.description;
            } else if (primaryLvl?.skillOfTheDay) {
                sub = primaryLvl.skillOfTheDay;
            } else {
                sub = defItem.subtitle;
            }

            // Legend / Player or Coach name on the right
            const legend = plan?.player || defItem.legend;

            return {
                day: idx + 1,
                title: title || defItem.title,
                subtitle: sub || defItem.subtitle,
                legend: legend || defItem.legend,
                isFinale: isLast,
            };
        })
        : DEFAULT_CAMP_DAYS;

    // Skills count text
    const skillsCount = sessionsList.length > 0
        ? `${sessionsList.length * 3} skills to master.`
        : 'Twelve skills to master.';

    // Facility description
    const facilityText = camp.facility ? `${camp.facility} facility` : 'Kit, snack + water';

    const handleReadMore = () => {
        showSuccess(
            activeCampTitle,
            `${totalDays} days of football technique training with expert coaching, tournament play, and daily skill medals!`
        );
    };

    return (
        <div
            className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 animate-fadeIn"
            role="dialog"
            aria-modal="true"
        >
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-[#061838]/60 backdrop-blur-[2px] transition-opacity"
                onClick={onClose}
            />

            {/* Modal Card */}
            <div
                className="relative w-full max-w-[840px] max-h-[92vh] overflow-y-auto no-scrollbar bg-white rounded-t-[32px] sm:rounded-[32px] p-6 sm:p-8 md:p-9 shadow-2xl z-10 space-y-6"
            >
                {/* Header matching Image 1 */}
                <div className="flex items-start justify-between gap-4 border-b border-[#E4E9F4] pb-4">
                    <div className="min-w-0">
                        <h2 className="text-[24px] sm:text-[28px] font-bold text-[#042C89] leading-tight">
                            Camp info
                        </h2>
                        <p className="text-[13px] sm:text-[14px] text-[#797A88] font-medium mt-1 truncate" title={subtitle}>
                            {subtitle}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="w-9 h-9 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#042C89] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                        <X size={18} strokeWidth={2.5} />
                    </button>
                </div>

                {/* Date Selection Pills (if multiple holiday camp dates exist in API) */}
                {campDatesList.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
                        <span className="text-[12px] font-bold uppercase tracking-wider text-[#797A88] mr-1">
                            Available Dates:
                        </span>
                        {campDatesList.map((d, i) => {
                            const isSel = i === selectedDateIdx;
                            const dRange = formatDateRangeString(d.startDate, d.endDate);
                            return (
                                <button
                                    key={d.id || i}
                                    type="button"
                                    onClick={() => setSelectedDateIdx(i)}
                                    className={`px-4 py-2 rounded-full text-[13px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                        isSel
                                            ? 'bg-[#042C89] text-white shadow-xs'
                                            : 'bg-[#F1F5F9] text-[#042C89] hover:bg-[#E2E8F0]'
                                    }`}
                                >
                                    <span>{d.campName}</span>
                                    {dRange && (
                                        <span className={`text-[12px] ${isSel ? 'text-[#FFDE14]' : 'text-[#797A88]'}`}>
                                            · {dRange}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Body: Two Columns */}
                <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1.15fr] gap-7 md:gap-10 items-start">
                    {/* LEFT COLUMN matching Image 1 */}
                    <div className="space-y-4">
                        <div>
                            <h3 className="text-[28px] sm:text-[34px] font-recline font-medium text-[#042C89] leading-tight">
                                Skills
                            </h3>
                            <div className="inline-block">
                                <div className="text-[34px] sm:text-[42px] font-gasoek text-[#00D084] leading-none mt-0.5">
                                    Accelerator<span className="text-[#00D084]">.</span>
                                </div>
                                <div className="h-1.5 w-full bg-[#FFDE14] rounded-full mt-1" />
                            </div>
                        </div>

                        <div className="text-[15px] sm:text-[16px] font-bold text-[#042C89] leading-snug pt-1">
                            <p>{totalDaysWord} days. Six Brazilian legends.</p>
                            <p>{skillsCount}</p>
                        </div>

                        {/* 2x2 Feature Grid matching Image 1 */}
                        <div className="grid grid-cols-2 gap-3 pt-1">
                            {/* Card 1: Ages */}
                            <div className="rounded-2xl bg-[#F6F8FC] border border-[#E9EEF7] p-3.5 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-[#EBF7FD] flex items-center justify-center shrink-0 text-[#00A6E3]">
                                    <Users size={17} strokeWidth={2.5} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[13px] font-bold text-[#042C89] leading-tight truncate">
                                        {ageRange}
                                    </p>
                                    <p className="text-[11px] font-medium text-[#797A88] truncate">
                                        Grouped by age
                                    </p>
                                </div>
                            </div>

                            {/* Card 2: Duration */}
                            <div className="rounded-2xl bg-[#F6F8FC] border border-[#E9EEF7] p-3.5 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-[#EBF7FD] flex items-center justify-center shrink-0 text-[#00A6E3]">
                                    <Clock size={17} strokeWidth={2.5} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[13px] font-bold text-[#042C89] leading-tight truncate">
                                        {totalDays} days
                                    </p>
                                    <p className="text-[11px] font-medium text-[#797A88] truncate" title={dailyHours}>
                                        4 hours a day
                                    </p>
                                </div>
                            </div>

                            {/* Card 3: Levels */}
                            <div className="rounded-2xl bg-[#F6F8FC] border border-[#E9EEF7] p-3.5 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-[#EBF7FD] flex items-center justify-center shrink-0 text-[#00A6E3]">
                                    <Star size={17} strokeWidth={2.5} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[13px] font-bold text-[#042C89] leading-tight truncate">
                                        All levels
                                    </p>
                                    <p className="text-[11px] font-medium text-[#797A88] truncate">
                                        Beginner to Advanced
                                    </p>
                                </div>
                            </div>

                            {/* Card 4: Bring */}
                            <div className="rounded-2xl bg-[#F6F8FC] border border-[#E9EEF7] p-3.5 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-[#EBF7FD] flex items-center justify-center shrink-0 text-[#00A6E3]">
                                    <Droplet size={17} strokeWidth={2.5} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[13px] font-bold text-[#042C89] leading-tight truncate">
                                        Bring
                                    </p>
                                    <p className="text-[11px] font-medium text-[#797A88] truncate" title={facilityText}>
                                        Kit, snack + water
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Mint Green Callout Box matching Image 1 */}
                        <div className="rounded-2xl bg-[#E8F8F0] border border-[#CDEFDD] p-4 flex items-start gap-3.5 mt-2">
                            <div className="w-9 h-9 rounded-full bg-[#D4F4E4] flex items-center justify-center shrink-0 text-[#08784A] mt-0.5">
                                <Map size={18} strokeWidth={2.5} />
                            </div>
                            <div>
                                <h5 className="text-[13px] font-bold text-[#08784A] leading-tight">
                                    Their own Road to Rio map
                                </h5>
                                <p className="text-[12px] font-medium text-[#08784A] mt-1 leading-snug">
                                    A sticker for every skill learned, plus a Player of the Day in every group.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: DYNAMIC TIMELINE matching Image 1 */}
                    <div>
                        <h4 className="text-[16px] font-bold text-[#042C89] mb-5">
                            Their {totalDaysWord.toLowerCase()} days
                        </h4>

                        <div className="relative pl-0">
                            {/* Dotted green vertical line connecting circle badges */}
                            <div
                                className="absolute left-[15px] top-4 bottom-4 w-0 border-l-2 border-dashed border-[#00D084]"
                                aria-hidden="true"
                            />

                            <div className="space-y-6">
                                {sessionsList.map((item) => {
                                    const isFinale = item.isFinale;
                                    return (
                                        <div
                                            key={item.day}
                                            className="relative flex items-start justify-between gap-3.5 z-10"
                                        >
                                            <div className="flex items-start gap-3.5 min-w-0">
                                                {/* Numbered Badge */}
                                                <div
                                                    className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 shadow-xs z-10 ${
                                                        isFinale
                                                            ? 'bg-[#FFDE14] text-[#042C89]'
                                                            : 'bg-[#00D084] text-white'
                                                    }`}
                                                >
                                                    {item.day}
                                                </div>

                                                {/* Day Info */}
                                                <div className="min-w-0 pt-0.5">
                                                    <h5 className="text-[14px] font-bold text-[#042C89] leading-tight">
                                                        {item.title}
                                                    </h5>
                                                    <p className="text-[12px] text-[#797A88] font-normal mt-0.5 leading-snug">
                                                        {item.subtitle}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Legend Tag on Right */}
                                            <span className="text-[12px] font-bold text-[#00A6E3] shrink-0 text-right pt-0.5 whitespace-nowrap">
                                                {item.legend}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Buttons matching Image 1 */}
                <div className="border-t border-[#E4E9F4] pt-5 mt-4 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                    <button
                        type="button"
                        onClick={handleReadMore}
                        className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#E8F4FC] hover:bg-[#d8ecf9] text-[#042C89] text-[14px] font-bold transition-colors cursor-pointer text-center"
                    >
                        Read more about camps
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            onBook?.(camp, activeDateObj);
                        }}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[14px] font-bold transition-all shadow-xs cursor-pointer"
                    >
                        <span>Book this camp</span>
                        <ArrowRight size={16} strokeWidth={2.5} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CampInfoModal;
