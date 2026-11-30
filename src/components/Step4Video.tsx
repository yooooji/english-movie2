import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  BeatAudioClip,
  ExpressionItem,
  QuizQuestion,
  SceneConfig,
  StoryboardBeat,
} from '../types';
import { FilmPlayer } from './FilmPlayer';

interface Step4VideoProps {
  expressions: ExpressionItem[];
  beats: StoryboardBeat[];
  scene: SceneConfig;
  audioClips: Record<string, BeatAudioClip>;
  envelopes: Record<string, number[]>;
  quizQuestions: QuizQuestion[];
  isLoadingQuiz: boolean;
  quizError: string | null;
  onRetryQuizRequest: () => void;
  generatingBeatId: string | null;
  isGeneratingAll: boolean;
  errorMsg: string | null;
  onGenerateAllVoices: () => void;
  onRegenerateBeatVoice: (beat: StoryboardBeat) => void;
  onBack: () => void;
  onNext: () => void;
}

export const Step4Video: React.FC<Step4VideoProps> = ({
  expressions,
  beats,
  scene,
  audioClips,
  envelopes,
  quizQuestions,
  isLoadingQuiz,
  quizError,
  onRetryQuizRequest,
  generatingBeatId,
  isGeneratingAll,
  errorMsg,
  onGenerateAllVoices,
  onRegenerateBeatVoice,
  onBack,
  onNext,
}) => {
  const [seekSec, setSeekSec] = useState<number | null>(null);

  const readyCount = beats.filter((b) => Boolean(audioClips[b.id])).length;
  const allReady = readyCount === beats.length;

  return (
    <section aria-labelledby="step4-heading" className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm font-medium text-[#2D6A5B]">
            Step 4 of 5 · Voice & 30s Animated Clips
          </p>
          <h1
            id="step4-heading"
            className="text-3xl font-bold tracking-tight text-[#1F2421] sm:text-4xl [text-wrap:balance]"
          >
            Preview each beat & your 30-second video
          </h1>
          <p className="text-base leading-relaxed text-[#525B56] sm:text-lg">
            Rendered in <span className="font-semibold text-[#1F2421]">{scene.style}</span>{' '}
            with consistent characters ({scene.characters[0].name} &amp;{' '}
            {scene.characters[1].name}), natural English voice, and burned-in
            subtitles.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerateAllVoices}
          disabled={isGeneratingAll}
          className="min-h-[48px] px-5 py-2.5 rounded-xl border border-[#C7C1B5] bg-white text-sm sm:text-base font-semibold text-[#1F2421] hover:bg-[#EFECE6] disabled:opacity-60 transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
        >
          {isGeneratingAll ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Synthesizing Voices ({readyCount}/4)...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Regenerate All Voices</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#E5B4AE] bg-[#FDF1F0] px-5 py-4 text-base text-[#8C2D23] font-medium"
        >
          {errorMsg}
        </div>
      )}

      {/* Main 30-Second Unified Video Player */}
      <FilmPlayer
        beats={beats}
        scene={scene}
        expressions={expressions}
        audioClips={audioClips}
        envelopes={envelopes}
        quizQuestions={quizQuestions}
        isLoadingQuiz={isLoadingQuiz}
        quizError={quizError}
        onRetryQuizRequest={onRetryQuizRequest}
        externalSeekSec={seekSec}
        onSeekHandled={() => setSeekSec(null)}
      />

      {/* 4 Beat Clip Cards */}
      <div className="space-y-3">
        <h2 className="text-xl font-bold text-[#1F2421]">
          4 Sequential Beat Clips (0–30s)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {beats.map((beat) => {
            const clip = audioClips[beat.id];
            const isBusy = generatingBeatId === beat.id;

            return (
              <div
                key={beat.id}
                className="rounded-2xl border border-[#DED9CE] bg-white p-4 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#2D6A5B] tabular-nums">
                      {beat.startSec}–{beat.endSec}s · {beat.phase}
                    </span>
                    {isBusy ? (
                      <Loader2
                        className="w-4 h-4 animate-spin text-[#2D6A5B]"
                        aria-label="Generating voice"
                      />
                    ) : clip ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[#2D6A5B]"
                        aria-label="Clip ready"
                      />
                    ) : null}
                  </div>
                  <p className="text-sm text-[#3D4540] line-clamp-3 leading-snug">
                    &ldquo;{beat.englishLine}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSeekSec(beat.startSec)}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF8F4] border border-[#D4CFC4] text-sm font-semibold text-[#1F2421] hover:bg-[#EFECE6] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4 text-[#2D6A5B]" aria-hidden="true" />
                    <span>Play Beat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRegenerateBeatVoice(beat)}
                    disabled={isBusy || isGeneratingAll}
                    aria-label={`Regenerate voice for beat ${beat.beatNumber}`}
                    className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-[#D4CFC4] bg-white text-[#525B56] hover:bg-[#EFECE6] disabled:opacity-50 transition-colors flex items-center justify-center cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[52px] px-6 py-3 rounded-xl border border-[#C7C1B5] bg-white text-base font-semibold text-[#1F2421] hover:bg-[#EFECE6] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Back to Storyboard</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!allReady && isGeneratingAll}
          className="min-h-[54px] px-8 py-3.5 rounded-xl bg-[#2D6A5B] text-base sm:text-lg font-semibold text-white hover:bg-[#235549] disabled:bg-[#7CA399] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <span>Next: Final Cut & Download</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
