/* =====================================================================
   Scene 7: Woven Into a Saree — Working 3D Traditional Wooden Handloom
   - Large traditional brown wooden frame with rotating LEFT spoked wheel
   - 48 taut magenta-pink & golden zari warp threads forming an alternating shed
   - Synchronized wooden shuttle flying LEFT ↔ RIGHT with live weft thread
   - Swinging wooden reed/beater beating each newly woven line into place
   - Partially woven magenta-pink Kanchipuram silk saree with broad gold zari
     border actively advancing & draping over the front breast beam!
   - Smooth cinematic orbit + interactive drag-to-rotate from every side
   ===================================================================== */

import * as THREE from './node_modules/three/build/three.module.js';

let renderer, scene, camera;
let leftWheel, reedPivot, shuttleGroup, activeWeftLine;
let heddleUpper, heddleLower;
let warpThreads = [];
let sareeMesh, sareeBasePositions, sareeTex;
let isDragging = false;
let lastX = 0;
let lastY = 0;
let orbitAngle = 0.42;
let orbitPitch = 0.24;
let lastInteract = -10;
let initialized = false;
const clockStart = performance.now();

function buildWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#64381c';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    const y = Math.random() * 512;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(46, 22, 9, 0.28)' : 'rgba(130, 80, 40, 0.2)';
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 14, 340, y + (Math.random() - 0.5) * 14, 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/* ---------------------------------------------------------------------
   Procedural Magenta-Pink Kanchipuram Silk Texture + Broad Golden Zari Border
   --------------------------------------------------------------------- */
