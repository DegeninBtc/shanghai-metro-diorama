import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { buildGeology } from './geology.js';
import { buildUnderground } from './underground.js';
import { buildStreet } from './street.js';
import { createSimulation } from './simulation.js';

const container = document.getElementById('canvas-container');
const hintEl = document.getElementById('hud-hint');
const urlParams = new URLSearchParams(window.location.search);
const isCaptureMode = urlParams.get('capture') === '1';
if (isCaptureMode) {
  document.body.classList.add('capture-mode');
}

// --- Renderer ---
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: isCaptureMode,
});
renderer.setPixelRatio(isCaptureMode ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
container.appendChild(renderer.domElement);

// --- Scene ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060911);

// --- Camera (3/4 Overhead Miniature Framing) ---
const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.5, 180);
camera.position.set(30.5, 19.0, 34.5);

// --- Post-Processing (Cinematic Bloom + Tone Mapping Output) ---
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.28,  // strength: crisp cinematic glow without blowing out text
  0.52,  // radius
  0.78   // threshold
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

// --- OrbitControls (360° Drag + Wheel + Touch Pinch + Auto-Orbit Resume) ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, -2.5, 0.5);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.panSpeed = 0.6;
controls.rotateSpeed = 0.72;
controls.zoomSpeed = 0.9;
controls.minDistance = 14;
controls.maxDistance = 68;
controls.minPolarAngle = 0.22;
controls.maxPolarAngle = Math.PI * 0.56;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.42;
controls.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};
controls.update();

// --- Global Night Studio Lighting Rig ---
// Soft midnight ambient hemisphere (cool moonlight sky, deep slate bounce)
const hemi = new THREE.HemisphereLight(0x4c6b99, 0x161b26, 0.58);
scene.add(hemi);

// Crisp moonlight key light casting subtle architectural shadows across the street
const moonKey = new THREE.DirectionalLight(0x9bc0f0, 0.95);
moonKey.position.set(18, 28, 16);
moonKey.castShadow = true;
moonKey.shadow.mapSize.set(2048, 2048);
moonKey.shadow.camera.near = 5;
moonKey.shadow.camera.far = 75;
moonKey.shadow.camera.left = -18;
moonKey.shadow.camera.right = 18;
moonKey.shadow.camera.top = 18;
moonKey.shadow.camera.bottom = -18;
moonKey.shadow.bias = -0.0005;
scene.add(moonKey);

// Subtle warm rim light from the opposite angle so cutaway soil & pipes catch sculptural depth
const rimLight = new THREE.DirectionalLight(0x526b8c, 0.48);
rimLight.position.set(-22, 8, -18);
scene.add(rimLight);

// Soft front & left-flank studio fill for the exposed cutaway soil & utility pipes
const cutawayFill = new THREE.DirectionalLight(0x88acd4, 0.55);
cutawayFill.position.set(12, -5, 28);
scene.add(cutawayFill);

const cutawayLeftFill = new THREE.DirectionalLight(0x7c9bc2, 0.45);
cutawayLeftFill.position.set(-24, -4, 14);
scene.add(cutawayLeftFill);

// --- Build Floating Shanghai Diorama ---
const dioramaRoot = new THREE.Group();
scene.add(dioramaRoot);

const geology = buildGeology();
dioramaRoot.add(geology);

const underground = buildUnderground();
dioramaRoot.add(underground.group);

const street = buildStreet();
dioramaRoot.add(street.group);

const simulation = createSimulation({ underground, street });
dioramaRoot.add(simulation.group);

// --- Subtle Floating Shadow Glow beneath the suspended diorama ---
const shadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 34),
  new THREE.MeshBasicMaterial({
    color: 0x020307,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  })
);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.y = -15.4;
scene.add(shadowPlane);

// --- Auto-Orbit Idle Resume Logic ---
let idleTimer = 0;
let isUserInteracting = false;
const IDLE_RESUME_SECONDS = 4.0;
let currentAutoSpeed = 0.42;

const onInteractStart = () => {
  isUserInteracting = true;
  idleTimer = 0;
  controls.autoRotate = false;
  currentAutoSpeed = 0;
  cancelCameraTransition();
  if (hintEl) hintEl.classList.add('dim');
};

