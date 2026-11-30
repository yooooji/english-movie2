import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export interface ApiRequest {
  method?: string;
  body?: any;
  headers?: Record<string, string | string[] | undefined>;
  on?: (event: string, listener: (chunk?: any) => void) => void;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: any) => void;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface ExpressionInput {
  expression: string;
  meaningKo: string;
  movie: string;
}

interface CharacterInput {
  id: 'char1' | 'char2';
  name: string;
  outfitDescription: string;
  voiceName?: string;
}

interface SceneInput {
  place: string;
  situation: string;
  style: string;
  characters: CharacterInput[];
}

export interface BeatInput {
  beatNumber: 1 | 2 | 3 | 4;
  phase: 'Hook' | 'Problem' | 'Turn' | 'Close';
  startSec: number;
  endSec: number;
  sceneDescription: string;
  englishLine: string;
  subtitle: string;
  koreanTranslation: string;
  speaker: 'char1' | 'char2' | 'both';
  expressionsUsed: string[];
  movies: string[];
  emotion: string;
  prop: string;
  camera: string;
}

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Zephyr', 'Charon', 'Fenrir']);
const quizCache = new Map<string, any[]>();
const ttsCache = new Map<string, { audioDataUrl: string; voiceName: string }>();

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new HttpError(
      500,
      'API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeString(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanSubtitleText(text: string): string {
  const collapsed = text.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  return collapsed
    .replace(/^["“”]+|["“”]+$/g, '')
    .replace(/^'(.*)'$/, '$1')
    .trim();
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('500') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('fetch failed')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateJsonWithFallback(
  ai: GoogleGenAI,
  params: {
    models: Array<{ model: string; thinkingLevel?: ThinkingLevel }>;
    contents: string;
    responseSchema: Record<string, any>;
  }
) {
  let lastError: unknown;

  for (const candidate of params.models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const config: Record<string, any> = {
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
        };
        if (candidate.thinkingLevel) {
          config.thinkingConfig = { thinkingLevel: candidate.thinkingLevel };
        }
        return await ai.models.generateContent({
          model: candidate.model,
          contents: params.contents,
          config,
        });
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err ?? '');
        if (msg.includes('PerDay') || msg.includes('FreeTier')) {
          break;
        }
        if (attempt === 0 && (isRateLimitError(err) || isTransientError(err))) {
          await sleep(1000);
          continue;
        }
        break;
      }
    }
  }

  throw lastError;
}

export function extractGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof HttpError) {
    return { status: err.status, message: err.message };
  }
  const msg = err instanceof Error ? err.message : 'Unexpected server error';
  if (msg.includes('GEMINI_API_KEY') || msg.includes('API key is not configured')) {
    return {
      status: 500,
      message: 'API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Free-tier AI quota reached. Please wait a moment and retry, or select a billing-enabled API key in Settings > Secrets to increase your quota.',
    };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'API key could not be verified. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  return { status: 500, message: msg };
}

async function parseJsonBody(req: ApiRequest): Promise<any> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf8').trim();
      return str ? JSON.parse(str) : {};
    }
    return req.body;
  }

  if (typeof req.on !== 'function') {
    return {};
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const maxBytes = 2 * 1024 * 1024;

    req.on!('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        reject(new HttpError(413, 'Request payload too large.'));
        return;
      }
      chunks.push(buf);
    });

    req.on!('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new HttpError(400, 'Invalid JSON body.'));
      }
    });

    req.on!('error', (err: Error) => {
      reject(err);
    });
  });
}

export async function runPostHandler(
  req: ApiRequest,
  res: ApiResponse,
  fn: (body: any) => Promise<unknown>,
  logLabel: string
) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method && req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
    return;
  }

  try {
    const body = await parseJsonBody(req);
    const result = await fn(body);
    res.status(200).json(result);
  } catch (err) {
    const { status, message } = extractGeminiError(err);
    if (!(err instanceof HttpError)) {
      console.error(`${logLabel}:`, err);
    }
    res.status(status).json({ error: message });
  }
}

