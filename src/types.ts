export type AppStep = 'input' | 'scene' | 'storyboard' | 'video' | 'final';

export type VisualStyle =
  | '2D animation'
  | 'clay'
  | 'watercolor'
  | 'live-action style';

export type BeatPhase = 'Hook' | 'Problem' | 'Turn' | 'Close';

export type SpeakerRole = 'char1' | 'char2' | 'both';

export type CharacterEmotion =
  | 'nervous'
  | 'worried'
  | 'rushed'
  | 'focused'
  | 'hopeful'
  | 'excited'
  | 'happy';

export type CharacterProp =
  | 'cue_cards'
  | 'tablet'
  | 'laptop'
  | 'coffee_cup'
  | 'notebook'
  | 'none';

export type CameraFraming =
  | 'medium_wide'
  | 'close_char1'
  | 'close_char2'
  | 'two_shot'
  | 'pull_back';

export interface ExpressionItem {
  id: string;
  expression: string;
  meaningKo: string;
  movie: string;
}

export interface CharacterSpec {
  id: 'char1' | 'char2';
  name: string;
  outfitDescription: string;
  topColor: string;
  bottomColor: string;
  hairColor: string;
  hairStyle: 'shoulder_bob' | 'short_parted' | 'ponytail' | 'wavy_long';
  hasGlasses: boolean;
  hasToteBag: boolean;
  voiceName: 'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir';
}

export interface SceneConfig {
  place: string;
  environmentType: 'classroom_hallway' | 'cafe' | 'library' | 'campus_park';
  situation: string;
  style: VisualStyle;
  authorName: string;
  characters: [CharacterSpec, CharacterSpec];
}

export interface StoryboardBeat {
  id: string;
  beatNumber: 1 | 2 | 3 | 4;
  phase: BeatPhase;
  startSec: number;
  endSec: number;
  sceneDescription: string;
  englishLine: string;
  subtitle: string;
  koreanTranslation?: string;
  speaker: SpeakerRole;
  expressionsUsed: string[];
  movies: string[];
  emotion: CharacterEmotion;
  prop: CharacterProp;
  camera: CameraFraming;
}

export interface QuizQuestion {
  id: string;
  expression: string;
  beatNumber: 1 | 2 | 3 | 4;
  startSec: number;
  endSec: number;
  options: string[];
  correctIndex: number;
  explanation: string;
  exampleSentence: string;
}

export interface BeatAudioClip {
  beatId: string;
  audioDataUrl: string;
  durationSec: number;
  voiceName: string;
  generatedAt: number;
}
