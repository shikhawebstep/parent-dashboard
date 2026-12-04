import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Star, Sun, Gift, User, ArrowLeftRight, Snowflake, XCircle, Flag, Clock, ChevronRight, RotateCcw, Calendar } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import CancelMembershipModal from '../../components/membership/CancelMembershipModal';
import FreezeMembershipModal from '../../components/membership/FreezeMembershipModal';
import TransferClassModal from '../../components/membership/TransferClassModal';
import ReactivateMembershipModal from '../../components/membership/ReactivateMembershipModal';
import CancelTrial from '../../components/modals/CancelTrial';
import RebookTrialModal from '../../components/modals/RebookTrialModal';
import RescheduleTrialModal from '../../components/modals/RescheduleTrialModal';
import RemoveWaitingListModal from '../../components/modals/RemoveWaitingListModal';
import { useProfile } from '../../context/ProfileContext';
import Loader from '../../components/Loader';

// Modular Plans & Payments components
import PageHeading from '../../components/plans-payments/PageHeading';
import PlanCard from '../../components/plans-payments/PlanCard';
import BookingDetailView from '../../components/plans-payments/detail/BookingDetailView';
import AllPaymentsTab from '../../components/plans-payments/tabs/AllPaymentsTab';
import PaymentMethodTab from '../../components/plans-payments/tabs/PaymentMethodTab';
import { formatDate } from '../../components/plans-payments/helpers';