export async function generateStoryboard(body: any) {
  const rawExpressions = Array.isArray(body?.expressions) ? body.expressions : [];
  const scene = body?.scene as SceneInput | undefined;

  const expressions: ExpressionInput[] = rawExpressions
    .map((e: any) => ({
      expression: sanitizeString(e?.expression, 120),
      meaningKo: sanitizeString(e?.meaningKo, 160),
      movie: sanitizeString(e?.movie, 100),
    }))
    .filter((e: ExpressionInput) => e.expression.length > 0 && e.movie.length > 0);

  if (expressions.length < 5) {
    throw new HttpError(400, 'At least 5 complete expressions are required.');
  }

  const uniqueMovies = new Set(
    expressions.map((e) => e.movie.toLowerCase().replace(/\s+/g, ''))
  );
  if (uniqueMovies.size < 2) {
    throw new HttpError(400, 'Expressions from at least 2 different movies are required.');
  }

  const place = sanitizeString(scene?.place, 200) || 'University classroom hallway';
  const situation =
    sanitizeString(scene?.situation, 400) ||
    'Two Korean university students prepare for a group presentation.';
  const style = sanitizeString(scene?.style, 60) || '2D animation';
  const char1 = scene?.characters?.[0]?.name
    ? sanitizeString(scene.characters[0].name, 40)
    : 'Sujin';
  const char2 = scene?.characters?.[1]?.name
    ? sanitizeString(scene.characters[1].name, 40)
    : 'Hyunwoo';
  const char1Outfit = sanitizeString(scene?.characters?.[0]?.outfitDescription, 140);
  const char2Outfit = sanitizeString(scene?.characters?.[1]?.outfitDescription, 140);

  const ai = getGeminiClient();

  const prompt = `You are a friendly short-film screenwriter helping Korean university students practice everyday English.
Create a cohesive 30-second animated short film script split into EXACTLY 4 beats:
1. Beat 1 (0-7s, phase: "Hook")
2. Beat 2 (7-15s, phase: "Problem")
3. Beat 3 (15-23s, phase: "Turn")
4. Beat 4 (23-30s, phase: "Close")

SCENE SETUP:
- Place: ${place}
- Characters:
  - char1: ${char1} (${char1Outfit})
  - char2: ${char2} (${char2Outfit})
- Situation: ${situation}
- Visual style: ${style}

REQUIRED ENGLISH EXPRESSIONS (you MUST include ALL ${expressions.length} expressions across the 4 beats):
${expressions
  .map(
    (item, idx) =>
      `${idx + 1}. "${item.expression}" (Korean: ${item.meaningKo || 'N/A'}, Movie: ${item.movie})`
  )
  .join('\n')}

STRICT RULES:
1. Use EVERY expression from the list above across the 4 beats.
   - If an expression has no "~" placeholder, include the EXACT words as typed (or natural conjugated verb if clearly needed, prefer exact match!).
   - If an expression has a "~" placeholder (e.g. "was going to ~, but"), naturally fill "~" with 1-3 words (e.g. "was going to panic, but").
2. Keep the TOTAL spoken English word count across all 4 beats' "englishLine" fields strictly between 60 and 70 words! (Around 15-17 words per beat). Count carefully!
3. Keep content family-friendly and avoid real celebrities, copyrighted movie character names, or brand logos.
4. "subtitle" must match "englishLine" word-for-word as a clean sentence without surrounding quotation marks or artificial line breaks.
5. "koreanTranslation" must be a natural, concise 1-line Korean translation of "englishLine" (under 45 Korean characters) for university students.
6. In "expressionsUsed", list the exact expression strings from the input list that appear in that beat, and in "movies", list their source movie titles.
7. Choose fitting "emotion" (one of: nervous, worried, rushed, focused, hopeful, excited, happy), "prop" (one of: cue_cards, tablet, laptop, coffee_cup, notebook, none), and "camera" (one of: medium_wide, close_char1, close_char2, two_shot, pull_back).`;

  const response = await generateJsonWithFallback(ai, {
    models: [
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-3.1-flash-lite' },
    ],
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        beats: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              beatNumber: { type: Type.INTEGER },
              phase: { type: Type.STRING },
              sceneDescription: { type: Type.STRING },
              englishLine: { type: Type.STRING },
              koreanTranslation: { type: Type.STRING },
              speaker: { type: Type.STRING },
              expressionsUsed: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              movies: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              emotion: { type: Type.STRING },
              prop: { type: Type.STRING },
              camera: { type: Type.STRING },
            },
            required: [
              'beatNumber',
              'phase',
              'sceneDescription',
              'englishLine',
              'koreanTranslation',
              'speaker',
              'expressionsUsed',
              'movies',
              'emotion',
              'prop',
              'camera',
            ],
          },
        },
      },
      required: ['beats'],
    },
  });

  const parsed = JSON.parse(response.text ?? '{}');
  const rawBeats = Array.isArray(parsed.beats) ? parsed.beats : [];
  if (rawBeats.length !== 4) {
    throw new Error('Could not generate all 4 storyboard beats. Please try again.');
  }

  const timings: Array<{
    beatNumber: 1 | 2 | 3 | 4;
    phase: 'Hook' | 'Problem' | 'Turn' | 'Close';
    startSec: number;
    endSec: number;
  }> = [
    { beatNumber: 1, phase: 'Hook', startSec: 0, endSec: 7 },
    { beatNumber: 2, phase: 'Problem', startSec: 7, endSec: 15 },
    { beatNumber: 3, phase: 'Turn', startSec: 15, endSec: 23 },
    { beatNumber: 4, phase: 'Close', startSec: 23, endSec: 30 },
  ];

  const beats: BeatInput[] = timings.map((t, idx) => {
    const b = rawBeats[idx] ?? {};
    const speaker =
      b.speaker === 'char2' || b.speaker === 'both' ? b.speaker : 'char1';
    const line = sanitizeString(b.englishLine, 260);
    return {
      beatNumber: t.beatNumber,
      phase: t.phase,
      startSec: t.startSec,
      endSec: t.endSec,
      sceneDescription: sanitizeString(b.sceneDescription, 280),
      englishLine: line,
      subtitle: cleanSubtitleText(line),
      koreanTranslation: sanitizeString(b.koreanTranslation, 180),
      speaker,
      expressionsUsed: Array.isArray(b.expressionsUsed)
        ? b.expressionsUsed.map((x: unknown) => sanitizeString(x, 120)).filter(Boolean)
        : [],
      movies: Array.isArray(b.movies)
        ? b.movies.map((x: unknown) => sanitizeString(x, 100)).filter(Boolean)
        : [],
      emotion: sanitizeString(b.emotion, 30) || 'focused',
      prop: sanitizeString(b.prop, 30) || 'none',
      camera: sanitizeString(b.camera, 30) || 'two_shot',
    };
  });

  return { beats };
}

