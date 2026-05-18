/* ============================================================
   app.js — Scene engine + navigation
   ------------------------------------------------------------
   Handles:
   - Per-scene world build/teardown
   - Caption updates
   - Resource panel
   - Keyboard navigation (Space, arrows, 1-9, R)
   - Progress dots
   - Presenter help overlay (?)
   ============================================================ */

(function() {
'use strict';

const { Figure, scenes, help, cancelAllTweens, wait } = window.LongWalk;
const { svg, group, makeGradient, GRADIENTS, background } = help;

let currentSceneIdx = 0;
let currentScene = null;
let isTransitioning = false;
let fig = null;

const stage = document.getElementById('stageSvg');
const worldLayer = document.getElementById('worldLayer');
const objectLayer = document.getElementById('objectLayer');
const figureLayer = document.getElementById('figureLayer');
const overlayLayer = document.getElementById('overlayLayer');
const bgLayer = document.getElementById('bgLayer');
const defsLayer = document.getElementById('defsLayer');

const chapterTag = document.getElementById('chapterTag');
const sceneTitle = document.getElementById('sceneTitle');
const narrative = document.getElementById('narrative');
const resource = document.getElementById('resource');
const resourceLabel = document.getElementById('resourceLabel');
const resourceText = document.getElementById('resourceText');
const progressDots = document.getElementById('progressDots');

// Build gradient defs once
for (const [name, colors] of Object.entries(GRADIENTS)) {
  defsLayer.appendChild(makeGradient('bg-' + name, colors));
}

// Build progress dots
function buildProgressDots() {
  progressDots.innerHTML = '';
  for (let i = 0; i < scenes.length; i++) {
    const dot = document.createElement('div');
    dot.className = 'progress-dot';
    if (i === currentSceneIdx) dot.classList.add('active');
    dot.dataset.idx = i;
    progressDots.appendChild(dot);
  }
}

function updateProgressDots() {
  const dots = progressDots.children;
  for (let i = 0; i < dots.length; i++) {
    dots[i].classList.toggle('active', i === currentSceneIdx);
  }
}

// Clear and rebuild a scene
async function loadScene(idx) {
  if (idx < 0 || idx >= scenes.length) return;
  if (isTransitioning) return;
  isTransitioning = true;

  cancelAllTweens();
  // Wipe layers
  worldLayer.innerHTML = '';
  objectLayer.innerHTML = '';
  figureLayer.innerHTML = '';
  overlayLayer.innerHTML = '';
  // Reset background
  bgLayer.innerHTML = '';

  // Hide captions / resource
  chapterTag.classList.remove('show');
  sceneTitle.classList.remove('show');
  narrative.classList.remove('show');
  resource.classList.remove('show');

  // Brief fade for transition
  await wait(50);

  currentSceneIdx = idx;
  currentScene = scenes[idx];
  updateProgressDots();

  // Set background
  bgLayer.appendChild(svg('rect', {
    x: 0, y: 0, width: 1920, height: 1080,
    fill: `url(#bg-${currentScene.gradient})`,
  }));

  // Create the figure for this scene
  fig = new Figure({ x: 100, y: 920, scale: 1.7, backpack: true });
  fig.face('right');
  figureLayer.appendChild(fig.root);

  // Captions
  chapterTag.textContent = currentScene.chapter;
  sceneTitle.textContent = currentScene.title;
  narrative.textContent = currentScene.narrative;

  // Resource
  if (currentScene.resource) {
    resourceLabel.textContent = currentScene.resource.label;
    resourceText.textContent = currentScene.resource.text;
  } else {
    resourceLabel.textContent = '';
    resourceText.textContent = '';
  }

  // Build the scene's setup
  const ctx = {
    stage, worldLayer, objectLayer, figureLayer, overlayLayer,
    fig,
    LongWalk: window.LongWalk,
    showResource: () => {
      if (currentScene.resource) resource.classList.add('show');
    },
    hideResource: () => resource.classList.remove('show'),
    setNarrative: (txt) => { narrative.textContent = txt; },
  };
  currentScene.setup(ctx);

  // Fade in captions
  setTimeout(() => chapterTag.classList.add('show'), 200);
  setTimeout(() => sceneTitle.classList.add('show'), 800);
  setTimeout(() => narrative.classList.add('show'), 1800);

  isTransitioning = false;

  // Play the scene
  currentScene.play(ctx).catch(err => {
    console.error('Scene playback error:', err);
    const errBox = document.createElement('div');
    errBox.style.cssText = 'position:fixed;top:60px;left:10px;background:#400;color:#fff;padding:10px;z-index:9999;font:12px monospace;max-width:400px;border:1px solid #f44;';
    errBox.textContent = 'Scene error: ' + err.message;
    document.body.appendChild(errBox);
  });
}

function nextScene() {
  if (currentSceneIdx < scenes.length - 1) loadScene(currentSceneIdx + 1);
}
function prevScene() {
  if (currentSceneIdx > 0) loadScene(currentSceneIdx - 1);
}
function replayScene() {
  loadScene(currentSceneIdx);
}

// === Title screen ===
const titleScreen = document.getElementById('titleScreen');
let onTitle = true;

function hideTitle() {
  if (!onTitle) return;
  onTitle = false;
  titleScreen.classList.add('hidden');
  loadScene(0);
}

function showTitle() {
  onTitle = true;
  titleScreen.classList.remove('hidden');
  cancelAllTweens();
  // Clear scene content
  document.getElementById('worldLayer').innerHTML = '';
  document.getElementById('objectLayer').innerHTML = '';
  document.getElementById('figureLayer').innerHTML = '';
  document.getElementById('overlayLayer').innerHTML = '';
  document.getElementById('bgLayer').innerHTML = '';
  document.getElementById('chapterTag').classList.remove('show');
  document.getElementById('sceneTitle').classList.remove('show');
  document.getElementById('narrative').classList.remove('show');
  document.getElementById('resource').classList.remove('show');
}

// === Keyboard ===
document.addEventListener('keydown', (e) => {
  // Don't capture if a modifier is held (browser shortcuts)
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const key = e.key;

  // On title screen, only Space starts the show
  if (onTitle) {
    if (key === ' ' || key === 'Enter' || key === 'ArrowRight') {
      e.preventDefault();
      hideTitle();
    } else if (key.toLowerCase() === 'f') {
      e.preventDefault();
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    }
    return;
  }

  if (key === ' ' || key === 'ArrowRight') {
    e.preventDefault();
    nextScene();
  } else if (key === 'ArrowLeft') {
    e.preventDefault();
    prevScene();
  } else if (key.toLowerCase() === 'r') {
    e.preventDefault();
    replayScene();
  } else if (key >= '1' && key <= '9') {
    const n = parseInt(key, 10) - 1;
    if (n < scenes.length) loadScene(n);
  } else if (key === '0') {
    // 0 maps to scene 10 (index 9)
    if (scenes.length > 9) loadScene(9);
  } else if (key === '-' || key === '=') {
    // - or = maps to scene 11 (index 10) - the takeaways
    if (scenes.length > 10) loadScene(10);
  } else if (key.toLowerCase() === 't') {
    e.preventDefault();
    showTitle();
  } else if (key === '?' || key === '/') {
    e.preventDefault();
    document.getElementById('helpOverlay').classList.toggle('show');
  } else if (key === 'Escape') {
    document.getElementById('helpOverlay').classList.remove('show');
  } else if (key.toLowerCase() === 'f') {
    e.preventDefault();
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  }
});

// Click on title screen also begins
titleScreen.addEventListener('click', hideTitle);

// Click on progress dot to jump
progressDots.addEventListener('click', (e) => {
  if (e.target.classList.contains('progress-dot')) {
    loadScene(parseInt(e.target.dataset.idx, 10));
  }
});

// Click handlers on nav buttons
document.getElementById('navPrev').addEventListener('click', prevScene);
document.getElementById('navNext').addEventListener('click', nextScene);
document.getElementById('navReplay').addEventListener('click', replayScene);

// === Boot ===
buildProgressDots();
// Don't load any scene yet — the title screen is showing, and the user starts with Space.

})();
