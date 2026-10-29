import React, { useState } from 'react';
import { X, Play, Pause, ArrowRight, Check } from 'lucide-react';

const VideoPlayerModal = ({ isOpen, onClose, video, onNext, onPrevious }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [skillsChecked, setSkillsChecked] = useState({
        inside: true,
        outside: false,
    });

    if (!isOpen || !video) return null;

    const currentTitle = `${video.number || 'Video 3'} · ${video.title || 'Inside, outside'}`;
    const currentCategory = video.category || 'Change direction · Beginners';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
            <div className="bg-white w-full max-w-xl sm:max-w-2xl rounded-3xl p-6 sm:p-7 shadow-2xl relative overflow-hidden max-h-[95vh] flex flex-col justify-between">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 sm:top-6 sm:right-6 w-8 h-8 rounded-full bg-[#F4F6FA] hover:bg-gray-200 text-[#042C89] flex items-center justify-center transition-colors cursor-pointer"
                >
                    <X size={16} strokeWidth={2.5} />
                </button>

                {/* Header */}
                <div className="mb-4 pr-10">
                    <h2 className="text-lg sm:text-xl font-bold text-[#042C89] leading-tight">
                        {currentTitle}
                    </h2>
                    <p className="text-xs text-[#797A88] font-medium mt-0.5">
                        {currentCategory}
                    </p>
                </div>

                {/* Video Player Display */}
                <div className="relative w-full aspect-video rounded-2xl sm:rounded-3xl overflow-hidden bg-[#00D084] shadow-sm mb-4 flex flex-col justify-between">
                    {/* Organic wave shape */}
                    <svg
                        className="absolute inset-0 w-full h-full pointer-events-none"
                        viewBox="0 0 500 280"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                    >
                        <path
                            d="M260 0 C 220 90, 240 180, 290 280 L 500 280 L 500 0 Z"
                            fill="#7AD74F"
                        />
                    </svg>

                    {/* Cutout boys layered on wave */}
                    <img
                        src="/Samba-connect-images/photo-kids-soccer-team-dribbling.png"
                        alt=""
                        className="absolute right-0 bottom-0 h-[88%] w-auto object-contain object-bottom pointer-events-none"
                    />

                    {/* Top graphic title */}
                    <div className="relative z-10 p-5">
                        <div className="flex items-stretch gap-2.5">
                            <div className="w-[3px] rounded-full bg-[#FFDE14]" />
                            <div className="text-white font-recline font-bold text-2xl sm:text-3xl leading-tight">
                                <span className="block">Inside,</span>
                                <span className="block">outside.</span>
                            </div>
                        </div>
                    </div>

                    {/* Big Center Play Button */}
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                        <button
                            type="button"
                            onClick={() => setIsPlaying(!isPlaying)}
                            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white text-[#042C89] hover:scale-105 flex items-center justify-center shadow-lg transition-transform cursor-pointer"
                        >
                            {isPlaying ? <Pause size={22} className="fill-[#042C89]" /> : <Play size={22} className="fill-[#042C89] ml-1" />}
                        </button>
                    </div>

                    {/* Bottom Video Controls */}
                    <div className="relative z-10 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-6 pb-3 px-4 sm:px-5 space-y-2">
                        {/* Seekbar with thumb */}
                        <div className="w-full h-1.5 bg-white/40 rounded-full relative cursor-pointer">
                            <div className="h-full bg-[#FFDE14] rounded-full" style={{ width: '60%' }} />
                            <div
                                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#FFDE14] shadow-xs"
                                style={{ left: '60%' }}
                            />
                        </div>

                        <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-white">
                            <span>3:01 / 5:00</span>
                            <button
                                onClick={() => setIsPlaying(!isPlaying)}
                                type="button"
                                className="hover:text-white cursor-pointer"
                            >
                                <Play size={12} className="fill-white" />
                            </button>
                            <button type="button" className="hover:text-white cursor-pointer">
                                Full screen
                            </button>
                        </div>
                    </div>
                </div>

                {/* Skill Verification Checklists */}
                <div className="space-y-3 mb-5">
                    <div>
                        <h4 className="text-sm sm:text-base font-bold text-[#042C89]">
                            Move the ball with both sides of the foot.
                        </h4>
                        <p className="text-xs text-[#797A88] font-medium mt-0.5">
                            Practise for 5 minutes a day. Tick the skills once Leo can do them.
                        </p>
                    </div>

                    <div className="space-y-2 pt-1">
                        <button
                            type="button"
                            onClick={() => setSkillsChecked(prev => ({ ...prev, inside: !prev.inside }))}
                            className="flex items-center gap-2.5 cursor-pointer select-none text-left"
                        >
                            {skillsChecked.inside ? (
                                <div className="w-4.5 h-4.5 rounded bg-[#00D084] text-white flex items-center justify-center shrink-0">
                                    <Check size={12} strokeWidth={3.5} />
                                </div>
                            ) : (
                                <div className="w-4.5 h-4.5 rounded border-2 border-[#D9DEEF] bg-white shrink-0" />
                            )}
                            <span className="text-xs sm:text-[13px] font-bold text-[#042C89]">
                                Leo can: uses the inside of the foot
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setSkillsChecked(prev => ({ ...prev, outside: !prev.outside }))}
                            className="flex items-center gap-2.5 cursor-pointer select-none text-left"
                        >
                            {skillsChecked.outside ? (
                                <div className="w-4.5 h-4.5 rounded bg-[#00D084] text-white flex items-center justify-center shrink-0">
                                    <Check size={12} strokeWidth={3.5} />
                                </div>
                            ) : (
                                <div className="w-4.5 h-4.5 rounded border-2 border-[#D9DEEF] bg-white shrink-0" />
                            )}
                            <span className="text-xs sm:text-[13px] font-bold text-[#042C89]">
                                Leo can: uses the outside of the foot
                            </span>
                        </button>
                    </div>
                </div>

                {/* Navigation Buttons */}
                <div className="flex items-center justify-between gap-4 pt-3">
                    <button
                        type="button"
                        onClick={onPrevious || onClose}
                        className="px-7 sm:px-8 py-2.5 rounded-full border-2 border-[#042C89] hover:bg-[#042C89]/5 text-[#042C89] text-xs sm:text-[13px] font-bold transition-all cursor-pointer"
                    >
                        Previous
                    </button>
                    <button
                        type="button"
                        onClick={onNext || onClose}
                        className="inline-flex items-center gap-2 px-7 sm:px-8 py-2.5 rounded-full bg-[#042C89] hover:bg-[#032066] text-white text-xs sm:text-[13px] font-bold transition-all cursor-pointer shadow-xs"
                    >
                        <span>Next video</span>
                        <ArrowRight size={15} strokeWidth={2.5} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VideoPlayerModal;
