/* =====================================================================
   Scene 3: It All Begins With a Little Silkworm
   CINEMATIC AUTO-PLAYING 3D NATURE FILM ON THE USER'S EXACT FULL LEAF
   - Fresh, untouched leaf until the caterpillar grows BIG and eats it!
   - Ultra-cute Pixar-style 3D cartoon silkworm (big glossy eyes, rosy cheeks)
   - Stage 04: FIRST wraps in shimmering GOLDEN silk thread, THEN weaves
     delicate WHITE silk threads tightly around it into the final cocoon!
   - Floating golden bokeh dust motes + soft grounded shadows + warm rim light
   ===================================================================== */

import * as THREE from './node_modules/three/build/three.module.js';

const LOOP_SECONDS = 20.0;
const STAGE_TARGETS = [0.06, 0.25, 0.46, 0.70, 0.90];

const STAGE_INFO = [
  { num: '01', title: 'The Tiny Eggs', note: 'Six pearlescent eggs nestled close together on a fresh green leaf' },
  { num: '02', title: 'Hatching', note: 'An egg gently cracks open and a tiny cute baby caterpillar emerges' },
  { num: '03', title: 'Growing & Feeding', note: 'As it grows bigger and plumper, it nibbles fresh bites from the leaf' },
  { num: '04', title: 'Golden & White Silk', note: 'First glowing golden silk wraps around it, then soft white threads layer over' },
  { num: '05', title: 'The Beautiful Cocoon', note: 'A delicate, softly woven oval white silk cocoon glowing in warm light' }
];

let renderer, scene, camera;
let leafGroup, leafMesh;
let eggsGroup, staticEggs = [], heroEggLower, heroEggUpperPivot, heroEggBasePos;
let wormGroup, wormShadow, wormSegments = [], headGroup, mouthMesh;
let biteMarks = [], leafCrumbs = [];
let activeGoldenStrand = null;
let activeWhiteStrand = null;
let silkWrapGroup, goldenLoops = [], whiteLoops = [];
let cocoonMesh, cocoonGlow;
let bokehPoints = null, bokehBase = null;
let progress = 0;
let isPlaying = true;
let initialized = false;
let lastFrameTime = performance.now();

/* Exact aspect ratio of assets/user-leaf.png (968 x 873) */
const LEAF_W = 5.45;
const LEAF_H = LEAF_W * (873 / 968);

function leafSurfaceZ(x, y) {
  return (x * x) * 0.017 - Math.pow(y * 0.16, 2) * 0.16;
}

/* ---------------------------------------------------------------------
   Procedural Delicate Layered White Silk Cocoon Texture
   --------------------------------------------------------------------- */
function buildCocoonTextures() {
  const S = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = S;
  cCanvas.height = S;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = S;
  bCanvas.height = S;
  const bCtx = bCanvas.getContext('2d');

  ctx.fillStyle = '#faf6eb';
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, S, S);

  // Faint warm golden undertone woven deep beneath the white silk outer layer
  for (let i = 0; i < 420; i++) {
    const x1 = Math.random() * S;
    const y1 = Math.random() * S;
    const a = (Math.random() - 0.5) * Math.PI;
    const len = 40 + Math.random() * 90;
    ctx.strokeStyle = `rgba(235, 194, 98, ${(0.08 + Math.random() * 0.12).toFixed(2)})`;
    ctx.lineWidth = 0.8 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + Math.cos(a) * len, y1 + Math.sin(a) * len);
    ctx.stroke();
  }

  // Dense criss-cross delicate white silk outer filaments
  for (let i = 0; i < 2400; i++) {
    const x1 = Math.random() * S;
    const y1 = Math.random() * S;
    const a = (Math.random() - 0.5) * Math.PI;
    const len = 32 + Math.random() * 98;
    const cx = x1 + Math.cos(a) * len * 0.5 + (Math.random() - 0.5) * 16;
    const cy = y1 + Math.sin(a) * len * 0.5 + (Math.random() - 0.5) * 16;
    const shade = 236 + Math.floor(Math.random() * 19);
    ctx.strokeStyle = `rgba(${shade}, ${shade - 3}, ${shade - 10}, ${(0.28 + Math.random() * 0.3).toFixed(2)})`;
    ctx.lineWidth = 0.75 + Math.random() * 1.15;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x1 + Math.cos(a) * len, y1 + Math.sin(a) * len);
    ctx.stroke();

    const bv = 145 + Math.floor(Math.random() * 105);
    bCtx.strokeStyle = `rgba(${bv},${bv},${bv},0.52)`;
    bCtx.lineWidth = 1.05;
    bCtx.beginPath();
    bCtx.moveTo(x1, y1);
    bCtx.quadraticCurveTo(cx, cy, x1 + Math.cos(a) * len, y1 + Math.sin(a) * len);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  return { map, bumpMap };
}

function makeSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 64, 12, 128, 64, 118);
  g.addColorStop(0, 'rgba(14, 34, 8, 0.48)');
  g.addColorStop(0.55, 'rgba(14, 34, 8, 0.2)');
  g.addColorStop(1, 'rgba(14, 34, 8, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------------------------------------------------------------------
   Build All Cinematic 3D Objects
   --------------------------------------------------------------------- */
function buildSceneObjects() {
  leafGroup = new THREE.Group();

  // 1. Exact full user leaf (ALWAYS completely fresh & intact until caterpillar grows big)
  const leafGeo = new THREE.PlaneGeometry(LEAF_W, LEAF_H, 40, 40);
  const pos = leafGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setZ(i, leafSurfaceZ(pos.getX(i), pos.getY(i)));
  }
  leafGeo.computeVertexNormals();

  const leafMap = new THREE.TextureLoader().load('assets/user-leaf.png');
  leafMap.colorSpace = THREE.SRGBColorSpace;
  leafMap.anisotropy = renderer.capabilities.getMaxAnisotropy();

  leafMesh = new THREE.Mesh(
    leafGeo,
    new THREE.MeshPhysicalMaterial({
      map: leafMap,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.32,
      metalness: 0.02,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
      side: THREE.DoubleSide
    })
  );
  leafMesh.rotation.x = -0.34;
  leafGroup.add(leafMesh);
  scene.add(leafGroup);

  // Deep cinematic floating leaf shadow
  const leafShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(LEAF_W * 1.06, LEAF_H * 1.06),
    new THREE.MeshBasicMaterial({ map: makeSoftShadowTexture(), transparent: true, depthWrite: false, opacity: 0.7 })
  );
  leafShadow.position.set(0.1, -0.22, -0.38);
  leafShadow.rotation.x = -0.34;
  leafGroup.add(leafShadow);

  /* ---- 2. Floating Golden Bokeh Dust Motes (cinematic film depth) ---- */
  const MOTE_COUNT = 55;
  const mPos = new Float32Array(MOTE_COUNT * 3);
  bokehBase = new Float32Array(MOTE_COUNT * 3);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const x = (Math.random() - 0.5) * 9.5;
    const y = (Math.random() - 0.5) * 6.2;
    const z = -1.5 + Math.random() * 4.2;
    mPos[i * 3] = bokehBase[i * 3] = x;
    mPos[i * 3 + 1] = bokehBase[i * 3 + 1] = y;
    mPos[i * 3 + 2] = bokehBase[i * 3 + 2] = z;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  const moteCanvas = document.createElement('canvas');
  moteCanvas.width = 64;
  moteCanvas.height = 64;
  const mCtx = moteCanvas.getContext('2d');
  const mGrad = mCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  mGrad.addColorStop(0, 'rgba(255, 240, 185, 1)');
  mGrad.addColorStop(0.4, 'rgba(242, 198, 96, 0.55)');
  mGrad.addColorStop(1, 'rgba(242, 198, 96, 0)');
  mCtx.fillStyle = mGrad;
  mCtx.fillRect(0, 0, 64, 64);

  bokehPoints = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(moteCanvas),
      size: 0.19,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(bokehPoints);

  /* ---- 3. 6 Tiny Pearlescent Eggs Clustered CLOSE Together ---- */
  eggsGroup = new THREE.Group();
  const eggCenter = new THREE.Vector2(-0.82, -0.22);

  const eggMatBase = new THREE.MeshPhysicalMaterial({
    color: 0xf8f0d8,
    roughness: 0.2,
    metalness: 0.1,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    emissive: 0x453214,
    emissiveIntensity: 0.18
  });

  heroEggBasePos = new THREE.Vector3(
    eggCenter.x + 0.16,
    eggCenter.y + 0.02,
    leafSurfaceZ(eggCenter.x + 0.16, eggCenter.y + 0.02) + 0.115
  );
  const heroEggShellMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff9ea,
    roughness: 0.2,
    metalness: 0.08,
    clearcoat: 0.88,
    emissive: 0x523b18,
    emissiveIntensity: 0.2,
    side: THREE.DoubleSide
  });

  const lowerGeo = new THREE.SphereGeometry(0.145, 24, 16, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
  lowerGeo.scale(1.12, 0.96, 0.95);
  heroEggLower = new THREE.Mesh(lowerGeo, heroEggShellMat.clone());
  heroEggLower.position.copy(heroEggBasePos);
  heroEggLower.rotation.z = -Math.PI / 2;
  eggsGroup.add(heroEggLower);

  heroEggUpperPivot = new THREE.Group();
  heroEggUpperPivot.position.set(heroEggBasePos.x - 0.1, heroEggBasePos.y + 0.06, heroEggBasePos.z);
  const upperGeo = new THREE.SphereGeometry(0.145, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48);
  upperGeo.scale(1.12, 0.96, 0.95);
  const upperMesh = new THREE.Mesh(upperGeo, heroEggShellMat.clone());
  upperMesh.position.set(0.1, -0.06, 0);
  upperMesh.rotation.z = -Math.PI / 2;
  heroEggUpperPivot.add(upperMesh);
  eggsGroup.add(heroEggUpperPivot);

  const closeOffsets = [
    [-0.08, 0.15, 0.132],
    [-0.22, 0.02, 0.138],
    [-0.09, -0.17, 0.13],
    [0.09, -0.20, 0.125],
    [-0.24, -0.19, 0.124]
  ];
  closeOffsets.forEach(([dx, dy, rad], idx) => {
    const ex = eggCenter.x + dx;
    const ey = eggCenter.y + dy;
    const g = new THREE.SphereGeometry(rad, 22, 16);
    g.scale(1.14, 0.95, 0.9);
    const m = new THREE.Mesh(g, eggMatBase.clone());
    const p = new THREE.Vector3(ex, ey, leafSurfaceZ(ex, ey) + rad * 0.8);
    m.position.copy(p);
    m.rotation.z = idx * 0.55;
    m.userData = { basePos: p.clone(), phase: idx * 1.1 };
    eggsGroup.add(m);
    staticEggs.push(m);
  });

  leafMesh.add(eggsGroup);

  /* ---- 4. Small Fresh Bite Marks (ONLY appear AFTER caterpillar grows big!) ---- */
  const biteCoords = [
    [0.24, 0.36, 0.095],
    [0.42, 0.42, 0.125],
    [0.58, 0.36, 0.14]
  ];
  biteCoords.forEach(([bx, by, br]) => {
    const bm = new THREE.Mesh(
      new THREE.CircleGeometry(br, 20),
      new THREE.MeshBasicMaterial({ color: 0x26050a, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    bm.position.set(bx, by, leafSurfaceZ(bx, by) + 0.022);
    leafMesh.add(bm);
    biteMarks.push(bm);
  });

  const crumbMat = new THREE.MeshStandardMaterial({ color: 0x7bc250, roughness: 0.6, transparent: true, opacity: 0 });
  for (let i = 0; i < 6; i++) {
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.024, 0), crumbMat.clone());
    cr.userData = { ox: 0.24 + (i % 3) * 0.14, oy: 0.28 + Math.floor(i / 3) * 0.1, phase: i * 1.15 };
    leafMesh.add(cr);
    leafCrumbs.push(cr);
  }

  /* ---- 5. Grounded Soft Contact Shadow Under Caterpillar / Cocoon ---- */
  wormShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.72),
    new THREE.MeshBasicMaterial({ map: makeSoftShadowTexture(), transparent: true, depthWrite: false, opacity: 0 })
  );
  leafMesh.add(wormShadow);

  /* ---- 6. ULTRA-CUTE PIXAR-STYLE 3D CARTOON CATERPILLAR ---- */
  wormGroup = new THREE.Group();
  const wormMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffdf6,
    roughness: 0.32,
    metalness: 0.0,
    sheen: 0.9,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color(0xffe8c8),
    emissive: 0x4f3b24,
    emissiveIntensity: 0.14
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfae9d4, roughness: 0.5 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xf4dec4, roughness: 0.48 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x120b09, roughness: 0.04, clearcoat: 1.0 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x73523a, roughness: 0.6 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff9d9d, transparent: true, opacity: 0.62 });

  const SEG_COUNT = 8; // Slightly shorter & chubbier Pixar cartoon silhouette!
  for (let i = 0; i < SEG_COUNT; i++) {
    const segGroup = new THREE.Group();
    const t = i / (SEG_COUNT - 1);
    const radius = 0.168 * (0.82 + Math.sin(t * Math.PI) * 0.32);
    const geo = new THREE.SphereGeometry(radius, 24, 20);
    geo.scale(1.02, 0.96, 0.96);
    segGroup.add(new THREE.Mesh(geo, wormMat));

    // Soft pastel peach belly cushion
    const belly = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.72, 16, 12), bellyMat);
    belly.position.set(0, -radius * 0.38, 0);
    segGroup.add(belly);

    // Cute stubby rounded cartoon feet
    if (i > 0 && i < SEG_COUNT - 1 && (i % 2 === 1 || i === 4)) {
      [-1, 1].forEach((side) => {
        const leg = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.32, 12, 10), legMat);
        leg.position.set(0, -radius * 0.78, side * radius * 0.52);
        segGroup.add(leg);
      });
    }

    // Adorable tiny rounded tail nub / silk horn
    if (i === SEG_COUNT - 1) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 12), legMat);
      horn.position.set(-radius * 0.72, radius * 0.54, 0);
      horn.rotation.z = 0.68;
      segGroup.add(horn);
    }

    wormGroup.add(segGroup);
    wormSegments.push({ group: segGroup, baseOffset: -i * 0.195, radius });
  }

  // Adorable Oversized Cartoon Head (bigger glossy eyes + double catchlights + eyebrows + rosy cheeks)
  headGroup = new THREE.Group();
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.225, 28, 22), wormMat);
  headSphere.scale.set(1.02, 0.96, 1.0);
  headGroup.add(headSphere);

  [-1, 1].forEach((side) => {
    // Big adorable glossy dark eyes
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 16), eyeMat);
    eye.position.set(0.168, 0.05, side * 0.088);
    headGroup.add(eye);

    // Primary bright white sparkle highlight
    const glint1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint1.position.set(0.212, 0.068, side * 0.095);
    headGroup.add(glint1);

    // Secondary cute tiny sparkle highlight
    const glint2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint2.position.set(0.206, 0.034, side * 0.072);
    headGroup.add(glint2);

    // Gentle sweet rounded eyebrow
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 12, Math.PI * 0.7), browMat);
    brow.position.set(0.168, 0.105, side * 0.092);
    brow.rotation.y = Math.PI / 2 - side * 0.35;
    brow.rotation.z = Math.PI * 0.15;
    headGroup.add(brow);

    // Cute soft pink rosy cheek blush
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.044, 16), cheekMat);
    cheek.position.set(0.168, -0.028, side * 0.132);
    cheek.rotation.y = side * 0.6;
    headGroup.add(cheek);
  });

  // Sweet smiling little mouth
  mouthMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.011, 8, 16, Math.PI * 0.85),
    new THREE.MeshBasicMaterial({ color: 0x6c3e2c })
  );
  mouthMesh.position.set(0.205, -0.045, 0);
  mouthMesh.rotation.y = Math.PI / 2;
  mouthMesh.rotation.z = Math.PI * 1.08;
  headGroup.add(mouthMesh);

  // Tiny adorable stubby antennae nubs on top of head
  [-1, 1].forEach((side) => {
    const ant = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.06, 6, 8), legMat);
    ant.position.set(0.06, 0.21, side * 0.075);
    ant.rotation.x = side * 0.35;
    ant.rotation.z = -0.25;
    headGroup.add(ant);
  });

  wormGroup.add(headGroup);
  leafMesh.add(wormGroup);

  /* ---- 7. STAGE 04: FIRST GOLDEN SILK THREAD, THEN WHITE SILK THREADS ---- */
  const strandPts = () => {
    const arr = [];
    for (let i = 0; i < 46; i++) arr.push(new THREE.Vector3());
    return arr;
  };
  activeGoldenStrand = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(strandPts()),
    new THREE.LineBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0 })
  );
  leafMesh.add(activeGoldenStrand);

  activeWhiteStrand = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(strandPts()),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })
  );
  leafMesh.add(activeWhiteStrand);

  silkWrapGroup = new THREE.Group();

  // Inner shimmering GOLDEN silk thread loops (appear FIRST!)
  for (let i = 0; i < 24; i++) {
    const r = 0.24 + (i / 24) * 0.14;
    const loopGeo = new THREE.TorusGeometry(r, 0.015, 10, 42);
    loopGeo.scale(1.68, 0.86, 0.92);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffd86b,
      emissive: 0xd99b26,
      emissiveIntensity: 0.42,
      metalness: 0.65,
      roughness: 0.24,
      transparent: true,
      opacity: 0
    });
    const loop = new THREE.Mesh(loopGeo, mat);
    loop.rotation.set((i * 0.97) % Math.PI, (i * 0.63) % Math.PI, (i * 0.41) % Math.PI);
    loop.position.set(((i % 5) - 2) * 0.032, 0, 0);
    silkWrapGroup.add(loop);
    goldenLoops.push(loop);
  }

  // Outer delicate WHITE silk thread loops (weave smoothly OVER the golden silk!)
  for (let i = 0; i < 36; i++) {
    const r = 0.29 + (i / 36) * 0.18;
    const loopGeo = new THREE.TorusGeometry(r, 0.016, 10, 44);
    loopGeo.scale(1.7, 0.88, 0.94);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfffef8,
      emissive: 0xfff1d2,
      emissiveIntensity: 0.26,
      roughness: 0.38,
      transparent: true,
      opacity: 0
    });
    const loop = new THREE.Mesh(loopGeo, mat);
    loop.rotation.set((i * 1.18) % Math.PI, (i * 0.74) % Math.PI, (i * 0.39) % Math.PI);
    loop.position.set(((i % 5) - 2) * 0.036, 0, 0);
    silkWrapGroup.add(loop);
    whiteLoops.push(loop);
  }

  leafMesh.add(silkWrapGroup);

  /* ---- 8. STAGE 05: Complete Soft Woven Oval White Silk Cocoon ---- */
  const cocoonTex = buildCocoonTextures();
  const cocoonGeo = new THREE.SphereGeometry(0.56, 48, 36);
  cocoonGeo.scale(1.56, 0.92, 0.92);
  const cPos = cocoonGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const pinch = 1 - 0.1 * Math.exp(-Math.pow(x * 1.9, 2));
    cPos.setY(i, cPos.getY(i) * pinch);
    cPos.setZ(i, cPos.getZ(i) * pinch);
  }
  cocoonGeo.computeVertexNormals();

  cocoonMesh = new THREE.Mesh(
    cocoonGeo,
    new THREE.MeshPhysicalMaterial({
      map: cocoonTex.map,
      bumpMap: cocoonTex.bumpMap,
      bumpScale: 0.055,
      color: 0xfbf7ec,
      roughness: 0.56,
      metalness: 0.02,
      sheen: 1.0,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0xffeec6),
      emissive: 0x4b3518,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0
    })
  );
  leafMesh.add(cocoonMesh);

  cocoonGlow = new THREE.PointLight(0xffe094, 0, 8, 1.4);
  leafMesh.add(cocoonGlow);
}

