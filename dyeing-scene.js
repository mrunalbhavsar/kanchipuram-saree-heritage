/* =====================================================================
   Scene 5: Dipped in Colour — Real-Time 3D Silk-Dyeing Process
   - Wide hammered traditional copper dyeing vat (procedural bump map)
   - Animated rippling deep crimson-red hot dye + gentle rising vapour
   - Horizontal wooden rod with 9 hanging silk yarn bundles (54 strands)
   - Live dipping + real-time vertex-color absorption: White → Crimson Red!
   - Smooth cinematic camera push + interactive drag-to-rotate
   ===================================================================== */

import * as THREE from './node_modules/three/build/three.module.js';

let renderer, scene, camera;
let rodGroup, dyeSurface, dyeBaseZ;
let steamSprites = [];
let silkStrands = [];
let isDragging = false;
let lastX = 0;
let lastY = 0;
let orbitAngle = 0.25;
let orbitPitch = 0.24;
let lastInteract = -10;
let initialized = false;
const clockStart = performance.now();

function buildHammeredCopperBump() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 6 + Math.random() * 14;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(210, 210, 210, 0.5)');
    g.addColorStop(0.7, 'rgba(95, 95, 95, 0.3)');
    g.addColorStop(1, 'rgba(128, 128, 128, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makeSteamTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(255, 248, 244, 0.58)');
  g.addColorStop(0.5, 'rgba(255, 232, 224, 0.24)');
  g.addColorStop(1, 'rgba(255, 232, 224, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function initDyeingScene() {
  const container = document.getElementById('dyeing-canvas-container');
  if (!container || initialized) return;

  const w = container.clientWidth || 580;
  const h = container.clientHeight || 560;

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
  camera.position.set(1.6, 2.35, 8.2);
  camera.lookAt(0, 0.55, 0);

  // Warm heritage workshop lighting
  scene.add(new THREE.AmbientLight(0xfff1dc, 0.85));

  const keyLight = new THREE.DirectionalLight(0xfff3d2, 2.35);
  keyLight.position.set(5.5, 7.5, 6.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffcf94, 1.35);
  rimLight.position.set(-5.0, 4.2, -3.5);
  scene.add(rimLight);

  const dyeGlow = new THREE.PointLight(0xd91c34, 2.2, 6.5, 1.5);
  dyeGlow.position.set(0, 0.45, 0.6);
  scene.add(dyeGlow);

  // Ground stone workshop plinth
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.7, 0.22, 40),
    new THREE.MeshStandardMaterial({ color: 0x7b6352, roughness: 0.92 })
  );
  base.position.set(0, -1.68, 0);
  scene.add(base);

  // HUGE WIDE ROUND HAMMERED COPPER DYEING VESSEL
  const copperBump = buildHammeredCopperBump();
  const copperMat = new THREE.MeshPhysicalMaterial({
    color: 0xb9582d,
    metalness: 0.88,
    roughness: 0.24,
    bumpMap: copperBump,
    bumpScale: 0.032,
    clearcoat: 0.42,
    clearcoatRoughness: 0.26,
    side: THREE.DoubleSide
  });

  const vatProfile = [
    new THREE.Vector2(0.0, -1.56),
    new THREE.Vector2(1.42, -1.56),
    new THREE.Vector2(1.88, -1.24),
    new THREE.Vector2(2.08, -0.58),
    new THREE.Vector2(1.98, 0.0),
    new THREE.Vector2(1.86, 0.22),
    new THREE.Vector2(2.12, 0.3), // Wide flanged hammered lip
    new THREE.Vector2(1.98, 0.36),
    new THREE.Vector2(1.78, 0.22),
    new THREE.Vector2(1.68, -0.2)
  ];
  const copperVat = new THREE.Mesh(new THREE.LatheGeometry(vatProfile, 48), copperMat);
  scene.add(copperVat);

  // Heavy riveted copper side ear handles
  [-1, 1].forEach((side) => {
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.052, 12, 24, Math.PI * 1.15),
      copperMat
    );
    handle.position.set(side * 2.02, -0.18, 0);
    handle.rotation.z = side === 1 ? -Math.PI * 0.56 : Math.PI * 0.44;
    scene.add(handle);
  });

  // DEEP CRIMSON-RED HOT DYE SURFACE (animated subtle ripples)
  const dyeGeo = new THREE.CircleGeometry(1.76, 40);
  dyeBaseZ = new Float32Array(dyeGeo.attributes.position.count);
  for (let i = 0; i < dyeGeo.attributes.position.count; i++) {
    dyeBaseZ[i] = dyeGeo.attributes.position.getZ(i);
  }
  dyeSurface = new THREE.Mesh(
    dyeGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0x8b0714,
      emissive: 0x3b0208,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12
    })
  );
  dyeSurface.rotation.x = -Math.PI / 2;
  dyeSurface.position.y = 0.08;
  scene.add(dyeSurface);

  // Wooden support uprights holding the horizontal rod above the vat
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x56301b, roughness: 0.72 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b1f10, roughness: 0.78 });

  [-2.35, 2.35].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.75, 0.16), woodDarkMat);
    post.position.set(x, 0.72, 0);
    scene.add(post);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.9), woodMat);
    foot.position.set(x, -1.58, 0);
    scene.add(foot);
  });

  // Animated HORIZONTAL WOODEN ROD + 9 Hanging Silk Yarn Bundles (54 swaying strands!)
  rodGroup = new THREE.Group();
  rodGroup.position.set(0, 2.48, 0);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 5.15, 20), woodMat);
  rod.rotation.z = Math.PI / 2;
  rodGroup.add(rod);

  const BUNDLES = 9;
  const STRANDS_PER = 6;
  const SEG_Y = 22;
  const STRAND_LEN = 2.85;

  for (let b = 0; b < BUNDLES; b++) {
    const bx = (b - (BUNDLES - 1) / 2) * 0.34;
    for (let s = 0; s < STRANDS_PER; s++) {
      const sx = bx + (s - (STRANDS_PER - 1) / 2) * 0.036;
      const sz = Math.sin(b * 1.4 + s * 2.1) * 0.095;

      // Plane ribbon geometry with vertex colors for crisp white → crimson-red gradient!
      const g = new THREE.PlaneGeometry(0.034, STRAND_LEN, 1, SEG_Y);
      g.translate(0, -STRAND_LEN / 2, 0);
      const vCount = g.attributes.position.count;
      const colors = new Float32Array(vCount * 3);
      for (let i = 0; i < vCount * 3; i += 3) {
        colors[i] = 1.0;
        colors[i + 1] = 0.98;
        colors[i + 2] = 0.94;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.34,
        metalness: 0.06,
        sheen: 0.85,
        sheenColor: new THREE.Color(0xffd2cc),
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(sx, 0, sz);
      rodGroup.add(mesh);

      silkStrands.push({
        mesh,
        baseX: sx,
        baseZ: sz,
        phase: b * 0.72 + s * 0.45,
        absorbBias: (Math.sin(b * 2.3 + s) * 0.5 + 0.5) * 0.14
      });
    }
  }
  scene.add(rodGroup);

  // Soft rising steam / warm vapour above the hot crimson dye bath
  const steamTex = makeSteamTexture();
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0.28, depthWrite: false })
    );
    sp.position.set((Math.random() - 0.5) * 2.6, 0.2 + (i / 18) * 2.1, (Math.random() - 0.5) * 1.8);
    sp.scale.setScalar(0.65 + Math.random() * 0.55);
    sp.userData = { speed: 0.34 + Math.random() * 0.28, drift: Math.random() * Math.PI * 2 };
    scene.add(sp);
    steamSprites.push(sp);
  }

  // Drag-to-rotate interaction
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
    const nw = container.clientWidth || 580;
    const nh = container.clientHeight || 560;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  initialized = true;
  requestAnimationFrame(animate);
}

