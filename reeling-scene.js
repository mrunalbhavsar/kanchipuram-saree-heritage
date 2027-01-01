/* =====================================================================
   PART 1: Magical Cocoon → Adult Silk Moth Transformation & Flight Guide
   PART 2: Real-Time Working 3D Traditional Indian Silk-Reeling Machine
   Powered by Three.js WebGL
   ===================================================================== */

import * as THREE from './node_modules/three/build/three.module.js';

/* =====================================================================
   PART 2 — WORKING 3D SILK-REELING MACHINE (LEFT COLUMN)
   ===================================================================== */
let reelRenderer, reelScene, reelCamera;
let reelWheel, takeupSpool, waterMesh, waterBaseZ;
let floatingCocoons = [];
let steamParticles = [];
let flameMeshes = [];
let emberLight = null;
let silkThreadLines = [];
let reelInit = false;
let autoMothPlayed = false;
let isDraggingReel = false;
let dragLastX = 0;
let dragLastY = 0;
let userOrbitAngle = 0.65; // Starts at a rich 3/4 side angle!
let userOrbitPitch = 0.28;
let lastUserInteract = -10;
const reelClockStart = performance.now();

function buildWingTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  // Cream-white velvety silk moth wing
  const g = ctx.createRadialGradient(S * 0.12, S * 0.5, 20, S * 0.48, S * 0.5, S * 0.55);
  g.addColorStop(0, '#fffdf6');
  g.addColorStop(0.55, '#f8f0dc');
  g.addColorStop(0.84, '#edd8a6');
  g.addColorStop(1, '#c99c4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Subtle golden wing veins radiating gracefully
  ctx.strokeStyle = 'rgba(186, 138, 48, 0.42)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const endY = S * (0.14 + i * 0.105);
    ctx.beginPath();
    ctx.moveTo(0, S * 0.5);
    ctx.quadraticCurveTo(S * 0.45, S * 0.5 + (endY - S * 0.5) * 0.52, S * 0.96, endY);
    ctx.stroke();
  }

  // Delicate golden border arc & tiny pearl eye-spots
  ctx.strokeStyle = 'rgba(168, 120, 34, 0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(S * 0.15, S * 0.5, S * 0.72, -0.58, 0.58);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSteamTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(255, 252, 244, 0.65)');
  g.addColorStop(0.45, 'rgba(255, 248, 232, 0.28)');
  g.addColorStop(1, 'rgba(255, 248, 232, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function initReelingMachine() {
  const container = document.getElementById('reeling-canvas-container');
  if (!container || reelInit) return;

  const w = container.clientWidth || 580;
  const h = container.clientHeight || 540;

  reelRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  reelRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  reelRenderer.setSize(w, h);
  reelRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  reelRenderer.toneMappingExposure = 1.15;
  container.appendChild(reelRenderer.domElement);

  reelScene = new THREE.Scene();
  reelCamera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
  reelCamera.position.set(2.3, 2.5, 8.6);
  reelCamera.lookAt(0, 0.85, 0);

  // Warm heritage studio lighting
  reelScene.add(new THREE.AmbientLight(0xfff1d8, 0.82));

  const keyLight = new THREE.DirectionalLight(0xfff4d4, 2.2);
  keyLight.position.set(5.5, 7.5, 6.0);
  reelScene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffcf88, 1.3);
  rimLight.position.set(-5.0, 4.0, -3.5);
  reelScene.add(rimLight);

  emberLight = new THREE.PointLight(0xff842b, 2.4, 7.5, 1.5);
  emberLight.position.set(0, -1.05, 0.6);
  reelScene.add(emberLight);

  // Ground stone base slab
  const stoneBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.75, 0.24, 36),
    new THREE.MeshStandardMaterial({ color: 0x7c6452, roughness: 0.92 })
  );
  stoneBase.position.set(0, -1.52, 0);
  reelScene.add(stoneBase);

  // Traditional brick/clay hearth collar
  const hearth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.36, 0.72, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x6b3e2e, roughness: 0.88, side: THREE.DoubleSide })
  );
  hearth.position.set(0, -1.06, 0);
  reelScene.add(hearth);

  // Firewood logs under the copper vessel
  const logMat = new THREE.MeshStandardMaterial({ color: 0x452817, roughness: 0.95 });
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.85, 10), logMat);
    log.position.set((i - 1.5) * 0.26, -1.32, (i % 2) * 0.18 - 0.08);
    log.rotation.z = Math.PI / 2 + (i - 1.5) * 0.08;
    log.rotation.y = (i - 1.5) * 0.45;
    reelScene.add(log);
  }

  // Animated gentle warm fire flames beneath pot
  const flameColors = [0xff6b1a, 0xffaa2b, 0xffe066];
  for (let i = 0; i < 7; i++) {
    const fMat = new THREE.MeshBasicMaterial({
      color: flameColors[i % 3],
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending
    });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 10), fMat);
    flame.position.set((i - 3) * 0.2, -1.06, Math.sin(i * 1.4) * 0.22);
    flame.userData = { baseY: -1.06, phase: i * 0.95 };
    reelScene.add(flame);
    flameMeshes.push(flame);
  }

  // A. LARGE ROUND HAMMERED COPPER BOILING VESSEL (LatheGeometry)
  const potProfile = [
    new THREE.Vector2(0.0, -0.78),
    new THREE.Vector2(0.95, -0.78),
    new THREE.Vector2(1.28, -0.58),
    new THREE.Vector2(1.42, -0.22),
    new THREE.Vector2(1.36, 0.14),
    new THREE.Vector2(1.28, 0.28),
    new THREE.Vector2(1.45, 0.34), // Flared rolled copper rim
    new THREE.Vector2(1.34, 0.38),
    new THREE.Vector2(1.22, 0.26),
    new THREE.Vector2(1.16, 0.06)
  ];
  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xc86b3a,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide
  });
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 40), copperMat);
  reelScene.add(pot);

  // Two hammered copper ear handles on LEFT & RIGHT sides (looks authentic from side view!)
  [-1, 1].forEach((side) => {
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.042, 12, 24, Math.PI * 1.1),
      copperMat
    );
    handle.position.set(side * 1.38, 0.08, 0);
    handle.rotation.z = side === 1 ? -Math.PI * 0.55 : Math.PI * 0.45;
    reelScene.add(handle);
  });

  // Hot Water Surface (gently rippling & softly glistening)
  const waterGeo = new THREE.CircleGeometry(1.2, 32);
  waterBaseZ = new Float32Array(waterGeo.attributes.position.array.length);
  for (let i = 0; i < waterGeo.attributes.position.count; i++) {
    waterBaseZ[i] = waterGeo.attributes.position.getZ(i);
  }
  waterMesh = new THREE.Mesh(
    waterGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xdfd8c4,
      roughness: 0.18,
      metalness: 0.12,
      transmission: 0.25,
      transparent: true,
      opacity: 0.86
    })
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0.16;
  reelScene.add(waterMesh);

  // 12 Softened White Silk Cocoons floating gently inside the hot copper vessel
  const cocoonMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbf6e8,
    roughness: 0.56,
    sheen: 0.9,
    sheenColor: new THREE.Color(0xfff0cc)
  });
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + (i % 2) * 0.2;
    const rad = 0.26 + (i % 3) * 0.28;
    const cGeo = new THREE.SphereGeometry(0.115, 16, 12);
    cGeo.scale(1.45, 0.88, 0.88);
    const c = new THREE.Mesh(cGeo, cocoonMat);
    c.position.set(Math.cos(angle) * rad, 0.17, Math.sin(angle) * rad);
    c.rotation.y = angle + Math.random();
    c.userData = { baseAngle: angle, baseRad: rad, phase: i * 0.7 };
    reelScene.add(c);
    floatingCocoons.push(c);
  }

  // Continuous Rising White Steam Puffs
  const steamTex = makeSteamTexture();
  for (let i = 0; i < 22; i++) {
    const sMat = new THREE.SpriteMaterial({
      map: steamTex,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(sMat);
    const reset = () => {
      sprite.position.set((Math.random() - 0.5) * 1.6, 0.25 + Math.random() * 0.4, (Math.random() - 0.5) * 1.1);
      sprite.scale.setScalar(0.55 + Math.random() * 0.45);
    };
    reset();
    sprite.position.y += (i / 22) * 2.4;
    sprite.userData = { speed: 0.42 + Math.random() * 0.35, drift: Math.random() * Math.PI * 2 };
    reelScene.add(sprite);
    steamParticles.push(sprite);
  }

  // B. TRADITIONAL WOODEN REELING FRAME & ROTATING REELS
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.68, metalness: 0.08 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x3f2212, roughness: 0.74 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a848, metalness: 0.85, roughness: 0.26 });

  // Vertical A-frame uprights, diagonal side braces & crossbars (complete 360° side carpentry)
  [-1.25, 1.25].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.4, 0.16), woodMat);
    post.position.set(x, 0.68, -1.05);
    reelScene.add(post);

    const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.13, 3.6, 0.13), woodDarkMat);
    legFront.position.set(x, 0.22, -0.45);
    legFront.rotation.x = 0.28;
    reelScene.add(legFront);

    // Side rear diagonal support strut
    const legRear = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.8, 0.12), woodDarkMat);
    legRear.position.set(x, 0.3, -1.78);
    legRear.rotation.x = -0.34;
    reelScene.add(legRear);

    // Horizontal side foot runner tying front & rear legs together
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 2.55), woodMat);
    runner.position.set(x, -1.36, -1.12);
    reelScene.add(runner);

    // Mid-height side cross brace
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.35), woodMat);
    brace.position.set(x, 0.72, -1.15);
    reelScene.add(brace);
  });

  // Top & back horizontal tie beams linking left and right side frames
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.16), woodDarkMat);
  topBeam.position.set(0, 2.86, -1.05);
  reelScene.add(topBeam);
  const backTie = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.12, 0.12), woodDarkMat);
  backTie.position.set(0, -0.82, -1.92);
  reelScene.add(backTie);

  // Lower horizontal thread-guide bar with brass eyelets (croissure bar)
  const guideBar = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 0.12), woodMat);
  guideBar.position.set(0, 1.38, -0.22);
  reelScene.add(guideBar);

  for (let i = 0; i < 6; i++) {
    const gx = (i - 2.5) * 0.38;
    const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 18), brassMat);
    eyelet.position.set(gx, 1.38, -0.14);
    reelScene.add(eyelet);
  }

  // Main upper rotating wooden hexagonal swift reel!
  reelWheel = new THREE.Group();
  reelWheel.position.set(0, 2.55, -1.05);

  // Center wooden axle
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.85, 16), woodDarkMat);
  axle.rotation.z = Math.PI / 2;
  reelWheel.add(axle);

  // Six spoke arms & horizontal winding bars
  const SPOKES = 6;
  const WHEEL_R = 0.92;
  for (let i = 0; i < SPOKES; i++) {
    const a = (i / SPOKES) * Math.PI * 2;
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.38, 10), woodMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R);
    reelWheel.add(rail);

    [-1.05, 1.05].forEach((sx) => {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.07, WHEEL_R, 0.07), woodDarkMat);
      spoke.position.set(sx, Math.cos(a) * WHEEL_R * 0.5, Math.sin(a) * WHEEL_R * 0.5);
      spoke.rotation.x = -a;
      reelWheel.add(spoke);
    });
  }

  // Gleaming wound WHITE-GOLD silk skein band wrapped around the rotating reel!
  const skeinMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8e8,
    roughness: 0.28,
    metalness: 0.14,
    sheen: 1.0,
    sheenColor: new THREE.Color(0xffe0a0),
    side: THREE.DoubleSide
  });
  const skeinBand = new THREE.Mesh(
    new THREE.CylinderGeometry(WHEEL_R + 0.025, WHEEL_R + 0.025, 1.95, 6, 1, true),
    skeinMat
  );
  skeinBand.rotation.z = Math.PI / 2;
  reelWheel.add(skeinBand);

  reelScene.add(reelWheel);

  // Secondary rotating spoked flywheel & brass/wood crank handle on RIGHT side
  takeupSpool = new THREE.Group();
  takeupSpool.position.set(1.48, 2.55, -1.05);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 10, 28), woodMat);
  rim.rotation.y = Math.PI / 2;
  takeupSpool.add(rim);
  for (let s = 0; s < 4; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.06, 0.06), brassMat);
    spoke.rotation.x = (s / 4) * Math.PI;
    takeupSpool.add(spoke);
  }
  const crankHandle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.08), brassMat);
  crankHandle.position.set(0.08, 0.24, 0);
  takeupSpool.add(crankHandle);
  const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.26, 12), woodDarkMat);
  crankKnob.rotation.z = Math.PI / 2;
  crankKnob.position.set(0.2, 0.48, 0);
  takeupSpool.add(crankKnob);
  reelScene.add(takeupSpool);

  // C. Delicate Fine White Silk Threads Drawn From Cocoons → Brass Guides → Rotating Reel!
  const threadMat = new THREE.LineBasicMaterial({ color: 0xfffdf5, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 6; i++) {
    const gx = (i - 2.5) * 0.38;
    const pts = [
      new THREE.Vector3(floatingCocoons[i * 2].position.x, 0.2, floatingCocoons[i * 2].position.z),
      new THREE.Vector3(gx, 1.38, -0.14),
      new THREE.Vector3(gx * 0.85, 2.55, -1.05 + WHEEL_R)
    ];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), threadMat);
    line.userData = { cocoonIdx: i * 2, gx };
    reelScene.add(line);
    silkThreadLines.push(line);
  }

  // Interactive drag-to-rotate from EVERY side angle (mouse + touch)
  const dom = reelRenderer.domElement;
  dom.style.cursor = 'grab';
  dom.addEventListener('pointerdown', (e) => {
    isDraggingReel = true;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    lastUserInteract = (performance.now() - reelClockStart) / 1000;
    dom.style.cursor = 'grabbing';
  });
  window.addEventListener('pointermove', (e) => {
    if (!isDraggingReel) return;
    const dx = e.clientX - dragLastX;
    const dy = e.clientY - dragLastY;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    userOrbitAngle -= dx * 0.0085;
    userOrbitPitch = Math.max(-0.08, Math.min(0.68, userOrbitPitch + dy * 0.0055));
    lastUserInteract = (performance.now() - reelClockStart) / 1000;
  });
  window.addEventListener('pointerup', () => {
    isDraggingReel = false;
    dom.style.cursor = 'grab';
  });

  window.addEventListener('resize', () => {
    const nw = container.clientWidth || 580;
    const nh = container.clientHeight || 540;
    reelCamera.aspect = nw / nh;
    reelCamera.updateProjectionMatrix();
    reelRenderer.setSize(nw, nh);
  });

  reelInit = true;
  requestAnimationFrame(animateReelingMachine);
}