/* ---------------------------------------------------------------------
   UI Synchronization
   --------------------------------------------------------------------- */
function updateStageUI(p) {
  let idx = 0;
  if (p >= 0.82) idx = 4;
  else if (p >= 0.58) idx = 3;
  else if (p >= 0.36) idx = 2;
  else if (p >= 0.17) idx = 1;

  const info = STAGE_INFO[idx];
  const badgeNum = document.getElementById('lc-stage-num');
  const badgeTitle = document.getElementById('lc-stage-title');
  const badgeNote = document.getElementById('lc-stage-note');
  const barFill = document.getElementById('lc-progress-fill');

  if (badgeNum) badgeNum.textContent = `STAGE ${info.num} / 05`;
  if (badgeTitle) badgeTitle.textContent = info.title;
  if (badgeNote) badgeNote.textContent = info.note;
  if (barFill) barFill.style.width = `${Math.round(p * 100)}%`;

  document.querySelectorAll('.story-point').forEach((el) => {
    const min = parseFloat(el.dataset.min || '0');
    const max = parseFloat(el.dataset.max || '1');
    el.classList.toggle('is-active', p >= min && p <= max);
  });

  document.querySelectorAll('[data-lc-stage]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.lcStage) === idx);
  });
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

/* ---------------------------------------------------------------------
   Auto-Playing Cinematic Animation Loop
   --------------------------------------------------------------------- */
