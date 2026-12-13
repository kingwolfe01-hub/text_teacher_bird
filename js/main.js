import * as THREE from 'three';
import { createMaterialLibrary } from './parrot/MaterialLibrary.js';
import { ParrotRig } from './parrot/ParrotRig.js';
import { ClassroomStage } from './stage/ClassroomStage.js';
import { StarParticles } from './stage/StarParticles.js';
import { AnimationController } from './interaction/AnimationController.js';
import { SpeechUI } from './interaction/SpeechUI.js';
import { QuizManager } from './interaction/QuizManager.js';

const container = document.getElementById('canvas-container');
const mats = createMaterialLibrary();
const stage = new ClassroomStage(container, mats);

const rig = new ParrotRig(mats);
stage.add(rig.root);

const starParticles = new StarParticles(stage.scene);
const animator = new AnimationController(rig);

// 左側選單收合 / 展開控制
const vocabPanel = document.getElementById('vocabPanel');
const btnCollapsePanel = document.getElementById('btnCollapsePanel');
const btnExpandPanel = document.getElementById('btnExpandPanel');

const setPanelCollapsed = (collapsed) => {
  vocabPanel?.classList.toggle('collapsed', collapsed);
  if (btnExpandPanel) btnExpandPanel.style.display = collapsed ? 'inline-block' : 'none';
};
btnCollapsePanel?.addEventListener('click', () => setPanelCollapsed(true));
btnExpandPanel?.addEventListener('click', () => setPanelCollapsed(false));

const speechUI = new SpeechUI({
  bubbleEl:      document.getElementById('bubble'),
  scoreEl:       document.getElementById('scoreTag'),
  comboEl:       document.getElementById('comboTag'),
  vocabListEl:   document.getElementById('vocabList'),
  dictInput:     document.getElementById('dictInput'),
  btnSearch:     document.getElementById('btnSearch'),
  bookSelect:    document.getElementById('bookSelect'),
  categoryTabs:  document.getElementById('categoryTabs'),
  unitSelect:    document.getElementById('unitSelect'),
  storyControls: document.getElementById('storyControls'),
  btnPrevLine:   document.getElementById('btnPrevLine'),
  btnPlayStory:  document.getElementById('btnPlayStory'),
  btnNextLine:   document.getElementById('btnNextLine'),
  buttons: {
    btnQuiz:      document.getElementById('btnQuiz'),
    btnMic:       document.getElementById('btnMic'),
    btnRandom:    document.getElementById('btnRandom'),
    btnZoomBoard: document.getElementById('btnZoomBoard'),
    btnSpeak:     document.getElementById('btnSpeak'),
    btnWave:      document.getElementById('btnWave'),
    btnJump:      document.getElementById('btnJump'),
    btnHappy:     document.getElementById('btnHappy')
  },
  onAction: (nextState) => animator.setState(nextState),
  onSpeechEnd: () => {
    if (animator.getState() === 'speak') animator.setState('idle');
  },
  onBoardUpdate: (boardData) => stage.updateChalkboard(boardData),
  onStarBurst: () => {
    const origin = new THREE.Vector3(rig.root.position.x, 1.82, rig.root.position.z);
    starParticles.burst(origin, 18);
  },
  onToggleZoom: (focused) => {
    stage.setBoardFocus(focused);
    if (focused) setPanelCollapsed(true);
  },
  onQuizToggle: () => {
    if (quizManager.isActive()) {
      quizManager.stop();
    } else if (quizManager.start()) {
      speechUI.onQuizStateChange(true);
      setPanelCollapsed(true); // 進入搶答自動收合選單，讓黑板與 Polly 視野最乾淨
    }
  }
});

const quizManager = new QuizManager({
  overlayEl:  document.getElementById('quizOverlay'),
  progressEl: document.getElementById('quizProgress'),
  optionsEl:  document.getElementById('quizOptions'),
  btnReplay:  document.getElementById('btnQuizReplay'),
  btnSkip:    document.getElementById('btnQuizSkip'),
  btnExit:    document.getElementById('btnQuizExit'),
  speechUI
});
speechUI.setQuizManager(quizManager);

// 啟用 3D 點擊互動（點頭、點身體、點黑板）
stage.enableInteraction((zone) => speechUI.handle3DTouch(zone));

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  animator.update(dt, elapsed);
  starParticles.update(dt);
  stage.update(elapsed, dt);
}
animate();
