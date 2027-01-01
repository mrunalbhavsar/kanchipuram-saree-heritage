/* =====================================================================
   Scene 6: Hung Out to Dry — Physics-Driven 3D Falling Silk Bundles
   - Authentic traditional wooden A-frame drying rack with pegged joints
   - Initially EMPTY rack, then 3 thick lustrous silk bundles FALL FROM ABOVE:
     1) Rich Magenta / Deep Pink
     2) Bright Golden Yellow / Saffron
     3) Deep Royal Purple
   - Gravity drop, wrap/fold over cylindrical rod, damped bounce & gentle breeze
   - Interactive drag-to-rotate + Replay Drop button
   ===================================================================== */

import * as THREE from './node_modules/three/build/three.module.js';

const LOOP_SECONDS = 16.5;
const ROD_Y = 1.65;
const ROD_R = 0.095;

const BUNDLE_SPECS = [
  {
    name: 'magenta',
    x: -1.48,
    dropStart: 0.11, // ~1.8s
    dropDur: 0.11,
    baseColor: 0xb8125c,
    highlight: 0xff80b5,
    sheenColor: 0xff9ec7,
    length: 2.38
  },
  {
    name: 'yellow',
    x: 0.0,
    dropStart: 0.31, // ~5.1s
    dropDur: 0.11,
    baseColor: 0xe6a117,
    highlight: 0xffe478,
    sheenColor: 0xffe791,
    length: 2.48
  },
  {
    name: 'purple',
    x: 1.48,
    dropStart: 0.51, // ~8.4s
    dropDur: 0.11,
    baseColor: 0x58177d,
    highlight: 0xb67de0,
    sheenColor: 0xc292e6,
    length: 2.32
  }
];

let renderer, scene, camera;
let bundles = [];
let seqProgress = 0;
let lastFrame = performance.now();
let isDragging = false;
let lastX = 0;
let lastY = 0;
let orbitAngle = 0.18;
let orbitPitch = 0.14;
let lastInteract = -10;
let initialized = false;

function buildWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6c3e20';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    const y = Math.random() * 512;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(54, 28, 12, 0.25)' : 'rgba(138, 86, 46, 0.18)';
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 16, 340, y + (Math.random() - 0.5) * 16, 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/* ---------------------------------------------------------------------
   Construct a Thick Draped 3D Silk Bundle (34 individual flowing strands)
   Wrapped over the cylindrical rod (front + top arc + back hanging tail)
   --------------------------------------------------------------------- */
function createSilkBundle(spec) {
  const group = new THREE.Group();
  group.position.set(spec.x, ROD_Y + 6.5, 0);

  const strands = [];
  const STRAND_COUNT = 34;
  const SEG_COUNT = 26;

  const silkMat = new THREE.MeshPhysicalMaterial({
    color: spec.baseColor,
    roughness: 0.28,
    metalness: 0.08,
    sheen: 1.0,
    sheenRoughness: 0.34,
    sheenColor: new THREE.Color(spec.sheenColor),
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    side: THREE.DoubleSide
  });

  // Slight color variation sub-material for luscious multi-thread depth
  const silkMatAlt = silkMat.clone();
  silkMatAlt.color = new THREE.Color(spec.baseColor).lerp(new THREE.Color(spec.highlight), 0.18);

  for (let i = 0; i < STRAND_COUNT; i++) {
    const lane = (i / (STRAND_COUNT - 1)) - 0.5;
    const xOff = lane * 0.72 + (Math.sin(i * 3.7) * 0.018);
    const zThickness = (Math.cos(i * 2.3) * 0.5 + 0.5) * 0.075;
    const lenJitter = (Math.sin(i * 4.1) * 0.5) * 0.26;
    const width = 0.036 + (i % 3) * 0.008;

    const geo = new THREE.PlaneGeometry(width, 1, 1, SEG_COUNT);
    const mesh = new THREE.Mesh(geo, i % 3 === 0 ? silkMatAlt : silkMat);
    mesh.position.x = xOff;
    group.add(mesh);

    strands.push({
      mesh,
      xOff,
      zThickness,
      len: spec.length + lenJitter,
      phase: i * 0.65 + spec.x * 2.0,
      segCount: SEG_COUNT
    });
  }

  scene.add(group);
  return { spec, group, strands };
}

/* ---------------------------------------------------------------------
   Update Strand Geometry for Falling → Catching on Rod → Hanging → Sway
   foldFactor = 0 (stretched vertical falling sheet), 1 (folded cleanly over rod)
   --------------------------------------------------------------------- */
