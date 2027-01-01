/* =====================================================================
   Scene 11: FINAL CLOSING SCENE — The Heritage Film Finale
   1. Seamless lemon-yellow → deep wine-maroon atmospheric shift
   2. Grand circular 3D maroon Kanchipuram saree swirl (continuous cloth mesh)
   3. Glowing golden silk threads emerging into a temple-lotus mandala
   4. Saree settles gracefully under a warm spotlight as heirloom centerpiece
   5. Reveals "AN ART WOVEN THROUGH GENERATIONS" + signature
   6. Gentle dim → final golden hold: "THE LEGACY LIVES ON."
   ===================================================================== */

import * as THREE from './node_modules/three/build/three.module.js';

let renderer, scene, camera;
let clothMesh, clothGeo, basePositions, spotLight, sweepLight;
let threadLines = [];
let mandalaGroup;
let fibrePoints, fibreBase;
let started = false;
let startTime = 0;
let initialized = false;

function buildClosingSilkTextures() {
  const W = 1024;
  const H = 512;
  const B = 96;

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Deep royal wine-maroon body
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#36040a');
  bg.addColorStop(0.5, '#680a18');
  bg.addColorStop(1, '#36040a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = `rgba(255, 198, 178, ${y % 4 === 0 ? 0.025 : 0.01})`;
    ctx.fillRect(0, y, W, 1);
  }

  function drawBorder(y0, dir) {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + B);
    g.addColorStop(0, '#8d6016');
    g.addColorStop(0.45, '#f2d37c');
    g.addColorStop(1, '#7c5110');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, B);

    ctx.fillStyle = '#48050e';
    ctx.fillRect(0, y0 + 16, W, 5);
    ctx.fillRect(0, y0 + B - 21, W, 5);

    const midY = y0 + B / 2;
    for (let x = 0; x < W; x += 48) {
      ctx.strokeStyle = '#6e450d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 24, midY - 18);
      ctx.lineTo(x + 40, midY);
      ctx.lineTo(x + 24, midY + 18);
      ctx.lineTo(x + 8, midY);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#f8e096';
      ctx.beginPath();
      ctx.arc(x + 24, midY, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const baseY = dir === 1 ? y0 + B : y0;
    for (let x = 0; x < W; x += 20) {
      ctx.fillStyle = '#e8c160';
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x + 10, baseY + dir * 20);
      ctx.lineTo(x + 20, baseY);
      ctx.closePath();
      ctx.fill();
    }
  }
  drawBorder(0, 1);
  drawBorder(H - B, -1);

  for (let r = 0; r < 4; r++) {
    const cy = B + 44 + r * 76;
    const off = r % 2 === 1 ? 36 : 0;
    for (let x = 36 + off; x < W - 20; x += 72) {
      ctx.fillStyle = '#f2ce70';
      ctx.beginPath();
      ctx.arc(x, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  return tex;
}

function buildTempleMandala() {
  const group = new THREE.Group();
  const goldLineMat = new THREE.LineBasicMaterial({
    color: 0xf4cf72,
    transparent: true,
    opacity: 0
  });

  // Concentric delicate temple rings
  [1.05, 1.48, 1.92].forEach((radius) => {
    const pts = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), goldLineMat.clone()));
  });

  // 12 symmetrical South Indian lotus petals
  const PETALS = 12;
  for (let p = 0; p < PETALS; p++) {
    const baseAngle = (p / PETALS) * Math.PI * 2;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const r = 1.05 + Math.sin(u * Math.PI) * 0.88;
      const a = baseAngle + (u - 0.5) * 0.44;
      pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), goldLineMat.clone()));
  }

  group.position.set(0, 0, -0.6);
  return group;
}

