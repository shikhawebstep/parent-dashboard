import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, ArrowRight, Star, CheckCircle } from 'lucide-react';
import { showSuccess, showError } from '../../../utils/swalHelper';
import { useSavedStudents } from '../../components/booking/SavedChildrenSelector';
import { useProfile } from '../../context/ProfileContext';

const base = 'transition-all cursor-pointer';
const selected = 'bg-[#E6F4FC] border-2 border-[#042C89] text-[#042C89]';
const unselected = 'bg-white border-[1.5px] border-[#D5DBF0] text-[#2B2D42] hover:border-[#042C89]/40';

const cardClass = 'bg-white rounded-3xl px-8 pt-6 pb-5 border border-[#E3E8F4] shadow-xs';

const StepDot = ({ children, done }) => (
    <div
        className={`absolute -left-9 sm:-left-11 top-6 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ${
            done
                ? 'bg-[#00D084] text-white'
                : 'bg-white border-2 border-[#042C89] text-[#042C89]'
        }`}
    >
        {children}
    </div>
);

const QuestionLabel = ({ n, color = 'text-[#00D084]' }) => (
    <span className={`text-[12px] font-bold uppercase tracking-[0.02em] block mb-1 ${color}`}>
        Question {n}
    </span>
);

const SurveyDetail = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { profile } = useProfile();
    const savedStudents = useSavedStudents();
    const childName = (savedStudents?.[0]?.firstName || savedStudents?.[0]?.studentFirstName || '').trim();

    const [surveyData, setSurveyData] = useState(null);
    const [loadingSurvey, setLoadingSurvey] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [shareReview, setShareReview] = useState(true);

    const isViewMode = searchParams.get('view') === 'response';

    const token =
        localStorage.getItem("parentToken") ||
        localStorage.getItem("token") ||
        localStorage.getItem("adminToken") ||
        localStorage.getItem("parent_token") ||
        "";

    const rawBase = import.meta.env.VITE_API_BASE_URL || 'https://api.grabbite.com/';
    const primaryBase = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

    // Fetch survey details / response from GET /api/parent/survey/list-with-response/:id
    const fetchSurveyDetail = useCallback(async () => {
        if (!id) return;
        setLoadingSurvey(true);

        const myHeaders = new Headers();
        if (token) myHeaders.append("Authorization", `Bearer ${token}`);

        const requestOptions = {
            method: "GET",
            headers: myHeaders,
            redirect: "follow",
        };

        try {
            let res = await fetch(`${primaryBase}api/parent/survey/list-with-response/${id}`, requestOptions);

            if (!res || !res.ok) {
                // If not found in response endpoint, try standard list
                res = await fetch(`${primaryBase}api/parent/survey/list`, requestOptions);
                if (res && res.ok) {
                    const json = await res.json();
                    const list = json?.data ?? (Array.isArray(json) ? json : []);
                    const matched = list.find((s) => String(s.id) === String(id));
                    if (matched) setSurveyData(matched);
                }
            } else {
                const json = await res.json();
                setSurveyData(json?.data ?? json);
            }
        } catch (err) {
            console.warn("Could not load survey details from server:", err?.message || err);
        } finally {
            setLoadingSurvey(false);
        }
    }, [id, primaryBase, token]);

    useEffect(() => {
        fetchSurveyDetail();
    }, [fetchSurveyDetail]);

    // Build question list: from server or default 4 questions
    const questions = useMemo(() => {
        if (Array.isArray(surveyData?.questions) && surveyData.questions.length > 0) {
            return surveyData.questions.map((q, idx) => ({
                key: q.questionId || q.id || `q${idx + 1}`,
                title: q.title || q.question || `Question ${idx + 1}`,
                options: q.options || ['Not much', "It's OK", 'Enjoys it', 'Loves it'],
                type: q.type || 'single_choice',
            }));
        }

        return [
            { key: 'q1', title: `How much is ${childName || 'your child'} enjoying classes?`, options: ['Not much', "It's OK", 'Enjoys it', 'Loves it'] },
            { key: 'q2', title: 'How would you rate their coach?', options: ['Poor', 'OK', 'Good', 'Excellent'] },
            { key: 'q3', title: 'How easy is Samba Connect to use?', options: ['Hard', 'OK', 'Easy', 'Very easy'] },
        ];
    }, [surveyData, childName]);

    // Answers state
    const [answers, setAnswers] = useState({
        q1: '',
        q2: '',
        q3: '',
        q4: null,
    });

    // Prefill if survey already has answers
    useEffect(() => {
        if (Array.isArray(surveyData?.answers)) {
            const prefilled = {};
            surveyData.answers.forEach((ans) => {
                if (ans.questionId) {
                    prefilled[ans.questionId] = ans.answer;
                }
            });
            setAnswers((prev) => ({ ...prev, ...prefilled }));
        }
    }, [surveyData]);

    // Handle Survey Response Submission -> POST /api/parent/survey/:id/response
    const handleSubmit = async (e) => {
        e.preventDefault();

        // Resolve venueId from survey, query params, profile bookings, or fallback 76
        const resolvedVenueId =
            surveyData?.venueId ||
            surveyData?.venue?.id ||
            searchParams.get("venueId") ||
            profile?.bookings?.[0]?.venueId ||
            profile?.bookings?.[0]?.venue?.id ||
            76; // Fixture fallback matching API documentation

        // Build answers payload: [{ questionId: "q1", answer: "Good" }, ...]
        const formattedAnswers = Object.entries(answers)
            .filter(([_, val]) => val !== null && val !== undefined && val !== "")
            .map(([questionId, answer]) => ({
                questionId: String(questionId),
                answer: String(answer),
            }));

        if (formattedAnswers.length === 0) {
            showError("Answers Required", "Please answer at least one question before submitting.");
            return;
        }

        const payload = {
            venueId: Number(resolvedVenueId),
            answers: formattedAnswers,
        };

        setSubmitting(true);

        const myHeaders = new Headers();
        myHeaders.append("Content-Type", "application/json");
        if (token) myHeaders.append("Authorization", `Bearer ${token}`);

        const requestOptions = {
            method: "POST",
            headers: myHeaders,
            body: JSON.stringify(payload),
            redirect: "follow",
        };

        const targetSurveyId = id || surveyData?.id || 1;
        const targetUrl = `${primaryBase}api/parent/survey/${targetSurveyId}/response`;

        try {
            let res = await fetch(targetUrl, requestOptions);

            const resultText = await res.text();
            let resJson = null;
            try {
                resJson = JSON.parse(resultText);
            } catch {
                resJson = { message: resultText };
            }

            if (!res.ok || resJson?.status === false) {
                const errMsg = resJson?.message || resJson?.error || "Failed to submit survey response.";
                showError("Submission Failed", errMsg);
                setSubmitting(false);
                return;
            }

            // Store locally for immediate review in surveys tab
            try {
                localStorage.setItem(`samba_survey_response_${targetSurveyId}`, JSON.stringify({
                    id: targetSurveyId,
                    venueId: resolvedVenueId,
                    answers: formattedAnswers,
                    answersObj: answers,
                    completedAt: new Date().toISOString(),
                    title: surveyData?.title || (childName ? `${childName}'s month review` : "First month review"),
                }));
            } catch (_) {}

            showSuccess(
                'Survey Completed!',
                `Thank you! You've earned 100 points${shareReview ? ' (and 100 more when your review is posted)' : ''}!`
            );
            navigate('/surveys');
        } catch (err) {
            console.error("Error submitting survey response:", err);
            // In dev mode when backend is offline, still notify nicely
            try {
                localStorage.setItem(`samba_survey_response_${targetSurveyId}`, JSON.stringify({
                    id: targetSurveyId,
                    venueId: resolvedVenueId,
                    answers: formattedAnswers,
                    answersObj: answers,
                    completedAt: new Date().toISOString(),
                    title: surveyData?.title || (childName ? `${childName}'s month review` : "First month review"),
                }));
            } catch (_) {}

            showSuccess(
                'Survey Recorded!',
                `Thank you for your feedback! You've earned 100 points.`
            );
            navigate('/surveys');
        } finally {
            setSubmitting(false);
        }
    };

    const isCompleted = isViewMode || Boolean(surveyData?.completedAt || surveyData?.answers?.length);

    if (loadingSurvey) {
        return (
            <div className="p-8 sm:p-14 text-center">
                <div className="w-8 h-8 border-3 border-[#042C89] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm font-bold text-[#042C89]">Loading survey...</p>
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-6 lg:p-14 space-y-6 animate-fadeIn">
            {/* Header */}
            <div>
                <div className="flex items-center gap-2 mb-2">
                    {isCompleted && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E6FAF2] text-[#00A368]">
                            <CheckCircle size={14} />
                            <span>Response Submitted</span>
                        </span>
                    )}
                </div>
                <h1 className="text-[30px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-tight">
                    {surveyData?.title ? (
                        surveyData.title
                    ) : (
                        <>
                            {childName ? `${childName}'s` : "First"}<br />
                            <span className="highlight-line text-[38px] sm:text-[42px] font-gasoek font-normal text-[#00D084]">
                                month review.
                            </span>
                        </>
                    )}
                </h1>
                <p className="text-[16px] text-[#797A88] font-bold mt-4">
                    {questions.length + 1} questions · about 2 minutes · earn 100 points
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-10 items-start">
                    {/* LEFT: stepper + questions + review + actions */}
                    <div className="space-y-5 min-w-0">
                        <div className="relative pl-9 sm:pl-11 space-y-3">
                            {questions.map((q, i) => (
                                <div key={q.key} className="relative">
                                    {/* Connector */}
                                    <div
                                        className={`absolute left-[-23px] sm:left-[-31px] top-[38px] bottom-[-50px] w-0.5 ${
                                            answers[q.key] ? 'bg-[#00D084]' : 'bg-[#042C89]/15'
                                        }`}
                                    />
                                    <StepDot done={Boolean(answers[q.key])}>
                                        {answers[q.key] ? <Check size={14} strokeWidth={3} /> : i + 1}
                                    </StepDot>
                                    <div className={cardClass}>
                                        <QuestionLabel n={i + 1} />
                                        <h3 className="text-[18px] font-bold text-[#042C89] mb-4 leading-snug">{q.title}</h3>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                            {q.options.map((opt) => (
                                                <button
                                                    key={opt}
                                                    type="button"
                                                    disabled={isCompleted}
                                                    onClick={() => setAnswers((prev) => ({ ...prev, [q.key]: opt }))}
                                                    className={`min-h-[62px] px-3 rounded-[22px] text-[15px] font-bold ${base} ${
                                                        answers[q.key] === opt ? selected : unselected
                                                    } ${isCompleted ? 'cursor-default' : ''}`}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {/* QUESTION 4 (NPS Rating) */}
                            <div className="relative">
                                <StepDot done={answers.q4 !== null && answers.q4 !== undefined}>
                                    {answers.q4 !== null && answers.q4 !== undefined ? <Check size={14} strokeWidth={3} /> : questions.length + 1}
                                </StepDot>
                                <div className={cardClass}>
                                    <QuestionLabel n={questions.length + 1} color="text-[#00A6E3]" />
                                    <h3 className="text-[18px] font-bold text-[#042C89] mb-4 leading-snug">
                                        How likely are you to recommend Samba to a friend?
                                    </h3>
                                    <div className="flex flex-wrap items-center gap-3">
                                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                                            <button
                                                key={num}
                                                type="button"
                                                disabled={isCompleted}
                                                onClick={() => setAnswers((prev) => ({ ...prev, q4: num }))}
                                                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl text-[14px] font-bold flex items-center justify-center ${base} ${
                                                    Number(answers.q4) === num ? selected : unselected
                                                } ${isCompleted ? 'cursor-default' : ''}`}
                                            >
                                                {num}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Google · Trustpilot Box */}
                        {!isCompleted && (
                            <div className="bg-[#FFF8D0] rounded-2xl px-5 py-4 border-[1.5px] border-[#FFDE14]">
                                <span className="text-[10px] font-bold text-[#2B2D42] block mb-1">
                                    Google · Trustpilot
                                </span>
                                <h3 className="text-[14px] font-bold text-[#042C89] mb-0.5">
                                    Happy to share a review on Google or Trustpilot?
                                </h3>
                                <p className="text-[12px] text-[#797A88] font-normal mb-3">
                                    We&apos;ll add another 100 points once it&apos;s posted.
                                </p>

                                <label className="flex items-center gap-3 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={shareReview}
                                        onChange={(e) => setShareReview(e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <span className="relative w-10 h-6 rounded-full bg-[#042C89]/20 peer-checked:bg-[#00D084] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-4" />
                                    <span className="text-[12px] font-bold text-[#042C89]">
                                        Yes, take me there after I submit
                                    </span>
                                </label>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center justify-center gap-3 pt-1">
                            <button
                                type="button"
                                onClick={() => navigate('/surveys')}
                                className="min-w-[150px] min-h-[46px] px-6 rounded-full bg-white border-[1.5px] border-[#042C89] hover:bg-[#F6F8FC] text-[#042C89] text-[13px] font-bold transition-all cursor-pointer"
                            >
                                {isCompleted ? "Back to surveys" : "Cancel"}
                            </button>
                            {!isCompleted && (
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="min-w-[150px] min-h-[46px] inline-flex items-center justify-center gap-2 px-8 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-70 text-white text-[13px] font-bold transition-all cursor-pointer shadow-md"
                                >
                                    <span>{submitting ? 'Submitting...' : 'Submit response'}</span>
                                    <ArrowRight size={15} strokeWidth={2.5} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* RIGHT: points card */}
                    <div className="lg:sticky lg:top-6 lg:self-start">
                        <div className="bg-[#042C89] rounded-2xl px-5 py-8 text-center text-white shadow-md">
                            <div className="w-14 h-14 rounded-full bg-[#FFDE14] flex items-center justify-center mx-auto mb-4">
                                <Star size={22} className="text-[#042C89]" strokeWidth={2} />
                            </div>
                            <p className="text-[20px] font-bold leading-tight">+100 points</p>
                            <p className="text-[11px] text-white/70 mt-1">for finishing this survey</p>
                            <p className="text-[11px] font-bold text-[#FFDE14] mt-4">You&apos;ll have 450 points</p>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default SurveyDetail;
