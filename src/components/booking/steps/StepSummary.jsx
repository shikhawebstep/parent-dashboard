import { useState } from "react";
import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useStep } from "../../../context/StepContext";

export default function StepSummary() {
    const { formData, data } = useStep();
    const filteredData = Array.isArray(data)
        ? data.filter((item) => item?.venueId === formData?.venue)
        : [];


    const { venue, students = [], parent = {} } = formData;
    // Derived session info (using defaults for missing context fields)




    return (
        <div className="poppins max-w-3xl mx-auto text-center mt-6 sm:mt-12 md:mt-16 px-3 sm:px-4 md:px-0">
            {/* Heading */}
            <h2 className="text-center md:text-[24px] sm:text-[20px] text-[18px] font-semibold poppins mb-4 sm:mb-8">
                Summary
            </h2>
            <p className="poppins text-[16px] sm:text-[18px] text-[#282829] font-semibold mb-1.5 sm:mb-2">
                Thanks, you're all set!
            </p>
            <p className="poppins text-[#5F5F6D] text-[13px] sm:text-[14px] mb-4 sm:mb-7 mt-1">
                Please see below for a summary of your booking
            </p>

            {/* Card */}
            <div className="poppins bg-white max-w-[672px] mx-auto rounded-2xl border border-[#E2E1E5] p-2.5 sm:p-3">
                {/* Venue Bar */}
                <div className="poppins bg-[#00A6E3] text-white rounded-xl px-3.5 sm:px-6 py-2.5 sm:py-4 flex items-center justify-center gap-2.5 sm:gap-3 mb-2.5 sm:mb-3">
                    <img src="/assets/location-01.png" className="poppins w-4.5 h-4.5 sm:w-5 sm:h-5 shrink-0" alt="location" />
                    <p className="poppins font-semibold text-left text-[13px] sm:text-base">
                        Venue: <span className="poppins font-normal">{filteredData?.[0]?.address}</span>
                    </p>
                </div>

                {/* Session Info */}
                <div className="poppins bg-[#F6F6F7] border border-[#FCF9F6] rounded-xl md:p-6 p-2.5 sm:p-3 mb-1">
                    <div className="poppins grid grid-cols-3 items-center justify-center mb-3 sm:mb-4 max-w-[500px] mx-auto text-xs sm:text-sm">
                        <div className="poppins text-left ps-2 sm:ps-4">
                            <p className="poppins font-semibold">{filteredData?.[0]?.area}</p>
                        </div>

                        <div className="poppins border-x-2 sm:border-x-4 border-white px-1 sm:px-2">
                            <p className="poppins font-semibold">{filteredData?.[0]?.day}</p>
                            <p className="poppins text-[11px] sm:text-sm text-gray-500">{filteredData?.[0]?.facility}</p>
                        </div>

                        <div className="poppins text-left ps-2 sm:ps-8">
                            <p className="poppins font-semibold">Date</p>
                            <p className="poppins text-[11px] sm:text-sm text-gray-500">
                                {filteredData?.[0]?.date || filteredData?.[0]?.createdAt
                                    ? new Date(
                                        filteredData?.[0]?.date || filteredData?.[0]?.createdAt
                                    ).toLocaleDateString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                    })
                                    : "--"}
                            </p>

                        </div>
                    </div>

                    <div className="poppins border-t-2 sm:border-t-4 border-[#FDFDFF] pt-3 sm:pt-4">
                        <div className="poppins md:max-w-[88%] mx-auto space-y-2.5 sm:space-y-3">
                            {students.length > 0 ? (
                                students.map((student, index) => (
                                    <div
                                        key={index}
                                        className="poppins grid grid-cols-3 gap-2 sm:gap-4 items-center justify-between text-xs sm:text-sm text-gray-700"
                                    >
                                        <div className="poppins flex flex-col sm:flex-row items-center sm:text-left justify-center gap-1 sm:gap-2 truncate">
                                            <img src="/assets/UserMain.png" alt="user" className="poppins w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-500 shrink-0" />
                                            <span className="poppins truncate">
                                                {student?.studentFirstName
                                                    ? `${student.studentFirstName} ${student.studentLastName || ""}`.trim()
                                                    : "Unnamed Student"}
                                            </span>
                                        </div>

                                        <div className="poppins flex flex-col sm:flex-row items-center sm:text-left justify-center gap-1 sm:gap-2 truncate">
                                            <img src="/assets/content.png" alt="content" className="poppins w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-500 shrink-0" />
                                            <span className="poppins truncate">{student?.className || student?.holidayClassSchedules?.className || filteredData?.[0]?.ageGroup}</span>
                                        </div>

                                        <div className="poppins flex flex-col sm:flex-row items-center sm:text-left justify-center gap-1 sm:gap-2 truncate">
                                            <img src="/assets/clock.png" alt="clock" className="poppins w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-500 shrink-0" />
                                            <span className="poppins sm:text-left truncate">
                                                {student?.startTime && student?.endTime
                                                    ? `${student.startTime}-${student.endTime}`
                                                    : student?.holidayClassSchedules?.startTime && student?.holidayClassSchedules?.endTime
                                                        ? `${student.holidayClassSchedules.startTime}-${student.holidayClassSchedules.endTime}`
                                                        : filteredData?.[0]?.time}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="poppins text-xs sm:text-sm text-gray-500">No students added yet.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>



        </div>
    );
}
