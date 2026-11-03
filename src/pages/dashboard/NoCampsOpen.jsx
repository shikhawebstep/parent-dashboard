import React from 'react';
import { Map as MapIcon } from 'lucide-react';
import { showSuccess } from '../../../utils/swalHelper';
import Icon from '../../components/common/ImageIcon';
import { useProfile } from '../../context/ProfileContext';

// ─────────────────────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────────────────────
const nextCamps = {
    name: 'Christmas',
    dates: 'Mon 21 – Wed 23 December',
    venues: 8,
    membersFrom: 'Mon 16 Nov, 10am',
    everyoneFrom: 'Wed 18 Nov, 10am',
};

const highlights = [
    { icon: 'icon-star-outline-navy', title: 'Six Brazilian legends', text: 'A new legend and two new skills each day' },
    { icon: null, title: 'Road to Rio map', text: 'A sticker for every skill learned' },
    { icon: 'icon-trophy-outline-navy', title: 'Copa de Samba', text: 'Day 4 tournament, medals and trophies' },
];

// ─────────────────────────────────────────────────────────────
// HOLIDAY CAMPS: no camps open
// ─────────────────────────────────────────────────────────────
const NoCampsOpen = () => {
    const { profile } = useProfile();
    const student = profile?.adminMeta?.students?.[0] || profile?.students?.[0];
    const childName = student?.studentFirstName || student?.firstName || '';

    const handleNotify = () => {
        showSuccess('You’re on the list', 'We’ll text and email you when booking opens.');
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
            {/* HERO BANNER */}
            <div className="relative overflow-hidden rounded-3xl bg-[#042C89] text-white min-h-[220px]">
                <div className="relative z-10 px-7 sm:px-8 py-8 md:max-w-[55%]">
                    <span className="block text-[12px] font-bold uppercase text-[#FFDE14]">
                        Holiday camps · Ages 4–12
                    </span>
                    <h1 className="text-[26px] sm:text-[36px] font-recline font-medium text-white mt-3 leading-tight">
                        Skills
                    </h1>
                    <div className="text-[34px] sm:text-[46px] font-gasoek text-[#FFDE14] leading-none mt-1">
                        Accelerator{' '}
                        <span className="highlight-line-white">camps.</span>
                    </div>
                    <p className="text-[15px] text-[#C9D3F0] font-bold mt-6 max-w-[300px]">
                        4 days of football, skills and medals every school holiday.
                    </p>
                </div>

                <img
                    src={`${IMG}/holiday-camp.png`}
                    alt="Kids playing football"
                    className="hidden md:block absolute top-0 right-0 z-10 h-[96%] w-auto max-w-[45%] object-contain object-bottom"
                />
            </div>

            {/* NEXT CAMPS + SIDE CARDS */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6 items-start">
                {/* Next camps card */}
                <div className="bg-white rounded-3xl border border-[#D5DBF0] shadow-xs px-6 sm:px-8 py-7">
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-[#00A6E3] mb-3">
                        Next camps
                    </span>

                    <h2 className="text-[26px] sm:text-[30px] font-recline font-bold text-[#042C89] leading-none">
                        {nextCamps.name} camps
                    </h2>
                    <div className="highlight-line inline-block text-[34px] sm:text-[40px] font-gasoek text-[#00D084] leading-none mt-1">
                        coming soon.
                    </div>

                    <p className="text-[15px] font-bold text-[#042C89] mt-5">
                        {nextCamps.dates} · {nextCamps.venues} venues
                    </p>

                    <div className="space-y-2 mt-3">
                        <div className="flex items-center gap-2 text-[13px] font-bold text-[#042C89]">
                            <Icon name="icon-clock-time-cyan" size={14} />
                            <span>Members can book from {nextCamps.membersFrom}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[13px] font-bold text-[#042C89]">
                            <Icon name="icon-kids-players-navy" size={14} />
                            <span>Everyone else from {nextCamps.everyoneFrom}</span>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mt-6">
                        <button
                            type="button"
                            onClick={handleNotify}
                            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[14px] font-bold transition-colors cursor-pointer"
                        >
                            <Icon name="icon-bell-notification-navy" size={14} white />
                            <span>Notify me</span>
                        </button>
                        <span className="text-[12px] text-[#797A88]">
                            We’ll text and email you when booking opens.
                        </span>
                    </div>
                </div>

                {/* Right column */}
                <div className="space-y-6">
                    {/* Camp credit */}
                    <div className="rounded-3xl bg-[#E8F8F0] border border-[#CDEFDD] px-5 py-5">
                        <div className="flex items-center gap-4">
                            <div className="w-11 h-11 rounded-xl bg-[#00D084] flex items-center justify-center shrink-0">
                                <Icon name="icon-gift-white" size={22} />
                            </div>
                            <div>
                                <h3 className="text-[16px] font-bold text-[#08784A]">
                                    {childName ? `${childName} has £20 camp credit` : 'You have £20 camp credit'}
                                </h3>
                                <p className="text-[13px] text-[#08784A] font-normal">
                                    Ready for Christmas camps
                                </p>
                            </div>
                        </div>
                        <p className="text-[12px] font-bold text-[#08784A] mt-6">
                            12-month member perk · used at checkout
                        </p>
                    </div>

                    {/* Past camps */}
                    <div className="bg-white rounded-3xl border border-[#D5DBF0] shadow-xs px-5 py-5">
                        <h3 className="text-[16px] font-bold text-[#042C89]">{childName ? `${childName}’s past camps` : 'Your past camps'}</h3>
                        <p className="text-[13px] text-[#797A88] mt-1">{student?.venueName ? `Past session · ${student.venueName}` : '-'}</p>
                        <span className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-[#E6FAF2] text-[#00A368] text-[12px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                            Completed
                        </span>
                    </div>
                </div>
            </div>

            {/* CAMP HIGHLIGHTS */}
            <div className="bg-white rounded-3xl border border-[#D5DBF0] shadow-xs px-6 sm:px-8 py-6 grid grid-cols-1 md:grid-cols-3 gap-5">
                {highlights.map((h) => (
                    <div key={h.title} className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#F3F6FB] flex items-center justify-center shrink-0">
                            {h.icon ? (
                                <Icon name={h.icon} size={18} />
                            ) : (
                                <MapIcon size={18} className="text-[#00A6E3]" strokeWidth={2} />
                            )}
                        </div>
                        <div>
                            <h4 className="text-[13px] font-bold text-[#042C89]">{h.title}</h4>
                            <p className="text-[12px] text-[#797A88]">{h.text}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default NoCampsOpen;