function buildPinkSareeTexture() {
  const W = 1024;
  const H = 1024;
  const B = 178; // Broad golden zari border width on left & right edges

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Rich magenta-pink mulberry silk body
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, '#8d0e4b');
  bg.addColorStop(0.5, '#b81762');
  bg.addColorStop(1, '#8a0d48');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Fine woven mulberry thread grain
  for (let y = 0; y < H; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 195, 220, 0.055)' : 'rgba(58, 0, 28, 0.05)';
    ctx.fillRect(0, y, W, 1);
  }
  for (let x = 0; x < W; x += 4) {
    ctx.fillStyle = 'rgba(255, 210, 232, 0.025)';
    ctx.fillRect(x, 0, 1, H);
  }

  // Broad golden zari borders along BOTH vertical edges
  function drawBorder(x0, isLeft) {
    const g = ctx.createLinearGradient(x0, 0, x0 + B, 0);
    g.addColorStop(0, '#9e6d1c');
    g.addColorStop(0.3, '#e8bf5e');
    g.addColorStop(0.52, '#f9e298');
    g.addColorStop(0.76, '#d6a442');
    g.addColorStop(1, '#8d5d14');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, B, H);

    // Inner deep magenta framing stripes
    ctx.fillStyle = '#7e0a3f';
    ctx.fillRect(x0 + 20, 0, 9, H);
    ctx.fillRect(x0 + B - 29, 0, 9, H);

    // Diamond & lotus zari motif column
    const midX = x0 + B / 2;
    for (let y = 0; y < H; y += 64) {
      const cy = y + 32;
      ctx.strokeStyle = '#7c4d10';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(midX, cy - 26);
      ctx.lineTo(midX + 38, cy);
      ctx.lineTo(midX, cy + 26);
      ctx.lineTo(midX - 38, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#f8e094';
      ctx.beginPath();
      ctx.arc(midX, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Classic temple rekku triangles facing into the pink silk
    const edgeX = isLeft ? x0 + B : x0;
    const dir = isLeft ? 1 : -1;
    for (let y = 0; y < H; y += 32) {
      ctx.fillStyle = '#ebc463';
      ctx.beginPath();
      ctx.moveTo(edgeX, y);
      ctx.lineTo(edgeX + dir * 28, y + 16);
      ctx.lineTo(edgeX, y + 32);
      ctx.closePath();
      ctx.fill();
    }
  }
  drawBorder(0, true);
  drawBorder(W - B, false);

  // Evenly distributed delicate golden circular butta motifs on the magenta field
  for (let r = 0; r < 10; r++) {
    const cy = r * 102 + 52;
    const off = r % 2 === 1 ? 52 : 0;
    for (let x = B + 64 + off; x < W - B - 48; x += 104) {
      const dg = ctx.createRadialGradient(x - 2, cy - 2, 1, x, cy, 10);
      dg.addColorStop(0, '#fff0b2');
      dg.addColorStop(0.6, '#e2b44e');
      dg.addColorStop(1, '#8c5c12');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(x, cy, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  return tex;
}

/* ---------------------------------------------------------------------
   Build Complete 3D Traditional Indian Wooden Handloom
   --------------------------------------------------------------------- */
function buildHandloom() {
  const woodTex = buildWoodTexture();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68, metalness: 0.04 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x452410, roughness: 0.76 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a848, metalness: 0.86, roughness: 0.28 });

  // 4 thick vertical wooden corner pillars
  const pillarCoords = [
    [-1.75, -1.25],
    [1.75, -1.25],
    [-1.75, 1.18],
    [1.75, 1.18]
  ];
  pillarCoords.forEach(([x, z]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.15, 0.18), woodMat);
    p.position.set(x, 0.35, z);
    scene.add(p);
  });

  // Strong top horizontal beams (front, back, left, right)
  const topFront = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.2, 0.2), woodDarkMat);
  topFront.position.set(0, 2.38, 1.18);
  scene.add(topFront);

  const topBack = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.2, 0.2), woodDarkMat);
  topBack.position.set(0, 2.38, -1.25);
  scene.add(topBack);

  [-1.75, 1.75].forEach((x) => {
    const sideTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 2.65), woodDarkMat);
    sideTop.position.set(x, 2.38, -0.04);
    scene.add(sideTop);

    const sideMid = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.6), woodMat);
    sideMid.position.set(x, 0.45, -0.04);
    scene.add(sideMid);

    const sideLow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.62), woodDarkMat);
    sideLow.position.set(x, -1.22, -0.04);
    scene.add(sideLow);
  });

  // Rear Warp Beam (cylindrical wooden roller holding raw pink & gold warp threads)
  const warpBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.62, 20), woodDarkMat);
  warpBeam.rotation.z = Math.PI / 2;
  warpBeam.position.set(0, 0.65, -1.25);
  scene.add(warpBeam);

  // Front Breast Beam (where woven pink & gold saree rolls smoothly forward!)
  const breastBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.62, 20), woodMat);
  breastBeam.rotation.z = Math.PI / 2;
  breastBeam.position.set(0, 0.56, 1.18);
  scene.add(breastBeam);

  // Lower Front Cloth Roller
  const clothRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.55, 20), woodDarkMat);
  clothRoller.rotation.z = Math.PI / 2;
  clothRoller.position.set(0, -0.78, 0.92);
  scene.add(clothRoller);

  // TRADITIONAL ROTATING SPOKED WOODEN WHEEL MECHANISM ON THE LEFT SIDE!
  leftWheel = new THREE.Group();
  leftWheel.position.set(-1.98, 0.72, -0.45);
  const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.068, 12, 36), woodMat);
  wRim.rotation.y = Math.PI / 2;
  leftWheel.add(wRim);
  const wHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 16), woodDarkMat);
  wHub.rotation.z = Math.PI / 2;
  leftWheel.add(wHub);
  for (let s = 0; s < 6; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.72, 0.065), woodDarkMat);
    spoke.rotation.x = (s / 6) * Math.PI;
    leftWheel.add(spoke);
  }
  const brassPin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 10), brassMat);
  brassPin.rotation.z = Math.PI / 2;
  brassPin.position.set(-0.14, 0.65, 0);
  leftWheel.add(brassPin);
  scene.add(leftWheel);

  // Two Alternating Heddle Shafts (lift/lower alternating warp threads to form the shed!)
  heddleUpper = new THREE.Group();
  heddleLower = new THREE.Group();
  const barGeo = new THREE.BoxGeometry(3.26, 0.075, 0.06);
  heddleUpper.add(new THREE.Mesh(barGeo, woodMat));
  heddleLower.add(new THREE.Mesh(barGeo, woodDarkMat));
  heddleUpper.position.set(0, 1.32, -0.15);
  heddleLower.position.set(0, 1.12, -0.35);
  scene.add(heddleUpper);
  scene.add(heddleLower);

  // 48 Tightly Stretched Silk Warp Threads (gold zari borders + magenta-pink field)
  const WARP_COUNT = 48;
  const pinkWarpMat = new THREE.LineBasicMaterial({ color: 0xd9357e, transparent: true, opacity: 0.88 });
  const goldWarpMat = new THREE.LineBasicMaterial({ color: 0xf4ce6d, transparent: true, opacity: 0.94 });

  for (let i = 0; i < WARP_COUNT; i++) {
    const u = i / (WARP_COUNT - 1);
    const x = (u - 0.5) * 2.86;
    const isBorder = u < 0.16 || u > 0.84;
    const pts = [
      new THREE.Vector3(x, 0.66, -1.22),
      new THREE.Vector3(x, 0.72, -0.25),
      new THREE.Vector3(x, 0.6, 0.65)
    ];
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      isBorder ? goldWarpMat : pinkWarpMat
    );
    line.userData = { x, isEven: i % 2 === 0 };
    scene.add(line);
    warpThreads.push(line);
  }

  // SWINGING WOODEN REED / BEATER FRAME (suspended from top beams!)
  reedPivot = new THREE.Group();
  reedPivot.position.set(0, 2.38, 0.28);

  [-1.58, 1.58].forEach((x) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.88, 0.085), woodMat);
    arm.position.set(x, -0.94, 0);
    reedPivot.add(arm);
  });

  const reedTop = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.1, 0.12), woodDarkMat);
  reedTop.position.set(0, -1.55, 0);
  reedPivot.add(reedTop);

  const reedBottom = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.12, 0.18), woodDarkMat);
  reedBottom.position.set(0, -1.86, 0);
  reedPivot.add(reedBottom);

  // Fine vertical brass reed comb teeth inside the beater
  for (let i = 0; i < 36; i++) {
    const rx = (i / 35 - 0.5) * 2.9;
    const dent = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.28, 0.012), brassMat);
    dent.position.set(rx, -1.7, 0);
    reedPivot.add(dent);
  }
  scene.add(reedPivot);

  // TRADITIONAL POLISHED WOODEN SHUTTLE WITH GOLDEN BOBBIN
  shuttleGroup = new THREE.Group();
  const boatGeo = new THREE.SphereGeometry(0.24, 16, 10);
  boatGeo.scale(1.65, 0.28, 0.45);
  shuttleGroup.add(new THREE.Mesh(boatGeo, new THREE.MeshStandardMaterial({ color: 0x8b4c24, roughness: 0.35 })));
  const bobbin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: 0xf7d87c, metalness: 0.72, roughness: 0.24 })
  );
  bobbin.rotation.z = Math.PI / 2;
  bobbin.position.y = 0.04;
  shuttleGroup.add(bobbin);
  shuttleGroup.position.set(-1.35, 0.68, 0.24);
  scene.add(shuttleGroup);

  // Active live golden-pink weft line trailing directly from shuttle across warp!
  activeWeftLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.42, 0.62, 0.56),
      new THREE.Vector3(0, 0.62, 0.56)
    ]),
    new THREE.LineBasicMaterial({ color: 0xffd978, transparent: true, opacity: 0.95 })
  );
  scene.add(activeWeftLine);

  // PARTIALLY WOVEN MAGENTA-PINK KANCHIPURAM SILK SAREE EMERGING FROM FRONT!
  sareeTex = buildPinkSareeTexture();
  const sareeGeo = new THREE.PlaneGeometry(2.88, 2.35, 34, 40);
  sareeBasePositions = new Float32Array(sareeGeo.attributes.position.array);
  const sareeMat = new THREE.MeshPhysicalMaterial({
    map: sareeTex,
    roughness: 0.34,
    metalness: 0.14,
    sheen: 0.95,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color(0xffb8d4),
    clearcoat: 0.16,
    side: THREE.DoubleSide
  });

  // Bend the saree plane smoothly from horizontal weaving zone → over front breast beam → FLOATING forward like liquid silk!
  const pos = sareeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -1.175 (free leading edge) -> +1.175 (weaving fell line)
    const u = (1.175 - y) / 2.35; // 0 = at weaving line, 1 = floating out in front
    if (u < 0.22) {
      const t = u / 0.22;
      pos.setY(i, 0.6 + Math.sin(t * 0.25) * 0.015);
      pos.setZ(i, 0.56 + t * 0.62);
    } else {
      const d = (u - 0.22) / 0.78;
      // Gently sweeps forward & gracefully hovers slightly downward/outward like floating silk
      const arch = Math.sin(d * Math.PI * 0.85) * 0.22;
      const drapeFold = Math.sin(x * 3.4) * 0.045 * d;
      pos.setY(i, 0.6 - d * 0.72 + arch);
      pos.setZ(i, 1.18 + d * 1.95 + drapeFold);
    }
  }
  sareeGeo.computeVertexNormals();
  sareeBasePositions = new Float32Array(sareeGeo.attributes.position.array);

  sareeMesh = new THREE.Mesh(sareeGeo, sareeMat);
  scene.add(sareeMesh);

  // Soft grounded floor shadow beneath the entire handloom
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 512;
  shCanvas.height = 256;
  const sCtx = shCanvas.getContext('2d');
  const g = sCtx.createRadialGradient(256, 128, 30, 256, 128, 220);
  g.addColorStop(0, 'rgba(64, 34, 14, 0.3)');
  g.addColorStop(0.65, 'rgba(64, 34, 14, 0.1)');
  g.addColorStop(1, 'rgba(64, 34, 14, 0)');
  sCtx.fillStyle = g;
  sCtx.fillRect(0, 0, 512, 256);
  const floorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.8),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCanvas), transparent: true, depthWrite: false })
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.set(0, -1.72, 0.05);
  scene.add(floorShadow);
}

