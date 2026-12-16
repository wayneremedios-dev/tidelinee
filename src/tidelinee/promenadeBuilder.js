import * as THREE from 'three';
import { MIRAMAR, miramarHeight, lerp } from './miramarLayout.js';

// Crisp procedural CanvasTexture for the Tidelinee Beach Welcome Signboard
function makeSignboardTexture() {
  const w = 512, h = 360;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Warm coastal cream/sandstone board background
  ctx.fillStyle = '#f4ede0';
  ctx.fillRect(0, 0, w, h);

  // Subtle dark-teal border frame
  ctx.strokeStyle = '#1e5f7a';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Sun & waves emblem
  ctx.fillStyle = '#f5c443';
  ctx.beginPath();
  ctx.arc(w * 0.5, 58, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 38, 82);
  ctx.bezierCurveTo(w * 0.5 - 18, 70, w * 0.5 + 18, 94, w * 0.5 + 38, 82);
  ctx.stroke();

  // Title & subtitle
  ctx.fillStyle = '#182b3a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDELINEE BEACH', w * 0.5, 132);

  ctx.fillStyle = '#4a6070';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('Inspired by Miramar Beach, Goa', w * 0.5, 158);

  ctx.strokeStyle = 'rgba(30, 95, 122, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 176);
  ctx.lineTo(w - 56, 176);
  ctx.stroke();

  // Stylized preview of Things to Do
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e5f7a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('THINGS TO DO', 56, 204);

  const items = [
    '1. Collect 10 coastal waste items (shore & surf)',
    '2. Go fishing in the bay from the beach canoe',
    '3. Swim deep to spot fish & 3 sea-glass gems',
    '4. Meditate on a beach lounger or bench',
    '5. Kick beach balls & skip stones (F)',
    '6. Unwind at the scenic viewfinder',
  ];
  ctx.fillStyle = '#2d3b45';
  ctx.font = '13.5px system-ui, sans-serif';
  items.forEach((line, idx) => {
    ctx.fillText(line, 56, 224 + idx * 19.5);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Optional external Poly Haven PBR texture paths (drop .jpgs into public/textures/ to override)
export const PBR_TEXTURE_PATHS = {
  pavers: null, // e.g. { map: '/textures/pavers_diff.jpg', normalMap: '/textures/pavers_nor.jpg', roughnessMap: '/textures/pavers_rough.jpg' }
  laterite: null,
};

function makeRand(seed = 42) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Convert a grayscale height canvas into a tangent-space normal map CanvasTexture
function heightCanvasToNormalTexture(heightCanvas, strength = 2.4, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const outCanvas = makeCanvas(w, h);
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hD = sample(x, y - 1);
      const hU = sample(x, y + 1);
      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

// Upgraded PBR Granite Paver textures (albedo + normal + roughness)
function makePaverPBR() {
  const size = 512;
  const colC = makeCanvas(size, size);
  const hgtC = makeCanvas(size, size);
  const rghC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const htx = hgtC.getContext('2d');
  const rtx = rghC.getContext('2d');
  const rand = makeRand(101);

  // Dusty mortar base
  ctx.fillStyle = '#57554f';
  ctx.fillRect(0, 0, size, size);
  htx.fillStyle = '#242424';
  htx.fillRect(0, 0, size, size);
  rtx.fillStyle = '#f2f2f2'; // high roughness in mortar joints
  rtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;
  const gap = 3;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;

      // Subtle per-brick tonal variation (warm grey, cool slate, weathered stone)
      const base = 114 + Math.floor((rand() - 0.5) * 28);
      const warm = Math.floor((rand() - 0.35) * 14);
      const cool = Math.floor((rand() - 0.5) * 8);
      ctx.fillStyle = `rgb(${base + warm}, ${base + Math.floor(warm * 0.45)}, ${base - warm + cool})`;
      ctx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);

      // Subtle edge highlight / bevel
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + gap + 0.5, y + gap + 0.5, colW - gap * 2 - 1, rowH - gap * 2 - 1);

      // Height relief
      const hVal = 190 + Math.floor((rand() - 0.5) * 24);
      htx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      htx.fillRect(x + gap + 1, y + gap + 1, colW - gap * 2 - 2, rowH - gap * 2 - 2);

      // Varied stone roughness (0.62 - 0.82) so golden-hour sun glints naturally
      const rVal = 158 + Math.floor(rand() * 52);
      rtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rtx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);
    }
  }

  // Micro stone grain & faint sand dust
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright ? 'rgba(235,222,198,0.07)' : 'rgba(18,20,22,0.09)';
    ctx.fillRect(x, y, 2, 2);
    htx.fillStyle = bright ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)';
    htx.fillRect(x, y, 2, 2);
  }

  const rx = 3, ry = 18;
  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  map.anisotropy = 8;

  const normalMap = heightCanvasToNormalTexture(hgtC, 2.8, rx, ry);

  const roughnessMap = new THREE.CanvasTexture(rghC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(rx, ry);
  roughnessMap.anisotropy = 8;

  return { map, normalMap, roughnessMap };
}

