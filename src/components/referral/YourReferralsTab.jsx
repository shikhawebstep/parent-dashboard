import React, { useEffect, useState } from 'react';
import Loader from '../Loader';

// Status pill styles (text + background + dot)
const statusStyles = {
    Joined: { pill: 'bg-[#E6FAF2] text-[#08784A]', dot: 'bg-[#00D084]' },
    'Trial booked': { pill: 'bg-[#E3F3FC] text-[#042C89]', dot: 'bg-[#00A6E3]' },
    default: { pill: 'bg-gray-100 text-[#3F4254]', dot: 'bg-[#797A88]' },
};

const YourReferralsTab = () => {
    const [referrals, setReferrals] = useState([]);
    const [loading, setLoading] = useState(false);
    const token = localStorage.getItem("parentToken");
    const API_URL = import.meta.env.VITE_API_BASE_URL;

    // Mock data matching Screen 17 as baseline
    const defaultReferrals = [
        { id: 1, date: '20 Oct 2026', friend: 'Tom Jones', email: 'tom.jones@email.com', status: 'Joined', reward: 'Free month' },
        { id: 2, date: '12 Oct 2026', friend: 'Priya Shah', email: 'priya@email.com', status: 'Trial booked', reward: 'Waiting' },
        { id: 3, date: '5 Oct 2026', friend: 'Ella Brown', email: '—', status: 'Invited', reward: 'Link sent' },
        { id: 4, date: '28 Sep 2026', friend: 'Sam Lee', email: 'sam.lee@email.com', status: 'Invited', reward: 'Link sent' },
    ];

    const fetchReferrals = async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_URL}api/parent/referral/list`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await response.json();
            if (response.ok && Array.isArray(data.data?.referrals) && data.data.referrals.length > 0) {
                setReferrals(data.data.referrals);
            } else {
                setReferrals(defaultReferrals);
            }
        } catch {
            setReferrals(defaultReferrals);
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

    const displayList = referrals.length > 0 ? referrals : defaultReferrals;

    const getStatus = (row) => row.status || (row.isJoined ? 'Joined' : 'Invited');
    const joinedCount = displayList.filter((row) => getStatus(row) === 'Joined').length;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Table Section */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-[#D5DBF0] shadow-xs overflow-hidden">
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
                            {displayList.map((row) => {
                                const status = getStatus(row);
                                const s = statusStyles[status] || statusStyles.default;
                                const friendName =
                                    row.friend || `${row.firstName || ''} ${row.lastName || ''}`.trim() || 'Friend';
                                const reward = row.reward || (status === 'Joined' ? 'Free month' : 'Waiting');
                                const rewardIsWin = reward === 'Free month';

                                return (
                                    <tr key={row.id} className="hover:bg-[#F6F8FC]/60 transition-colors">
                                        <td className="px-6 py-5 text-xs font-bold text-[#042C89] whitespace-nowrap">
                                            {row.date ||
                                                (row.createdAt
                                                    ? new Date(row.createdAt).toLocaleDateString('en-GB', {
                                                          day: 'numeric',
                                                          month: 'short',
                                                          year: 'numeric',
                                                      })
                                                    : '—')}
                                        </td>
                                        <td className="px-4 py-5 text-xs font-bold text-[#042C89] whitespace-nowrap">
                                            {friendName}
                                        </td>
                                        <td className="px-4 py-5 text-sm font-normal text-[#2B2D42] whitespace-nowrap">
                                            {row.email || '—'}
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
                            })}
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
                        <div className="text-6xl font-gasoek text-[#00D084] leading-none mb-3">
                            {joinedCount}
                        </div>
                        <div className="text-base font-bold text-[#042C89]">
                            {joinedCount === 1 ? 'Friend joined' : 'Friends joined'}
                        </div>
                    </div>

                    <div className="border-t-2 border-[#FFDE14]" />

                    <div>
                        <div className="text-6xl font-gasoek text-[#00D084] leading-none mb-3">
                            {joinedCount}
                        </div>
                        <div className="text-base font-bold text-[#042C89] mb-1">
                            {joinedCount === 1 ? 'Free month earned' : 'Free months earned'}
                        </div>
                        <p className="text-[11px] text-[#797A88] font-medium">
                            Used on your 1 Nov payment
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default YourReferralsTab;