function animateReelingMachine(now) {
  requestAnimationFrame(animateReelingMachine);
  if (!reelInit) return;

  const t = (now - reelClockStart) / 1000;

  // Rotate upper hexagonal wooden reel & side crank smoothly
  reelWheel.rotation.x = t * 0.72;
  takeupSpool.rotation.x = t * 0.72;

  // Gently ripple hot water surface
  const wPos = waterMesh.geometry.attributes.position;
  for (let i = 0; i < wPos.count; i++) {
    const wx = wPos.getX(i);
    const wy = wPos.getY(i);
    wPos.setZ(i, waterBaseZ[i] + Math.sin(wx * 4.5 + t * 3.0) * 0.018 + Math.cos(wy * 4.2 - t * 2.4) * 0.016);
  }
  wPos.needsUpdate = true;

  // Gently bob floating white silk cocoons in warm water
  floatingCocoons.forEach((c) => {
    const a = c.userData.baseAngle + Math.sin(t * 0.4 + c.userData.phase) * 0.08;
    const r = c.userData.baseRad + Math.cos(t * 0.55 + c.userData.phase) * 0.03;
    c.position.set(
      Math.cos(a) * r,
      0.175 + Math.sin(t * 2.1 + c.userData.phase) * 0.016,
      Math.sin(a) * r
    );
    c.rotation.y += 0.004;
  });

  // Update live silk threads stretching cleanly from bobbing cocoons to rotating reel
  silkThreadLines.forEach((line) => {
    const c = floatingCocoons[line.userData.cocoonIdx];
    const p = line.geometry.attributes.position;
    p.setXYZ(0, c.position.x, c.position.y + 0.04, c.position.z);
    p.setXYZ(1, line.userData.gx, 1.38 + Math.sin(t * 6 + line.userData.gx) * 0.015, -0.14);
    p.setXYZ(2, line.userData.gx * 0.85, 2.55 + Math.sin(t * 1.4) * 0.05, -1.05 + 0.92);
    p.needsUpdate = true;
  });

  // Continuous rising soft white steam puffs
  steamParticles.forEach((sp) => {
    sp.position.y += sp.userData.speed * 0.016;
    sp.position.x += Math.sin(t * 1.2 + sp.userData.drift) * 0.003;
    const life = (sp.position.y - 0.25) / 2.6;
    sp.material.opacity = Math.max(0, (1 - life) * 0.34);
    sp.scale.setScalar(0.55 + life * 0.95);
    if (sp.position.y > 2.85) {
      sp.position.y = 0.25;
      sp.position.x = (Math.random() - 0.5) * 1.5;
      sp.position.z = (Math.random() - 0.5) * 1.0;
    }
  });

  // Flickering warm fire & ember glow beneath copper pot
  flameMeshes.forEach((f) => {
    const flicker = 0.82 + Math.sin(t * 11 + f.userData.phase) * 0.22;
    f.scale.set(0.92 + Math.sin(t * 8 + f.userData.phase) * 0.1, flicker, 0.92);
    f.position.y = f.userData.baseY + (flicker - 0.82) * 0.12;
  });
  emberLight.intensity = 2.25 + Math.sin(t * 9.2) * 0.45;

  // Slow automatic side-to-front-to-side cinematic orbit (unless user is dragging!)
  if (!isDraggingReel && t - lastUserInteract > 3.5) {
    userOrbitAngle = Math.sin(t * 0.34) * 1.18 + 0.38; // Sweeps smoothly from left-side → front → rich right-side profile!
    userOrbitPitch = 0.24 + Math.cos(t * 0.22) * 0.07;
  }
  const dist = window.innerWidth < 768 ? 10.6 : 8.4;
  reelCamera.position.x = Math.sin(userOrbitAngle) * dist;
  reelCamera.position.z = Math.cos(userOrbitAngle) * dist - 0.55;
  reelCamera.position.y = 0.85 + Math.sin(userOrbitPitch) * 4.4;
  reelCamera.lookAt(0, 0.78, -0.55);

  reelRenderer.render(reelScene, reelCamera);
}

