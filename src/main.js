import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gsap } from 'gsap';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const BASE_POSE = { x: 0, y: 0 };

let idleSpin = false;
let spinSpeed = 0.0012;
let wobbleTl = null;



const canvas = document.getElementById('canvas');
canvas.style.cursor = 'pointer'; // Make canvas show pointer cursor
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 7.5);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.physicallyCorrectLights = true;

// ---------------- Background music ----------------
const listener = new THREE.AudioListener();
camera.add(listener);

const bgMusic = new THREE.Audio(listener);
const audioLoader = new THREE.AudioLoader();

// 1) initial state from storage (default: NOT muted)
let muted = localStorage.getItem("muteMusic") === "true";
let audioPrimed = false;
let bufferLoaded = false;
let wantPlay = false; // user primed & we want to play once ready

function applyVolume() {
  bgMusic.setVolume(muted ? 0 : 0.35);
}

// load the file
audioLoader.load("/sounds/Getting Glitchy.mp3", (buffer) => {
  bgMusic.setBuffer(buffer);
  bgMusic.setLoop(true);
  bufferLoaded = true;
  applyVolume();

  // Attempt autoplay immediately — works if browser grants it (prior engagement).
  // If blocked, falls back to first-gesture handler below.
  if (!muted) {
    listener.context.resume().then(() => {
      audioPrimed = true;
      if (!bgMusic.isPlaying) bgMusic.play();
    }).catch(() => { /* blocked — first-gesture handler will start it */ });
  }
});

// Fallback: prime on first user gesture in case autoplay was blocked
function primeAudio() {
  if (audioPrimed) return;
  audioPrimed = true;
  listener.context.resume?.();
  if (bufferLoaded && !muted && !bgMusic.isPlaying) bgMusic.play();
}
window.addEventListener("pointerdown", primeAudio, { once: true });
window.addEventListener("keydown", primeAudio, { once: true });

// 'm' manual mute toggle (also write storage so other tabs/pages stay in sync)
window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "m") {
    muted = !muted;
    localStorage.setItem("muteMusic", muted ? "true" : "false");
    applyVolume();

    if (!muted && audioPrimed && bufferLoaded && !bgMusic.isPlaying) {
      bgMusic.play();
    }
  }
});

// 3) react to changes from chords.html (or other tabs)
window.addEventListener("storage", (e) => {
  if (e.key !== "muteMusic") return;
  muted = localStorage.getItem("muteMusic") === "true";
  applyVolume();

  // if unmuted and we *want* music, start it
  if (!muted && audioPrimed && bufferLoaded && !bgMusic.isPlaying) {
    bgMusic.play();
  }
});

// optional: if you want music ON by default whenever home loads
// and the user hasn't explicitly muted it elsewhere, clear the flag:
if (localStorage.getItem("muteMusic") == null) {
  localStorage.setItem("muteMusic", "false");
  muted = false;
  applyVolume();
}


/* ============================================================
   UI SFX (A/B + Back)
   - Plays short "bleep" sounds on confirm (A) and cancel/back (B).
   - Uses one-shot BufferSource so rapid taps can overlap.
   ============================================================ */
const SELECT_SFX_URL = '/sounds/ESM_MG3_fx_button_select_simple_menu_text_01.wav';
const BACK_SFX_URL   = '/sounds/ESM_MG3_fx_button_select_simple_menu_text_01.wav'; // use a different file if you have one

let selectSfxBuffer = null;
let backSfxBuffer = null;
const sfxVolume = 0.7; // master SFX volume (0..1)

audioLoader.load(SELECT_SFX_URL, (buf) => (selectSfxBuffer = buf));
audioLoader.load(BACK_SFX_URL,   (buf) => (backSfxBuffer   = buf));

function playSfx(buffer, { rate = 1.0, volume = sfxVolume } = {}) {
  if (!audioPrimed || !buffer || muted) return;
  const ctx = listener.context;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;

  const gain = ctx.createGain();
  gain.gain.value = volume;

  src.connect(gain).connect(ctx.destination);
  src.start(0);
}

// ---------------- 4-cube menu config ----------------
const CUBE_SIZE = 1.55;
const CUBE_CONFIGS = [
  { label: 'About',      page: 'about.html',      color: '#00cfff', pos: [-1.85,  1.1, 0] },
  { label: 'Experience', page: 'experience.html',  color: '#ff8c00', pos: [ 1.85,  1.1, 0] },
  { label: 'Projects',   page: 'projects.html',    color: '#7dff63', pos: [-1.85, -1.85, 0] },
  { label: 'Contact',    page: 'contact.html',     color: '#cc44ff', pos: [ 1.85, -1.85, 0] },
];