// Procedural PBR Weathered Goan Laterite "Fort Stone" Block Texture
function makeLateritePBR(repeatX = 24, repeatY = 1.4) {
  const size = 512;
  const colC = makeCanvas(size, size);
  const hgtC = makeCanvas(size, size);
  const rghC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const htx = hgtC.getContext('2d');
  const rtx = rghC.getContext('2d');
  const rand = makeRand(314);

  // Dark weathered mortar
  ctx.fillStyle = '#2b2019';
  ctx.fillRect(0, 0, size, size);
  htx.fillStyle = '#202020';
  htx.fillRect(0, 0, size, size);
  rtx.fillStyle = '#ebebeb';
  rtx.fillRect(0, 0, size, size);

  const rows = 6;
  const cols = 3;
  const rowH = size / rows;
  const colW = size / cols;
  const gap = 4;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;

      // Porous dark-brown / charcoal-ochre laterite tones
      const red = 78 + Math.floor((rand() - 0.4) * 28);
      const green = 50 + Math.floor((rand() - 0.4) * 18);
      const blue = 36 + Math.floor((rand() - 0.4) * 14);
      ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      ctx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);

      const hVal = 175 + Math.floor((rand() - 0.5) * 35);
      htx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      htx.fillRect(x + gap + 2, y + gap + 2, colW - gap * 2 - 4, rowH - gap * 2 - 4);

      const rVal = 205 + Math.floor(rand() * 35);
      rtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rtx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);
    }
  }

  // Characteristic laterite pores / cavities
  for (let i = 0; i < 3200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 1 + rand() * 3.2;
    ctx.fillStyle = rand() > 0.25 ? 'rgba(18,12,9,0.42)' : 'rgba(135,88,52,0.18)';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    htx.fillStyle = 'rgba(20,20,20,0.45)';
    htx.beginPath();
    htx.arc(px, py, pr, 0, Math.PI * 2);
    htx.fill();
  }

  // Subtle moss/salt patina near the bottom of the wall
  const mossGrad = ctx.createLinearGradient(0, size * 0.65, 0, size);
  mossGrad.addColorStop(0, 'rgba(35,44,24,0)');
  mossGrad.addColorStop(1, 'rgba(32,42,22,0.42)');
  ctx.fillStyle = mossGrad;
  ctx.fillRect(0, size * 0.65, size, size * 0.35);

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = 8;

  const normalMap = heightCanvasToNormalTexture(hgtC, 3.2, repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(rghC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);

  return { map, normalMap, roughnessMap };
}

// Weathered dark charcoal concrete for seawall & retaining walls
function makeConcreteTextures() {
  const size = 256;
  const colC = makeCanvas(size, size);
  const bumpC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const btx = bumpC.getContext('2d');
  const rand = makeRand(202);

  ctx.fillStyle = '#474a4d';
  ctx.fillRect(0, 0, size, size);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const w = 2 + rand() * 8;
    ctx.fillStyle = rand() > 0.4 ? 'rgba(20,22,24,0.12)' : 'rgba(180,175,165,0.06)';
    ctx.fillRect(x, 0, w, size);
  }
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, 2, 2);
    btx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.18)';
    btx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 1);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 1);

  return { map, bumpMap };
}

function makeCopingTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = makeRand(303);

  ctx.fillStyle = '#c8c3b8';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(rand() * size, rand() * size, 3, 2);
  }
  ctx.fillStyle = 'rgba(60,58,54,0.35)';
  ctx.fillRect(0, size * 0.5, size, 2);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 16);
  return map;
}

function makeGoanTileTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7dfd0';
  ctx.fillRect(0, 0, size, size);

  const step = 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const cx = x + step * 0.5;
      const cy = y + step * 0.5;
      const isBlue = ((x / step + y / step) % 2) === 0;
      ctx.fillStyle = isBlue ? '#2b5b84' : '#d69e36';
      ctx.beginPath();
      ctx.moveTo(cx, y + 6);
      ctx.lineTo(x + step - 6, cy);
      ctx.lineTo(cx, y + step - 6);
      ctx.lineTo(x + 6, cy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  return map;
}

function makeBoulderGeometry() {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const rand = makeRand(707);

  const planes = [];
  for (let i = 0; i < 6; i++) {
    planes.push(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize());
  }

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let d = 1.0;
    for (let p = 0; p < planes.length; p++) {
      const proj = Math.abs(v.dot(planes[p]));
      d -= 0.14 * Math.max(0, proj - 0.55);
    }
    const n = Math.sin(v.x * 3.7 + v.z * 2.3) * Math.cos(v.y * 4.1);
    d += 0.12 * n;
    v.multiplyScalar(d);
    v.y *= 0.72;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Shifted inland (~5.5m further -X) for a clean garden setback corridor behind the laterite wall
export const RESORT_WINGS = [
  { x: -24.5, z: -20, w: 12, l: 26, h1: 3.8, h2: 4.4 },
  { x: -26.5, z: -52, w: 12, l: 28, h1: 3.8, h2: 4.4 },
  { x: -24.5, z: -82, w: 12, l: 24, h1: 3.8, h2: 4.2 },
  { x: -34.0, z: -36, w: 12, l: 22, h1: 4.0, h2: 4.6 },
  { x: -36.0, z: -68, w: 12, l: 24, h1: 4.0, h2: 4.6 },
];

// Low-draw-call Goan Coastal Resort Facade overlooking the left laterite wall
function buildGoanResort(patchProp) {
  const resort = new THREE.Group();

  const terracottaWallMat = new THREE.MeshStandardMaterial({ color: 0xbf6842, roughness: 0.88 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xe9dfd0, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8f3f26, roughness: 0.82 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e2c36, roughness: 0.22, metalness: 0.45 });
  const archMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.9 });
  [terracottaWallMat, creamWallMat, roofMat, glassMat, archMat].forEach(patchProp);

  const wings = RESORT_WINGS;

  const winGeo = new THREE.BoxGeometry(0.25, 1.45, 1.9);
  const winMatrices = [];
  const archGeo = new THREE.BoxGeometry(0.3, 2.5, 2.4);
  const archMatrices = [];
  const m4 = new THREE.Matrix4();

  for (const w of wings) {
    const baseY = 1.6;
    // Terracotta ground floor
    const ground = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h1, w.l), terracottaWallMat);
    ground.position.set(w.x, baseY + w.h1 * 0.5, w.z);
    ground.castShadow = true;
    ground.receiveShadow = true;

    // Cream upper story
    const upper = new THREE.Mesh(new THREE.BoxGeometry(w.w - 0.5, w.h2, w.l - 0.5), creamWallMat);
    upper.position.set(w.x, baseY + w.h1 + w.h2 * 0.5, w.z);
    upper.castShadow = true;
    upper.receiveShadow = true;

    // Pitched terracotta roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w.w, w.l) * 0.68, 3.2, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w.w / Math.max(w.w, w.l), 1, w.l / Math.max(w.w, w.l));
    roof.position.set(w.x, baseY + w.h1 + w.h2 + 1.55, w.z);
    roof.castShadow = true;

    resort.add(ground, upper, roof);

    // Recessed arches & upper windows along seaward (+X) face
    const faceX = w.x + w.w * 0.5;
    for (let dz = -w.l * 0.4; dz <= w.l * 0.4; dz += 4.2) {
      m4.makeTranslation(faceX + 0.02, baseY + 1.45, w.z + dz);
      archMatrices.push(m4.clone());

      m4.makeTranslation(faceX - 0.22, baseY + w.h1 + 2.2, w.z + dz);
      winMatrices.push(m4.clone());
    }
  }

  const arches = new THREE.InstancedMesh(archGeo, archMat, archMatrices.length);
  archMatrices.forEach((m, i) => arches.setMatrixAt(i, m));
  const windows = new THREE.InstancedMesh(winGeo, glassMat, winMatrices.length);
  winMatrices.forEach((m, i) => windows.setMatrixAt(i, m));

  resort.add(arches, windows);
  return resort;
}

