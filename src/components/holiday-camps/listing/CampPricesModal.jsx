import React, { useState, useMemo, useEffect } from 'react';
import { Check, Sun, Sparkles, ArrowRight, ShieldCheck, Users, Calendar } from 'lucide-react';
import { ModalShell } from '../../../pages/booking/FindAClass/components/ModalShell';

const Tick = () => (
    <span className="w-4 h-4 rounded-full bg-[#00D084] flex items-center justify-center shrink-0 mt-0.5">
        <Check className="w-2.5 h-2.5 text-white" strokeWidth={3.5} />
    </span>
);

function stripHtml(html) {
    if (!html) return '';
    return html
        .replace(/<br\s*[\/]?>/gi, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function parsePackageFeatures(plan) {
    if (!plan) return [];
    const details = plan.holidayCampPackage || plan.HolidayCampPackage || plan.membershipPackageDetails;
    if (!details) return [];

    const list = [];
    let text = details
        .replace(/<br\s*[\/]?>/gi, '|||')
        .replace(/<\/?li>/gi, '|||')
        .replace(/[\r\n]+/g, '|||');

    text = stripHtml(text);
    const rawParts = text.split(/\|\|\||\+/);

    rawParts.forEach((part) => {
        let clean = part.replace(/^[-•*]\s*/, '').trim();
        clean = clean.replace(/\.$/, '').trim();
        if (clean) list.push(clean);
    });

    return list;
}

export function CampPricesModal({ isOpen, onClose, camp, onBook }) {
    const [children, setChildren] = useState(1);
    const [selectedPlanId, setSelectedPlanId] = useState(null);

    // Reset children count and selection when opening or switching camp
    useEffect(() => {
        if (isOpen) {
            setChildren(1);
        }
    }, [isOpen, camp?.id, camp?.venueId]);

    // Active Camp Titles & Venues
    const venueName = camp?.venueName || camp?.name || camp?.raw?.venueName || 'Camp Venue';
    const activeCamp = camp?.holidayCamps?.[0] || camp?.raw?.holidayCamps?.[0];
    const campTitle = camp?.category || activeCamp?.name || camp?.name || 'Holiday Camp';

    // Camp Dates text
    const campDatesText = useMemo(() => {
        if (!camp) return '';
        const campDateObj = camp?.holidayCampDates?.[0] || camp?.raw?.holidayCampDates?.[0];
        if (campDateObj?.startDate && campDateObj?.endDate) {
            try {
                const dStart = new Date(campDateObj.startDate);
                const dEnd = new Date(campDateObj.endDate);
                const sMonth = dStart.toLocaleString('en-US', { month: 'short' });
                const startDay = dStart.toLocaleString('en-US', { weekday: 'short' });
                const endDay = dEnd.toLocaleString('en-US', { weekday: 'short' });
                return `${startDay} ${dStart.getDate()} – ${endDay} ${dEnd.getDate()} ${sMonth}`;
            } catch (_) {}
        }
        if (camp.days && camp.dates && camp.dates !== '-') {
            return camp.month && camp.month !== '-'
                ? `${camp.days} ${camp.dates} ${camp.month}`
                : `${camp.days} ${camp.dates}`;
        }
        return camp.totalDays ? `${camp.totalDays} Days of Camp` : 'Holiday Camp';
    }, [camp]);

    const totalDays = camp?.totalDays || camp?.holidayCampDates?.[0]?.totalDays || 4;

    // Extract all Holiday Camp payment plans
    const allPaymentPlans = useMemo(() => {
        return (
            camp?.paymentGroups?.[0]?.holidayPaymentPlans ||
            camp?.holidayPaymentPlans ||
            camp?.raw?.paymentGroups?.[0]?.holidayPaymentPlans ||
            []
        );
    }, [camp]);

    // Dynamic plans matching selected child count
    const plansForStudentCount = useMemo(() => {
        const basePrice = Number(camp?.price) || 35;

        if (!allPaymentPlans || allPaymentPlans.length === 0) {
            let priceForCount = basePrice;
            let title = 'Holiday Camp Daily Pass';
            let priorityBadge = 'STANDARD PASS';
            let discountNote = null;

            if (children === 1) {
                priceForCount = basePrice;
                title = 'Holiday Camp - 1 Student';
                priorityBadge = 'STANDARD PASS';
            } else if (children === 2) {
                priceForCount = Math.round(basePrice * 2 * 0.9);
                title = 'Holiday Camp - 2 Students (Sibling)';
                priorityBadge = 'SIBLING DISCOUNT';
                discountNote = '10% sibling discount applied';
            } else {
                priceForCount = Math.round(basePrice * 3 * 0.85);
                title = 'Holiday Camp - 3 Students (Family)';
                priorityBadge = 'BEST VALUE · FAMILY DISCOUNT';
                discountNote = '15% multi-child family discount applied';
            }

            return [
                {
                    id: `virtual-camp-plan-${children}`,
                    title,
                    price: priceForCount,
                    students: children,
                    interval: 'Day',
                    priorityLabel: priorityBadge,
                    discountNote,
                    holidayCampPackage: `${children} child${children > 1 ? 'ren' : ''} camp pass for ${campTitle}`,
                    termsAndCondition: 'Standard holiday camp terms apply. Non-refundable within 48h.'
                }
            ];
        }

        // Match by student count or keyword
        const matched = allPaymentPlans.filter(
            (p) =>
                Number(p.students) === Number(children) ||
                (children === 1 && (p.title?.toLowerCase().includes('1 student') || p.title?.toLowerCase().includes('single'))) ||
                (children === 2 && (p.title?.toLowerCase().includes('2 student') || p.title?.toLowerCase().includes('sibling'))) ||
                (children === 3 && (p.title?.toLowerCase().includes('3 student') || p.title?.toLowerCase().includes('family')))
        );

        if (matched.length > 0) return matched;

        // Fallback: 1 student plan or all plans
        const fallback1 = allPaymentPlans.filter((p) => Number(p.students) === 1);
        if (fallback1.length > 0) return fallback1;
        return allPaymentPlans;
    }, [allPaymentPlans, children, camp, campTitle]);

    // Select default plan on student count change
    useEffect(() => {
        if (plansForStudentCount.length > 0) {
            setSelectedPlanId(plansForStudentCount[0]?.id);
        }
    }, [plansForStudentCount]);

    // Dynamic priority badges / labels
    const getPlanBadge = (planItem) => {
        if (planItem?.priorityLabel || planItem?.badge || planItem?.label) {
            const lbl = planItem.priorityLabel || planItem.badge || planItem.label;
            const isSibling = lbl.toLowerCase().includes('sibling');
            const isBestValue = lbl.toLowerCase().includes('best') || lbl.toLowerCase().includes('family');

            return {
                text: lbl,
                className: isSibling
                    ? 'bg-[#00D084] text-white'
                    : isBestValue
                    ? 'bg-[#FFE600] text-[#042C89]'
                    : 'bg-[#FFE600] text-[#042C89]'
            };
        }

        const count = Number(planItem?.students || children);
        if (count === 2) {
            return {
                text: 'SIBLING DISCOUNT',
                className: 'bg-[#00D084] text-white'
            };
        }
        if (count >= 3) {
            return {
                text: 'BEST VALUE · FAMILY DISCOUNT',
                className: 'bg-[#FFE600] text-[#042C89]'
            };
        }
        return {
            text: 'STANDARD PASS',
            className: 'bg-[#E2EDF8] text-[#042C89]'
        };
    };

    const modalSubtitle = `${campTitle} · ${venueName} · Holiday Camp`;

    const handleSelectAndBook = (plan) => {
        onClose();
        if (onBook) {
            onBook({
                ...camp,
                selectedPlan: plan,
                paymentPlanId: plan?.id,
                price: plan?.price != null ? Number(plan.price) : camp?.price
            });
        }
    };

    if (!isOpen) return null;

    const numPlans = plansForStudentCount.length;
    const modalMaxWidth =
        numPlans >= 3
            ? 'max-w-[880px]'
            : numPlans === 2
            ? 'max-w-[660px]'
            : 'max-w-[560px]';

    const gridColsClass =
        numPlans >= 3
            ? 'grid-cols-1 md:grid-cols-3'
            : numPlans === 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : 'grid-cols-1';

    return (
        <ModalShell
            isOpen={isOpen}
            onClose={onClose}
            title="Camp Prices"
            subtitle={modalSubtitle}
            maxWidth={modalMaxWidth}
            headerDivider={true}
        >
            {/* Child count tabs */}
            <div className="bg-[#F1F5F9] rounded-full p-1 sm:p-1.5 flex items-center mb-3.5">
                {[1, 2, 3].map((n) => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => setChildren(n)}
                        className={`flex-1 h-10 rounded-full text-[13px] sm:text-[14px] font-bold transition-all cursor-pointer ${
                            children === n
                                ? 'bg-[#042C89] text-white shadow-sm'
                                : 'text-[#042C89] hover:bg-[#E2E8F0]'
                        }`}
                    >
                        {n} {n === 1 ? 'child' : 'children'}
                    </button>
                ))}
            </div>

            {/* Member Credit Perk Banner */}
            <div className="bg-[#E8FAF0] text-[#0D7A4A] rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-[13px] sm:text-[14px] font-bold mb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles className="w-4 h-4 text-[#0D7A4A] shrink-0" strokeWidth={2.4} />
                    <span className="truncate">£20 Member Credit applied automatically at checkout</span>
                </div>
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-[#00D084] text-white text-[11px] font-bold uppercase tracking-wider shrink-0">
                    Member Perk
                </span>
            </div>

            {/* Dynamic Camp Plans Grid */}
            <div className={`grid ${gridColsClass} gap-3.5 sm:gap-4 mb-4`}>
                {plansForStudentCount.map((planItem) => {
                    const isSelected = selectedPlanId === planItem.id;
                    const badge = getPlanBadge(planItem);
                    const subtitle = planItem.termsAndCondition ? stripHtml(planItem.termsAndCondition) : null;
                    const parsedFeatures = parsePackageFeatures(planItem);

                    const defaultFeatures = [
                        'UEFA qualified coaches & age-grouped sessions',
                        'Brazilian skills syllabus & Road to Rio map',
                        'Player of the Day daily medals & awards',
                        'Copa de Samba tournament finale'
                    ];

                    const displayFeatures = parsedFeatures.length > 0 ? parsedFeatures : defaultFeatures;
                    const perChildRate = children > 1 && planItem.price ? Math.round(Number(planItem.price) / children) : null;

                    return (
                        <div
                            key={planItem.id}
                            onClick={() => setSelectedPlanId(planItem.id)}
                            className={`relative rounded-[22px] sm:rounded-[24px] p-5 sm:p-6 bg-white transition-all cursor-pointer text-left flex flex-col justify-between ${
                                isSelected
                                    ? 'border-2 border-[#042C89] shadow-sm ring-1 ring-[#042C89]/20'
                                    : 'border border-[#E2E8F0] hover:border-slate-300'
                            }`}
                            role="button"
                            tabIndex={0}
                        >
                            <div>
                                <div className="flex items-start justify-between mb-3 gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-10 h-10 rounded-full bg-[#FFF9D6] flex items-center justify-center shrink-0">
                                            <Sun className="w-5 h-5 text-[#042C89]" />
                                        </div>
                                        <div>
                                            <p className="text-[16px] sm:text-[17px] font-bold text-[#042C89] leading-tight">
                                                {planItem.title}
                                            </p>
                                            {campDatesText && (
                                                <p className="text-[12px] text-[#00A6E3] font-bold mt-0.5">
                                                    {campDatesText}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {badge && (
                                        <span
                                            className={`${badge.className} text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider leading-none shadow-sm shrink-0`}
                                        >
                                            {badge.text}
                                        </span>
                                    )}
                                </div>

                                {subtitle && (
                                    <p
                                        className="text-[12px] sm:text-[13px] text-[#797A88] font-normal mt-1 line-clamp-2"
                                        title={subtitle}
                                    >
                                        {subtitle}
                                    </p>
                                )}

                                <div className="mt-3.5 flex items-baseline leading-none flex-wrap gap-1.5">
                                    <span className="text-[28px] sm:text-[32px] font-black text-[#042C89] tracking-tight font-sans">
                                        £{planItem.price}
                                    </span>
                                    <span className="text-[13px] text-[#64748B] font-bold">
                                        {children > 1 ? `total for ${children} children` : 'per child'}
                                    </span>
                                    {perChildRate != null && (
                                        <span className="text-[12px] text-[#08784A] font-bold ml-1">
                                            (£{perChildRate}/child)
                                        </span>
                                    )}
                                </div>

                                {totalDays && (
                                    <p className="text-[12px] text-[#042C89] font-medium mt-1 flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5 text-[#00A6E3]" />
                                        <span>{totalDays} days of camp included</span>
                                    </p>
                                )}

                                {planItem.discountNote && (
                                    <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-[#E6FAF2] text-[#08784A] text-[11px] font-bold">
                                        {planItem.discountNote}
                                    </span>
                                )}
                            </div>

                            {displayFeatures.length > 0 && (
                                <div className="mt-3">
                                    <div className="border-t border-[#E2E8F0] my-3" />
                                    <ul className="space-y-2 text-[12px] sm:text-[13px] text-[#34353B] font-normal leading-snug">
                                        {displayFeatures.map((feat, idx) => (
                                            <li key={idx} className="flex items-start gap-2">
                                                <Tick />
                                                <span>{feat}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Book button for selected card */}
                            <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleSelectAndBook(planItem);
                                    }}
                                    className="w-full h-11 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[13px] sm:text-[14px] font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                                >
                                    <span>Book this camp</span>
                                    <ArrowRight size={15} strokeWidth={2.5} />
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Camp Uniform Kit Box */}
            <div className="rounded-[22px] sm:rounded-[24px] bg-[#042C89] p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 p-1.5">
                        <img
                            src="/Samba-connect-images/samba-uniform.png"
                            alt="Samba Camp Uniform"
                            className="h-full w-auto object-contain"
                            onError={(e) => {
                                e.target.style.display = 'none';
                            }}
                        />
                    </div>
                    <div>
                        <span className="inline-block bg-[#FFE600] text-[#042C89] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-1">
                            Camp Uniform
                        </span>
                        <h4 className="text-[15px] sm:text-[16px] font-bold leading-tight text-white">
                            Samba Camp Kit (£15)
                        </h4>
                        <p className="text-[12px] text-[#C9D3F0] mt-0.5 leading-snug">
                            Shirt, shorts + socks. Already have a Samba kit? Use your existing kit for £0!
                        </p>
                    </div>
                </div>

                <div className="text-right shrink-0">
                    <p className="text-[22px] font-black text-[#FFDE14] leading-none">£15</p>
                    <p className="text-[10px] text-[#C9D3F0] font-medium mt-0.5">optional add-on</p>
                </div>
            </div>

            {/* Footer Multi-Child Discount Note */}
            <div className="mt-3 px-1">
                <p className="text-[#08784A] text-[12px] font-bold leading-snug flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#00D084] shrink-0" />
                    <span>Sibling &amp; multi-child discounts are automatically applied when you select 2 or more children.</span>
                </p>
                <p className="text-[#797A88] text-[12px] font-normal mt-0.5 leading-snug">
                    Full camp duration includes coaching, tournament matches, medal awards, and continuous supervision.
                </p>
            </div>
        </ModalShell>
    );
}

export default CampPricesModal;
