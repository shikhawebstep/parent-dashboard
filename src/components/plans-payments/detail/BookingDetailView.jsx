import React from 'react';
import { ArrowLeft } from 'lucide-react';
import PageHeading from '../PageHeading';
import AttendanceCard from './AttendanceCard';
import ClassDetailsCard from './ClassDetailsCard';
import DetailPaymentsTable from './DetailPaymentsTable';
import PlanStatusCard from './PlanStatusCard';
import PlanActionsCard from './PlanActionsCard';
import { formatDate } from '../helpers';
import CancelMembershipModal from '../../membership/CancelMembershipModal';
import FreezeMembershipModal from '../../membership/FreezeMembershipModal';
import TransferClassModal from '../../membership/TransferClassModal';
import ReactivateMembershipModal from '../../membership/ReactivateMembershipModal';
import CancelTrial from '../../modals/CancelTrial';
import RebookTrialModal from '../../modals/RebookTrialModal';
import RemoveWaitingListModal from '../../modals/RemoveWaitingListModal';

const BookingDetailView = ({
  booking,
  profile,
  onBack,
  getActionConfig,
  activeModal,
  setActiveModal,
  modalBooking,
  setModalBooking,
  onActionSuccess,
}) => {
  if (!booking) return null;

  const isMembership = /membership/i.test(booking.serviceType || booking.bookingType || '');
  const paymentsList = Array.isArray(booking.payments) ? booking.payments : [];

  const accountHolderName =
    booking.parent?.name ||
    [booking.payments?.[0]?.firstName || profile?.firstName, booking.payments?.[0]?.lastName || profile?.lastName]
      .filter(Boolean)
      .join(' ');
  const accountHolderRelation = booking.parent?.relation || '';
  const accountInitial = (accountHolderName[0] || 'A').toUpperCase();

  const nextPaymentItem = paymentsList.find(
    (p) => p.paymentStatus === 'submitted' || p.paymentStatus === 'pending'
  );
  const nextPaymentDate = nextPaymentItem
    ? formatDate(nextPaymentItem.dueDate || nextPaymentItem.chargeDate)
    : '';

  const directDebitRef =
    booking.plan?.directDebitRef ||
    booking.payments?.find((p) => p.goCardlessMandateId)?.goCardlessMandateId ||
    '';

  const childName = booking.student?.firstName || booking.student?.name || '';
  const attendanceData = booking.attendance;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto animate-fadeIn">
      {/* Back link */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-xs font-bold text-[#042C89] hover:underline mb-4 cursor-pointer"
      >
        <ArrowLeft size={16} />
        <span>Back to Plans &amp; payments</span>
      </button>

      {/* Heading */}
      <PageHeading
        line1={childName ? `${childName}'s` : 'Plan'}
        line2={isMembership ? 'membership.' : 'booking details.'}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        {/* LEFT COLUMN: ATTENDANCE / CLASS DETAILS & PAYMENTS */}
        <div className="space-y-6 min-w-0">
          {attendanceData ? (
            <AttendanceCard
              attendanceData={attendanceData}
              classSchedule={booking.classSchedule}
              venue={booking.venue}
            />
          ) : (
            <ClassDetailsCard booking={booking} isMembership={isMembership} />
          )}

          <DetailPaymentsTable
            paymentsList={paymentsList}
            planTitle={booking.plan?.title}
            paymentMethod={booking.plan?.paymentMethod}
          />
        </div>

        {/* RIGHT COLUMN: PLAN STATUS & MANAGE ACTIONS */}
        <div className="space-y-6 min-w-0">
          <PlanStatusCard
            status={booking.status}
            accountHolderName={accountHolderName}
            accountHolderRelation={accountHolderRelation}
            accountInitial={accountInitial}
            venueName={booking.venue?.name}
            classDay={booking.classSchedule?.day}
            planTitle={booking.plan?.title || booking.serviceType}
            childName={childName}
            monthlyPrice={booking.plan?.monthlyPrice ?? booking.plan?.price}
            nextPaymentDate={nextPaymentDate}
            directDebitRef={directDebitRef}
            progress={booking.plan?.progress}
            progressPercentage={booking.plan?.progressPercentage}
          />

          <PlanActionsCard
            actions={booking.actions}
            isMembership={isMembership}
            getActionConfig={getActionConfig}
            booking={booking}
          />
        </div>
      </div>

      {/* Membership Modals */}
      <CancelMembershipModal
        isOpen={activeModal === 'cancel'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        onSwitchToTransfer={() => setActiveModal('transfer')}
        booking={modalBooking || booking}
        onSuccess={onActionSuccess}
      />
      <FreezeMembershipModal
        isOpen={activeModal === 'freeze'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || booking}
        onSuccess={onActionSuccess}
      />
      <TransferClassModal
        isOpen={activeModal === 'transfer'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || booking}
        onSuccess={onActionSuccess}
      />
      <ReactivateMembershipModal
        isOpen={activeModal === 'reactivate'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || booking}
        onSuccess={onActionSuccess}
      />
      <CancelTrial
        isOpen={activeModal === 'cancel-trial'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || booking}
        onSuccess={onActionSuccess}
      />
      <RebookTrialModal
        isOpen={activeModal === 'rebook-trial'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || booking}
        onSuccess={onActionSuccess}
      />
      <RemoveWaitingListModal
        isOpen={activeModal === 'remove-waiting-list'}
        onClose={() => {
          setActiveModal(null);
          setModalBooking(null);
        }}
        booking={modalBooking || booking}
        onSuccess={onActionSuccess}
      />
    </div>
  );
};

export default BookingDetailView;