function makeSideTex(hexColor, S = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  const grad = ctx.createRadialGradient(S * 0.5, S * 0.45, S * 0.06, S * 0.5, S * 0.6, S * 0.74);
  grad.addColorStop(0, `rgb(${Math.round(r * 0.28)},${Math.round(g * 0.28)},${Math.round(b * 0.28)})`);
  grad.addColorStop(1, 'rgb(5,7,12)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFrontTex(label, hexColor, S = 512, pulse = 0, hovered = false) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);

  // Near-black background with faint color tint
  ctx.fillStyle = `rgb(${Math.round(r * 0.07)},${Math.round(g * 0.07)},${Math.round(b * 0.07)})`;
  ctx.fillRect(0, 0, S, S);

  // CRT scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let sy = 0; sy < S; sy += 4) ctx.fillRect(0, sy, S, 2);

  // Shrink-to-fit font
  let fontSize = hovered ? Math.floor(S * 0.26) : Math.floor(S * 0.21);
  const maxWidth = S * 0.84;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${fontSize}px Arial`;
  while (ctx.measureText(label).width > maxWidth && fontSize > 22) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px Arial`;
  }

  const cx = S / 2;
  const cy = S / 2;

  // Chromatic aberration — red copy left, cyan copy right, spread pulses wider at peak
  const ca = Math.round(5 + pulse * 6);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,30,30,0.72)';
  ctx.fillText(label, cx - ca, cy);
  ctx.fillStyle = 'rgba(0,225,255,0.72)';
  ctx.fillText(label, cx + ca, cy);

  // Main text with neon glow
  ctx.shadowColor = hexColor;
  ctx.shadowBlur = 16 + pulse * 26;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, cx, cy);
  ctx.shadowBlur = 6 + pulse * 10;
  ctx.fillText(label, cx, cy);

  // Glitch slices — horizontal strips that shift sideways near pulse peaks
  const SLICES = [
    { yFrac: 0.30, hFrac: 0.06, xOff:  16, threshold: 0.70 },
    { yFrac: 0.50, hFrac: 0.04, xOff: -12, threshold: 0.82 },
    { yFrac: 0.66, hFrac: 0.07, xOff:  20, threshold: 0.62 },
    { yFrac: 0.42, hFrac: 0.03, xOff: -24, threshold: 0.88 },
  ];
  for (const sl of SLICES) {
    if (pulse < sl.threshold) continue;
    const intensity = (pulse - sl.threshold) / (1 - sl.threshold);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, Math.floor(sl.yFrac * S), S, Math.floor(sl.hFrac * S));
    ctx.clip();
    ctx.shadowBlur = 0;
    ctx.fillStyle = `rgba(${r},${g},${b},${0.65 * intensity})`;
    ctx.fillText(label, cx + sl.xOff, cy);
    ctx.fillStyle = `rgba(255,255,255,${0.55 * intensity})`;
    ctx.fillText(label, cx + sl.xOff, cy);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const baseMat = new THREE.MeshPhysicalMaterial({
  roughness: 0.08,
  transmission: 0.38,
  metalness: 0.18,
  clearcoat: 4.5,
  clearcoatRoughness: 0.05,
  envMapIntensity: 1.3,
  transparent: true,
  opacity: 0.22,
});

const cubes = [];
const edgeMeshes = [];
const allCubeMaterials = [];

CUBE_CONFIGS.forEach((cfg, i) => {
  const geo = new RoundedBoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE, 8, 0.18);
  const colorObj = new THREE.Color(cfg.color);
  const sideTex = makeSideTex(cfg.color);
  const frontTex = makeFrontTex(cfg.label, cfg.color);

  // +X, -X, +Y, -Y, +Z (front), -Z
  const mats = [sideTex, sideTex, sideTex, sideTex, frontTex, sideTex].map((tex) => {
    const m = baseMat.clone();
    m.color = colorObj.clone();
    m.emissive = colorObj.clone();
    m.map = tex;
    m.emissiveMap = tex;
    m.emissiveIntensity = 0.88;
    return m;
  });
  allCubeMaterials.push(mats);

  const mesh = new THREE.Mesh(geo, mats);
  mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
  mesh.userData = { cfg, index: i };
  scene.add(mesh);
  cubes.push(mesh);

  // Neon edge glow — parented to cube so it moves with it
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE));
  const edgeMat = new THREE.LineBasicMaterial({ color: colorObj.clone() });
  const edgeMesh = new THREE.LineSegments(edgeGeo, edgeMat);
  mesh.add(edgeMesh);
  edgeMeshes.push(edgeMesh);
});

// Pre-compute base colors for edge pulse
const CUBE_BASE_COLORS = CUBE_CONFIGS.map(cfg => new THREE.Color(cfg.color));


const cssCards = CUBE_CONFIGS.map((_cfg) => {
  return { style: { opacity: '0', left: '0', top: '0' } }; // stub — cards removed
});

// -------- Idea 7: Hover spin helpers --------
const spinTweens = new Array(CUBE_CONFIGS.length).fill(null);

function startHoverSpin(idx) {
  if (spinTweens[idx]) return;
  function step() {
    spinTweens[idx] = gsap.to(cubes[idx].rotation, {
      y: cubes[idx].rotation.y + Math.PI * 2,
      duration: 2.6,
      ease: 'none',
      onComplete: () => { spinTweens[idx] = null; if (hoveredCubeIndex === idx) step(); },
    });
  }
  step();
}

function stopHoverSpin(idx) {
  if (spinTweens[idx]) { spinTweens[idx].kill(); spinTweens[idx] = null; }
  const targetY = Math.round(cubes[idx].rotation.y / (Math.PI * 2)) * Math.PI * 2;
  gsap.to(cubes[idx].rotation, { y: targetY, duration: 0.55, ease: 'power2.out' });
}

