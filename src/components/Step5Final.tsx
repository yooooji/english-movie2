import React, { useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileText,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { exportFull30sVideo } from '../lib/filmRenderer';
import { buildSrtContent } from '../lib/textUtils';
import {
  BeatAudioClip,
  ExpressionItem,
  QuizQuestion,
  SceneConfig,
  StoryboardBeat,
} from '../types';
import { FilmPlayer } from './FilmPlayer';

interface Step5FinalProps {
  expressions: ExpressionItem[];
  beats: StoryboardBeat[];
  scene: SceneConfig;
  audioClips: Record<string, BeatAudioClip>;
  envelopes: Record<string, number[]>;
  quizQuestions: QuizQuestion[];
  isLoadingQuiz: boolean;
  quizError: string | null;
  onRetryQuizRequest: () => void;
  onBack: () => void;
  onStartNew: () => void;
}

export const Step5Final: React.FC<Step5FinalProps> = ({
  expressions,
  beats,
  scene,
  audioClips,
  envelopes,
  quizQuestions,
  isLoadingQuiz,
  quizError,
  onRetryQuizRequest,
  onBack,
  onStartNew,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);

  const authorCredit = scene.authorName.trim() || 'Yoo Jihyun';

  const handleDownloadVideo = async () => {
    setExportError(null);
    setIsExporting(true);
    setExportProgress(0);
    try {
      const blob = await exportFull30sVideo({
        beats,
        scene,
        audioClips,
        envelopes,
        onProgress: (pct) => setExportProgress(pct),
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `My30sCut-${authorCredit.replace(/\s+/g, '_')}.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Could not export video in this browser.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadSubtitles = () => {
    const srt = buildSrtContent(beats);
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `My30sCut-subtitles.srt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const validExpressions = expressions.filter(
    (e) => e.expression.trim().length > 0
  );

  return (
    <section aria-labelledby="step5-heading" className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <p className="text-sm font-medium text-[#2D6A5B]">
          Step 5 of 5 · Final 30s Cut
        </p>
        <h1
          id="step5-heading"
          className="text-3xl font-bold tracking-tight text-[#1F2421] sm:text-4xl [text-wrap:balance]"
        >
          Your 30-second English film is ready
        </h1>
        <p className="text-base leading-relaxed text-[#525B56] sm:text-lg">
          Watch your complete clip, download the video with English voice and
          burned-in subtitles, and review your movie expressions.
        </p>
      </div>

      {/* Main Player */}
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
      />

      {/* Download & Credit Bar */}
      <div className="rounded-2xl border border-[#DED9CE] bg-white p-6 space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <p className="text-lg sm:text-xl font-bold text-[#1F2421]">
              Made with Google AI Studio · Script by [{authorCredit}]
            </p>
            <p className="text-sm text-[#525B56]">
              Style: {scene.style} · Duration: 30s · Burned-in English Subtitles
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadVideo}
              disabled={isExporting}
              className="min-h-[52px] px-7 py-3 rounded-xl bg-[#2D6A5B] text-base font-semibold text-white hover:bg-[#235549] disabled:bg-[#7CA399] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span className="tabular-nums">
                    Rendering Video ({exportProgress}%)...
                  </span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" aria-hidden="true" />
                  <span>Download 30s Video</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadSubtitles}
              className="min-h-[52px] px-5 py-3 rounded-xl border border-[#C7C1B5] bg-[#FAF8F4] text-base font-semibold text-[#1F2421] hover:bg-[#EFECE6] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileText className="w-5 h-5 text-[#2D6A5B]" aria-hidden="true" />
              <span>Download .SRT</span>
            </button>
          </div>
        </div>

        {isExporting && (
          <div className="space-y-2 pt-1">
            <div className="w-full h-2.5 rounded-full bg-[#ECE7DD] overflow-hidden">
              <div
                className="h-full bg-[#2D6A5B] transition-all duration-200"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
            <p className="text-sm text-[#525B56]">
              Recording 30-second video stream with voice and subtitles (takes ~30
              seconds in real time)...
            </p>
          </div>
        )}

        {exportError && (
          <div
            role="alert"
            className="rounded-xl border border-[#E5B4AE] bg-[#FDF1F0] px-4 py-3 text-sm font-medium text-[#8C2D23]"
          >
            {exportError}
          </div>
        )}
      </div>

      {/* Expression Study Cards */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[#1F2421]">
          Expressions Featured in This Film
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {validExpressions.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#DED9CE] bg-white p-5 space-y-2"
            >
              <p className="text-sm font-medium text-[#2D6A5B]">{item.movie}</p>
              <p className="text-lg font-bold text-[#1F2421]">
                {item.expression}
              </p>
              <p className="text-base text-[#525B56]">
                {item.meaningKo || '—'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[52px] px-6 py-3 rounded-xl border border-[#C7C1B5] bg-white text-base font-semibold text-[#1F2421] hover:bg-[#EFECE6] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Back to Video Studio</span>
        </button>

        <button
          type="button"
          onClick={onStartNew}
          className="min-h-[52px] px-6 py-3 rounded-xl border border-[#2D6A5B] bg-white text-base font-semibold text-[#2D6A5B] hover:bg-[#E6F0EC] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" aria-hidden="true" />
          <span>Make Another 30s Cut</span>
        </button>
      </div>
    </section>
  );
};