function updateBundleStrands(bundle, foldFactor, swingAmp, t) {
  const { strands } = bundle;
  for (let s = 0; s < strands.length; s++) {
    const st = strands[s];
    const p = st.mesh.geometry.attributes.position;
    const N = st.segCount;
    const L = st.len;
    const r = ROD_R + 0.018 + st.zThickness;

    for (let j = 0; j <= N; j++) {
      // u ∈ [-1, 1]: -1 = back tail end, 0 = center draped over top of rod, +1 = front tail end
      const u = (j / N) * 2 - 1;
      const absU = Math.abs(u);
      const sideSign = u >= 0 ? 1 : -1;

      // Target FOLDED coordinates (draped naturally over the cylindrical wooden rod)
      let fy, fz;
      const wrapEnd = 0.14;
      if (absU <= wrapEnd) {
        const theta = (u / wrapEnd) * (Math.PI / 2); // -PI/2 (back) -> 0 (top) -> +PI/2 (front)
        fy = Math.cos(theta) * r;
        fz = Math.sin(theta) * r;
      } else {
        const dropDist = ((absU - wrapEnd) / (1 - wrapEnd)) * L;
        fy = -dropDist;
        const flare = Math.sin(dropDist * 1.45 + st.phase) * 0.055 * (dropDist / L);
        fz = sideSign * (r + dropDist * 0.02 + flare);
      }

      // Target FALLING coordinates (gracefully streaming downward before catching the rod)
      const fallY = 0.4 - Math.abs(u) * 1.15;
      const fallZ = sideSign * (0.28 + absU * 0.34) + Math.sin(u * 4 + t * 8 + st.phase) * 0.12;

      const y = fallY * (1 - foldFactor) + fy * foldFactor;
      const swayZ = swingAmp * Math.pow(Math.max(0, absU - wrapEnd), 1.25) * Math.sin(t * 2.8 + st.phase * 0.35);
      const breezeX =
        Math.sin(t * 1.85 + st.phase + absU * 2.6) * (0.045 * Math.pow(absU, 1.35)) * foldFactor;
      const z = fallZ * (1 - foldFactor) + (fz + swayZ) * foldFactor;

      const idxL = j * 2;
      const idxR = j * 2 + 1;
      const halfW = 0.022;
      p.setXYZ(idxL, -halfW + breezeX, y, z);
      p.setXYZ(idxR, halfW + breezeX, y, z);
    }

    p.needsUpdate = true;
    st.mesh.geometry.computeVertexNormals();
  }
}

/* ---------------------------------------------------------------------
   Build Complete Traditional Wooden A-Frame Drying Rack
   --------------------------------------------------------------------- */
function buildDryingRack() {
  const woodTex = buildWoodTexture();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.68,
    metalness: 0.04
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x4d2a15,
    roughness: 0.74
  });
  const pegMat = new THREE.MeshStandardMaterial({ color: 0x3b1f0e, roughness: 0.85 });

  // Long cylindrical horizontal wooden rod across the upper frame
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(ROD_R, ROD_R, 5.45, 24), woodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, ROD_Y, 0);
  scene.add(rod);

  // Decorative turned end caps on the horizontal rod
  [-2.74, 2.74].forEach((ex) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(ROD_R * 1.25, 16, 12), woodDarkMat);
    cap.position.set(ex, ROD_Y, 0);
    scene.add(cap);
  });

  // Two traditional A-shaped wooden supporting stands (left & right)
  [-2.32, 2.32].forEach((sx) => {
    // Front & back slanted A-frame legs
    [-1, 1].forEach((dir) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.65, 0.16), woodMat);
      leg.position.set(sx, 0.0, dir * 0.42);
      leg.rotation.x = dir * 0.22;
      scene.add(leg);
    });

    // Horizontal lower A-frame cross brace
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.38), woodDarkMat);
    brace.position.set(sx, -0.78, 0);
    scene.add(brace);

    // Top saddle block & wooden joint peg cradling the rod
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.34), woodDarkMat);
    saddle.position.set(sx, ROD_Y - 0.04, 0);
    scene.add(saddle);

    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 10), pegMat);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(sx, ROD_Y, 0.14);
    scene.add(peg);
  });

  // Soft studio ground shadow underneath the rack
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 512;
  shCanvas.height = 128;
  const sCtx = shCanvas.getContext('2d');
  const g = sCtx.createRadialGradient(256, 64, 20, 256, 64, 240);
  g.addColorStop(0, 'rgba(68, 36, 14, 0.28)');
  g.addColorStop(0.6, 'rgba(68, 36, 14, 0.1)');
  g.addColorStop(1, 'rgba(68, 36, 14, 0)');
  sCtx.fillStyle = g;
  sCtx.fillRect(0, 0, 512, 128);
  const floorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 2.2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCanvas), transparent: true, depthWrite: false })
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.set(0, -1.78, 0);
  scene.add(floorShadow);
}

/* ---------------------------------------------------------------------
   Initialize Three.js Scene
   --------------------------------------------------------------------- */
