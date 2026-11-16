import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Clock, Snowflake, ArrowLeftRight, XCircle, Star, Flag, ChevronRight, RotateCcw } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import Loader from '../../components/Loader';
import BookingDetailView from '../../components/plans-payments/detail/BookingDetailView';

const PlanDetails = () => {
  const { bookingType: routeBookingType, id: routeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, fetchProfileData } = useProfile();

  const [bookingDetail, setBookingDetail] = useState(location.state?.booking || null);
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState(null);

  const [activeModal, setActiveModal] = useState(null); // 'transfer' | 'freeze' | 'cancel' | null
  const [modalBooking, setModalBooking] = useState(null);

  useEffect(() => {
    fetchProfileData?.();
  }, [fetchProfileData]);

  // Determine bookingId and bType from params
  const bookingId = routeId;
  const bType = (
    routeBookingType ||
    (bookingDetail?.serviceType?.includes('trial') ? 'trial' : 'membership')
  ).toLowerCase();

  /**
   * Fetch specific booking details strictly from GET /api/parent/plans-payments/details/:bookingType/:id
   */
  const fetchDetailData = useCallback(async () => {
    if (!bookingId) return;
    setLoading(true);
    setError(null);

    const token = localStorage.getItem('parentToken');
    const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
    const primaryBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

    const myHeaders = new Headers();
    if (token) myHeaders.append('Authorization', `Bearer ${token}`);

    const requestOptions = {
      method: 'GET',
      headers: myHeaders,
      redirect: 'follow',
    };

    try {
      let res = await fetch(`${primaryBase}api/parent/plans-payments/details/${bType}/${bookingId}`, requestOptions);

      if (!res.ok && !primaryBase.includes('localhost:5000')) {
        try {
          const localRes = await fetch(`http://localhost:5000/api/parent/plans-payments/details/${bType}/${bookingId}`, requestOptions);
          if (localRes.ok) res = localRes;
        } catch (_) {}
      }

      if (res.ok) {
        const json = await res.json();
        const data = json?.booking || json?.data?.booking || json?.data || json;
        setBookingDetail(data);
      } else {
        // Fallback to /my-bookings to find booking by id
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
            const found = list.find((item) => String(item.id) === String(bookingId));
            if (found) {
              setBookingDetail(found);
              setError(null);
              return;
            }
          }
        } catch (_) {}

        const errJson = await res.json().catch(() => null);
        setError(errJson?.message || errJson?.error || `Failed to load details (${res.status})`);
      }
    } catch (err) {
      if (!primaryBase.includes('localhost:5000')) {
        try {
          const localRes = await fetch(`http://localhost:5000/api/parent/plans-payments/details/${bType}/${bookingId}`, requestOptions);
          if (localRes.ok) {
            const json = await localRes.json();
            const data = json?.booking || json?.data?.booking || json?.data || json;
            setBookingDetail(data);
            setLoading(false);
            return;
          }
        } catch (_) {}
      }
      setError(err?.message || 'Failed to fetch booking details.');
    } finally {
      setLoading(false);
    }
  }, [bType, bookingId]);

  useEffect(() => {
    fetchDetailData();
  }, [fetchDetailData]);

  /**
   * Configuration helper for dynamic action buttons (Waiting List, Freeze, Transfer, Cancel, Reactivate, etc.)
   */
  const getActionConfig = useCallback(
    (actionName, targetBooking) => {
      const act = (actionName || '').trim().toLowerCase();

      // Reactivate membership -> open reactivate modal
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

      // Convert waiting list to membership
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

      // Convert waiting list to trial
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

      // Start membership -> navigate to /book-membership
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

      // Rebook trial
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

      // Remove from waiting list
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

      // Add to waiting list -> navigate to /waiting-list
      if (act.includes('waiting list')) {
        return {
          title: 'Add to Waiting List',
          desc: 'Request a spot in another class or venue',
          icon: <Clock size={15} className="text-[#00A6E3]" />,
          onClick: () => navigate('/waiting-list'),
        };
      }

      // Freeze membership -> open freeze modal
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

      // Transfer class -> open transfer modal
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

      // Cancel trial or Cancel membership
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

      // Report an issue -> navigate to /surveys?tab=Issues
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

  if (loading) {
    return (
      <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto py-16 sm:py-28 flex justify-center items-center">
        <Loader />
      </div>
    );
  }

  if (error || !bookingDetail) {
    return (
      <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto py-12 sm:py-20 text-center animate-fadeIn">
        <div className="bg-white rounded-[20px] sm:rounded-[28px] border border-red-200 p-5 sm:p-8 max-w-lg mx-auto shadow-xs">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center mb-3">
            <XCircle size={22} className="sm:w-6 sm:h-6" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#042C89] mb-1">Failed to load booking details</h3>
          <p className="text-xs sm:text-sm text-[#797A88] mb-5">{error || 'Booking detail not found.'}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3">
            <button
              onClick={() => navigate('/payments')}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-[#042C89] text-[#042C89] text-xs font-bold hover:bg-gray-50 transition cursor-pointer"
            >
              Back to Plans
            </button>
            <button
              onClick={fetchDetailData}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#042C89] text-white text-xs font-bold hover:bg-[#032066] transition cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <BookingDetailView
      booking={bookingDetail}
      profile={profile}
      onBack={() => navigate('/payments')}
      getActionConfig={getActionConfig}
      activeModal={activeModal}
      setActiveModal={setActiveModal}
      modalBooking={modalBooking}
      setModalBooking={setModalBooking}
      onActionSuccess={fetchDetailData}
    />
  );
};

export default PlanDetails;
