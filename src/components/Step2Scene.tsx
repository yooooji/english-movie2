import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Film, Loader2 } from 'lucide-react';
import { PLACE_PRESETS, STYLE_OPTIONS, TOP_COLORS } from '../data/presets';
import { CharacterSpec, SceneConfig, VisualStyle } from '../types';

interface Step2SceneProps {
  scene: SceneConfig;
  isGenerating: boolean;
  errorMsg: string | null;
  onChange: (next: SceneConfig) => void;
  onBack: () => void;
  onGenerateStoryboard: () => void;
}

export const Step2Scene: React.FC<Step2SceneProps> = ({
  scene,
  isGenerating,
  errorMsg,
  onChange,
  onBack,
  onGenerateStoryboard,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const updateCharacter = (
    idx: 0 | 1,
    patch: Partial<CharacterSpec>
  ) => {
    const updated: [CharacterSpec, CharacterSpec] = [
      idx === 0 ? { ...scene.characters[0], ...patch } : scene.characters[0],
      idx === 1 ? { ...scene.characters[1], ...patch } : scene.characters[1],
    ];
    onChange({ ...scene, characters: updated });
  };

  return (
    <section aria-labelledby="step2-heading" className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <p className="text-sm font-medium text-[#2D6A5B]">
          Step 2 of 5 · Scene, Characters & Visual Style
        </p>
        <h1
          id="step2-heading"
          className="text-3xl font-bold tracking-tight text-[#1F2421] sm:text-4xl [text-wrap:balance]"
        >
          Set your campus scene & film style
        </h1>
        <p className="text-base leading-relaxed text-[#525B56] sm:text-lg">
          Choose where the story happens, lock your two characters&apos; outfits
          and colors for all 4 beats, and pick a visual style.
        </p>
      </div>

      {/* Place & Situation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#DED9CE] bg-white p-6 space-y-4">
          <div>
            <label
              htmlFor="scene-place"
              className="block text-base font-semibold text-[#1F2421] mb-2"
            >
              1. Place
            </label>
            <input
              id="scene-place"
              type="text"
              value={scene.place}
              onChange={(e) => onChange({ ...scene, place: e.target.value })}
              placeholder="e.g. Outside a university classroom & hallway"
              className="w-full min-h-[50px] rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-4 py-3 text-base text-[#1F2421] focus:border-[#2D6A5B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-[#525B56]">
              Quick Campus Backgrounds:
            </p>
            <div className="flex flex-wrap gap-2">
              {PLACE_PRESETS.map((preset) => {
                const active = scene.environmentType === preset.environmentType;
                return (
                  <button
                    key={preset.environmentType}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...scene,
                        place: preset.label,
                        environmentType: preset.environmentType,
                      })
                    }
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#2D6A5B] bg-[#E6F0EC] text-[#1D4D41]'
                        : 'border-[#DED9CE] bg-[#FAF8F4] text-[#424B46] hover:bg-[#EFECE6]'
                    }`}
                  >
                    {preset.label.split(' ').slice(0, 4).join(' ')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DED9CE] bg-white p-6 space-y-4">
          <div>
            <label
              htmlFor="scene-situation"
              className="block text-base font-semibold text-[#1F2421] mb-2"
            >
              2. Situation
            </label>
            <textarea
              id="scene-situation"
              rows={3}
              value={scene.situation}
              onChange={(e) => onChange({ ...scene, situation: e.target.value })}
              placeholder="Describe what happens in 1-2 sentences..."
              className="w-full rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-4 py-3 text-base text-[#1F2421] focus:border-[#2D6A5B] focus:bg-white focus:outline-none resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="author-name"
              className="block text-sm font-semibold text-[#2E3531] mb-1.5"
            >
              Script Credit Name (shown on Final Screen)
            </label>
            <input
              id="author-name"
              type="text"
              value={scene.authorName}
              onChange={(e) => onChange({ ...scene, authorName: e.target.value })}
              placeholder="Yoo Jihyun"
              className="w-full min-h-[48px] rounded-xl border border-[#D4CFC4] bg-[#FAF8F4] px-4 py-2.5 text-base text-[#1F2421] focus:border-[#2D6A5B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Characters (Visual Continuity Lock) */}
      <div className="rounded-2xl border border-[#DED9CE] bg-white p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#1F2421]">
            3. Characters (Locked Across All 4 Beats)
          </h2>
          <p className="text-sm sm:text-base text-[#525B56]">
            Your characters keep the exact same outfits, hair, and colors from 0s to 30s.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {([0, 1] as const).map((idx) => {
            const char = scene.characters[idx];
            return (
              <div
                key={char.id}
                className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F4] p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-[#2D6A5B]">
                    Character {idx + 1} · Voice: {char.voiceName}
                  </span>
                </div>

                <div>
                  <label
                    htmlFor={`char-name-${char.id}`}
                    className="block text-sm font-semibold text-[#2E3531] mb-1.5"
                  >
                    Name
                  </label>
                  <input
                    id={`char-name-${char.id}`}
                    type="text"
                    value={char.name}
                    onChange={(e) => updateCharacter(idx, { name: e.target.value })}
                    className="w-full min-h-[48px] rounded-xl border border-[#D4CFC4] bg-white px-4 py-2.5 text-base font-medium text-[#1F2421] focus:border-[#2D6A5B] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`char-outfit-${char.id}`}
                    className="block text-sm font-semibold text-[#2E3531] mb-1.5"
                  >
                    Outfit Description
                  </label>
                  <input
                    id={`char-outfit-${char.id}`}
                    type="text"
                    value={char.outfitDescription}
                    onChange={(e) =>
                      updateCharacter(idx, { outfitDescription: e.target.value })
                    }
                    className="w-full min-h-[48px] rounded-xl border border-[#D4CFC4] bg-white px-4 py-2.5 text-sm sm:text-base text-[#1F2421] focus:border-[#2D6A5B] focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-sm font-semibold text-[#2E3531]">
                    Top Color
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {TOP_COLORS.map((c) => {
                      const selected = char.topColor === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => updateCharacter(idx, { topColor: c.hex })}
                          aria-label={`Select ${c.name} for ${char.name}`}
                          className={`min-h-[44px] px-3 py-1.5 rounded-xl border flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#1F2421] bg-white text-[#1F2421]'
                              : 'border-[#DED9CE] bg-white/70 text-[#525B56] hover:bg-white'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: c.hex }}
                            aria-hidden="true"
                          />
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateCharacter(idx, { hasGlasses: !char.hasGlasses })
                    }
                    className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                      char.hasGlasses
                        ? 'border-[#2D6A5B] bg-[#E6F0EC] text-[#1D4D41]'
                        : 'border-[#D4CFC4] bg-white text-[#525B56]'
                    }`}
                  >
                    {char.hasGlasses ? '✓ Round Glasses' : '+ Add Glasses'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCharacter(idx, { hasToteBag: !char.hasToteBag })
                    }
                    className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                      char.hasToteBag
                        ? 'border-[#2D6A5B] bg-[#E6F0EC] text-[#1D4D41]'
                        : 'border-[#D4CFC4] bg-white text-[#525B56]'
                    }`}
                  >
                    {char.hasToteBag ? '✓ Canvas Tote Bag' : '+ Add Tote Bag'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Style Menu */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2421]">4. Visual Style</h2>
          <p className="text-sm sm:text-base text-[#525B56]">
            Choose the look for your 30-second animated clip.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STYLE_OPTIONS.map((opt) => {
            const isSelected = scene.style === opt.id;
            const imgFailed = failedImages[opt.id];
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange({ ...scene, style: opt.id as VisualStyle })
                }
                aria-pressed={isSelected}
                className={`group text-left rounded-2xl border overflow-hidden transition-all cursor-pointer flex flex-col ${
                  isSelected
                    ? 'border-[#2D6A5B] ring-2 ring-[#2D6A5B] bg-white'
                    : 'border-[#DED9CE] bg-white hover:border-[#ABA496]'
                }`}
              >
                <div
                  className="aspect-[4/3] w-full overflow-hidden relative"
                  style={{ backgroundColor: opt.accentBg }}
                >
                  {!imgFailed ? (
                    <img
                      src={opt.previewImage}
                      alt={`${opt.label} campus scene preview`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [opt.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-[#2D6A5B]">
                      <Film className="w-8 h-8 mb-2" aria-hidden="true" />
                      <span className="text-sm font-semibold">{opt.label}</span>
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-1 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg font-bold text-[#1F2421]">
                        {opt.label}
                      </span>
                      {isSelected && (
                        <span className="w-6 h-6 rounded-full bg-[#2D6A5B] text-white flex items-center justify-center shrink-0">
                          <Check className="w-4 h-4" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#525B56] mt-1 leading-snug">
                      {opt.subtitle}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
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

      {/* Navigation Footer */}
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[52px] px-6 py-3 rounded-xl border border-[#C7C1B5] bg-white text-base font-semibold text-[#1F2421] hover:bg-[#EFECE6] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Back to Expressions</span>
        </button>

        <button
          type="button"
          onClick={onGenerateStoryboard}
          disabled={isGenerating}
          className="min-h-[54px] px-8 py-3.5 rounded-xl bg-[#2D6A5B] text-base sm:text-lg font-semibold text-white hover:bg-[#235549] disabled:bg-[#7CA399] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
              <span>Writing 4-Beat Storyboard...</span>
            </>
          ) : (
            <>
              <span>Generate 4-Beat Storyboard</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </section>
  );
};