export async function regenerateBeat(body: any) {
  const beatIndex = Number(body?.beatIndex);
  if (!Number.isInteger(beatIndex) || beatIndex < 0 || beatIndex > 3) {
    throw new HttpError(400, 'Invalid beatIndex (must be 0 to 3).');
  }

  const currentBeats = Array.isArray(body?.beats) ? body.beats : [];
  if (currentBeats.length !== 4) {
    throw new HttpError(400, 'All 4 beats are required for context.');
  }

  const rawExpressions = Array.isArray(body?.expressions) ? body.expressions : [];
  const expressions: ExpressionInput[] = rawExpressions.map((e: any) => ({
    expression: sanitizeString(e?.expression, 120),
    meaningKo: sanitizeString(e?.meaningKo, 160),
    movie: sanitizeString(e?.movie, 100),
  }));

  const scene = body?.scene as SceneInput | undefined;
  const targetBeat = currentBeats[beatIndex];
  const otherWords = currentBeats
    .filter((_: unknown, idx: number) => idx !== beatIndex)
    .reduce((sum: number, b: any) => {
      const w = sanitizeString(b?.englishLine, 300).split(/\s+/).filter(Boolean).length;
      return sum + w;
    }, 0);

  const targetMin = Math.max(10, 60 - otherWords);
  const targetMax = Math.max(targetMin + 4, 70 - otherWords);

  const char1 = sanitizeString(scene?.characters?.[0]?.name, 40) || 'Sujin';
  const char2 = sanitizeString(scene?.characters?.[1]?.name, 40) || 'Hyunwoo';

  const ai = getGeminiClient();

  const prompt = `You are revising ONE beat of a 30-second English learning short film.
Keep the story smooth and natural with the other beats.

SCENE:
- Place: ${sanitizeString(scene?.place, 200)}
- Situation: ${sanitizeString(scene?.situation, 350)}
- char1: ${char1}
- char2: ${char2}

ALL 4 BEATS CURRENTLY:
${currentBeats
  .map(
    (b: any, i: number) =>
      `Beat ${i + 1} (${b.startSec}-${b.endSec}s ${b.phase})${i === beatIndex ? ' [REGENERATE THIS ONE]' : ''}:
Scene: ${sanitizeString(b.sceneDescription, 240)}
Speaker: ${sanitizeString(b.speaker, 20)}
Line: "${sanitizeString(b.englishLine, 240)}"
Expressions: ${(b.expressionsUsed || []).join(', ')}`
  )
  .join('\n\n')}

TARGET EXPRESSIONS FOR THIS BEAT (MUST remain included naturally):
${(targetBeat?.expressionsUsed || []).join(', ') || expressions[beatIndex]?.expression || ''}

ALL USER EXPRESSIONS FOR REFERENCE:
${expressions.map((e) => `"${e.expression}" (${e.movie})`).join('; ')}

REQUIREMENTS FOR THE NEW BEAT ${beatIndex + 1}:
1. Write a fresh variation for Beat ${beatIndex + 1} (${targetBeat.startSec}-${targetBeat.endSec}s ${targetBeat.phase}).
2. Include all target expressions for this beat as typed (if it contains "~", replace "~" with 1-3 natural words).
3. Keep this beat's "englishLine" strictly between ${targetMin} and ${targetMax} words so the total 4-beat script stays around 60-70 words.
4. Provide a natural, concise 1-line "koreanTranslation" of "englishLine".
5. Keep family-friendly and free of real people, celebrities, movie character names, or brand logos.`;

  const response = await generateJsonWithFallback(ai, {
    models: [
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-3.1-flash-lite' },
    ],
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        sceneDescription: { type: Type.STRING },
        englishLine: { type: Type.STRING },
        koreanTranslation: { type: Type.STRING },
        speaker: { type: Type.STRING },
        expressionsUsed: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        movies: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        emotion: { type: Type.STRING },
        prop: { type: Type.STRING },
        camera: { type: Type.STRING },
      },
      required: [
        'sceneDescription',
        'englishLine',
        'koreanTranslation',
        'speaker',
        'expressionsUsed',
        'movies',
        'emotion',
        'prop',
        'camera',
      ],
    },
  });

  const b = JSON.parse(response.text ?? '{}');
  const line = sanitizeString(b.englishLine, 260);
  const speaker = b.speaker === 'char2' || b.speaker === 'both' ? b.speaker : 'char1';

  return {
    beat: {
      ...targetBeat,
      sceneDescription: sanitizeString(b.sceneDescription, 280),
      englishLine: line,
      subtitle: cleanSubtitleText(line),
      koreanTranslation: sanitizeString(b.koreanTranslation, 180),
      speaker,
      expressionsUsed: Array.isArray(b.expressionsUsed)
        ? b.expressionsUsed.map((x: unknown) => sanitizeString(x, 120)).filter(Boolean)
        : targetBeat.expressionsUsed,
      movies: Array.isArray(b.movies)
        ? b.movies.map((x: unknown) => sanitizeString(x, 100)).filter(Boolean)
        : targetBeat.movies,
      emotion: sanitizeString(b.emotion, 30) || targetBeat.emotion,
      prop: sanitizeString(b.prop, 30) || targetBeat.prop,
      camera: sanitizeString(b.camera, 30) || targetBeat.camera,
    },
  };
}