/* ---------------------------------------------------------------------
   Live Dipping & White → Deep Crimson-Red Colour Absorption Loop
   --------------------------------------------------------------------- */
const whiteCol = new THREE.Color(0xfffaf0);
const roseCol = new THREE.Color(0xd14b56);
const crimsonCol = new THREE.Color(0x7c0612);
const tmpCol = new THREE.Color();

function animate(now) {
  requestAnimationFrame(animate);
  if (!initialized) return;

  const t = (now - clockStart) / 1000;

  // Smooth dipping cycle (10s period): lowers silk deeply into dye, swishes gently, lifts to reveal crimson!
  const cycle = (Math.sin(t * 0.62 - Math.PI / 2) + 1) * 0.5; // 0 = high, 1 = deeply dipped
  rodGroup.position.y = 2.66 - cycle * 0.72;

  // Capillary colour absorption climbs up the silk threads while soaking & holds rich crimson when lifted!
  const absorbHeight = 0.28 + cycle * 0.42 + (Math.sin(t * 0.28) * 0.5 + 0.5) * 0.14;

  silkStrands.forEach((st) => {
    const pAttr = st.mesh.geometry.attributes.position;
    const cAttr = st.mesh.geometry.attributes.color;
    const count = pAttr.count;

    for (let i = 0; i < count; i++) {
      // Normalized position along strand: 0 = top (at rod), 1 = bottom (in dye)
      const u = Math.min(1, Math.abs(pAttr.getY(i)) / 2.85);
      const sway = Math.sin(t * 1.9 + st.phase + u * 2.8) * (0.045 * u + cycle * 0.03 * u);
      const zWave = Math.cos(t * 1.6 + st.phase + u * 2.2) * (0.035 * u);
      pAttr.setX(i, (i % 2 === 0 ? -0.017 : 0.017) + sway);
      pAttr.setZ(i, zWave);

      // Colour absorption gradient from ivory-white → rose → deep vibrant crimson-red!
      const localDyeLine = 1.0 - (absorbHeight + st.absorbBias * 0.5);
      const soak = Math.max(0, Math.min(1, (u - localDyeLine) / 0.22));
      if (soak < 0.45) {
        tmpCol.copy(whiteCol).lerp(roseCol, soak / 0.45);
      } else {
        tmpCol.copy(roseCol).lerp(crimsonCol, (soak - 0.45) / 0.55);
      }
      cAttr.setXYZ(i, tmpCol.r, tmpCol.g, tmpCol.b);
    }

    pAttr.needsUpdate = true;
    cAttr.needsUpdate = true;
  });

  // Concentric ripples on the crimson dye surface where threads dip
  const dPos = dyeSurface.geometry.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const dx = dPos.getX(i);
    const dy = dPos.getY(i);
    const dist = Math.hypot(dx, dy);
    const ripple = Math.sin(dist * 7.5 - t * 3.4) * (0.016 + cycle * 0.012);
    dPos.setZ(i, dyeBaseZ[i] + ripple);
  }
  dPos.needsUpdate = true;

  // Gentle warm vapour drifting up
  steamSprites.forEach((sp) => {
    sp.position.y += sp.userData.speed * 0.014;
    sp.position.x += Math.sin(t * 1.1 + sp.userData.drift) * 0.003;
    const life = (sp.position.y - 0.2) / 2.25;
    sp.material.opacity = Math.max(0, (1 - life) * 0.3);
    sp.scale.setScalar(0.65 + life * 0.9);
    if (sp.position.y > 2.45) {
      sp.position.y = 0.2;
      sp.position.x = (Math.random() - 0.5) * 2.5;
      sp.position.z = (Math.random() - 0.5) * 1.7;
    }
  });

  // Slow cinematic camera breathing + subtle push toward the glowing crimson silk
  if (!isDragging && t - lastInteract > 3.5) {
    orbitAngle = Math.sin(t * 0.22) * 0.55;
    orbitPitch = 0.22 + Math.cos(t * 0.18) * 0.05;
  }
  const dist = (window.innerWidth < 768 ? 10.4 : 8.15) - Math.sin(t * 0.26) * 0.55;
  camera.position.x = Math.sin(orbitAngle) * dist;
  camera.position.z = Math.cos(orbitAngle) * dist;
  camera.position.y = 0.55 + Math.sin(orbitPitch) * 4.2;
  camera.lookAt(0, 0.55, 0);

  renderer.render(scene, camera);
}

// Observe reveal animation when visitor scrolls into Scene 5
const section = document.getElementById('dyeing-section');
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

initDyeingScene();
