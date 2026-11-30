import {
  ExpressionItem,
  QuizQuestion,
  SceneConfig,
  StoryboardBeat,
  VisualStyle,
} from '../types';

export const STYLE_OPTIONS: {
  id: VisualStyle;
  label: string;
  subtitle: string;
  previewImage: string;
  accentBg: string;
}[] = [
  {
    id: '2D animation',
    label: '2D Animation',
    subtitle: 'Soft pastel cel-shaded lines & warm daylight',
    previewImage: '/src/assets/images/style_2d_animation_1796016718308.jpg',
    accentBg: '#E6F0EC',
  },
  {
    id: 'clay',
    label: 'Clay',
    subtitle: 'Handcrafted stop-motion clay & cozy studio depth',
    previewImage: '/src/assets/images/style_clay_1796016718626.jpg',
    accentBg: '#F2E8E1',
  },
  {
    id: 'watercolor',
    label: 'Watercolor',
    subtitle: 'Gentle storybook washes on textured paper',
    previewImage: '/src/assets/images/style_watercolor_1796016719023.jpg',
    accentBg: '#EAEFE5',
  },
  {
    id: 'live-action style',
    label: 'Live-Action Style',
    subtitle: 'Natural campus film look with soft bokeh',
    previewImage: '/src/assets/images/style_live_action_1796016719316.jpg',
    accentBg: '#ECEBE6',
  },
];

export const DEFAULT_EXPRESSIONS: ExpressionItem[] = [
  {
    id: 'exp-1',
    expression: "I've got butterflies",
    meaningKo: '긴장돼. 조마조마해.',
    movie: 'Inside Out 2',
  },
  {
    id: 'exp-2',
    expression: 'screw up',
    meaningKo: '실수해서 일을 망치다',
    movie: 'Inside Out 2',
  },
  {
    id: 'exp-3',
    expression: 'keep it together',
    meaningKo: '침착함을 유지하다, 정신을 차리다',
    movie: 'Inside Out 2',
  },
  {
    id: 'exp-4',
    expression: 'sort it out',
    meaningKo: '문제를 해결하다, 정리하다',
    movie: 'Notting Hill',
  },
  {
    id: 'exp-5',
    expression: 'was going to ~, but',
    meaningKo: '~하려고 했는데, (대신) ~했다',
    movie: 'Notting Hill',
  },
];

export const DEFAULT_SCENE: SceneConfig = {
  place: 'Outside a university classroom & hallway',
  environmentType: 'classroom_hallway',
  situation:
    'Sujin and Hyunwoo are about to give a group presentation, but Hyunwoo forgot his laptop at home and only brought a tablet.',
  style: '2D animation',
  authorName: 'Yoo Jihyun',
  characters: [
    {
      id: 'char1',
      name: 'Sujin',
      outfitDescription: 'Sage mint cardigan, cream shirt, navy pleated skirt, canvas tote',
      topColor: '#6EA393',
      bottomColor: '#314159',
      hairColor: '#2A2524',
      hairStyle: 'shoulder_bob',
      hasGlasses: false,
      hasToteBag: true,
      voiceName: 'Kore',
    },
    {
      id: 'char2',
      name: 'Hyunwoo',
      outfitDescription: 'Warm oat hoodie, slate denim pants, round glasses',
      topColor: '#D6CCBA',
      bottomColor: '#4A5D73',
      hairColor: '#231F20',
      hairStyle: 'short_parted',
      hasGlasses: true,
      hasToteBag: false,
      voiceName: 'Puck',
    },
  ],
};

