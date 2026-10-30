import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, ChevronRight, Mail, Star, Sun, Gift, User, ArrowLeftRight, Snowflake, XCircle, Flag } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { showSuccess } from '../../../utils/swalHelper';
import CancelMembershipModal from '../../components/membership/CancelMembershipModal';
import FreezeMembershipModal from '../../components/membership/FreezeMembershipModal';
import TransferClassModal from '../../components/membership/TransferClassModal';
import { useProfile } from '../../context/ProfileContext';

const OUTLINE_BTN =
  'h-[42px] px-5 rounded-full border-[1.5px] border-[#042C89] bg-white text-[#042C89] hover:bg-gray-50 font-bold text-[13px] transition cursor-pointer whitespace-nowrap';

const StatusPill = ({ status }) => (
  <span
    className={`bg-white h-7 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
      status === 'Active' ? 'text-[#00A870]' : 'text-[#042C89]'
    }`}
  >
    {status === 'Active' && <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />}
    {status}
  </span>
);

const PlanCard = ({ icon, title, status, fields, buttons }) => (
  <div className="bg-white rounded-[28px] overflow-hidden border border-[#042C89]/10">
    {/* Navy header bar */}
    <div className="bg-[#042C89] text-white px-7 py-5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 text-[17px] font-poppins font-bold min-w-0">
        <span className="text-[#FFDE14] shrink-0">{icon}</span>
        <span className="truncate">{title}</span>
      </div>
      <StatusPill status={status} />
    </div>

    {/* Body */}
    <div className="px-7 pt-6 pb-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-4 mb-3">
        {fields.map((f) => (
          <div key={f.label} className="min-w-0">
            <span className="text-[12px] text-[#797A88] font-semibold block mb-1.5">{f.label}</span>
            <span className="text-[15px] font-bold text-[#042C89] block">{f.value}</span>
            {f.progress !== undefined && (
              <div className="w-[138px] max-w-full h-1.5 mt-1.5 bg-[#E6ECF7] rounded-full overflow-hidden">
                <div className="h-full bg-[#00D084] rounded-full" style={{ width: `${f.progress}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {buttons.map((b) => (
          <button key={b.label} onClick={b.onClick} className={OUTLINE_BTN}>
            {b.label}
          </button>
        ))}
      </div>
    </div>
  </div>
);

const PageHeading = ({ line1, line2 }) => (
  <div className="mb-8">
    <h1 className="text-4xl sm:text-[34px] font-recline font-bold text-[#042C89] leading-tight">
      {line1}
    </h1>
    <div className="font-gasoek gasoek text-[35px] sm:text-[42px] text-[#00D084] leading-tight">
      <span className="relative inline-block">
        <span className="relative z-10 gasoek">{line2}</span>
        <img
          src="/Samba-connect-images/swoosh-underline-yellow.png"
          className="absolute left-0 right-0 -bottom-1.5 sm:-bottom-2 w-full h-2.5 sm:h-3.5 object-fill pointer-events-none"
          alt=""
        />
      </span>
    </div>
  </div>
);

const DETAIL_CARD = 'bg-white rounded-[28px] p-6 border border-[#042C89]/10';

const TILE_STYLES = {
  attended: 'bg-[#00D084] text-white',
  away: 'bg-[#F5A524] text-white',
  next: 'bg-[#042C89] text-white',
  upcoming: 'bg-[#F5F8FD] text-[#042C89] border border-[#042C89]/10',
};

const PAYMENTS = [
  { date: '1 Nov 2026', desc: 'Monthly membership', amount: '£51.99', status: 'Scheduled' },
  { date: '17 Oct 2026', desc: 'Oct sessions + starter pack', amount: '£82.83', status: 'Paid' },
  { date: '17 Oct 2026', desc: 'Royal Mail delivery', amount: '£4.99', status: 'Paid' },
];

const PlansAndPayments = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { profile, fetchProfileData } = useProfile();
  const [activeTab, setActiveTab] = useState('Plans & bookings');
  const [selectedPlanDetail, setSelectedPlanDetail] = useState(searchParams.get('plan') || null);
  const [activeModal, setActiveModal] = useState(null); // 'transfer' | 'freeze' | 'cancel' | null

  useEffect(() => {
    fetchProfileData?.();
  }, [fetchProfileData]);

  const primaryChildName =
    profile?.students?.[0]?.studentFirstName ||
    profile?.adminMeta?.students?.[0]?.studentFirstName ||
    'Leo';

  const allBookings = useMemo(() => {
    if (Array.isArray(profile?.bookings)) return profile.bookings;
    if (profile?.groupedBookings && typeof profile.groupedBookings === "object") {
      return Object.values(profile.groupedBookings).filter(Array.isArray).flat();
    }
    return profile?.combinedBookings || [];
  }, [profile]);

  const activeMembershipBooking = useMemo(() => {
    return (
      allBookings.find(
        (b) =>
          /membership/i.test(b?.serviceType || b?.planType || '') &&
          b?.status !== 'cancelled'
      ) ||
      allBookings[0] ||
      null
    );
  }, [allBookings]);

  useEffect(() => {
    const plan = searchParams.get('plan');
    if (plan) setSelectedPlanDetail(plan);
  }, [searchParams]);

  // If viewing details for membership
  if (selectedPlanDetail === 'leo' || selectedPlanDetail === 'membership') {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Back link */}
        <button
          onClick={() => setSelectedPlanDetail(null)}
          className="flex items-center gap-2 text-xs font-bold text-[#042C89] hover:underline mb-4 cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to Plans &amp; payments</span>
        </button>

        {/* Heading */}
        <PageHeading line1={`${primaryChildName}'s`} line2="membership." />

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
          {/* LEFT: ATTENDANCE & PAYMENTS */}
          <div className="space-y-6 min-w-0">
            {/* Attendance Card */}
            <div className={DETAIL_CARD}>
              <h2 className="text-[18px] font-poppins font-bold text-[#042C89] leading-snug">Attendance</h2>
              <p className="text-[13px] text-[#797A88] font-normal mt-0.5 mb-5">
                Term 1 · Autumn 2026
              </p>

              {/* Attendance date tiles */}
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5 mb-6">
                {[
                  { date: '20', month: 'Oct', status: 'attended' },
                  { date: '27', month: 'Oct', status: 'attended' },
                  { date: '3', month: 'Nov', status: 'away' },
                  { date: '10', month: 'Nov', status: 'attended' },
                  { date: '17', month: 'Nov', status: 'next' },
                  { date: '24', month: 'Nov', status: 'upcoming' },
                  { date: '1', month: 'Dec', status: 'upcoming' },
                  { date: '8', month: 'Dec', status: 'upcoming' },
                  { date: '15', month: 'Dec', status: 'upcoming' },
                  { date: '22', month: 'Dec', status: 'upcoming' },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className={`h-[80px] rounded-2xl flex flex-col gap-2 items-center justify-center ${TILE_STYLES[item.status]}`}
                  >
                    <span className="text-[16px] font-bold leading-none">{item.date}</span>
                    <span
                      className={`text-[11px] font-bold mt-1.5 leading-none ${
                        item.status === 'upcoming' ? 'text-[#797A88]' : ''
                      }`}
                    >
                      {item.month}
                    </span>
                  </div>
                ))}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[13px] font-bold text-[#34353B]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00D084]"></span>
                  <span>Attended 3</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F5A524]"></span>
                  <span>Away 1 (no credit)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#042C89]"></span>
                  <span>Next session</span>
                </div>
              </div>
            </div>

            {/* Payments Table Card */}
            <div className={`${DETAIL_CARD} lg:pb-[92px]`}>
              <h2 className="text-[18px] font-poppins font-bold text-[#042C89] leading-snug">Payments</h2>
              <p className="text-[13px] text-[#797A88] font-medium mt-0.5 mb-5">
                Direct Debit on the 1st of each month
              </p>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] table-fixed text-left">
                  <colgroup>
                    <col className="w-[21%]" />
                    <col className="w-[41%]" />
                    <col className="w-[16%]" />
                    <col />
                  </colgroup>
                  <thead>
                    <tr className="h-[38px] text-[12px] font-bold text-[#797A88]">
                      <th className="pl-5 bg-[#F5F7FC] rounded-l-xl font-bold">Date</th>
                      <th className="bg-[#F5F7FC] font-bold">Description</th>
                      <th className="bg-[#F5F7FC] font-bold">Amount</th>
                      <th className="bg-[#F5F7FC] rounded-r-xl font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PAYMENTS.map((row, idx) => (
                      <tr
                        key={idx}
                        className={`h-[60px] ${
                          idx !== PAYMENTS.length - 1 ? 'border-b border-[#042C89]/10' : ''
                        }`}
                      >
                        <td className="pl-5 text-[14px] font-bold text-[#042C89]">{row.date}</td>
                        <td className="text-[14px] text-[#34353B] pr-2">{row.desc}</td>
                        <td className="text-[14px] font-bold text-[#042C89]">{row.amount}</td>
                        <td>
                          {row.status === 'Paid' ? (
                            <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#DDF8EC] text-[#067A4B] text-[12px] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]"></span>
                              Paid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#EEF1F6] text-[#4B5563] text-[12px] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#797A88]"></span>
                              Scheduled
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: PLAN STATUS & MANAGE MEMBERSHIP */}
       <div className="space-y-6 min-w-0">
            {/* Plan Status Card */}
            <div className="bg-[#042C89] rounded-[24px] p-4 text-white">
              {/* Green status box */}
              <div className="relative overflow-hidden rounded-[20px] bg-[#10D184] h-20 px-6 flex flex-col justify-center text-[#042C89]">
                {/* darker green swoosh (bottom-right) */}
                <div className="absolute top-[26px] -right-[115px] w-[244px] h-[244px] rounded-full bg-[#0AAE6B] pointer-events-none" />
                <div className="relative z-10">
                  <p className="text-[16px] font-bold leading-tight">Plan status</p>
                  <p className="text-[14px] font-bold">Active</p>
                </div>
              </div>

              <div className="px-5">
                {/* Account holder */}
                <div className="flex items-center gap-3 mt-6">
                  <div className="w-14 h-14 rounded-full bg-[#0A9BDC] text-white text-xl font-bold flex items-center justify-center shrink-0">
                    S
                  </div>
                  <div>
                    <p className="text-[16px] font-bold text-white leading-tight">Account holder</p>
                    <p className="text-[13px] text-[#C9D3F0] mt-0.5">Sarah Smith · Mum</p>
                  </div>
                </div>

                {/* Details */}
                <div className="mt-5">
                  {[
                    ['Venue', 'Wimbledon · Tuesdays'],
                    ['Plan', '12 months · Leo'],
                    ['Monthly price', '£51.99'],
                    ['Next payment', '1 Nov 2026'],
                    ['Direct Debit ref', 'SAMBA-LEO-0312'],
                  ].map(([label, value]) => (
                    <div key={label} className="py-2.5 border-b border-white/15">
                      <span className="text-[13px] font-semibold text-[#C9D3F0] block mb-0.5">{label}</span>
                      <span className="text-[16px] font-bold text-white block">{value}</span>
                    </div>
                  ))}

                  <div className="py-2.5">
                    <span className="text-[13px] font-semibold text-[#C9D3F0] mb-[0.5px] block">Progress</span>
                    <div className="flex items-center justify-between text-[16px] font-bold text-white">
                      <span>1 of 12 months</span>
                      <span className="text-[13px] text-[#C9D3F0] font-bold">8%</span>
                    </div>
                    <div className="w-full h-[8px] bg-white/20 rounded-full overflow-hidden mt-1.5">
                      <div className="h-full bg-[#00D084] rounded-full w-[8%]"></div>
                    </div>
                  </div>
                </div>

                {/* Email button (slightly wider than the fields above) */}
                <button
                  onClick={() => showSuccess("Support", "Opening support email...")}
                  className="mt-7 -mx-1.5 w-[calc(100%+12px)] h-[52px] rounded-full bg-white border-2 border-[#00D084] text-[#0A7A4B] hover:bg-gray-50 font-bold text-[14px] flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Mail size={12} className='stroke-[3]'/>
                  <span>Questions? Email us</span>
                </button>

                <a
                  href="https://samba.com/leaving"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center mt-2 pb-1"
                >
                  <span className="block text-[14px] font-bold pt-1 text-white">Leaving Samba?</span>
                  <span className="block text-[12px] text-white/75 pt-2 hover:text-white">
                    See your plan terms first
                  </span>
                </a>
              </div>
            </div>

            {/* Manage Membership Card */}
            <div className="bg-white rounded-[20px] p-4 border border-[#042C89]/10">
              <h3 className="text-[17px] font-poppins font-bold text-[#042C89] px-1.5 mb-3">
                Manage membership
              </h3>

              <div className="space-y-3">
                {[
                  {
                    title: 'Transfer class',
                    desc: 'Move to another venue, day or time',
                    icon: <ArrowLeftRight size={15} className="text-[#00A6E3]" />,
                  },
                  {
                    title: 'Freeze membership',
                    desc: '1 month at a time · 2 left this year',
                    icon: <Snowflake size={15} className="text-[#00A6E3]" />,
                  },
                  {
                    title: 'Cancel membership',
                    desc: 'Turn off auto-renew at the end of the plan',
                    icon: <XCircle size={15} className="text-[#E5383B]" />,
                    titleColor: 'text-[#E5383B]',
                  },
                  {
                    title: 'Report an issue',
                    desc: 'Tell us about a problem',
                    icon: <Flag size={15} className="text-[#00A6E3]" />,
                  },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (item.title === 'Transfer class') setActiveModal('transfer');
                      else if (item.title === 'Freeze membership') setActiveModal('freeze');
                      else if (item.title === 'Cancel membership') setActiveModal('cancel');
                      else if (item.title === 'Report an issue') navigate('/surveys?tab=Issues');
                    }}
                    className="w-full px-3 py-3 rounded-2xl bg-[#F5F7FC] hover:bg-[#EDF1FA] flex items-center justify-between text-left transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 stroke-[3] h-8 rounded-full bg-white flex items-center justify-center shrink-0">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-[15px] font-bold ${item.titleColor || 'text-[#042C89]'}`}>
                          {item.title}
                        </p>
                        <p className="text-[12px] text-[#797A88] truncate">{item.desc}</p>
                      </div>
                    </div>
                    <ChevronRight size={15}  className="text-[#797A88] stroke-[3] shrink-0 group-hover:translate-x-0.5 transition" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Membership Modals */}
        <CancelMembershipModal
          isOpen={activeModal === 'cancel'}
          onClose={() => setActiveModal(null)}
          onSwitchToTransfer={() => setActiveModal('transfer')}
          booking={activeMembershipBooking || { students: [{ studentFirstName: primaryChildName }] }}
        />
        <FreezeMembershipModal
          isOpen={activeModal === 'freeze'}
          onClose={() => setActiveModal(null)}
          booking={activeMembershipBooking || { students: [{ studentFirstName: primaryChildName }] }}
        />
        <TransferClassModal
          isOpen={activeModal === 'transfer'}
          onClose={() => setActiveModal(null)}
          booking={activeMembershipBooking || { students: [{ studentFirstName: primaryChildName }] }}
        />
      </div>
    );
  }

  // View 1: Main Plans & Payments List
  const openDetails = () => setSelectedPlanDetail('leo');
  const openReceipt = () => showSuccess("Receipt", "Opening receipt download...");

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* HEADER */}
      <PageHeading line1="Your plans" line2="and payments." />

      {/* TABS & POINTS ROW */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        {/* Tabs */}
        <div className="inline-flex self-start items-center gap-3 bg-white border border-[#042C89]/10 p-2 rounded-full max-w-full overflow-x-auto">
          {['Plans & bookings', 'Payments', 'Payment method'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-[44px] px-5 rounded-full text-[15px] font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === tab
                  ? 'bg-[#042C89] text-white'
                  : 'text-[#042C89] hover:bg-gray-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Points Pill */}
        <div className="inline-flex self-start lg:self-auto items-center gap-3 bg-white border border-[#042C89]/10 p-2 pl-3 rounded-full">
          <span className="w-7 h-7 rounded-full bg-[#FFDE14] flex items-center justify-center shrink-0">
<img src="/Samba-connect-images/icon-star-badge-navy.png" className='w-3' alt="" />          </span>
          <span className="text-[14px] font-bold text-[#042C89] whitespace-nowrap">
            You&apos;ve collected 350 points
          </span>
          <Link
            to="/refer"
            className="h-10 px-5 rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[13px] flex items-center whitespace-nowrap transition"
          >
            See rewards
          </Link>
        </div>
      </div>

      {/* PLANS LIST */}
      <div className="space-y-6">
        <PlanCard
          icon={<Star size={18} className='stroke-[3]' />}
          title="Weekly classes membership · Leo"
          status="Active"
          fields={[
            { label: 'Plan', value: '12 months' },
            { label: 'Venue', value: 'Wimbledon · Tue' },
            { label: 'Monthly', value: '£51.99' },
            { label: 'Started', value: '17 Oct 2026' },
            { label: 'Progress', value: '1 of 12 months', progress: 8 },
            { label: 'Paid by', value: 'Direct Debit' },
          ]}
          buttons={[
            { label: 'See details', onClick: openDetails },
            { label: 'Attendance', onClick: openDetails },
            { label: 'Payments', onClick: openDetails },
          ]}
        />

        <PlanCard
          icon={<Sun size={18}  className='stroke-[3]' />}
          title="Holiday camp · Easter Skills Accelerator"
          status="Booked"
          fields={[
            { label: 'Camp', value: 'Easter · 4 days' },
            { label: 'Child', value: 'Leo' },
            { label: 'Venue', value: 'Wimbledon' },
            { label: 'Paid', value: '£79.00 by card' },
            { label: 'Booked', value: '2 Mar 2027' },
            { label: 'Discount', value: '£20 camp credit' },
          ]}
          buttons={[
            { label: 'See details', onClick: openDetails },
            { label: 'Receipt', onClick: openReceipt },
          ]}
        />

        <PlanCard
          icon={<Gift size={18}  className='stroke-[3]' />}
          title="Birthday party · Gold package"
          status="Completed"
          fields={[
            { label: 'Package', value: 'Gold' },
            { label: 'Paid', value: '£315.00 by card' },
            { label: 'Party date', value: '12 Sep 2026' },
            { label: 'Venue', value: 'Wimbledon' },
            { label: 'Coach', value: 'Ethan' },
            { label: 'Booked', value: '20 Aug 2026' },
          ]}
          buttons={[
            { label: 'See details', onClick: openDetails },
            { label: 'Receipt', onClick: openReceipt },
          ]}
        />

        <PlanCard
          icon={<User size={18}  className='stroke-[3]' />}
          title="One-to-one training · Mia"
          status="Completed"
          fields={[
            { label: 'Package', value: '5 sessions' },
            { label: 'Paid', value: '£199.99 by card' },
            { label: 'Venue', value: 'Greenwich' },
            { label: 'Coach', value: 'Kym' },
            { label: 'Sessions', value: '5 of 5' },
            { label: 'Booked', value: '1 Jul 2026' },
          ]}
          buttons={[
            { label: 'See details', onClick: openDetails },
            { label: 'Receipt', onClick: openReceipt },
            { label: 'Attendance', onClick: openDetails },
          ]}
        />
      </div>
    </div>
  );
};

export default PlansAndPayments;