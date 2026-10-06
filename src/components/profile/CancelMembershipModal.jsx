import React, { useState, useEffect, useMemo } from "react";
import { X, Info } from "lucide-react";
import Select from "react-select";
import { showError, showSuccess } from "../../../utils/swalHelper";
import { useCommon } from "../../context/CommonContext";

const cancellationReasonOptions = [
  {
    value: "Family emergency - cannot attend",
    label: "Family emergency - cannot attend",
  },
  { value: "Health issue", label: "Health issue" },
  { value: "Schedule conflict", label: "Schedule conflict" },
  { value: "Other reason", label: "Other reason" },
];

// Convert <input type="date"> value ("YYYY-MM-DD") to the API's expected "DD-MM-YYYY"
const toApiDate = (isoDate) => {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-");
  return `${day}-${month}-${year}`;
};

// ─── Exit-survey question renderer ──────────────────────────────────────────
// Handles the question types seen in the /parent/survey/list response:
// multiple_choice (radio group), rating_10 (1-10 scale), text (free text).
function SurveyQuestion({ question, value, onChange, error }) {
  return (
    <div className="space-y-1.5 sm:space-y-2">
      <label className="block text-[13px] sm:text-sm font-bold text-gray-900">
        {question.questionText}
      </label>

      {question.type === "multiple_choice" && (
        <div className="space-y-1.5 sm:space-y-2">
          {question.options.map((opt) => (
            <label
              key={opt}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 sm:py-2.5 text-[13px] sm:text-sm cursor-pointer ${
                value === opt
                  ? "border-[#237FEA] bg-blue-50/40"
                  : "border-gray-200 bg-[#F9FAFB]"
              }`}
            >
              <input
                type="radio"
                name={question.questionId}
                checked={value === opt}
                onChange={() => onChange(opt)}
                className="accent-[#237FEA]"
              />
              {opt}
            </label>
          ))}
        </div>
      )}

      {question.type === "rating_10" && (
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => onChange(n)}
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-lg border text-xs sm:text-sm font-semibold transition ${
                value === n
                  ? "border-[#237FEA] bg-[#237FEA] text-white"
                  : "border-gray-200 bg-[#F9FAFB] text-gray-700 hover:border-gray-300"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      )}

      {question.type === "text" && (
        <textarea
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-[#F9FAFB] h-20 sm:h-24 p-2.5 sm:p-3 border border-gray-200 rounded-xl resize-none focus:ring-2 focus:ring-blue-500 outline-none text-[13px] sm:text-sm placeholder:text-gray-400"
          placeholder="Type your answer..."
        />
      )}

      {error && <p className="text-[#F04438] text-xs mt-1">{error}</p>}
    </div>
  );
}

export default function CancelMembershipModal({ isOpen, onClose, booking }) {
  // step: 'form' -> the existing cancellation request details
  //       'survey' -> the required exit survey (mandatory before submit)
  const [step, setStep] = useState("form");

  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState("");
  const { fetchSurveys, surveys } = useCommon();

  const [effectiveDate, setEffectiveDate] = useState("");
  const [cancellationReason, setCancellationReason] = useState(null);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});

  const [surveyAnswers, setSurveyAnswers] = useState({});
  const [surveyErrors, setSurveyErrors] = useState({});

  useEffect(() => {
    fetchSurveys();
  }, [fetchSurveys]);

  // Per spec: same required exit survey regardless of cancellation path
  // (exceptional circumstances vs payout) — just one published "exit" survey.
  const exitSurvey = useMemo(
    () =>
      (surveys || []).find(
        (s) => s.surveyCategory === "exit" && s.status === "published",
      ),
    [surveys],
  );

  if (!isOpen) return null;

  const studentOptions = (booking?.students || []).map((s) => ({
    value: s.id,
    label: `${s.studentFirstName || ""} ${s.studentLastName || ""}`.trim(),
  }));

  // Step 1: validate the request details, then move to the exit survey
  // instead of submitting immediately.
  const handleContinueToSurvey = () => {
    const errs = {};
    if (!effectiveDate)
      errs.effectiveDate = "Please select a cancellation effective date";
    if (!cancellationReason) errs.cancellationReason = "Please select a reason";
    if (studentOptions.length > 0 && selectedStudents.length === 0) {
      errs.selectedStudents = "Please select at least one student";
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (exitSurvey && exitSurvey.questions?.length > 0) {
      setStep("survey");
    } else {
      // No exit survey configured — don't block the parent, submit directly.
      submitCancellation();
    }
  };

  const handleSurveyAnswerChange = (questionId, value) => {
    setSurveyAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (surveyErrors[questionId]) {
      setSurveyErrors((prev) => ({ ...prev, [questionId]: null }));
    }
  };

  const validateSurvey = () => {
    const errs = {};
    (exitSurvey?.questions || []).forEach((q) => {
      const val = surveyAnswers[q.questionId];
      if (val === undefined || val === null || val === "") {
        errs[q.questionId] = "This question is required";
      }
    });
    setSurveyErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Confirmed: POST /api/parent/survey/:surveyId/response with
  // { venueId, answers: [{ questionId, answer }] }.
  const submitSurveyResponse = async () => {
    const token = localStorage.getItem("parentToken");
    const API_URL = import.meta.env.VITE_API_BASE_URL;

    const myHeaders = new Headers();
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("Authorization", `Bearer ${token}`);

    const venueId = booking?.venueId ?? booking?.venue?.id ?? null;

    const raw = JSON.stringify({
      venueId,
      answers: Object.entries(surveyAnswers).map(([questionId, answer]) => ({
        questionId,
        answer,
      })),
    });

    const response = await fetch(
      `${API_URL}api/parent/survey/${exitSurvey.id}/response`,
      {
        method: "POST",
        headers: myHeaders,
        body: raw,
        redirect: "follow",
      },
    );

    let data = {};
    try {
      data = await response.json();
    } catch (err) {
      data = {};
    }

    if (!response.ok || data?.status === false) {
      const errorMessage =
        data?.message ||
        data?.error ||
        (Array.isArray(data?.errors) ? data.errors[0] : null) ||
        "Failed to submit survey response";
      throw new Error(errorMessage);
    }

    return data;
  };

  const submitCancellation = async () => {
    const token = localStorage.getItem("parentToken");
    const API_URL = import.meta.env.VITE_API_BASE_URL;

    if (!token) {
      throw new Error("Authentication token not found. Please login again.");
    }

    const myHeaders = new Headers();
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("Authorization", `Bearer ${token}`);

    const raw = JSON.stringify({
      bookingId: booking?.id,
      studentIds: selectedStudents.map((s) => s.value),
      cancelReason: cancellationReason?.value,
      additionalNote: reason,
      cancellationType: "scheduled",
      cancelDate: toApiDate(effectiveDate),
      surveyId: exitSurvey?.id ?? null,
    });

    const response = await fetch(
      `${API_URL}api/parent/booking/request-to-cancel`,
      {
        method: "POST",
        headers: myHeaders,
        body: raw,
        redirect: "follow",
      },
    );

    let data = {};
    try {
      data = await response.json();
    } catch (err) {
      data = {};
    }

    if (!response.ok || data?.status === false) {
      const errorMessage =
        data?.message ||
        data?.error ||
        (Array.isArray(data?.errors) ? data.errors[0] : null) ||
        "Something went wrong";
      throw new Error(errorMessage);
    }

    return data;
  };

  // Step 2: submit the exit survey answers, then the cancellation request,
  // then show the confirmation copy from the spec.
  const handleFinalSubmit = async () => {
    if (!validateSurvey()) return;

    try {
      setLoading(true);
      await submitSurveyResponse();
      await submitCancellation();

      showSuccess("Success", "Request submitted, our team will be in touch.");

      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      showError("Something Wrong", err?.message || "Failed to send request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[99] flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl relative overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-6 pb-2 shrink-0 border-b border-[#EBEBEB]">
          <div className="flex justify-between items-center mb-2 sm:mb-4">
            <h2 className="text-[16px] sm:text-lg md:text-xl font-bold text-gray-900">
              {step === "form"
                ? "Request to cancel membership"
                : "Before you go..."}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {step === "form" ? (
          <div className="px-3.5 sm:px-6 md:px-8 pb-5 sm:pb-8 space-y-4 sm:space-y-6 mt-4 sm:mt-7 overflow-y-auto">
            {/* Warning Card */}
            <div className="bg-red-50 border border-red-100 rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-3">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="mt-0.5 text-red-500 shrink-0">
                  <Info size={18} className="fill-red-500 text-white" />
                </div>
                <div>
                  <h3 className="text-[13.5px] sm:text-base font-semibold text-gray-900">
                    You currently have{" "}
                    {booking?.paymentPlan?.duration
                      ? Math.max(0, booking.paymentPlan.duration - 1)
                      : 0}{" "}
                    more months left on your membership
                  </h3>
                </div>
              </div>

              <div className="">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>
                    1 of {booking?.paymentPlan?.duration || "N/A"} Months
                  </span>
                  <span className="font-semibold">
                    {booking?.paymentPlan?.duration
                      ? Math.round((1 / booking.paymentPlan.duration) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500"
                    style={{
                      width: `${booking?.paymentPlan?.duration ? (1 / booking.paymentPlan.duration) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="text-[11.5px] sm:text-xs text-gray-500">
                Cancellations are not permitted during the term of your
                membership.
                <br />
                <a href="#" className="underline">
                  Please see full terms and conditions here.
                </a>
              </div>
            </div>

            {/* Exceptional Circumstances */}
            <div className="space-y-2.5 sm:space-y-4">
              <h3 className="font-bold text-[14px] sm:text-base text-gray-900">
                Exceptional Circumstances
              </h3>
              <p className="text-[12.5px] sm:text-sm text-gray-600 leading-relaxed">
                Cancellations with one months notices are permitted under
                exceptional circumstances.
              </p>
              <p className="text-[12.5px] sm:text-sm text-gray-600 leading-relaxed">
                If your reason is unexceptional, you still may cancel your
                membership however this would involve a payout of the remaining{" "}
                {booking?.paymentPlan?.duration
                  ? Math.max(0, booking.paymentPlan.duration - 1)
                  : 0}{" "}
                months of your membership.
              </p>
            </div>

            {/* Cancellation Effective Date */}
            <div className="space-y-1.5 sm:space-y-2">
              <label className="block text-[13px] sm:text-sm font-bold text-gray-900">
                Cancellation Effective Date
              </label>
              <input
                type="date"
                value={effectiveDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => {
                  setEffectiveDate(e.target.value);
                  if (fieldErrors.effectiveDate) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      effectiveDate: null,
                    }));
                  }
                }}
                className={`w-full bg-[#F9FAFB] p-2.5 sm:p-3 border ${fieldErrors.effectiveDate ? "border-[#F04438]" : "border-gray-200"} rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-[13px] sm:text-sm`}
              />
              {fieldErrors.effectiveDate && (
                <p className="text-[#F04438] text-xs mt-1">
                  {fieldErrors.effectiveDate}
                </p>
              )}
            </div>

            {/* Reason for Cancellation (dropdown) */}
            <div className="space-y-1.5 sm:space-y-2">
              <label className="block text-[13px] sm:text-sm font-bold text-gray-900">
                Reason for Cancellation
              </label>
              <Select
                options={cancellationReasonOptions}
                value={cancellationReason}
                onChange={(selected) => {
                  setCancellationReason(selected);
                  if (fieldErrors.cancellationReason) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      cancellationReason: null,
                    }));
                  }
                }}
                placeholder="Select a reason"
                classNamePrefix="react-select"
                styles={{
                  control: (base) => ({
                    ...base,
                    backgroundColor: "#F9FAFB",
                    borderColor: fieldErrors.cancellationReason
                      ? "#F04438"
                      : base.borderColor,
                    borderRadius: "0.75rem",
                    padding: "2px",
                    fontSize: "14px",
                    "&:hover": {
                      borderColor: fieldErrors.cancellationReason
                        ? "#F04438"
                        : base.borderColor,
                    },
                  }),
                }}
              />
              {fieldErrors.cancellationReason && (
                <p className="text-[#F04438] text-xs mt-1">
                  {fieldErrors.cancellationReason}
                </p>
              )}
            </div>

            {/* Select Students */}
            {studentOptions.length > 0 && (
              <div className="space-y-1.5 sm:space-y-2">
                <label className="block text-[13px] sm:text-sm font-bold text-gray-900">
                  Select Students
                </label>
                <Select
                  isMulti
                  options={studentOptions}
                  value={selectedStudents}
                  onChange={(selected) => {
                    setSelectedStudents(selected || []);
                    if (fieldErrors.selectedStudents) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        selectedStudents: null,
                      }));
                    }
                  }}
                  placeholder="Select student(s) to cancel"
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      backgroundColor: "#F9FAFB",
                      borderColor: fieldErrors.selectedStudents
                        ? "#F04438"
                        : base.borderColor,
                      borderRadius: "0.75rem",
                      padding: "2px",
                      fontSize: "14px",
                      "&:hover": {
                        borderColor: fieldErrors.selectedStudents
                          ? "#F04438"
                          : base.borderColor,
                      },
                    }),
                  }}
                />
                {fieldErrors.selectedStudents && (
                  <p className="text-[#F04438] text-xs mt-1">
                    {fieldErrors.selectedStudents}
                  </p>
                )}
              </div>
            )}

            {/* Form */}
            <div className="space-y-1.5 sm:space-y-2">
              <label className="block text-[13px] sm:text-sm font-medium text-[#1B1B1E]">
                Please provide details of your request
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-[#F9FAFB] h-24 sm:h-32 p-2.5 sm:p-3 border border-gray-200 rounded-xl resize-none focus:ring-2 focus:ring-blue-500 outline-none text-[13px] sm:text-sm placeholder:text-gray-400"
                placeholder="Enter a description..."
              />
            </div>

            {/* Footer */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-2">
              <p className="text-[12.5px] sm:text-sm text-[#4B4B56] font-semibold text-center sm:text-left">
                Our team will get in touch shortly.
              </p>
              <button
                onClick={handleContinueToSurvey}
                disabled={loading}
                className={`w-full sm:w-auto bg-[#237FEA] text-white px-5 sm:px-6 py-2.5 rounded-xl font-semibold text-[13.5px] sm:text-sm transition-colors
                                    ${loading ? "opacity-60 cursor-not-allowed" : "hover:bg-blue-700"}
                                `}
              >
                {loading ? "Sending..." : "Send request"}
              </button>
            </div>
          </div>
        ) : (
          <div className="px-3.5 sm:px-6 md:px-8 pb-5 sm:pb-8 space-y-4 sm:space-y-6 mt-4 sm:mt-7 overflow-y-auto">
            <div className="space-y-1.5 sm:space-y-2">
              <h3 className="font-bold text-gray-900 text-base sm:text-lg">
                {exitSurvey?.template?.title || exitSurvey?.title}
              </h3>
              {exitSurvey?.template?.description && (
                <p className="text-[12.5px] sm:text-sm text-gray-600 leading-relaxed">
                  {exitSurvey.template.description}
                </p>
              )}
              <p className="text-[11.5px] sm:text-xs text-gray-500">
                Please answer these quick questions to complete your
                cancellation request.
              </p>
            </div>

            {(exitSurvey?.questions || []).map((q) => (
              <SurveyQuestion
                key={q.questionId}
                question={q}
                value={surveyAnswers[q.questionId]}
                onChange={(val) => handleSurveyAnswerChange(q.questionId, val)}
                error={surveyErrors[q.questionId]}
              />
            ))}

            <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-2">
              <p className="text-[12.5px] sm:text-sm text-[#4B4B56] font-semibold text-center sm:text-left">
                Our team will get in touch shortly.
              </p>
              <button
                onClick={handleFinalSubmit}
                disabled={loading}
                className={`w-full sm:w-auto bg-[#237FEA] text-white px-5 sm:px-6 py-2.5 rounded-xl font-semibold text-[13.5px] sm:text-sm transition-colors
                                    ${loading ? "opacity-60 cursor-not-allowed" : "hover:bg-blue-700"}
                                `}
              >
                {loading ? "Submitting..." : "Submit & send request"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