const onInteractEnd = () => {
  isUserInteracting = false;
  idleTimer = 0;
};

controls.addEventListener('start', onInteractStart);
controls.addEventListener('end', onInteractEnd);

renderer.domElement.addEventListener('wheel', () => {
  idleTimer = 0;
  controls.autoRotate = false;
  currentAutoSpeed = 0;
  cancelCameraTransition();
}, { passive: true });

// --- Camera Presets ---
const CAMERA_PRESETS = {
  overview: { pos: [30.5, 19.0, 34.5], target: [0, -2.5, 0.5] },
  street: { pos: [19.5, 12.0, 21.0], target: [-1.5, 2.2, -0.8] },
  concourse: { pos: [14, -0.8, 22], target: [-1.0, -2.5, 4.5] },
  platform: { pos: [14, -4.5, 23], target: [0.0, -6.5, 6.5] },
  deep: { pos: [25, -8.5, 18], target: [7.8, -10.8, 1.5] },
  cutaway: { pos: [-26, 6.0, 26], target: [0, -5.0, 0] },
};

let camTransition = null;
function cancelCameraTransition() {
  camTransition = null;
}

function goToPreset(name) {
  const p = CAMERA_PRESETS[name];
  if (!p) return;
  controls.autoRotate = false;
  currentAutoSpeed = 0;
  idleTimer = 0;
  camTransition = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...p.pos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...p.target),
    t: 0,
    duration: 1.15,
  };
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === name);
  });
}

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => goToPreset(btn.dataset.view));
});

// --- Continuous 32-Second Beat-Synced 4K Cinema Tour (120 BPM, silky-smooth transitions, no jarring zoom jumps!) ---
// Each keyframe lands on an exact musical downbeat with smooth S-curve easing and balanced framing distances.
const TOUR_KEYFRAMES = [
  // 0.0s -> 3.0s: Direct full-brightness 3/4 Panorama Hero reveal (NO black intro)
  { t: 0.0,  pos: [30.5, 19.0, 34.5], target: [0.0, -2.5, 0.5] },
  { t: 3.0,  pos: [27.0, 17.2, 33.0], target: [-0.4, -2.0, 0.4] },
  // 4.0s -> 7.0s: Smooth beat-synced glide to East Nanjing Rd Street (moderate comfortable distance ~28)
  { t: 4.2,  pos: [21.5, 12.2, 23.5], target: [-1.2, 1.8, -0.4] },
  { t: 7.0,  pos: [16.5, 10.5, 25.0], target: [-1.4, 1.4, 0.4] },
  // 8.0s -> 11.0s: Smooth crane down to B1 Concourse, Escalators & Turnstiles (distance ~26)
  { t: 8.2,  pos: [14.5, 1.8, 26.5],  target: [-1.0, -2.2, 4.0] },
  { t: 11.0, pos: [9.5, 0.6, 26.0],   target: [0.2, -2.5, 4.6] },
  // 12.0s -> 17.0s: Smooth glide to B2 Line 2 Train Arrival, Synced Doors & Boarding (distance ~25)
  { t: 12.2, pos: [14.0, -3.4, 25.5], target: [-0.5, -6.0, 6.4] },
  { t: 17.0, pos: [9.5, -4.0, 25.2],  target: [0.8, -6.2, 6.8] },
  // 18.0s -> 21.0s: Smooth orbit around front-right into B3 Line 10 Deep Shield Tunnel (distance ~25)
  { t: 18.4, pos: [27.0, -7.2, 18.5], target: [7.6, -10.4, 1.6] },
  { t: 21.0, pos: [26.5, -7.8, 12.0], target: [7.6, -10.6, 0.4] },
  // 22.0s -> 25.0s: Smooth wide sweep across front-left Geological Strata & Utility Pipes (distance ~34)
  { t: 22.8, pos: [-22.5, 4.5, 27.0], target: [-1.0, -4.5, 1.0] },
  { t: 25.5, pos: [-25.0, 7.5, 24.0], target: [0.0, -3.5, 0.5] },
];

function smootherstep(x) {
  const c = Math.max(0, Math.min(1, x));
  return c * c * c * (c * (c * 6 - 15) + 10);
}

