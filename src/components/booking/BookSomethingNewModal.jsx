import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Sparkles,
  Clock,
  Award,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  PhoneCall,
  MessageCircle,
} from 'lucide-react';

const BookSomethingNewModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleOptionSelect = (path) => {
    onClose?.();
    navigate(path);
  };

  const bookingOptions = [
    {
      id: 'free-trial',
      title: 'Book a Free Trial',
      tagline: 'FREE · ZERO COMMITMENT',
      taglineColor: 'bg-[#E7FAF2] text-[#067A4B] border-[#0DD180]/30',
      description:
        'Try Samba with no strings attached! Pick your nearest venue, choose a convenient date, and let your child experience our Brazilian-inspired session.',
      icon: Sparkles,
      iconBg: 'bg-[#0DD180] text-white',
      badgeBg: 'bg-[#0DD180]/15',
      buttonText: 'Book Free Trial',
      buttonBg: 'bg-[#0DD180] hover:bg-[#00be78] text-[#042C89]',
      path: '/book-free-trial',
      perks: ['100% Free session', 'No payment card needed', 'Instant confirmation'],
    },
    {
      id: 'waiting-list',
      title: 'Join the Waiting List',
      tagline: 'POPULAR CLASSES · PRIORITY QUEUE',
      taglineColor: 'bg-[#E6F4FB] text-[#0070B8] border-[#00A3E0]/30',
      description:
        'Class at full capacity? Secure a spot on our priority waiting list. We will text and email you immediately as soon as a new place opens up.',
      icon: Clock,
      iconBg: 'bg-[#00A3E0] text-white',
      badgeBg: 'bg-[#00A3E0]/15',
      buttonText: 'Join Waiting List',
      buttonBg: 'bg-[#002B9A] hover:bg-[#031d68] text-white',
      path: '/waiting-list',
      perks: ['Free to join, leave anytime', 'SMS & email alert within 3 hrs', 'Priority enrolment'],
    },
    {
      id: 'membership',
      title: 'Book a Membership',
      tagline: 'GUARANTEED SPOT + COMPLETE KIT',
      taglineColor: 'bg-[#FFF9DB] text-[#8C6D00] border-[#FFDE14]/60',
      description:
        'Ready to join the Samba family? Pick your preferred weekly class, lock in your membership, and receive the official Nike kit and Skills Tracker.',
      icon: Award,
      iconBg: 'bg-[#FFDE14] text-[#042C89]',
      badgeBg: 'bg-[#FFDE14]/20',
      buttonText: 'Book Membership',
      buttonBg: 'bg-[#042C89] hover:bg-[#001f70] text-white',
      path: '/book-membership',
      perks: ['Guaranteed weekly spot', 'Official uniform & skills tracker', 'Track progress every week'],
    },
  ];

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-5 bg-black/55 backdrop-blur-xs animate-fadeIn">
      {/* Backdrop click */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Card */}
      <div className="relative bg-white rounded-[24px] sm:rounded-[32px] p-5 sm:p-8 max-w-[860px] w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-100 z-10 animate-scaleIn">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#042C89]/10 text-[#042C89] text-[11px] font-bold uppercase tracking-wider mb-2">
              <span className="w-2 h-2 rounded-full bg-[#0DD180]" />
              Samba Connect Booking
            </div>
            <h2 className="text-[28px] sm:text-[34px] font-bold recline text-[#042C89] leading-tight">
              Book something{' '}
              <span className="relative inline-block gasoek text-[#0DD180]">
                new.
                <img
                  src="/Samba-connect-images/swoosh-underline-yellow.png"
                  className="absolute left-0 right-0 -bottom-1 sm:-bottom-1.5 w-full h-2 sm:h-3 object-fill pointer-events-none"
                  alt=""
                />
              </span>
            </h2>
            <p className="text-[#797A88] text-[14px] sm:text-[15px] font-medium mt-1">
              Select how you would like to book your child's next football adventure.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 flex items-center justify-center transition-all cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* 3 Option Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mt-6">
          {bookingOptions.map((opt) => {
            const Icon = opt.icon;
            return (
              <div
                key={opt.id}
                onClick={() => handleOptionSelect(opt.path)}
                className="group relative bg-[#FBFDFF] hover:bg-white rounded-[20px] sm:rounded-[24px] border border-[#E2E8F0] hover:border-[#002B9A]/30 hover:shadow-lg transition-all duration-200 p-5 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  {/* Top Bar with Icon & Tagline */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div
                      className={`w-11 h-11 rounded-2xl ${opt.iconBg} flex items-center justify-center shadow-xs transition-transform group-hover:scale-105`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-[10px] sm:text-[11px] font-bold px-2.5 py-1 rounded-full border ${opt.taglineColor}`}
                    >
                      {opt.tagline}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-[19px] sm:text-[20px] font-bold text-[#042C89] leading-snug mb-2 group-hover:text-[#002B9A] transition-colors">
                    {opt.title}
                  </h3>

                  {/* Description */}
                  <p className="text-[13px] text-[#555A6B] leading-relaxed mb-4">
                    {opt.description}
                  </p>

                  {/* Perks list */}
                  <div className="space-y-1.5 mb-5 pt-3 border-t border-slate-100">
                    {opt.perks.map((perk, i) => (
                      <div key={i} className="flex items-center gap-2 text-[12px] text-[#33384B] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0DD180] shrink-0 stroke-[2.5]" />
                        <span>{perk}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom CTA Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOptionSelect(opt.path);
                  }}
                  className={`w-full py-3 px-4 rounded-full font-bold text-[13px] sm:text-[14px] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.98] ${opt.buttonBg}`}
                >
                  <span>{opt.buttonText}</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5] transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer Support Banner */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center gap-2 text-[13px] text-[#797A88]">
            <ShieldCheck className="w-4 h-4 text-[#0DD180] shrink-0" />
            <span>Need advice or have questions about a venue?</span>
          </div>

          <div className="flex items-center gap-4 text-[13px]">
            <a
              href="tel:02072052723"
              className="inline-flex items-center gap-1.5 font-bold text-[#042C89] hover:text-[#002B9A] transition"
            >
              <PhoneCall className="w-3.5 h-3.5 text-[#00A3E0]" />
              <span>020 7205 2723</span>
            </a>
            <span className="text-slate-300">|</span>
            <a
              href="https://wa.me/442072052723"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-bold text-[#067A4B] hover:text-emerald-700 transition"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#0DD180]" />
              <span>WhatsApp Chat</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookSomethingNewModal;
