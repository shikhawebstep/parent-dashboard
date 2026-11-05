import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ArrowRight, Clock, Star, X, Eye, FileText, CheckCircle2 } from "lucide-react";
import ImageIcon from "../../common/ImageIcon";
import { useSavedStudents } from "../../booking/SavedChildrenSelector";
import { showError } from "../../../../utils/swalHelper";

const SurveysListTab = () => {
  const navigate = useNavigate();
  const savedStudents = useSavedStudents();
  const childName = (savedStudents?.[0]?.firstName || savedStudents?.[0]?.studentFirstName || "").trim();

  const [activeSurveys, setActiveSurveys] = useState([]);
  const [completedSurveys, setCompletedSurveys] = useState([]);
  const [loadingActive, setLoadingActive] = useState(false);
  const [loadingCompleted, setLoadingCompleted] = useState(false);

  // Single View survey state
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [loadingSingle, setLoadingSingle] = useState(false);

  const token =
    localStorage.getItem("parentToken") ||
    localStorage.getItem("token") ||
    localStorage.getItem("adminToken") ||
    localStorage.getItem("parent_token") ||
    "";

  const rawBase = import.meta.env.VITE_API_BASE_URL || 'https://api.grabbite.com/';
  const primaryBase = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

  // 1. Fetch active surveys -> GET /api/parent/survey/list
  const fetchActiveSurveys = useCallback(async () => {
    setLoadingActive(true);
    const myHeaders = new Headers();
    if (token) myHeaders.append("Authorization", `Bearer ${token}`);

    const requestOptions = {
      method: "GET",
      headers: myHeaders,
      redirect: "follow",
    };

    try {
      let res = await fetch(`${primaryBase}api/parent/survey/list`, requestOptions);

      if (res && res.ok) {
        const json = await res.json();
        const list = json?.data ?? (Array.isArray(json) ? json : []);
        if (Array.isArray(list)) {
          setActiveSurveys(list);
        }
      }
    } catch (err) {
      console.warn("Could not fetch active surveys:", err?.message || err);
    } finally {
      setLoadingActive(false);
    }
  }, [primaryBase, token]);

  // 2. Fetch completed surveys with response -> GET /api/parent/survey/list-with-response
  const fetchCompletedSurveys = useCallback(async () => {
    setLoadingCompleted(true);
    const myHeaders = new Headers();
    if (token) myHeaders.append("Authorization", `Bearer ${token}`);

    const requestOptions = {
      method: "GET",
      headers: myHeaders,
      redirect: "follow",
    };

    try {
      let res = await fetch(`${primaryBase}api/parent/survey/list-with-response`, requestOptions);

      if (res && res.ok) {
        const json = await res.json();
        const list = json?.data ?? (Array.isArray(json) ? json : []);
        if (Array.isArray(list)) {
          setCompletedSurveys(list);
        }
      }
    } catch (err) {
      console.warn("Could not fetch completed surveys:", err?.message || err);
    } finally {
      setLoadingCompleted(false);
    }
  }, [primaryBase, token]);

  // 3. Fetch Single View survey with response -> GET /api/parent/survey/list-with-response/:id
  const handleViewSingleResponse = async (surveyId) => {
    setLoadingSingle(true);
    setSelectedResponse(null);

    const myHeaders = new Headers();
    if (token) myHeaders.append("Authorization", `Bearer ${token}`);

    const requestOptions = {
      method: "GET",
      headers: myHeaders,
      redirect: "follow",
    };

    try {
      let res = await fetch(`${primaryBase}api/parent/survey/list-with-response/${surveyId}`, requestOptions);

      if (res && res.ok) {
        const json = await res.json();
        setSelectedResponse(json?.data ?? json);
      } else {
        showError("Could not load response", "Survey response details could not be loaded.");
      }
    } catch (err) {
      console.error("Error loading survey response:", err);
      showError("Error", "Failed to load single survey response.");
    } finally {
      setLoadingSingle(false);
    }
  };

  useEffect(() => {
    fetchActiveSurveys();
    fetchCompletedSurveys();
  }, [fetchActiveSurveys, fetchCompletedSurveys]);

  // If backend returns empty activeSurveys in dev/offline, provide standard first month review fallback
  const displayActiveSurveys =
    activeSurveys.length > 0
      ? activeSurveys
      : [
          {
            id: 1,
            title: childName ? `${childName}'s first month` : "First month survey",
            meta: "Sent recently · 4 questions · about 2 minutes",
            points: 100,
            status: "To do",
          },
        ];

  return (
    <div className="space-y-6 pt-4">
      {/* Active / To Do Survey Section */}
      <div className="space-y-3">
        <h4 className="text-[15px] font-bold text-[#042C89]">Surveys to complete</h4>

        {loadingActive ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-[#042C89]/10 shadow-xs">
            <div className="w-6 h-6 border-2 border-[#042C89] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#797A88]">Loading surveys...</p>
          </div>
        ) : (
          displayActiveSurveys.map((survey) => {
            const sid = survey.id || survey._id || 1;
            const title =
              survey.title ||
              survey.template?.title ||
              (childName ? `${childName}'s first month` : "First month survey");
            const points = survey.points || 100;
            const meta =
              survey.meta ||
              `${survey.questionsCount || 4} questions · about 2 minutes`;

            return (
              <div
                key={sid}
                className="relative min-h-[140px] bg-white rounded-2xl py-5 pl-8 pr-6 sm:pr-7 border border-[#042C89]/10 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 transition hover:border-[#042C89]/30"
              >
                {/* Yellow left accent bar */}
                <span className="absolute rounded-[30px] -left-[6px] top-0 bottom-0 w-2 bg-[#FFDE14]" />

                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-full bg-[#FFF3DC] flex items-center justify-center text-[#EEA02C] shrink-0">
                    <ImageIcon name="icon-survey-form-bronze" size={16} className="w-4 h-auto" />
                  </div>
                  <div>
                    <h3 className="text-[16px] sm:text-[19px] font-bold text-[#042C89] leading-tight">
                      {title}
                    </h3>
                    <p className="text-[13px] text-[#797A88] font-normal mt-0.5 mb-2.5">
                      {meta}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold bg-[#FFF3DC] text-[#9A5B00]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F5A524]" />
                        <span className="text-[12px] font-bold text-[#9A5B00]">To do</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold bg-[#FFF3DC] text-[#9A5B00]">
                        <ImageIcon name="icon-star-badge-bronze" size={10} className="w-2.5 h-auto" />
                        <span className="text-[12px] font-bold text-[#9A5B00]">+{points} points</span>
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/surveys/${sid}`)}
                  className="inline-flex items-center min-h-[50px] justify-center gap-2 px-7 py-3 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-xs sm:text-[15px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap self-stretch sm:self-auto"
                >
                  <span className="font-bold">Start survey</span>
                  <ArrowRight size={16} strokeWidth={2.5} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Completed Section (From GET /api/parent/survey/list-with-response) */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h4 className="text-[15px] font-bold text-[#797A88]">Completed</h4>
          {completedSurveys.length > 0 && (
            <span className="text-xs font-bold text-[#042C89] bg-[#E6FAF2] px-2.5 py-0.5 rounded-full">
              {completedSurveys.length} Completed
            </span>
          )}
        </div>

        {loadingCompleted ? (
          <div className="bg-white rounded-[20px] p-6 text-center border border-[#042C89]/10 shadow-xs">
            <div className="w-5 h-5 border-2 border-[#00D084] border-t-transparent rounded-full animate-spin mx-auto mb-1" />
            <p className="text-xs text-[#797A88]">Loading completed surveys...</p>
          </div>
        ) : completedSurveys.length === 0 ? (
          <div className="bg-white border-[#042C89]/10 rounded-[20px] p-8 text-center text-[13px] text-[#797A88] border shadow-xs">
            <CheckCircle2 size={24} className="text-[#00D084] mx-auto mb-2 opacity-60" />
            <p className="font-bold text-[#042C89] text-sm">No completed surveys yet</p>
            <p className="text-xs text-[#797A88] mt-0.5">Surveys you complete will appear here with your submitted responses.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {completedSurveys.map((s, idx) => {
              const sid = s.id || s.surveyId || idx;
              const title =
                s.title ||
                s.survey?.title ||
                s.template?.title ||
                "Completed Survey";
              const dateStr = s.completedAt || s.createdAt || s.date;
              const formattedDate = dateStr
                ? new Date(dateStr).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "Recently completed";

              return (
                <div
                  key={sid}
                  className="bg-white border-[#042C89]/10 rounded-[20px] px-5 py-4 border min-h-[96px] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-full bg-[#E6FAF2] text-[#067A4B] flex items-center justify-center shrink-0">
                      <Check size={16} strokeWidth={3} />
                    </div>
                    <div>
                      <h4 className="text-[16px] font-bold text-[#042C89] leading-tight">
                        {title}
                      </h4>
                      <p className="text-[13px] text-[#797A88] font-normal mt-0.5">
                        {s.meta || `Completed ${formattedDate} · 100 points earned`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-[#E6FAF2] text-[#00A368] shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                      <span>Completed</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleViewSingleResponse(s.id || s.surveyId || 10)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#E3F4FC] hover:bg-[#d0ecf9] text-[#042C89] text-xs font-bold transition cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>View response</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SINGLE VIEW SURVEY RESPONSE MODAL */}
      {(selectedResponse || loadingSingle) && (
        <div className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-xl p-6 sm:p-8 relative shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedResponse(null)}
              aria-label="Close"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-gray-200 text-[#042C89] flex items-center justify-center transition cursor-pointer"
            >
              <X size={16} />
            </button>

            {loadingSingle ? (
              <div className="py-12 text-center space-y-2">
                <div className="w-7 h-7 border-2 border-[#042C89] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs text-[#797A88]">Loading survey responses...</p>
              </div>
            ) : (
              selectedResponse && (
                <>
                  <div className="pr-10 border-b border-gray-100 pb-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E6FAF2] text-[#00A368] mb-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                      Submitted Response
                    </span>
                    <h3 className="text-lg font-bold text-[#042C89]">
                      {selectedResponse.title ||
                        selectedResponse.survey?.title ||
                        selectedResponse.template?.title ||
                        "Survey Response Details"}
                    </h3>
                    <p className="text-xs text-[#797A88] mt-0.5">
                      {selectedResponse.completedAt || selectedResponse.createdAt
                        ? `Submitted on ${new Date(
                            selectedResponse.completedAt || selectedResponse.createdAt
                          ).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}`
                        : "Completed"}
                    </p>
                  </div>

                  {/* Questions & Answers List */}
                  <div className="space-y-4">
                    {Array.isArray(selectedResponse.answers) && selectedResponse.answers.length > 0 ? (
                      selectedResponse.answers.map((ans, i) => {
                        const matchedQuestion =
                          (selectedResponse.questions || selectedResponse.survey?.questions || []).find(
                            (q) => String(q.questionId || q.id) === String(ans.questionId)
                          );
                        const qTitle =
                          ans.question ||
                          matchedQuestion?.title ||
                          matchedQuestion?.question ||
                          `Question ${ans.questionId || i + 1}`;

                        return (
                          <div
                            key={ans.questionId || i}
                            className="bg-[#F8FAFC] rounded-2xl p-4 border border-[#E2E8F0] space-y-1.5"
                          >
                            <span className="text-[10px] font-bold text-[#00D084] uppercase tracking-wide">
                              Question {i + 1}
                            </span>
                            <h5 className="text-xs font-bold text-[#042C89]">
                              {qTitle}
                            </h5>
                            <div className="pt-1">
                              <span className="inline-block px-3 py-1.5 rounded-xl bg-white border border-[#042C89]/20 text-[#042C89] font-bold text-xs">
                                {String(ans.answer)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    ) : Array.isArray(selectedResponse.questions) && selectedResponse.questions.length > 0 ? (
                      selectedResponse.questions.map((q, i) => (
                        <div
                          key={q.questionId || i}
                          className="bg-[#F8FAFC] rounded-2xl p-4 border border-[#E2E8F0] space-y-1.5"
                        >
                          <span className="text-[10px] font-bold text-[#00D084] uppercase tracking-wide">
                            Question {i + 1}
                          </span>
                          <h5 className="text-xs font-bold text-[#042C89]">
                            {q.title || q.question}
                          </h5>
                          <div className="pt-1">
                            <span className="inline-block px-3 py-1.5 rounded-xl bg-white border border-[#042C89]/20 text-[#042C89] font-bold text-xs">
                              {q.answer ? String(q.answer) : "Answer recorded"}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-[#E2E8F0] text-center text-xs text-[#797A88]">
                        Response recorded successfully in the system.
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-3">
                    <button
                      type="button"
                      onClick={() => setSelectedResponse(null)}
                      className="px-6 py-2.5 rounded-full bg-[#042C89] text-white font-bold text-xs hover:bg-[#032066] transition cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SurveysListTab;