export const SAMPLE_STORYBOARD: StoryboardBeat[] = [
  {
    id: 'beat-1',
    beatNumber: 1,
    phase: 'Hook',
    startSec: 0,
    endSec: 7,
    sceneDescription:
      'Sujin paces nervously outside a university classroom holding cue cards.',
    englishLine:
      "Oh no, I've got butterflies about our group presentation today. Where is Hyunwoo?",
    subtitle:
      "Oh no, I've got butterflies about our group presentation today. Where is Hyunwoo?",
    koreanTranslation:
      '어쩌지, 오늘 조별 발표 때문에 너무 떨려. 현우는 어디 있지?',
    speaker: 'char1',
    expressionsUsed: ["I've got butterflies"],
    movies: ['Inside Out 2'],
    emotion: 'nervous',
    prop: 'cue_cards',
    camera: 'close_char1',
  },
  {
    id: 'beat-2',
    beatNumber: 2,
    phase: 'Problem',
    startSec: 7,
    endSec: 15,
    sceneDescription:
      'Hyunwoo runs up out of breath, holding a small tablet instead of a laptop.',
    englishLine:
      "I'm so sorry, I screwed up! I left my laptop at home and only brought my tablet.",
    subtitle:
      "I'm so sorry, I screwed up! I left my laptop at home and only brought my tablet.",
    koreanTranslation:
      '정말 미안해, 내가 일을 망쳤어! 노트북을 집에 두고 태블릿만 가져왔어.',
    speaker: 'char2',
    expressionsUsed: ['screw up'],
    movies: ['Inside Out 2'],
    emotion: 'rushed',
    prop: 'tablet',
    camera: 'close_char2',
  },
  {
    id: 'beat-3',
    beatNumber: 3,
    phase: 'Turn',
    startSec: 15,
    endSec: 23,
    sceneDescription:
      "Sujin takes a deep breath and points at Hyunwoo's tablet with a bright idea.",
    englishLine:
      "Okay, keep it together. Let's use your tablet. We can sort it out right now!",
    subtitle:
      "Okay, keep it together. Let's use your tablet. We can sort it out right now!",
    koreanTranslation:
      '좋아, 침착하자. 네 태블릿을 쓰자. 지금 바로 해결할 수 있어!',
    speaker: 'char1',
    expressionsUsed: ['keep it together', 'sort it out'],
    movies: ['Inside Out 2', 'Notting Hill'],
    emotion: 'hopeful',
    prop: 'tablet',
    camera: 'two_shot',
  },
  {
    id: 'beat-4',
    beatNumber: 4,
    phase: 'Close',
    startSec: 23,
    endSec: 30,
    sceneDescription:
      'Both smile brightly in the hallway after finishing their presentation successfully.',
    englishLine:
      "We actually did it! I was going to panic, but we nailed it! I'm happy!",
    subtitle:
      "We actually did it! I was going to panic, but we nailed it! I'm happy!",
    koreanTranslation:
      '우리 진짜 해냈어! 패닉에 빠질 뻔했는데, 완벽하게 해냈어! 기쁘다!',
    speaker: 'both',
    expressionsUsed: ['was going to ~, but'],
    movies: ['Notting Hill'],
    emotion: 'happy',
    prop: 'cue_cards',
    camera: 'pull_back',
  },
];

export const SAMPLE_QUIZ: QuizQuestion[] = [
  {
    id: 'quiz-1',
    expression: "I've got butterflies",
    beatNumber: 1,
    startSec: 0,
    endSec: 7,
    options: [
      '긴장돼. 조마조마해.',
      '시간이 너무 빨리 지나가다',
      '친구의 말을 깜빡 잊어버리다',
      '갑자기 기분이 아주 들뜨다',
    ],
    correctIndex: 0,
    explanation:
      '"Have butterflies (in one\'s stomach)"는 중요한 발표나 시험을 앞두고 배가 간질거릴 만큼 긴장될 때 쓰는 자연스러운 표현이에요.',
    exampleSentence:
      "I always get butterflies right before speaking in front of class.",
  },
  {
    id: 'quiz-2',
    expression: 'screw up',
    beatNumber: 2,
    startSec: 7,
    endSec: 15,
    options: [
      '나사를 단단히 조이다',
      '실수해서 일을 망치다',
      '발표 순서를 뒤로 미루다',
      '서둘러서 제시간에 도착하다',
    ],
    correctIndex: 1,
    explanation:
      '"Screw up"은 일상 대화에서 실수를 저질러 일을 망쳤을 때 자주 쓰는 구어체 표현이에요.',
    exampleSentence:
      "I really screwed up the first slide, but nobody noticed.",
  },
  {
    id: 'quiz-3',
    expression: 'sort it out',
    beatNumber: 3,
    startSec: 15,
    endSec: 23,
    options: [
      '문제를 해결하다, 정리하다',
      '발표를 아예 포기하다',
      '자료를 전부 삭제하다',
      '새로운 주제를 추천하다',
    ],
    correctIndex: 0,
    explanation:
      '"Sort it out"은 꼬인 상황이나 문제를 차근차근 해결하고 정리한다는 뜻으로 영국·미국 영어 모두에서 널리 쓰여요.',
    exampleSentence:
      "Don't worry about the schedule—we'll sort it out after lunch.",
  },
];

export const PLACE_PRESETS: {
  label: string;
  environmentType: SceneConfig['environmentType'];
}[] = [
  {
    label: 'Outside a university classroom & hallway',
    environmentType: 'classroom_hallway',
  },
  {
    label: 'Cozy campus café near the student union',
    environmentType: 'cafe',
  },
  {
    label: 'Quiet second floor of the university library',
    environmentType: 'library',
  },
  {
    label: 'Sunlit bench on the campus quad',
    environmentType: 'campus_park',
  },
];

export const TOP_COLORS = [
  { name: 'Sage Mint', hex: '#6EA393' },
  { name: 'Warm Oat', hex: '#D6CCBA' },
  { name: 'Soft Slate', hex: '#6B8299' },
  { name: 'Dusty Rose', hex: '#C48F8A' },
  { name: 'Butter Cream', hex: '#DEC484' },
];
