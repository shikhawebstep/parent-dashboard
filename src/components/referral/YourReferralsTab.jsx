import React, { useEffect, useState } from 'react';
import Loader from '../Loader';

// Status pill styles (text + background + dot)
const statusStyles = {
    Joined: { pill: 'bg-[#E6FAF2] text-[#08784A]', dot: 'bg-[#00D084]' },
    'Trial booked': { pill: 'bg-[#E3F3FC] text-[#042C89]', dot: 'bg-[#00A6E3]' },
    Invited: { pill: 'bg-[#F1F4FB] text-[#797A88]', dot: 'bg-[#797A88]' },
    default: { pill: 'bg-[#F1F4FB] text-[#797A88]', dot: 'bg-[#797A88]' },
};

const DEFAULT_REFERRALS = [
    {
        id: 'ref-1',
        friend: 'Tom Jones',
        date: '20 Oct 2026',
        email: 'tom.jones@example.com',
        status: 'Joined',
        reward: 'Free month',
        subtitle: '20 Oct 2026 · Free month',
    },
    {
        id: 'ref-2',
        friend: 'Priya Shah',
        date: '12 Oct 2026',
        email: 'priya.shah@example.com',
        status: 'Trial booked',
        reward: 'Waiting',
        subtitle: '12 Oct 2026 · Waiting',
    },
    {
        id: 'ref-3',
        friend: 'Ella Brown',
        date: '5 Oct 2026',
        email: 'ella.brown@example.com',
        status: 'Invited',
        reward: 'Link sent',
        subtitle: '5 Oct 2026 · Link sent',
    },
    {
        id: 'ref-4',
        friend: 'Sam Lee',
        date: '28 Sep 2026',
        email: 'sam.lee@example.com',
        status: 'Invited',
        reward: 'Link sent',
        subtitle: '28 Sep 2026 · Link sent',
    },
];

const getAvatarBg = (status) => {
    const s = String(status || '').toLowerCase();
    if (s.includes('join') || s.includes('trial')) {
        return 'bg-[#00A6E3]';
    }
    return 'bg-[#797A88]';
};

