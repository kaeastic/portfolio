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

  // if user already primed and we aren't muted, start now
  if (audioPrimed && !muted && !bgMusic.isPlaying) {
    bgMusic.play();
  }
});

// prime on first user gesture (browser requirement)
function primeAudio() {
  if (audioPrimed) return;
  audioPrimed = true;
  wantPlay = true;                // remember user intent to hear music
  listener.context.resume?.();

  if (bufferLoaded && !muted && !bgMusic.isPlaying) {
    bgMusic.play();
  }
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

// ---------------- Geometry ----------------
const geometry = new RoundedBoxGeometry(2.4, 2.4, 2.4, 8, 0.25);

// Materials: glossy GC vibe
const base = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color('#2b9ac7'),
  roughness: 0.1,
  transmission: 0.4,
  reflectivity: 20,
  metalness: 0.2,
  clearcoat: 5.0,
  clearcoatRoughness: 0.05,
  envMapIntensity: 1.25,
  transparent: true,
  opacity: 0.18,
});

const edgeLabels = ['About', 'Experience', 'Projects', 'Contact'];

function gradientTexture(S = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');

  const grad = ctx.createRadialGradient(S*0.5, S*0.45, S*0.1, S*0.5, S*0.6, S*0.75);
  grad.addColorStop(0, '#5bb7d3');
  grad.addColorStop(1, '#1c3b6a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function frontWithAllLabels(labels, S = 1024, pulseIntensity = 0, hoveredLabel = null) {
  const [top = '', right = '', bottom = '', left = ''] = labels;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');

  const bg = gradientTexture(S);
  ctx.drawImage(bg.image, 0, 0);

  // Calculate pulsing glow intensity (0 to 1)
  const glowIntensity = 0.7 + (pulseIntensity * 0.3); // Base 0.7, pulse adds up to 0.3
  const shadowBlur = 28 + (pulseIntensity * 20); // Pulse from 28 to 48
  const shadowAlpha = glowIntensity;

  // Determine font size based on hover state (1.0 = normal, 1.4 = hovered)
  const getFontSize = (label) => {
    return hoveredLabel === label ? 'bold 160px Arial' : 'bold 115px Arial';
  };

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = `rgba(125,255,99,${shadowAlpha})`; // Green glow for clickability
  ctx.shadowBlur = shadowBlur;

  // TOP
  ctx.font = getFontSize(top);
  ctx.textBaseline = 'top';
  ctx.fillText(top, S / 2, hoveredLabel === top ? 50 : 70);

  // BOTTOM
  ctx.font = getFontSize(bottom);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(bottom, S / 2, S - (hoveredLabel === bottom ? 50 : 70));

  // LEFT vertical
  ctx.save();
  ctx.translate(90, S / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.font = getFontSize(left);
  ctx.textBaseline = 'middle';
  ctx.fillText(left, 0, 0);
  ctx.restore();

  // RIGHT vertical
  ctx.save();
  ctx.translate(S - 90, S / 2);
  ctx.rotate(Math.PI / 2);
  ctx.font = getFontSize(right);
  ctx.textBaseline = 'middle';
  ctx.fillText(right, 0, 0);
  ctx.restore();

  // crisp pass with glow
  ctx.shadowBlur = shadowBlur * 0.5; // Slightly less for crisp text
  ctx.font = getFontSize(top);
  ctx.textBaseline = 'top';        ctx.fillText(top, S/2, hoveredLabel === top ? 50 : 70);
  ctx.font = getFontSize(bottom);
  ctx.textBaseline = 'alphabetic'; ctx.fillText(bottom, S/2, S - (hoveredLabel === bottom ? 50 : 70));
  ctx.save(); ctx.translate(90, S/2);   ctx.rotate(-Math.PI/2); ctx.font = getFontSize(left); ctx.textBaseline='middle'; ctx.fillText(left, 0, 0); ctx.restore();
  ctx.save(); ctx.translate(S-90, S/2); ctx.rotate(Math.PI/2);  ctx.font = getFontSize(right); ctx.textBaseline='middle'; ctx.fillText(right, 0, 0); ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let frontTex = frontWithAllLabels(edgeLabels, 1024, 0);
const sideTex  = gradientTexture();

// Materials order: +X, -X, +Y, -Y, +Z, -Z
let textures = [
  sideTex,  // +X
  sideTex,  // -X
  sideTex,  // +Y
  sideTex,  // -Y
  frontTex, // +Z (front)
  sideTex,  // -Z
];

const materials = textures.map((tex) => {
  const m = base.clone();
  m.map = tex;
  m.emissive = new THREE.Color(0xffffff);
  m.emissiveMap = tex;
  m.emissiveIntensity = 0.9;
  return m;
});

// Environment
const pmrem = new THREE.PMREMGenerator(renderer);
new THREE.TextureLoader().load(
  'https://threejs.org/examples/textures/2294472375_24a3b8ef46_o.jpg',
  (equi) => {
    const envMap = pmrem.fromEquirectangular(equi).texture;
    scene.environment = envMap;
    materials.forEach((m) => { m.envMap = envMap; m.needsUpdate = true; });
  }
);

// Mesh
const cube = new THREE.Mesh(geometry, materials);
scene.add(cube);

camera.position.z = 8;    // back camera up a little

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
controls.target.copy(cube.position);

// ---------------- Postprocessing ----------------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.6, 0.9, 0.85
);
composer.addPass(bloom);

// ---------------- Floating ----------------
gsap.to(cube.position, { y: '+=0.25', duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
gsap.to(cube.position, { x: '+=0.12', duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.2 });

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

  /* ------- Dot-matrix banner (CLICK A MENU OPTION) ------- */
  .gc-banner {
    position: fixed;
    left: 50%;
    transform: translateX(-50%);
    top: 18px;
    pointer-events: none;
    z-index: 9997;
    filter: drop-shadow(0 0 8px rgba(125,255,99,0.35))
            drop-shadow(0 0 16px rgba(125,255,99,0.18));
    animation: pulse-glow 2s ease-in-out infinite;
  }
  @keyframes pulse-glow {
    0%, 100% {
      filter: drop-shadow(0 0 8px rgba(125,255,99,0.35))
              drop-shadow(0 0 16px rgba(125,255,99,0.18));
      opacity: 1;
    }
    50% {
      filter: drop-shadow(0 0 16px rgba(125,255,99,0.7))
              drop-shadow(0 0 32px rgba(125,255,99,0.4));
      opacity: 1;
    }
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

/* ================= Dot-matrix banner ================= */
const banner = createDotBanner('CLICK A MENU OPTION');
drawAndSizeBanner();
window.addEventListener('resize', drawAndSizeBanner);

function createDotBanner(text) {
  const c = document.createElement('canvas');
  c.id = 'gcBanner';
  c.className = 'gc-banner';
  c.dataset.text = text;
  document.body.appendChild(c);
  return c;
}

function drawAndSizeBanner() {
  const c = document.getElementById('gcBanner');
  if (!c) return;
  const ctx = c.getContext('2d', { alpha: false });

  // Wider banner and taller to avoid clipping
  const W = Math.min(1200, Math.floor(window.innerWidth * 0.98));
  const H = Math.round(Math.max(100, Math.min(160, W * 0.14)));

  c.width = W;
  c.height = H;

  drawDotMatrix(ctx, c.dataset.text, W, H);
}

function drawDotMatrix(ctx, text, W, H) {
  // --- layout constants ---
  const grid = 10;         // grid size / dot pitch
  const PAD  = grid * 3;   // safe padding on all sides

  // Background
  ctx.fillStyle = '#07090d';
  ctx.fillRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += grid) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += grid) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // --- render text offscreen, auto-fit to width with padding ---
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const octx = off.getContext('2d');

  // Start big and shrink until it fits inside (W - 2*PAD)
  let fontPx = Math.min(120, Math.floor(W * 0.14));
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.fillStyle = '#fff';

  const targetWidth = W - PAD * 2;
  const centerX = W / 2;
  const centerY = H / 2 + 2; // slight bias down

  // shrink-to-fit loop
  while (fontPx > 24) {
    octx.font = `900 ${fontPx}px Arial`;
    const m = octx.measureText(text);
    const textWidth = m.width;
    const textHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;

    if (textWidth <= targetWidth && textHeight <= (H - PAD * 2)) break;
    fontPx -= 2;
  }

  // draw the white text into the offscreen
  octx.font = `900 ${fontPx}px Arial`;
  octx.fillText(text, centerX, centerY);

  // --- dot sampling into main canvas with padding-aware loop ---
  const data = octx.getImageData(0, 0, W, H).data;
  const step = grid;
  const coreR = Math.max(2, Math.floor(step * 0.22));
  const glowR = Math.max(coreR + 1, Math.floor(step * 0.40));

  for (let y = PAD; y < H - PAD; y += step) {
    for (let x = PAD; x < W - PAD; x += step) {
      const a = data[((y * W + x) << 2) + 3];
      if (a > 80) {
        // glow
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(122,255,104,0.25)';
        ctx.fill();
        // core
        ctx.beginPath();
        ctx.arc(x, y, coreR, 0, Math.PI * 2);
        ctx.fillStyle = '#7dff63';
        ctx.fill();
      }
    }
  }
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
let hoveredLabel = null; // Track which label is currently hovered
let selectedLabel = null;
let savedRotation = new THREE.Euler();

function snapToFrontPose() {
  gsap.to(cube.rotation, {
    x: BASE_POSE.x,
    y: BASE_POSE.y,
    z: 0,
    duration: 0.35,
    ease: 'power2.out',
  });
}

// ------ NEW: spin helpers ------
function spinTowardEdge(edge /* 'TOP'|'RIGHT'|'BOTTOM'|'LEFT' */) {
  const REV = Math.PI * 2;
  const rot = { x: cube.rotation.x, y: cube.rotation.y, z: cube.rotation.z };

  if (edge === 'TOP')        rot.x -= REV;
  else if (edge === 'BOTTOM')rot.x += REV;
  else if (edge === 'RIGHT') rot.y -= REV;
  else if (edge === 'LEFT')  rot.y += REV;

  gsap.to(cube.rotation, {
    x: rot.x,
    y: rot.y,
    z: rot.z,
    duration: 2.6,
    ease: 'power1.inOut',
    onComplete: () => {
      idleSpin = true;
      controls.enableRotate = true;
    }
  });
}

function edgeFromLabel(label) {
  // Your front-face order in frontWithAllLabels(): TOP, RIGHT, BOTTOM, LEFT
  const idx = edgeLabels.indexOf(label);
  return ['TOP','RIGHT','BOTTOM','LEFT'][idx] || 'RIGHT';
}

function onClick(event) {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hit = raycaster.intersectObject(cube);
  if (!hit.length) return;

  const h = hit[0];
  const n = h.face.normal.clone().transformDirection(cube.matrixWorld);
  const isFront = n.z > 0.5;

  if (isFront && h.uv) {
    const u = h.uv.x; // 0..1
    const v = h.uv.y; // 0..1
    const EDGE = 0.22;

    // Map bands to labels (TOP, RIGHT, BOTTOM, LEFT)
    let label = null;
    if (v > 1 - EDGE) label = edgeLabels[0];      // TOP
    else if (u > 1 - EDGE) label = edgeLabels[1]; // RIGHT
    else if (v < EDGE) label = edgeLabels[2];     // BOTTOM
    else if (u < EDGE) label = edgeLabels[3];     // LEFT

    if (!label) return;

    // Play sound
    playSfx(selectSfxBuffer);
    
    // Directional spin based on edge
    const edge = edgeFromLabel(label);
    spinTowardEdge(edge);
    
    // Add scale animation
    gsap.fromTo(
      cube.scale,
      { x: 1, y: 1, z: 1 },
      { x: 1.03, y: 1.03, z: 1.03, duration: 0.2, yoyo: true, repeat: 1 }
    );
    
    // Navigate to the appropriate page after spin animation completes
    let pageUrl = '';
    if (label === 'Experience') {
      pageUrl = 'experience.html';
    } else if (label === 'About') {
      pageUrl = 'about.html';
    } else if (label === 'Projects') {
      pageUrl = 'projects.html';
    } else if (label === 'Contact') {
      pageUrl = 'contact.html';
    }
    
    if (pageUrl) {
      // Wait for spin animation to complete (2.6 seconds) before navigating
      setTimeout(() => {
        window.location.href = pageUrl;
      }, 2600);
    }
  }
}
window.addEventListener('click', onClick);

// Hover detection for labels
function onMouseMove(event) {
  // ignore when panel is open
  if (panel.style.pointerEvents === 'auto') {
    hoveredLabel = null;
    return;
  }

  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hit = raycaster.intersectObject(cube);
  
  if (!hit.length) {
    hoveredLabel = null;
    return;
  }

  const h = hit[0];
  const n = h.face.normal.clone().transformDirection(cube.matrixWorld);
  const isFront = n.z > 0.5;

  if (isFront && h.uv) {
    const u = h.uv.x; // 0..1
    const v = h.uv.y; // 0..1
    const EDGE = 0.22;

    // Map bands to labels (TOP, RIGHT, BOTTOM, LEFT)
    let label = null;
    if (v > 1 - EDGE) label = edgeLabels[0];      // TOP
    else if (u > 1 - EDGE) label = edgeLabels[1]; // RIGHT
    else if (v < EDGE) label = edgeLabels[2];     // BOTTOM
    else if (u < EDGE) label = edgeLabels[3];     // LEFT

    hoveredLabel = label;
  } else {
    hoveredLabel = null;
  }
}
window.addEventListener('mousemove', onMouseMove);

// A/B confirm/cancel
function confirmSelection() {
  hideHud();

  // Directional spin based on edge
  const edge = edgeFromLabel(selectedLabel);
  spinTowardEdge(edge);

  let html;
  if (selectedLabel === 'Experience') {
    html = buildGcExperienceScreen();
  } else if (selectedLabel === 'About') {
    html = buildGcAboutScreen();
  } else if (selectedLabel === 'Projects') {
    html = buildGcProjectsScreen();
  } else if (selectedLabel === 'Contact') {
    html = buildGcContactScreen();
  } else {
    html = `<h2>${selectedLabel}</h2><p>Coming soon.</p>`;
  }

  showPanel(html);

  gsap.fromTo(
    cube.scale,
    { x: 1, y: 1, z: 1 },
    { x: 1.03, y: 1.03, z: 1.03, duration: 0.2, yoyo: true, repeat: 1 }
  );
}

function cancelSelection() {
  hideHud();
  selectedLabel = null;

  // restore rotation and keep idle spin off
  idleSpin = false;
  controls.enableRotate = false;
  gsap.to(cube.rotation, { x: savedRotation.x, y: savedRotation.y, z: savedRotation.z, duration: 0.25, ease: 'power2.out' });

  hidePanel();
}

// HUD removed - clicking labels now directly opens panels

// Keyboard support removed - clicking labels directly opens panels

// ---------------- Animation ----------------
function startupAnimation() {
  cube.rotation.set(0, 0, 0);
  camera.position.set(0, 0, 7.5);

  gsap.to(camera.position, { z: 5.8, duration: 1.4, ease: 'power2.out' });
  gsap.to(cube.rotation, {
    x: BASE_POSE.x,
    y: BASE_POSE.y,
    duration: 0.8,
    ease: 'power2.out',
  });
}

let pulseTime = 0;
function animate() {
  requestAnimationFrame(animate);
  
  // Pulsing animation for labels (2 second cycle)
  pulseTime += 0.016; // ~60fps
  const pulseValue = (Math.sin(pulseTime * Math.PI) + 1) / 2; // 0 to 1
  
  // Update front texture with pulsing glow and hover state
  const newFrontTex = frontWithAllLabels(edgeLabels, 1024, pulseValue, hoveredLabel);
  materials[4].map = newFrontTex;
  materials[4].emissiveMap = newFrontTex;
  materials[4].needsUpdate = true;
  
  if (idleSpin) cube.rotation.y += spinSpeed; // slow idle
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
