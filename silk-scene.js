/* =====================================================================
   Scene 2: The Royal Silk Reveal — Real-Time 3D Kanchipuram Silk Cloth
   Powered by Three.js WebGL + Procedural Authentic Kanchipuram Textures
   ===================================================================== */

import * as THREE from './node_modules/three/build/three.module.js';

let renderer = null;
let scene = null;
let camera = null;
let clothMesh = null;
let clothGeo = null;
let basePositions = null;
let shadowMesh = null;
let sweepLight = null;
let rafId = null;
let sceneStartTime = 0;
let isRunning = false;
let manualShot = null; // null = auto cinematic loop, 0/1/2 = locked camera shot
let pointerX = 0;
let pointerY = 0;

/* ---------------------------------------------------------------------
   Procedural 2048×1024 Authentic Red Kanchipuram Silk Texture Suite
   - Deep traditional crimson mulberry silk with visible warp/weft grain
   - Broad intricate golden zari borders (temple rekku, lotus jaal, dots)
   - Evenly distributed small golden circular butta/dot motifs on the field
   --------------------------------------------------------------------- */
function buildKanchipuramTextures() {
  const W = 2048;
  const H = 1024;
  const BORDER_H = 196; // Broad, unmistakable golden zari border top & bottom

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext('2d');

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = W;
  metalCanvas.height = H;
  const mCtx = metalCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rCtx = roughCanvas.getContext('2d');

  // 1. Base crimson silk body with subtle dual-tone mulberry richness
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, H);
  bodyGrad.addColorStop(0, '#6c0812');
  bodyGrad.addColorStop(0.24, '#8f0e1c');
  bodyGrad.addColorStop(0.5, '#a21322');
  bodyGrad.addColorStop(0.76, '#8b0d1b');
  bodyGrad.addColorStop(1, '#680710');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, W, H);

  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, W, H);
  mCtx.fillStyle = '#141414'; // Low metalness for pure silk body
  mCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = '#767676'; // Authentic silk sheen roughness (~0.46)
  rCtx.fillRect(0, 0, W, H);

  // Subtle horizontal & vertical mulberry warp/weft thread grain
  for (let y = 0; y < H; y += 2) {
    const tone = (Math.sin(y * 0.8) + 1) * 0.5;
    ctx.fillStyle = `rgba(255, 195, 170, ${(0.014 + tone * 0.012).toFixed(3)})`;
    ctx.fillRect(0, y, W, 1);

    const bv = 108 + Math.round(tone * 20);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, W, 1);
  }
  for (let x = 0; x < W; x += 3) {
    const tone = (Math.cos(x * 0.55) + 1) * 0.5;
    ctx.fillStyle = `rgba(42, 0, 6, ${(0.04 + tone * 0.035).toFixed(3)})`;
    ctx.fillRect(x, 0, 1, H);
  }

  // Helper: Draw a rich antique gold zari border band
  function drawZariBorder(isTop) {
    const y0 = isTop ? 0 : H - BORDER_H;
    const dir = isTop ? 1 : -1;

    // Warm golden zari base gradient
    const goldGrad = ctx.createLinearGradient(0, y0, 0, y0 + BORDER_H);
    goldGrad.addColorStop(0, '#9f6e1c');
    goldGrad.addColorStop(0.18, '#d9ad4f');
    goldGrad.addColorStop(0.45, '#f2d37c');
    goldGrad.addColorStop(0.7, '#cfa042');
    goldGrad.addColorStop(1, '#8c5d15');
    ctx.fillStyle = goldGrad;
    ctx.fillRect(0, y0, W, BORDER_H);

    // Metallic gold maps for border
    mCtx.fillStyle = '#e8e8e8';
    mCtx.fillRect(0, y0, W, BORDER_H);
    rCtx.fillStyle = '#3b3b3b';
    rCtx.fillRect(0, y0, W, BORDER_H);
    bCtx.fillStyle = '#9c9c9c';
    bCtx.fillRect(0, y0, W, BORDER_H);

    // Diagonal woven zari texture
    ctx.strokeStyle = 'rgba(110, 72, 12, 0.22)';
    ctx.lineWidth = 1;
    for (let x = -BORDER_H; x < W + BORDER_H; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x + BORDER_H * 0.35, y0 + BORDER_H);
      ctx.stroke();
    }

    // Inner deep crimson framing stripes inside the zari border
    const innerStripe1 = isTop ? y0 + 26 : y0 + BORDER_H - 36;
    const innerStripe2 = isTop ? y0 + BORDER_H - 38 : y0 + 28;
    [innerStripe1, innerStripe2].forEach((sy) => {
      ctx.fillStyle = '#6f0813';
      ctx.fillRect(0, sy, W, 10);
      mCtx.fillStyle = '#202020';
      mCtx.fillRect(0, sy, W, 10);
      rCtx.fillStyle = '#707070';
      rCtx.fillRect(0, sy, W, 10);
    });

    // Central wide diamond & lotus floral zari lattice band
    const midY = y0 + BORDER_H / 2;
    const cellW = 64;
    for (let x = 0; x < W; x += cellW) {
      const cx = x + cellW / 2;

      // Dark antique outline diamond
      ctx.strokeStyle = '#7f5011';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, midY - 40);
      ctx.lineTo(cx + cellW * 0.44, midY);
      ctx.lineTo(cx, midY + 40);
      ctx.lineTo(cx - cellW * 0.44, midY);
      ctx.closePath();
      ctx.stroke();

      // Crimson-velvet inner diamond accent
      ctx.fillStyle = '#750914';
      ctx.beginPath();
      ctx.moveTo(cx, midY - 22);
      ctx.lineTo(cx + 16, midY);
      ctx.lineTo(cx, midY + 22);
      ctx.lineTo(cx - 16, midY);
      ctx.closePath();
      ctx.fill();
      mCtx.fillStyle = '#2a2a2a';
      mCtx.beginPath();
      mCtx.moveTo(cx, midY - 22);
      mCtx.lineTo(cx + 16, midY);
      mCtx.lineTo(cx, midY + 22);
      mCtx.lineTo(cx - 16, midY);
      mCtx.closePath();
      mCtx.fill();

      // Raised golden lotus core inside diamond
      ctx.fillStyle = '#f8e096';
      ctx.beginPath();
      ctx.arc(cx, midY, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8b5a12';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Four tiny petal dots around lotus
      [
        [0, -13],
        [0, 13],
        [-10, 0],
        [10, 0]
      ].forEach(([dx, dy]) => {
        ctx.fillStyle = '#f3d47f';
        ctx.beginPath();
        ctx.arc(cx + dx, midY + dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Raised bump relief for diamond lattice & center flower
      bCtx.strokeStyle = '#dcdcdc';
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      bCtx.moveTo(cx, midY - 40);
      bCtx.lineTo(cx + cellW * 0.44, midY);
      bCtx.lineTo(cx, midY + 40);
      bCtx.lineTo(cx - cellW * 0.44, midY);
      bCtx.closePath();
      bCtx.stroke();

      bCtx.fillStyle = '#f5f5f5';
      bCtx.beginPath();
      bCtx.arc(cx, midY, 9, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Small pearl-like golden rudraksha beads along both border edges
    const beadYTop = y0 + 13;
    const beadYBot = y0 + BORDER_H - 13;
    for (let x = 10; x < W; x += 20) {
      [beadYTop, beadYBot].forEach((by) => {
        ctx.fillStyle = '#f7e097';
        ctx.beginPath();
        ctx.arc(x, by, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8a5912';
        ctx.lineWidth = 1;
        ctx.stroke();

        bCtx.fillStyle = '#f0f0f0';
        bCtx.beginPath();
        bCtx.arc(x, by, 4.2, 0, Math.PI * 2);
        bCtx.fill();
      });
    }

    // Classic Kanchipuram Temple Border Triangles ("Rekku") facing into the red silk
    const edgeBaseY = isTop ? y0 + BORDER_H : y0;
    const triW = 28;
    const triH = 38;
    for (let x = 0; x < W; x += triW) {
      const tipY = edgeBaseY + dir * triH;
      const tGrad = ctx.createLinearGradient(x, edgeBaseY, x, tipY);
      tGrad.addColorStop(0, '#dfb556');
      tGrad.addColorStop(0.6, '#f6dd8d');
      tGrad.addColorStop(1, '#aa751d');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.moveTo(x, edgeBaseY);
      ctx.lineTo(x + triW / 2, tipY);
      ctx.lineTo(x + triW, edgeBaseY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(116, 74, 14, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      mCtx.fillStyle = '#e6e6e6';
      mCtx.beginPath();
      mCtx.moveTo(x, edgeBaseY);
      mCtx.lineTo(x + triW / 2, tipY);
      mCtx.lineTo(x + triW, edgeBaseY);
      mCtx.closePath();
      mCtx.fill();

      rCtx.fillStyle = '#3d3d3d';
      rCtx.beginPath();
      rCtx.moveTo(x, edgeBaseY);
      rCtx.lineTo(x + triW / 2, tipY);
      rCtx.lineTo(x + triW, edgeBaseY);
      rCtx.closePath();
      rCtx.fill();

      bCtx.fillStyle = '#e2e2e2';
      bCtx.beginPath();
      bCtx.moveTo(x, edgeBaseY);
      bCtx.lineTo(x + triW / 2, tipY);
      bCtx.lineTo(x + triW, edgeBaseY);
      bCtx.closePath();
      bCtx.fill();

      // Tiny crimson dot inside each temple triangle
      ctx.fillStyle = '#7b0915';
      ctx.beginPath();
      ctx.arc(x + triW / 2, edgeBaseY + dir * 12, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawZariBorder(true);
  drawZariBorder(false);

  // 2. Evenly distributed small golden circular BUTTA / DOT motifs on red silk
  const fieldTop = BORDER_H + 62;
  const fieldBottom = H - BORDER_H - 62;
  const rows = 5;
  const cols = 19;
  const rowStep = (fieldBottom - fieldTop) / (rows - 1);
  const colStep = W / cols;

  for (let r = 0; r < rows; r++) {
    const cy = fieldTop + r * rowStep;
    const offset = r % 2 === 1 ? colStep * 0.5 : 0;

    for (let c = -1; c <= cols; c++) {
      const cx = c * colStep + offset + colStep * 0.5;
      if (cx < -20 || cx > W + 20) continue;

      // Subtle warm drop shadow behind gold dot
      ctx.fillStyle = 'rgba(42, 0, 4, 0.35)';
      ctx.beginPath();
      ctx.arc(cx + 1.5, cy + 2, 11.5, 0, Math.PI * 2);
      ctx.fill();

      // Outer antique gold ring
      const dGrad = ctx.createRadialGradient(cx - 3, cy - 3, 1.5, cx, cy, 11);
      dGrad.addColorStop(0, '#fff0b2');
      dGrad.addColorStop(0.55, '#e2b653');
      dGrad.addColorStop(0.88, '#b57f22');
      dGrad.addColorStop(1, '#7d500f');
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
      ctx.fill();

      // Fine dotted inner chakra/coin ring
      ctx.strokeStyle = 'rgba(116, 72, 10, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
      ctx.stroke();

      // Metallic & bump embossing for every golden butta dot
      mCtx.fillStyle = '#f2f2f2';
      mCtx.beginPath();
      mCtx.arc(cx, cy, 10.5, 0, Math.PI * 2);
      mCtx.fill();

      rCtx.fillStyle = '#323232';
      rCtx.beginPath();
      rCtx.arc(cx, cy, 10.5, 0, Math.PI * 2);
      rCtx.fill();

      bCtx.fillStyle = '#f8f8f8';
      bCtx.beginPath();
      bCtx.arc(cx, cy, 10.5, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  // Convert canvases to high-quality GPU textures
  const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;

  function makeTex(canvas, isColor = false) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = maxAniso;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  }

  return {
    map: makeTex(colorCanvas, true),
    bumpMap: makeTex(bumpCanvas, false),
    metalnessMap: makeTex(metalCanvas, false),
    roughnessMap: makeTex(roughCanvas, false)
  };
}

/* ---------------------------------------------------------------------
   Initialize Three.js Scene inside #silk-canvas-container
   --------------------------------------------------------------------- */
function initScene() {
  const container = document.getElementById('silk-canvas-container');
  if (!container || renderer) return;

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  camera.position.set(0, 0.35, 11.4);

  // Warm luxury studio lighting tuned for crimson mulberry silk + gold zari
  const ambient = new THREE.AmbientLight(0xfff4d6, 0.72);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff0c6, 2.35);
  keyLight.position.set(5.5, 6.5, 7.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffdf99, 1.35);
  rimLight.position.set(-6.5, 3.0, 4.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xffe8c2, 0.8);
  fillLight.position.set(0, -4.5, 6.0);
  scene.add(fillLight);

  // Moving golden specular light rolling softly along the silk waves
  sweepLight = new THREE.PointLight(0xffe6a0, 2.8, 22, 1.4);
  sweepLight.position.set(-4, 1.4, 3.8);
  scene.add(sweepLight);

  // High-density cloth plane for smooth horizontal silk physics
  const clothW = 19.5;
  const clothH = 5.4;
  clothGeo = new THREE.PlaneGeometry(clothW, clothH, 168, 60);
  basePositions = new Float32Array(clothGeo.attributes.position.array);

  const textures = buildKanchipuramTextures();

  // MeshPhysicalMaterial with authentic silky sheen & metallic gold zari response
  const clothMat = new THREE.MeshPhysicalMaterial({
    map: textures.map,
    bumpMap: textures.bumpMap,
    bumpScale: 0.048,
    metalnessMap: textures.metalnessMap,
    metalness: 0.92,
    roughnessMap: textures.roughnessMap,
    roughness: 1.0,
    sheen: 0.82,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0xffc99e),
    clearcoat: 0.14,
    clearcoatRoughness: 0.45,
    side: THREE.DoubleSide
  });

  clothMesh = new THREE.Mesh(clothGeo, clothMat);
  clothMesh.rotation.x = -0.14;
  clothMesh.rotation.z = -0.025;
  clothMesh.position.set(-14, -0.45, 0);
  scene.add(clothMesh);

  // Soft diffused shadow beneath the floating silk ribbon
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 512;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(256, 64, 18, 256, 64, 240);
  sGrad.addColorStop(0, 'rgba(92, 54, 18, 0.24)');
  sGrad.addColorStop(0.55, 'rgba(92, 54, 18, 0.09)');
  sGrad.addColorStop(1, 'rgba(92, 54, 18, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 512, 128);

  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(21, 5.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadowMesh.rotation.x = -Math.PI / 2 + 0.18;
  shadowMesh.position.set(0, -3.55, -0.5);
  scene.add(shadowMesh);

  // Resize & subtle mouse parallax
  window.addEventListener('resize', handleResize);
  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  // Shot selector buttons (Wide / Zari Border Close-up / Butta Macro)
  document.querySelectorAll('[data-shot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-shot');
      manualShot = val === 'auto' ? null : Number(val);
      updateShotButtons(val);
    });
  });
}

function updateShotButtons(activeKey) {
  document.querySelectorAll('[data-shot]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-shot') === String(activeKey));
  });
}

function handleResize() {
  if (!renderer || !camera) return;
  const container = document.getElementById('silk-canvas-container');
  const width = container ? container.clientWidth : window.innerWidth;
  const height = container ? container.clientHeight : window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

/* ---------------------------------------------------------------------
   Smooth Camera Choreography (Wide ↔ Zari Border Close-Up ↔ Butta Macro)
   --------------------------------------------------------------------- */
function getTargetCamera(elapsedSec) {
  const isMobile = window.innerWidth < 720;
  const zoomBoost = isMobile ? 3.2 : 0;

  let shotIdx = 0;
  if (manualShot !== null) {
    shotIdx = manualShot;
  } else {
    // First 6.5s: majestic wide entrance from left to right
    if (elapsedSec < 6.5) {
      shotIdx = 0;
    } else {
      // Smooth slow commercial loop cycling every 7 seconds
      const cycle = ((elapsedSec - 6.5) % 21) / 7;
      shotIdx = Math.floor(cycle) % 3;
      // 0 = Wide hero, 1 = Zari border close-up, 2 = Golden butta macro
    }
  }

  if (shotIdx === 1) {
    // Close-up gliding along the broad golden zari temple border
    return {
      px: Math.sin(elapsedSec * 0.28) * 1.4,
      py: -1.65,
      pz: 5.55 + zoomBoost * 0.55,
      lx: Math.sin(elapsedSec * 0.22) * 0.8,
      ly: -1.35,
      label: 'border'
    };
  }
  if (shotIdx === 2) {
    // Macro slow-motion sweep across crimson silk & golden circular butta dots
    return {
      px: Math.cos(elapsedSec * 0.25) * 1.6,
      py: 0.45,
      pz: 6.15 + zoomBoost * 0.6,
      lx: Math.cos(elapsedSec * 0.2) * 0.9,
      ly: -0.2,
      label: 'butta'
    };
  }
  // Wide luxury showcase shot
  return {
    px: Math.sin(elapsedSec * 0.18) * 0.6,
    py: 0.55,
    pz: 10.6 + zoomBoost,
    lx: 0,
    ly: -0.15,
    label: 'wide'
  };
}

/* ---------------------------------------------------------------------
   Main Real-Time 3D Silk Animation Loop
   --------------------------------------------------------------------- */
function animate(now) {
  if (!isRunning) return;
  rafId = requestAnimationFrame(animate);

  const elapsed = (now - sceneStartTime) / 1000;
  const slowT = elapsed * 0.82; // Cinematic slow-motion speed

  // 1. Smooth horizontal saree entrance from LEFT → RIGHT center stage
  const enterProgress = Math.min(1, elapsed / 4.2);
  const easedEnter = 1 - Math.pow(1 - enterProgress, 3.0);
  // Sweeps gracefully from x = -14.5 into center (x = 0)
  const targetX = -14.5 * (1 - easedEnter) + Math.sin(slowT * 0.35) * 0.35;
  clothMesh.position.x = targetX;
  clothMesh.position.y = -0.58 + Math.sin(slowT * 0.42) * 0.14;
  shadowMesh.position.x = targetX * 0.65;

  // Continuous horizontal texture scroll feels like an endless royal bolt unfolding
  const tex = clothMesh.material.map;
  if (tex) {
    const scroll = -(elapsed * 0.022) % 1;
    tex.offset.x = scroll;
    clothMesh.material.bumpMap.offset.x = scroll;
    clothMesh.material.metalnessMap.offset.x = scroll;
    clothMesh.material.roughnessMap.offset.x = scroll;
  }

  // 2. Real-time horizontal wave & silk fold physics on every vertex
  const posAttr = clothGeo.attributes.position;
  const arr = posAttr.array;

  for (let i = 0; i < arr.length; i += 3) {
    const bx = basePositions[i];
    const by = basePositions[i + 1];

    // Normalized distance from center along vertical width (for subtle border flutter)
    const edgeFactor = Math.abs(by) / 2.7;

    // Traveling horizontal silk waves (left → right)
    const wave1 = Math.sin(bx * 0.56 - slowT * 1.45 + by * 0.16) * 0.86;
    const wave2 = Math.sin(bx * 1.18 - slowT * 2.1 - by * 0.42) * 0.34;
    const ripple = Math.cos(bx * 1.95 - slowT * 2.65 + by * 0.9) * (0.09 + edgeFactor * 0.09);

    // Subtle vertical undulation so the entire horizontal ribbon breathes like silk
    const lift = Math.sin(bx * 0.48 - slowT * 1.15) * 0.36;

    // Natural graceful longitudinal fold curling the golden border toward the camera
    const borderCurl = Math.cos(bx * 0.42 - slowT * 0.95) * (by * 0.075);

    arr[i + 1] = by + lift + Math.sin(bx * 1.1 - slowT * 1.7) * 0.06 * edgeFactor;
    arr[i + 2] = wave1 + wave2 + ripple + borderCurl;
  }

  posAttr.needsUpdate = true;
  clothGeo.computeVertexNormals();

  // 3. Moving golden light sweep gliding across the folds
  sweepLight.position.x = Math.sin(slowT * 0.65) * 6.8;
  sweepLight.position.y = 1.6 + Math.cos(slowT * 0.5) * 1.2;
  sweepLight.position.z = 3.6 + Math.sin(slowT * 0.4) * 0.7;

  // 4. Smooth cinematic camera interpolation + delicate pointer parallax
  const target = getTargetCamera(elapsed);
  camera.position.x += (target.px + pointerX * 0.45 - camera.position.x) * 0.025;
  camera.position.y += (target.py - pointerY * 0.25 - camera.position.y) * 0.025;
  camera.position.z += (target.pz - camera.position.z) * 0.024;
  camera.lookAt(target.lx + pointerX * 0.15, target.ly, 0);

  renderer.render(scene, camera);
}

/* ---------------------------------------------------------------------
   Public Trigger API (connected to welcome animation completion)
   --------------------------------------------------------------------- */
export function startSilkScene() {
  initScene();
  handleResize();

  const silkSection = document.getElementById('silk-reveal-section');
  if (silkSection) {
    silkSection.classList.add('is-revealed');
  }

  sceneStartTime = performance.now();
  manualShot = null;
  updateShotButtons('auto');

  if (!isRunning) {
    isRunning = true;
    rafId = requestAnimationFrame(animate);
  }
}

export function stopSilkScene() {
  isRunning = false;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  const silkSection = document.getElementById('silk-reveal-section');
  if (silkSection) {
    silkSection.classList.remove('is-revealed');
  }
}

window.startSilkScene = startSilkScene;
window.stopSilkScene = stopSilkScene;

// Start immediately if main site is already visible (e.g. direct jump)
const mainSite = document.getElementById('main-site');
if (mainSite && mainSite.classList.contains('is-visible')) {
  startSilkScene();
}
