import React from 'react';
import { DETAIL_CARD, formatDate } from '../helpers';

const ClassDetailsCard = ({ booking, isMembership }) => {
  return (
    <div className={DETAIL_CARD}>
      <h2 className="text-[18px] font-poppins font-bold text-[#042C89] leading-snug">
        {isMembership ? 'Membership & Schedule' : 'Class Booking Details'}
      </h2>
      <p className="text-[13px] text-[#797A88] font-normal mt-0.5 mb-5">
        {[booking.classSchedule?.className, booking.venue?.name]
          .filter(Boolean)
          .join(' · ')}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-[13px]">
        {booking.venue?.name && (
          <div className="p-3.5 rounded-2xl bg-[#F5F7FC]">
            <span className="text-[#797A88] font-semibold block mb-0.5">Venue</span>
            <span className="font-bold text-[#042C89] block">{booking.venue.name}</span>
            {booking.venue.address && (
              <span className="text-[11px] text-[#797A88] block mt-0.5">{booking.venue.address}</span>
            )}
          </div>
        )}

        {booking.classSchedule?.day && (
          <div className="p-3.5 rounded-2xl bg-[#F5F7FC]">
            <span className="text-[#797A88] font-semibold block mb-0.5">Session Time</span>
            <span className="font-bold text-[#042C89] block capitalize">
              {booking.classSchedule.day}
            </span>
            <span className="text-[11px] text-[#797A88] block mt-0.5">
              {booking.classSchedule.time ||
                `${booking.classSchedule.startTime || ''} - ${booking.classSchedule.endTime || ''}`}
            </span>
          </div>
        )}

        {booking.student?.name && (
          <div className="p-3.5 rounded-2xl bg-[#F5F7FC]">
            <span className="text-[#797A88] font-semibold block mb-0.5">Student</span>
            <span className="font-bold text-[#042C89] block">{booking.student.name}</span>
            <span className="text-[11px] text-[#797A88] block mt-0.5">
              {[
                booking.student.age ? `Age ${booking.student.age}` : '',
                booking.student.abilityLevel,
                booking.student.attendance ? `Attendance: ${booking.student.attendance}` : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
        )}

        {(booking.startDate || booking.trialDate) && (
          <div className="p-3.5 rounded-2xl bg-[#F5F7FC]">
            <span className="text-[#797A88] font-semibold block mb-0.5">
              {booking.startDate ? 'Start Date' : 'Trial Date'}
            </span>
            <span className="font-bold text-[#042C89] block">
              {formatDate(booking.startDate || booking.trialDate)}
            </span>
            <span className="text-[11px] text-[#00A870] font-bold block mt-0.5 capitalize">
              {booking.status || ''}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClassDetailsCard;