// Pre-allocated vectors for world-to-screen projection
const _worldPos = new THREE.Vector3();
const _projVec  = new THREE.Vector3();
function worldToScreen(pos) {
  _projVec.copy(pos).project(camera);
  return { x: (_projVec.x * 0.5 + 0.5) * window.innerWidth, y: (-_projVec.y * 0.5 + 0.5) * window.innerHeight };
}

// Environment
const pmrem = new THREE.PMREMGenerator(renderer);
new THREE.TextureLoader().load(
  'https://threejs.org/examples/textures/2294472375_24a3b8ef46_o.jpg',
  (equi) => {
    const envMap = pmrem.fromEquirectangular(equi).texture;
    scene.environment = envMap;
    allCubeMaterials.forEach(mats => mats.forEach(m => { m.envMap = envMap; m.needsUpdate = true; }));
  }
);

camera.position.z = 8;    // back camera up a little
const cube = cubes[0]; // compat alias for legacy functions

// ---------------- Lighting ----------------
scene.add(new THREE.AmbientLight(0xffffff, 0.18));

const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(6, 7, 9);
scene.add(key);

const rim = new THREE.DirectionalLight(0x99bbff, 1.4);
rim.position.set(-6, 3, -8);
scene.add(rim);

const floorBounce = new THREE.DirectionalLight(0x77aaff, 0.6);
floorBounce.position.set(0, -10, 8);
scene.add(floorBounce);

// ---------------- Controls ----------------
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableRotate = false;
controls.enableZoom = false;
controls.target.set(0, 0, 0);
// Prevent OrbitControls from swallowing touch events on mobile
controls.touches = { ONE: THREE.TOUCH.NONE, TWO: THREE.TOUCH.NONE };

// ---------------- Postprocessing ----------------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.6, 0.9, 0.85
);
composer.addPass(bloom);

// ---------------- Floating ----------------
cubes.forEach((mesh, i) => {
  const dur = 2.0 + i * 0.28;
  gsap.to(mesh.position, { y: '+=0.18', duration: dur, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.35 });
  gsap.to(mesh.position, { x: '+=0.09', duration: dur * 0.88, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.18 });
});

// ---------------- Synthwave grid floor ----------------
const GRID_W = 28, GRID_D = 36, X_DIV = 16, Z_DIV = 24;
const GRID_Y = -3.4;
const GRID_CELL = GRID_D / Z_DIV;

const synthGrid = new THREE.Group();
scene.add(synthGrid);

// Z-direction lines — converge at vanishing point
const zLineMat = new THREE.LineBasicMaterial({ color: '#9b30ff', transparent: true, opacity: 0.5 });
for (let i = 0; i <= X_DIV; i++) {
  const x = -GRID_W / 2 + (i / X_DIV) * GRID_W;
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(x, GRID_Y, -GRID_D / 2),
    new THREE.Vector3(x, GRID_Y,  GRID_D / 2),
  ]);
  synthGrid.add(new THREE.Line(geo, zLineMat));
}

// X-direction lines — brighter near camera, fade toward horizon
for (let j = 0; j <= Z_DIV; j++) {
  const t = j / Z_DIV;
  const z = -GRID_D / 2 + t * GRID_D;
  const opacity = 0.08 + t * 0.55;
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-GRID_W / 2, GRID_Y, z),
    new THREE.Vector3( GRID_W / 2, GRID_Y, z),
  ]);
  synthGrid.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#cc44ff', transparent: true, opacity })));
}

// ---------------- Particle field ----------------
const PARTICLE_COUNT = 280;
const pPositions = new Float32Array(PARTICLE_COUNT * 3);
const pColors    = new Float32Array(PARTICLE_COUNT * 3);
const pSpeeds    = new Float32Array(PARTICLE_COUNT * 3);
const pColorPool = CUBE_CONFIGS.map(c => new THREE.Color(c.color));

for (let i = 0; i < PARTICLE_COUNT; i++) {
  pPositions[i*3]   = (Math.random() - 0.5) * 20;
  pPositions[i*3+1] = (Math.random() - 0.5) * 14;
  pPositions[i*3+2] = (Math.random() - 0.5) * 16;
  const col = pColorPool[Math.floor(Math.random() * 4)];
  pColors[i*3] = col.r; pColors[i*3+1] = col.g; pColors[i*3+2] = col.b;
  pSpeeds[i*3]   = (Math.random() - 0.5) * 0.0022;
  pSpeeds[i*3+1] = (Math.random() - 0.5) * 0.0018;
  pSpeeds[i*3+2] = (Math.random() - 0.5) * 0.0022;
}

const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
particleGeo.setAttribute('color',    new THREE.BufferAttribute(pColors,    3));
const particleMat = new THREE.PointsMaterial({ size: 0.065, vertexColors: true, transparent: true, opacity: 0.85, sizeAttenuation: true });
scene.add(new THREE.Points(particleGeo, particleMat));

// ---------------- HUD / Content UI ----------------
injectStyles();

const hud = createHud();           // A Confirm / B Cancel strip
const panel = createPanel();       // content panel