function setTourCameraAt(timeSec) {
  const t = Math.max(0, Math.min(32.0, timeSec));

  // Final Act (25.5s -> 32.0s): Seamless continuous 360° orbit starting from exact end of Keyframe 25.5s!
  if (t >= 25.5) {
    const u = smootherstep((t - 25.5) / (32.0 - 25.5));
    const startX = -25.0;
    const startZ = 24.0;
    const endX = 30.5;
    const endZ = 34.5;
    const startAng = Math.atan2(startX, startZ);          // ~ -46 deg
    const endAng = Math.atan2(endX, endZ) - Math.PI * 2;  // Full smooth orbit around the back & right side back to hero +41 deg!
    const startRad = Math.hypot(startX, startZ);          // ~ 34.6
    const endRad = Math.hypot(endX, endZ);                // ~ 46.0
    const ang = startAng + (endAng - startAng) * u;
    const rad = startRad + (endRad - startRad) * u;
    const camY = 7.5 + (19.0 - 7.5) * u;
    camera.position.set(Math.sin(ang) * rad, camY, Math.cos(ang) * rad);
    controls.target.set(0.0, -3.5 + (-2.5 - -3.5) * u, 0.5);
    controls.update();
    return;
  }

  const kfs = TOUR_KEYFRAMES;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (t <= b.t) {
      const u = smootherstep((t - a.t) / (b.t - a.t));
      camera.position.set(
        a.pos[0] + (b.pos[0] - a.pos[0]) * u,
        a.pos[1] + (b.pos[1] - a.pos[1]) * u,
        a.pos[2] + (b.pos[2] - a.pos[2]) * u
      );
      controls.target.set(
        a.target[0] + (b.target[0] - a.target[0]) * u,
        a.target[1] + (b.target[1] - a.target[1]) * u,
        a.target[2] + (b.target[2] - a.target[2]) * u
      );
      controls.update();
      return;
    }
  }
}

// Pre-warm simulation in capture mode so Frame 0 already has bustling street & Line 2 train at platform!
let capturePrewarmed = false;
function ensureCapturePrewarmed() {
  if (capturePrewarmed) return;
  capturePrewarmed = true;
  // Advance 7.4s in small steps so traffic queues & Line 2 train are in prime positions
  for (let i = 0; i < 148; i++) {
    simulation.update(0.05);
  }
}

// Expose helper for automated visual inspection & deterministic 4K video rendering
window.__diorama = {
  goToPreset,
  setCamera: (px, py, pz, tx, ty, tz) => {
    cancelCameraTransition();
    controls.autoRotate = false;
    camera.position.set(px, py, pz);
    controls.target.set(tx, ty, tz);
    controls.update();
  },
  renderTourFrame: (timeSec, dtSec) => {
    ensureCapturePrewarmed();
    // Run simulation at 1.45x brisk pace so trains, doors, traffic lights & crowds feel lively!
    simulation.update(dtSec * 1.45);
    setTourCameraAt(timeSec);
    composer.render();
  },
};

// --- Resize Handler ---
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// --- Main Render Loop ---
const clock = new THREE.Clock();

function animate() {
  if (isCaptureMode) return;
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // Update simulation (trains, doors, escalators, traffic, crowds)
  simulation.update(dt);

  // Smooth camera preset transition
  if (camTransition) {
    camTransition.t += dt / camTransition.duration;
    const u = Math.min(1, camTransition.t);
    const eased = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, eased);
    controls.target.lerpVectors(controls.target, camTransition.endTarget, eased);
    if (u >= 1) camTransition = null;
  } else if (!isUserInteracting) {
    idleTimer += dt;
    if (idleTimer >= IDLE_RESUME_SECONDS) {
      controls.autoRotate = true;
      currentAutoSpeed = Math.min(0.42, currentAutoSpeed + dt * 0.22);
      controls.autoRotateSpeed = currentAutoSpeed;
    }
  }

  controls.update();
  composer.render();
}

if (!isCaptureMode) {
  animate();
} else {
  controls.enableDamping = false;
  controls.autoRotate = false;
  setTourCameraAt(0);
  composer.render();
}
