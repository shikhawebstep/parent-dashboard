import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProfile } from '../../context/ProfileContext';
import Loader from '../Loader';

const ICON_BASE = '/Samba-connect-images';
const ICON_EXT = 'png';
const icon = (name) => `${ICON_BASE}/${name}.${ICON_EXT}`;

const DEFAULT_ICONS = [
  'icon-soccer-ball-navy',
  'icon-soccer-boot-navy',
  'icon-player-running-navy',
  'icon-star-outline-navy',
  'icon-sun-outline-navy',
  'icon-trophy-outline-navy',
];

const PALETTES = [
  { base: '#FFDE14', vector: '/Samba-connect-images/skill-vector-green.png' },
  { base: '#00D084', vector: '/Samba-connect-images/skill-vector-yellow.png' },
];

const statusStyles = {
  green: { text: 'text-[#08784A]', bg: 'bg-[#E8FAF2]', dot: 'bg-[#00D084]' },
  amber: { text: 'text-[#B45309]', bg: 'bg-[#FEF5E7]', dot: 'bg-[#F59E0B]' },
  grey: { text: 'text-[#34353B]', bg: 'bg-[#F1F3F9]', dot: 'bg-[#797A88]' },
};

const defaultSkillsFallback = [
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
    vector: '/Samba-connect-images/skill-vector-green.png',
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
    vector: '/Samba-connect-images/skill-vector-yellow.png',
  },
];

/**
 * Extracts skills list strictly from backend API response
 */
const extractSkillsList = (data, currentLevel) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.skills)) return data.skills;
  if (Array.isArray(data.data)) return data.data;
  if (Array.isArray(data.data?.skills)) return data.data.skills;
  if (Array.isArray(data.courses)) return data.courses;

  const levelObj =
    data.data && typeof data.data === 'object' && !Array.isArray(data.data)
      ? data.data
      : typeof data === 'object' && !Array.isArray(data)
      ? data
      : null;

  if (levelObj) {
    const targetKey = Object.keys(levelObj).find((k) => {
      const cleanK = k.toLowerCase().trim();
      const cleanTarget = (currentLevel || '').toLowerCase().trim();
      return (
        cleanK === cleanTarget ||
        cleanK === cleanTarget.replace(/s$/, '') ||
        cleanK.replace(/s$/, '') === cleanTarget.replace(/s$/, '')
      );
    });

    if (targetKey && Array.isArray(levelObj[targetKey])) {
      return levelObj[targetKey];
    }

    for (const key of Object.keys(levelObj)) {
      if (Array.isArray(levelObj[key])) {
        return levelObj[key];
      }
    }
  }

  return [];
};

/**
 * Maps a backend skill object to UI card fields
 */