function injectStyles() {
  const style = document.createElement('style');
  style.textContent = `
  /* ------- GameCube HUD strip ------- */
  .hud-strip {
    position: fixed; left: 50%; transform: translateX(-50%);
    bottom: 28px; display: flex; gap: 22px; align-items: center;
    background: rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.12);
    padding: 12px 18px; border-radius: 14px; backdrop-filter: blur(6px);
    font-family: system-ui, Arial; color: #fff; z-index: 9999;
    opacity: 0; pointer-events: none;
  }
  .hud-item { display:flex; align-items:center; gap:10px; }
  .hud-dots { opacity:.7; letter-spacing:.16em }
  /* A/B round buttons with glossy GC vibe */
  .pad-btn {
    width: 32px; height: 32px; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    font-weight: 900; font-family: system-ui, Arial; color: #061b08;
    text-shadow: 0 1px 0 rgba(255,255,255,0.6);
    box-shadow: inset 0 2px 4px rgba(255,255,255,0.5),
                inset 0 -6px 10px rgba(0,0,0,0.35),
                0 8px 24px rgba(0,0,0,0.35);
    border: 1px solid rgba(0,0,0,0.35);
    user-select: none;
  }
  .pad-A {
    background: radial-gradient(circle at 35% 35%, #caffd3 0%, #86f0a0 30%, #2ad66d 60%, #0bb34e 100%);
  }
  .pad-B {
    color:#2a0408;
    background: radial-gradient(circle at 35% 35%, #ffd1d6 0%, #ff8a98 30%, #e1475e 60%, #b3132a 100%);
    text-shadow: 0 1px 0 rgba(255,255,255,0.5);
  }

  /* ------- Slide-in panel ------- */
  .panel {
    position: fixed; right: 24px; top: 24px; bottom: 24px; width: min(520px, 92vw);
    background: rgba(8,10,16,0.88); border: 1px solid rgba(255,255,255,0.1);
    color: #eef4ff; font-family: system-ui, Arial; border-radius: 16px;
    box-shadow: 0 10px 40px rgba(0,0,0,0.35); padding: 0 18px 16px;
    overflow: auto; z-index: 9998; opacity: 0; transform: translateX(30px); pointer-events: none;
  }

  /* ------- GC heading area ------- */
  .gc-head {
    position: sticky; top: 0; background: rgba(8,10,16,0.95);
    padding: 14px 6px 10px; margin: 0 -18px 12px; border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .gc-grid {
    position: relative; margin: 6px 12px 0; padding: 14px 12px 10px;
    background:
      repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 28px),
      repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 28px),
      radial-gradient(ellipse at center, rgba(100,160,190,0.14), rgba(8,10,16,0.8) 60%);
    border-radius: 8px;
  }
  .gc-title {
    font-size: 44px; letter-spacing: .08em; text-transform: uppercase;
    color: #baff51;
    text-shadow:
      -2px -2px 0 #5da52b,  0 -2px 0 #5da52b,  2px -2px 0 #5da52b,
      -2px  0   0 #5da52b,                    2px  0   0 #5da52b,
      -2px  2px 0 #5da52b,  0  2px 0 #5da52b,  2px  2px 0 #5da52b;
    transform: scaleY(1.05);
  }
  .gc-sub { color:#3cdfc6; margin-top: 4px; font-weight:600; }

  /* Content typography */
  .panel h3 { margin: 10px 0 6px; font-size: 18px; }
  .job { margin: 12px 0 14px; }
  .job .title { font-weight: 700; }
  .job .meta { font-size: 12px; opacity: 0.8; margin-bottom: 4px; }
  .job ul { margin: 6px 0 0 18px; }

  /* --------- GameCube "system settings" screen --------- */
  .gc-screen {
    margin: 8px 0 0;
    padding: 22px 16px 18px;
    border-radius: 10px;
    color: #cfe9ff;
    background:
      radial-gradient(ellipse at center, rgba(0,0,0,0.55), rgba(0,0,0,0.85) 60%),
      repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 28px),
      repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 1px, transparent 1px 28px);
  }
  .gc-caption {
    text-align: center;
    font-weight: 700;
    letter-spacing: .06em;
    margin-bottom: 16px;
    opacity: .9;
  }
  .gc-green { color: #baff51; }
  .gc-big {
    font-size: 56px;
    letter-spacing: .1em;
    text-align: center;
    margin: 6px 0 10px;
    text-shadow:
      -2px -2px 0 #5da52b,  0 -2px 0 #5da52b,  2px -2px 0 #5da52b,
      -2px  0   0 #5da52b,                    2px  0   0 #5da52b,
      -2px  2px 0 #5da52b,  0  2px 0 #5da52b,  2px  2px 0 #5da52b;
    transform: scaleY(1.05);
  }
  .gc-subline {
    text-align: center;
    color: #3cdfc6;
    font-weight: 600;
    margin-bottom: 8px;
  }
  .gc-row {
    display: flex; align-items: center; justify-content: center;
    gap: 10px; margin-bottom: 16px;
  }
  .gc-pointer { font-size: 30px; color: #baff51; }
  .gc-number  { font-size: 36px; color: #baff51; letter-spacing: .06em; }
  .gc-jobs {
    margin-top: 8px;
    border-top: 1px solid rgba(255,255,255,0.08);
    padding-top: 10px;
  }
  .gc-job {
    margin: 10px 0; padding: 8px 10px;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 8px;
  }
  .photo-grid video {
    width: 100%;
    height: auto;
    max-width: 100%;
    border-radius: 12px;
    object-fit: cover;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    display: block;
  }
  .photo-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 12px;
    margin-top: 8px;
  }
  .photo-grid img {
    width: 100%;
    height: auto;
    max-width: 100%;
    display: block;
    border-radius: 12px;
    object-fit: cover;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
  }
  .photo-grid .banner {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
  }
  .gc-job .title { color:#e9f6ff; font-weight:800; margin-bottom:2px; }
  .gc-job .meta  { font-size:14px; opacity:.8; margin-bottom:6px; }
  .gc-job .meta a { color: #ffffff; text-decoration: none; font-size: 14px; }
  .gc-job .meta a:hover { color: #e9f6ff; text-decoration: underline; }
  .gc-job ul { margin: 0 0 0 18px; }
  
  /* Pixel-art retro game button */
  .pixel-button {
    display: inline-block;
    padding: 12px 24px;
    border: 4px solid #000;
    background: linear-gradient(to bottom, #f0f0f0 0%, #f0f0f0 33%, #b0b0b0 33%, #b0b0b0 100%);
    color: #000;
    font-family: 'Courier New', 'Courier', monospace;
    font-weight: 900;
    font-size: 16px;
    text-transform: uppercase;
    letter-spacing: 3px;
    text-decoration: none;
    cursor: pointer;
    image-rendering: pixelated;
    image-rendering: -moz-crisp-edges;
    image-rendering: crisp-edges;
    box-shadow: 0 2px 0 rgba(0,0,0,0.3);
    transition: transform 0.1s, box-shadow 0.1s;
    user-select: none;
    line-height: 1.2;
    text-shadow: none;
    -webkit-font-smoothing: none;
    -moz-osx-font-smoothing: unset;
    font-smooth: never;
  }
  .pixel-button:hover {
    transform: translateY(1px);
    box-shadow: 0 1px 0 rgba(0,0,0,0.3);
  }
  .pixel-button:active {
    transform: translateY(2px);
    box-shadow: none;
  }

  /* Panel back button */
  .panel-back-btn {
    background: radial-gradient(circle at 35% 35%, #ffd1d6 0%, #ff8a98 30%, #e1475e 60%, #b3132a 100%);
    color: #2a0408;
    font-weight: 900;
    border: 1px solid rgba(0,0,0,0.35);
    text-shadow: 0 1px 0 rgba(255,255,255,0.6);
    box-shadow:
      inset 0 2px 4px rgba(255,255,255,0.5),
      inset 0 -6px 10px rgba(0,0,0,0.35),
      0 8px 24px rgba(0,0,0,0.35);
    border-radius: 999px;
    padding: 12px 24px;
    cursor: pointer;
    font-size: 16px;
    transition: transform 0.1s, box-shadow 0.1s;
    user-select: none;
  }
  .panel-back-btn:hover {
    transform: translateY(-1px);
    box-shadow:
      inset 0 2px 4px rgba(255,255,255,0.5),
      inset 0 -6px 10px rgba(0,0,0,0.35),
      0 10px 28px rgba(0,0,0,0.4);
  }
  .panel-back-btn:active {
    transform: translateY(1px);
    box-shadow:
      inset 0 2px 4px rgba(255,255,255,0.5),
      inset 0 -4px 8px rgba(0,0,0,0.35),
      0 4px 12px rgba(0,0,0,0.3);
  }
  `;
  document.head.appendChild(style);
}

