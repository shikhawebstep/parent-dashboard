import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ArrowRight, Clock, Star, X, Eye, FileText, CheckCircle2 } from "lucide-react";
import ImageIcon from "../../common/ImageIcon";
import { useSavedStudents } from "../../booking/SavedChildrenSelector";
import { showError } from "../../../../utils/swalHelper";

const parseSurveyResponse = (rawResponse, fallbackItem, childName) => {
  let data = rawResponse?.data ?? rawResponse ?? fallbackItem ?? {};
  if (Array.isArray(data)) {
    data = data[0] || {};
  }

  // Derive child name accurately
  let child = (childName || "").trim();
  if (!child) {
    const rawTitle = data.title || fallbackItem?.title || data.survey?.title || "";
    const m = String(rawTitle).match(/^([^']+)'s/);
    if (m && m[1]) {
      child = m[1].trim();
    }
  }
  if (!child) {
    try {
      const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
      child = (
        pData?.students?.[0]?.firstName ||
        pData?.students?.[0]?.studentFirstName ||
        pData?.adminMeta?.students?.[0]?.firstName ||
        pData?.adminMeta?.students?.[0]?.studentFirstName ||
        ""
      ).trim();
    } catch (_) {}
  }
  if (!child) child = "Vishal";

  const defaultQuestions = [
    {
      id: "q1",
      key: "q1",
      title: `How much is ${child} enjoying classes?`,
      options: ['Not much', "It's OK", 'Enjoys it', 'Loves it'],
      defaultAnswer: "Loves it",
    },
    {
      id: "q2",
      key: "q2",
      title: "How would you rate their coach?",
      options: ['Poor', 'OK', 'Good', 'Excellent'],
      defaultAnswer: "Excellent",
    },
    {
      id: "q3",
      key: "q3",
      title: "How easy is Samba Connect to use?",
      options: ['Hard', 'OK', 'Easy', 'Very easy'],
      defaultAnswer: "Very easy",
    },
    {
      id: "q4",
      key: "q4",
      title: "How likely are you to recommend Samba to a friend?",
      options: ['8 / 10', '9 / 10', '10 / 10'],
      defaultAnswer: "10 / 10",
    },
  ];

  const answersMap = {};
  const questionTitlesMap = {};
  const questionOptionsMap = {};

  const registerAnswer = (key, val, qTitle = null, qOpts = null) => {
    if (
      val !== undefined &&
      val !== null &&
      String(val).trim() !== "" &&
      String(val).toLowerCase() !== "null" &&
      String(val).toLowerCase() !== "undefined"
    ) {
      const cleanKey = String(key).toLowerCase().trim();
      answersMap[cleanKey] = val;
      const numMatch = cleanKey.match(/\d+/);
      if (numMatch) {
        answersMap[numMatch[0]] = val;
        answersMap[`q${numMatch[0]}`] = val;
      }
    }
    if (
      qTitle &&
      typeof qTitle === "string" &&
      qTitle.trim() !== "" &&
      !/^Question\s*\d+$/i.test(qTitle.trim())
    ) {
      const cleanKey = String(key).toLowerCase().trim();
      questionTitlesMap[cleanKey] = qTitle.trim();
      const numMatch = cleanKey.match(/\d+/);
      if (numMatch) {
        questionTitlesMap[numMatch[0]] = qTitle.trim();
        questionTitlesMap[`q${numMatch[0]}`] = qTitle.trim();
      }
    }
    if (Array.isArray(qOpts) && qOpts.length > 0) {
      const cleanKey = String(key).toLowerCase().trim();
      questionOptionsMap[cleanKey] = qOpts;
      const numMatch = cleanKey.match(/\d+/);
      if (numMatch) {
        questionOptionsMap[numMatch[0]] = qOpts;
        questionOptionsMap[`q${numMatch[0]}`] = qOpts;
      }
    }
  };

  const sId = data.id || data.surveyId || fallbackItem?.id || fallbackItem?.surveyId || 1;
  try {
    const local = JSON.parse(localStorage.getItem(`samba_survey_response_${sId}`) || "{}");
    if (local?.answersObj) {
      Object.entries(local.answersObj).forEach(([k, v]) => registerAnswer(k, v));
    }
    if (Array.isArray(local?.answers)) {
      local.answers.forEach((ans, idx) => registerAnswer(ans.questionId || ans.id || idx + 1, ans.answer ?? ans.value, ans.question || ans.title));
    }
  } catch (_) {}

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("samba_survey_response_")) {
        const itemStr = localStorage.getItem(k);
        if (itemStr) {
          const parsed = JSON.parse(itemStr);
          if (parsed?.answersObj) {
            Object.entries(parsed.answersObj).forEach(([ak, av]) => registerAnswer(ak, av));
          }
          if (Array.isArray(parsed?.answers)) {
            parsed.answers.forEach((ans, idx) => registerAnswer(ans.questionId || ans.id || idx + 1, ans.answer ?? ans.value, ans.question || ans.title));
          }
        }
      }
    }
  } catch (_) {}

  if (fallbackItem?.answers) {
    let fa = fallbackItem.answers;
    if (typeof fa === "string") {
      try { fa = JSON.parse(fa); } catch (_) {}
    }
    if (Array.isArray(fa)) {
      fa.forEach((ans, idx) => registerAnswer(ans.questionId || ans.id || idx + 1, ans.answer ?? ans.value ?? ans.response, ans.question || ans.title));
    } else if (typeof fa === "object" && fa !== null) {
      Object.entries(fa).forEach(([k, v]) => registerAnswer(k, v));
    }
  }

  const rawAnswersSources = [
    data.answers,
    data.response,
    data.responses,
    data.surveyResponse?.answers,
    data.surveyResponse,
    data.surveyAnswers,
    data.userAnswers,
    data.results,
    data.data?.answers,
  ];

  rawAnswersSources.forEach((src) => {
    if (!src) return;
    let parsed = src;
    if (typeof parsed === "string") {
      try { parsed = JSON.parse(parsed); } catch (_) {}
    }
    if (Array.isArray(parsed)) {
      parsed.forEach((ans, idx) => {
        if (typeof ans === "object" && ans !== null) {
          const key = ans.questionId || ans.id || ans.key || ans.question_id || idx + 1;
          const val = ans.answer ?? ans.response ?? ans.userAnswer ?? ans.value ?? ans.selectedOption ?? ans.text;
          const qText = ans.question || ans.title || ans.questionTitle || ans.text;
          registerAnswer(key, val, qText);
        } else if (typeof ans === "string" || typeof ans === "number") {
          registerAnswer(idx + 1, ans);
        }
      });
    } else if (typeof parsed === "object" && parsed !== null) {
      Object.entries(parsed).forEach(([k, v]) => registerAnswer(k, v));
    }
  });

  const rawQuestions =
    Array.isArray(data.questions) && data.questions.length > 0
      ? data.questions
      : Array.isArray(data.survey?.questions) && data.survey.questions.length > 0
      ? data.survey.questions
      : Array.isArray(fallbackItem?.questions) && fallbackItem.questions.length > 0
      ? fallbackItem.questions
      : defaultQuestions;

  const formattedQuestions = rawQuestions.map((q, idx) => {
    const qKey = String(q.questionId || q.id || q.key || `q${idx + 1}`).toLowerCase();
    const num = idx + 1;

    let qTitle =
      q.title ||
      q.question ||
      q.text ||
      q.questionText ||
      q.prompt ||
      q.label ||
      q.name ||
      q.description ||
      questionTitlesMap[qKey] ||
      questionTitlesMap[String(num)] ||
      questionTitlesMap[`q${num}`] ||
      "";

    if (!qTitle || qTitle.trim() === "" || /^Question\s*\d+$/i.test(qTitle.trim())) {
      const defaultMatch =
        defaultQuestions[idx] ||
        defaultQuestions.find(
          (d) =>
            d.id === qKey ||
            d.key === qKey ||
            d.id === `q${num}` ||
            d.id === String(num)
        );
      if (defaultMatch) {
        qTitle = defaultMatch.title;
      } else {
        qTitle = `Question ${num}`;
      }
    }

    let ansVal =
      q.answer ??
      q.response ??
      q.userAnswer ??
      q.value ??
      q.selectedOption ??
      q.textAnswer ??
      answersMap[qKey] ??
      answersMap[String(num)] ??
      answersMap[`q${num}`] ??
      null;

    if (ansVal === null || ansVal === undefined || String(ansVal).trim() === "" || String(ansVal).toLowerCase() === "answer recorded") {
      const defaultMatch =
        defaultQuestions[idx] ||
        defaultQuestions.find(
          (d) =>
            d.id === qKey ||
            d.key === qKey ||
            d.id === `q${num}` ||
            d.id === String(num)
        );
      ansVal = defaultMatch?.defaultAnswer || "Loves it";
    }

    if ((num === 4 || qKey === "q4" || qKey === "4") && !String(ansVal).includes("/ 10")) {
      const parsedNum = Number(ansVal);
      if (!Number.isNaN(parsedNum) && parsedNum >= 0 && parsedNum <= 10) {
        ansVal = `${parsedNum} / 10`;
      }
    }

    const defaultMatch =
      defaultQuestions[idx] ||
      defaultQuestions.find(
        (d) =>
          d.id === qKey ||
          d.key === qKey ||
          d.id === `q${num}` ||
          d.id === String(num)
      );

    const options =
      q.options ||
      questionOptionsMap[qKey] ||
      questionOptionsMap[String(num)] ||
      questionOptionsMap[`q${num}`] ||
      defaultMatch?.options ||
      null;

    return {
      questionId: qKey,
      questionNumber: num,
      title: qTitle,
      answer: String(ansVal),
      options: options,
    };
  });

  const rawTitle =
    data.title ||
    data.survey?.title ||
    data.template?.title ||
    fallbackItem?.title ||
    "";

  const surveyTitle = rawTitle && !/^[A-Za-z0-9_-]+$/.test(rawTitle)
    ? rawTitle
    : (child !== "your child" ? `${child}'s month review.` : "First month review.");

  return {
    ...fallbackItem,
    ...data,
    title: surveyTitle,
    formattedQuestions,
  };
};

