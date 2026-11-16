import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { Check, ArrowRight, Star, CheckCircle } from 'lucide-react';
import { showSuccess, showError } from '../../../utils/swalHelper';
import { useSavedStudents } from '../../components/booking/SavedChildrenSelector';
import { useProfile } from '../../context/ProfileContext';

const base = 'transition-all cursor-pointer';
const selected = 'bg-[#E6F4FC] border-2 border-[#042C89] text-[#042C89]';
const unselected = 'bg-white border-[1.5px] border-[#D5DBF0] text-[#2B2D42] hover:border-[#042C89]/40';

const cardClass = 'bg-white rounded-2xl sm:rounded-3xl p-4 sm:px-8 sm:pt-6 sm:pb-5 border border-[#E3E8F4] shadow-xs';

const StepDot = ({ children, done }) => (
    <div
        className={`hidden sm:flex absolute -left-9 sm:-left-11 top-6 w-7 h-7 rounded-full items-center justify-center text-[11px] font-bold ${done
                ? 'bg-[#00D084] text-white'
                : 'bg-white border-2 border-[#042C89] text-[#042C89]'
            }`}
    >
        {children}
    </div>
);

const QuestionLabel = ({ n, color = 'text-[#00D084]' }) => (
    <span className={`text-[10px] sm:text-[12px] font-bold uppercase tracking-[0.02em] block mb-1 ${color}`}>
        QUESTION {n}
    </span>
);

