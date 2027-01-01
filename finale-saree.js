/* =====================================================================
   Scene 10: Grand Cinematic Title Reveal — Horizontal Floating Silk Ribbon
   - Deep wine-maroon Kanchipuram silk ribbon with broad gold zari borders
     & small golden circular butta motifs
   - Enters horizontally from the LEFT and flows continuously past BOTH edges
   - Graceful S-shaped multi-harmonic horizontal wave physics
   - Layered IN FRONT OF upper maroon "KANCHIPURAM" & lower gold "SILK SAREE"
   ===================================================================== */

import * as THREE from './node_modules/three/build/three.module.js';

let renderer, scene, camera;
let clothMesh, clothGeo, basePositions, sweepLight;
let revealStart = null;
let hasTriggered = false;
let initialized = false;
const clockStart = performance.now();

function buildMaroonSilkTextures() {
  const W = 2048;
  const H = 1024;
  const BORDER_H = 192;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = W;
  cCanvas.height = H;
  const ctx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = W;
  bCanvas.height = H;
  const bCtx = bCanvas.getContext('2d');

  const mCanvas = document.createElement('canvas');
  mCanvas.width = W;
  mCanvas.height = H;
  const mCtx = mCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = W;
  rCanvas.height = H;
  const rCtx = rCanvas.getContext('2d');

  // Deep rich wine-maroon mulberry silk body
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#3e040c');
  bg.addColorStop(0.28, '#5e0815');
  bg.addColorStop(0.5, '#700b1a');
  bg.addColorStop(0.72, '#5a0713');
  bg.addColorStop(1, '#3b040b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, W, H);
  mCtx.fillStyle = '#141414';
  mCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = '#767676';
  rCtx.fillRect(0, 0, W, H);

  for (let y = 0; y < H; y += 2) {
    const tone = (Math.sin(y * 0.85) + 1) * 0.5;
    ctx.fillStyle = `rgba(255, 198, 178, ${(0.012 + tone * 0.012).toFixed(3)})`;
    ctx.fillRect(0, y, W, 1);
  }

  function drawAntiqueZariBorder(isTop) {
    const y0 = isTop ? 0 : H - BORDER_H;
    const dir = isTop ? 1 : -1;

    const gGrad = ctx.createLinearGradient(0, y0, 0, y0 + BORDER_H);
    gGrad.addColorStop(0, '#8d6016');
    gGrad.addColorStop(0.22, '#cfa042');
    gGrad.addColorStop(0.48, '#f0d07a');
    gGrad.addColorStop(0.75, '#c49234');
    gGrad.addColorStop(1, '#7c5110');
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, y0, W, BORDER_H);

    mCtx.fillStyle = '#eaeaea';
    mCtx.fillRect(0, y0, W, BORDER_H);
    rCtx.fillStyle = '#3a3a3a';
    rCtx.fillRect(0, y0, W, BORDER_H);
    bCtx.fillStyle = '#a0a0a0';
    bCtx.fillRect(0, y0, W, BORDER_H);

    [isTop ? y0 + 26 : y0 + BORDER_H - 36, isTop ? y0 + BORDER_H - 36 : y0 + 26].forEach((sy) => {
      ctx.fillStyle = '#48050e';
      ctx.fillRect(0, sy, W, 10);
      mCtx.fillStyle = '#1f1f1f';
      mCtx.fillRect(0, sy, W, 10);
    });

    const midY = y0 + BORDER_H / 2;
    for (let x = 0; x < W; x += 64) {
      const cx = x + 32;
      ctx.strokeStyle = '#6e450d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, midY - 38);
      ctx.lineTo(cx + 28, midY);
      ctx.lineTo(cx, midY + 38);
      ctx.lineTo(cx - 28, midY);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#4d0610';
      ctx.beginPath();
      ctx.moveTo(cx, midY - 20);
      ctx.lineTo(cx + 15, midY);
      ctx.lineTo(cx, midY + 20);
      ctx.lineTo(cx - 15, midY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f8e096';
      ctx.beginPath();
      ctx.arc(cx, midY, 8.5, 0, Math.PI * 2);
      ctx.fill();

      bCtx.strokeStyle = '#e0e0e0';
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      bCtx.moveTo(cx, midY - 38);
      ctx.lineTo(cx + 28, midY);
      bCtx.lineTo(cx, midY + 38);
      bCtx.lineTo(cx - 28, midY);
      bCtx.closePath();
      bCtx.stroke();
    }

    const baseY = isTop ? y0 + BORDER_H : y0;
    for (let x = 0; x < W; x += 28) {
      ctx.fillStyle = '#e6be60';
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x + 14, baseY + dir * 36);
      ctx.lineTo(x + 28, baseY);
      ctx.closePath();
      ctx.fill();

      mCtx.fillStyle = '#e4e4e4';
      mCtx.beginPath();
      mCtx.moveTo(x, baseY);
      mCtx.lineTo(x + 14, baseY + dir * 36);
      mCtx.lineTo(x + 28, baseY);
      mCtx.closePath();
      mCtx.fill();

      bCtx.fillStyle = '#dcdcdc';
      bCtx.beginPath();
      bCtx.moveTo(x, baseY);
      bCtx.lineTo(x + 14, baseY + dir * 36);
      bCtx.lineTo(x + 28, baseY);
      bCtx.closePath();
      bCtx.fill();
    }
  }

  drawAntiqueZariBorder(true);
  drawAntiqueZariBorder(false);

  // Small golden circular butta motifs distributed evenly across maroon body
  const fieldTop = BORDER_H + 66;
  const fieldBot = H - BORDER_H - 66;
  const rows = 5;
  const cols = 19;
  const rStep = (fieldBot - fieldTop) / (rows - 1);
  const cStep = W / cols;

  for (let r = 0; r < rows; r++) {
    const cy = fieldTop + r * rStep;
    const off = r % 2 === 1 ? cStep * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const cx = c * cStep + off + cStep * 0.5;
      if (cx < -20 || cx > W + 20) continue;
      const g = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 11);
      g.addColorStop(0, '#fff0b2');
      g.addColorStop(0.55, '#dfb04a');
      g.addColorStop(1, '#7c4f0e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 10.2, 0, Math.PI * 2);
      ctx.fill();

      mCtx.fillStyle = '#f2f2f2';
      mCtx.beginPath();
      mCtx.arc(cx, cy, 10.2, 0, Math.PI * 2);
      mCtx.fill();

      rCtx.fillStyle = '#323232';
      rCtx.beginPath();
      mCtx.arc(cx, cy, 10.2, 0, Math.PI * 2);
      rCtx.fill();

      bCtx.fillStyle = '#f8f8f8';
      bCtx.beginPath();
      bCtx.arc(cx, cy, 10.2, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  function mk(canvas, srgb = false) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = maxAniso;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  return {
    map: mk(cCanvas, true),
    bumpMap: mk(bCanvas, false),
    metalnessMap: mk(mCanvas, false),
    roughnessMap: mk(rCanvas, false)
  };
}

function initFinaleScene() {
  const container = document.getElementById('finale-canvas-container');
  if (!container || initialized) return;

  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 80);
  camera.position.set(0, 0.18, 10.6);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xfff4d6, 0.78));

  const keyLight = new THREE.DirectionalLight(0xfff0c8, 2.35);
  keyLight.position.set(5.5, 6.2, 7.8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffdd96, 1.4);
  rimLight.position.set(-6.5, 3.2, 4.2);
  scene.add(rimLight);

  sweepLight = new THREE.PointLight(0xffe59c, 3.0, 26, 1.2);
  sweepLight.position.set(-5, 1.4, 3.8);
  scene.add(sweepLight);

  // Extra-wide horizontal silk ribbon extending gracefully BEYOND BOTH left & right edges!
  const CLOTH_W = 24.0;
  const CLOTH_H = 3.2;
  clothGeo = new THREE.PlaneGeometry(CLOTH_W, CLOTH_H, 180, 48);
  basePositions = new Float32Array(clothGeo.attributes.position.array);

  const tex = buildMaroonSilkTextures();
  tex.map.repeat.set(2, 1);
  tex.bumpMap.repeat.set(2, 1);
  tex.metalnessMap.repeat.set(2, 1);
  tex.roughnessMap.repeat.set(2, 1);

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale: 0.052,
    metalnessMap: tex.metalnessMap,
    metalness: 0.92,
    roughnessMap: tex.roughnessMap,
    roughness: 1.0,
    sheen: 0.88,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(0xe6949a),
    clearcoat: 0.16,
    side: THREE.DoubleSide
  });

  clothMesh = new THREE.Mesh(clothGeo, mat);
  clothMesh.rotation.x = -0.14;
  clothMesh.position.set(-22, 0, 0);
  scene.add(clothMesh);

  window.addEventListener('resize', () => {
    const nw = container.clientWidth || window.innerWidth;
    const nh = container.clientHeight || window.innerHeight;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  initialized = true;
  requestAnimationFrame(animate);
}

function animate(now) {
  requestAnimationFrame(animate);
  if (!initialized) return;

  const t = (now - clockStart) / 1000;
  const slowT = t * 0.85;

  // Step 1: Smooth horizontal entrance from LEFT -> centered stretching past both edges!
  if (hasTriggered && revealStart !== null) {
    const enterElapsed = (now - revealStart) / 1000;
    const enterT = Math.min(1, enterElapsed / 3.4);
    const eased = 1 - Math.pow(1 - enterT, 3.0);
    clothMesh.position.x = -22 * (1 - eased);
  } else {
    clothMesh.position.x = -22;
  }

  // Continuous gentle horizontal silk bolt drift
  const scroll = -(slowT * 0.035) % 1;
  clothMesh.material.map.offset.x = scroll;
  clothMesh.material.bumpMap.offset.x = scroll;
  clothMesh.material.metalnessMap.offset.x = scroll;
  clothMesh.material.roughnessMap.offset.x = scroll;

  // Step 2 & 3: Continuous multi-harmonic S-shaped horizontal silk waves!
  const pos = clothGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const bx = basePositions[i * 3];
    const by = basePositions[i * 3 + 1];
    const edgeFactor = Math.abs(by) / 1.6;

    // Graceful S-curve sweeping vertically up & down across the screen (overlapping letters naturally!)
    const sCurveY =
      Math.sin(bx * 0.36 - slowT * 1.1) * 1.18 +
      Math.sin(bx * 0.72 - slowT * 1.6 + by * 0.25) * 0.26;

    // Rich 3D undulating depth crests & troughs rolling left -> right
    const waveZ =
      Math.sin(bx * 0.48 - slowT * 1.35 + by * 0.22) * 0.92 +
      Math.cos(bx * 1.18 - slowT * 2.15 - by * 0.45) * 0.34 +
      Math.sin(bx * 1.9 - slowT * 2.6 + by) * (0.06 + edgeFactor * 0.08);

    // Subtle twist curling the broad golden zari border toward the warm key light
    const twistY = Math.cos(bx * 0.4 - slowT * 0.95) * (by * 0.08);

    pos.setXYZ(i, bx, by + sCurveY + twistY, waveZ);
  }
  pos.needsUpdate = true;
  clothGeo.computeVertexNormals();

  // Moving warm golden light glint gliding across the zari borders
  sweepLight.position.x = Math.sin(slowT * 0.55) * 7.5;
  sweepLight.position.y = 1.4 + Math.cos(slowT * 0.45) * 0.8;

  // Subtle camera breathing
  const isMobile = window.innerWidth < 720;
  camera.position.x = Math.sin(t * 0.18) * 0.35;
  camera.position.z = isMobile ? 14.5 : 10.6;
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
}

// Trigger entrance automatically when visitor scrolls into Scene 10
const section = document.getElementById('finale-section');
if (section) {
  new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !hasTriggered) {
          hasTriggered = true;
          revealStart = performance.now();
          section.classList.add('is-revealed');
        }
      });
    },
    { threshold: 0.15 }
  ).observe(section);
}

initFinaleScene();