const PlansAndPayments = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { profile, fetchProfileData } = useProfile();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState('Plans & bookings');
  const [selectedPlanDetail, setSelectedPlanDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // 'transfer' | 'freeze' | 'cancel' | null
  const [modalBooking, setModalBooking] = useState(null);

  useEffect(() => {
    fetchProfileData?.();
  }, [fetchProfileData]);

  /**
   * Fetch plans and payments strictly from GET /api/parent/plans-payments
   */
  const fetchPlansAndPayments = useCallback(async () => {
    setLoading(true);
    setError(null);

    const token = localStorage.getItem('parentToken');
    const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
    const primaryBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

    const myHeaders = new Headers();
    if (token) {
      myHeaders.append('Authorization', `Bearer ${token}`);
    }

    const requestOptions = {
      method: 'GET',
      headers: myHeaders,
      redirect: 'follow',
    };

    try {
      let res = await fetch(`${primaryBase}api/parent/plans-payments`, requestOptions);

      if (!res.ok && !primaryBase.includes('localhost:5000')) {
        try {
          const localRes = await fetch('http://localhost:5000/api/parent/plans-payments', requestOptions);
          if (localRes.ok) res = localRes;
        } catch (_) {}
      }

      let list = [];
      if (res.ok) {
        const json = await res.json();
        list = json?.bookings || json?.data?.bookings || json?.data || [];
      }

      // If /plans-payments endpoint returned empty or failed, fetch from /my-bookings
      if (!Array.isArray(list) || list.length === 0) {
        try {
          const fbRes = await fetch(`${primaryBase}api/parent/my-bookings`, requestOptions);
          if (fbRes.ok) {
            const fbJson = await fbRes.json();
            const d = fbJson?.data?.bookings || fbJson?.data || fbJson?.bookings || [];
            if (Array.isArray(d)) {
              list = d;
            } else if (d && typeof d === 'object') {
              list = [
                ...(d.upcomingBookings || d.upcoming || []),
                ...(d.pastBookings || d.past || []),
                ...(d.cancelledBookings || d.cancelled || []),
                ...(Array.isArray(d.bookings) ? d.bookings : [])
              ];
            }
          }
        } catch (_) {}
      }

      setBookings(Array.isArray(list) ? list : []);
      if (!Array.isArray(list) || list.length === 0) {
        if (!res.ok) {
          const errJson = await res.json().catch(() => null);
          setError(errJson?.message || errJson?.error || `Request failed (${res.status})`);
        }
      } else {
        setError(null);
      }
    } catch (err) {
      try {
        const fbRes = await fetch(`${primaryBase}api/parent/my-bookings`, requestOptions);
        if (fbRes.ok) {
          const fbJson = await fbRes.json();
          const d = fbJson?.data?.bookings || fbJson?.data || fbJson?.bookings || [];
          let list = [];
          if (Array.isArray(d)) {
            list = d;
          } else if (d && typeof d === 'object') {
            list = [
              ...(d.upcomingBookings || d.upcoming || []),
              ...(d.pastBookings || d.past || []),
              ...(d.cancelledBookings || d.cancelled || [])
            ];
          }
          if (list.length > 0) {
            setBookings(list);
            setError(null);
            setLoading(false);
            return;
          }
        }
      } catch (_) {}
      setError(err?.message || 'Failed to fetch plans and payments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlansAndPayments();
  }, [fetchPlansAndPayments]);

  /**
   * Fetch specific booking details strictly using:
   * GET /api/parent/plans-payments/details/:bookingType/:id
   */
  const fetchBookingDetails = useCallback(async (booking) => {
    if (!booking) return;
    setDetailLoading(true);

    const bType = (booking.bookingType || (booking.serviceType?.includes('trial') ? 'trial' : 'membership')).toLowerCase();
    const bId = booking.id;

    const token = localStorage.getItem('parentToken');
    const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
    const primaryBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

    const myHeaders = new Headers();
    if (token) {
      myHeaders.append('Authorization', `Bearer ${token}`);
    }

    const requestOptions = {
      method: 'GET',
      headers: myHeaders,
      redirect: 'follow',
    };

    try {
      let res = await fetch(`${primaryBase}api/parent/plans-payments/details/${bType}/${bId}`, requestOptions);

      if (!res.ok && !primaryBase.includes('localhost:5000')) {
        try {
          const localRes = await fetch(`http://localhost:5000/api/parent/plans-payments/details/${bType}/${bId}`, requestOptions);
          if (localRes.ok) res = localRes;
        } catch (_) {}
      }

      if (res.ok) {
        const json = await res.json();
        const detailData = json?.booking || json?.data?.booking || json?.data || json;
        setSelectedPlanDetail(detailData);
      } else {
        setSelectedPlanDetail(booking);
      }
    } catch (err) {
      if (!primaryBase.includes('localhost:5000')) {
        try {
          const localRes = await fetch(`http://localhost:5000/api/parent/plans-payments/details/${bType}/${bId}`, requestOptions);
          if (localRes.ok) {
            const json = await localRes.json();
            const detailData = json?.booking || json?.data?.booking || json?.data || json;
            setSelectedPlanDetail(detailData);
            setDetailLoading(false);
            return;
          }
        } catch (_) {}
      }
      setSelectedPlanDetail(booking);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  /**
   * Callback on action success to refresh plans list and selected detail
   */
  const handleActionSuccess = useCallback(() => {
    fetchPlansAndPayments();
    if (selectedPlanDetail) {
      fetchBookingDetails(selectedPlanDetail);
    }
  }, [fetchPlansAndPayments, fetchBookingDetails, selectedPlanDetail]);

  // Sync with legacy query param if present by navigating to dedicated see-details route
  useEffect(() => {
    const planParam = searchParams.get('plan');
    if (planParam) {
      navigate(`/payments/see-details/membership/${planParam}`, { replace: true });
    }
  }, [searchParams, navigate]);

  /**
   * Configuration helper for dynamic action buttons (Waiting List, Freeze, Transfer, Cancel, Reactivate, etc.)
   */
  const getActionConfig = useCallback(
    (actionName, targetBooking) => {
      const act = (actionName || '').trim().toLowerCase();

      if (act.includes('reactivate')) {
        return {
          title: 'Reactivate Membership',
          desc: 'Reactivate and resume your weekly membership',
          icon: <RotateCcw size={15} className="text-[#00D084]" />,
          onClick: () => {
            setModalBooking(targetBooking);
            setActiveModal('reactivate');
          },
        };
      }

      if (act.includes('convert') && act.includes('membership')) {
        return {
          title: 'Convert to Membership',
          desc: 'Convert your waiting list spot to a membership',
          icon: <Star size={15} className="text-[#00D084]" />,
          onClick: () => {
            const vId = targetBooking?.venueId || targetBooking?.venue?.id || '';
            const cId = targetBooking?.classScheduleId || targetBooking?.classSchedule?.id || '';
            navigate(`/book-membership?bookingId=${targetBooking?.id}&venueId=${vId}&classId=${cId}&isWaitingListConversion=true`, {
              state: { booking: targetBooking, bookingId: targetBooking?.id, isWaitingListConversion: true },
            });
          },
        };
      }

      if (act.includes('convert') && act.includes('trial')) {
        return {
          title: 'Convert to Trial',
          desc: 'Convert your waiting list spot to a free trial',
          icon: <RotateCcw size={15} className="text-[#00A6E3]" />,
          onClick: () => {
            const vId = targetBooking?.venueId || targetBooking?.venue?.id || '';
            const cId = targetBooking?.classScheduleId || targetBooking?.classSchedule?.id || '';
            navigate(`/book-free-trial?bookingId=${targetBooking?.id}&venueId=${vId}&classId=${cId}&isWaitingListConversion=true`, {
              state: { booking: targetBooking, bookingId: targetBooking?.id, isWaitingListConversion: true },
            });
          },
        };
      }

      if (act.includes('start membership')) {
        return {
          title: 'Start Membership',
          desc: 'Convert your trial to a full membership',
          icon: <Star size={15} className="text-[#00D084]" />,
          onClick: () => {
            const vId = targetBooking?.venueId || targetBooking?.venue?.id || '';
            const cId = targetBooking?.classScheduleId || targetBooking?.classSchedule?.id || '';
            navigate(`/book-membership?bookingId=${targetBooking?.id}&venueId=${vId}&classId=${cId}&isTrialConversion=true`, {
              state: { booking: targetBooking, bookingId: targetBooking?.id, isTrialConversion: true },
            });
          },
        };
      }

      if (act.includes('reschedule')) {
        return {
          title: 'Reschedule Trial',
          desc: 'Pick a new date, venue or class for your free trial',
          icon: <Calendar size={15} className="text-[#00A6E3]" />,
          onClick: () => {
            setModalBooking(targetBooking);
            setActiveModal('reschedule-trial');
          },
        };
      }

      if (act.includes('rebook')) {
        return {
          title: 'Rebook trial',
          desc: 'Pick a new date for your free trial session',
          icon: <RotateCcw size={15} className="text-[#00A6E3]" />,
          onClick: () => {
            setModalBooking(targetBooking);
            setActiveModal('rebook-trial');
          },
        };
      }

      if ((act.includes('remove') || act.includes('leave')) && act.includes('waiting')) {
        return {
          title: 'Remove from waiting list',
          desc: 'Remove booking from the waiting list',
          icon: <XCircle size={15} className="text-[#FF5C5C]" />,
          titleColor: 'text-[#FF5C5C]',
          onClick: () => {
            setModalBooking(targetBooking);
            setActiveModal('remove-waiting-list');
          },
        };
      }

      if (act.includes('waiting list')) {
        return {
          title: 'Add to Waiting List',
          desc: 'Request a spot in another class or venue',
          icon: <Clock size={15} className="text-[#00A6E3]" />,
          onClick: () => navigate('/waiting-list'),
        };
      }

      if (act.includes('freeze')) {
        return {
          title: 'Freeze membership',
          desc: '1 month at a time · 2 left this year',
          icon: <Snowflake size={15} className="text-[#00A6E3]" />,
          onClick: () => {
            setModalBooking(targetBooking);
            setActiveModal('freeze');
          },
        };
      }

      if (act.includes('transfer')) {
        return {
          title: 'Transfer class',
          desc: 'Move to another venue, day or time',
          icon: <ArrowLeftRight size={15} className="text-[#00A6E3]" />,
          onClick: () => {
            setModalBooking(targetBooking);
            setActiveModal('transfer');
          },
        };
      }

      if (act.includes('cancel')) {
        const isTrial =
          targetBooking?.bookingType?.toLowerCase() === 'trial' ||
          targetBooking?.serviceType?.toLowerCase()?.includes('trial');

        if (act.includes('trial') || isTrial) {
          return {
            title: 'Cancel trial',
            desc: 'Cancel your free trial session',
            icon: <XCircle size={15} className="text-[#FF5C5C]" />,
            titleColor: 'text-[#FF5C5C]',
            onClick: () => {
              setModalBooking(targetBooking);
              setActiveModal('cancel-trial');
            },
          };
        }

        return {
          title: 'Cancel membership',
          desc: 'Cancel membership immediately or at end of plan',
          icon: <XCircle size={15} className="text-[#E5383B]" />,
          titleColor: 'text-[#E5383B]',
          onClick: () => {
            setModalBooking(targetBooking);
            setActiveModal('cancel');
          },
        };
      }

      if (act.includes('issue')) {
        return {
          title: 'Report an issue',
          desc: 'Tell us about a problem',
          icon: <Flag size={15} className="text-[#00A6E3]" />,
          onClick: () => navigate('/surveys?tab=Issues'),
        };
      }

      return {
        title: actionName,
        desc: '',
        icon: <ChevronRight size={15} className="text-[#00A6E3]" />,
        onClick: () => {},
      };
    },
    [navigate]
  );

  // Map each backend booking strictly to PlanCard format
  const mappedPlanCards = useMemo(() => {
    return bookings.map((booking) => {
      const isMembership = /membership/i.test(booking.serviceType || booking.bookingType || '');
      const isTrial = /trial/i.test(booking.serviceType || booking.bookingType || '');

      let icon = <Star size={18} className="stroke-[3]" />;
      if (/camp/i.test(booking.serviceType || '')) {
        icon = <Sun size={18} className="stroke-[3]" />;
      } else if (/party/i.test(booking.serviceType || '')) {
        icon = <Gift size={18} className="stroke-[3]" />;
      } else if (/one-to-one|1:1/i.test(booking.serviceType || '')) {
        icon = <User size={18} className="stroke-[3]" />;
      } else if (isTrial) {
        icon = <Sun size={18} className="stroke-[3]" />;
      }

      const childName = booking.student?.firstName || booking.student?.name || '';
      const serviceTitle = [
        booking.serviceType || booking.plan?.title || 'NA',
        childName,
      ]
        .filter(Boolean)
        .join(' · ');

      const statusLabel = booking.status
        ? booking.status.charAt(0).toUpperCase() + booking.status.slice(1)
        : '';

      const fields = [];

      if (isMembership) {
        if (booking.plan?.durationMonths || booking.plan?.duration || booking.plan?.title) {
          fields.push({
            label: 'Plan',
            value: booking.plan?.duration
              ? `${booking.plan.duration} months`
              : booking.plan?.title,
          });
        }
        if (booking.venue?.name || booking.venue?.area || booking.classSchedule?.day) {
          fields.push({
            label: 'Venue',
            value: [
              booking.venue?.area || booking.venue?.name?.split(' ')[0],
              booking.classSchedule?.day ? booking.classSchedule.day.slice(0, 3).toUpperCase() : '',
            ]
              .filter(Boolean)
              .join(' · '),
          });
        }
        if (booking.plan?.monthlyPrice !== undefined || booking.plan?.price !== undefined) {
          const priceVal = booking.plan?.monthlyPrice ?? booking.plan?.price;
          fields.push({
            label: 'Monthly',
            value: `£${Number(priceVal).toFixed(2)}`,
          });
        }
        if (booking.startDate || booking.createdAt) {
          fields.push({
            label: 'Started',
            value: formatDate(booking.startDate || booking.createdAt),
            desktopOnly: true,
          });
        }
        if (booking.plan?.progress) {
          fields.push({
            label: 'Progress',
            value: booking.plan.progress,
            progress: booking.plan.progressPercentage,
          });
        }
        if (booking.plan?.paymentMethod) {
          fields.push({
            label: 'Paid by',
            value: booking.plan.paymentMethod,
            desktopOnly: true,
          });
        }
      } else if (/camp/i.test(booking.serviceType || '')) {
        fields.push({
          label: 'Camp',
          value: booking.campName || booking.plan?.title || 'Easter · 4 days',
        });
        fields.push({
          label: 'Paid',
          value: booking.amountPaid ? `£${Number(booking.amountPaid).toFixed(2)} by card` : '£79.00 by card',
        });
        fields.push({
          label: 'Venue',
          value: booking.venue?.area || booking.venue?.name?.split(' ')[0] || 'Wimbledon',
        });
        fields.push({
          label: 'Discount',
          value: booking.discount || (booking.creditUsed ? `£${booking.creditUsed} credit` : '£20 credit'),
        });
      } else if (/party/i.test(booking.serviceType || '')) {
        fields.push({
          label: 'Paid',
          value: booking.amountPaid ? `£${Number(booking.amountPaid).toFixed(2)} by card` : '£315.00 by card',
        });
        fields.push({
          label: 'Party date',
          value: formatDate(booking.partyDate || booking.eventDate || booking.createdAt) || '12 Sep 2026',
        });
      } else if (isTrial) {
        if (booking.classSchedule?.className) {
          fields.push({
            label: 'Class',
            value: booking.classSchedule.className,
          });
        }
        if (childName) {
          fields.push({
            label: 'Child',
            value: childName,
          });
        }
        if (booking.venue?.name || booking.venue?.area) {
          fields.push({
            label: 'Venue',
            value: booking.venue?.area || booking.venue?.name?.split(' ')[0] || '',
          });
        }
        if (booking.trialDate || booking.createdAt) {
          fields.push({
            label: 'Trial date',
            value: formatDate(booking.trialDate || booking.createdAt),
          });
        }
        if (booking.classSchedule?.time || booking.classSchedule?.startTime) {
          fields.push({
            label: 'Time',
            value:
              booking.classSchedule.time ||
              `${booking.classSchedule.startTime || ''} - ${booking.classSchedule.endTime || ''}`.trim(),
          });
        }
        if (booking.student?.abilityLevel || booking.classSchedule?.level) {
          fields.push({
            label: 'Level',
            value: booking.student?.abilityLevel || booking.classSchedule?.level,
          });
        }
      } else {
        if (childName) fields.push({ label: 'Child', value: childName });
        if (booking.venue?.name) fields.push({ label: 'Venue', value: booking.venue.name });
        if (booking.createdAt) fields.push({ label: 'Date', value: formatDate(booking.createdAt) });
        if (statusLabel) fields.push({ label: 'Status', value: statusLabel });
      }

      const rawActions = Array.isArray(booking.actions) ? booking.actions : [];
      const buttons = [];

      // If 'Reactivate Membership' is one of the actions, show it first
      if (rawActions.some((a) => /reactivate/i.test(a))) {
        buttons.push({
          label: 'Reactivate Membership',
          onClick: () => {
            setModalBooking(booking);
            setActiveModal('reactivate');
          },
        });
      }

      // If 'Start Membership' is one of the actions, put it first
      if (rawActions.some((a) => /start\s*membership/i.test(a))) {
        buttons.push({
          label: 'Start Membership',
          onClick: () => {
            const vId = booking?.venueId || booking?.venue?.id || '';
            const cId = booking?.classScheduleId || booking?.classSchedule?.id || '';
            navigate(`/book-membership?bookingId=${booking?.id}&venueId=${vId}&classId=${cId}&isTrialConversion=true`, {
              state: { booking, bookingId: booking?.id, isTrialConversion: true },
            });
          },
        });
      }

      // Navigate to dedicated see-details route
      const bType = (
        booking.bookingType ||
        (booking.serviceType?.includes('trial') ? 'trial' : 'membership')
      ).toLowerCase();

      if (/party/i.test(booking.serviceType || '')) {
        buttons.push({
          label: 'Receipt',
          onClick: () => {},
        });
      } else {
        buttons.push({
          label: 'See details',
          onClick: () => navigate(`/payments/see-details/${bType}/${booking.id}`, { state: { booking } }),
        });
        if (isMembership) {
          buttons.push({
            label: 'Attendance',
            onClick: () => navigate(`/payments/see-details/${bType}/${booking.id}`, { state: { booking, initialTab: 'attendance' } }),
          });
        } else if (/camp/i.test(booking.serviceType || '')) {
          buttons.push({
            label: 'Receipt',
            onClick: () => {},
          });
        }
      }

      // Populate other action buttons dynamically according to booking.actions
      rawActions.forEach((act) => {
        if (/start\s*membership|reactivate/i.test(act)) return;
        const config = getActionConfig(act, booking);
        if (config) {
          buttons.push({
            label: act,
            onClick: config.onClick,
          });
        }
      });

      return {
        id: booking.id,
        icon,
        title: serviceTitle,
        status: statusLabel,
        fields,
        buttons,
        raw: booking,
      };
    });
  }, [bookings, navigate, fetchBookingDetails, getActionConfig]);

  // All payments flattened for the "Payments" tab directly from API
  const allPayments = useMemo(() => {
    const list = [];
    bookings.forEach((b) => {
      if (Array.isArray(b.payments)) {
        b.payments.forEach((p) => {
          list.push({
            ...p,
            bookingTitle: b.plan?.title || b.serviceType || '',
            studentName: b.student?.name || b.student?.firstName || '',
          });
        });
      }
    });
    return list.sort(
      (a, b) =>
        new Date(b.chargeDate || b.dueDate || b.createdAt || 0) -
        new Date(a.chargeDate || a.dueDate || a.createdAt || 0)
    );
  }, [bookings]);

  // Find direct debit booking for Payment Method tab
  const directDebitBooking = useMemo(() => {
    return bookings.find(
      (b) => b.plan?.directDebitRef || b.payments?.some((p) => p.goCardlessMandateId)
    );
  }, [bookings]);

  // Detail View: When a plan is selected
  if (detailLoading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto py-28 flex justify-center items-center">
        <Loader />
      </div>
    );
  }

  if (selectedPlanDetail) {
    return (
      <BookingDetailView
        booking={selectedPlanDetail}
        profile={profile}
        onBack={() => setSelectedPlanDetail(null)}
        getActionConfig={getActionConfig}
        activeModal={activeModal}
        setActiveModal={setActiveModal}
        modalBooking={modalBooking}
        setModalBooking={setModalBooking}
        onActionSuccess={handleActionSuccess}
      />
    );
  }

  // Main List View
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-fadeIn">
      {/* HEADER */}
      <PageHeading line1="Your plans" line2="and payments." />

      {/* TABS ROW */}
      {/* Mobile Tabs (3 equal pills) */}
      <div className="w-full grid grid-cols-3 bg-[#EAF2FB] rounded-full p-1 mb-3.5 sm:hidden">
        {[
          { key: 'Plans & bookings', label: 'Plans' },
          { key: 'Payments', label: 'Payments' },
          { key: 'Payment method', label: 'Card' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`min-h-[44px] rounded-full text-[15px] font-bold transition flex items-center justify-center cursor-pointer ${
              activeTab === t.key
                ? 'bg-[#042C89] text-white shadow-xs'
                : 'text-[#042C89] hover:bg-white/50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Mobile Rewards Banner */}
      <div className="sm:hidden w-full h-11 bg-white rounded-full border border-[#042C89]/10 px-3.5 flex items-center justify-between mb-3.5 shadow-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-[#FFDE14] flex items-center justify-center shrink-0">
            <Star size={12} className="text-[#042C89] fill-[#042C89]" />
          </div>
          <span className="text-[11.5px] font-bold text-[#042C89]">
            You&apos;ve collected {profile?.rewardPoints ?? profile?.points ?? 350} points
          </span>
        </div>
        <Link to="/rewards" className="text-[11.5px] font-bold text-[#00A6E3] hover:underline">
          Rewards
        </Link>
      </div>

      {/* Desktop Tabs */}
      <div className="hidden sm:flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        {/* Tabs */}
        <div className="inline-flex self-start items-center gap-3 bg-white border border-[#042C89]/10 p-2 rounded-full max-w-full overflow-x-auto">
          {['Plans & bookings', 'Payments', 'Payment method'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-[44px] px-5 rounded-full text-[15px] font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === tab ? 'bg-[#042C89] text-white' : 'text-[#042C89] hover:bg-gray-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Points Pill (only displayed if points available in profile) */}
        {typeof (profile?.points ?? profile?.rewardPoints) === 'number' && (
          <div className="inline-flex self-start lg:self-auto items-center gap-3 bg-white border border-[#042C89]/10 p-2 pl-3 rounded-full">
            <span className="w-7 h-7 rounded-full bg-[#FFDE14] flex items-center justify-center shrink-0">
              <img src="/Samba-connect-images/icon-star-badge-navy.png" className="w-3" alt="" />
            </span>
            <span className="text-[14px] font-bold text-[#042C89] whitespace-nowrap">
              You&apos;ve collected {profile.points ?? profile.rewardPoints} points
            </span>
            <Link
              to="/refer"
              className="h-10 px-5 rounded-full bg-[#00D084] hover:bg-[#00be78] text-[#042C89] font-bold text-[13px] flex items-center whitespace-nowrap transition"
            >
              See rewards
            </Link>
          </div>
        )}
      </div>

      {/* CONTENT AREA: LOADER / ERROR / TABS */}
      {loading ? (
        <div className="py-20 flex justify-center items-center">
          <Loader />
        </div>
      ) : error ? (
        <div className="bg-white rounded-[28px] border border-red-200 p-8 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-[#042C89] mb-1">Failed to load plans and payments</h3>
          <p className="text-xs sm:text-sm text-[#797A88] mb-4 max-w-md mx-auto">{error}</p>
          <button
            onClick={fetchPlansAndPayments}
            className="px-5 py-2 rounded-full bg-[#042C89] text-white text-xs sm:text-sm font-bold hover:bg-[#032066] transition cursor-pointer shadow-xs"
          >
            Try Again
          </button>
        </div>
      ) : activeTab === 'Plans & bookings' ? (
        <div className="space-y-6">
          {mappedPlanCards.length === 0 ? (
            <div className="bg-white rounded-[28px] p-10 border border-[#042C89]/10 text-center">
              <div className="w-16 h-16 rounded-full bg-[#E8FAF2] text-[#00D084] mx-auto flex items-center justify-center mb-4">
                <Star size={32} />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#042C89] mb-1">No plans or bookings found</h3>
              <p className="text-xs sm:text-sm text-[#797A88] mb-5">
                You currently do not have any active memberships or class bookings.
              </p>
              <Link
                to="/find-a-class"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#042C89] text-white text-xs sm:text-sm font-bold hover:bg-[#032066] transition"
              >
                Find a Class
              </Link>
            </div>
          ) : (
            mappedPlanCards.map((card) => (
              <PlanCard
                key={card.id}
                icon={card.icon}
                title={card.title}
                status={card.status}
                fields={card.fields}
                buttons={card.buttons}
              />
            ))
          )}
        </div>
      ) : activeTab === 'Payments' ? (
        <AllPaymentsTab allPayments={allPayments} />
      ) : (
        <PaymentMethodTab directDebitBooking={directDebitBooking} profile={profile} />
      )}

      {/* Membership Modals */}
      <CancelMembershipModal
        isOpen={activeModal === 'cancel'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        onSwitchToTransfer={() => setActiveModal('transfer')}
        booking={modalBooking || selectedPlanDetail}
        onSuccess={handleActionSuccess}
      />
      <FreezeMembershipModal
        isOpen={activeModal === 'freeze'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || selectedPlanDetail}
        onSuccess={handleActionSuccess}
      />
      <TransferClassModal
        isOpen={activeModal === 'transfer'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || selectedPlanDetail}
        onSuccess={handleActionSuccess}
      />
      <ReactivateMembershipModal
        isOpen={activeModal === 'reactivate'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || selectedPlanDetail}
        onSuccess={handleActionSuccess}
      />
      <CancelTrial
        isOpen={activeModal === 'cancel-trial'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || selectedPlanDetail}
        onSuccess={handleActionSuccess}
      />
      <RebookTrialModal
        isOpen={activeModal === 'rebook-trial'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || selectedPlanDetail}
        onSuccess={handleActionSuccess}
      />
      <RescheduleTrialModal
        isOpen={activeModal === 'reschedule-trial'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || selectedPlanDetail}
        onSuccess={handleActionSuccess}
      />
      <RemoveWaitingListModal
        isOpen={activeModal === 'remove-waiting-list'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || selectedPlanDetail}
        onSuccess={handleActionSuccess}
      />
    </div>
  );
};

export default PlansAndPayments;