function createHud() {
  const el = document.createElement('div');
  el.className = 'hud-strip';
  el.innerHTML = `
    <div class="hud-item">
      <span class="pad-B pad-btn">B</span>
      <span class="hud-dots">…</span> Cancel
    </div>
    <div class="hud-item">
      <span class="pad-A pad-btn">A</span>
      <span class="hud-dots">…</span> Confirm
    </div>
  `;
  el.style.display = 'none'; // Hide HUD since we're not using it
  document.body.appendChild(el);
  return el;
}

function createPanel() {
  const el = document.createElement('div');
  el.className = 'panel';
  document.body.appendChild(el);
  return el;
}







function buildGcAboutScreen() {
  return `
    <div class="gc-screen">
      
      <div class="gc-jobs">
        <div class="gc-job">
          <div class="title">Hi, I’m Kaeleigh Wren</div>
          <div class="meta">CS Senior · Montana State University · Graduating December 2025</div>
          <p>
            Hi, I’m Kaeleigh. I didn’t start in computer science I actually began in nursing at Montana Tech and worked as a phlebotomist at St. James during the early pandemic. Somewhere between chaotic shifts and EPIC charts, I realized how much good software can simplify people’s lives, and that’s what pushed me to pivot into CS and attend Montana State University.
          </p>

          <p>
           Since making that switch, I’ve gotten to build some pretty cool things: at Adobe, I developed internal data tools using Python, SQL, FastAPI, and Snowflake; at Lone Peak Precision, I built and deployed a Django application using Docker and AWS ECS/ECR; and on my own, I created the Silvercreek Apartments site a clean, responsive one-pager with floor plans, building details, and a contact form for scheduling tours.
          </p>

          <p>
            When I’m not coding, I’m usually exploring the outdoors, working on IRL (my hobby-matching app), or making music in Ableton. I love learning new tools, taking on projects that challenge me, and turning ideas into real products people can use.
          </p>
        </div>

        <div class="gc-job">
          <div class="title">What I’m Looking For</div>
          <ul>
            <li>Full-time Software Engineering role (full-stack) working across backend, web UX, data, and deployment.</li>
            <li>Experience designing and scaling data-driven systems and user-focused applications.</li>
            <li>Opportunities to build creative tools at the intersection of music, audio, and technology.</li>
            <li>A collaborative team where I can combine my computer science skills with my passion for Ableton Live, sound design, and music production.</li>
          </ul>
        </div>

        <div class="gc-job">
          <div class="title">Skills</div>
          <ul>
            <li><strong>Languages:</strong> Python, C++, Java, JavaScript, HTML, CSS, SQL</li>
            <li><strong>Frameworks & Libraries:</strong> Django, Tailwind, Unity</li>
            <li><strong>Cloud & Deployment:</strong> AWS (ECS, ECR, EC2), Vercel, Docker, cPanel, GoDaddy</li>
            <li><strong>Data & Visualization:</strong> Snowflake, DBeaver, Power BI</li>
            <li><strong>Tools & Workflow:</strong> GitHub, Linux, CI/CD pipelines, Agile development</li>
            <li><strong>Creative & Audio:</strong> Ableton Live, Sound Design, Reading and working through The Audio Programming Book, Web Audio API</li>
          </ul>
        </div>

        <div class="gc-job">
          <div class="title">Things I Love</div>
          <ul>
            <li>Producing original music in Ableton Live the background track on this site was produced by me.</li>
            <li>Exploring the outdoors through hiking and snowboarding.</li>
            <li>Designing retro-inspired user interfaces (special love for the GameCube aesthetic).</li>
          </ul>
        </div>

        <div class="gc-job">
          <div class="photo-grid">
            <img src="images/adobe.jpg" alt="Kaeleigh at Adobe">
          </div>
        </div>
        <div class="gc-job">
          <div class="photo-grid">
            <img src="images/Climbing.jpg" alt="Kaeleigh Climbing">
          </div>
        </div>
        <div class="gc-job">
          <div class="photo-grid">
            <img src="images/mac.jpg" alt="mac">
          </div>
        </div>
        <div class="gc-job">
          <div class="photo-grid">
            <img src="images/camping.jpg" alt="camping">
          </div>
        </div>
      </div>
    </div>
  `;
}