function initClosingScene() {
  const container = document.getElementById('closing-canvas-container');
  if (!container || initialized) return;

  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 80);
  camera.position.set(0, 0.1, 9.8);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xfff0d0, 0.55));

  spotLight = new THREE.PointLight(0xffe19c, 2.8, 22, 1.3);
  spotLight.position.set(0, 2.2, 5.2);
  scene.add(spotLight);

  sweepLight = new THREE.PointLight(0xffcb66, 2.2, 18, 1.4);
  sweepLight.position.set(-4, -1.5, 4.0);
  scene.add(sweepLight);

  // Continuous 3D Maroon Kanchipuram Silk Saree Mesh
  clothGeo = new THREE.PlaneGeometry(14.8, 3.3, 144, 44);
  basePositions = new Float32Array(clothGeo.attributes.position.array);
  const mat = new THREE.MeshPhysicalMaterial({
    map: buildClosingSilkTextures(),
    roughness: 0.34,
    metalness: 0.22,
    sheen: 1.0,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color(0xf4a89e),
    clearcoat: 0.16,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide
  });
  clothMesh = new THREE.Mesh(clothGeo, mat);
  scene.add(clothMesh);

  // 28 Glowing Golden Silk Thread Curves emerging from the swirling zari border
  for (let i = 0; i < 28; i++) {
    const pts = [];
    for (let j = 0; j < 28; j++) pts.push(new THREE.Vector3());
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xf7d878, transparent: true, opacity: 0 })
    );
    line.userData = {
      angleOffset: (i / 28) * Math.PI * 2,
      radius: 1.6 + (i % 5) * 0.42,
      speed: 0.8 + (i % 4) * 0.22,
      phase: i * 0.7
    };
    scene.add(line);
    threadLines.push(line);
  }

  // Delicate South Indian temple-lotus ornamental golden mandala
  mandalaGroup = buildTempleMandala();
  scene.add(mandalaGroup);

  // Floating subtle golden silk fibres in the dark maroon air
  const F_COUNT = 60;
  const fPos = new Float32Array(F_COUNT * 3);
  fibreBase = new Float32Array(F_COUNT * 3);
  for (let i = 0; i < F_COUNT; i++) {
    const x = (Math.random() - 0.5) * 14;
    const y = (Math.random() - 0.5) * 8;
    const z = -2 + Math.random() * 5;
    fPos[i * 3] = fibreBase[i * 3] = x;
    fPos[i * 3 + 1] = fibreBase[i * 3 + 1] = y;
    fPos[i * 3 + 2] = fibreBase[i * 3 + 2] = z;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fCanvas = document.createElement('canvas');
  fCanvas.width = 32;
  fCanvas.height = 32;
  const fCtx = fCanvas.getContext('2d');
  const fg = fCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
  fg.addColorStop(0, 'rgba(255, 236, 168, 1)');
  fg.addColorStop(0.5, 'rgba(232, 184, 78, 0.4)');
  fg.addColorStop(1, 'rgba(232, 184, 78, 0)');
  fCtx.fillStyle = fg;
  fCtx.fillRect(0, 0, 32, 32);

  fibrePoints = new THREE.Points(
    fGeo,
    new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(fCanvas),
      size: 0.14,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(fibrePoints);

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

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

function animate(now) {
  requestAnimationFrame(animate);
  if (!initialized) return;

  const t = started ? (now - startTime) / 1000 : 0;

  // Timeline stages (seconds)
  const swirlIn = easeInOut(clamp01((t - 1.2) / 3.8));       // Enters circular swirl
  const swirlSettle = easeInOut(clamp01((t - 7.0) / 4.2));   // Settles into centered heirloom drape
  const threadLife = easeInOut(clamp01((t - 4.0) / 3.2));    // Golden threads emerge
  const threadFade = clamp01(1 - (t - 11.8) / 2.8);
  const mandalaAlpha = easeInOut(clamp01((t - 6.2) / 3.0)) * clamp01(1 - (t - 13.5) / 2.5);
  const dimFactor = easeInOut(clamp01((t - 16.0) / 3.2));    // Gentle closing dim

  // Continuous 3D maroon silk mesh: horizontal wave → grand circular swirl → calm draped heirloom
  const swirlWeight = swirlIn * (1 - swirlSettle);
  const pos = clothGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const bx = basePositions[i * 3];       // -7.4 .. +7.4
    const by = basePositions[i * 3 + 1];   // -1.65 .. +1.65
    const u = (bx + 7.4) / 14.8;

    // 1. Horizontal flowing wave (opening state)
    const wx = bx;
    const wy = by + Math.sin(bx * 0.45 - now * 0.0012) * (0.7 + swirlIn * 0.6);
    const wz = Math.sin(bx * 0.52 - now * 0.0015 + by * 0.2) * (0.65 + swirlIn * 0.7);

    // 2. Grand circular silk swirl loop
    const loopAngle = u * Math.PI * 2.15 + now * 0.00055;
    const loopR = 2.65 + by * 0.35 + Math.sin(u * Math.PI * 4 + now * 0.0012) * 0.28;
    const sx = Math.cos(loopAngle) * loopR * 1.45;
    const sy = Math.sin(loopAngle) * loopR * 0.78;
    const sz = Math.sin(loopAngle * 2.0 + by) * 1.05;

    // 3. Calm sculpted draped heirloom positioned at center
    const dx = bx * 0.68;
    const dy = by * 0.84 + Math.sin(bx * 0.55 - now * 0.0006) * 0.28 - 0.15;
    const dz = Math.sin(bx * 0.85 + by * 0.3 - now * 0.0006) * 0.42 - 0.5;

    // Blend cleanly: Wave → Swirl → Draped Heirloom
    const mx1 = wx * (1 - swirlWeight) + sx * swirlWeight;
    const my1 = wy * (1 - swirlWeight) + sy * swirlWeight;
    const mz1 = wz * (1 - swirlWeight) + sz * swirlWeight;

    const x = mx1 * (1 - swirlSettle) + dx * swirlSettle;
    const y = my1 * (1 - swirlSettle) + dy * swirlSettle;
    const z = mz1 * (1 - swirlSettle) + dz * swirlSettle;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  clothGeo.computeVertexNormals();

  // Gently fade saree down as closing words shine
  clothMesh.material.opacity = (0.95 - swirlSettle * 0.38) * (1 - dimFactor * 0.52);

  // Flowing golden silk thread curves emerging from the swirl
  threadLines.forEach((line) => {
    const { angleOffset, radius, speed, phase } = line.userData;
    const pAttr = line.geometry.attributes.position;
    for (let j = 0; j < pAttr.count; j++) {
      const u = j / (pAttr.count - 1);
      const a = angleOffset + u * Math.PI * 1.35 + now * 0.0005 * speed;
      const r = radius + Math.sin(u * Math.PI * 2 + phase) * 0.48;
      pAttr.setXYZ(
        j,
        Math.cos(a) * r * 1.65,
        Math.sin(a) * r * 0.92,
        Math.sin(u * Math.PI * 3 + phase) * 0.8
      );
    }
    pAttr.needsUpdate = true;
    line.material.opacity = threadLife * threadFade * 0.72;
  });

  // Delicate South Indian temple-lotus mandala gently rotating in center
  mandalaGroup.rotation.z = now * 0.00018;
  mandalaGroup.children.forEach((child) => {
    child.material.opacity = mandalaAlpha * 0.58;
  });

  // Floating subtle golden fibres
  const fp = fibrePoints.geometry.attributes.position.array;
  for (let i = 0; i < fp.length; i += 3) {
    fp[i] = fibreBase[i] + Math.sin(now * 0.00035 + i) * 0.32;
    fp[i + 1] = fibreBase[i + 1] + Math.cos(now * 0.00028 + i * 0.7) * 0.25;
  }
  fibrePoints.geometry.attributes.position.needsUpdate = true;
  fibrePoints.material.opacity = 0.52 * (1 - dimFactor * 0.35);

  // Subtle camera dolly closer to final heirloom (pulled slightly wider on narrow mobile screens)
  const baseZ = window.innerWidth < 768 ? 13.4 : 9.8;
  camera.position.z = baseZ - swirlSettle * 0.95 - dimFactor * 0.35;
  spotLight.intensity = (2.8 - dimFactor * 1.15) + Math.sin(now * 0.0012) * 0.15;
  sweepLight.position.x = Math.sin(now * 0.0005) * 5.2;

  renderer.render(scene, camera);
}

// Drive CSS typography timeline classes cleanly when section enters view
const section = document.getElementById('closing-section');
if (section) {
  new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !started) {
          started = true;
          startTime = performance.now();
          section.classList.add('is-playing');
          setTimeout(() => section.classList.add('show-title'), 10500);
          setTimeout(() => section.classList.add('show-legacy-end'), 16200);
        }
      });
    },
    { threshold: 0.22 }
  ).observe(section);
}

initClosingScene();
