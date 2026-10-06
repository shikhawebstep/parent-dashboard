import { useState } from "react";
import { useStep } from "../../../context/StepContext";
import { showSuccess, showError } from "../../../../utils/swalHelper";
import { useNavigate } from "react-router-dom";

export default function StepNavigation() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const { nextStep, prevStep, currentStep, STEPS, formData, data } = useStep();

  const filteredData = Array.isArray(data)
    ? data.filter((item) => item?.venueId === formData?.venue)
    : [];
  const handleSubmit = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("parentToken");
      const parentData = JSON.parse(localStorage.getItem("parentData"));
      const parentId = parentData?.id;
      const API_URL = import.meta.env.VITE_API_BASE_URL;

      // ✅ Students array handling
      const studentsArray =
        Array.isArray(formData?.students) && formData.students.length > 0
          ? formData.students
          : formData?.student && Object.keys(formData.student).length > 0
            ? [formData.student]
            : [];

      // ✅ Clean students properly
      const cleanedStudents = studentsArray.map((student) => ({
        studentFirstName: student.studentFirstName,
        studentLastName: student.studentLastName,
        dateOfBirth: student.dateOfBirth,
        age: student.age,
        gender: student.gender,
        medicalInformation: student.medicalInformation || student.medicalInfo || "",
        classScheduleId: student.classScheduleId, // ✅ FIXED
      }));

      // ✅ Clean parents
      const finalParents =
        formData?.parents?.map((parent) => ({
          parentFirstName: parent.parentFirstName,
          parentLastName: parent.parentLastName,
          parentEmail: parent.parentEmail,
          parentPhoneNumber: parent.parentPhoneNumber,
          relationToChild: parent.relationToChild,
          howDidYouHear: parent.howDidYouHear,
        })) || [];

      // ✅ Clean emergency safely
      const cleanedEmergency = formData?.emergency
        ? {
          emergencyFirstName: formData.emergency.emergencyFirstName,
          emergencyLastName: formData.emergency.emergencyLastName,
          emergencyPhoneNumber: formData.emergency.emergencyPhoneNumber,
          emergencyRelation: formData.emergency.emergencyRelation,
        }
        : null;

      const response = await fetch(
        `${API_URL}api/parent/holiday/book-a-camp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            venueId: formData?.venue,
            totalStudents: cleanedStudents.length,
            parentAdminId: parentId,
            paymentPlanId: formData?.plan,
            holidayCampId: filteredData?.[0]?.holidayCamps?.[0]?.id,
            students: cleanedStudents,
            parents: finalParents,
            emergency: cleanedEmergency,
            payment: formData?.payment,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result?.message || "Something went wrong");
      }

      showSuccess(
        "Booking Successful 🎉",
        result?.message || "Holiday camp booked successfully"
      );
      navigate('/bookings')

    } catch (error) {
      console.error(error);
      showError("Oops!", error.message || "Failed to book holiday camp");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center gap-2.5 sm:gap-3 mt-4 sm:mt-8">
      {currentStep > 1 && (
        <button
          onClick={prevStep}
          disabled={currentStep === 1}
          className="md:px-[70px] sm:px-[40px] px-5 md:py-4 py-2.5 sm:py-3 text-[#717073] poppins font-semibold text-[14px] sm:text-[16px] md:text-[18px] border border-[#E1E1E1] rounded-[10px] sm:rounded-[12px] disabled:opacity-40"
        >
          Cancel
        </button>
      )}

      <button
        onClick={currentStep === STEPS.length ? handleSubmit : nextStep}
        disabled={loading}
        className="md:px-[70px] sm:px-[40px] px-6 md:py-4 py-2.5 sm:py-3 bg-[#237FEA] text-white poppins font-semibold text-[14px] sm:text-[16px] md:text-[18px] rounded-[10px] sm:rounded-[12px] disabled:opacity-40"
      >
        {currentStep === STEPS.length
          ? loading
            ? "Submitting..."
            : currentStep === 7 ? "confirm payment" : "Finish"
          : "Next"}
      </button>
    </div>
  );
} 