function buildGcExperienceScreen() {
  return `
    
      

    <div class="gc-screen">


      <div class="gc-jobs">
        <div class="gc-job">
          <div class="title">Software Engineer Intern — Adobe (Lehi, UT)</div>
          <div class="meta">Summer 2025</div>
          <ul>
            <li>Analyzed multi-account usage via Python, SQL, FastAPI, Snowflake.</li>
            <li>Built a SQL script to analyze customer behavior/interaction with the service.</li>
            <li>Helped PMs identify features to prioritize/deprecate and optimize performance/cost through data visualization tools.</li>
          </ul>
        </div>

        <div class="gc-job">
          <div class="title">Software Engineer Intern — Lone Peak Precision (Bozeman, MT)</div>
          <div class="meta">Summer 2024</div>
          <ul>
            <li>Created a front-end eccomerce site; containerized with Docker.</li>
            <li>Deployed on AWS ECS/ECR for scalable releases.</li>
            <li>Worked with 3D modeling and back-end calculations of step files.</li>
          </ul>
        </div>

        <div class="gc-job">
          <div class="title">Website Developer — Silver Creek Apartments (Bozeman, MT)</div>
          <div class="meta">Summer 2024</div>
          <ul>
            <li>Created a website for Silver Creek Apartments, targeting prospective apartment buyers.</li>
            <li>Enabled users to view building details, explore floor plans, and contact the building for tours or more information.</li>
            <li>Focused on designing a user-friendly interface to enhance the browsing experience for potential tenants.</li>
          </ul>
        </div>

        <div class="gc-job">
          <div class="title">Barista — Zocalo (Bozeman, MT)</div>
          <div class="meta">May 2024 – May 2025</div>
          <ul>
            <li>Espresso & food prep, customer service, open/close operations.</li>
          </ul>
        </div>
      </div>

      
    </div>
  `;
}

function buildGcProjectsScreen() {
  return `
    

    <div class="gc-screen">

    <div class="gc-jobs">
        <div class="gc-job">
          <div class="title">Silver Creek Website</div>
          <div class="meta"><a href="https://silvercreekbzn.com/" target="_blank">silvercreekbzn.com</a></div>
          <ul>
            <li>Designed and developed a modern, responsive website for Silver Creek, a Bozeman rental property.</li>
            <li>Focused on clean UI, intuitive navigation, and mobile-friendly layouts.</li>
            <li>Implemented fast load times and polished visuals on a one page website to enhance customer experience.</li>
          </ul>
          <div style="margin-top: 12px; text-align: center;">
            <a href="/silvercreek.html" class="pixel-button">Learn More</a>
          </div>
        </div>

        <div class="gc-job">
          <div class="title">In Real Life Hobby Matching App</div>
          <div class="meta">UX Course Design Project</div>
          <ul>
            <li>For my UX Design course, I created IRL, a hobby-matching app designed to help people meet others who share similar interests.</li>
            <li>Applied usability heuristics and UX laws.</li>
            <li>Conducted research through user interviews, surveys, personas, and empathy maps.</li>
            <li>Designed a high-fidelity prototype using Adobe XD.</li>
          </ul>
          <div style="margin-top: 12px; text-align: center;">
            <a href="/InRealLife.html" class="pixel-button">Learn More</a>
          </div>
        </div>
    </div>
  `;
}

