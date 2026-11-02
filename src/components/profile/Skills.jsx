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

// Base colour aur uska matching vector hamesha ek saath (contrast pair)
const PALETTES = [
  { base: '#FFDE14', vector: '/Samba-connect-images/skill-vector-green.png' },
  { base: '#00D084', vector: '/Samba-connect-images/skill-vector-yellow.png' },
];

const statusStyles = {
  green: { text: 'text-[#08784A]', bg: 'bg-[#E8FAF2]', dot: 'bg-[#00D084]' },
  amber: { text: 'text-[#B45309]', bg: 'bg-[#FEF5E7]', dot: 'bg-[#F59E0B]' },
  grey: { text: 'text-[#34353B]', bg: 'bg-[#F1F3F9]', dot: 'bg-[#797A88]' },
};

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
 * Maps a backend skill object to UI card fields without any static dummy fallback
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
  const badge = item.badge || (sortOrder ? `SKILL OF THE DAY · ${sortOrder}` : '');
  const subtitle = item.subtitle || item.description || '';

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
      videosText = '';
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

  // Colour pair: base + vector hamesha ek hi palette se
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
      return [];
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
        // If primary base is remote and fails, try local server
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
      setSkillsList(parsedList.map(mapSkillItem));
      if (data.summary) {
        setApiSummary(data.summary);
      } else {
        setApiSummary(null);
      }
    } else {
      setError(fetchError || 'Unable to load skills from server.');
      setSkillsList([]);
    }

    setLoading(false);
  }, []);

  // Fetch skills whenever filter selection changes
  useEffect(() => {
    fetchSkillsData(selectedChild?.id, selectedLevel);
  }, [selectedChild?.id, selectedLevel, fetchSkillsData]);

  // Dynamic calculations from backend data
  const childDisplayName = selectedChild?.name || '';
  const totalSkillsCount = apiSummary?.totalCount ?? skillsList.length;
  const learnedSkillsCount =
    apiSummary?.completedCount ??
    skillsList.filter((s) => s.status === 'Complete' || s.progress === 100).length;
  const progressPercent =
    totalSkillsCount > 0 ? Math.round((learnedSkillsCount / totalSkillsCount) * 100) : 0;

  const handleNavigateToSkill = (skill) => {
    const studentIdParam = selectedChild?.id || '';
    navigate(`/skills/${skill.id}${studentIdParam ? `?studentId=${studentIdParam}` : ''}`, {
      state: {
        skill: skill.raw,
        studentId: selectedChild?.id,
        childName: childDisplayName,
      },
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-12 mx-auto space-y-6 animate-fadeIn">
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
      <div className="flex flex-col sm:flex-row sm:items-center pt-4 justify-between gap-4">
        {/* Child Selector */}
        {children.length > 0 ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 sm:pb-0">
            {children.map((child) => (
              <button
                key={child.id}
                onClick={() => setSelectedChild(child)}
                className={`inline-flex items-center gap-2 min-h-[52px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 ${
                  selectedChild?.id === child.id
                    ? 'bg-[#042C89] text-white shadow-xs'
                    : 'bg-white text-[#042C89] border border-[#D9DEEF] hover:border-[#042C89]/30 shadow-2xs'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full ${child.color} text-white text-[11px] flex items-center justify-center font-bold`}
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
        <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#D9DEEF] shadow-2xs self-start sm:self-auto">
          {['Beginners', 'Intermediate', 'Advanced'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`px-4 min-h-[44px] sm:px-5 py-2 rounded-full text-xs sm:text-[15px] font-bold transition-all cursor-pointer ${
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
      ) : skillsList.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#D9DEEF] p-8 sm:p-12 text-center shadow-xs">
          <div className="w-16 h-16 rounded-full bg-[#E8FAF2] text-[#00D084] mx-auto flex items-center justify-center mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-[#042C89] mb-1">
            No skills found
          </h3>
          <p className="text-xs sm:text-sm text-[#797A88]">
            There are currently no skills available for {selectedLevel} level.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Card */}
          <div className="rounded-3xl bg-[#E7FAF2]  p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-[60px] h-[60px] rounded-full bg-[#00D084] flex items-center justify-center">
               <img src="Samba-connect-images/icon-trophy-bold-navy.png" alt="" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm sm:text-[18px] font-bold text-[#067A4B] mb-0.5">
                  {totalSkillsCount > 0
                    ? `${childDisplayName ? `${childDisplayName} has` : 'You have'} learned ${learnedSkillsCount} of ${totalSkillsCount} ${selectedLevel} skills`
                    : `No ${selectedLevel} skills tracked yet${childDisplayName ? ` for ${childDisplayName}` : ''}`}
                </h3>
                <p className="text-xs sm:text-[13px] text-[#067A4B] font-normal mt-1">
                  One skill of the day, every session. Practise it at home here.
                </p>
              </div>
            </div>

            <div className="w-full sm:w-64 lg:w-72 shrink-0">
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {skillsList.map((skill) => {
            const st = statusStyles[skill.statusColor] || statusStyles.grey;
            return (
              <div
                key={skill.id}
                onClick={() => handleNavigateToSkill(skill)}
                className="bg-white rounded-3xl border border-[#042C89]/10  p-5 flex flex-col gap-3.5  transition-all cursor-pointer"
              >
                {/* Header graphic */}
                <div
                  className="relative min-h-[190px] p-6  rounded-2xl overflow-hidden"
                  style={{ backgroundColor: skill.base }}
                >
                  {/* Right side uploaded vector shape */}
                  <img
                    src={skill.vector}
                    alt=""
                    className="absolute right-0 top-0 h-full w-auto max-w-[65%] object-cover object-left pointer-events-none"
                  />

                  {/* Badge */}
                  {skill.badge && (
                    <span className="absolute top-5 left-5 min-h-[24px] z-10 inline-block px-2.5 py-1 rounded-full bg-[#042C89] text-white text-[10px] font-bold tracking-wider uppercase">
                      {skill.badge}
                    </span>
                  )}

                  {/* Title with navy vertical bar */}
                  <div className="absolute left-5 bottom-3.5 z-10 flex items-stretch gap-4">
                    <div className="w-[4px] rounded-full min-h-[110px] bg-[#042C89]" />
                    <div className="text-[#042C89] font-recline font-bold text-[19px] flex sm:flex-col justify-center sm:text-[24px] leading-tight">
                      {skill.displayTitle && skill.displayTitle[0] && (
                        <span className="block font-recline">{skill.displayTitle[0]}</span>
                      )}
                      <span className="block font-recline">{skill.displayTitle ? skill.displayTitle[1] : skill.title}</span>
                    </div>
                  </div>

                  {/* White circle icon */}
                  {skill.icon && (
                    <div className="absolute right-3.5 sm:right-7 top-1/2 -translate-y-1/2 z-10 w-16 h-16 sm:w-[100px] sm:h-[100px] rounded-full bg-white flex items-center justify-center shadow-xs">
                      <img
                        src={icon(skill.icon)}
                        alt=""
                        className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
                      />
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="px-1 pt-3 space-y-1">
                  <h4 className="text-[16px] sm:text-[18px] font-bold text-[#042C89]">
                    {skill.title}
                  </h4>

                  {skill.subtitle && (
                    <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#9A5B00]">
                     <img src="/Samba-connect-images/icon-star-badge-bronze.png" alt="" className='w-4' />
                      <span>{skill.subtitle}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[13px] text-[#34353B] font-bold pb-4 pt-0.5">
                    {skill.videos ? (
                      <span className="flex items-center gap-1.5">
                        <img
                          src={icon('icon-clock-time-cyan')}
                          alt=""
                          className="w-3.5 h-3.5 object-contain"
                        />
                        <span>{skill.videos}</span>
                      </span>
                    ) : <span />}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 min-h-[28px] py-0.5 rounded-full text-[12px] font-bold ${st.bg} ${st.text}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                      <span>{skill.status}</span>
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-1.5 sm:h-2 bg-[#E8EDF5] rounded-full overflow-hidden mt-2.5">
                    <div
                      className={`h-full rounded-full transition-all ${
                        skill.progress === 100
                          ? 'bg-[#00D084]'
                          : 'bg-[#FFDE14]'
                      }`}
                      style={{ width: `${skill.progress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 pb-3">
                    <span className="text-[12px] font-bold text-[#797A88]">
                      {skill.progress}% complete
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNavigateToSkill(skill);
                      }}
                      className="text-xs sm:text-[14px] font-bold text-[#00A6E3] hover:text-[#042C89] transition cursor-pointer"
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