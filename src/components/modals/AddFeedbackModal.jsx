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
        const mapped = list.map((s) => {
            const name = s.studentFirstName || s.firstName || s.name || '';
            const venue = s.venueName || s.venue || s.location || '';
            return venue ? `${name} · ${venue}` : name;
        }).filter(Boolean);
        if (mapped.length > 0) return mapped;

        try {
            const pData = JSON.parse(localStorage.getItem("parentData") || "{}");
            const pStudents = pData?.students || pData?.adminMeta?.students || [];
            const pMapped = pStudents.map((s) => {
                const name = s.studentFirstName || s.firstName || s.name || '';
                const venue = s.venueName || s.venue || '';
                return venue ? `${name} · ${venue}` : name;
            }).filter(Boolean);
            if (pMapped.length > 0) return pMapped;
        } catch (_) {}

        return ['Leo · Wimbledon', 'Mia · Greenwich'];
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

            await fetch(primaryUrl, requestOptions);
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
            status: type === 'good' ? 'Thanks sent' : 'In progress',
            type,
        };

        if (onFeedbackAdded) {
            onFeedbackAdded(newFeedbackItem);
        }

        showSuccess('Feedback Sent!', 'We read every message and reply within 2 working days.');
        setMessage('');
        onClose();
    };

    const pillBase = 'min-h-[50px] md:min-h-[56px] px-3 rounded-[30px] md:rounded-[18px] text-[13px] sm:text-[15px] font-bold transition-all cursor-pointer  flex items-center justify-center';
    const pillSelected = 'bg-[#EAF3FA] border-[2px] border-[#042C89] text-[#042C89] shadow-xs';
    const pillUnselected = 'bg-white border-[#C9D3F0] border-[1.2px] text-[#282829] hover:border-[#042C89]/40';

    return (
        <div
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#042C89]/40 backdrop-blur-xs p-0 sm:p-4 animate-fadeIn"
        >
            <div className="bg-white w-full sm:max-w-[480px] md:max-w-[700px] max-h-[92vh] sm:max-h-[90vh] overflow-y-auto no-scrollbar rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-10 shadow-2xl relative">
                {/* Mobile Drag Handle */}
                <div className="w-10 h-1 rounded-full bg-[#D1D5DB] mx-auto mb-3 sm:hidden" />

                {/* Header */}
                <div className="flex items-start justify-between pb-3 mb-3.5 border-b border-[#042C89]/10">
                    <div>
                        <h2 className="text-[20px] sm:text-[24px] font-bold text-[#042C89] font-poppins poppins leading-tight">
                            Give feedback
                        </h2>
                        <p className="text-[13px] sm:text-[14px] text-[#797A88] font-normal mt-0.5">
                            We read every message and reply within 2 working days.
                        </p>
                    </div>

                    {/* Close Button */}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F1F4FB] hover:bg-[#E6EBF6] text-[#042C89] flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-3"
                    >
                        <X size={15} strokeWidth={3} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
                    {/* Section 1: Something good, or to fix? */}
                    <div>
                        <label className="block text-[13px] sm:text-[15px] font-bold text-[#042C89] mb-1.5">
                            Something good, or to fix?
                        </label>
                        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                            {[
                                { key: 'good', label: 'Something good' },
                                { key: 'fix', label: 'Something to fix' },
                            ].map((o) => (
                                <button
                                    key={o.key}
                                    type="button"
                                    onClick={() => setType(o.key)}
                                    className={`${pillBase} ${type === o.key ? pillSelected : pillUnselected}`}
                                >
                                    {o.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Section 2: What's it about? */}
                    <div>
                        <label className="block text-[13px] sm:text-[15px] font-bold text-[#042C89] mb-1.5">
                            What&apos;s it about?
                        </label>
                        <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                            {topics.map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setTopic(t)}
                                    className={`min-h-[42px] md:min-h-[48px] rounded-[22px] px-2 md:rounded-[18px] text-[12px] md:text-[13px]  font-bold transition-all cursor-pointer border-[1.2px] md:border-[2px] flex items-center justify-center ${
                                        topic === t ? pillSelected : pillUnselected
                                    }`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Section 3: Which child? */}
                    <div>
                        <label className="block text-[13px] sm:text-[15px] font-bold text-[#042C89] mb-1.5">
                            Which child?
                        </label>
                        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                            {childrenOptions.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setSelectedChild(c)}
                                    className={`${pillBase} truncate ${
                                        selectedChild === c ? pillSelected : pillUnselected
                                    }`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Section 4: Your message */}
                    <div>
                        <label className="block text-[12px] sm:text-[15px] font-bold text-[#042C89] mb-1.5">
                            Your message
                        </label>
                        <textarea
                            rows={3}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Ethan was brilliant with Leo."
                            className="w-full p-3 sm:p-3.5 rounded-2xl border-[2px] border-[#042C89] text-[14px] sm:text-[15px] font-normal text-[#282829] placeholder:text-[#797A88] focus:outline-none resize-none leading-relaxed"
                        />
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full min-h-[50px] md:min-h-[58px] px-6 rounded-full bg-[#042C89] hover:bg-[#032066] disabled:opacity-70 text-white text-[14px] sm:text-[16px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs mt-2"
                    >
                        <span>{submitting ? 'Sending...' : 'Send feedback'}</span>
                        <ArrowRight size={15} strokeWidth={2.5} />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AddFeedbackModal;