const SurveyDetail = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { profile } = useProfile();
    const savedStudents = useSavedStudents();
    const childName = (savedStudents?.[0]?.firstName || savedStudents?.[0]?.studentFirstName || '').trim();

    const [surveyData, setSurveyData] = useState(location.state?.survey || null);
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

    // Fetch survey details / response from GET /api/parent/survey/list-with-response/:id or list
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

    // Build question list dynamically from server response
    const questions = useMemo(() => {
        const raw =
            surveyData?.questions ||
            surveyData?.template?.questions ||
            surveyData?.survey?.questions ||
            surveyData?.survey?.template?.questions ||
            surveyData?.data?.questions ||
            surveyData?.data?.template?.questions ||
            [];

        if (Array.isArray(raw) && raw.length > 0) {
            return raw.map((q, idx) => {
                const key = String(q.questionId || q.id || q.key || q.question_id || `q${idx + 1}`);
                const title = q.questionText || q.question || q.title || q.text || `Question ${idx + 1}`;

                let options = q.options || q.choices || [];
                if (typeof options === 'string') {
                    try {
                        options = JSON.parse(options);
                    } catch (_) {
                        options = options.split(',').map((s) => s.trim());
                    }
                }
                if (Array.isArray(options)) {
                    options = options.map((opt) => {
                        if (typeof opt === 'object' && opt !== null) {
                            return opt.optionText || opt.text || opt.label || opt.value || JSON.stringify(opt);
                        }
                        return String(opt);
                    });
                } else {
                    options = [];
                }

                const rawType = (q.type || q.questionType || '').toLowerCase();
                let type = 'single_choice';
                if (
                    rawType.includes('rating') ||
                    rawType.includes('scale') ||
                    rawType.includes('nps') ||
                    (options.length === 0 && (title.toLowerCase().includes('rate') || title.toLowerCase().includes('recommend') || title.toLowerCase().includes('scale') || title.toLowerCase().includes('likely')))
                ) {
                    type = 'rating_10';
                } else if (rawType.includes('text') || rawType.includes('input') || rawType.includes('comment')) {
                    type = 'text';
                } else if (rawType.includes('multi')) {
                    type = 'multiple_choice';
                } else if (options.length > 0) {
                    type = 'single_choice';
                }

                return {
                    key,
                    title,
                    type,
                    options: options.length > 0 ? options : (type === 'rating_10' ? [] : ['Not much', "OK", 'Enjoys it', 'Loves it']),
                };
            });
        }

        return [
            { key: 'q1', title: `How much is ${childName || 'Leo'} enjoying his classes?`, options: ['Not much', "OK", 'Enjoys it', 'Loves it'], type: 'single_choice' },
            { key: 'q2', title: 'How would you rate his coach, Ethan?', options: ['Poor', 'OK', 'Good', 'Excellent'], type: 'single_choice' },
            { key: 'q3', title: 'How easy is Samba Connect to use?', options: ['Hard', 'OK', 'Easy', 'Very easy'], type: 'single_choice' },
            { key: 'q4', title: 'How likely are you to recommend Samba to a friend?', options: [], type: 'rating_10' },
        ];
    }, [surveyData, childName]);

    // Answers state with default initial selections matching design
    const [answers, setAnswers] = useState({
        q1: 'Loves it',
        q2: 'Excellent',
        q3: 'Easy',
        q4: '9',
    });

    // Prefill if survey already has answers
    useEffect(() => {
        const rawAnswers =
            surveyData?.answers ||
            surveyData?.surveyResponse?.answers ||
            surveyData?.response?.answers ||
            surveyData?.responses;

        if (Array.isArray(rawAnswers) && rawAnswers.length > 0) {
            const prefilled = {};
            rawAnswers.forEach((ans, idx) => {
                const qKey = String(ans.questionId || ans.id || ans.key || `q${idx + 1}`);
                const val = ans.answer ?? ans.response ?? ans.value ?? ans.text;
                if (val !== undefined && val !== null) {
                    prefilled[qKey] = String(val);
                }
            });
            setAnswers((prev) => ({ ...prev, ...prefilled }));
        }
    }, [surveyData]);

    // Handle Survey Response Submission -> POST /api/parent/survey/:id/response
    const handleSubmit = async (e) => {
        e.preventDefault();

        const resolvedVenueId =
            surveyData?.venueId ||
            surveyData?.venue?.id ||
            searchParams.get("venueId") ||
            profile?.bookings?.[0]?.venueId ||
            profile?.bookings?.[0]?.venue?.id ||
            76;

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

            try {
                localStorage.setItem(`samba_survey_response_${targetSurveyId}`, JSON.stringify({
                    id: targetSurveyId,
                    venueId: resolvedVenueId,
                    answers: formattedAnswers,
                    answersObj: answers,
                    completedAt: new Date().toISOString(),
                    title: surveyData?.title || (childName ? `${childName}'s first month` : "Leo's first month"),
                }));
            } catch (_) { }

            showSuccess(
                'Survey Completed!',
                `Thank you! You've earned 100 points${shareReview ? ' (and 100 more when your review is posted)' : ''}!`
            );
            navigate('/surveys');
        } catch (err) {
            console.error("Error submitting survey response:", err);
            try {
                localStorage.setItem(`samba_survey_response_${targetSurveyId}`, JSON.stringify({
                    id: targetSurveyId,
                    venueId: resolvedVenueId,
                    answers: formattedAnswers,
                    answersObj: answers,
                    completedAt: new Date().toISOString(),
                    title: surveyData?.title || (childName ? `${childName}'s first month` : "Leo's first month"),
                }));
            } catch (_) { }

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
        <div className="p-3.5 sm:p-6 lg:p-14 space-y-4 sm:space-y-6 animate-fadeIn">
            {/* Header */}
            <div>
                <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                    {isCompleted && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E6FAF2] text-[#00A368]">
                            <CheckCircle size={14} />
                            <span>Response Submitted</span>
                        </span>
                    )}
                </div>
                <h1 className="text-[26px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-tight">
                    {surveyData?.title ? (
                        surveyData.title
                    ) : (
                        <>
                            {childName ? `${childName}’s` : "Leo’s"}<br />
                            <span className="highlight-line text-[32px] sm:text-[42px] font-gasoek font-normal text-[#00D084]">
                                first month.
                            </span>
                        </>
                    )}
                </h1>
                <p className="text-[12px] sm:text-[16px] text-[#797A88] font-medium sm:font-bold mt-2 sm:mt-4">
                    {questions.length} questions · about 2 minutes · +100 points
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-6 lg:gap-10 items-start">
                    {/* LEFT: stepper + questions + review + actions */}
                    <div className="space-y-4 sm:space-y-5 min-w-0">
                        <div className="relative pl-0 sm:pl-11 space-y-3 sm:space-y-4">
                            {questions.map((q, i) => (
                                <div key={q.key} className="relative">
                                    {/* Connector on desktop only */}
                                    {i < questions.length - 1 && (
                                        <div
                                            className={`hidden sm:block absolute left-[-23px] sm:left-[-31px] top-[38px] bottom-[-50px] w-0.5 ${answers[q.key] !== undefined && answers[q.key] !== null && String(answers[q.key]).trim() !== ''
                                                    ? 'bg-[#00D084]'
                                                    : 'bg-[#042C89]/15'
                                                }`}
                                        />
                                    )}
                                    <StepDot done={Boolean(answers[q.key] !== undefined && answers[q.key] !== null && String(answers[q.key]).trim() !== '')}>
                                        {answers[q.key] !== undefined && answers[q.key] !== null && String(answers[q.key]).trim() !== '' ? (
                                            <Check size={14} strokeWidth={3} />
                                        ) : (
                                            i + 1
                                        )}
                                    </StepDot>
                                    <div className={cardClass}>
                                        <QuestionLabel n={i + 1} color={q.type === 'rating_10' ? 'text-[#00A6E3]' : 'text-[#00D084]'} />
                                        <h3 className="text-[14px] sm:text-[18px] font-bold text-[#042C89] mb-3 sm:mb-4 leading-snug">{q.title}</h3>

                                        {q.type === 'rating_10' ? (
                                            <div className="grid grid-cols-6 gap-2 sm:flex sm:flex-wrap sm:gap-2.5 max-w-[340px] sm:max-w-none">
                                                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                                                    <button
                                                        key={num}
                                                        type="button"
                                                        disabled={isCompleted}
                                                        onClick={() => setAnswers((prev) => ({ ...prev, [q.key]: String(num) }))}
                                                        className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full sm:rounded-2xl text-[12px] sm:text-[14px] font-bold flex items-center justify-center ${base} ${String(answers[q.key]) === String(num) ? selected : unselected
                                                            } ${isCompleted ? 'cursor-default' : ''}`}
                                                    >
                                                        {num}
                                                    </button>
                                                ))}
                                            </div>
                                        ) : q.type === 'text' ? (
                                            <textarea
                                                disabled={isCompleted}
                                                rows={3}
                                                value={answers[q.key] || ''}
                                                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))}
                                                placeholder="Type your response here..."
                                                className="w-full p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-[#D5DBF0] text-xs sm:text-sm text-[#042C89] font-medium outline-none focus:border-[#042C89] bg-[#F8FAFC]"
                                            />
                                        ) : (
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                                                {q.options.map((opt) => (
                                                    <button
                                                        key={opt}
                                                        type="button"
                                                        disabled={isCompleted}
                                                        onClick={() => setAnswers((prev) => ({ ...prev, [q.key]: opt }))}
                                                        className={`min-w-[54px] sm:min-h-[58px] px-3 py-2 rounded-full sm:rounded-[20px] text-[13px] sm:text-[15px] font-bold ${base} ${answers[q.key] === opt ? selected : unselected
                                                            } ${isCompleted ? 'cursor-default' : ''}`}
                                                    >
                                                        {opt}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Google · Trustpilot Box */}
                        {!isCompleted && (
                            <div className="bg-[#FFF9DB] rounded-[24px] p-7 border-[2px] border-[#FFDE14] space-y-1">
                                <span className="text-[13px] font-bold text-[#2B2D42] block mb-2">
                                    Google · Trustpilot
                                </span>
                                <h3 className="text-[15px] sm:text-[16px] font-bold text-[#042C89] leading-tight mb-0.5">
                                    Happy to share a review on Google or Trustpilot?                                </h3>
                                <p className="text-[11px] sm:text-[13px] text-[#797A88] font-normal mb-2.5 sm:mb-3">
                                    We’ll add another 100 points once it’s posted.                                </p>

                                <label className="flex items-center gap-2.5 sm:gap-3 cursor-pointer select-none pt-0.5">
                                    <input
                                        type="checkbox"
                                        checked={shareReview}
                                        onChange={(e) => setShareReview(e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <span className="relative w-9 sm:w-10 h-5 sm:h-6 rounded-full bg-[#042C89]/20 peer-checked:bg-[#00D084] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 sm:after:w-5 after:h-4 sm:after:h-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-4" />
                                    <span className="text-[11px] sm:text-[14px] font-bold text-[#34353B]">
                                        Yes, take me there after
                                    </span>
                                </label>
                            </div>
                        )}

                        {/* Mobile Actions: Full-width Submit button + Cancel text link */}
                        <div className="pt-2 sm:hidden space-y-3">
                            {!isCompleted ? (
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full py-3.5 px-8 rounded-full min-h-[56px] bg-[#042C89] hover:bg-[#032066] disabled:opacity-70 text-white text-[15px] font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                                >
                                    <span>{submitting ? 'Submitting...' : 'Submit'}</span>
                                    <ArrowRight size={15} strokeWidth={2.5} />
                                </button>
                            ) : null}
                            <button
                                type="button"
                                onClick={() => navigate('/surveys')}
                                className="w-full text-center text-[#00A6E3] min-h-[56px] hover:underline text-[15px] font-bold cursor-pointer block"
                            >
                                Cancel
                            </button>
                        </div>

                        {/* Desktop Actions: Side by side buttons */}
                        <div className="hidden sm:flex items-center justify-center gap-3 pt-1">
                            <button
                                type="button"
                                onClick={() => navigate('/surveys')}
                                className="min-w-[170px] min-h-[56px] px-6 rounded-full bg-white border-[1.5px] border-[#042C89] hover:bg-[#F6F8FC] text-[#042C89] text-[15px] font-bold transition-all cursor-pointer"
                            >
                                {isCompleted ? "Back to surveys" : "Cancel"}
                            </button>
                            {!isCompleted && (
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="min-w-[170px] min-h-[56px] inline-flex items-center justify-center gap-2 px-8 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-70 text-white text-[16px] font-bold transition-all cursor-pointer shadow-md"
                                >
                                    <span>{submitting ? 'Submitting...' : 'Submit'}</span>
                                    <ArrowRight size={15} strokeWidth={2.5} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* RIGHT: points card (Desktop only) */}
                    <div className="hidden lg:block lg:sticky lg:top-6 lg:self-start">
                        <div className="bg-[#042C89] min-h-[250px] rounded-[28px] px-5 py-8 text-center text-white shadow-md">
                            <div className="w-14 h-14 rounded-full bg-[#FFDE14] flex items-center justify-center mx-auto mb-4">
                                <Star size={22} className="text-[#042C89]" strokeWidth={2} />
                            </div>
                            <p className="text-[20px] font-bold leading-tight">+100 points</p>
                            <p className="text-[13px] text-white/70 mt-1.5">for finishing this survey</p>
                            <p className="text-[13px] font-bold text-[#FFDE14] mt-4">You&apos;ll have 450 points</p>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default SurveyDetail;
