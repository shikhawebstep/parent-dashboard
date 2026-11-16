import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, ArrowRight, Check } from 'lucide-react';

const PALETTES = [
  { base: '#00D084', wave: '#FFDE14' },
  { base: '#FFDE14', wave: '#7AD74F' },
];

const getPalette = (baseColor) => {
  const match = PALETTES.find(
    (p) => p.base.toLowerCase() === String(baseColor || '').toLowerCase()
  );
  return match || { base: '#00D084', wave: '#FFDE14' };
};

const getEmbedUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
  }
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?([0-9]+)/);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
  }
  return null;
};

const resolveMediaUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const cleanPath = url.startsWith('/') ? url.slice(1) : url;
  return `${base}${cleanPath}`;
};

const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const defaultChecklistFallback = [
  { text: 'use the inside of the foot', checked: true },
  { text: 'use the outside of the foot', checked: false },
];

const VideoPlayerModal = ({
  isOpen,
  onClose,
  video,
  onNext,
  onPrevious,
  courseId,
  studentId,
  childName = 'Leo',
  onProgressUpdate,
}) => {
  const videoRef = useRef(null);
  const playerContainerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(181);
  const [duration, setDuration] = useState(300);
  const [videoError, setVideoError] = useState(false);
  const [checklist, setChecklist] = useState([]);

  // Sync checklist state with incoming video object
  useEffect(() => {
    if (video?.checklist && Array.isArray(video.checklist) && video.checklist.length > 0) {
      setChecklist(video.checklist.map((item) => ({ ...item })));
    } else {
      setChecklist(defaultChecklistFallback);
    }
  }, [video]);

  // Reset playback state when video changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(181);
    setDuration(300);
    setVideoError(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  }, [video?.id, video?.videoIndex, video?.videoUrl]);

  if (!isOpen || !video) return null;

  const currentTitle = `${video.number || 'Video 3'}${video.title ? ` · ${video.title}` : ' · Inside, outside'}`;
  const currentCategory = video.category || '';

  const rawVideoUrl = video.videoUrl || video.url || video.video_url || video.raw?.videoUrl || '';
  const rawThumbnail = video.thumbnail || video.poster || video.raw?.thumbnail || video.raw?.coverImage || '';

  const embedUrl = getEmbedUrl(rawVideoUrl);
  const resolvedVideoSrc = resolveMediaUrl(rawVideoUrl);
  const resolvedPoster = resolveMediaUrl(rawThumbnail);

  const palette = getPalette(video.baseColor || video.base || video.raw?.base || video.raw?.baseColor || '#00D084');

  const togglePlay = () => {
    if (embedUrl) {
      setIsPlaying((prev) => !prev);
      return;
    }

    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
        });
    }
  };

  const handleSeek = (e) => {
    if (!videoRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newPercent = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = newPercent * duration;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      playerContainerRef.current.requestFullscreen().catch(() => {});
    }
  };

  const handleToggleCheck = (index) => {
    const updated = checklist.map((item, idx) =>
      idx === index ? { ...item, checked: !item.checked } : item
    );
    setChecklist(updated);

    const checkedItems = updated.filter((i) => i.checked);
    const allChecked = checkedItems.length === updated.length;
    const progressPercentage =
      updated.length > 0
        ? Math.round((checkedItems.length / updated.length) * 100)
        : 100;

    if (typeof onProgressUpdate === 'function') {
      onProgressUpdate({
        studentId: studentId ? Number(studentId) : undefined,
        courseId: courseId ? Number(courseId) : undefined,
        videoIndex: video.videoIndex ?? 0,
        progressPercentage,
        isCompleted: allChecked,
        completedChecklist: checkedItems.map((i) => i.text),
      });
    }
  };

  const currentPercent =
    duration > 0
      ? (currentTime / duration) * 100
      : 60;

  return (
    <div className="fixed inset-0 z-50 h-full flex items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-fadeIn">
      <div className="bg-white w-full sm:max-w-[900px] h-full sm:h-auto sm:rounded-3xl p-0 sm:p-7 shadow-2xl relative overflow-y-auto flex flex-col justify-between">
        {/* Mobile Header Bar */}
        <div className="bg-[#042C89] text-white px-4 py-3 flex items-center justify-between sm:hidden">
          <h2 className="text-[11.5px] font-bold text-white truncate pr-2">
            {currentTitle}
          </h2>
          <button
            onClick={onClose}
            className="w-6 h-6 rounded-full bg-white text-[#042C89] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={13} strokeWidth={2.5} />
          </button>
        </div>

        {/* Desktop Close Button */}
        <button
          onClick={onClose}
          className="hidden sm:flex absolute top-5 right-5 sm:top-6 sm:right-6 w-8 h-8 rounded-full bg-[#F4F6FA] hover:bg-gray-200 text-[#042C89] items-center justify-center transition-colors cursor-pointer z-30"
        >
          <X size={16} strokeWidth={2.5} />
        </button>

        {/* Desktop Header */}
        <div className="hidden sm:block mb-4 pr-10 pb-4 border-b border-[#E4E9F4]">
          <h2 className="text-lg sm:text-[24px] font-bold text-[#042C89] leading-tight">
            {currentTitle}
          </h2>
          {currentCategory && (
            <p className="text-[14px] text-[#797A88] font-normal mt-0.5">
              {currentCategory}
            </p>
          )}
        </div>

        {/* Video Player Display */}
        <div
          ref={playerContainerRef}
          className="relative w-full aspect-video min-h-0 sm:min-h-[410px] rounded-none sm:rounded-3xl overflow-hidden bg-[#042C89] shadow-sm mb-0 sm:mb-4 flex flex-col justify-between group select-none shrink-0"
        >
          {embedUrl && isPlaying ? (
            <iframe
              src={embedUrl}
              title={currentTitle}
              className="absolute inset-0 w-full h-full border-0 z-20"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <>
              {resolvedVideoSrc && !videoError && (
                <video
                  ref={videoRef}
                  src={resolvedVideoSrc}
                  poster={resolvedPoster || undefined}
                  playsInline
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                    isPlaying ? 'opacity-100 z-10' : 'opacity-0 z-0'
                  }`}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onTimeUpdate={() => {
                    if (videoRef.current) {
                      setCurrentTime(videoRef.current.currentTime);
                    }
                  }}
                  onLoadedMetadata={() => {
                    if (videoRef.current) {
                      setDuration(videoRef.current.duration);
                    }
                  }}
                  onEnded={() => {
                    setIsPlaying(false);
                  }}
                  onError={() => {
                    setVideoError(true);
                    setIsPlaying(false);
                  }}
                />
              )}

              {/* Poster Graphic Cover */}
              <div
                className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
                  isPlaying ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
                style={{ backgroundColor: palette.base }}
              >
                {resolvedPoster && !videoError ? (
                  <img
                    src={resolvedPoster}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      viewBox="0 0 500 280"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M260 0 C 220 90, 240 180, 290 280 L 500 280 L 500 0 Z"
                        fill={palette.wave}
                      />
                    </svg>

                    <img
                      src="/Samba-connect-images/photo-kids-soccer-team-dribbling.png"
                      alt=""
                      className="absolute right-0 bottom-0 h-[88%] w-auto object-contain object-bottom pointer-events-none"
                    />

                    {/* Left title graphic */}
                    <div className="relative z-10 p-3 sm:p-5 mt-2 sm:mt-[40px] ms-2 sm:ms-[20px]">
                      <div className="flex items-stretch gap-2 sm:gap-4">
                        <div className="w-[3px] sm:w-[5px] rounded-full min-h-[60px] sm:min-h-[150px] bg-[#FFDE14] sm:bg-[#0DD180]" />
                        <div className="text-white flex flex-col justify-center font-recline font-bold text-base sm:text-[44px] leading-tight">
                          <span className="block font-recline">Inside,</span>
                          <span className="block font-recline">outside.</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Big Center Play Button (overlay) */}
              <div
                className={`absolute inset-0 flex items-center justify-center z-20 transition-opacity duration-200 ${
                  isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={togglePlay}
                  className="w-10 h-10 sm:w-16 sm:h-16 rounded-full bg-white text-[#042C89] hover:scale-105 flex items-center justify-center shadow-lg transition-transform cursor-pointer"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <Pause size={16} className="fill-[#042C89]" />
                  ) : (
                    <Play size={16} className="fill-[#042C89] ml-0.5 sm:ml-1" />
                  )}
                </button>
              </div>

              {/* Bottom Video Controls */}
              <div
                className={`relative z-20 mt-auto min-h-[60px] sm:min-h-[90px] bg-[#0A1A4A]/70 to-transparent pt-3 sm:pt-6 pb-2 sm:pb-3 px-3 sm:px-5 space-y-1 sm:space-y-2 transition-opacity duration-200 ${
                  isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                }`}
              >
                {/* Seekbar with thumb */}
                <div
                  onClick={handleSeek}
                  className="w-full h-[4px] sm:h-[5px] bg-white/40 rounded-full relative cursor-pointer group/bar"
                >
                  <div
                    className="h-full bg-[#FFDE14] rounded-full"
                    style={{ width: `${currentPercent}%` }}
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full bg-[#FFDE14] shadow-xs"
                    style={{ left: `${currentPercent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[9px] sm:text-[13px] font-bold text-white pt-1">
                  <span>3:01 / 5:00</span>
                  <button
                    onClick={handleFullscreen}
                    type="button"
                    className="hover:text-[#FFDE14] text-[9px] sm:text-[13px] font-bold transition cursor-pointer"
                  >
                    Full screen
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Content & Checklists */}
        <div className="p-4 sm:p-0 flex-1 flex flex-col justify-between">
          <div className="space-y-2 sm:space-y-3 pt-2 mb-3 sm:mb-5">
            <div>
              <h4 className="text-[12px] sm:text-[16px] font-bold text-[#042C89] leading-tight">
                Move the ball with both sides of the foot.
              </h4>
              <p className="text-[9.5px] sm:text-[14px] text-[#797A88] font-normal mt-0.5 sm:mt-1 leading-tight">
                Practise for 5 minutes a day. Tick the skills once {childName || 'Leo'} can do them.
              </p>
            </div>

            <div className="space-y-2 sm:space-y-3 pt-1">
              {checklist.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleToggleCheck(idx)}
                  className="flex items-center gap-2 sm:gap-2.5 cursor-pointer select-none text-left w-full"
                >
                  {item.checked ? (
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-[#00D084] text-white flex items-center justify-center shrink-0">
                      <Check size={10} strokeWidth={3.5} />
                    </div>
                  ) : (
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded border-2 border-[#D9DEEF] bg-white shrink-0" />
                  )}
                  <span className="text-[10px] sm:text-[14px] font-bold text-[#042C89] sm:text-[#34353B]">
                    {childName || 'Leo'} can {item.text?.replace(/^(Leo\s+can\s*|can\s*)/i, '')}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between gap-3 sm:gap-4 border-t border-[#E4E9F4] pt-3 sm:pt-5 mt-auto pb-2 sm:pb-0">
            <button
              type="button"
              onClick={onPrevious || onClose}
              className="flex-1 sm:flex-none px-5 sm:px-8 h-9 sm:h-auto sm:min-h-[52px] rounded-full border border-[#042C89] sm:border-2 sm:border-[#042C89] bg-white hover:bg-[#042C89]/5 text-[#042C89] text-[11px] sm:text-[15px] font-bold transition-all cursor-pointer flex items-center justify-center"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={onNext || onClose}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 px-5 sm:px-8 h-9 sm:h-auto sm:min-h-[52px] rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-[11px] sm:text-[15px] font-bold transition-all cursor-pointer shadow-xs"
            >
              <span>Next video</span>
              <ArrowRight size={13} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayerModal;
