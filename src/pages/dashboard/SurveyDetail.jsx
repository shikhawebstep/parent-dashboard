import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ArrowRight, Star } from 'lucide-react';
import { showSuccess } from '../../../utils/swalHelper';
import { useSavedStudents } from '../../components/booking/SavedChildrenSelector';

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
    const navigate = useNavigate();
    const savedStudents = useSavedStudents();
    const childName = (savedStudents?.[0]?.firstName || savedStudents?.[0]?.studentFirstName || '').trim();

    const questions = [
        { key: 'q1', title: `How much is ${childName || 'your child'} enjoying classes?`, options: ['Not much', "It's OK", 'Enjoys it', 'Loves it'] },
        { key: 'q2', title: 'How would you rate their coach?', options: ['Poor', 'OK', 'Good', 'Excellent'] },
        { key: 'q3', title: 'How easy is Samba Connect to use?', options: ['Hard', 'OK', 'Easy', 'Very easy'] },
    ];

    const [answers, setAnswers] = useState({
        q1: '',
        q2: '',
        q3: '',
        q4: null,
    });
    const [shareReview, setShareReview] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmitting(true);
        setTimeout(() => {
            setSubmitting(false);
            showSuccess(
                'Survey Completed!',
                `Thank you! You've earned 100 points${shareReview ? ' (and 100 more when your review is posted)' : ''}!`
            );
            navigate('/surveys');
        }, 600);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-14 space-y-6 animate-fadeIn">
            {/* Header */}
            <div>
                <h1 className="text-[30px] sm:text-[34px] font-recline font-bold text-[#042C89] leading-tight">
                    {childName ? `${childName}'s` : "First"}<br />
                    <span className="highlight-line text-[38px] sm:text-[42px] font-gasoek font-normal text-[#00D084]">
                        month review.
                    </span>
                </h1>
                <p className="text-[16px] text-[#797A88] font-bold mt-4">
                    4 questions · about 2 minutes · earn 100 points
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-10 items-start">
                    {/* LEFT: stepper + questions + review + actions */}
                    <div className="space-y-5 min-w-0">
                        <div className="relative pl-9 sm:pl-11 space-y-3">
                            {questions.map((q, i) => (
                                <div key={q.key} className="relative">
                                    {/* Connector: from this dot's center to the next dot's center */}
                                    <div
                                        className={`absolute left-[-23px] sm:left-[-31px] top-[38px] bottom-[-50px] w-0.5 ${
                                            i < questions.length - 1 ? 'bg-[#00D084]' : 'bg-[#042C89]/15'
                                        }`}
                                    />
                                    <StepDot done>
                                        <Check size={14} strokeWidth={3} />
                                    </StepDot>
                                    <div className={cardClass}>
                                        <QuestionLabel n={i + 1} />
                                        <h3 className="text-[18px] font-bold text-[#042C89] mb-4 leading-snug">{q.title}</h3>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                            {q.options.map((opt) => (
                                                <button
                                                    key={opt}
                                                    type="button"
                                                    onClick={() => setAnswers((prev) => ({ ...prev, [q.key]: opt }))}
                                                    className={`min-h-[62px] px-3 rounded-[22px] text-[15px] font-bold ${base} ${
                                                        answers[q.key] === opt ? selected : unselected
                                                    }`}
                                                >
                                                    {opt}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {/* QUESTION 4 */}
                            <div className="relative">
                                <StepDot>4</StepDot>
                                <div className={cardClass}>
                                    <QuestionLabel n={4} color="text-[#00A6E3]" />
                                    <h3 className="text-[18px] font-bold text-[#042C89] mb-4 leading-snug">
                                        How likely are you to recommend Samba to a friend?
                                    </h3>
                                    <div className="flex flex-wrap items-center gap-3">
                                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                                            <button
                                                key={num}
                                                type="button"
                                                onClick={() => setAnswers((prev) => ({ ...prev, q4: num }))}
                                                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl text-[14px] font-bold flex items-center justify-center ${base} ${
                                                    answers.q4 === num ? selected : unselected
                                                }`}
                                            >
                                                {num}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Google · Trustpilot Box */}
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

                        {/* Actions */}
                        <div className="flex items-center justify-center gap-3 pt-1">
                            <button
                                type="button"
                                onClick={() => navigate('/surveys')}
                                className="min-w-[150px] min-h-[46px] px-6 rounded-full bg-white border-[1.5px] border-[#042C89] hover:bg-[#F6F8FC] text-[#042C89] text-[13px] font-bold transition-all cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="min-w-[150px] min-h-[46px] inline-flex items-center justify-center gap-2 px-8 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-70 text-white text-[13px] font-bold transition-all cursor-pointer"
                            >
                                <span>{submitting ? 'Submitting...' : 'Submit'}</span>
                                <ArrowRight size={15} strokeWidth={2.5} />
                            </button>
                        </div>
                    </div>

                    {/* RIGHT: points card */}
                    <div className="lg:sticky lg:top-6 lg:self-start">
                        <div className="bg-[#042C89] rounded-2xl px-5 py-8 text-center text-white">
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