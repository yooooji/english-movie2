import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  checkExpressionCoverage,
  cleanSubtitleText,
  countTotalScriptWords,
  findMatchesInLine,
} from '../lib/textUtils';
import {
  ExpressionItem,
  SceneConfig,
  SpeakerRole,
  StoryboardBeat,
} from '../types';

interface Step3StoryboardProps {
  expressions: ExpressionItem[];
  scene: SceneConfig;
  beats: StoryboardBeat[];
  regeneratingBeatIndex: number | null;
  errorMsg: string | null;
  onUpdateBeat: (index: number, nextBeat: StoryboardBeat) => void;
  onRegenerateBeat: (index: number) => void;
  onBack: () => void;
  onNext: () => void;
}

const HighlightedLine: React.FC<{
  text: string;
  expressions: string[];
}> = ({ text, expressions }) => {
  const ranges = findMatchesInLine(text, expressions);
  if (ranges.length === 0) {
    return <span>{text}</span>;
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;

  ranges.forEach((range, idx) => {
    if (range.start > cursor) {
      parts.push(
        <span key={`plain-${idx}`}>{text.slice(cursor, range.start)}</span>
      );
    }
    parts.push(
      <mark
        key={`hl-${idx}`}
        className="bg-[#DCECE6] text-[#144438] font-bold px-1.5 py-0.5 rounded-md"
      >
        {text.slice(range.start, range.end)}
      </mark>
    );
    cursor = range.end;
  });

  if (cursor < text.length) {
    parts.push(<span key="tail">{text.slice(cursor)}</span>);
  }

  return <>{parts}</>;
};

export const Step3Storyboard: React.FC<Step3StoryboardProps> = ({
  expressions,
  scene,
  beats,
  regeneratingBeatIndex,
  errorMsg,
  onUpdateBeat,
  onRegenerateBeat,
  onBack,
  onNext,
}) => {
  const [editingBeatId, setEditingBeatId] = useState<string | null>(null);

  const validExprs = expressions.filter((e) => e.expression.trim().length > 0);
  const exprStrings = validExprs.map((e) => e.expression);
  const totalWords = countTotalScriptWords(beats);
  const wordCountOptimal = totalWords >= 60 && totalWords <= 70;
  const coverage = checkExpressionCoverage(beats, validExprs);
  const missingCount = coverage.filter((c) => !c.covered).length;

  const getSpeakerLabel = (speaker: SpeakerRole) => {
    if (speaker === 'char1') return scene.characters[0].name;
    if (speaker === 'char2') return scene.characters[1].name;
    return `${scene.characters[0].name} & ${scene.characters[1].name}`;
  };

  return (
    <section aria-labelledby="step3-heading" className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <p className="text-sm font-medium text-[#2D6A5B]">
          Step 3 of 5 · 30-Second Storyboard (4 Beats)
        </p>
        <h1
          id="step3-heading"
          className="text-3xl font-bold tracking-tight text-[#1F2421] sm:text-4xl [text-wrap:balance]"
        >
          Review, edit, or regenerate any beat
        </h1>
        <p className="text-base leading-relaxed text-[#525B56] sm:text-lg">
          Every typed expression is highlighted below. Keep the total spoken
          script around 60–70 words for comfortable 30-second pacing.
        </p>
      </div>

      {/* Script Budget & Expression Coverage Panel */}
      <div className="rounded-2xl border border-[#DED9CE] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-base sm:text-lg font-bold text-[#1F2421]">
            {wordCountOptimal ? (
              <CheckCircle2 className="w-5 h-5 text-[#2D6A5B]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
            )}
            <span className="tabular-nums">
              Total Spoken Words: {totalWords} words
            </span>
            <span className="text-sm font-medium text-[#525B56]">
              (Target: 60–70 words)
            </span>
          </div>

          <div className="text-sm sm:text-base font-semibold text-[#1F2421]">
            {missingCount === 0 ? (
              <span className="text-[#2D6A5B] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                All {coverage.length} expressions included
              </span>
            ) : (
              <span className="text-[#B45309] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                {missingCount} expression{missingCount > 1 ? 's' : ''} missing from lines
              </span>
            )}
          </div>
        </div>

        {/* Unboxed Expression Coverage List */}
        <div className="border-t border-[#ECE7DD] pt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {coverage.map((c) => (
            <div key={c.item.id} className="flex items-center gap-1.5">
              {c.covered ? (
                <span className="font-bold text-[#2D6A5B]" aria-hidden="true">
                  ✓
                </span>
              ) : (
                <span className="font-bold text-[#B45309]" aria-hidden="true">
                  !
                </span>
              )}
              <span
                className={
                  c.covered
                    ? 'font-semibold text-[#1F2421]'
                    : 'font-semibold text-[#8A3F08] underline decoration-dotted'
                }
              >
                {c.item.expression}
              </span>
              <span className="text-[#78807B]">({c.item.movie})</span>
            </div>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#E5B4AE] bg-[#FDF1F0] px-5 py-4 text-base text-[#8C2D23] font-medium"
        >
          {errorMsg}
        </div>
      )}

      {/* 4 Beat Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {beats.map((beat, idx) => {
          const isEditing = editingBeatId === beat.id;
          const isRegenerating = regeneratingBeatIndex === idx;

          return (
            <article
              key={beat.id}
              className="rounded-2xl border border-[#DED9CE] bg-white p-6 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                {/* Beat Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE7DD] pb-3.5">
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-[#2D6A5B] tabular-nums">
                      Beat {beat.beatNumber} · {beat.startSec}–{beat.endSec}s ·{' '}
                      {beat.phase}
                    </p>
                    <h2 className="text-xl font-bold text-[#1F2421] mt-0.5">
                      {getSpeakerLabel(beat.speaker)}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingBeatId(isEditing ? null : beat.id)
                      }
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isEditing
                          ? 'border-[#2D6A5B] bg-[#E6F0EC] text-[#1D4D41]'
                          : 'border-[#D4CFC4] bg-[#FAF8F4] text-[#2E3531] hover:bg-[#EFECE6]'
                      }`}
                    >
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                      <span>{isEditing ? 'Done' : 'Edit'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRegenerateBeat(idx)}
                      disabled={regeneratingBeatIndex !== null}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] text-sm font-semibold text-[#2E3531] hover:bg-[#EFECE6] disabled:opacity-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      {isRegenerating ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <RefreshCw className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>Regenerate</span>
                    </button>
                  </div>
                </div>

                {/* Scene Description */}
                <div>
                  <span className="block text-xs font-semibold text-[#66706A] mb-1">
                    Scene Description
                  </span>
                  {isEditing ? (
                    <textarea
                      rows={2}
                      value={beat.sceneDescription}
                      onChange={(e) =>
                        onUpdateBeat(idx, {
                          ...beat,
                          sceneDescription: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-3.5 py-2.5 text-base text-[#1F2421] focus:border-[#2D6A5B] focus:bg-white focus:outline-none"
                    />
                  ) : (
                    <p className="text-base text-[#3D4540] leading-relaxed">
                      {beat.sceneDescription}
                    </p>
                  )}
                </div>

                {/* Speaker Selector when editing */}
                {isEditing && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#66706A] mr-1">
                      Speaker:
                    </span>
                    {(['char1', 'char2', 'both'] as SpeakerRole[]).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() =>
                          onUpdateBeat(idx, { ...beat, speaker: role })
                        }
                        className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-sm font-medium cursor-pointer ${
                          beat.speaker === role
                            ? 'border-[#2D6A5B] bg-[#E6F0EC] text-[#1D4D41]'
                            : 'border-[#D4CFC4] bg-white text-[#525B56]'
                        }`}
                      >
                        {getSpeakerLabel(role)}
                      </button>
                    ))}
                  </div>
                )}

                {/* English Dialogue Line (with highlighted expressions) */}
                <div>
                  <span className="block text-xs font-semibold text-[#66706A] mb-1">
                    English Dialogue
                  </span>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      value={beat.englishLine}
                      onChange={(e) => {
                        const line = e.target.value;
                        onUpdateBeat(idx, {
                          ...beat,
                          englishLine: line,
                          subtitle: cleanSubtitleText(line),
                        });
                      }}
                      className="w-full rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-3.5 py-2.5 text-base font-medium text-[#1F2421] focus:border-[#2D6A5B] focus:bg-white focus:outline-none"
                    />
                  ) : (
                    <p className="text-lg font-medium text-[#1F2421] leading-relaxed">
                      <HighlightedLine
                        text={cleanSubtitleText(beat.englishLine)}
                        expressions={exprStrings}
                      />
                    </p>
                  )}
                </div>

                {/* Korean Translation when editing */}
                {isEditing && (
                  <div>
                    <span className="block text-xs font-semibold text-[#66706A] mb-1">
                      Korean Translation (한국어 해석)
                    </span>
                    <input
                      type="text"
                      value={beat.koreanTranslation || ''}
                      onChange={(e) =>
                        onUpdateBeat(idx, {
                          ...beat,
                          koreanTranslation: e.target.value,
                        })
                      }
                      placeholder="자연스러운 한국어 번역을 입력하세요"
                      className="w-full min-h-[46px] rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-3.5 py-2 text-base text-[#1F2421] focus:border-[#2D6A5B] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {/* Burned-in Subtitle Preview */}
                <div className="rounded-xl bg-[#242A27] px-4 py-3 text-center">
                  <span className="block text-[11px] font-medium text-[#A9B3AD] mb-1">
                    Subtitle Preview (Max 2 Lines + 한국어 해석)
                  </span>
                  <p
                    style={{
                      display: 'block',
                      textAlign: 'center',
                      whiteSpace: 'normal',
                      wordBreak: 'keep-all',
                    }}
                    className="text-sm sm:text-base font-bold text-white leading-snug"
                  >
                    {cleanSubtitleText(beat.subtitle || beat.englishLine)}
                  </p>
                  {beat.koreanTranslation && (
                    <p
                      style={{
                        display: 'block',
                        textAlign: 'center',
                        whiteSpace: 'normal',
                        wordBreak: 'keep-all',
                      }}
                      className="text-xs sm:text-sm font-medium text-[#C8CECA] mt-1.5 leading-snug"
                    >
                      {cleanSubtitleText(beat.koreanTranslation)}
                    </p>
                  )}
                </div>
              </div>

              {/* Used Expressions & Movies */}
              <div className="border-t border-[#ECE7DD] pt-3 text-sm text-[#525B56] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-[#2E3531]">
                  Expressions:
                </span>
                <span>
                  {beat.expressionsUsed.length > 0
                    ? beat.expressionsUsed.join(' · ')
                    : '—'}
                </span>
                {beat.movies.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>From {beat.movies.join(' / ')}</span>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Navigation Footer */}
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[52px] px-6 py-3 rounded-xl border border-[#C7C1B5] bg-white text-base font-semibold text-[#1F2421] hover:bg-[#EFECE6] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Back to Scene & Style</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="min-h-[54px] px-8 py-3.5 rounded-xl bg-[#2D6A5B] text-base sm:text-lg font-semibold text-white hover:bg-[#235549] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <span>Create 30s Animated Video</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