// Lush coastal grass/foliage ground texture for the garden embankment behind promenade
function makeGardenTurfTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = makeRand(777);

  ctx.fillStyle = '#334d24';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3200; i++) {
    const g = 55 + Math.floor(rand() * 48);
    ctx.fillStyle = `rgb(${Math.floor(g * 0.58)}, ${g}, ${Math.floor(g * 0.34)})`;
    ctx.fillRect(rand() * size, rand() * size, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 12);
  return tex;
}

export function buildPromenade({ patchProp, reflectionLayer = 1 }) {
  const group = new THREE.Group();
  const P = MIRAMAR.promenade;
  const S = MIRAMAR.steps;

  const paverPBR = makePaverPBR();
  const concreteTex = makeConcreteTextures();
  const copingMap = makeCopingTexture();
  const tileMap = makeGoanTileTexture();
  const lateritePBR = makeLateritePBR(28, 1.4);

  const paverMat = new THREE.MeshStandardMaterial({
    map: paverPBR.map,
    normalMap: paverPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: paverPBR.roughnessMap,
    roughness: 1.0,
    metalness: 0.03,
  });
  patchProp(paverMat);

  const lateriteMat = new THREE.MeshStandardMaterial({
    map: lateritePBR.map,
    normalMap: lateritePBR.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: lateritePBR.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
  });
  patchProp(lateriteMat);

  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex.map,
    bumpMap: concreteTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.9,
    metalness: 0.02,
  });
  patchProp(concreteMat);

  const copingMat = new THREE.MeshStandardMaterial({
    map: copingMap,
    roughness: 0.78,
    metalness: 0.02,
  });
  patchProp(copingMat);

  const tileMat = new THREE.MeshStandardMaterial({
    map: tileMap,
    roughness: 0.52,
    metalness: 0.05,
  });
  patchProp(tileMat);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x222629,
    roughness: 0.45,
    metalness: 0.65,
  });
  patchProp(metalMat);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe0a3,
    emissive: 0xffb85c,
    emissiveIntensity: 2.4,
    roughness: 0.3,
  });

  // 1. Promenade Deck (z: +45 -> 0, x: -7.0 -> 0.0, top at y = 2.60)
  const deckW = P.xSea - P.xLand;
  const deckL = P.zStart - P.zEnd;
  const deckThick = 0.46;
  const deckMesh = new THREE.Mesh(new THREE.BoxGeometry(deckW, deckThick, deckL), paverMat);
  deckMesh.position.set(P.xLand + deckW * 0.5, P.deckY - deckThick * 0.5, P.zEnd + deckL * 0.5);
  deckMesh.receiveShadow = true;
  deckMesh.castShadow = true;
  group.add(deckMesh);

  // 2. Seaward Seawall (along x = 0, z: +45 -> 0)
  const wallH = P.seawallHeight + 1.75;
  const wallMesh = new THREE.Mesh(
    new THREE.BoxGeometry(P.seawallThickness, wallH, deckL + 0.4),
    concreteMat,
  );
  wallMesh.position.set(P.xSea - P.seawallThickness * 0.5, P.deckY + P.seawallHeight - wallH * 0.5, P.zEnd + deckL * 0.5);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  group.add(wallMesh);

  const copingMesh = new THREE.Mesh(
    new THREE.BoxGeometry(P.copingWidth, P.copingHeight, deckL + 0.5),
    copingMat,
  );
  copingMesh.position.set(P.xSea - P.seawallThickness * 0.5, P.deckY + P.seawallHeight + P.copingHeight * 0.5, P.zEnd + deckL * 0.5);
  copingMesh.castShadow = true;
  copingMesh.receiveShadow = true;
  group.add(copingMesh);

  const pillarGeo = new THREE.BoxGeometry(0.62, P.seawallHeight + 0.24, 0.62);
  const pillarCapGeo = new THREE.BoxGeometry(0.72, 0.1, 0.72);
  for (let z = P.zEnd; z <= P.zStart + 0.01; z += P.pillarInterval) {
    const pMesh = new THREE.Mesh(pillarGeo, concreteMat);
    pMesh.position.set(P.xSea - P.seawallThickness * 0.5, P.deckY + (P.seawallHeight + 0.24) * 0.5, z);
    pMesh.castShadow = true;
    pMesh.receiveShadow = true;
    const cap = new THREE.Mesh(pillarCapGeo, copingMat);
    cap.position.set(P.xSea - P.seawallThickness * 0.5, P.deckY + P.seawallHeight + 0.29, z);
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(pMesh, cap);
  }

  // 3. Dark Basalt Riprap Boulders (single InstancedMesh along x = +0.45..+5.4, z = +45..0)
  const rand = makeRand(505);
  const boulderCount = 156;
  const boulders = new THREE.InstancedMesh(
    makeBoulderGeometry(),
    (() => {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.05 });
      patchProp(m);
      return m;
    })(),
    boulderCount,
  );
  boulders.castShadow = true;
  boulders.receiveShadow = true;

  const m4 = new THREE.Matrix4();
  const qt = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();

  for (let i = 0; i < boulderCount; i++) {
    const z = lerp(P.zEnd - 0.6, P.zStart + 1.2, rand());
    const x = lerp(0.45, 5.4, Math.pow(rand(), 0.92));
    const groundY = miramarHeight(x, z);
    const radius = 0.52 + rand() * 0.68;
    const y = groundY + radius * 0.22;

    eu.set(rand() * Math.PI, rand() * Math.PI * 2, rand() * Math.PI);
    sc.set(radius * (0.9 + rand() * 0.45), radius * (0.75 + rand() * 0.4), radius * (0.9 + rand() * 0.45));
    m4.compose(new THREE.Vector3(x, y, z), qt.setFromEuler(eu), sc);
    boulders.setMatrixAt(i, m4);

    const wetFactor = 1 - Math.min(1, Math.max(0, (y - 0.35) / 1.1));
    const base = lerp(0.21, 0.09, wetFactor) * (0.82 + rand() * 0.36);
    col.setRGB(base, base * 0.98, base * 0.96);
    boulders.setColorAt(i, col);
  }
  boulders.instanceMatrix.needsUpdate = true;
  if (boulders.instanceColor) boulders.instanceColor.needsUpdate = true;
  boulders.computeBoundingSphere();
  group.add(boulders);

  // 4. Landward Retaining Wall, Planters (with Goan tiles), Benches & Vintage Lamps
  const landWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.05, deckL + 0.4),
    concreteMat,
  );
  landWall.position.set(P.xLand - 0.22, P.deckY + 0.28, P.zEnd + deckL * 0.5);
  landWall.castShadow = true;
  landWall.receiveShadow = true;
  group.add(landWall);

  const planterZ = [41, 31, 21, 11, 2];
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2b2016, roughness: 0.95 });
  planterZ.forEach((z, idx) => {
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 2.2), concreteMat);
    pBox.position.set(P.xLand + 0.42, P.deckY + 0.28, z);
    pBox.castShadow = true;
    pBox.receiveShadow = true;
    group.add(pBox);

    if (idx % 2 === 0) {
      const tileBand = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.28, 2.23), tileMat);
      tileBand.position.set(P.xLand + 0.42, P.deckY + 0.32, z);
      tileBand.receiveShadow = true;
      group.add(tileBand);
    }

    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 2.04), soilMat);
    soil.position.set(P.xLand + 0.42, P.deckY + 0.54, z);
    group.add(soil);
  });

  const benchZ = [36, 26, 16, 6];
  for (const z of benchZ) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 2.4), copingMat);
    seat.position.set(P.xLand + 0.36, P.deckY + 0.44, z);
    seat.castShadow = true;
    seat.receiveShadow = true;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.4, 0.16), concreteMat);
    leg1.position.set(P.xLand + 0.36, P.deckY + 0.2, z - 0.85);
    const leg2 = leg1.clone();
    leg2.position.z = z + 0.85;
    group.add(seat, leg1, leg2);
  }

  const lampZ = [42, 28, 14, 1];
  for (const z of lampZ) {
    const lamp = new THREE.Group();
    lamp.position.set(P.xLand + 0.22, P.deckY, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.45, 8), metalMat);
    base.position.y = 0.225;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 3.6, 8), metalMat);
    pole.position.y = 2.0;
    pole.castShadow = true;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.045, 0.045), metalMat);
    arm.position.set(0.25, 3.72, 0);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 8), metalMat);
    cap.position.set(0.48, 3.66, 0);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), bulbMat);
    bulb.position.set(0.48, 3.55, 0);

    lamp.add(base, pole, arm, cap, bulb);
    group.add(lamp);
  }

  // 5. Back-end Barrier at z = +45
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.4, 0.65, 0.45), concreteMat);
  backWall.position.set(P.xLand + deckW * 0.5, P.deckY + 0.325, P.zStart);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  const backCoping = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.5, 0.1, 0.56), copingMat);
  backCoping.position.set(P.xLand + deckW * 0.5, P.deckY + 0.7, P.zStart);
  backCoping.castShadow = true;
  backCoping.receiveShadow = true;
  group.add(backWall, backCoping);

  // 6. Beach Access Steps (z = 0 down to -7.6, y = 2.60 down to 1.25)
  const stepW = S.xMax - S.xMin;
  const stepLen = (S.zStart - S.zEnd) / S.count;
  const stepDrop = (S.topY - S.bottomY) / S.count;
  const riserGeo = new THREE.BoxGeometry(stepW, 0.36, stepLen);
  const treadGeo = new THREE.BoxGeometry(stepW + 0.04, 0.06, stepLen + 0.05);

  for (let i = 0; i < S.count; i++) {
    const treadY = S.topY - (i + 0.5) * stepDrop;
    const treadZ = S.zStart - (i + 0.5) * stepLen;

    const riser = new THREE.Mesh(riserGeo, concreteMat);
    riser.position.set(S.xMin + stepW * 0.5, treadY - 0.21, treadZ);
    riser.castShadow = true;
    riser.receiveShadow = true;

    const tread = new THREE.Mesh(treadGeo, copingMat);
    tread.position.set(S.xMin + stepW * 0.5, treadY - 0.03, treadZ);
    tread.castShadow = true;
    tread.receiveShadow = true;

    group.add(riser, tread);
  }

  // Solid side cheek walls flanking the steps
  const cheekLen = Math.hypot(S.zStart - S.zEnd, S.topY - S.bottomY) + 0.5;
  const cheekAngle = Math.atan2(S.topY - S.bottomY, S.zStart - S.zEnd);
  const cheekGeo = new THREE.BoxGeometry(0.36, 0.85, cheekLen);
  for (const cx of [S.xMin - 0.18, S.xMax + 0.18]) {
    const cheek = new THREE.Mesh(cheekGeo, concreteMat);
    cheek.position.set(cx, (S.topY + S.bottomY) * 0.5 - 0.02, (S.zStart + S.zEnd) * 0.5);
    cheek.rotation.x = -cheekAngle;
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    group.add(cheek);
  }

  // 7. Weathered Laterite "Fort Stone" Boundary Wall (Beach Left Side, z: 0 -> -102)
  const latLen = 102;
  const latWall = new THREE.Mesh(new THREE.BoxGeometry(0.68, 3.6, latLen), lateriteMat);
  latWall.position.set(-7.1, 2.25, -latLen * 0.5);
  latWall.castShadow = true;
  latWall.receiveShadow = true;

  const latCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, latLen + 0.2), copingMat);
  latCap.position.set(-7.1, 4.12, -latLen * 0.5);
  latCap.castShadow = true;
  latCap.receiveShadow = true;
  group.add(latWall, latCap);

  // Stepped laterite buttress pilasters every 12m
  const pilasterGeo = new THREE.BoxGeometry(0.92, 3.8, 0.92);
  for (let pz = 0; pz >= -latLen; pz -= 12) {
    const pil = new THREE.Mesh(pilasterGeo, lateriteMat);
    pil.position.set(-7.1, 2.35, pz);
    pil.castShadow = true;
    pil.receiveShadow = true;
    group.add(pil);
  }

  // 8. Lush Landscaped Garden Berm & Rear Boundary Wall behind Promenade (-X side)
  const turfMat = new THREE.MeshStandardMaterial({ map: makeGardenTurfTexture(), roughness: 0.94 });
  patchProp(turfMat);
  const bermGeo = new THREE.PlaneGeometry(36, 56, 12, 12);
  bermGeo.rotateX(-Math.PI / 2);
  const bPos = bermGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i); // -18..+18 local
    const t = Math.max(0, (18 - bx) / 36); // rises gently away from promenade
    bPos.setY(i, 2.5 + t * 1.4 + Math.sin(bx * 0.25) * 0.12);
  }
  bermGeo.computeVertexNormals();
  const gardenBerm = new THREE.Mesh(bermGeo, turfMat);
  gardenBerm.position.set(-25.2, 0, 22);
  gardenBerm.receiveShadow = true;
  group.add(gardenBerm);

  // Continuous weathered boundary wall along back of promenade garden strip
  const rearGardenWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.2, 54), lateriteMat);
  rearGardenWall.position.set(-26.0, 4.0, 21);
  rearGardenWall.castShadow = true;
  rearGardenWall.receiveShadow = true;
  group.add(rearGardenWall);

  // Return wall at z = +46 closing the back-left corner of the garden
  const backGardenWall = new THREE.Mesh(new THREE.BoxGeometry(20, 2.8, 0.6), lateriteMat);
  backGardenWall.position.set(-17.0, 3.6, 46.0);
  group.add(backGardenWall);

  // 9. Promenade Scenic Viewfinder Pedestal (Coastal Binoculars)
  const vf = MIRAMAR.viewfinder;
  const viewfinder = new THREE.Group();
  viewfinder.position.set(vf.x, vf.y, vf.z);
  viewfinder.rotation.y = vf.yaw;

  const vfBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.14, 12), metalMat);
  vfBase.position.y = 0.07;
  const vfCol = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.32, 10), metalMat);
  vfCol.position.y = 0.72;
  vfCol.castShadow = true;
  const vfHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.34), metalMat);
  vfHead.position.y = 1.42;
  vfHead.castShadow = true;
  const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.28, 10), metalMat);
  barrelL.rotation.x = Math.PI / 2;
  barrelL.position.set(-0.065, 1.42, -0.22);
  const barrelR = barrelL.clone();
  barrelR.position.x = 0.065;
  viewfinder.add(vfBase, vfCol, vfHead, barrelL, barrelR);
  group.add(viewfinder);

  // 10. Goan Beach Welcome Signboard (left garden edge ahead of spawn)
  const sb = MIRAMAR.signboard;
  const signGroup = new THREE.Group();
  signGroup.position.set(sb.x, sb.y, sb.z);
  signGroup.rotation.y = sb.yaw;

  const teakMat = new THREE.MeshStandardMaterial({ color: 0x473020, roughness: 0.85 });
  const boardFaceMat = new THREE.MeshStandardMaterial({ map: makeSignboardTexture(), roughness: 0.65 });
  patchProp(teakMat);
  patchProp(boardFaceMat);

  const postGeo = new THREE.BoxGeometry(0.11, 2.25, 0.11);
  const postL = new THREE.Mesh(postGeo, teakMat);
  postL.position.set(-0.68, 1.05, 0);
  postL.castShadow = true;
  const postR = new THREE.Mesh(postGeo, teakMat);
  postR.position.set(0.68, 1.05, 0);
  postR.castShadow = true;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.12, 0.08), teakMat);
  frame.position.set(0, 1.56, 0);
  frame.castShadow = true;

  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 1.02), boardFaceMat);
  face.position.set(0, 1.56, 0.045);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 0.22), teakMat);
  roofTrim.position.set(0, 2.15, 0);
  roofTrim.castShadow = true;

  signGroup.add(postL, postR, frame, face, roofTrim);
  group.add(signGroup);

  // 11. Goan Beachfront Resort Facade behind the laterite wall
  group.add(buildGoanResort(patchProp));

  group.traverse((o) => {
    if (o.isMesh) o.layers.enable(reflectionLayer);
  });

  return { group };
}