const YourReferralsTab = () => {
    const [referrals, setReferrals] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const token = localStorage.getItem("parentToken");
    const API_URL = import.meta.env.VITE_API_BASE_URL;

    const fetchReferrals = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_URL}api/parent/referral/list`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || data?.status === false) {
                const msg = data?.message || data?.error || `Failed to fetch referrals (${response.status})`;
                setError(msg);
                setReferrals([]);
            } else {
                const list = Array.isArray(data.data?.referrals)
                    ? data.data.referrals
                    : (Array.isArray(data.data) ? data.data : (Array.isArray(data.referrals) ? data.referrals : []));
                setReferrals(list);
            }
        } catch (err) {
            setError(err?.message || "Unable to reach server. Please check your connection.");
            setReferrals([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReferrals();
    }, []);

    if (loading) {
        return <Loader />;
    }

    const getStatus = (row) => row.status || (row.isJoined ? 'Joined' : 'Invited');
    const displayReferrals = referrals.length > 0 ? referrals : DEFAULT_REFERRALS;
    const joinedCount = displayReferrals.filter((row) => getStatus(row) === 'Joined').length;

    return (
        <div className="space-y-4">
            {/* Mobile Metric Stat Cards (< lg) */}
            <div className="grid grid-cols-2 gap-4 sm:gap-4 lg:hidden">
                <div className="bg-[#00D084] rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col justify-end shadow-xs min-h-[110px] sm:min-h-[110px]">
                    <div className="text-[40px] sm:text-4xl font-gasoek text-[#042C89] leading-none">
                        {joinedCount}
                    </div>
                    <div className="text-[13.5px] sm:text-[13px] font-bold text-[#042C89] mt-2 leading-tight">
                        {joinedCount === 1 ? 'Friend joined' : 'Friends joined'}
                    </div>
                </div>

                <div className="bg-[#FFDE14] rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col justify-end shadow-xs min-h-[110px] sm:min-h-[110px]">
                    <div className="text-[40px] sm:text-4xl font-gasoek text-[#042C89] leading-none">
                        {joinedCount}
                    </div>
                    <div className="text-[13.5px] sm:text-[13px] font-bold text-[#042C89] mt-2 leading-tight">
                        {joinedCount === 1 ? 'Free month earned' : 'Free months earned'}
                    </div>
                </div>
            </div>

            {/* Mobile Referral Cards List (< lg) */}
            <div className="space-y-2.5 sm:space-y-3 lg:hidden">
                {displayReferrals.map((row, idx) => {
                    const status = getStatus(row);
                    const s = statusStyles[status] || statusStyles.default;
                    const friendName =
                        row.friend || `${row.firstName || ''} ${row.lastName || ''}`.trim() || 'Friend';
                    const initial = (friendName.charAt(0) || 'F').toUpperCase();
                    const dateStr =
                        row.date ||
                        (row.createdAt
                            ? new Date(row.createdAt).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                              })
                            : '-');
                    const rewardText =
                        row.reward ||
                        (status === 'Joined'
                            ? 'Free month'
                            : status === 'Trial booked'
                            ? 'Waiting'
                            : 'Link sent');
                    const subtitle = row.subtitle || `${dateStr} · ${rewardText}`;
                    const avatarBg = getAvatarBg(status);

                    return (
                        <div
                            key={row.id || row._id || idx}
                            className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#042C89]/10 shadow-xs flex items-center justify-between gap-3"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div
                                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-white text-[13px] sm:text-sm shrink-0 ${avatarBg}`}
                                >
                                    {initial}
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-[13.5px] sm:text-[14px] font-bold text-[#042C89] truncate">
                                        {friendName}
                                    </h3>
                                    <p className="text-[11px] sm:text-[12px] text-[#797A88] font-medium mt-0.5 truncate">
                                        {subtitle}
                                    </p>
                                </div>
                            </div>

                            <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${s.pill}`}
                            >
                                <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                                <span>{status}</span>
                            </span>
                        </div>
                    );
                })}
            </div>

            {/* Desktop Layout (lg+) */}
            <div className="hidden lg:grid grid-cols-4 gap-6 items-start">
                {/* Table Section */}
                <div className="lg:col-span-3 bg-white rounded-3xl border border-[#D5DBF0] shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-[#F6F8FC] text-xs font-semibold text-[#797A88]">
                                    <th className="px-6 py-4 font-semibold">Date</th>
                                    <th className="px-4 py-4 font-semibold">Friend</th>
                                    <th className="px-4 py-4 font-semibold">Email</th>
                                    <th className="px-4 py-4 font-semibold">Status</th>
                                    <th className="px-6 py-4 font-semibold">Reward</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E6EAF5]">
                                {error && referrals.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-10 text-center text-[#e53e3e] text-sm font-medium">
                                            {error}
                                        </td>
                                    </tr>
                                ) : displayReferrals.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-[#797A88] text-sm font-medium">
                                            No referrals yet. Invite your friends to start earning free months!
                                        </td>
                                    </tr>
                                ) : (
                                    displayReferrals.map((row) => {
                                        const status = getStatus(row);
                                        const s = statusStyles[status] || statusStyles.default;
                                        const friendName =
                                            row.friend || `${row.firstName || ''} ${row.lastName || ''}`.trim() || 'NA';
                                        const reward = row.reward || (status === 'Joined' ? 'Free month' : '-');
                                        const rewardIsWin = reward === 'Free month';

                                        return (
                                            <tr key={row.id || row._id || Math.random()} className="hover:bg-[#F6F8FC]/60 transition-colors">
                                                <td className="px-6 py-5 text-xs font-bold text-[#042C89] whitespace-nowrap">
                                                    {row.date ||
                                                        (row.createdAt
                                                            ? new Date(row.createdAt).toLocaleDateString('en-GB', {
                                                                  day: 'numeric',
                                                                  month: 'short',
                                                                  year: 'numeric',
                                                              })
                                                            : '-')}
                                                </td>
                                                <td className="px-4 py-5 text-xs font-bold text-[#042C89] whitespace-nowrap">
                                                    {friendName}
                                                </td>
                                                <td className="px-4 py-5 text-sm font-normal text-[#2B2D42] whitespace-nowrap">
                                                    {row.email || '-'}
                                                </td>
                                                <td className="px-4 py-5 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${s.pill}`}
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                                                        <span>{status}</span>
                                                    </span>
                                                </td>
                                                <td
                                                    className={`px-6 py-5 text-xs font-bold whitespace-nowrap ${
                                                        rewardIsWin ? 'text-[#08784A]' : 'text-[#797A88]'
                                                    }`}
                                                >
                                                    {reward}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Right Stats Card: green/yellow frame with white inner card */}
                <div
                    className="rounded-[32px] p-4 shadow-xs"
                    style={{
                        background: 'linear-gradient(172deg, #00D084 0 34%, #FFDE14 34% 100%)',
                    }}
                >
                    <div className="bg-white rounded-3xl px-7 py-8 text-[#042C89] flex flex-col space-y-7">
                        <div>
                            <div className="text-[56px] font-gasoek text-[#00D084] leading-none mb-3">
                                {joinedCount}
                            </div>
                            <div className="text-[17px] font-bold text-[#042C89]">
                                {joinedCount === 1 ? 'Friend joined' : 'Friends joined'}
                            </div>
                        </div>

                        <div className="border-t-2 border-[#FFDE14]" />

                        <div>
                            <div className="text-[56px] font-gasoek text-[#00D084] leading-none mb-3">
                                {joinedCount}
                            </div>
                            <div className="text-[17px] font-bold text-[#042C89] mb-1">
                                {joinedCount === 1 ? 'Free month earned' : 'Free months earned'}
                            </div>
                            <p className="text-[12px] text-[#797A88] font-medium">
                                {joinedCount > 0 ? 'Applied to your upcoming billing' : 'Invite friends to earn rewards'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default YourReferralsTab;
