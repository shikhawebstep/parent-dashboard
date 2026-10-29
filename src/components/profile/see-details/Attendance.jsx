// components/Attendance.jsx

import React, { useState } from 'react'

const Attendance = ({ booking, details, loading }) => {
  const attendanceDataMain = details?.students || [];
  console.log('attendanceDataMain',attendanceDataMain)

  const [activeTab, setActiveTab] = useState(attendanceDataMain[0]?.id || null)

  if (!booking) {
    return (
      <div className="animate-fadeIn p-6 text-center bg-white rounded-[30px] shadow-sm">
        <p className="text-[#3c3c3d] font-medium">No booking details available.</p>
      </div>
    )
  }

  const activeStudent = attendanceDataMain.find((s) => s.id === activeTab) || attendanceDataMain[0]
  const schedule = activeStudent?.classSchedule || activeStudent?.holidayClassSchedules
  const sessions = activeStudent?.sessions || [];
  console.log('activeStudent',activeStudent)
  console.log('sessions',sessions)

  const venue = schedule?.className || (schedule?.venueId ? `Venue ${schedule.venueId}` : '-')

  const formatDate = (isoDate) =>
    isoDate ? new Date(isoDate).toLocaleDateString('en-GB') : '-'

  const renderAttendanceBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'attended':
        return <span className="inline-block px-3 py-1 rounded text-[13px] sm:text-[14px] font-medium capitalize bg-green-100 text-green-600">Attended</span>;
      case 'absent':
        return <span className="inline-block px-3 py-1 rounded text-[13px] sm:text-[14px] font-medium capitalize bg-red-100 text-red-500">Absent</span>;
      case 'pending':
        return <span className="inline-block px-3 py-1 rounded text-[13px] sm:text-[14px] font-medium capitalize bg-yellow-100 text-yellow-600">Not Attended</span>;
      default:
        return <span className="inline-block px-3 py-1 rounded text-[13px] sm:text-[14px] font-medium capitalize bg-gray-100 text-gray-600">{status || "Not Attended"}</span>;
    }
  };

  return (
    <div className="py-3.5 sm:py-6 bg-white rounded-[20px] sm:rounded-[30px] min-h-screen">
      <h1 className="text-base sm:text-xl px-3.5 sm:px-6 font-semibold text-gray-800 mb-3 sm:mb-4">Attendance</h1>

      {/* Tab Buttons */}
      <div className="flex px-3.5 sm:px-6 gap-1.5 sm:gap-2 mb-4 sm:mb-5 flex-wrap">
        {attendanceDataMain.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveTab(s.id)}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-[10px] sm:rounded-[12px] text-[13px] sm:text-[16px] font-semibold transition-colors ${
              (activeTab === s.id) || (!activeTab && attendanceDataMain[0]?.id === s.id)
                ? 'bg-[#042C89] text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {s.studentFirstName} {s.studentLastName}
          </button>
        ))}
      </div>

      {/* Mobile card view */}
      <div className="block sm:hidden px-3.5 space-y-2.5">
        {sessions.length > 0 ? (
          sessions.map((session) => (
            <div key={session.id} className="border border-[#042C89]/10 rounded-xl sm:rounded-2xl p-3 sm:p-4 space-y-2.5">
              <div className="flex justify-between items-start">
                <span className="text-[13px] text-gray-500 font-semibold">Class Venue</span>
                <span className="text-[13px] font-semibold text-gray-800 text-right max-w-[60%]">{venue}</span>
              </div>
              <div className="flex justify-between items-start">
                <span className="text-[13px] text-gray-500 font-semibold">Date</span>
                <span className="text-[13px] font-semibold text-gray-800 text-right max-w-[60%]">
                  {formatDate(session.sessionDate)}{' '}
                  {session.startTime && session.endTime ? `${session.startTime} – ${session.endTime}` : ''}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[13px] text-gray-500 font-semibold">Attendance</span>
                {renderAttendanceBadge(session.attendanceStatus)}
              </div>
            </div>
          ))
        ) : (
          <p className="text-center text-gray-400 text-sm py-6">No data found.</p>
        )}
      </div>

      {/* Desktop table view */}
      <div className="hidden sm:block overflow-hidden">
        <table className="w-full text-sm table-fixed">
          <thead>
            <tr className="bg-[#F5F5F5] border-t border-b">
              <th className="text-left text-[14px] text-gray-500 font-semibold px-4 py-4 w-1/3">Class Venue</th>
              <th className="text-left text-[14px] text-gray-500 font-semibold px-4 py-4 w-1/2">Date</th>
              <th className="text-left text-[14px] text-gray-500 font-semibold px-4 py-4 w-1/4">Attendance</th>
            </tr>
          </thead>
          <tbody>
            {sessions.length > 0 ? (
              sessions.map((session) => (
                <tr key={session.id} className="border-t border-[#042C89]/10">
                  <td className="px-4 py-3 text-[14px] font-semibold text-gray-800">{venue}</td>
                  <td className="px-4 py-3 text-[14px] font-semibold text-gray-800">
                    {formatDate(session.sessionDate)}{' '}
                    {session.startTime && session.endTime ? `${session.startTime} – ${session.endTime}` : ''}
                  </td>
                  <td className="px-4 py-3 text-[14px] font-semibold">
                    {renderAttendanceBadge(session.attendanceStatus)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-gray-400 text-sm">
                  No data found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Attendance