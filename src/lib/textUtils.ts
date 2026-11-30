import { ExpressionItem, StoryboardBeat } from '../types';

export function normalizeQuotes(str: string): string {
  return str.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function countTotalScriptWords(beats: StoryboardBeat[]): number {
  return beats.reduce((sum, beat) => sum + countWords(beat.englishLine), 0);
}

export function cleanSubtitleText(text: string): string {
  const collapsed = text.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  // Remove unnecessary outer quotation marks wrapping the whole subtitle
  return collapsed
    .replace(/^["“”]+|["“”]+$/g, '')
    .replace(/^'(.*)'$/, '$1')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a regex that matches the exact typed expression.
 * If the expression includes `~` (e.g. "was going to ~, but"),
 * it matches 1 to 4 words in place of `~`.
 */
export function buildExpressionRegex(rawExpression: string): RegExp | null {
  const trimmed = normalizeQuotes(rawExpression.trim());
  if (!trimmed) return null;

  if (trimmed.includes('~')) {
    const parts = trimmed.split('~').map((part) => escapeRegExp(part.trim()));
    const pattern = parts.join('\\s+(?:[A-Za-z0-9\'-]+\\s+){0,3}[A-Za-z0-9\'-]+\\s*');
    return new RegExp(pattern, 'gi');
  }

  return new RegExp(escapeRegExp(trimmed), 'gi');
}

export function findMatchesInLine(
  line: string,
  expressions: string[]
): Array<{ start: number; end: number; expression: string }> {
  const normalizedLine = normalizeQuotes(line);
  const ranges: Array<{ start: number; end: number; expression: string }> = [];

  for (const expr of expressions) {
    const regex = buildExpressionRegex(expr);
    if (!regex) continue;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(normalizedLine)) !== null) {
      ranges.push({
        start: match.index,
        end: match.index + match[0].length,
        expression: expr,
      });
      if (match.index === regex.lastIndex) regex.lastIndex++;
    }
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const nonOverlapping: typeof ranges = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start >= cursor) {
      nonOverlapping.push(r);
      cursor = r.end;
    }
  }
  return nonOverlapping;
}

export interface CoverageResult {
  item: ExpressionItem;
  covered: boolean;
  beatNumbers: number[];
}

export function checkExpressionCoverage(
  beats: StoryboardBeat[],
  expressions: ExpressionItem[]
): CoverageResult[] {
  return expressions.map((item) => {
    const regex = buildExpressionRegex(item.expression);
    const beatNumbers: number[] = [];
    if (regex) {
      for (const beat of beats) {
        regex.lastIndex = 0;
        if (regex.test(normalizeQuotes(beat.englishLine))) {
          beatNumbers.push(beat.beatNumber);
        }
      }
    }
    return {
      item,
      covered: beatNumbers.length > 0,
      beatNumbers,
    };
  });
}

function toSrtTimestamp(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.round((seconds - Math.floor(seconds)) * 1000);
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},${pad(ms, 3)}`;
}

export function buildSrtContent(beats: StoryboardBeat[]): string {
  return beats
    .map((b, i) => {
      const sub = cleanSubtitleText(b.subtitle || b.englishLine);
      return `${i + 1}\n${toSrtTimestamp(b.startSec)} --> ${toSrtTimestamp(b.endSec)}\n${sub}\n`;
    })
    .join('\n');
}

export async function analyzeWavAudio(
  audioDataUrl: string
): Promise<{ durationSec: number; envelope: number[]; audioBuffer: AudioBuffer }> {
  const res = await fetch(audioDataUrl);
  const arrayBuffer = await res.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channel = audioBuffer.getChannelData(0);
    const sampleCount = 120;
    const blockSize = Math.max(1, Math.floor(channel.length / sampleCount));
    const envelope: number[] = [];
    for (let i = 0; i < sampleCount; i++) {
      let sum = 0;
      const start = i * blockSize;
      const end = Math.min(channel.length, start + blockSize);
      for (let j = start; j < end; j++) {
        sum += Math.abs(channel[j]);
      }
      const avg = sum / Math.max(1, end - start);
      envelope.push(Math.min(1, avg * 4.5));
    }
    return {
      durationSec: audioBuffer.duration,
      envelope,
      audioBuffer,
    };
  } finally {
    await ctx.close();
  }
}
