import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ICON_BASE = '/Samba-connect-images';
const ICON_EXT = 'png';
const icon = (name) => `${ICON_BASE}/${name}.${ICON_EXT}`;

const Skills = () => {
  const navigate = useNavigate();
  const [selectedChild, setSelectedChild] = useState('Leo');
  const [selectedLevel, setSelectedLevel] = useState('Beginners');

  const skillsList = [
    {
      id: 1,
      badge: 'SKILL OF THE DAY · 1',
      title: 'The Pedalada',
      displayTitle: ['The', 'Pedalada.'],
      subtitle: 'Play like ...',
      videos: '1 video · 3 mins',
      status: 'Complete',
      statusColor: 'green',
      progress: 100,
      actionText: 'Watch again',
      icon: 'icon-soccer-ball-navy',
      base: '#FFDE14',
      shape: '#7AD74F',
    },
    {
      id: 2,
      badge: 'SKILL OF THE DAY · 2',
      title: 'The Elástico',
      displayTitle: ['The', 'Elástico.'],
      subtitle: 'Play like ...',
      videos: '1 video · 4 mins',
      status: 'In progress',
      statusColor: 'amber',
      progress: 50,
      actionText: 'Continue',
      icon: 'icon-soccer-boot-navy',
      base: '#00D084',
      shape: '#92D845',
    },
    {
      id: 3,
      badge: 'SKILL OF THE DAY · 3',
      title: 'The Drag-back',
      displayTitle: ['The', 'Drag-back.'],
      subtitle: 'Play like ...',
      videos: '1 video · 3 mins',
      status: 'In progress',
      statusColor: 'amber',
      progress: 20,
      actionText: 'Continue',
      icon: 'icon-player-running-navy',
      base: '#FFDE14',
      shape: '#7AD74F',
    },
    {
      id: 4,
      badge: 'SKILL OF THE DAY · 4',
      title: 'The Step-over',
      displayTitle: ['The', 'Step-over.'],
      subtitle: 'Play like ...',
      videos: '1 video · 4 mins',
      status: 'Not started',
      statusColor: 'grey',
      progress: 0,
      actionText: 'Start',
      icon: 'icon-star-outline-navy',
      base: '#00D084',
      shape: '#92D845',
    },
    {
      id: 5,
      badge: 'SKILL OF THE DAY · 5',
      title: 'The Lambreta',
      displayTitle: ['The', 'Lambreta.'],
      subtitle: 'Play like ...',
      videos: '1 video · 5 mins',
      status: 'Not started',
      statusColor: 'grey',
      progress: 0,
      actionText: 'Start',
      icon: 'icon-sun-outline-navy',
      base: '#FFDE14',
      shape: '#7AD74F',
    },
    {
      id: 6,
      badge: 'SKILL OF THE DAY · 6',
      title: 'The Sombrero',
      displayTitle: ['The', 'Sombrero.'],
      subtitle: 'Play like ...',
      videos: '1 video · 5 mins',
      status: 'Not started',
      statusColor: 'grey',
      progress: 0,
      actionText: 'Start',
      icon: 'icon-trophy-outline-navy',
      base: '#00D084',
      shape: '#92D845',
    },
  ];

  const statusStyles = {
    green: { text: 'text-[#08784A]', bg: 'bg-[#E8FAF2]', dot: 'bg-[#00D084]' },
    amber: { text: 'text-[#B45309]', bg: 'bg-[#FEF5E7]', dot: 'bg-[#F59E0B]' },
    grey: { text: 'text-[#797A88]', bg: 'bg-[#F1F3F9]', dot: 'bg-[#797A88]' },
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-recline font-bold text-[#042C89] leading-tight">
          Leo&rsquo;s
        </h1>
        <div className="highlight-line text-[32px] sm:text-[40px] font-gasoek font-normal text-[#00D084] leading-none block mt-0.5">
          skills tracker.
        </div>
      </div>

      {/* Filters: Child & Level */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Child Selector */}
        <div className="flex items-center gap-2">
          {[
            { name: 'Leo', color: 'bg-[#00A6E3]' },
            { name: 'Mia', color: 'bg-[#00D084]' },
          ].map((child) => (
            <button
              key={child.name}
              onClick={() => setSelectedChild(child.name)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                selectedChild === child.name
                  ? 'bg-[#042C89] text-white shadow-xs'
                  : 'bg-white text-[#042C89] border border-[#D9DEEF] hover:border-[#042C89]/30 shadow-2xs'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full ${child.color} text-white text-[11px] flex items-center justify-center font-bold`}
              >
                {child.name[0]}
              </span>
              <span>{child.name}</span>
            </button>
          ))}
        </div>

        {/* Level Selector (segmented) */}
        <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#D9DEEF] shadow-2xs self-start sm:self-auto">
          {['Beginners', 'Intermediate', 'Advanced'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                selectedLevel === lvl
                  ? 'bg-[#042C89] text-white shadow-xs'
                  : 'text-[#042C89] hover:bg-[#042C89]/5'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Card */}
      <div className="rounded-3xl bg-[#E8FAF2] border border-[#C2EED9] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#00D084] flex items-center justify-center shrink-0 shadow-2xs">
            <svg
              className="w-6 h-6 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.45 1-1 1H8c-.55 0-1 .45-1 1v1h10v-1c0-.55-.45-1-1-1h-1c-.55 0-1-.45-1-1v-2.34" />
              <path d="M6 4h12v6a6 6 0 0 1-12 0V4Z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#042C89] mb-0.5">
              Leo has learned 4 of 12 Beginners skills
            </h3>
            <p className="text-xs sm:text-[13px] text-[#08784A] font-medium">
              One skill of the day, every session. Practise it at home here.
            </p>
          </div>
        </div>

        <div className="w-full sm:w-64 lg:w-72 shrink-0">
          <div className="w-full h-2 sm:h-2.5 bg-[#E5EBF5] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#00D084] rounded-full transition-all"
              style={{ width: '33%' }}
            />
          </div>
          <span className="text-[12px] font-bold text-[#042C89] mt-1.5 block text-right">
            33%
          </span>
        </div>
      </div>

      {/* Skill Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {skillsList.map((skill) => {
          const st = statusStyles[skill.statusColor];
          return (
            <div
              key={skill.id}
              className="bg-white rounded-3xl border border-[#D9DEEF] shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-4 flex flex-col gap-3.5 hover:shadow-md transition-all"
            >
              {/* Header graphic */}
              <div
                className="relative h-32 sm:h-36 rounded-2xl overflow-hidden"
                style={{ backgroundColor: skill.base }}
              >
                {/* Curved right shape */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 300 130"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M165 0 C 125 45, 145 90, 185 130 L300 130 L300 0 Z"
                    fill={skill.shape}
                  />
                </svg>

                {/* Badge */}
                <span className="absolute top-3 left-3 z-10 inline-block px-2.5 py-1 rounded-full bg-[#042C89] text-white text-[9px] font-bold tracking-wider uppercase">
                  {skill.badge}
                </span>

                {/* Title with navy vertical bar */}
                <div className="absolute left-3.5 bottom-3.5 z-10 flex items-stretch gap-2">
                  <div className="w-[3px] rounded-full bg-[#042C89]" />
                  <div className="text-[#042C89] font-recline font-bold text-[19px] sm:text-[21px] leading-tight">
                    <span className="block">{skill.displayTitle ? skill.displayTitle[0] : 'The'}</span>
                    <span className="block">{skill.displayTitle ? skill.displayTitle[1] : skill.title}</span>
                  </div>
                </div>

                {/* White circle icon */}
                {skill.icon && (
                  <div className="absolute right-3.5 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full bg-white flex items-center justify-center shadow-xs">
                    <img
                      src={icon(skill.icon)}
                      alt=""
                      className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
                    />
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="px-1 space-y-2.5 sm:space-y-3">
                <h4 className="text-[16px] sm:text-[17px] font-bold text-[#042C89]">
                  {skill.title}
                </h4>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B4690E]">
                  <svg
                    className="w-3.5 h-3.5 text-[#B4690E] shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    viewBox="0 0 24 24"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                  <span>{skill.subtitle}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-[#042C89] font-bold pt-0.5">
                  <span className="flex items-center gap-1.5">
                    <img
                      src={icon('icon-clock-time-cyan')}
                      alt=""
                      className="w-3.5 h-3.5 object-contain"
                    />
                    <span>{skill.videos}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${st.bg} ${st.text}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                    <span>{skill.status}</span>
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1.5 sm:h-2 bg-[#E8EDF5] rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full rounded-full transition-all ${
                      skill.progress === 100
                        ? 'bg-[#00D084]'
                        : 'bg-[#FFDE14]'
                    }`}
                    style={{ width: `${skill.progress}%` }}
                  />
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[11px] font-medium text-[#797A88]">
                    {skill.progress}% complete
                  </span>
                  <button
                    onClick={() => navigate(`/skills/${skill.id}`)}
                    className="text-xs sm:text-[13px] font-bold text-[#00A6E3] hover:text-[#042C89] transition cursor-pointer"
                  >
                    {skill.actionText}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Skills;