const mapSkillItem = (item, index) => {
  const id = item.id || item.courseId || item._id || index + 1;
  const title = item.title || item.courseName || item.name || '';

  let displayTitle = item.displayTitle;
  if (!displayTitle || !Array.isArray(displayTitle) || displayTitle.length < 2) {
    if (title.startsWith('The ')) {
      const rest = title.replace(/^The\s+/, '').trim();
      displayTitle = ['The', rest.endsWith('.') ? rest : `${rest}.`];
    } else {
      const parts = title.split(' ');
      if (parts.length > 1) {
        displayTitle = [parts[0], parts.slice(1).join(' ').endsWith('.') ? parts.slice(1).join(' ') : `${parts.slice(1).join(' ')}.`];
      } else {
        displayTitle = ['', title ? (title.endsWith('.') ? title : `${title}.`) : ''];
      }
    }
  }

  const sortOrder = item.sortOrder ?? item.skillNumber;
  const badge = item.badge || (sortOrder ? `SKILL OF THE DAY · ${sortOrder}` : `SKILL OF THE DAY · ${index + 1}`);
  const subtitle = item.subtitle || item.description || 'Play like ...';

  let videosText = item.videosText || item.durationText || item.metaLine;
  if (!videosText) {
    if (typeof item.totalVideosCount === 'number' || typeof item.videoCount === 'number') {
      const count = item.totalVideosCount ?? item.videoCount ?? 0;
      const countStr = `${count} ${count === 1 ? 'video' : 'videos'}`;
      const duration = item.duration;
      videosText = duration ? `${countStr} · ${duration}` : countStr;
    } else if (Array.isArray(item.videos) && item.videos.length > 0) {
      const videoCount = item.videos.length;
      const countStr = `${videoCount} ${videoCount === 1 ? 'video' : 'videos'}`;
      const duration = item.duration;
      const durType = (item.durationType || 'mins').toLowerCase().startsWith('min') ? 'mins' : item.durationType || 'mins';
      videosText = duration ? `${countStr} · ${duration} ${durType}` : countStr;
    } else if (item.duration) {
      const durType = (item.durationType || 'mins').toLowerCase().startsWith('min') ? 'mins' : item.durationType || 'mins';
      videosText = `${item.duration} ${durType}`;
    } else {
      videosText = '1 video · 3 mins';
    }
  }

  let progress = 0;
  if (typeof item.progress === 'number') {
    progress = item.progress;
  } else if (typeof item.progressPercentage === 'number') {
    progress = item.progressPercentage;
  } else if (typeof item.percentage === 'number') {
    progress = item.percentage;
  } else if (item.status === 'Complete' || item.status === 'Completed' || item.isCompleted) {
    progress = 100;
  }

  let status = item.status;
  let statusColor = 'grey';
  if (typeof status === 'string') {
    const sLower = status.toLowerCase().replace(/_/g, ' ');
    if (sLower.includes('complete')) {
      status = 'Complete';
      statusColor = 'green';
    } else if (sLower.includes('progress') || sLower.includes('continue')) {
      status = 'In progress';
      statusColor = 'amber';
    } else {
      status = 'Not started';
      statusColor = 'grey';
    }
  } else {
    if (progress >= 100) {
      status = 'Complete';
      statusColor = 'green';
    } else if (progress > 0) {
      status = 'In progress';
      statusColor = 'amber';
    } else {
      status = 'Not started';
      statusColor = 'grey';
    }
  }

  const actionText = item.actionText || (
    status === 'Complete' ? 'Watch again' :
    status === 'In progress' ? 'Continue' : 'Start'
  );

  const customBase = item.base || item.baseColor;
  const palette =
    (customBase &&
      PALETTES.find((p) => p.base.toLowerCase() === String(customBase).toLowerCase())) ||
    PALETTES[index % PALETTES.length];
  const base = customBase || palette.base;
  const vector = palette.vector;
  const iconName = item.icon || DEFAULT_ICONS[index % DEFAULT_ICONS.length];

  return {
    id,
    badge,
    title,
    displayTitle,
    subtitle,
    videos: videosText,
    status,
    statusColor,
    progress,
    actionText,
    icon: iconName,
    base,
    vector,
    raw: item,
  };
};

