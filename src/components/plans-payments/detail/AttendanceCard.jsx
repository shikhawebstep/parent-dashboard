import React from 'react';
import { DETAIL_CARD, TILE_STYLES } from '../helpers';

const AttendanceCard = ({ attendanceData, classSchedule, venue }) => {
  if (!attendanceData) return null;

  return (
    <div className={DETAIL_CARD}>
      <h2 className="text-[13px] sm:text-[18px] font-poppins font-bold text-[#042C89] leading-snug">Attendance</h2>
      <p className="text-[9.5px] sm:text-[13px] text-[#797A88] font-normal mt-0.5 mb-2.5 sm:mb-5">
        {attendanceData.term ||
          [classSchedule?.className, venue?.name]
            .filter(Boolean)
            .join(' · ')}
      </p>

      {/* Attendance date tiles from API */}
      {Array.isArray(attendanceData.sessions) && attendanceData.sessions.length > 0 && (
        <div className="grid grid-cols-5 sm:grid-cols-10 lg:grid-cols-5 xl:grid-cols-10 gap-1.5 sm:gap-2.5 mb-2.5 sm:mb-6">
          {attendanceData.sessions.map((session, idx) => {
            const rawStatus = (session.status || '').toLowerCase();
            const tileClass =
              rawStatus === 'attended'
                ? TILE_STYLES.attended
                : rawStatus === 'away'
                ? TILE_STYLES.away
                : rawStatus.includes('next') || session.isCurrent
                ? TILE_STYLES.next
                : TILE_STYLES.upcoming;

            return (
              <div
                key={session.id || idx}
                className={`h-12 sm:min-h-[80px] rounded-xl sm:rounded-2xl flex flex-col gap-0.5 sm:gap-2 items-center justify-center ${tileClass}`}
              >
                <span className="text-[13px] sm:text-[16px] font-bold leading-none">{session.day}</span>
                <span
                  className={`text-[8.5px] sm:text-[11px] font-bold mt-0.5 sm:mt-1.5 leading-none ${
                    tileClass === TILE_STYLES.upcoming ? 'text-[#797A88]' : ''
                  }`}
                >
                  {session.month}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Legend from API counts */}
      <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-7 gap-y-1 text-[9.5px] sm:text-[13px] font-bold text-[#34353B]">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#00D084]" />
          <span>
            Attended{' '}
            {attendanceData.attendedCount ??
              attendanceData.sessions?.filter((s) => s.status === 'attended').length ??
              0}
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#F5A524]" />
          <span>
            Away{' '}
            {attendanceData.awayCount ??
              attendanceData.sessions?.filter((s) => s.status === 'away').length ??
              0}{' '}
            (no credit)
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#042C89]" />
          <span className="sm:hidden">Next</span>
          <span className="hidden sm:inline">Next session</span>
        </div>
      </div>
    </div>
  );
};

export default AttendanceCard;