function renderFrame(now) {
  requestAnimationFrame(renderFrame);
  if (!initialized) return;

  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  const t = now / 1000;

  if (isPlaying) {
    progress = (progress + dt / LOOP_SECONDS) % 1;
  }

  const p = progress;
  updateStageUI(p);

  // Subtle living breeze on the full exact leaf
  leafGroup.rotation.z = Math.sin(t * 0.42) * 0.012;
  leafGroup.position.y = Math.sin(t * 0.5) * 0.032;

  // Drift golden bokeh dust motes gracefully
  if (bokehPoints && bokehBase) {
    const bp = bokehPoints.geometry.attributes.position.array;
    for (let i = 0; i < bp.length; i += 3) {
      bp[i] = bokehBase[i] + Math.sin(t * 0.3 + i) * 0.25;
      bp[i + 1] = bokehBase[i + 1] + Math.cos(t * 0.24 + i * 0.7) * 0.22;
    }
    bokehPoints.geometry.attributes.position.needsUpdate = true;
  }

  // Timeline bands
  const hatchT = easeInOut(clamp01((p - 0.16) / 0.18));     // Stage 02: 0.16 -> 0.34
  const growT = easeInOut(clamp01((p - 0.34) / 0.24));      // Stage 03: 0.34 -> 0.58
  // Eating ONLY starts AFTER caterpillar has noticeably grown big (growT > 0.45)!
  const eatActiveT = easeInOut(clamp01((p - 0.44) / 0.14)); // 0.44 -> 0.58
  const goldSpinT = easeInOut(clamp01((p - 0.58) / 0.14));  // Stage 04a: GOLDEN silk first!
  const whiteSpinT = easeInOut(clamp01((p - 0.69) / 0.14)); // Stage 04b: WHITE silk over gold!
  const cocoonT = easeInOut(clamp01((p - 0.82) / 0.14));    // Stage 05: Final cocoon!
  const loopResetFade = p > 0.955 ? 1 - (p - 0.955) / 0.045 : 1;

  /* ---- STAGE 01 & 02: Tight Egg Cluster + Cracking Hero Egg ---- */
  const preWiggle = p > 0.12 && p < 0.28 ? Math.sin(t * 14) * 0.018 * Math.min(1, (p - 0.12) * 8) : 0;
  heroEggLower.position.x = heroEggBasePos.x + preWiggle;
  heroEggUpperPivot.position.x = heroEggBasePos.x - 0.1 + preWiggle;
  heroEggUpperPivot.rotation.z = hatchT * 1.92;
  heroEggUpperPivot.rotation.y = hatchT * 0.32;

  const eggOpacity = (1 - cocoonT * 0.84) * loopResetFade;
  heroEggLower.material.transparent = true;
  heroEggLower.material.opacity = eggOpacity;
  heroEggUpperPivot.children[0].material.transparent = true;
  heroEggUpperPivot.children[0].material.opacity = eggOpacity;
  staticEggs.forEach((m) => {
    const w = p > 0.13 && p < 0.28 ? Math.sin(t * 10 + m.userData.phase) * 0.01 : 0;
    m.position.x = m.userData.basePos.x + w;
    m.material.transparent = true;
    m.material.opacity = eggOpacity;
  });

  /* ---- STAGE 02 -> 04: Adorable Cute Caterpillar Emerges, Grows BIG, THEN Eats ---- */
  const emergeProgress = clamp01((p - 0.17) / 0.17);
  wormGroup.visible = p > 0.17 && cocoonT < 0.96;

  // Noticeable cute plump growth from tiny baby (0.36) to big chubby cartoon caterpillar (1.18)
  const wormScale = 0.36 + emergeProgress * 0.18 + growT * 0.64;
  wormGroup.scale.setScalar(wormScale * (1 - cocoonT * 0.25));

  const wormX = heroEggBasePos.x + 0.06 + emergeProgress * 0.44 + growT * 0.64;
  const wormY = heroEggBasePos.y + growT * 0.36;
  const wormZ = leafSurfaceZ(wormX, wormY) + 0.14 + wormScale * 0.12;
  wormGroup.position.set(wormX, wormY, wormZ);
  wormGroup.rotation.z = 0.2 * (1 - goldSpinT) + 0.1 * goldSpinT;

  // Grounded contact shadow beneath the caterpillar & cocoon
  wormShadow.position.set(wormX - 0.12 * wormScale, wormY - 0.06, leafSurfaceZ(wormX, wormY) + 0.02);
  wormShadow.scale.set(0.55 + wormScale * 0.65, 0.5 + wormScale * 0.52, 1);
  wormShadow.material.opacity = (wormGroup.visible || cocoonT > 0.05) ? 0.72 * loopResetFade : 0;

  const isSpinning = goldSpinT > 0.04;
  const crawlSpeed = isSpinning ? 4.4 : 5.2;
  wormSegments.forEach((seg, idx) => {
    const segReveal = clamp01((emergeProgress * 1.15 - idx * 0.09) * 5);
    seg.group.visible = segReveal > 0.05;
    seg.group.scale.setScalar(0.5 + 0.5 * segReveal);

    const wave = Math.sin(t * crawlSpeed - idx * 0.78) * (0.045 + growT * 0.025);
    const spinSway = (goldSpinT * 0.7 + whiteSpinT * 0.3) * Math.sin(t * 5.6 - idx * 0.55) * 0.085;
    seg.group.position.set(
      seg.baseOffset + Math.cos(t * crawlSpeed - idx * 0.78) * 0.018,
      spinSway,
      Math.max(0, wave)
    );
  });

  // Cute chewing bob ONLY once big enough (eatActiveT > 0.05)
  const isEatingNow = eatActiveT > 0.05 && goldSpinT < 0.05;
  const chewOsc = isEatingNow ? Math.sin(t * 9.5) : 0;
  const spinHeadY = (goldSpinT + whiteSpinT * 0.3) * Math.sin(t * 6.0) * 0.24;
  const spinHeadZ = (goldSpinT + whiteSpinT * 0.3) * Math.cos(t * 3.0) * 0.14;
  headGroup.position.set(0.18, spinHeadY, 0.02 + spinHeadZ + (isEatingNow ? Math.abs(chewOsc) * 0.045 : 0));
  headGroup.rotation.y = spinHeadY * 1.25;
  mouthMesh.scale.setScalar(isEatingNow ? 0.9 + Math.abs(chewOsc) * 0.38 : 1.0);

  /* ---- STAGE 03b: Fresh Leaf Bite Marks (ONLY appear AFTER caterpillar grows big!) ---- */
  biteMarks.forEach((bm, i) => {
    const thr = i / biteMarks.length;
    bm.material.opacity = clamp01((eatActiveT - thr * 0.65) * 3.0) * 0.85 * (1 - cocoonT * 0.4) * loopResetFade;
  });
  leafCrumbs.forEach((cr) => {
    cr.material.opacity = (isEatingNow ? 0.88 : 0) * loopResetFade;
    const bounce = Math.abs(Math.sin(t * 6.5 + cr.userData.phase));
    cr.position.set(
      cr.userData.ox + Math.cos(t * 2 + cr.userData.phase) * 0.05,
      cr.userData.oy,
      leafSurfaceZ(cr.userData.ox, cr.userData.oy) + 0.04 + bounce * 0.07
    );
  });

  /* ---- STAGE 04: FIRST GOLDEN SILK, THEN WHITE SILK OVER IT ---- */
  silkWrapGroup.position.set(wormX - 0.1 * wormScale, wormY, wormZ + 0.04);
  silkWrapGroup.scale.setScalar(Math.max(0.35, wormScale * 0.86));

  // Live active golden strand first
  const gPos = activeGoldenStrand.geometry.attributes.position;
  activeGoldenStrand.material.opacity = goldSpinT > 0.02 && whiteSpinT < 0.7 ? 0.95 * loopResetFade : 0;
  for (let i = 0; i < gPos.count; i++) {
    const u = i / (gPos.count - 1);
    const a = u * Math.PI * 5.2 + t * 4.8;
    gPos.setXYZ(
      i,
      wormX + 0.16 * wormScale - u * 1.1 * wormScale,
      wormY + Math.sin(a) * (0.24 + 0.08 * goldSpinT),
      wormZ + 0.06 + Math.cos(a) * (0.2 + 0.06 * goldSpinT)
    );
  }
  gPos.needsUpdate = true;

  // Live active white strand weaving over the golden silk
  const wPos = activeWhiteStrand.geometry.attributes.position;
  activeWhiteStrand.material.opacity = whiteSpinT > 0.02 && cocoonT < 0.85 ? 0.95 * loopResetFade : 0;
  for (let i = 0; i < wPos.count; i++) {
    const u = i / (wPos.count - 1);
    const a = u * Math.PI * 5.6 - t * 4.4;
    wPos.setXYZ(
      i,
      wormX + 0.15 * wormScale - u * 1.08 * wormScale,
      wormY + Math.sin(a) * (0.28 + 0.09 * whiteSpinT),
      wormZ + 0.08 + Math.cos(a) * (0.24 + 0.07 * whiteSpinT)
    );
  }
  wPos.needsUpdate = true;

  // Golden silk loops wrap FIRST (0.58 -> 0.72)
  goldenLoops.forEach((loop, idx) => {
    const thr = idx / goldenLoops.length;
    const alpha = clamp01((goldSpinT - thr * 0.8) / 0.2);
    loop.material.opacity = alpha * (0.9 - cocoonT * 0.48) * loopResetFade;
    loop.rotation.z += 0.003 * (idx % 2 === 0 ? 1 : -1);
  });

  // White silk loops weave OVER the golden core (0.69 -> 0.83)
  whiteLoops.forEach((loop, idx) => {
    const thr = idx / whiteLoops.length;
    const alpha = clamp01((whiteSpinT - thr * 0.8) / 0.2);
    loop.material.opacity = alpha * (0.92 - cocoonT * 0.3) * loopResetFade;
    loop.rotation.z += 0.0028 * (idx % 2 === 0 ? -1 : 1);
  });

  /* ---- STAGE 05: Complete Soft Woven Oval White Silk Cocoon ---- */
  cocoonMesh.material.opacity = cocoonT * loopResetFade;
  const cScale = 0.72 + cocoonT * 0.38;
  cocoonMesh.scale.set(cScale * 1.56, cScale * 0.92, cScale * 0.92);
  cocoonMesh.position.set(wormX - 0.1, wormY, leafSurfaceZ(wormX, wormY) + 0.48);
  cocoonMesh.rotation.z = 0.14 + Math.sin(t * 0.36) * 0.03;
  cocoonGlow.intensity = cocoonT * 3.0 * loopResetFade;
  cocoonGlow.position.set(cocoonMesh.position.x, cocoonMesh.position.y + 0.18, 1.55);

  /* ---- Cinematic Gentle Camera (Full Exact Leaf ALWAYS Clearly Visible!) ---- */
  camera.position.x = Math.sin(t * 0.22) * 0.22;
  camera.position.y = 0.18 + Math.cos(t * 0.2) * 0.09;
  camera.position.z = window.innerWidth < 720 ? 9.0 : 7.55;
  camera.lookAt(0, -0.04, 0);

  renderer.render(scene, camera);
}