/* =====================================================================
   PART 1 — MAGICAL COCOON SPLIT → CREAM-GOLD SILK MOTH FLYING GUIDE
   ===================================================================== */
let mothActive = false;

function triggerMothTransition() {
  if (mothActive) return;
  mothActive = true;

  const overlay = document.getElementById('moth-transition-overlay');
  const reelingSection = document.getElementById('reeling-section');
  if (!overlay || !reelingSection) {
    mothActive = false;
    return;
  }

  overlay.classList.add('is-active');
  const w = window.innerWidth;
  const h = window.innerHeight;

  const mRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  mRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  mRenderer.setSize(w, h);
  overlay.innerHTML = '';
  overlay.appendChild(mRenderer.domElement);

  const mScene = new THREE.Scene();
  const mCam = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
  mCam.position.set(0, 0, 6.2);

  mScene.add(new THREE.AmbientLight(0xfff4dd, 1.0));
  const mKey = new THREE.DirectionalLight(0xffeec2, 2.2);
  mKey.position.set(3, 5, 5);
  mScene.add(mKey);

  // Split 3D white silk cocoon halves
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbf7ec,
    roughness: 0.56,
    sheen: 1.0,
    sheenColor: new THREE.Color(0xffeec6),
    side: THREE.DoubleSide
  });
  const leftHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 28, 20, 0, Math.PI, 0, Math.PI),
    shellMat
  );
  leftHalf.scale.set(0.95, 1.4, 0.95);
  leftHalf.rotation.z = Math.PI / 2;
  mScene.add(leftHalf);

  const rightHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 28, 20, Math.PI, Math.PI, 0, Math.PI),
    shellMat
  );
  rightHalf.scale.set(0.95, 1.4, 0.95);
  rightHalf.rotation.z = Math.PI / 2;
  mScene.add(rightHalf);

  // Graceful 3D Adult Silk Moth (cream-white wings with subtle golden details)
  const moth = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xfcf4df, roughness: 0.72 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 8, 14), bodyMat);
  body.rotation.x = Math.PI / 2;
  moth.add(body);

  // Cute feathered golden antennae
  [-1, 1].forEach((s) => {
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.022, 0.34, 6),
      new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.45 })
    );
    ant.position.set(s * 0.09, 0.14, 0.34);
    ant.rotation.x = 0.65;
    ant.rotation.z = -s * 0.48;
    moth.add(ant);
  });

  const wingTex = buildWingTexture();
  const wingMat = new THREE.MeshPhysicalMaterial({
    map: wingTex,
    roughness: 0.46,
    metalness: 0.12,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xffe6a2),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.96
  });

  // Left & Right wing pivots with sculpted organic butterfly/moth silhouette
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.75, 0.95, 1.55, 0.55);
  wingShape.quadraticCurveTo(1.75, -0.05, 1.15, -0.45);
  wingShape.quadraticCurveTo(1.25, -0.85, 0.58, -1.05);
  wingShape.quadraticCurveTo(0.15, -0.8, 0, 0);
  const wGeo = new THREE.ShapeGeometry(wingShape, 24);
  // Normalize UVs cleanly across wing
  const uv = wGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) + 0.05) / 1.75, (uv.getY(i) + 1.1) / 2.1);
  }

  const rightWingPivot = new THREE.Group();
  const rwMesh = new THREE.Mesh(wGeo, wingMat);
  rightWingPivot.add(rwMesh);
  moth.add(rightWingPivot);

  const leftWingPivot = new THREE.Group();
  const lwMesh = new THREE.Mesh(wGeo, wingMat);
  lwMesh.scale.x = -1;
  leftWingPivot.add(lwMesh);
  moth.add(leftWingPivot);

  moth.scale.setScalar(0.18);
  mScene.add(moth);

  const startScrollY = window.scrollY;
  const targetScrollY = reelingSection.offsetTop;
  const startTime = performance.now();
  const DURATION = 4200; // 4.2s graceful emergence + flight + guided scroll

  function step(now) {
    const p = Math.min(1, (now - startTime) / DURATION);

    if (p < 0.36) {
      // Phase A: Cocoon shakes gently and splits open from the center
      const s = p / 0.36;
      const shake = Math.sin(now * 0.032) * 0.045 * (1 - s);
      leftHalf.position.set(-s * 0.72 + shake, shake * 0.4, 0);
      leftHalf.rotation.y = -s * 0.55;
      rightHalf.position.set(s * 0.72 + shake, -shake * 0.4, 0);
      rightHalf.rotation.y = s * 0.55;

      // Moth emerges & gradually unfolds its delicate wings
      moth.scale.setScalar(0.2 + s * 0.62);
      moth.position.set(0, s * 0.15, s * 0.55);
      const unfold = 1.15 - s * 0.95;
      rightWingPivot.rotation.y = -unfold;
      leftWingPivot.rotation.y = unfold;
    } else {
      // Phase B & C: Moth flies gracefully toward the camera, guiding smooth scroll into Scene 4!
      const f = (p - 0.36) / 0.64;
      const easedF = f * f * (3 - 2 * f);

      // Cocoon halves fade away gently behind the rising moth
      shellMat.transparent = true;
      shellMat.opacity = Math.max(0, 1 - f * 2.8);

      // Natural wing flapping!
      const flap = Math.sin(now * 0.019) * 0.68;
      rightWingPivot.rotation.y = -flap;
      leftWingPivot.rotation.y = flap;

      // Flies gracefully closer & slightly arcing across the screen
      moth.scale.setScalar(0.82 + easedF * 1.15);
      moth.position.set(
        Math.sin(f * Math.PI * 1.3) * 1.25,
        0.15 + easedF * 1.65,
        0.55 + easedF * 2.8
      );
      moth.rotation.x = -0.35 + f * 0.15;
      moth.rotation.z = Math.cos(f * Math.PI * 1.3) * 0.22;

      // Moth-controlled smooth page scroll down into the Silk-Reeling section!
      window.scrollTo({
        top: startScrollY + (targetScrollY - startScrollY) * easedF,
        behavior: 'instant'
      });

      // Softly fade moth as it enters the warm cream heritage section
      if (f > 0.72) {
        const fade = 1 - (f - 0.72) / 0.28;
        wingMat.opacity = Math.max(0, fade * 0.96);
        bodyMat.transparent = true;
        bodyMat.opacity = Math.max(0, fade);
      }
    }

    mRenderer.render(mScene, mCam);

    if (p < 1) {
      requestAnimationFrame(step);
    } else {
      overlay.classList.remove('is-active');
      overlay.innerHTML = '';
      mRenderer.dispose();
      mothActive = false;
    }
  }

  requestAnimationFrame(step);
}

/* ---------------------------------------------------------------------
   Wire Up Section Reveal + Moth Guide Button
   --------------------------------------------------------------------- */
function setupSectionObservers() {
  const reelingSection = document.getElementById('reeling-section');
  if (reelingSection) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reelingSection.classList.add('is-revealed');
            // Auto-play the flying cream-gold silk moth animation ONCE when entering Scene 4!
            if (!autoMothPlayed) {
              autoMothPlayed = true;
              triggerMothTransition();
            }
          }
        });
      },
      { threshold: 0.18 }
    );
    observer.observe(reelingSection);
  }

  const mothBtn = document.getElementById('moth-guide-btn');
  if (mothBtn) {
    mothBtn.addEventListener('click', triggerMothTransition);
  }

  const replayMothBtn = document.getElementById('replay-moth-btn');
  if (replayMothBtn) {
    replayMothBtn.addEventListener('click', triggerMothTransition);
  }
}

window.triggerMothTransition = triggerMothTransition;

initReelingMachine();
setupSectionObservers();
