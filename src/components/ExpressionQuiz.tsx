import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { QuizQuestion } from '../types';

interface ExpressionQuizProps {
  questions: QuizQuestion[];
  isLoading?: boolean;
  errorMsg?: string | null;
  onReplayClip: (startSec: number, endSec: number) => void;
  onReplayVideo: () => void;
  onRetryQuizRequest?: () => void;
}

export const ExpressionQuiz: React.FC<ExpressionQuizProps> = ({
  questions,
  isLoading = false,
  errorMsg = null,
  onReplayClip,
  onReplayVideo,
  onRetryQuizRequest,
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, number>
  >({});

  const answeredCount = questions.filter(
    (q) => selectedAnswers[q.id] !== undefined
  ).length;
  const allCompleted = questions.length > 0 && answeredCount === questions.length;
  const score = questions.reduce(
    (acc, q) =>
      selectedAnswers[q.id] === q.correctIndex ? acc + 1 : acc,
    0
  );

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (selectedAnswers[questionId] !== undefined) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleRetryQuiz = () => {
    setSelectedAnswers({});
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[#DED9CE] bg-white p-6 flex items-center justify-center gap-3 text-base font-medium text-[#525B56]">
        <Loader2 className="w-5 h-5 animate-spin text-[#2D6A5B]" aria-hidden="true" />
        <span>Preparing your 3-question expression quiz...</span>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="rounded-2xl border border-[#E5B4AE] bg-[#FDF1F0] p-5 flex flex-wrap items-center justify-between gap-4">
        <p className="text-base font-medium text-[#8C2D23]">{errorMsg}</p>
        {onRetryQuizRequest && (
          <button
            type="button"
            onClick={onRetryQuizRequest}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#D4CFC4] text-sm font-semibold text-[#1F2421] hover:bg-[#EFECE6] cursor-pointer"
          >
            Try Again
          </button>
        )}
      </div>
    );
  }

  if (questions.length === 0) return null;

  return (
    <section
      aria-labelledby="quiz-heading"
      className="rounded-2xl border border-[#C9D8D2] bg-white p-5 sm:p-7 space-y-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#ECE7DD] pb-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#2D6A5B]">
            Post-Video Expression Quiz · 3 Questions
          </p>
          <h2
            id="quiz-heading"
            className="text-2xl font-bold text-[#1F2421] [text-wrap:balance]"
          >
            Check the Korean meaning of each expression
          </h2>
        </div>

        <p className="text-base font-semibold text-[#525B56] tabular-nums shrink-0">
          Answered: {answeredCount} / {questions.length}
        </p>
      </div>

      {/* 3 Question Cards */}
      <div className="space-y-6">
        {questions.map((q, qIdx) => {
          const chosen = selectedAnswers[q.id];
          const isAnswered = chosen !== undefined;
          const isCorrect = chosen === q.correctIndex;

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-[#E3DED3] bg-[#FAF8F4] p-5 space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#66706A] tabular-nums">
                    Question {qIdx + 1} · Appeared at {q.startSec}–{q.endSec}s (Beat{' '}
                    {q.beatNumber})
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-[#1F2421]">
                    What does &ldquo;
                    <span className="text-[#2D6A5B]">{q.expression}</span>
                    &rdquo; mean?
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => onReplayClip(q.startSec, q.endSec)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C7C1B5] bg-white text-sm font-semibold text-[#1F2421] hover:bg-[#EFECE6] transition-colors flex items-center gap-2 shrink-0 self-start sm:self-auto whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 text-[#2D6A5B]" aria-hidden="true" />
                  <span className="tabular-nums">
                    Replay Clip ({q.startSec}–{q.endSec}s)
                  </span>
                </button>
              </div>

              {/* 4 Multiple Choice Options */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((option, optIdx) => {
                  const isThisSelected = chosen === optIdx;
                  const isThisCorrect = optIdx === q.correctIndex;

                  let stateClasses =
                    'border-[#D4CFC4] bg-white text-[#1F2421] hover:border-[#2D6A5B] hover:bg-[#F3F8F6]';
                  if (isAnswered) {
                    if (isThisCorrect) {
                      stateClasses =
                        'border-[#1F7A54] bg-[#E8F6EE] text-[#114B33] font-semibold';
                    } else if (isThisSelected && !isThisCorrect) {
                      stateClasses =
                        'border-[#C23B2B] bg-[#FDECE9] text-[#7D2116] font-semibold';
                    } else {
                      stateClasses =
                        'border-[#E3DED3] bg-white/60 text-[#7A827D]';
                    }
                  }

                  return (
                    <button
                      key={`${q.id}-opt-${optIdx}`}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      className={`min-h-[50px] px-4 py-3 rounded-xl border text-left text-base transition-colors flex items-center justify-between gap-3 ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer'
                      } ${stateClasses}`}
                    >
                      <span className="leading-snug">
                        <span className="font-semibold mr-2 tabular-nums">
                          {optIdx + 1}.
                        </span>
                        {option}
                      </span>

                      {isAnswered && isThisCorrect && (
                        <CheckCircle2
                          className="w-5 h-5 text-[#1F7A54] shrink-0"
                          aria-label="Correct answer"
                        />
                      )}
                      {isAnswered && isThisSelected && !isThisCorrect && (
                        <XCircle
                          className="w-5 h-5 text-[#C23B2B] shrink-0"
                          aria-label="Incorrect selection"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Immediate Feedback + Explanation + Example Sentence */}
              {isAnswered && (
                <div
                  role="status"
                  className={`rounded-xl border px-4 py-3.5 space-y-1.5 text-sm sm:text-base ${
                    isCorrect
                      ? 'border-[#B8DEC9] bg-[#EFFAF3] text-[#144B34]'
                      : 'border-[#F1C5BF] bg-[#FEF4F2] text-[#7D2116]'
                  }`}
                >
                  <p className="font-bold flex items-center gap-2">
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>Correct! Well done.</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>
                          Not quite — the meaning is &ldquo;
                          {q.options[q.correctIndex]}&rdquo;.
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-[#2E3531] leading-relaxed">
                    {q.explanation}
                  </p>
                  <p className="text-[#424B46] font-medium pt-0.5">
                    Example: &ldquo;{q.exampleSentence}&rdquo;
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Final Score Summary Banner */}
      {allCompleted && (
        <div className="rounded-2xl border border-[#B9D1C7] bg-[#F1F7F4] p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#1D4D41] font-bold text-xl sm:text-2xl tabular-nums">
              <HelpCircle className="w-6 h-6 text-[#2D6A5B]" aria-hidden="true" />
              <span>
                Final Score: {score} / {questions.length}
              </span>
            </div>
            <p className="text-sm sm:text-base text-[#3D4540]">
              {score === questions.length
                ? 'Perfect score! You mastered every expression in this 30s cut.'
                : 'Great practice! Try replaying the video or retrying the quiz to lock them in.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRetryQuiz}
              className="min-h-[48px] px-5 py-2.5 rounded-xl border border-[#B9D1C7] bg-white text-base font-semibold text-[#1F2421] hover:bg-[#E6F0EC] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#2D6A5B]" aria-hidden="true" />
              <span>Retry Quiz</span>
            </button>

            <button
              type="button"
              onClick={onReplayVideo}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#2D6A5B] text-base font-semibold text-white hover:bg-[#235549] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Replay Video</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
