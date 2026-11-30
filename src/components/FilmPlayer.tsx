import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Languages,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import { renderFilmFrame } from '../lib/filmRenderer';
import { cleanSubtitleText } from '../lib/textUtils';
import {
  BeatAudioClip,
  ExpressionItem,
  QuizQuestion,
  SceneConfig,
  StoryboardBeat,
} from '../types';
import { ExpressionQuiz } from './ExpressionQuiz';

interface FilmPlayerProps {
  beats: StoryboardBeat[];
  scene: SceneConfig;
  expressions?: ExpressionItem[];
  audioClips: Record<string, BeatAudioClip>;
  envelopes: Record<string, number[]>;
  quizQuestions?: QuizQuestion[];
  isLoadingQuiz?: boolean;
  quizError?: string | null;
  onRetryQuizRequest?: () => void;
  externalSeekSec?: number | null;
  onSeekHandled?: () => void;
}

export const FilmPlayer: React.FC<FilmPlayerProps> = ({
  beats,
  scene,
  expressions = [],
  audioClips,
  envelopes,
  quizQuestions = [],
  isLoadingQuiz = false,
  quizError = null,
  onRetryQuizRequest,
  externalSeekSec,
  onSeekHandled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);
  const activeAudioBeatIdRef = useRef<string | null>(null);
  const clipStopAtRef = useRef<number | null>(null);
  const quizSectionRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showKoreanSub, setShowKoreanSub] = useState(true);
  const [showCredits, setShowCredits] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);

  const totalDuration = 30;
  const creditsDurationMs = 5600;

  const coveredExpressions = useMemo(() => {
    const seen = new Set<string>();
    const list: { expression: string; meaningKo?: string }[] = [];

    const lookupMeaning = (expr: string) => {
      const normalized = expr.trim().toLowerCase();
      return expressions.find(
        (item) => item.expression.trim().toLowerCase() === normalized
      )?.meaningKo;
    };

    for (const beat of beats) {
      for (const expr of beat.expressionsUsed || []) {
        const clean = expr.trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        list.push({ expression: clean, meaningKo: lookupMeaning(clean) });
      }
    }

    if (list.length === 0) {
      for (const item of expressions) {
        const clean = item.expression.trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        list.push({ expression: clean, meaningKo: item.meaningKo });
      }
    }

    return list;
  }, [beats, expressions]);

  const finishCreditsToQuiz = () => {
    setShowCredits(false);
    setShowQuiz(true);
    setTimeout(() => {
      quizSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 120);
  };

  useEffect(() => {
    if (!showCredits) return;
    const timer = window.setTimeout(() => {
      finishCreditsToQuiz();
    }, creditsDurationMs);
    return () => window.clearTimeout(timer);
  }, [showCredits]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    activeAudioBeatIdRef.current = null;
  };

  const playAudioForTime = (t: number, muted: boolean) => {
    const beat =
      beats.find((b) => t >= b.startSec && t < b.endSec) ||
      beats[beats.length - 1];
    if (!beat) return;

    const clip = audioClips[beat.id];
    const offset = t - beat.startSec;

    if (activeAudioBeatIdRef.current !== beat.id) {
      stopAudio();
      if (clip?.audioDataUrl && offset < (clip.durationSec || 7)) {
        const audio = new Audio(clip.audioDataUrl);
        audio.muted = muted;
        audio.currentTime = Math.max(0, offset);
        audio.play().catch(() => {
          // Ignore browser autoplay restrictions until user clicks Play
        });
        audioRef.current = audio;
        activeAudioBeatIdRef.current = beat.id;
      }
    } else if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  };

  const drawAtTime = (t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clamped = Math.max(0, Math.min(totalDuration - 0.001, t));
    const activeBeat =
      beats.find((b) => clamped >= b.startSec && clamped < b.endSec) ||
      beats[beats.length - 1];
    if (!activeBeat) return;

    const beatDuration = activeBeat.endSec - activeBeat.startSec;
    const beatProgress = Math.max(
      0,
      Math.min(1, (clamped - activeBeat.startSec) / Math.max(1, beatDuration))
    );

    const env = envelopes[activeBeat.id] || [];
    const clipDur = audioClips[activeBeat.id]?.durationSec || beatDuration;
    const beatElapsed = clamped - activeBeat.startSec;
    let mouth = 0;
    if (isPlaying && beatElapsed <= clipDur && env.length > 0) {
      const idx = Math.min(
        env.length - 1,
        Math.floor((beatElapsed / Math.max(0.1, clipDur)) * env.length)
      );
      mouth = env[idx] || 0;
    }

    renderFilmFrame({
      ctx,
      width: canvas.width,
      height: canvas.height,
      beat: activeBeat,
      scene,
      beatProgress,
      globalTimeSec: clamped,
      mouthOpenChar1:
        activeBeat.speaker === 'char1' || activeBeat.speaker === 'both'
          ? mouth
          : 0,
      mouthOpenChar2:
        activeBeat.speaker === 'char2' || activeBeat.speaker === 'both'
          ? mouth
          : 0,
      hideCanvasSubtitles: true,
    });
  };

  // Initial static render & redraw when beats/scene change
  useEffect(() => {
    drawAtTime(currentTimeRef.current);
  }, [beats, scene, isPlaying, envelopes, audioClips]);

  // Handle external seek (e.g., clicking a beat card to preview)
  useEffect(() => {
    if (externalSeekSec !== null && externalSeekSec !== undefined) {
      stopAudio();
      setShowCredits(false);
      clipStopAtRef.current = null;
      currentTimeRef.current = externalSeekSec;
      setCurrentTime(externalSeekSec);
      setIsPlaying(true);
      playAudioForTime(externalSeekSec, isMuted);
      onSeekHandled?.();
    }
  }, [externalSeekSec]);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    lastFrameTimeRef.current = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameTimeRef.current) / 1000);
      lastFrameTimeRef.current = now;

      const nextTime = currentTimeRef.current + dt;
      const stopTarget = clipStopAtRef.current;

      // Bounded hint clip replay finished
      if (stopTarget !== null && nextTime >= stopTarget) {
        clipStopAtRef.current = null;
        currentTimeRef.current = stopTarget;
        setCurrentTime(stopTarget);
        setIsPlaying(false);
        stopAudio();
        drawAtTime(Math.max(0, stopTarget - 0.02));
        return;
      }

      // Full 30s video finished -> roll cinematic ending credits before showing quiz
      if (nextTime >= totalDuration) {
        clipStopAtRef.current = null;
        currentTimeRef.current = totalDuration;
        setCurrentTime(totalDuration);
        setIsPlaying(false);
        stopAudio();
        drawAtTime(totalDuration - 0.01);
        setShowQuiz(false);
        setShowCredits(true);
        return;
      }

      currentTimeRef.current = nextTime;
      setCurrentTime(nextTime);
      playAudioForTime(nextTime, isMuted);
      drawAtTime(nextTime);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, isMuted, beats, scene, audioClips, envelopes]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const togglePlay = () => {
    setShowCredits(false);
    if (isPlaying) {
      setIsPlaying(false);
      stopAudio();
    } else {
      clipStopAtRef.current = null;
      if (currentTimeRef.current >= totalDuration - 0.1) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
      }
      setIsPlaying(true);
      playAudioForTime(currentTimeRef.current, isMuted);
    }
  };

  const handleRestart = () => {
    stopAudio();
    setShowCredits(false);
    clipStopAtRef.current = null;
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
    playAudioForTime(0, isMuted);
  };

  const handleReplayClip = (startSec: number, endSec: number) => {
    stopAudio();
    setShowCredits(false);
    clipStopAtRef.current = endSec;
    currentTimeRef.current = startSec;
    setCurrentTime(startSec);
    setIsPlaying(true);
    playAudioForTime(startSec, isMuted);
  };

  const handleScrub = (val: number) => {
    stopAudio();
    setShowCredits(false);
    clipStopAtRef.current = null;
    currentTimeRef.current = val;
    setCurrentTime(val);
    drawAtTime(val);
    if (isPlaying) {
      playAudioForTime(val, isMuted);
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (audioRef.current) {
      audioRef.current.muted = next;
    }
  };

  const currentBeat =
    beats.find((b) => currentTime >= b.startSec && currentTime < b.endSec) ||
    beats[beats.length - 1];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#DED9CE] bg-white overflow-hidden">
        {/* 16:9 Video Canvas Stage + Standard Block Subtitle Overlay */}
        <div className="relative bg-[#1B1F1D] aspect-video w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            onClick={togglePlay}
            className="w-full h-full object-contain cursor-pointer block"
          />

          {/* Bottom Gradient Scrim + Standard Block Subtitles */}
          {currentBeat && !showCredits && (
            <div
              onClick={togglePlay}
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-4 sm:px-10 pt-10 pb-3 sm:pb-5"
            >
              <p
                style={{
                  display: 'block',
                  textAlign: 'center',
                  whiteSpace: 'normal',
                  wordBreak: 'keep-all',
                  textShadow:
                    '0 2px 6px rgba(0, 0, 0, 0.95), 0 0 2px rgba(0, 0, 0, 0.95)',
                }}
                className="mx-auto max-w-[92%] text-sm sm:text-xl md:text-2xl font-bold text-white leading-snug line-clamp-2"
              >
                {cleanSubtitleText(
                  currentBeat.subtitle || currentBeat.englishLine
                )}
              </p>

              {currentBeat.koreanTranslation && (
                <p
                  aria-hidden={!showKoreanSub}
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    whiteSpace: 'normal',
                    wordBreak: 'keep-all',
                    textShadow: '0 1px 4px rgba(0, 0, 0, 0.95)',
                  }}
                  className={`mx-auto max-w-[92%] mt-1 text-xs sm:text-sm md:text-base font-medium text-[#D4D9D6] leading-snug transition-all duration-200 ${
                    showKoreanSub ? 'opacity-100 visible' : 'opacity-0 invisible'
                  }`}
                >
                  {cleanSubtitleText(currentBeat.koreanTranslation)}
                </p>
              )}
            </div>
          )}

          {/* Cinematic Rolling Ending Credits Overlay */}
          {showCredits && (
            <div
              role="region"
              aria-label="Ending credits"
              className="absolute inset-0 z-20 bg-[#0B0F0D]/92 backdrop-blur-sm overflow-hidden flex flex-col items-center justify-center"
            >
              {/* Top & Bottom Fade Masks */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-14 sm:h-20 bg-gradient-to-b from-[#0B0F0D] to-transparent z-10" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:h-24 bg-gradient-to-t from-[#0B0F0D] to-transparent z-10" />

              <motion.div
                initial={{ y: '75%' }}
                animate={{ y: '-105%' }}
                transition={{ duration: 5.5, ease: 'linear' }}
                className="w-full min-h-full flex flex-col items-center justify-center px-6 py-8 text-center text-[#F5F3EE] space-y-5 sm:space-y-6"
              >
                <div className="space-y-1.5 max-w-xl">
                  <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.25em] text-[#8CC5B5]">
                    My30sCut · Ending Credits
                  </p>
                  <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                    {scene.place || '30-Second English Story'}
                  </h2>
                  {scene.situation && (
                    <p className="text-xs sm:text-sm text-[#B8C0BC] line-clamp-2">
                      {scene.situation}
                    </p>
                  )}
                </div>

                <div className="text-xs sm:text-sm text-[#C7CECA] space-y-0.5">
                  <p>
                    <span className="text-[#8E9893] uppercase tracking-wider text-[11px] mr-2">
                      Starring
                    </span>
                    <span className="font-medium text-white">
                      {scene.characters[0].name} &amp; {scene.characters[1].name}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#8E9893] uppercase tracking-wider text-[11px] mr-2">
                      Script
                    </span>
                    <span className="font-medium text-white">
                      {scene.authorName.trim() || 'Yoo Jihyun'}
                    </span>
                  </p>
                </div>

                {coveredExpressions.length > 0 && (
                  <div className="space-y-2 max-w-lg w-full">
                    <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#8CC5B5]">
                      Key Expressions Covered
                    </p>
                    <ul className="space-y-1 text-xs sm:text-sm text-[#EAE6DD]">
                      {coveredExpressions.map((item) => (
                        <li
                          key={item.expression}
                          className="leading-snug flex flex-wrap items-baseline justify-center gap-x-2"
                        >
                          <span className="font-semibold text-white">
                            &ldquo;{item.expression}&rdquo;
                          </span>
                          {item.meaningKo && (
                            <span className="text-[#A8B2AD] text-[11px] sm:text-xs">
                              {item.meaningKo}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-2 space-y-1">
                  <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#8CC5B5]">
                    Created with AI Studio
                  </p>
                </div>
              </motion.div>

              <button
                type="button"
                onClick={finishCreditsToQuiz}
                className="absolute bottom-3 right-3 sm:bottom-5 sm:right-5 z-30 min-h-[40px] px-4 py-2 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-semibold text-white backdrop-blur-md transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Skip Credits (크레딧 건너뛰기)</span>
                <SkipForward className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Player Controls */}
        <div className="p-4 sm:p-5 space-y-4 bg-white border-t border-[#ECE7DD]">
          {/* Timeline Scrubber */}
          <div className="space-y-2">
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={currentTime}
              aria-label="Video timeline position"
              onChange={(e) => handleScrub(Number(e.target.value))}
              className="w-full h-2.5 rounded-lg appearance-none bg-[#E6E1D6] accent-[#2D6A5B] cursor-pointer"
            />
            <div className="flex items-center justify-between text-sm font-medium text-[#525B56] tabular-nums">
              <span>
                0:{String(Math.floor(currentTime)).padStart(2, '0')} / 0:30
              </span>
              <span>
                {currentBeat
                  ? `Beat ${currentBeat.beatNumber} · ${currentBeat.phase}`
                  : 'Ready'}
              </span>
            </div>
          </div>

          {/* Transport, Korean Subtitle Toggle & Beat Jump Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={togglePlay}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#2D6A5B] text-base font-semibold text-white hover:bg-[#235549] transition-colors flex items-center gap-2 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-5 h-5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" aria-hidden="true" />
                    <span>Play 30s Film</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart from 0 seconds"
                className="min-h-[48px] min-w-[48px] px-3.5 py-2.5 rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] text-[#2E3531] hover:bg-[#EFECE6] transition-colors flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute voice' : 'Mute voice'}
                className="min-h-[48px] min-w-[48px] px-3.5 py-2.5 rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] text-[#2E3531] hover:bg-[#EFECE6] transition-colors flex items-center justify-center cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                )}
              </button>

              {/* Korean Subtitle Translation Toggle */}
              <button
                type="button"
                aria-pressed={showKoreanSub}
                onClick={() => setShowKoreanSub((prev) => !prev)}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors flex items-center gap-2.5 whitespace-nowrap cursor-pointer ${
                  showKoreanSub
                    ? 'border-[#2D6A5B] bg-[#E6F0EC] text-[#1D4D41]'
                    : 'border-[#D4CFC4] bg-[#FAF8F4] text-[#525B56] hover:bg-[#EFECE6]'
                }`}
              >
                <Languages className="w-4 h-4" aria-hidden="true" />
                <span>한국어 해석</span>
                <span
                  aria-hidden="true"
                  className={`inline-flex items-center w-9 h-5 rounded-full p-0.5 transition-colors ${
                    showKoreanSub ? 'bg-[#2D6A5B]' : 'bg-[#C7C1B5]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      showKoreanSub ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {beats.map((b) => {
                const active = currentBeat?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleScrub(b.startSec)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors tabular-nums cursor-pointer ${
                      active
                        ? 'border-[#2D6A5B] bg-[#E6F0EC] text-[#1D4D41]'
                        : 'border-[#DED9CE] bg-[#FAF8F4] text-[#525B56] hover:bg-[#EFECE6]'
                    }`}
                  >
                    {b.startSec}–{b.endSec}s
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Post-Video 3-Question Expression Quiz (auto-appears when 30s video finishes) */}
      {showQuiz && (
        <div ref={quizSectionRef}>
          <ExpressionQuiz
            questions={quizQuestions}
            isLoading={isLoadingQuiz}
            errorMsg={quizError}
            onReplayClip={handleReplayClip}
            onReplayVideo={handleRestart}
            onRetryQuizRequest={onRetryQuizRequest}
          />
        </div>
      )}
    </div>
  );
};