/* ---------------------------------------------------------------------
   Initialize Three.js Scene
   --------------------------------------------------------------------- */
function initWeavingScene() {
  const container = document.getElementById('weaving-canvas-container');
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
  camera.position.set(2.4, 2.2, 8.2);
  camera.lookAt(0, 0.45, 0.15);

  scene.add(new THREE.AmbientLight(0xfff2dc, 0.88));

  const keyLight = new THREE.DirectionalLight(0xfff4d4, 2.25);
  keyLight.position.set(5.5, 8.0, 6.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffdd9c, 1.3);
  rimLight.position.set(-5.0, 4.0, -3.5);
  scene.add(rimLight);

  buildHandloom();

  // Interactive drag-to-rotate from every side angle
  const dom = renderer.domElement;
  dom.style.cursor = 'grab';
  dom.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    lastInteract = (performance.now() - clockStart) / 1000;
    dom.style.cursor = 'grabbing';
  });
  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    orbitAngle -= (e.clientX - lastX) * 0.008;
    orbitPitch = Math.max(0.02, Math.min(0.68, orbitPitch + (e.clientY - lastY) * 0.005));
    lastX = e.clientX;
    lastY = e.clientY;
    lastInteract = (performance.now() - clockStart) / 1000;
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

  initialized = true;
  requestAnimationFrame(animate);
}