function buildGcContactScreen() {
  return `
    <div class="gc-screen">
      <div class="gc-jobs">
        
        <div class="gc-job">
          <div class="title">Phone</div>
          <div class="meta">+1 (406) 220-4025</div>
        </div>

        <div class="gc-job">
          <div class="title">Email</div>
          <div class="meta">kae.m.wren@gmail.com</div>
        </div>

        <div class="gc-job">
          <div class="title">LinkedIn</div>
          <div class="meta"><a href="https://www.linkedin.com/in/kaeleigh-wren-173b80250/" target="_blank">linkedin.com/in/kaeleigh-wren</a></div>
        </div>

        <div class="gc-job">
          <div class="title">GitHub</div>
          <div class="meta"><a href="https://github.com/kaeastic" target="_blank">github.com/kaeastic</a></div>
        </div>

        <div class="gc-job">
          <div class="title">SoundCloud</div>
          <div class="meta"><a href="https://soundcloud.com/kaeastic" target="_blank">soundcloud.com/kaeastic</a></div>
        </div>

        <div class="gc-job">
          <div class="title">TikTok</div>
          <div class="meta"><a href="https://www.tiktok.com/@kaeastic" target="_blank">@kaeastic</a></div>
        </div>

      </div>
    </div>
  `;
}




// Helpers to show/hide HUD & Panel
function showHud() {
  hud.style.pointerEvents = 'auto';
  gsap.to(hud, { opacity: 1, duration: 0.2, ease: 'power2.out' });

  // pause spin, face front, add subtle wobble
  idleSpin = false;
  controls.enableRotate = false;
  snapToFrontPose();

  wobbleTl?.kill();
  wobbleTl = gsap.timeline({ repeat: -1, yoyo: true });
  wobbleTl.to(cube.rotation, { z: 0.07, duration: 0.6, ease: 'sine.inOut' })
          .to(cube.rotation, { z: -0.07, duration: 0.6, ease: 'sine.inOut' });
}
function hideHud() {
  hud.style.pointerEvents = 'none';
  gsap.to(hud, { opacity: 0, duration: 0.2, ease: 'power2.out' });
  wobbleTl?.kill();
  wobbleTl = null;
}
function showPanel(html) {
  const heading = selectedLabel || 'Selected';
  panel.innerHTML = `
    <div class="gc-head">
      <div class="gc-grid">
        <div class="gc-title">${heading}</div>
      </div>
    </div>
    ${html}
    <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.1); text-align: center;">
      <button class="panel-back-btn" onclick="window.hidePanel()">← Back</button>
    </div>
  `;
  panel.style.pointerEvents = 'auto';
  gsap.to(panel, { opacity: 1, x: 0, duration: 0.25, ease: 'power2.out' });
}
function hidePanel() {
  playSfx(backSfxBuffer); // Play back sound when closing panel
  panel.style.pointerEvents = 'none';
  gsap.to(panel, { opacity: 0, x: 30, duration: 0.2, ease: 'power2.in' });

  // back to front pose; no spin
  idleSpin = false;
  controls.enableRotate = false;
  snapToFrontPose();
}
// Expose hidePanel to window for onclick handler
window.hidePanel = hidePanel;

// ---------------- Picking & Flow ----------------
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hoveredCubeIndex = -1;
let selectedLabel = null;
let clickLocked = false;

function snapToFrontPose() { /* no-op in multi-cube layout */ }

function getHitCube() {
  let best = null;
  let bestDist = Infinity;
  for (const mesh of cubes) {
    const hits = raycaster.intersectObject(mesh, false);
    if (hits.length && hits[0].distance < bestDist) {
      bestDist = hits[0].distance;
      best = mesh;
    }
  }
  return best;
}

function onClick(event) {
  if (clickLocked) return;
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hitMesh = getHitCube();
  if (!hitMesh) return;

  const { cfg } = hitMesh.userData;
  clickLocked = true;
  playSfx(selectSfxBuffer);

  // Fade out music then stop before navigating
  if (bgMusic.isPlaying) {
    gsap.to({ vol: bgMusic.getVolume() }, {
      vol: 0,
      duration: 1.2,
      ease: 'power2.in',
      onUpdate: function() { bgMusic.setVolume(this.targets()[0].vol); },
      onComplete: () => bgMusic.stop(),
    });
  }

  gsap.to(hitMesh.rotation, { y: hitMesh.rotation.y + Math.PI * 2, duration: 1.6, ease: 'power2.inOut' });
  gsap.to(hitMesh.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.3, ease: 'power2.out' });

  setTimeout(() => { window.location.href = cfg.page; }, 1600);
}
// Track pointer-down position to distinguish taps from drags
let _pdX = 0, _pdY = 0;

