import { useState } from 'react';
import {
  DEFAULT_EXPRESSIONS,
  DEFAULT_SCENE,
  SAMPLE_QUIZ,
  SAMPLE_STORYBOARD,
} from './data/presets';
import { analyzeWavAudio, cleanSubtitleText } from './lib/textUtils';
import {
  AppStep,
  BeatAudioClip,
  ExpressionItem,
  QuizQuestion,
  SceneConfig,
  StoryboardBeat,
} from './types';
import { Step1Expressions } from './components/Step1Expressions';
import { Step2Scene } from './components/Step2Scene';
import { Step3Storyboard } from './components/Step3Storyboard';
import { Step4Video } from './components/Step4Video';
import { Step5Final } from './components/Step5Final';

const STEPS: { id: AppStep; label: string }[] = [
  { id: 'input', label: '1. Input' },
  { id: 'scene', label: '2. Scene' },
  { id: 'storyboard', label: '3. Storyboard' },
  { id: 'video', label: '4. Video' },
  { id: 'final', label: '5. Final' },
];

export default function App() {
  const [step, setStep] = useState<AppStep>('input');
  const [expressions, setExpressions] =
    useState<ExpressionItem[]>(DEFAULT_EXPRESSIONS);
  const [scene, setScene] = useState<SceneConfig>(DEFAULT_SCENE);
  const [beats, setBeats] = useState<StoryboardBeat[]>(SAMPLE_STORYBOARD);

  const [audioClips, setAudioClips] = useState<Record<string, BeatAudioClip>>(
    {}
  );
  const [envelopes, setEnvelopes] = useState<Record<string, number[]>>({});

  const [isGeneratingStoryboard, setIsGeneratingStoryboard] = useState(false);
  const [storyboardError, setStoryboardError] = useState<string | null>(null);
  const [regeneratingBeatIndex, setRegeneratingBeatIndex] = useState<
    number | null
  >(null);

  const [generatingBeatId, setGeneratingBeatId] = useState<string | null>(null);
  const [isGeneratingAllVoices, setIsGeneratingAllVoices] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(SAMPLE_QUIZ);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const validExpressions = expressions.filter(
    (e) => e.expression.trim().length > 0 && e.movie.trim().length > 0
  );
  const distinctMoviesCount = new Set(
    validExpressions.map((e) => e.movie.trim().toLowerCase().replace(/\s+/g, ''))
  ).size;
  const inputIsValid = validExpressions.length >= 5 && distinctMoviesCount >= 2;

  const handleLoadSample = () => {
    setExpressions(DEFAULT_EXPRESSIONS);
    setScene(DEFAULT_SCENE);
    setBeats(SAMPLE_STORYBOARD);
    setQuizQuestions(SAMPLE_QUIZ);
    setAudioClips({});
    setEnvelopes({});
    setStoryboardError(null);
    setVideoError(null);
    setQuizError(null);
  };

  const handleClearExpressions = () => {
    setExpressions(
      Array.from({ length: 5 }, (_, i) => ({
        id: `exp-empty-${i + 1}-${Date.now()}`,
        expression: '',
        meaningKo: '',
        movie: '',
      }))
    );
  };

  const handleGenerateStoryboard = async () => {
    setStoryboardError(null);
    setIsGeneratingStoryboard(true);
    try {
      const resp = await fetch('/api/storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expressions: validExpressions,
          scene,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not generate storyboard.');
      }
      const nextBeats: StoryboardBeat[] = data.beats.map(
        (b: Omit<StoryboardBeat, 'id'>, idx: number) => ({
          ...b,
          id: `beat-${idx + 1}`,
          subtitle: cleanSubtitleText(b.subtitle || b.englishLine),
        })
      );
      setBeats(nextBeats);
      setQuizQuestions([]);
      setQuizError(null);
      setAudioClips({});
      setEnvelopes({});
      setStep('storyboard');
    } catch (err) {
      setStoryboardError(
        err instanceof Error ? err.message : 'Failed to create storyboard.'
      );
    } finally {
      setIsGeneratingStoryboard(false);
    }
  };

  const handleRegenerateBeat = async (beatIndex: number) => {
    setStoryboardError(null);
    setRegeneratingBeatIndex(beatIndex);
    try {
      const resp = await fetch('/api/storyboard/regenerate-beat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beatIndex,
          beats,
          expressions: validExpressions,
          scene,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not regenerate this beat.');
      }
      const updated = [...beats];
      updated[beatIndex] = {
        ...data.beat,
        id: beats[beatIndex].id,
        subtitle: cleanSubtitleText(
          data.beat.subtitle || data.beat.englishLine
        ),
      };
      setBeats(updated);
      setQuizQuestions([]);
      setQuizError(null);
      // Clear cached audio for that beat so Step 4 re-synthesizes the new line
      setAudioClips((prev) => {
        const copy = { ...prev };
        delete copy[beats[beatIndex].id];
        return copy;
      });
    } catch (err) {
      setStoryboardError(
        err instanceof Error ? err.message : 'Failed to regenerate beat.'
      );
    } finally {
      setRegeneratingBeatIndex(null);
    }
  };

  const synthesizeSingleBeat = async (
    beat: StoryboardBeat
  ): Promise<BeatAudioClip | null> => {
    setGeneratingBeatId(beat.id);
    const voiceName =
      beat.speaker === 'char2'
        ? scene.characters[1].voiceName
        : scene.characters[0].voiceName;

    try {
      const resp = await fetch('/api/tts/beat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: beat.englishLine,
          voiceName,
          emotion: beat.emotion,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Voice generation failed.');
      }

      const analysis = await analyzeWavAudio(data.audioDataUrl);
      const clip: BeatAudioClip = {
        beatId: beat.id,
        audioDataUrl: data.audioDataUrl,
        durationSec: analysis.durationSec,
        voiceName: data.voiceName || voiceName,
        generatedAt: Date.now(),
      };

      setAudioClips((prev) => ({ ...prev, [beat.id]: clip }));
      setEnvelopes((prev) => ({ ...prev, [beat.id]: analysis.envelope }));
      return clip;
    } finally {
      setGeneratingBeatId(null);
    }
  };

  const handleGenerateAllVoices = async (forceAll = false) => {
    setVideoError(null);
    setIsGeneratingAllVoices(true);
    try {
      for (const beat of beats) {
        if (!forceAll && audioClips[beat.id]) continue;
        await synthesizeSingleBeat(beat);
      }
    } catch (err) {
      setVideoError(
        err instanceof Error
          ? err.message
          : 'Could not synthesize English voices.'
      );
    } finally {
      setIsGeneratingAllVoices(false);
    }
  };

  const generateQuizQuestions = async (currentBeats = beats) => {
    setQuizError(null);
    setIsLoadingQuiz(true);
    try {
      const resp = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beats: currentBeats,
          expressions: validExpressions,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not generate expression quiz.');
      }
      setQuizQuestions(data.questions);
    } catch (err) {
      setQuizError(
        err instanceof Error ? err.message : 'Failed to prepare quiz.'
      );
    } finally {
      setIsLoadingQuiz(false);
    }
  };

  const handleProceedToVideo = () => {
    setStep('video');
    const missingAny = beats.some((b) => !audioClips[b.id]);
    if (missingAny) {
      void handleGenerateAllVoices(false);
    }
    if (quizQuestions.length === 0 && !isLoadingQuiz) {
      void generateQuizQuestions(beats);
    }
  };

  const handleUpdateBeat = (index: number, nextBeat: StoryboardBeat) => {
    const lineChanged = nextBeat.englishLine !== beats[index].englishLine;
    const copy = [...beats];
    copy[index] = nextBeat;
    setBeats(copy);
    if (lineChanged) {
      setQuizQuestions([]);
      setQuizError(null);
      setAudioClips((prev) => {
        const nextClips = { ...prev };
        delete nextClips[nextBeat.id];
        return nextClips;
      });
    }
  };

  const handleStepNav = (target: AppStep) => {
    if (target !== 'input' && !inputIsValid) {
      setStep('input');
      return;
    }
    if (target === 'video') {
      handleProceedToVideo();
      return;
    }
    setStep(target);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1F2421] flex flex-col">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#F7F5F0]/95 backdrop-blur-md border-b border-[#E3DED3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setStep('input');
            }}
            className="font-display text-xl font-bold tracking-tight text-[#1F2421] whitespace-nowrap shrink-0"
          >
            My30sCut
          </a>

          <nav
            aria-label="Creation steps"
            className="hidden md:flex items-center gap-6 text-sm font-semibold"
          >
            {STEPS.map((s) => {
              const active = step === s.id;
              const disabled = s.id !== 'input' && !inputIsValid;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleStepNav(s.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    active
                      ? 'border-[#2D6A5B] text-[#1F2421]'
                      : 'border-transparent text-[#5E6762] hover:text-[#1F2421]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                handleLoadSample();
                setStep('input');
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2D6A5B] text-sm font-semibold text-white hover:bg-[#235549] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reset Sample
            </button>
          </div>
        </div>

        {/* Mobile Step Bar */}
        <div className="md:hidden border-t border-[#E8E3D8] px-3 py-2 flex items-center justify-between gap-1 overflow-x-auto">
          {STEPS.map((s) => {
            const active = step === s.id;
            const disabled = s.id !== 'input' && !inputIsValid;
            return (
              <button
                key={s.id}
                type="button"
                disabled={disabled}
                onClick={() => handleStepNav(s.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 ${
                  active
                    ? 'bg-[#E6F0EC] text-[#1D4D41]'
                    : 'text-[#5E6762]'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {step === 'input' && (
          <Step1Expressions
            expressions={expressions}
            onChange={setExpressions}
            onLoadSample={handleLoadSample}
            onClearAll={handleClearExpressions}
            onNext={() => setStep('scene')}
          />
        )}

        {step === 'scene' && (
          <Step2Scene
            scene={scene}
            isGenerating={isGeneratingStoryboard}
            errorMsg={storyboardError}
            onChange={setScene}
            onBack={() => setStep('input')}
            onGenerateStoryboard={handleGenerateStoryboard}
          />
        )}

        {step === 'storyboard' && (
          <Step3Storyboard
            expressions={expressions}
            scene={scene}
            beats={beats}
            regeneratingBeatIndex={regeneratingBeatIndex}
            errorMsg={storyboardError}
            onUpdateBeat={handleUpdateBeat}
            onRegenerateBeat={handleRegenerateBeat}
            onBack={() => setStep('scene')}
            onNext={handleProceedToVideo}
          />
        )}

        {step === 'video' && (
          <Step4Video
            expressions={expressions}
            beats={beats}
            scene={scene}
            audioClips={audioClips}
            envelopes={envelopes}
            quizQuestions={quizQuestions}
            isLoadingQuiz={isLoadingQuiz}
            quizError={quizError}
            onRetryQuizRequest={() => void generateQuizQuestions(beats)}
            generatingBeatId={generatingBeatId}
            isGeneratingAll={isGeneratingAllVoices}
            errorMsg={videoError}
            onGenerateAllVoices={() => handleGenerateAllVoices(true)}
            onRegenerateBeatVoice={(beat) => {
              setVideoError(null);
              synthesizeSingleBeat(beat).catch((err) => {
                setVideoError(
                  err instanceof Error ? err.message : 'Voice generation failed.'
                );
              });
            }}
            onBack={() => setStep('storyboard')}
            onNext={() => setStep('final')}
          />
        )}

        {step === 'final' && (
          <Step5Final
            expressions={expressions}
            beats={beats}
            scene={scene}
            audioClips={audioClips}
            envelopes={envelopes}
            quizQuestions={quizQuestions}
            isLoadingQuiz={isLoadingQuiz}
            quizError={quizError}
            onRetryQuizRequest={() => void generateQuizQuestions(beats)}
            onBack={() => setStep('video')}
            onStartNew={() => setStep('input')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E3DED3] py-6 px-4 text-center text-sm text-[#66706A]">
        Made with Google AI Studio · Script by [{scene.authorName.trim() || 'Yoo Jihyun'}]
      </footer>
    </div>
  );
}