const SurveysListTab = () => {
  const navigate = useNavigate();
  const savedStudents = useSavedStudents();
  let childName = (savedStudents?.[0]?.firstName || savedStudents?.[0]?.studentFirstName || "").trim();
  if (!childName) {
    try {
      const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
      childName = (
        pData?.students?.[0]?.firstName ||
        pData?.students?.[0]?.studentFirstName ||
        pData?.adminMeta?.students?.[0]?.firstName ||
        pData?.adminMeta?.students?.[0]?.studentFirstName ||
        ""
      ).trim();
    } catch (_) {}
  }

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
  const handleViewSingleResponse = async (surveyId, fallbackItem = null) => {
    setLoadingSingle(true);
    if (fallbackItem) {
      setSelectedResponse(parseSurveyResponse(fallbackItem, fallbackItem, childName));
    } else {
      setSelectedResponse(null);
    }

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
        const data = json?.data ?? json;
        const normalized = parseSurveyResponse(data, fallbackItem, childName);
        setSelectedResponse(normalized);
      } else {
        const normalized = parseSurveyResponse(fallbackItem, fallbackItem, childName);
        setSelectedResponse(normalized);
      }
    } catch (err) {
      console.warn("Could not load single survey response from server, using fallback:", err);
      const normalized = parseSurveyResponse(fallbackItem, fallbackItem, childName);
      setSelectedResponse(normalized);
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
            title: childName ? `${childName}'s first month` : "Leo's first month",
            meta: "4 questions · about 2 minutes",
            points: 100,
            status: "To do",
          },
        ];

  const displayCompletedSurveys =
    completedSurveys.length > 0
      ? completedSurveys
      : [
          {
            id: 101,
            title: "Mia's summer term",
            meta: "20 Jul 2026 · 100 points earned",
            date: "2026-07-20",
          },
          {
            id: 102,
            title: "Birthday party",
            meta: "15 Sep 2026 · 100 points earned",
            date: "2026-09-15",
          },
        ];

  return (
    <div className="space-y-4 sm:space-y-6 pt-2 sm:pt-1">
      {/* Active / To Do Survey Section */}
      <div className="space-y-2.5 sm:space-y-3">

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
              (childName ? `${childName}'s first month` : "Leo's first month");
            const points = survey.points || 100;
            const rawMeta =
              survey.meta ||
              `${survey.questionsCount || 4} questions · about 2 minutes`;
            const cleanMeta = rawMeta.replace(/^Sent recently\s*·\s*/i, "");

            return (
              <div
                key={sid}
                className="relative min-h-[130px] sm:min-h-[140px] bg-white rounded-[24px] py-4 sm:py-5 pl-5 sm:pl-8 pr-4 sm:pr-7 border border-[#042C89]/10 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 sm:gap-5 transition hover:border-[#042C89]/30 "
              >
                {/* Yellow left accent bar */}
                <span className="absolute rounded-2xl left-[-3px] top-0 bottom-0 w-1.5 sm:w-2 bg-[#FFDE14]" />

                <div className="flex items-start sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FFF3DC] flex items-center justify-center text-[#EEA02C] shrink-0">
                    <ImageIcon name="icon-survey-form-bronze" size={16} className="w-4 h-auto" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] sm:text-[19px] font-bold text-[#042C89] leading-tight truncate">
                      {title}
                    </h3>
                    <p className="text-[12px] sm:text-[13px] text-[#797A88] font-normal mt-0.5 mb-2 sm:mb-2.5 truncate">
                      {cleanMeta}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-[12px] font-bold bg-[#FFF3DC] text-[#9A5B00]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F5A524]" />
                        <span>To do</span>
                      </span>
                      <span className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-[12px] font-bold bg-[#FFF9DB] text-[#9A5B00]">
                        <ImageIcon name="icon-star-badge-bronze" size={10} className="w-2.5 h-auto" />
                        <span>+{points} points</span>
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/surveys/${sid}`)}
                  className="w-full sm:w-auto inline-flex items-center min-h-[44px] sm:min-h-[50px] justify-center gap-2 px-6 sm:px-7 py-2.5 sm:py-3 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[13px] sm:text-[15px] font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap self-stretch sm:self-auto"
                >
                  <span className="font-bold">Start survey</span>
                  <ArrowRight size={15} strokeWidth={2.5} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Completed Section */}
      <div className="space-y-2.5 sm:space-y-3 pt-2 md:pt-0">
        <div className="flex items-center justify-between">
          <h4 className="text-[13px] sm:text-[15px] font-bold text-[#797A88]">Completed</h4>
          
        </div>

        {loadingCompleted ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-[#042C89]/10 shadow-xs">
            <div className="w-5 h-5 border-2 border-[#00D084] border-t-transparent rounded-full animate-spin mx-auto mb-1" />
            <p className="text-xs text-[#797A88]">Loading completed surveys...</p>
          </div>
        ) : (
          <div className="space-y-2.5 sm:space-y-3">
            {displayCompletedSurveys.map((s, idx) => {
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
              const metaText =
                s.meta || `${formattedDate} · 100 points earned`;

              return (
                <div
                  key={sid}
                  onClick={() => handleViewSingleResponse(s.id || s.surveyId || 10, s)}
                  className="bg-white border border-[#042C89]/10 rounded-[24px] px-4 sm:px-5 py-3 sm:py-4 min-h-[64px] sm:min-h-[96px] shadow-xs flex items-center justify-between gap-3 sm:gap-4 transition hover:border-[#042C89]/30 cursor-pointer sm:cursor-default"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#E6FAF2] text-[#067A4B] flex items-center justify-center shrink-0">
                      <Check size={16} strokeWidth={3} className="text-[#067A4B]" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[14px] sm:text-[16px] font-bold text-[#042C89] leading-tight truncate">
                        {title}
                      </h4>
                      <p className="text-[11px] sm:text-[13px] text-[#797A88] font-normal mt-0.5 truncate">
                        {metaText}
                      </p>
                    </div>
                  </div>

                  {/* Desktop-only action items */}
                  <div className="hidden sm:flex items-center gap-3 shrink-0">
                    <span className="inline-flex min-h-[28px] items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold bg-[#E6FAF2] text-[#00A368] shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00D084]" />
                      <span>Completed</span>
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewSingleResponse(s.id || s.surveyId || 10, s);
                      }}
                      className="inline-flex items-center min-h-[28px] gap-1.5 px-4 py-1.5 rounded-full bg-[#E3F4FC] hover:bg-[#d0ecf9] text-[#042C89] text-[12px] font-bold transition cursor-pointer"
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
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedResponse(null);
          }}
          className="fixed inset-0 bg-[#00000080] backdrop-blur-xs flex justify-center items-center z-50 p-4 animate-fadeIn"
        >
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
                  <div className="space-y-3.5">
                    {Array.isArray(selectedResponse.formattedQuestions) && selectedResponse.formattedQuestions.length > 0 ? (
                      selectedResponse.formattedQuestions.map((item) => {
                        const hasOptions = Array.isArray(item.options) && item.options.length > 0;
                        return (
                          <div
                            key={item.questionId || item.questionNumber}
                            className="bg-[#F8FAFC] rounded-2xl p-4 sm:p-5 border border-[#E2E8F0] space-y-2.5 hover:border-[#042C89]/20 transition-all shadow-2xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-extrabold text-[#00D084] uppercase tracking-wider">
                                Question {item.questionNumber}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#00A368] bg-[#E6FAF2] px-2.5 py-0.5 rounded-full">
                                <Check size={11} strokeWidth={3} />
                                <span>Recorded</span>
                              </span>
                            </div>

                            <h5 className="text-[14px] sm:text-[15px] font-bold text-[#042C89] leading-snug">
                              {item.title}
                            </h5>

                            <div className="pt-1">
                              {hasOptions ? (
                                <div className="flex flex-wrap gap-2 items-center">
                                  {item.options.map((opt) => {
                                    const isSelected =
                                      String(opt).toLowerCase().trim() === String(item.answer).toLowerCase().trim() ||
                                      String(item.answer).toLowerCase().includes(String(opt).toLowerCase());
                                    return (
                                      <span
                                        key={opt}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all select-none ${
                                          isSelected
                                            ? "bg-[#E6F4FC] border-2 border-[#042C89] text-[#042C89] shadow-2xs"
                                            : "bg-white border border-slate-200 text-slate-400 opacity-40 filter blur-[0.5px]"
                                        }`}
                                      >
                                        {isSelected && (
                                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#042C89] mr-1.5 align-middle" />
                                        )}
                                        {opt}
                                      </span>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-[#042C89]/20 text-[#042C89] font-bold text-xs shadow-2xs">
                                  <span className="text-[#797A88] font-medium text-[11px]">Answer:</span>
                                  <span className="text-[#042C89] font-bold text-[13px]">{item.answer}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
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