function initDryingScene() {
  const container = document.getElementById('drying-canvas-container');
  if (!container || initialized) return;

  const w = container.clientWidth || 600;
  const h = container.clientHeight || 560;

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
  camera.position.set(1.2, 1.3, 8.8);
  camera.lookAt(0, 0.45, 0);

  // Warm sunlit heritage studio lighting
  scene.add(new THREE.AmbientLight(0xfff4de, 0.88));

  const keyLight = new THREE.DirectionalLight(0xfff4d4, 2.25);
  keyLight.position.set(5.5, 8.0, 6.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffdf9e, 1.25);
  rimLight.position.set(-5.0, 3.8, -3.5);
  scene.add(rimLight);

  buildDryingRack();
  bundles = BUNDLE_SPECS.map(createSilkBundle);

  // Interactive drag-to-rotate from every side angle
  const dom = renderer.domElement;
  dom.style.cursor = 'grab';
  dom.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    lastInteract = performance.now() / 1000;
    dom.style.cursor = 'grabbing';
  });
  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    orbitAngle -= (e.clientX - lastX) * 0.008;
    orbitPitch = Math.max(-0.04, Math.min(0.58, orbitPitch + (e.clientY - lastY) * 0.0045));
    lastX = e.clientX;
    lastY = e.clientY;
    lastInteract = performance.now() / 1000;
  });
  window.addEventListener('pointerup', () => {
    isDragging = false;
    dom.style.cursor = 'grab';
  });

  window.addEventListener('resize', () => {
    const nw = container.clientWidth || 600;
    const nh = container.clientHeight || 560;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  const replayBtn = document.getElementById('replay-drop-btn');
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      seqProgress = 0;
    });
  }

  initialized = true;
  lastFrame = performance.now();
  requestAnimationFrame(animate);
}

/* ---------------------------------------------------------------------
   Main Gravity Drop → Fold → Bounce → Gentle Breeze Animation Loop
   --------------------------------------------------------------------- */
function animate(now) {
  requestAnimationFrame(animate);
  if (!initialized) return;

  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const t = now / 1000;

  seqProgress = (seqProgress + dt / LOOP_SECONDS) % 1;
  const p = seqProgress;

  // Smooth fade-out right before looping back to empty rack
  const loopFade = p > 0.94 ? 1 - (p - 0.94) / 0.06 : 1;

  bundles.forEach((b) => {
    const { dropStart, dropDur, x } = b.spec;
    const localT = (p - dropStart) / dropDur;

    if (localT < 0) {
      // STEP 1: Empty wooden rack — bundle stays hidden high above the screen
      b.group.visible = false;
      b.group.position.set(x, ROD_Y + 6.8, 0);
    } else if (localT < 1) {
      // Gravity-accelerated fall from ABOVE down onto the wooden rod!
      b.group.visible = true;
      const gEase = localT * localT; // real gravity acceleration
      const y = (ROD_Y + 6.8) * (1 - gEase) + ROD_Y * gEase;
      b.group.position.set(x, y, 0);

      // Start unfolding as the bundle nears & catches the wooden rod
      const foldFactor = Math.max(0, Math.min(1, (localT - 0.52) / 0.48));
      updateBundleStrands(b, foldFactor, 0.25, t);
    } else {
      // Landed on the rod! Damped vertical bounce + swinging settle + continuous gentle breeze
      b.group.visible = true;
      const sinceLand = (p - (dropStart + dropDur)) * LOOP_SECONDS; // seconds after impact
      const bounce = Math.exp(-sinceLand * 4.2) * Math.sin(sinceLand * 16.0) * 0.11;
      const swing = Math.exp(-sinceLand * 1.4) * 0.36 + 0.075;
      b.group.position.set(x, ROD_Y + Math.max(-0.04, bounce), 0);
      updateBundleStrands(b, 1.0, swing, t);
    }

    // Subtle scale fade right as the loop restarts to empty rack
    b.group.scale.setScalar(0.98 + 0.02 * loopFade);
    b.strands.forEach((st) => {
      st.mesh.material.transparent = loopFade < 0.99;
      st.mesh.material.opacity = loopFade;
    });
  });

  // Smooth cinematic camera breathing & side-glancing view
  if (!isDragging && t - lastInteract > 3.5) {
    orbitAngle = Math.sin(t * 0.24) * 0.42;
    orbitPitch = 0.15 + Math.cos(t * 0.18) * 0.04;
  }
  const baseDist = window.innerWidth < 768 ? 11.2 : 8.75;
  const dist = p > 0.72 && p < 0.92 ? baseDist - 1.45 : baseDist; // Gentle push-in for final close-up showcase!
  camera.position.x = Math.sin(orbitAngle) * dist;
  camera.position.z = Math.cos(orbitAngle) * dist;
  camera.position.y = 0.65 + Math.sin(orbitPitch) * 3.8;
  camera.lookAt(0, 0.55, 0);

  renderer.render(scene, camera);
}

// Reset drop sequence right when visitor scrolls into Scene 6 so they catch it from empty rack!
const section = document.getElementById('drying-section');
if (section) {
  let triggeredOnce = false;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          section.classList.add('is-revealed');
          if (!triggeredOnce) {
            triggeredOnce = true;
            seqProgress = 0;
          }
        }
      });
    },
    { threshold: 0.2 }
  );
  observer.observe(section);
}

initDryingScene();
