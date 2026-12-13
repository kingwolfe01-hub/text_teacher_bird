export const CONFIG = {
  camera: {
    fov: 38,
    // 黃金三欄構圖：左留給可收合選單、中放完整 3D 黑板、右放 Teacher Polly
    position: [0.18, 1.78, 5.45],
    target: [0.06, 1.12, -0.18],
    // 放大黑板特寫鏡頭
    boardFocusPosition: [-0.26, 1.48, 2.28],
    boardFocusTarget: [-0.46, 1.42, -0.58],
    minDistance: 2.0,
    maxDistance: 8.6
  },
  // 本地圖片與音檔資料夾設定（對應 sf1~sf8 在外層的目錄架構）
  // 範例：./sf1/images/ant.webp、./sf1/vocab-audio/ant.mp3
  media: {
    rootDir: '.', // 若 sf1~sf8 放在 assets/ 裡，改為 './assets' 即可
    imageSubdir: 'images',
    audioSubdirs: {
      vocabularyUnits: 'vocab-audio',
      sentenceUnits:   'sentence-audio',
      dailyTalkUnits:  'sentence-audio',
      storyUnits:      'story-audio',
      default:         'vocab-audio'
    }
  },
  speech: {
    lang: 'en-US',
    rate: 0.92,
    pitch: 1.16,
    typewriterSpeedMs: 22
  },
  actions: {
    wave:      "Hello there! Welcome to our English island!",
    jump:      "Hooray! Let's jump for joy!",
    happy:     "Yay! You are doing a wonderful job!",
    surprised: "Whoa! What a super great question!"
  },
  // 3D 點擊互動台詞
  touchPhrases: {
    head: [
      "Hehe! That tickles my feathers!",
      "Yay! You patted Teacher Polly!",
      "Keep going! You are an English superstar!"
    ],
    body: [
      "Boing! Ready for the next English challenge?",
      "Whoa! Let's jump and learn together!",
      "You've got this! Let's practice one more!"
    ]
  },
  phrases: [
    "Look at the board! Let's read together!",
    "Good morning, everyone! Ready for English class?",
    "Awesome job! You are an English superstar today!"
  ]
};
