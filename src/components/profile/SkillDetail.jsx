import React, { useState } from 'react';
import { ArrowLeft, Play, Check, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import VideoPlayerModal from './VideoPlayerModal';

const SkillDetail = () => {
    const [selectedVideo, setSelectedVideo] = useState(null);

    const videos = [
        {
            id: 1,
            number: 'Video 1',
            title: 'Welcome',
            description: 'Meet the coach and set up your space.',
            duration: '2 mins',
            progress: 100,
            baseColor: '#FFDE14',
            waveColor: '#7AD74F',
            status: 'completed',
            checklist: [
                { text: 'Knows the 3 house rules', checked: true }
            ]
        },
        {
            id: 2,
            number: 'Video 2',
            title: 'The sole roll',
            description: 'Roll the ball side to side with the sole.',
            duration: '6 mins',
            progress: 100,
            baseColor: '#00D084',
            waveColor: '#92D845',
            status: 'completed',
            checklist: [
                { text: 'Rolls the ball with the left sole', checked: true },
                { text: 'Rolls the ball with the right sole', checked: true }
            ]
        },
        {
            id: 3,
            number: 'Video 3',
            title: 'Inside, outside',
            description: 'Move the ball with both sides of the foot.',
            duration: '5 mins',
            progress: 60,
            baseColor: '#FFDE14',
            waveColor: '#7AD74F',
            status: 'continue',
            checklist: [
                { text: 'Uses the inside of the foot', checked: false },
                { text: 'Uses the outside of the foot', checked: false }
            ]
        },
        {
            id: 4,
            number: 'Video 4',
            title: 'Stop and go',
            description: 'Stop the ball dead, then explode away.',
            duration: '6 mins',
            progress: 0,
            baseColor: '#00D084',
            waveColor: '#92D845',
            status: 'start',
            checklist: [
                { text: 'Stops the ball under the sole', checked: false },
                { text: 'Accelerates away in 2 touches', checked: false }
            ]
        }
    ];

    const handleOpenVideo = (v) => {
        setSelectedVideo(v);
    };

    const handleNextVideo = () => {
        if (!selectedVideo) return;
        const currentIndex = videos.findIndex(v => v.id === selectedVideo.id);
        if (currentIndex < videos.length - 1) {
            setSelectedVideo(videos[currentIndex + 1]);
        } else {
            setSelectedVideo(null);
        }
    };

    const handlePreviousVideo = () => {
        if (!selectedVideo) return;
        const currentIndex = videos.findIndex(v => v.id === selectedVideo.id);
        if (currentIndex > 0) {
            setSelectedVideo(videos[currentIndex - 1]);
        }
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
            {/* Back link */}
            <Link
                to="/skills"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#042C89] hover:underline"
            >
                <ArrowLeft size={16} />
                <span>Back to Skills tracker</span>
            </Link>

            {/* HERO BANNER */}
            <div className="relative overflow-hidden rounded-3xl bg-[#FFDE14] p-6 sm:p-8 lg:p-10 text-[#042C89] shadow-xs min-h-[220px] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                {/* Organic wave shape on right */}
                <svg
                    className="absolute inset-0 w-full h-full pointer-events-none hidden md:block"
                    viewBox="0 0 1000 300"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    <path
                        d="M530 0 C 440 90, 480 200, 600 300 L 1000 300 L 1000 0 Z"
                        fill="#00D084"
                    />
                </svg>

                {/* Left content */}
                <div className="relative z-10 max-w-lg py-1">
                    <span className="text-[11px] sm:text-[12px] font-bold text-[#042C89] uppercase tracking-wider block mb-2">
                        BEGINNERS · SKILL 2 OF 12
                    </span>
                    <h1 className="text-[32px] sm:text-[38px] lg:text-[42px] font-recline font-bold leading-tight text-[#042C89]">
                        Play like
                    </h1>
                    <div className="text-[44px] sm:text-[52px] lg:text-[58px] font-gasoek font-normal text-[#042C89] tracking-tight leading-none mb-3">
                        Neymar.
                    </div>
                    <p className="text-xs sm:text-[13px] font-bold text-[#042C89]">
                        Block 1 | Neymar Jr. | 6 videos | 15 mins
                    </p>
                </div>

                {/* Right decorative kids graphic */}
                <div className="relative z-10 self-end -mb-6 sm:-mb-8 lg:-mb-10 shrink-0 hidden md:block">
                    <img
                        src="/Samba-connect-images/photo-kids-soccer-team-dribbling.png"
                        alt="Soccer training"
                        className="h-44 lg:h-52 object-contain"
                    />
                </div>
            </div>

            {/* PROGRESS SUMMARY */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <h3 className="text-base sm:text-lg font-bold text-[#042C89]">
                    Leo&rsquo;s progress
                </h3>
                <div className="flex items-center gap-3">
                    <div className="w-40 sm:w-56 h-2 sm:h-2.5 bg-[#E8EDF5] rounded-full overflow-hidden">
                        <div
                            className="h-full bg-[#FFDE14] rounded-full transition-all"
                            style={{ width: '50%' }}
                        />
                    </div>
                    <span className="text-xs font-bold text-[#797A88]">50% complete</span>
                </div>
            </div>

            {/* VIDEO LIST */}
            <div className="space-y-4">
                {videos.map((vid) => (
                    <div
                        key={vid.id}
                        onClick={() => handleOpenVideo(vid)}
                        className="bg-white rounded-3xl p-4 sm:p-5 border border-[#D9DEEF] shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-md transition-all cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6"
                    >
                        {/* Thumbnail & Video Info */}
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                            {/* Video Thumbnail */}
                            <div
                                className="w-28 sm:w-36 h-20 sm:h-22 rounded-2xl relative overflow-hidden shrink-0 shadow-2xs group"
                                style={{ backgroundColor: vid.baseColor }}
                            >
                                <svg
                                    className="absolute inset-0 w-full h-full pointer-events-none"
                                    viewBox="0 0 160 100"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M90 0 C 70 35, 80 70, 105 100 L 160 100 L 160 0 Z"
                                        fill={vid.waveColor}
                                    />
                                </svg>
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
                                <h4 className="text-[15px] sm:text-base font-bold text-[#042C89] truncate">
                                    {vid.number} · {vid.title}
                                </h4>
                                <p className="text-xs text-[#797A88] font-medium truncate">
                                    {vid.description}
                                </p>
                                <div className="flex items-center gap-3 pt-1">
                                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#042C89]">
                                        <Clock size={13} className="text-[#00A6E3]" />
                                        <span>{vid.duration}</span>
                                    </span>
                                    <div className="w-24 sm:w-32 h-1.5 sm:h-2 bg-[#E8EDF5] rounded-full overflow-hidden">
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
                                    <span className="text-[11px] font-bold text-[#797A88]">
                                        {vid.progress}%
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* "Leo can..." Checklist */}
                        <div className="w-full md:w-56 lg:w-64 shrink-0 pl-0 md:pl-2">
                            <span className="text-[11px] font-medium text-[#797A88] block mb-1.5">
                                Leo can...
                            </span>
                            <div className="space-y-1.5">
                                {vid.checklist.map((item, idx) => (
                                    <div key={idx} className="flex items-center gap-2 text-xs font-medium">
                                        {item.checked ? (
                                            <div className="w-4 h-4 rounded-full bg-[#00D084] text-white flex items-center justify-center shrink-0">
                                                <Check size={11} strokeWidth={3.5} />
                                            </div>
                                        ) : (
                                            <div className="w-4 h-4 rounded-full border-2 border-[#D9DEEF] bg-white shrink-0" />
                                        )}
                                        <span className={item.checked ? 'text-[#042C89]' : 'text-[#797A88]'}>
                                            {item.text}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Action Button */}
                        <div className="shrink-0 self-stretch sm:self-auto flex items-center justify-end">
                            {vid.status === 'completed' && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenVideo(vid);
                                    }}
                                    className="h-10 sm:h-11 px-5 sm:px-6 rounded-full bg-[#00D084] hover:bg-[#00ba76] text-white font-bold text-xs sm:text-[13px] inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                >
                                    <Check size={14} strokeWidth={3} />
                                    <span>Completed</span>
                                </button>
                            )}
                            {vid.status === 'continue' && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenVideo(vid);
                                    }}
                                    className="h-10 sm:h-11 px-5 sm:px-6 rounded-full bg-[#FFDE14] hover:bg-[#ebd010] text-[#042C89] font-bold text-xs sm:text-[13px] inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                >
                                    <Play size={13} className="fill-[#042C89]" />
                                    <span>Continue</span>
                                </button>
                            )}
                            {vid.status === 'start' && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenVideo(vid);
                                    }}
                                    className="h-10 sm:h-11 px-5 sm:px-6 rounded-full bg-[#042C89] hover:bg-[#032066] text-white font-bold text-xs sm:text-[13px] inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                >
                                    <Play size={13} className="fill-white" />
                                    <span>Start video</span>
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Video Player Modal */}
            <VideoPlayerModal
                isOpen={Boolean(selectedVideo)}
                onClose={() => setSelectedVideo(null)}
                video={selectedVideo}
                onNext={handleNextVideo}
                onPrevious={handlePreviousVideo}
            />
        </div>
    );
};

export default SkillDetail;