window.addEventListener('pointerdown', (e) => {
  _pdX = e.clientX;
  _pdY = e.clientY;
  // Give immediate visual hover feedback on touch
  if (e.pointerType === 'touch') {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hitMesh = getHitCube();
    const newIdx = hitMesh ? hitMesh.userData.index : -1;
    if (newIdx !== hoveredCubeIndex) {
      if (hoveredCubeIndex !== -1) {
        gsap.to(cubes[hoveredCubeIndex].scale, { x: 1, y: 1, z: 1, duration: 0.15, ease: 'power2.out' });
        stopHoverSpin(hoveredCubeIndex);
      }
      hoveredCubeIndex = newIdx;
      if (newIdx !== -1) {
        gsap.to(cubes[newIdx].scale, { x: 1.12, y: 1.12, z: 1.12, duration: 0.15, ease: 'power2.out' });
        startHoverSpin(newIdx);
      }
    }
  }
});

window.addEventListener('pointerup', (e) => {
  const dx = e.clientX - _pdX;
  const dy = e.clientY - _pdY;
  // Only fire if pointer didn't move much (tap, not scroll/drag)
  if (Math.sqrt(dx * dx + dy * dy) < 14) {
    onClick(e);
  }
  // Clear hover state after touch lift
  if (e.pointerType === 'touch' && hoveredCubeIndex !== -1) {
    gsap.to(cubes[hoveredCubeIndex].scale, { x: 1, y: 1, z: 1, duration: 0.25, ease: 'power2.out' });
    stopHoverSpin(hoveredCubeIndex);
    hoveredCubeIndex = -1;
  }
});

function onMouseMove(event) {
  // Only update hover on mouse (not touch — touch uses pointerdown above)
  if (event.pointerType === 'touch') return;
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hitMesh = getHitCube();
  const newIdx = hitMesh ? hitMesh.userData.index : -1;

  if (newIdx !== hoveredCubeIndex) {
    if (hoveredCubeIndex !== -1) {
      gsap.to(cubes[hoveredCubeIndex].scale, { x: 1, y: 1, z: 1, duration: 0.2, ease: 'power2.out' });
      stopHoverSpin(hoveredCubeIndex);
    }
    hoveredCubeIndex = newIdx;
    if (newIdx !== -1) {
      gsap.to(cubes[newIdx].scale, { x: 1.12, y: 1.12, z: 1.12, duration: 0.2, ease: 'power2.out' });
      startHoverSpin(newIdx);
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'default';
    }
  }
}
window.addEventListener('pointermove', onMouseMove);


// ---------------- Animation ----------------
function startupAnimation() {
  camera.position.set(0, 0, 9);
  cubes.forEach((mesh, i) => {
    mesh.scale.set(0, 0, 0);
    gsap.to(mesh.scale, {
      x: 1, y: 1, z: 1,
      duration: 0.7,
      ease: 'back.out(1.4)',
      delay: 0.2 + i * 0.12,
    });
  });
  gsap.to(camera.position, { z: 5.8, duration: 1.4, ease: 'power2.out' });
}

let pulseTime = 0;
function animate() {
  requestAnimationFrame(animate);

  pulseTime += 0.016;
  const pulseValue = (Math.sin(pulseTime * Math.PI) + 1) / 2;

  cubes.forEach((mesh, i) => {
    const { cfg } = mesh.userData;
    const isHovered = hoveredCubeIndex === i;
    const newTex = makeFrontTex(cfg.label, cfg.color, 512, pulseValue, isHovered);
    const mat = allCubeMaterials[i][4]; // +Z front face
    mat.map = newTex;
    mat.emissiveMap = newTex;
    mat.needsUpdate = true;

    mesh.getWorldPosition(_worldPos);
  });

  // Scroll synthwave grid toward camera
  synthGrid.position.z += 0.032;
  if (synthGrid.position.z >= GRID_CELL) synthGrid.position.z -= GRID_CELL;

  // Drift particles and wrap bounds
  const pos = particleGeo.attributes.position.array;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pos[i*3]   += pSpeeds[i*3];
    pos[i*3+1] += pSpeeds[i*3+1];
    pos[i*3+2] += pSpeeds[i*3+2];
    if (pos[i*3]   >  10) pos[i*3]   = -10;
    if (pos[i*3]   < -10) pos[i*3]   =  10;
    if (pos[i*3+1] >   7) pos[i*3+1] =  -7;
    if (pos[i*3+1] <  -7) pos[i*3+1] =   7;
    if (pos[i*3+2] >   8) pos[i*3+2] =  -8;
    if (pos[i*3+2] <  -8) pos[i*3+2] =   8;
  }
  particleGeo.attributes.position.needsUpdate = true;

  // Pulse neon edge brightness via bloom
  edgeMeshes.forEach((em, i) => {
    const bright = 0.85 + pulseValue * 2.1;
    em.material.color.copy(CUBE_BASE_COLORS[i]).multiplyScalar(bright);
  });

  controls.update();
  composer.render();
}

startupAnimation();
animate();

// ---------------- Resize ----------------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloom.setSize(window.innerWidth, window.innerHeight);
});
