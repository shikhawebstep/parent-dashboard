import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowLeft, Play, Check, Clock } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import VideoPlayerModal from './VideoPlayerModal';
import Loader from '../Loader';
import { useSkill } from '../../context/SkillContext';
import { useProfile } from '../../context/ProfileContext';

const PALETTES = [
    { base: '#FFDE14', vector: '/Samba-connect-images/skill-vector-green.png' },
    { base: '#00D084', vector: '/Samba-connect-images/skill-vector-yellow.png' },
];

const SkillDetail = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const { profile } = useProfile();
    const { updateSkillProgress } = useSkill();

    const { skill: navSkill, studentId: navStudentId, childName: navChildName } = location.state || {};

    // Get studentId from query params, state, or profile
    const paramStudentId = searchParams.get('studentId');
    const profileStudentId = profile?.adminMeta?.students?.[0]?.id;
    const effectiveStudentId = paramStudentId || navStudentId || profileStudentId || '';

    const [selectedVideo, setSelectedVideo] = useState(null);
    const [skillData, setSkillData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    /**
     * Fetch skill & video data using skill id & optional studentId:
     * Calls GET /api/parent/skills/${id}${studentId ? `?studentId=${studentId}` : ''}
     */
    const fetchSkillData = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        setError(null);

        const token = localStorage.getItem('parentToken');
        const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
        const primaryBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

        const myHeaders = new Headers();
        if (token) {
            myHeaders.append('Authorization', `Bearer ${token}`);
        }

        const requestOptions = {
            method: 'GET',
            headers: myHeaders,
            redirect: 'follow',
        };

        const studentQuery = effectiveStudentId ? `?studentId=${effectiveStudentId}` : '';

        try {
            // Primary call: GET /api/parent/skills/:id?studentId=...
            let res = await fetch(`${primaryBase}api/parent/skills/${id}${studentQuery}`, requestOptions);

            if (!res.ok && !primaryBase.includes('localhost:5000')) {
                try {
                    const localRes = await fetch(`http://localhost:5000/api/parent/skills/${id}${studentQuery}`, requestOptions);
                    if (localRes.ok) res = localRes;
                } catch (_) {}
            }

            // Fallback without query parameter if query failed
            if (!res.ok && studentQuery) {
                try {
                    const fallbackRes = await fetch(`${primaryBase}api/parent/skills/${id}`, requestOptions);
                    if (fallbackRes.ok) res = fallbackRes;
                } catch (_) {}
            }

            if (res.ok) {
                const json = await res.json();
                const result = json?.data ?? json;
                setSkillData(result);
            } else {
                const errJson = await res.json().catch(() => null);
                setError(errJson?.message || errJson?.error || `Request failed (${res.status})`);
            }
        } catch (err) {
            if (!primaryBase.includes('localhost:5000')) {
                try {
                    const localRes = await fetch(`http://localhost:5000/api/parent/skills/${id}${studentQuery}`, requestOptions);
                    if (localRes.ok) {
                        const json = await localRes.json();
                        setSkillData(json?.data ?? json);
                        setLoading(false);
                        return;
                    }
                } catch (_) {}
            }
            setError(err?.message || 'Failed to fetch skill details');
        } finally {
            setLoading(false);
        }
    }, [id, effectiveStudentId]);

    useEffect(() => {
        fetchSkillData();
    }, [fetchSkillData]);

    // Match the specific skill/course for this route from the backend response
    const activeSkill = useMemo(() => {
        if (!skillData) return navSkill || null;

        // If skillData is already the course/skill object
        if (skillData.courseId || skillData.courseName || Array.isArray(skillData.videos)) {
            return skillData;
        }

        if (skillData.skill) return skillData.skill;
        if (skillData.course) return skillData.course;

        if (Array.isArray(skillData)) {
            const matched = skillData.find((s) => String(s.id || s.courseId) === String(id));
            return matched || skillData[0] || null;
        }

        if (Array.isArray(skillData.courses)) {
            const matched = skillData.courses.find((s) => String(s.id || s.courseId) === String(id));
            return matched || skillData.courses[0] || null;
        }

        if (Array.isArray(skillData.skills)) {
            const matched = skillData.skills.find((s) => String(s.id || s.courseId) === String(id));
            return matched || skillData.skills[0] || null;
        }

        if (typeof skillData === 'object' && !Array.isArray(skillData)) {
            const allItems = Object.values(skillData).filter(Array.isArray).flat();
            if (allItems.length > 0) {
                const matched = allItems.find((s) => String(s.id || s.courseId) === String(id));
                return matched || allItems[0] || null;
            }
        }

        return skillData;
    }, [skillData, navSkill, id]);

    // Map videos strictly from backend skill data
    const videos = useMemo(() => {
        const rawVideos = activeSkill?.videos || skillData?.videos || (Array.isArray(activeSkill) ? activeSkill : []);
        if (!Array.isArray(rawVideos) || rawVideos.length === 0) {
            return [];
        }

        return rawVideos.map((v, idx) => {
            let checklistItems = [];
            let checklistHeader = '';

            if (v.checklist && typeof v.checklist === 'object' && !Array.isArray(v.checklist)) {
                checklistHeader = v.checklist.header || '';
                if (Array.isArray(v.checklist.items)) {
                    checklistItems = v.checklist.items.map((item) => ({
                        text: item.title || item.name || item.text || (typeof item === 'string' ? item : ''),
                        checked: Boolean(item.completed || item.checked),
                    }));
                }
            } else if (Array.isArray(v.checklist)) {
                checklistItems = v.checklist.map((item) => ({
                    text: typeof item === 'string' ? item : (item.title || item.name || item.text || ''),
                    checked: Boolean(item.completed || item.checked),
                }));
            } else if (Array.isArray(v.childFeatures)) {
                checklistItems = v.childFeatures.map((feat) => ({
                    text: feat,
                    checked: v.progress === 100 || v.isCompleted,
                }));
            }

            const progress =
                typeof v.progressPercentage === 'number'
                    ? v.progressPercentage
                    : typeof v.progress === 'number'
                    ? v.progress
                    : v.isCompleted
                    ? 100
                    : 0;

            let status = 'start';
            const actionLower = (v.actionText || '').toLowerCase();
            const variantLower = (v.buttonVariant || '').toLowerCase();

            if (progress >= 100 || variantLower === 'completed' || actionLower === 'completed') {
                status = 'completed';
            } else if (progress > 0 || variantLower === 'continue' || actionLower === 'continue') {
                status = 'continue';
            } else {
                status = 'start';
            }

            const actionText =
                v.actionText ||
                (status === 'completed' ? 'Completed' : status === 'continue' ? 'Continue' : 'Start video');

            // Vector alternation:
            // 1, 3, 5 index (odd): green base #00D084, yellow vector
            // 0, 2, 4 index (even): yellow base #FFDE14, green vector
            const isOdd = idx % 2 === 1;
            const vector = isOdd
                ? '/Samba-connect-images/skill-vector-yellow.png'
                : '/Samba-connect-images/skill-vector-green.png';
            const baseColor = v.baseColor || (isOdd ? '#00D084' : '#FFDE14');

            return {
                id: v.id || idx + 1,
                videoIndex: v.videoIndex ?? idx,
                number: v.number || v.name?.match(/^(Video\s+\d+)/i)?.[1] || `Video ${idx + 1}`,
                title: v.name?.replace(/^Video\s+\d+\s*·\s*/i, '') || v.title || '',
                name: v.name || v.title || '',
                description: v.description || '',
                duration: v.duration || '',
                videoUrl: v.videoUrl || v.url || v.video_url || v.src || '',
                thumbnail: v.thumbnail || v.thumb || v.poster || v.coverImage || '',
                progress,
                baseColor,
                vector,
                status,
                actionText,
                buttonVariant: v.buttonVariant || status,
                checklistHeader,
                checklist: checklistItems,
                raw: v,
            };
        });
    }, [activeSkill, skillData]);

    const handleOpenVideo = (v) => {
        setSelectedVideo(v);
    };

    const handleNextVideo = () => {
        if (!selectedVideo) return;
        const currentIndex = videos.findIndex((v) => v.id === selectedVideo.id);
        if (currentIndex < videos.length - 1) {
            setSelectedVideo(videos[currentIndex + 1]);
        } else {
            setSelectedVideo(null);
        }
    };

    const handlePreviousVideo = () => {
        if (!selectedVideo) return;
        const currentIndex = videos.findIndex((v) => v.id === selectedVideo.id);
        if (currentIndex > 0) {
            setSelectedVideo(videos[currentIndex - 1]);
        }
    };

    const displayChildName =
        skillData?.student?.firstName ||
        skillData?.student?.name ||
        navChildName ||
        '';

    const heroTitleRaw = activeSkill?.courseName || activeSkill?.title || '';
    const headline = activeSkill?.hero?.headline;
    let heroTitle = heroTitleRaw;
    if (headline && headline.toLowerCase().startsWith('play like')) {
        heroTitle = headline.replace(/^Play like\s*/i, '').trim();
    }
    if (heroTitle && !heroTitle.endsWith('.')) {
        heroTitle = `${heroTitle}.`;
    }

    const heroTag =
        activeSkill?.tag ||
        (activeSkill?.level
            ? `${activeSkill.level.toUpperCase()}${activeSkill?.sortOrder ? ` · SKILL ${activeSkill.sortOrder} OF ${activeSkill?.totalSkillsInLevel || 12}` : ''}`
            : '');

    const heroVideosCount = videos.length;
    const heroDuration = activeSkill?.duration ? `${activeSkill.duration} mins` : '';
    const heroSubtitle =
        activeSkill?.hero?.subtitle ||
        [heroTitleRaw.replace(/\.$/, ''), `${heroVideosCount} videos`, heroDuration].filter(Boolean).join(' | ');

    const progressTitle =
        activeSkill?.progress?.title ||
        (displayChildName ? `${displayChildName}’s progress` : 'Progress');

    const totalProgress = useMemo(() => {
        if (typeof activeSkill?.progress?.progressPercentage === 'number') {
            return activeSkill.progress.progressPercentage;
        }
        if (videos.length === 0) return 0;
        const sum = videos.reduce((acc, v) => acc + (v.progress || 0), 0);
        return Math.round(sum / videos.length);
    }, [activeSkill, videos]);

    return (
        <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto  animate-fadeIn">
            {/* Back link */}
           

            {loading ? (
                <div className="py-20 flex justify-center items-center">
                    <Loader />
                </div>
            ) : error ? (
                <div className="bg-white rounded-3xl border border-red-200 p-8 text-center shadow-xs">
                    <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center mb-3">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h3 className="text-base font-bold text-[#042C89] mb-1">Failed to load skill details</h3>
                    <p className="text-xs sm:text-sm text-[#797A88] mb-4 max-w-md mx-auto">{error}</p>
                    <button
                        onClick={fetchSkillData}
                        className="px-5 py-2 rounded-full bg-[#042C89] text-white text-xs sm:text-sm font-bold hover:bg-[#032066] transition cursor-pointer shadow-xs"
                    >
                        Try Again
                    </button>
                </div>
            ) : !activeSkill ? (
                <div className="bg-white rounded-3xl p-8 border border-[#D9DEEF] text-center text-[#797A88] text-sm font-medium">
                    Skill not found.
                </div>
            ) : (
                <>
                    {/* HERO BANNER */}
                    <div className="relative overflow-hidden rounded-[30px] px-10 bg-[#FFDE14]  text-[#042C89]  min-h-[200px] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                        {/* Organic wave shape on right */}
                        <img
                            src="/Samba-connect-images/bg-shape-green-wave.png"
                            alt=""
                            className="absolute right-0 top-0 h-full w-auto max-w-[55%] object-cover object-left pointer-events-none hidden md:block opacity-90"
                        />

                        {/* Left content */}
                        <div className="relative z-10 max-w-lg py-1">
                            {heroTag && (
                                <span className="text-[11px] sm:text-[12px] font-bold text-[#042C89] uppercase tracking-wider block mb-2">
                                    {heroTag}
                                </span>
                            )}
                            <h1 className="text-[32px] sm:text-[34px] font-recline font-bold leading-tight text-[#042C89]">
                                Play like
                            </h1>
                            {heroTitle && (
                                <div className="text-[44px]  font-gasoek font-normal text-[#042C89] tracking-tight leading-none mb-3">
                                    {heroTitle}
                                </div>
                            )}
                            <p className="text-xs sm:text-[13px] font-bold text-[#042C89]">
                                {heroSubtitle}
                            </p>
                        </div>

                        {/* Right decorative kids graphic */}
                            <img
                                src="/Samba-connect-images/photo-kids-soccer-team-dribbling.png"
                                alt="Soccer training"
                                className="h-[200px] z-[9] "
                            />
                    </div>

                    {/* PROGRESS SUMMARY */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-6">
                        <h3 className="text-base sm:text-[17px] font-bold text-[#042C89]">
                            {progressTitle}
                        </h3>
                        <div className="flex items-center gap-3">
                            <div className="w-40 sm:w-56 h-2 sm:h-2.5 bg-[#E8EDF5] rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-[#FFDE14] rounded-full transition-all"
                                    style={{ width: `${totalProgress}%` }}
                                />
                            </div>
                            <span className="text-[13px] font-bold text-[#797A88]">{totalProgress}% complete</span>
                        </div>
                    </div>

                    {/* VIDEO LIST */}
                    {videos.length === 0 ? (
                        <div className="bg-white rounded-3xl p-8 border border-[#D9DEEF] text-center text-[#797A88] text-sm font-medium">
                            No videos available for this skill.
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {videos.map((vid) => (
                                <div
                                    key={vid.id}
                                    onClick={() => handleOpenVideo(vid)}
                                    className="bg-white rounded-[22px] p-4 sm:p-5 border border-[#D9DEEF] shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-md transition-all cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6"
                                >
                                    {/* Thumbnail & Video Info */}
                                    <div className="flex items-center gap-6 flex-1 min-w-0">
                                        {/* Video Thumbnail */}
                                        <div
                                            className="w-28 sm:w-[200px] h-20 sm:h-[118px] rounded-2xl relative overflow-hidden shrink-0 shadow-2xs group"
                                            style={{ backgroundColor: vid.baseColor }}
                                        >
                                            <img
                                                src={vid.vector}
                                                alt=""
                                                className="absolute right-0 top-0 h-full w-auto max-w-[65%] object-cover object-left pointer-events-none"
                                            />
                                            <img
                                                src="/Samba-connect-images/photo-kids-soccer-training-cutout.png"
                                                alt=""
                                                className="absolute right-0 bottom-0 h-full w-auto object-contain object-bottom pointer-events-none"
                                            />
                                            <div className="absolute inset-0 flex items-center justify-center z-10">
                                                <div className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                                                    <Play size={15} className="fill-[#042C89] text-[#042C89] ml-0.5" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Details */}
                                        <div className="space-y-1 flex-1 min-w-0">
                                            <h4 className="text-[15px] sm:text-[17px] font-bold text-[#042C89] truncate">
                                                {vid.number}{vid.title ? ` · ${vid.title}` : ''}
                                            </h4>
                                            {vid.description && (
                                                <p className="text-[13px] text-[#34353B] font-normal truncate">
                                                    {vid.description}
                                                </p>
                                            )}
                                            <div className="flex items-center gap-3 pt-1">
                                                {vid.duration && (
                                                    <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#34353B]">
                                                        <Clock size={13} className="text-[#00A6E3]" />
                                                        <span className='text-[13px] text-[#334353B]'>{vid.duration}</span>
                                                    </span>
                                                )}
                                                <div className="w-24 sm:w-[220px] h-[7px] ms-4 sm:h-2 bg-[#E8EDF5] rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${
                                                            vid.progress === 100
                                                                ? 'bg-[#00D084]'
                                                                : vid.progress > 0
                                                                ? 'bg-[#FFDE14]'
                                                                : 'bg-transparent'
                                                        }`}
                                                        style={{ width: `${vid.progress}%` }}
                                                    />
                                                </div>
                                                <span className="text-[12px] font-bold text-[#797A88]">
                                                    {vid.progress}%
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Checklist */}
                                    {vid.checklist.length > 0 && (
                                        <div className="w-full md:w-56 lg:w-[300px] shrink-0 pl-0 md:pl-2">
                                            <span className="text-[12px] font-bold text-[#797A88] block mb-1.5">
                                                {vid.checklistHeader || (displayChildName ? `${displayChildName} can...` : 'Can...')}
                                            </span>
                                            <div className="space-y-1.5">
                                                {vid.checklist.map((item, idx) => (
                                                    <div key={idx} className="flex items-center gap-2 text-[13px] font-normal">
                                                        {item.checked ? (
                                                            <div className="w-[18px] h-[18px] rounded-full bg-[#00D084] text-white flex items-center justify-center shrink-0">
                                                                <Check size={11} strokeWidth={3.5} />
                                                            </div>
                                                        ) : (
                                                            <div className="w-[18px] h-[18px] rounded-full border-2 border-[#D9DEEF] bg-white shrink-0" />
                                                        )}
                                                        <span className={item.checked ? 'text-[#34353B]' : 'text-[#34353B]'}>
                                                            {item.text}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Action Button */}
                                    <div className="shrink-0 self-stretch sm:self-auto flex items-center justify-end">
                                        {vid.status === 'completed' && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleOpenVideo(vid);
                                                }}
                                                className="h-10 sm:h-11 px-5 sm:px-6 rounded-full bg-[#00D084] hover:bg-[#00ba76] text-[#042C89] font-bold text-xs sm:text-[14px] inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                            >
                                                <Check size={14} strokeWidth={3} />
                                                <span>{vid.actionText || 'Completed'}</span>
                                            </button>
                                        )}
                                        {vid.status === 'continue' && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleOpenVideo(vid);
                                                }}
                                                className="h-10 sm:h-11 px-5 sm:px-6 rounded-full bg-[#FFDE14] hover:bg-[#ebd010] text-[#042C89] font-bold text-xs sm:text-[14px] inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                            >
                                                <Play size={13} className="fill-[#042C89]" />
                                                <span>{vid.actionText || 'Continue'}</span>
                                            </button>
                                        )}
                                        {vid.status === 'start' && (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleOpenVideo(vid);
                                                }}
                                                className="h-10 sm:h-11 px-5 sm:px-6 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-xs sm:text-[14px] inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                            >
                                                <Play size={13} className="fill-white" />
                                                <span>{vid.actionText || 'Start video'}</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Video Player Modal */}
                    <VideoPlayerModal
                        isOpen={Boolean(selectedVideo)}
                        onClose={() => setSelectedVideo(null)}
                        video={selectedVideo}
                        onNext={handleNextVideo}
                        onPrevious={handlePreviousVideo}
                        courseId={activeSkill?.courseId || activeSkill?.id || id}
                        studentId={activeSkill?.student?.id || effectiveStudentId}
                        childName={displayChildName}
                        onProgressUpdate={async (payload) => {
                            if (typeof updateSkillProgress === 'function') {
                                try {
                                    await updateSkillProgress(payload);
                                    fetchSkillData();
                                } catch (err) {
                                    console.error('Failed to update skill progress:', err);
                                }
                            }
                        }}
                    />
                </>
            )}
        </div>
    );
};

export default SkillDetail;