/* ---------------------------------------------------------------------
   Initialize
   --------------------------------------------------------------------- */
function initSilkwormScene() {
  const container = document.getElementById('silkworm-canvas-container');
  if (!container || initialized) return;

  const w = container.clientWidth || window.innerWidth * 0.55;
  const h = container.clientHeight || window.innerHeight;

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 60);
  camera.position.set(0, 0.18, 7.55);

  scene.add(new THREE.AmbientLight(0xfff1dc, 0.88));

  const keyLight = new THREE.DirectionalLight(0xfff8e2, 1.9);
  keyLight.position.set(3.8, 5.8, 6.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffe49e, 1.15);
  rimLight.position.set(-4.5, 2.8, 3.0);
  scene.add(rimLight);

  buildSceneObjects();

  window.addEventListener('resize', () => {
    const nw = container.clientWidth || window.innerWidth * 0.55;
    const nh = container.clientHeight || window.innerHeight;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  document.querySelectorAll('[data-lc-stage]').forEach((btn) => {
    btn.addEventListener('click', () => {
      progress = STAGE_TARGETS[Number(btn.dataset.lcStage)];
    });
  });

  const toggleBtn = document.getElementById('lc-play-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      isPlaying = !isPlaying;
      toggleBtn.textContent = isPlaying ? '❚❚ Pause' : '▶ Play';
    });
  }

  initialized = true;
  lastFrameTime = performance.now();
  requestAnimationFrame(renderFrame);
}

initSilkwormScene();
