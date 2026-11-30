import React from 'react';
import { AlertTriangle, Plus, RotateCcw, Trash2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { ExpressionItem } from '../types';

interface Step1ExpressionsProps {
  expressions: ExpressionItem[];
  onChange: (next: ExpressionItem[]) => void;
  onLoadSample: () => void;
  onClearAll: () => void;
  onNext: () => void;
}

export const Step1Expressions: React.FC<Step1ExpressionsProps> = ({
  expressions,
  onChange,
  onLoadSample,
  onClearAll,
  onNext,
}) => {
  const validExpressions = expressions.filter(
    (e) => e.expression.trim().length > 0 && e.movie.trim().length > 0
  );

  const distinctMovies = Array.from(
    new Set(
      validExpressions
        .map((e) => e.movie.trim().toLowerCase().replace(/\s+/g, ''))
        .filter(Boolean)
    )
  );

  const hasEnoughExpressions = validExpressions.length >= 5;
  const hasMultipleMovies = distinctMovies.length >= 2;
  const canContinue = hasEnoughExpressions && hasMultipleMovies;

  const updateItem = (id: string, field: keyof ExpressionItem, value: string) => {
    onChange(
      expressions.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  const addRow = () => {
    const newItem: ExpressionItem = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      expression: '',
      meaningKo: '',
      movie: '',
    };
    onChange([...expressions, newItem]);
  };

  const removeRow = (id: string) => {
    if (expressions.length <= 1) return;
    onChange(expressions.filter((item) => item.id !== id));
  };

  return (
    <section aria-labelledby="step1-heading" className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-sm font-medium text-[#2D6A5B]">
            Step 1 of 5 · Collect Movie Expressions
          </p>
          <h1
            id="step1-heading"
            className="text-3xl font-bold tracking-tight text-[#1F2421] sm:text-4xl [text-wrap:balance]"
          >
            What English expressions did you learn?
          </h1>
          <p className="text-base leading-relaxed text-[#525B56] sm:text-lg">
            Add at least 5 expressions from 2 or more movies. We will weave every
            single one into your 30-second English short film.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D8D3C8] bg-white text-sm font-semibold text-[#2E3531] hover:bg-[#EFECE6] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Load Sample
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#D8D3C8] bg-white text-sm font-semibold text-[#525B56] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear Fields
          </button>
        </div>
      </div>

      {/* Live Validation Summary & Warnings */}
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-[#DED9CE] bg-white p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-base">
          <div className="flex items-center gap-2 font-semibold text-[#1F2421]">
            {hasEnoughExpressions ? (
              <CheckCircle2 className="w-5 h-5 text-[#2D6A5B]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
            )}
            <span className="tabular-nums">
              Expressions: {validExpressions.length} / 5 minimum
            </span>
          </div>

          <span className="hidden sm:inline text-[#C8C2B6]" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-2 font-semibold text-[#1F2421]">
            {hasMultipleMovies ? (
              <CheckCircle2 className="w-5 h-5 text-[#2D6A5B]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
            )}
            <span className="tabular-nums">
              Movies: {distinctMovies.length} / 2 minimum
            </span>
          </div>
        </div>

        {!canContinue && (
          <div className="rounded-xl bg-[#FEF6EB] border border-[#F3D7B3] px-4 py-3 text-sm sm:text-base text-[#8A3F08] space-y-1">
            {!hasEnoughExpressions && (
              <p className="flex items-start gap-2 font-medium">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Please enter at least 5 complete expressions (with English expression
                  and movie title). Currently {validExpressions.length} of 5.
                </span>
              </p>
            )}
            {!hasMultipleMovies && (
              <p className="flex items-start gap-2 font-medium">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Please include expressions from at least 2 different movies (currently{' '}
                  {distinctMovies.length} {distinctMovies.length === 1 ? 'movie' : 'movies'}).
                </span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Expression Rows */}
      <div className="space-y-4">
        {expressions.map((item, idx) => (
          <div
            key={item.id}
            className="rounded-2xl border border-[#DED9CE] bg-white p-5 transition-colors focus-within:border-[#2D6A5B]"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-[#525B56] tabular-nums">
                Expression {idx + 1}
              </span>
              {expressions.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRow(item.id)}
                  aria-label={`Remove expression ${idx + 1}`}
                  className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#6A726D] hover:text-[#9F3A2F] hover:bg-[#F9EDEB] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <label
                  htmlFor={`expr-${item.id}`}
                  className="block text-sm font-semibold text-[#2E3531] mb-1.5"
                >
                  English Expression
                </label>
                <input
                  id={`expr-${item.id}`}
                  type="text"
                  value={item.expression}
                  onChange={(e) => updateItem(item.id, 'expression', e.target.value)}
                  placeholder="e.g. I've got butterflies"
                  className="w-full min-h-[50px] rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-4 py-3 text-base sm:text-lg font-medium text-[#1F2421] placeholder:text-[#989F9A] focus:border-[#2D6A5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="lg:col-span-4">
                <label
                  htmlFor={`meaning-${item.id}`}
                  className="block text-sm font-semibold text-[#2E3531] mb-1.5"
                >
                  Korean Meaning (한국어 뜻)
                </label>
                <input
                  id={`meaning-${item.id}`}
                  type="text"
                  value={item.meaningKo}
                  onChange={(e) => updateItem(item.id, 'meaningKo', e.target.value)}
                  placeholder="긴장돼. 조마조마해."
                  className="w-full min-h-[50px] rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-4 py-3 text-base sm:text-lg text-[#1F2421] placeholder:text-[#989F9A] focus:border-[#2D6A5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor={`movie-${item.id}`}
                  className="block text-sm font-semibold text-[#2E3531] mb-1.5"
                >
                  Movie Title
                </label>
                <input
                  id={`movie-${item.id}`}
                  type="text"
                  value={item.movie}
                  onChange={(e) => updateItem(item.id, 'movie', e.target.value)}
                  placeholder="e.g. Inside Out 2"
                  className="w-full min-h-[50px] rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-4 py-3 text-base sm:text-lg text-[#1F2421] placeholder:text-[#989F9A] focus:border-[#2D6A5B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Row + Primary CTA */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pt-2">
        <button
          type="button"
          onClick={addRow}
          className="min-h-[52px] px-6 py-3 rounded-xl border border-[#C7C1B5] bg-white text-base font-semibold text-[#1F2421] hover:bg-[#EFECE6] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-5 h-5 text-[#2D6A5B]" aria-hidden="true" />
          Add Another Expression
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!canContinue}
          className="min-h-[54px] px-8 py-3.5 rounded-xl bg-[#2D6A5B] text-base sm:text-lg font-semibold text-white hover:bg-[#235549] disabled:bg-[#B8C4BF] disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <span>Next: Scene & Style</span>
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