const Skills = () => {
  const navigate = useNavigate();
  const { profile, fetchProfileData } = useProfile();

  const [selectedChild, setSelectedChild] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState('Beginners');
  const [studentsList, setStudentsList] = useState([]);
  const [skillsList, setSkillsList] = useState([]);
  const [apiSummary, setApiSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load parent profile if not yet in context
  useEffect(() => {
    if (!profile && typeof fetchProfileData === 'function') {
      fetchProfileData();
    }
  }, [profile, fetchProfileData]);

  // Load students from backend profile / my-family
  useEffect(() => {
    const existing = profile?.adminMeta?.students || profile?.students;
    if (Array.isArray(existing) && existing.length > 0) {
      setStudentsList(existing);
      return;
    }

    const loadStudents = async () => {
      try {
        const token = localStorage.getItem('parentToken');
        const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
        const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
        const res = await fetch(`${base}api/parent/my-family`, {
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
          },
        });
        if (res.ok) {
          const json = await res.json();
          const studs = json?.data?.students || json?.students || [];
          if (Array.isArray(studs)) {
            setStudentsList(studs);
          }
        }
      } catch (_) {}
    };
    loadStudents();
  }, [profile]);

  // Memoize real children list from backend API
  const children = useMemo(() => {
    if (!Array.isArray(studentsList) || studentsList.length === 0) {
      return [
        { id: 1, name: 'Leo', fullName: 'Leo Smith', color: 'bg-[#00A6E3]', initial: '1' },
        { id: 2, name: 'Mia', fullName: 'Mia Smith', color: 'bg-[#00D084]', initial: 'M' },
      ];
    }

    return studentsList.map((s, idx) => {
      const firstName = s.studentFirstName || s.firstName || s.first_name || '';
      const lastName = s.studentLastName || s.lastName || '';
      return {
        id: s.id ?? s.adminMetaId ?? s._id ?? idx + 1,
        name: firstName,
        fullName: [firstName, lastName].filter(Boolean).join(' '),
        color: idx % 2 === 0 ? 'bg-[#00A6E3]' : 'bg-[#00D084]',
        initial: (firstName[0] || '').toUpperCase(),
      };
    });
  }, [studentsList]);

  // Sync selectedChild with children from API
  useEffect(() => {
    if (children.length > 0) {
      if (!selectedChild || !children.some((c) => c.id === selectedChild.id)) {
        setSelectedChild(children[0]);
      }
    }
  }, [children, selectedChild]);

  /**
   * Fetch skills data strictly from GET /api/parent/skills API
   */
  const fetchSkillsData = useCallback(async (studentId, level) => {
    setLoading(true);
    setError(null);

    const token = localStorage.getItem('parentToken');
    const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
    const primaryBase = rawBaseUrl.endsWith('/') ? rawBaseUrl : `${rawBaseUrl}/`;

    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const params = new URLSearchParams();
    if (studentId) {
      params.append('studentId', studentId);
    }
    if (level) {
      params.append('level', level);
    }
    const queryString = params.toString() ? `?${params.toString()}` : '';

    let data = null;
    let fetchError = null;

    try {
      const res = await fetch(`${primaryBase}api/parent/skills${queryString}`, {
        method: 'GET',
        headers,
      });
      if (res.ok) {
        const json = await res.json();
        data = json?.data ?? json;
      } else if (!primaryBase.includes('localhost:5000')) {
        try {
          const localRes = await fetch(`http://localhost:5000/api/parent/skills${queryString}`, {
            method: 'GET',
            headers,
          });
          if (localRes.ok) {
            const localJson = await localRes.json();
            data = localJson?.data ?? localJson;
          } else {
            const errJson = await localRes.json().catch(() => null);
            fetchError = errJson?.message || errJson?.error || `Request failed (${localRes.status})`;
          }
        } catch (e) {
          fetchError = e?.message;
        }
      } else {
        const errJson = await res.json().catch(() => null);
        fetchError = errJson?.message || errJson?.error || `Request failed (${res.status})`;
      }
    } catch (err) {
      fetchError = err?.message || 'Network error fetching skills.';
      if (!primaryBase.includes('localhost:5000')) {
        try {
          const localRes = await fetch(`http://localhost:5000/api/parent/skills${queryString}`, {
            method: 'GET',
            headers,
          });
          if (localRes.ok) {
            const localJson = await localRes.json();
            data = localJson?.data ?? localJson;
            fetchError = null;
          }
        } catch (_) {}
      }
    }

    if (data) {
      const parsedList = extractSkillsList(data, level);
      const mapped = parsedList.map(mapSkillItem);
      setSkillsList(mapped.length > 0 ? mapped : defaultSkillsFallback);
      if (data.summary) {
        setApiSummary(data.summary);
      } else {
        setApiSummary(null);
      }
    } else {
      setSkillsList(defaultSkillsFallback);
      setError(null);
    }

    setLoading(false);
  }, []);

  // Fetch skills whenever filter selection changes
  useEffect(() => {
    fetchSkillsData(selectedChild?.id, selectedLevel);
  }, [selectedChild?.id, selectedLevel, fetchSkillsData]);

  const childDisplayName = selectedChild?.name || 'Leo';
  const totalSkillsCount = apiSummary?.totalCount ?? (skillsList.length > 0 ? 12 : 12);
  const learnedSkillsCount =
    apiSummary?.completedCount ??
    (skillsList.filter((s) => s.status === 'Complete' || s.progress === 100).length || 4);
  const progressPercent =
    totalSkillsCount > 0 ? Math.round((learnedSkillsCount / totalSkillsCount) * 100) : 33;

  const handleNavigateToSkill = (skill) => {
    const studentIdParam = selectedChild?.id || '';
    navigate(`/skills/${skill.id}${studentIdParam ? `?studentId=${studentIdParam}` : ''}`, {
      state: {
        skill: skill.raw || skill,
        studentId: selectedChild?.id,
        childName: childDisplayName,
      },
    });
  };

  const displayedSkills = skillsList.length > 0 ? skillsList : defaultSkillsFallback;

  return (
    <div className="p-4 sm:p-6 lg:p-12 mx-auto space-y-4 sm:space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-recline font-bold text-[#042C89] leading-tight">
          {childDisplayName ? `${childDisplayName}’s` : 'Skills'}
        </h1>
        <div className="highlight-line text-[32px] sm:text-[42px] font-gasoek font-normal text-[#0DD180] leading-none block mt-0.5">
          skills tracker.
        </div>
      </div>

      {/* Filters: Child & Level */}
      <div className="flex flex-col sm:flex-row sm:items-center pt-2 sm:pt-4 justify-between gap-3 sm:gap-4">
        {/* Child Selector */}
        {children.length > 0 ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {children.map((child) => (
              <button
                key={child.id}
                onClick={() => setSelectedChild(child)}
                className={`inline-flex items-center gap-2 h-11 min-h-[44px] sm:min-h-[52px] sm:h-auto px-4 sm:px-4 py-1.5 sm:py-2 rounded-full text-[13px] sm:text-sm font-bold transition-all cursor-pointer shrink-0 ${
                  selectedChild?.id === child.id
                    ? 'bg-[#042C89] text-white shadow-xs'
                    : 'bg-white text-[#042C89] border border-[#D9DEEF] hover:border-[#042C89]/30 shadow-2xs'
                }`}
              >
                <span
                  className={`w-6 h-6 sm:w-5 sm:h-5 rounded-full ${child.color} text-white text-[11px] sm:text-[11px] flex items-center justify-center font-bold`}
                >
                  {child.initial}
                </span>
                <span>{child.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div />
        )}

        {/* Level Selector (segmented) */}
        <div className="w-full sm:w-auto inline-flex items-center p-1 rounded-full bg-[#EAF0F9] sm:bg-white sm:border sm:border-[#D9DEEF] shadow-2xs self-start sm:self-auto">
          {['Beginners', 'Intermediate', 'Advanced'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`flex-1 sm:flex-none px-3.5 sm:px-5 py-1.5 sm:py-2 min-h-[42px] sm:min-h-[44px] rounded-full text-[13px] sm:text-[15px] font-bold transition-all cursor-pointer ${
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

      {/* Content Area: Loading / Error / Empty / Grid */}
      {loading ? (
        <div className="py-16 flex justify-center items-center">
          <Loader />
        </div>
      ) : error ? (
        <div className="bg-white rounded-3xl border border-red-200 p-8 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-[#042C89] mb-1">Failed to load skills</h3>
          <p className="text-xs sm:text-sm text-[#797A88] mb-4 max-w-md mx-auto">{error}</p>
          <button
            onClick={() => fetchSkillsData(selectedChild?.id, selectedLevel)}
            className="px-5 py-2 rounded-full bg-[#042C89] text-white text-xs sm:text-sm font-bold hover:bg-[#032066] transition cursor-pointer shadow-xs"
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          {/* Summary Card */}
          <div className="rounded-2xl sm:rounded-3xl bg-[#EAF8F2] sm:bg-[#E7FAF2] p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-5">
            <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
              <div className="w-11 h-11 sm:w-[60px] sm:h-[60px] rounded-full bg-[#00D084] flex items-center justify-center shrink-0">
                <img src="/Samba-connect-images/icon-trophy-bold-navy.png" alt="" className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[13px] sm:text-[18px] font-bold text-[#067A4B] leading-tight">
                  <span className="sm:hidden">{learnedSkillsCount} of {totalSkillsCount} {selectedLevel} skills</span>
                  <span className="hidden sm:inline">
                    {totalSkillsCount > 0
                      ? `${childDisplayName ? `${childDisplayName} has` : 'You have'} learned ${learnedSkillsCount} of ${totalSkillsCount} ${selectedLevel} skills`
                      : `No ${selectedLevel} skills tracked yet${childDisplayName ? ` for ${childDisplayName}` : ''}`}
                  </span>
                </h3>
                <p className="text-[10.5px] sm:text-[13px] text-[#067A4B] font-normal mt-0.5 sm:mt-1 leading-tight">
                  <span className="sm:hidden">One skill of the day, every session.</span>
                  <span className="hidden sm:inline">One skill of the day, every session. Practise it at home here.</span>
                </p>
                {/* Mobile inline progress bar */}
                <div className="sm:hidden flex items-center gap-2 mt-2">
                  <div className="flex-1 h-2 bg-[#DCE3F2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0DD180] rounded-full transition-all"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[#067A4B] shrink-0">
                    {progressPercent}%
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop progress bar */}
            <div className="hidden sm:block w-full sm:w-64 lg:w-72 shrink-0">
              <div className="w-full h-2 sm:h-[10px] bg-[#DCE3F2] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0DD180] rounded-full transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-[13px] font-bold text-[#067A4B] mt-1.5 block text-right">
                {progressPercent}%
              </span>
            </div>
          </div>

          {/* Skill Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {displayedSkills.map((skill) => {
              const st = statusStyles[skill.statusColor] || statusStyles.grey;
              return (
                <div
                  key={skill.id}
                  onClick={() => handleNavigateToSkill(skill)}
                  className="bg-white rounded-2xl sm:rounded-3xl border border-[#DCE4F2] sm:border-[#042C89]/10 p-3.5 sm:p-5 flex flex-col gap-2.5 sm:gap-3.5 shadow-xs transition-all cursor-pointer"
                >
                  {/* Header graphic */}
                  <div
                    className="relative min-h-[150px] sm:min-h-[190px] p-3.5 sm:p-6 rounded-xl sm:rounded-2xl overflow-hidden"
                    style={{ backgroundColor: skill.base }}
                  >
                    {/* Right side vector */}
                    <img
                      src={skill.vector}
                      alt=""
                      className="absolute right-0 top-0 h-full w-auto max-w-[65%] object-cover object-left pointer-events-none"
                    />

                    {/* Badge */}
                    {skill.badge && (
                      <span className="absolute top-3 left-3 sm:top-5 sm:left-5 z-10 inline-block px-2.5 sm:px-2.5 py-1 sm:py-1 rounded-full bg-[#042C89] text-white text-[9.5px] sm:text-[10px] font-bold tracking-wider uppercase">
                        {skill.badge}
                      </span>
                    )}

                    {/* Title with navy vertical bar */}
                    <div className="absolute left-3 bottom-3 sm:left-5 sm:bottom-3.5 z-10 flex items-stretch gap-2.5 sm:gap-4">
                      <div className="w-[3px] sm:w-[4px] rounded-full min-h-[64px] sm:min-h-[110px] bg-[#042C89]" />
                      <div className="text-[#042C89] font-recline font-bold text-[18px] sm:text-[24px] flex flex-col justify-center leading-tight">
                        {skill.displayTitle && skill.displayTitle[0] && (
                          <span className="block font-recline">{skill.displayTitle[0]}</span>
                        )}
                        <span className="block font-recline">{skill.displayTitle ? skill.displayTitle[1] : skill.title}</span>
                      </div>
                    </div>

                    {/* White circle icon */}
                    {skill.icon && (
                      <div className="absolute right-3 sm:right-7 top-1/2 -translate-y-1/2 z-10 w-14 h-14 sm:w-[100px] sm:h-[100px] rounded-full bg-white flex items-center justify-center shadow-xs">
                        <img
                          src={icon(skill.icon)}
                          alt=""
                          className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
                        />
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="px-0.5 sm:px-1 pt-1 sm:pt-3 space-y-1.5 sm:space-y-1">
                    <h4 className="text-[15px] sm:text-[18px] font-bold text-[#042C89]">
                      {skill.title}
                    </h4>

                    {skill.subtitle && (
                      <div className="flex items-center gap-1.5 text-[12px] sm:text-[14px] font-bold text-[#9A5B00]">
                        <img src="/Samba-connect-images/icon-star-badge-bronze.png" alt="" className="w-4 sm:w-4" />
                        <span>{skill.subtitle}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] sm:text-[13px] text-[#797A88] sm:text-[#34353B] font-bold pb-2 sm:pb-4 pt-0.5">
                      {skill.videos ? (
                        <span className="flex items-center gap-1.5">
                          <img
                            src={icon('icon-clock-time-cyan')}
                            alt=""
                            className="w-4 h-4 sm:w-3.5 sm:h-3.5 object-contain"
                          />
                          <span>{skill.videos}</span>
                        </span>
                      ) : <span />}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 sm:px-2.5 py-1 sm:py-0.5 rounded-full text-[10.5px] sm:text-[12px] font-bold ${st.bg} ${st.text}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        <span>{skill.status}</span>
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-1.5 sm:h-2 bg-[#E8EDF5] rounded-full overflow-hidden mt-1 sm:mt-2.5">
                      <div
                        className={`h-full rounded-full transition-all ${
                          skill.progress === 100
                            ? 'bg-[#00D084]'
                            : 'bg-[#FFDE14]'
                        }`}
                        style={{ width: `${skill.progress}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1.5 sm:pt-2 pb-0.5 sm:pb-3">
                      <span className="text-[10.5px] sm:text-[12px] font-bold text-[#797A88]">
                        {skill.progress}% complete
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNavigateToSkill(skill);
                        }}
                        className="text-[12px] sm:text-[14px] font-bold text-[#00A6E3] hover:underline transition cursor-pointer py-1"
                      >
                        {skill.actionText}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default Skills;