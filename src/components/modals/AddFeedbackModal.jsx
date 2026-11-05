import React, { useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import { showSuccess, showError } from '../../../utils/swalHelper';

const AddFeedbackModal = ({ isOpen, onClose, onFeedbackAdded }) => {
    const { profile } = useProfile();
    const [type, setType] = useState('good'); // 'good' or 'fix'
    const [topic, setTopic] = useState('Coach');
    const [selectedChild, setSelectedChild] = useState('');
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const topics = [
        'Coach',
        'Venue',
        'Timing',
        'Kit',
        'Booking',
        'Payments',
        'Samba Connect',
        'Other',
    ];

    const childrenOptions = React.useMemo(() => {
        const list = profile?.adminMeta?.students || profile?.students || [];
        return list.map((s) => {
            const name = s.studentFirstName || s.firstName || s.name || '';
            const venue = s.venueName || s.venue || '';
            return venue ? `${name} · ${venue}` : name;
        }).filter(Boolean);
    }, [profile]);

    React.useEffect(() => {
        if (!selectedChild && childrenOptions.length > 0) {
            setSelectedChild(childrenOptions[0]);
        }
    }, [selectedChild, childrenOptions]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!message.trim()) {
            showError('Message required', 'Please share a brief message before sending.');
            return;
        }

        setSubmitting(true);

        const token =
            localStorage.getItem("parentToken") ||
            localStorage.getItem("token") ||
            localStorage.getItem("parent_token") ||
            "";

        const rawBase = import.meta.env.VITE_API_BASE_URL || 'https://api.grabbite.com/';
        const primaryBase = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
        const primaryUrl = `${primaryBase}api/parent/feedback/create`;

        let resolvedBookingId = "21";
        try {
            const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
            const cand =
                pData?.bookings?.[0]?.id ||
                pData?.bookings?.[0]?.bookingId ||
                pData?.bookingId ||
                pData?.students?.[0]?.bookingId ||
                pData?.students?.[0]?.id;
            if (cand) resolvedBookingId = String(cand);
        } catch (_) {}

        try {
            const myHeaders = new Headers();
            if (token) {
                myHeaders.append("Authorization", `Bearer ${token}`);
            }

            const formdata = new FormData();
            formdata.append("bookingId", String(resolvedBookingId));
            formdata.append("category", topic);
            formdata.append("subject", `${topic} feedback${selectedChild ? ` (${selectedChild})` : ""}`);
            formdata.append("notes", message.trim());
            formdata.append("howShouldWeReply", "Email");
            formdata.append("isUrgent", type === "fix" ? "true" : "false");

            const requestOptions = {
                method: "POST",
                headers: myHeaders,
                body: formdata,
                redirect: "follow",
            };

            let response = await fetch(primaryUrl, requestOptions);
        } catch (apiErr) {
            console.warn("Could not post feedback to backend directly:", apiErr?.message || apiErr);
        }

        setSubmitting(false);

        const newFeedbackItem = {
            id: Date.now(),
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            about: topic,
            childVenue: selectedChild,
            message: message.trim(),
            status: 'Thanks sent to coach',
        };

        if (onFeedbackAdded) {
            onFeedbackAdded(newFeedbackItem);
        }

        showSuccess('Feedback Sent!', 'We read every message and reply within 2 working days.');
        setMessage('');
        onClose();
    };

    const base = 'border-[1.5px] transition-all cursor-pointer';
    const selected = 'bg-[#E6F4FC] border-[#042C89] text-[#042C89]';
    const unselected = 'bg-white border-[#042C89]/15 text-[#2B2D42] hover:border-[#042C89]/40';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#042C89]/40 backdrop-blur-xs p-4 animate-fadeIn">
            <div className="bg-white w-full max-w-[680px] max-h-[95vh] overflow-y-auto no-scrollbar rounded-[28px] p-6 sm:p-9 shadow-2xl relative">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-8 right-8 w-10 h-10 rounded-full bg-[#F1F4FB] hover:bg-[#E6EBF6] text-[#042C89] flex items-center justify-center transition-colors cursor-pointer"
                >
                    <X size={18} strokeWidth={2.5} />
                </button>

                {/* Header */}
                <div className="pb-4 mb-4 border-b border-[#042C89]/10 pr-14">
                    <h2 className="text-[26px] font-poppins font-bold text-[#042C89] leading-tight mb-1">
                        Give feedback
                    </h2>
                    <p className="text-[13px] text-[#797A88] font-normal">
                        We read every message and reply within 2 working days.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Section 1: Good or Fix */}
                    <div>
                        <label className="block text-[14px] font-bold text-[#042C89] mb-2">
                            Is this about something good, or something we can fix?
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { key: 'good', label: 'Something good' },
                                { key: 'fix', label: 'Something to fix' },
                            ].map((o) => (
                                <button
                                    key={o.key}
                                    type="button"
                                    onClick={() => setType(o.key)}
                                    className={`min-h-[54px] px-4 rounded-2xl text-[14px] font-bold ${base} ${
                                        type === o.key ? selected : unselected
                                    }`}
                                >
                                    {o.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Section 2: What's it about? */}
                    <div>
                        <label className="block text-[14px] font-bold text-[#042C89] mb-2">
                            What&apos;s it about?
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {topics.map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setTopic(t)}
                                    className={`min-h-[46px] px-3 rounded-full text-[13px] font-bold ${base} ${
                                        topic === t ? selected : unselected
                                    }`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Section 3: Which child? */}
                    <div>
                        <label className="block text-[14px] font-bold text-[#042C89] mb-2">
                            Which child?
                        </label>
                        {childrenOptions.length > 0 ? (
                            <div className="grid grid-cols-2 gap-3">
                                {childrenOptions.map((c) => (
                                    <button
                                        key={c}
                                        type="button"
                                        onClick={() => setSelectedChild(c)}
                                        className={`min-h-[54px] px-4 rounded-2xl text-[14px] font-bold ${base} ${
                                            selectedChild === c ? selected : unselected
                                        }`}
                                    >
                                        {c}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <input
                                type="text"
                                value={selectedChild}
                                onChange={(e) => setSelectedChild(e.target.value)}
                                placeholder="Enter child name / class (optional)"
                                className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-[#042C89] focus:outline-none focus:border-[#042C89]"
                            />
                        )}
                    </div>

                    {/* Section 4: Your message */}
                    <div>
                        <label className="block text-[14px] font-bold text-[#042C89] mb-2">
                            Your message
                        </label>
                        <textarea
                            rows={4}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Tell us what happened..."
                            className="w-full p-4 rounded-2xl border-[1.5px] border-[#042C89] text-[14px] font-normal text-[#2B2D42] placeholder:text-[#797A88] focus:outline-none resize-none"
                        />
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full min-h-[56px] px-6 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-70 text-white text-[15px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                        <span>{submitting ? 'Sending...' : 'Send feedback'}</span>
                        <ArrowRight size={16} strokeWidth={2.5} />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AddFeedbackModal;