export async function generateBeatTts(body: any) {
  const text = sanitizeString(body?.text, 400);
  const requestedVoice = sanitizeString(body?.voiceName, 30);
  const emotion = sanitizeString(body?.emotion, 40) || 'friendly';

  if (!text) {
    throw new HttpError(400, 'Spoken text is required for voice generation.');
  }

  const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
  const ttsKey = `${voiceName}|${emotion}|${text}`;
  const cachedTts = ttsCache.get(ttsKey);
  if (cachedTts) {
    return cachedTts;
  }

  const styleMap: Record<string, string> = {
    nervous: 'Slightly anxious, expressive university student speaking clearly in natural English',
    worried: 'Concerned, earnest university student speaking clearly in natural English',
    rushed: 'Breathless, apologetic university student speaking energetically in clear English',
    focused: 'Calm, thoughtful university student speaking clearly in natural English',
    hopeful: 'Encouraging, reassuring university student speaking warmly in clear English',
    excited: 'Bright, upbeat university student speaking cheerfully in clear English',
    happy: 'Joyful, relieved university student smiling while speaking in clear natural English',
  };

  const style =
    styleMap[emotion] ||
    'Natural, friendly university student speaking clear conversational English';

  const ai = getGeminiClient();

  const ttsModels = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | undefined;
  let lastTtsError: unknown;

  for (const model of ttsModels) {
    let succeeded = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text,
                  speechMetadata: {
                    style,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });
        succeeded = true;
        break;
      } catch (err) {
        lastTtsError = err;
        const msg = err instanceof Error ? err.message : String(err ?? '');
        if (msg.includes('PerDay') || msg.includes('FreeTier')) {
          break;
        }
        if (attempt === 0 && (isRateLimitError(err) || isTransientError(err))) {
          await sleep(1000);
          continue;
        }
        break;
      }
    }
    if (succeeded) break;
  }

  if (!response) {
    throw lastTtsError || new Error('Voice synthesis failed.');
  }

  const parts = response?.candidates?.[0]?.content?.parts ?? [];
  const audioPart = parts.find((p) => p.inlineData?.data);
  const base64Audio = audioPart?.inlineData?.data;
  const mimeType = audioPart?.inlineData?.mimeType || 'audio/wav';

  if (!base64Audio) {
    throw new Error('Voice synthesis did not return audio data.');
  }

  const payload = {
    audioDataUrl: `data:${mimeType};base64,${base64Audio}`,
    voiceName,
  };

  if (ttsCache.size >= 40) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(ttsKey, payload);

  return payload;
}