/* ---------------------------------------------------------------------
   Synchronized Real-Time Handloom Weaving Loop
   --------------------------------------------------------------------- */
function animate(now) {
  requestAnimationFrame(animate);
  if (!initialized) return;

  const t = (now - clockStart) / 1000;
  const cycle = (t * 0.55) % 2; // 2-phase full shuttle pass (0→1 LEFT→RIGHT, 1→2 RIGHT→LEFT)
  const dir = cycle < 1 ? 1 : -1;
  const phase = cycle % 1;

  // 1. Rotate traditional LEFT side spoked wheel smoothly
  leftWheel.rotation.x = t * 1.15;

  // 2. Alternate heddle shafts & open the warp shed!
  const shedOpen = phase < 0.72 ? Math.sin((phase / 0.72) * Math.PI) : 0;
  const shedSign = dir;
  heddleUpper.position.y = 1.24 + shedSign * shedOpen * 0.14;
  heddleLower.position.y = 1.24 - shedSign * shedOpen * 0.14;

  warpThreads.forEach((line) => {
    const p = line.geometry.attributes.position;
    const offset = (line.userData.isEven ? 1 : -1) * shedSign * shedOpen * 0.16;
    p.setY(1, 0.72 + offset);
    p.needsUpdate = true;
  });

  // 3. Synchronized wooden shuttle flight LEFT ↔ RIGHT during open shed (0.08 → 0.68)
  let shuttleX;
  if (phase < 0.08) {
    shuttleX = dir === 1 ? -1.48 : 1.48;
  } else if (phase < 0.68) {
    const s = (phase - 0.08) / 0.6;
    const eased = s * s * (3 - 2 * s);
    shuttleX = dir === 1 ? -1.48 + eased * 2.96 : 1.48 - eased * 2.96;
  } else {
    shuttleX = dir === 1 ? 1.48 : -1.48;
  }
  shuttleGroup.position.set(shuttleX, 0.67 + shedOpen * 0.04, 0.16);

  // Active trailing weft line across warp threads
  const wAttr = activeWeftLine.geometry.attributes.position;
  const startX = dir === 1 ? -1.42 : 1.42;
  wAttr.setXYZ(0, startX, 0.61, 0.56);
  wAttr.setXYZ(1, shuttleX, 0.64, 0.18 + (phase >= 0.68 ? ((phase - 0.68) / 0.32) * 0.38 : 0));
  wAttr.needsUpdate = true;

  // 4. Wooden Reed / Beater swings BACK during shuttle pass, FORWARD sharply to beat weft!
  let beatAngle = -0.22;
  if (phase >= 0.68 && phase < 0.88) {
    const b = (phase - 0.68) / 0.2;
    beatAngle = -0.22 + Math.sin(b * Math.PI) * 0.44; // Sharp beat forward to press silk line!
  }
  reedPivot.rotation.x = beatAngle;

  // 5. Partially woven magenta-pink & gold zari saree visibly advances FORWARD on every beat & floats gracefully!
  const beatPush = phase >= 0.68 && phase < 0.9 ? Math.sin(((phase - 0.68) / 0.22) * Math.PI) : 0;
  if (sareeTex) {
    // Noticeable continuous forward weave advance + subtle extra step when reed beats!
    sareeTex.offset.y = -((t * 0.075) + beatPush * 0.012) % 1;
  }
  const sPos = sareeMesh.geometry.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const bx = sareeBasePositions[i * 3];
    const by = sareeBasePositions[i * 3 + 1];
    const bz = sareeBasePositions[i * 3 + 2];
    const floatFactor = Math.max(0, Math.min(1, (bz - 1.18) / 1.95));

    // Travelling floating wave gliding continuously forward off the loom!
    const floatY =
      Math.sin(bz * 2.4 - t * 2.6 + bx * 0.85) * 0.18 * floatFactor +
      Math.sin(t * 1.4) * 0.05 * floatFactor;
    const floatZ =
      Math.cos(bz * 1.8 - t * 2.1) * 0.08 * floatFactor +
      beatPush * 0.14 * floatFactor;
    const sideBillow =
      Math.sin(bx * 2.8 - t * 1.9) * 0.045 * floatFactor;

    sPos.setY(i, by + floatY);
    sPos.setZ(i, bz + floatZ + sideBillow);
  }
  sPos.needsUpdate = true;
  sareeMesh.geometry.computeVertexNormals();

  // 6. Slow side-to-front-to-side cinematic camera orbit (unless user drags!)
  if (!isDragging && t - lastInteract > 3.5) {
    orbitAngle = Math.sin(t * 0.24) * 0.72 + 0.25;
    orbitPitch = 0.24 + Math.cos(t * 0.19) * 0.05;
  }
  const dist = window.innerWidth < 768 ? 10.8 : 8.25;
  camera.position.x = Math.sin(orbitAngle) * dist;
  camera.position.z = Math.cos(orbitAngle) * dist;
  camera.position.y = 0.55 + Math.sin(orbitPitch) * 4.2;
  camera.lookAt(0, 0.45, 0.15);

  renderer.render(scene, camera);
}

// Observe reveal animation when visitor scrolls into Scene 7
const section = document.getElementById('weaving-section');
if (section) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          section.classList.add('is-revealed');
        }
      });
    },
    { threshold: 0.18 }
  );
  observer.observe(section);
}

initWeavingScene();
