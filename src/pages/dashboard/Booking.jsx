import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Clock,
  Award,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  PhoneCall,
  MessageCircle,
} from 'lucide-react';
import BookSomethingNewModal from '../../components/booking/BookSomethingNewModal';

export default function Booking() {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);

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
      buttonText: 'Book Free Trial',
      buttonBg: 'bg-[#0DD180] hover:bg-[#00be78] text-[#042C89]',
      path: '/book-free-trial',
      perks: [
        '100% Free session for your child',
        'No payment details required upfront',
        'Instant confirmation & venue directions',
        'Meet the FA-qualified coaches',
      ],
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
      buttonText: 'Join Waiting List',
      buttonBg: 'bg-[#002B9A] hover:bg-[#031d68] text-white',
      path: '/waiting-list',
      perks: [
        'Free to join, leave at any time',
        'SMS & email alert with 3-hr window',
        'Priority queue placement for age groups',
        'Nearby alternate venue recommendations',
      ],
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
      buttonText: 'Book Membership',
      buttonBg: 'bg-[#042C89] hover:bg-[#001f70] text-white',
      path: '/book-membership',
      perks: [
        'Guaranteed weekly training spot',
        'Official Nike uniform & Samba skills ball',
        'Physical & digital Skills Tracker',
        'Direct progress feedback from head coach',
      ],
    },
  ];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner / Heading */}
      <div className="bg-[#002B9A] rounded-[24px] p-6 sm:p-8 text-white relative overflow-hidden shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="inline-flex items-center gap-2 text-white/80 hover:text-white text-[13px] font-semibold mb-3 transition cursor-pointer"
            >
              <ArrowLeft size={16} />
              <span>Back to My Bookings</span>
            </button>

            <h1 className="text-[30px] sm:text-[40px] font-bold recline leading-tight">
              Book something{' '}
              <span className="relative inline-block gasoek text-[#0DD180]">
                new.
                <img
                  src="/Samba-connect-images/swoosh-underline-yellow.png"
                  className="absolute left-0 right-0 -bottom-1 sm:-bottom-1.5 w-full h-2 sm:h-3 object-fill pointer-events-none"
                  alt=""
                />
              </span>
            </h1>
            <p className="text-white/80 text-[14px] sm:text-[16px] max-w-[620px] mt-2 font-medium">
              Choose your booking journey below to register a new child, secure a weekly class, or join the priority waiting list.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="self-start md:self-auto h-[48px] px-6 rounded-full bg-[#0DD180] hover:bg-[#00be78] text-[#042C89] font-bold text-[14px] flex items-center gap-2 shadow-xs transition cursor-pointer shrink-0"
          >
            <Sparkles size={18} />
            <span>Open Quick Chooser</span>
          </button>
        </div>
      </div>

      {/* 3 Booking Option Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {bookingOptions.map((opt) => {
          const Icon = opt.icon;
          return (
            <div
              key={opt.id}
              onClick={() => navigate(opt.path)}
              className="group bg-white rounded-[24px] border border-[#E2E8F0] hover:border-[#002B9A]/30 hover:shadow-xl transition-all duration-200 p-6 sm:p-7 flex flex-col justify-between cursor-pointer"
            >
              <div>
                {/* Header Badge & Icon */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div
                    className={`w-12 h-12 rounded-2xl ${opt.iconBg} flex items-center justify-center shadow-xs transition-transform group-hover:scale-105`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span
                    className={`text-[11px] font-bold px-3 py-1 rounded-full border ${opt.taglineColor}`}
                  >
                    {opt.tagline}
                  </span>
                </div>

                {/* Title */}
                <h2 className="text-[22px] sm:text-[24px] font-bold text-[#042C89] leading-snug mb-3 group-hover:text-[#002B9A] transition-colors">
                  {opt.title}
                </h2>

                {/* Description */}
                <p className="text-[14px] text-[#555A6B] leading-relaxed mb-5">
                  {opt.description}
                </p>

                {/* Perks */}
                <div className="space-y-2.5 mb-6 pt-4 border-t border-slate-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#797A88]">
                    What's included
                  </p>
                  {opt.perks.map((perk, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-[13px] text-[#33384B] font-medium">
                      <CheckCircle2 className="w-4 h-4 text-[#0DD180] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>{perk}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(opt.path);
                }}
                className={`w-full py-3.5 px-6 rounded-full font-bold text-[14px] flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer active:scale-[0.98] ${opt.buttonBg}`}
              >
                <span>{opt.buttonText}</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5] transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Support Strip */}
      <div className="bg-white rounded-[20px] p-5 border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#0DD180]/15 text-[#042C89] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-[15px] font-bold text-[#042C89]">Have a question before booking?</h3>
            <p className="text-[13px] text-[#797A88]">Our friendly support team is ready to help you choose the right class.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <a
            href="tel:02072052723"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 text-[#042C89] font-bold text-[13px] hover:border-[#002B9A] transition"
          >
            <PhoneCall size={15} className="text-[#00A3E0]" />
            <span>020 7205 2723</span>
          </a>
          <a
            href="https://wa.me/442072052723"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E7FAF2] text-[#067A4B] font-bold text-[13px] hover:bg-[#d8f6e8] transition"
          >
            <MessageCircle size={15} className="text-[#0DD180]" />
            <span>WhatsApp Us</span>
          </a>
        </div>
      </div>

      {/* Quick Chooser Modal */}
      <BookSomethingNewModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