export async function generateQuiz(body: any) {
  const rawBeats = Array.isArray(body?.beats) ? body.beats : [];
  const rawExpressions = Array.isArray(body?.expressions) ? body.expressions : [];

  if (rawBeats.length !== 4) {
    throw new HttpError(400, 'All 4 beats are required to generate the quiz.');
  }

  const expressions: ExpressionInput[] = rawExpressions
    .map((e: any) => ({
      expression: sanitizeString(e?.expression, 120),
      meaningKo: sanitizeString(e?.meaningKo, 160),
      movie: sanitizeString(e?.movie, 100),
    }))
    .filter((e: ExpressionInput) => e.expression.length > 0);

  const beatsContext = rawBeats.map((b: any, i: number) => ({
    beatNumber: Number(b?.beatNumber) || i + 1,
    startSec: Number(b?.startSec ?? 0),
    endSec: Number(b?.endSec ?? 7),
    englishLine: sanitizeString(b?.englishLine, 260),
    expressionsUsed: Array.isArray(b?.expressionsUsed)
      ? b.expressionsUsed.map((x: unknown) => sanitizeString(x, 120)).filter(Boolean)
      : [],
  }));

  const cacheKey = JSON.stringify({
    beats: beatsContext.map((b: any) => ({
      beatNumber: b.beatNumber,
      englishLine: b.englishLine,
      expressionsUsed: b.expressionsUsed,
    })),
    expressions: expressions.map((e) => ({
      expression: e.expression,
      meaningKo: e.meaningKo,
    })),
  });

  const cached = quizCache.get(cacheKey);
  if (cached) {
    return { questions: cached };
  }

  const ai = getGeminiClient();

  const prompt = `You are creating a 3-question multiple-choice English expression quiz for Korean university students right after they finish watching a 30-second animated short film.

VIDEO BEATS:
${beatsContext
  .map(
    (b: any) =>
      `Beat ${b.beatNumber} (${b.startSec}-${b.endSec}s): "${b.englishLine}" | Expressions: ${b.expressionsUsed.join(', ') || 'N/A'}`
  )
  .join('\n')}

LEARNED EXPRESSIONS & KOREAN MEANINGS:
${expressions.map((e) => `- "${e.expression}" : ${e.meaningKo || '(provide accurate Korean meaning)'}`).join('\n')}

REQUIREMENTS:
1. Generate EXACTLY 3 multiple-choice questions, each testing a DIFFERENT key expression that actually appeared in the video beats.
2. For each question:
   - "expression": the exact expression from the video.
   - "beatNumber": the beat number (1, 2, 3, or 4) where this expression was spoken.
   - "options": an array of EXACTLY 4 natural Korean meanings (1 accurate Korean meaning matching the expression's meaning in context, and 3 plausible Korean distractors that are clearly wrong). Vary the position of the correct answer across questions!
   - "correctIndex": integer 0..3 pointing to the correct Korean meaning in "options".
   - "explanation": 1-2 friendly sentences in Korean explaining the nuance of the expression.
   - "exampleSentence": 1 natural everyday English example sentence using the expression (different from the video dialogue).`;

  const response = await generateJsonWithFallback(ai, {
    models: [
      { model: 'gemini-3.1-flash-lite' },
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    ],
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              expression: { type: Type.STRING },
              beatNumber: { type: Type.INTEGER },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
              exampleSentence: { type: Type.STRING },
            },
            required: [
              'expression',
              'beatNumber',
              'options',
              'correctIndex',
              'explanation',
              'exampleSentence',
            ],
          },
        },
      },
      required: ['questions'],
    },
  });

  const parsed = JSON.parse(response.text ?? '{}');
  const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 3) : [];
  if (rawQuestions.length !== 3) {
    throw new Error('Could not generate 3 quiz questions.');
  }

  const questions = rawQuestions.map((q: any, idx: number) => {
    const bn = Math.max(1, Math.min(4, Number(q?.beatNumber) || 1)) as 1 | 2 | 3 | 4;
    const matchedBeat = beatsContext.find((b: any) => b.beatNumber === bn) || beatsContext[0];
    const opts = Array.isArray(q?.options)
      ? q.options.map((o: unknown) => sanitizeString(o, 120)).filter(Boolean).slice(0, 4)
      : [];
    while (opts.length < 4) {
      opts.push(`보기 ${opts.length + 1}`);
    }
    const correctIdx = Math.max(0, Math.min(3, Number(q?.correctIndex) || 0));

    return {
      id: `quiz-${idx + 1}-${Date.now()}`,
      expression: sanitizeString(q?.expression, 120),
      beatNumber: bn,
      startSec: matchedBeat.startSec,
      endSec: matchedBeat.endSec,
      options: opts,
      correctIndex: correctIdx,
      explanation: sanitizeString(q?.explanation, 300),
      exampleSentence: sanitizeString(q?.exampleSentence, 240),
    };
  });

  if (quizCache.size >= 30) {
    const oldestKey = quizCache.keys().next().value;
    if (oldestKey) quizCache.delete(oldestKey);
  }
  quizCache.set(cacheKey, questions);

  return { questions };
}
