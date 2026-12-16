import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MIRAMAR, miramarHeight } from './miramarLayout.js';
import { RESORT_WINGS } from './promenadeBuilder.js';

function isClearOfResort(x, z, clearance = 3.6) {
  for (const w of RESORT_WINGS) {
    const hw = w.w * 0.5 + clearance;
    const hl = w.l * 0.5 + clearance;
    if (Math.abs(x - w.x) < hw && Math.abs(z - w.z) < hl) {
      return false;
    }
  }
  return true;
}

function makeRand(seed = 808) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// --- Spherical Normal Trick for Soft 3D Foliage Lighting -----------------------
function applySphericalNormals(geo, centerY = 0, upBias = 0.25) {
  const pos = geo.attributes.position;
  const nrm = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.y -= centerY;
    if (v.lengthSq() < 1e-6) v.set(0, 1, 0);
    else v.normalize();
    v.y += upBias;
    v.normalize();
    nrm[i * 3] = v.x;
    nrm[i * 3 + 1] = v.y;
    nrm[i * 3 + 2] = v.z;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return geo;
}

// Subtle mottled leaf-tuft texture for 3D volumetric foliage clusters
function makeLeafyNoiseTexture(baseHex = '#3b5e28', darkHex = '#233b17', lightHex = '#577d37') {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rand = makeRand(321);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 9;
    ctx.fillStyle = rand() > 0.45 ? lightHex : darkHex;
    ctx.globalAlpha = 0.28 + rand() * 0.25;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// --- 3D Volumetric Geometries -------------------------------------------------

// Displaced 3D foliage puff with spherical normals
function makeFoliagePuffGeometry(radius = 1, detail = 1, seed = 17, upBias = 0.28) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 4.3 + seed) * Math.cos(v.y * 3.7 - seed) * Math.sin(v.z * 4.1 + seed * 0.5);
    v.multiplyScalar(1 + 0.16 * n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  return applySphericalNormals(geo, 0, upBias);
}

// Dense 3D multi-lobe organic bush mound
function make3DBushGeometry() {
  const parts = [];
  const lobes = [
    [0, 0.42, 0, 0.72, 0.52, 0.72, 11],
    [-0.45, 0.3, 0.25, 0.52, 0.4, 0.5, 23],
    [0.44, 0.32, -0.22, 0.54, 0.42, 0.52, 37],
    [0.1, 0.3, 0.45, 0.48, 0.38, 0.48, 51],
    [-0.2, 0.34, -0.42, 0.5, 0.4, 0.46, 67],
  ];
  for (const [x, y, z, sx, sy, sz, seed] of lobes) {
    const g = makeFoliagePuffGeometry(1, 1, seed, 0.3);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return applySphericalNormals(merged, 0.35, 0.35);
}

// Multi-branched 3D broadleaf shade tree trunk
function makeBranchedTrunkGeometry() {
  const parts = [];
  const main = new THREE.CylinderGeometry(0.18, 0.34, 3.2, 7, 1);
  main.translate(0, 1.6, 0);
  parts.push(main);

  const limbs = [
    { rx: 0.45, ry: 0.3, rz: 0.35, h: 2.3 },
    { rx: -0.4, ry: 2.1, rz: -0.3, h: 2.2 },
    { rx: 0.3, ry: 4.2, rz: -0.45, h: 2.1 },
    { rx: -0.35, ry: 5.1, rz: 0.4, h: 2.0 },
  ];
  for (const l of limbs) {
    const b = new THREE.CylinderGeometry(0.08, 0.16, l.h, 6, 1);
    b.translate(0, l.h * 0.5, 0);
    b.rotateX(l.rx);
    b.rotateZ(l.rz);
    b.rotateY(l.ry);
    b.translate(0, 2.8, 0);
    parts.push(b);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

// Sculpted 3D broadleaf shade tree crown (10 overlapping bumpy puffs with spherical normals)
function make3DShadeCrownGeometry() {
  const parts = [];
  const puffs = [
    [0, 1.1, 0, 1.65, 1.15, 1.65, 1],
    [-1.2, 0.75, 0.65, 1.25, 0.95, 1.25, 2],
    [1.25, 0.8, -0.55, 1.3, 0.95, 1.25, 3],
    [0.5, 0.85, 1.15, 1.2, 0.9, 1.2, 4],
    [-0.7, 0.9, -1.15, 1.25, 0.92, 1.2, 5],
    [0.85, 1.45, 0.5, 1.1, 0.85, 1.1, 6],
    [-0.85, 1.4, -0.45, 1.15, 0.85, 1.1, 7],
    [0.0, 1.75, 0.0, 1.05, 0.8, 1.05, 8],
    [-1.45, 0.55, -0.4, 0.95, 0.78, 0.95, 9],
    [1.4, 0.6, 0.65, 1.0, 0.8, 1.0, 10],
  ];
  for (const [x, y, z, sx, sy, sz, seed] of puffs) {
    const g = makeFoliagePuffGeometry(1, 1, seed * 13, 0.35);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return applySphericalNormals(merged, 1.0, 0.35);
}

// Genuine 3D arched coconut palm frond (curved spine + V-angled drooping leaflet ribbons)
function make3DPalmFrondGeometry(length = 3.25, droop = 1.45) {
  const segs = 10;
  const pos = [];
  const uvs = [];
  const idx = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = t * length;
    const spineY = Math.sin(t * Math.PI * 0.72) * 0.46 - t * t * droop;
    const halfW = Math.sin(Math.pow(t, 0.55) * Math.PI) * 0.54 + 0.025;
    // V-angled droop + subtle twist along the rib
    const vDrop = 0.22 * Math.sin(t * Math.PI * 0.85) + 0.06;

    // Left leaflet tip, midrib spine, right leaflet tip
    pos.push(-halfW, spineY - vDrop, z);
    pos.push(0, spineY, z);
    pos.push(halfW, spineY - vDrop, z);

    uvs.push(0, 1 - t, 0.5, 1 - t, 1, 1 - t);

    if (i < segs) {
      const r0 = i * 3;
      const r1 = (i + 1) * 3;
      idx.push(r0, r0 + 1, r1, r0 + 1, r1 + 1, r1);
      idx.push(r0 + 1, r0 + 2, r1 + 1, r0 + 2, r1 + 2, r1 + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function make3DPalmCrownGeometry() {
  const parts = [];
  const tiers = [
    { count: 6, pitch: -0.34, len: 2.7, droop: 1.05, yawOff: 0 },
    { count: 7, pitch: -0.04, len: 3.25, droop: 1.42, yawOff: 0.28 },
    { count: 5, pitch: 0.24, len: 3.05, droop: 1.65, yawOff: 0.52 },
  ];
  for (const tier of tiers) {
    for (let i = 0; i < tier.count; i++) {
      const f = make3DPalmFrondGeometry(tier.len, tier.droop);
      f.rotateX(tier.pitch);
      f.rotateY((i / tier.count) * Math.PI * 2 + tier.yawOff);
      parts.push(f);
    }
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function makeCoconutClusterGeometry() {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const c = new THREE.IcosahedronGeometry(0.14, 1);
    c.scale(1, 1.18, 1);
    c.translate(Math.cos(a) * 0.2, -0.18, Math.sin(a) * 0.2);
    parts.push(c);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function makePalmTrunkGeometry() {
  const segsY = 14;
  const height = 9.2;
  const geo = new THREE.CylinderGeometry(0.11, 0.24, height, 7, segsY, false);
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = y / height;
    const bendX = 1.45 * t * t;
    const ring = 1.0 - 0.06 * Math.pow(Math.sin(y * 9.5), 2);
    pos.setXYZ(i, x * ring + bendX, y, z * ring);
  }
  geo.computeVertexNormals();
  return geo;
}

// Fuller Miramar Casuarina trunk & tiered 3D wispy pine-bough crown
function makeCasuarinaTrunkGeometry() {
  const height = 11.4;
  const g = new THREE.CylinderGeometry(0.08, 0.2, height, 7, 10, false);
  g.translate(0, height * 0.5, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = y / height;
    pos.setXYZ(i, x + Math.sin(t * 3.8) * 0.35 + t * 0.4, y, z + Math.cos(t * 2.9) * 0.25);
  }
  g.computeVertexNormals();
  return g;
}

function make3DCasuarinaCrownGeometry() {
  const parts = [];
  // Tiered conical/feathered 3D pine-bough clusters along the upper trunk
  const tiers = [
    [0.0, 5.4, 0.0, 1.5, 1.25, 1.5, 1],
    [-0.7, 6.2, 0.5, 1.25, 1.15, 1.25, 2],
    [0.75, 6.5, -0.45, 1.3, 1.2, 1.3, 3],
    [0.15, 7.6, 0.3, 1.25, 1.45, 1.25, 4],
    [-0.45, 8.5, -0.3, 1.05, 1.3, 1.05, 5],
    [0.35, 9.6, 0.15, 0.9, 1.35, 0.9, 6],
    [0.2, 10.8, 0.0, 0.65, 1.15, 0.65, 7],
  ];
  for (const [x, y, z, sx, sy, sz, seed] of tiers) {
    const g = makeFoliagePuffGeometry(1, 1, seed * 19, 0.35);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return applySphericalNormals(merged, 7.6, 0.35);
}

// Weathered Goan wood plank texture with subtle faded coastal blue & ochre gunwale stripes
export function makeWeatheredWoodTexture() {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRand(733);

  ctx.fillStyle = '#6c4d35';
  ctx.fillRect(0, 0, w, h);

  // Plank seams & sun-bleached wood grain
  const planks = 8;
  const ph = h / planks;
  for (let p = 0; p < planks; p++) {
    const shade = 92 + Math.floor((rand() - 0.5) * 24);
    ctx.fillStyle = `rgb(${shade + 16}, ${shade - 4}, ${shade - 22})`;
    ctx.fillRect(0, p * ph + 1, w, ph - 2);
    ctx.fillStyle = 'rgba(28, 18, 10, 0.48)';
    ctx.fillRect(0, p * ph, w, 2);
  }
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(230,215,190,0.08)' : 'rgba(30,18,10,0.12)';
    ctx.fillRect(rand() * w, rand() * h, 24 + rand() * 55, 1.5);
  }
  // Faded Goan coastal blue & ochre accent stripes along top gunwale band
  ctx.fillStyle = 'rgba(42, 104, 146, 0.72)';
  ctx.fillRect(0, 8, w, 18);
  ctx.fillStyle = 'rgba(212, 152, 54, 0.72)';
  ctx.fillRect(0, 28, w, 9);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Smoothly lofted curved 4.8m Goan Rampon/Hodi canoe hull (hollow interior + upturned prows)
export function makeSculptedCanoeHullGeometry() {
  const stations = 24;
  const halfLen = 2.4;
  const profilePts = 11; // port gunwale -> keel -> starboard gunwale
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= stations; i++) {
    const u = i / stations; // 0..1
    const z = (u - 0.5) * 2 * halfLen;
    // Tapered beam & upturned sheer line toward bow/stern
    const beamEnv = Math.sin(Math.pow(u, 0.85) * Math.PI);
    const halfW = 0.56 * Math.pow(beamEnv, 0.72) + 0.025;
    const sheerLift = 0.28 * Math.pow(Math.abs(u - 0.5) * 2, 2.4);
    const keelLift = 0.22 * Math.pow(Math.abs(u - 0.5) * 2, 2.8);
    const depth = 0.44 * (0.45 + 0.55 * beamEnv);

    for (let j = 0; j < profilePts; j++) {
      const v = j / (profilePts - 1); // 0..1 across hull section
      const ang = (v - 0.5) * Math.PI; // -pi/2 .. +pi/2
      const x = Math.sin(ang) * halfW;
      const y = (1 - Math.cos(ang)) * depth + keelLift + (1 - Math.cos(ang)) * (sheerLift - keelLift);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < profilePts - 1; j++) {
      const a = i * profilePts + j;
      const b = a + 1;
      const c = (i + 1) * profilePts + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeBeachedGoanCanoe(patchProp) {
  const canoe = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    map: makeWeatheredWoodTexture(),
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x543b28, roughness: 0.88 });
  const paddleMat = new THREE.MeshStandardMaterial({ color: 0x7a5739, roughness: 0.8 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa68e6a, roughness: 0.95 });
  [hullMat, trimMat, paddleMat, ropeMat].forEach(patchProp);

  // Sculpted lofted hull
  const hull = new THREE.Mesh(makeSculptedCanoeHullGeometry(), hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  canoe.add(hull);

  // 6 curved inner wooden ribs & 3 rowing thwarts (benches)
  for (let r = -1.35; r <= 1.35; r += 0.54) {
    const t = (r + 2.4) / 4.8;
    const beam = 0.52 * Math.sin(t * Math.PI);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(beam * 0.9, 0.022, 6, 12, Math.PI), trimMat);
    rib.rotation.z = Math.PI;
    rib.position.set(0, 0.34, r);
    canoe.add(rib);
  }
  for (const bz of [-0.95, 0, 0.95]) {
    const bw = bz === 0 ? 1.02 : 0.84;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.04, 0.22), trimMat);
    bench.position.set(0, 0.38, bz);
    bench.castShadow = true;
    canoe.add(bench);
  }

  // Two tapered wooden paddles resting diagonally inside the hull
  for (let p = 0; p < 2; p++) {
    const paddle = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.55, 6), paddleMat);
    shaft.rotation.x = Math.PI / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.45), paddleMat);
    blade.position.z = 0.85;
    paddle.add(shaft, blade);
    paddle.position.set(p === 0 ? -0.14 : 0.16, 0.24, p === 0 ? -0.15 : 0.25);
    paddle.rotation.set(0.08, p === 0 ? 0.24 : -0.18, 0.12);
    canoe.add(paddle);
  }

  // Neatly coiled weathered hemp rope resting beside the bow on the sand
  for (let c = 0; c < 3; c++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18 - c * 0.025, 0.022, 6, 16), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0.48, 0.05 + c * 0.032, -2.15);
    canoe.add(coil);
  }

  return canoe;
}

function makeCoastalWasteBin(patchProp) {
  const bin = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x222629, roughness: 0.8 });
  const badgeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 });
  [woodMat, darkMat, badgeMat].forEach(patchProp);

  // Inner liner
  const liner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.82, 0.46), darkMat);
  liner.position.y = 0.41;
  liner.castShadow = true;
  bin.add(liner);

  // Vertical timber slats around all 4 sides
  const slatGeo = new THREE.BoxGeometry(0.07, 0.84, 0.025);
  for (let i = -2; i <= 2; i++) {
    const off = i * 0.095;
    const f = new THREE.Mesh(slatGeo, woodMat); f.position.set(off, 0.42, 0.25);
    const b = new THREE.Mesh(slatGeo, woodMat); b.position.set(off, 0.42, -0.25);
    const l = new THREE.Mesh(slatGeo, woodMat); l.rotation.y = Math.PI / 2; l.position.set(-0.25, 0.42, off);
    const r = new THREE.Mesh(slatGeo, woodMat); r.rotation.y = Math.PI / 2; r.position.set(0.25, 0.42, off);
    bin.add(f, b, l, r);
  }

  // Rim & subtle clean-beach icon badge
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.56), woodMat);
  rim.position.y = 0.86;
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12), badgeMat);
  badge.position.set(0, 0.56, 0.268);
  bin.add(rim, badge);

  return bin;
}

// --- Vessels ------------------------------------------------------------------

function makeGoanCanoe(patchProp, stripeColor = 0x2c689c) {
  const boat = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3121, roughness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.72 });
  patchProp(woodMat);
  patchProp(stripeMat);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 6.2), woodMat);
  hull.position.y = 0.15;
  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.1, 4), woodMat);
  prow.rotation.x = -Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.scale.set(0.95, 1.0, 0.48);
  prow.position.set(0, 0.25, -4.0);

  const stern = prow.clone();
  stern.rotation.x = Math.PI / 2;
  stern.position.set(0, 0.22, 3.8);

  const band = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 6.22), stripeMat);
  band.position.y = 0.38;

  boat.add(hull, prow, stern, band);
  return boat;
}

function makeGoanTrawler(patchProp, scale = 1, hullHex = 0x28435a, trimHex = 0xc9653b) {
  const boat = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.72 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.82 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x162028, roughness: 0.25 });
  [hullMat, trimMat, cabinMat, glassMat].forEach(patchProp);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 8.8), hullMat);
  hull.position.y = 0.32;

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.42, 3.0, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(0.95, 1.0, 0.58);
  bow.position.set(0, 0.45, -5.6);

  const gunwale = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.18, 8.84), trimMat);
  gunwale.position.y = 0.86;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.55, 2.4), cabinMat);
  cabin.position.set(0, 1.62, -0.6);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.79, 0.42, 1.9), glassMat);
  win.position.set(0, 1.95, -0.75);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 2.6), trimMat);
  roof.position.set(0, 2.42, -0.6);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.2, 6), cabinMat);
  mast.position.set(0, 3.0, 1.1);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 3.4, 5), cabinMat);
  boom.rotation.x = 0.55;
  boom.position.set(0, 3.1, 2.2);

  boat.add(hull, bow, gunwale, cabin, win, roof, mast, boom);
  boat.scale.setScalar(scale);
  return boat;
}

// --- Distant Headlands (Aguada & Reis Magos / Betim) --------------------------

function makeHillTerrainTexture() {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRand(919);

  // Rich dark-green Goan forest canopy base
  ctx.fillStyle = '#1b2e17';
  ctx.fillRect(0, 0, w, h);

  // Subtle darker coastal scrub along lower shoreline skirt
  const scrub = ctx.createLinearGradient(0, h * 0.74, 0, h);
  scrub.addColorStop(0, 'rgba(36, 54, 24, 0)');
  scrub.addColorStop(1, 'rgba(42, 60, 28, 0.55)');
  ctx.fillStyle = scrub;
  ctx.fillRect(0, h * 0.74, w, h * 0.26);

  // Dense dark canopy mottling
  for (let i = 0; i < 1400; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 3 + rand() * 10;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(36, 59, 30, 0.36)' : 'rgba(16, 28, 14, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Winding grey-ochre coastal road curving along the hillside
  ctx.strokeStyle = 'rgba(132, 122, 102, 0.72)';
  ctx.lineWidth = 4.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.68);
  ctx.bezierCurveTo(w * 0.25, h * 0.54, w * 0.55, h * 0.72, w * 0.78, h * 0.56);
  ctx.quadraticCurveTo(w * 0.9, h * 0.48, w, h * 0.58);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Exact local ridge elevation for Aguada Headland (shared by terrain & grounded structures)
function aguadaLocalY(lx, lz) {
  const nx = lx / 1200;
  const nz = lz / 425;
  const env = Math.max(0, 1 - nx * nx) * Math.max(0, 1 - nz * nz);
  return 92 * env * (0.64 + 0.36 * Math.sin(lx * 0.0048) * Math.cos(lz * 0.0072)) - 6.0;
}

function makeAguadaCoastline(patchProp, hillTex) {
  const coast = new THREE.Group();
  coast.position.set(MIRAMAR.aguada.x, 0, MIRAMAR.aguada.z);
  coast.rotation.y = 0.36;

  // Scaled ~3.2x larger (2400 x 850) and pushed ~3.5x offshore (~1870m from origin)
  const geo = new THREE.PlaneGeometry(2400, 850, 64, 24);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, aguadaLocalY(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();

  const hillMat = new THREE.MeshStandardMaterial({ map: hillTex, roughness: 0.96 });
  const fortMat = new THREE.MeshStandardMaterial({ color: 0x453125, roughness: 0.92 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe3ded4, roughness: 0.8 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xffc66e,
    emissiveIntensity: 2.2,
  });
  [hillMat, fortMat, whiteMat].forEach(patchProp);

  const hill = new THREE.Mesh(geo, hillMat);
  coast.add(hill);

  // Aguada Fort rampart wall firmly anchored into headland slope
  const rampX = -420, rampZ = 165;
  const rampY = aguadaLocalY(rampX, rampZ);
  const rampart = new THREE.Mesh(new THREE.BoxGeometry(190, 24, 24), fortMat);
  rampart.position.set(rampX, rampY + 4.0, rampZ);
  coast.add(rampart);

  // Hillside chapel grounded into slope
  const chapX = 140, chapZ = 55;
  const chapY = aguadaLocalY(chapX, chapZ);
  const chapelBody = new THREE.Mesh(new THREE.BoxGeometry(20, 24, 24), whiteMat);
  chapelBody.position.set(chapX, chapY + 6.0, chapZ);
  const chapelSpire = new THREE.Mesh(new THREE.ConeGeometry(7, 18, 4), whiteMat);
  chapelSpire.position.set(chapX, chapY + 27.0, chapZ);
  coast.add(chapelBody, chapelSpire);

  // Aguada Lighthouse: foundation embedded 16m deep into the exact ridge surface
  const lhX = -320, lhZ = 30;
  const lhGroundY = aguadaLocalY(lhX, lhZ);
  const towerH = 62;
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 12.5, towerH, 12), whiteMat);
  // Base extends 16m below lhGroundY so zero gap is visible from any angle
  lhBase.position.set(lhX, lhGroundY + towerH * 0.5 - 16, lhZ);
  const lhBeacon = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 8.0, 10), beaconMat);
  lhBeacon.position.set(lhX, lhGroundY + towerH - 12, lhZ);
  coast.add(lhBase, lhBeacon);

  return coast;
}

// Reis Magos & Betim Hillside across the Mandovi channel (lowered ~48% peak height)
function reisMagosLocalY(lx, lz) {
  const nx = lx / 580;
  const nz = lz / 210;
  const env = Math.max(0, 1 - nx * nx) * Math.max(0, 1 - nz * nz);
  return 29 * env * (0.68 + 0.32 * Math.sin(lx * 0.011 + 1.2) * Math.cos(lz * 0.014)) - 2.2;
}

function makeReisMagosCoastline(patchProp, hillTex) {
  const coast = new THREE.Group();
  coast.position.set(MIRAMAR.reisMagos.x, 0, MIRAMAR.reisMagos.z);
  coast.rotation.y = -0.45;

  const geo = new THREE.PlaneGeometry(1160, 420, 56, 20);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, reisMagosLocalY(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();

  const hillMat = new THREE.MeshStandardMaterial({ map: hillTex, roughness: 0.96 });
  const lateriteMat = new THREE.MeshStandardMaterial({ color: 0x5c3726, roughness: 0.92 });
  const churchMat = new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x994228, roughness: 0.84 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.9 });
  [hillMat, lateriteMat, churchMat, roofMat, woodMat].forEach(patchProp);

  coast.add(new THREE.Mesh(geo, hillMat));

  // Reis Magos Fort: stepped laterite bastion walls anchored on lowered slope
  const fX = -110, fZ = -95;
  const fY = reisMagosLocalY(fX, fZ);
  const lowerBastion = new THREE.Mesh(new THREE.BoxGeometry(88, 12, 22), lateriteMat);
  lowerBastion.position.set(fX, fY + 1, fZ);
  const upperBastion = new THREE.Mesh(new THREE.BoxGeometry(58, 11, 18), lateriteMat);
  upperBastion.position.set(fX + 10, fY + 6, fZ + 16);
  coast.add(lowerBastion, upperBastion);

  // Reis Magos Church: gleaming whitewashed Goan church facade beside/above fort
  const cX = -45, cZ = -58;
  const cY = reisMagosLocalY(cX, cZ);
  const nave = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 28), churchMat);
  nave.position.set(cX, cY + 2, cZ);
  const facade = new THREE.Mesh(new THREE.BoxGeometry(22, 19, 6), churchMat);
  facade.position.set(cX, cY + 4.5, cZ - 12);
  const belfry = new THREE.Mesh(new THREE.BoxGeometry(8, 7, 5), churchMat);
  belfry.position.set(cX, cY + 16, cZ - 12);
  coast.add(nave, facade, belfry);

  // Small Betim waterfront jetty/pier near base
  const jetty = new THREE.Mesh(new THREE.BoxGeometry(5, 1.4, 34), woodMat);
  jetty.position.set(85, 0.9, -148);
  coast.add(jetty);

  // 30 clustered small Goan houses along Betim waterfront & hillside road
  const rand = makeRand(412);
  const houseCount = 30;
  const houseWalls = new THREE.InstancedMesh(new THREE.BoxGeometry(8.5, 5.2, 8.5), churchMat, houseCount);
  const houseRoofs = new THREE.InstancedMesh(new THREE.ConeGeometry(6.8, 4.0, 4), roofMat, houseCount);
  const m4 = new THREE.Matrix4();
  const qt = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  const wallTones = [0xf2ece0, 0xe8d8b8, 0xe5b87b, 0xede6da];

  for (let i = 0; i < houseCount; i++) {
    const waterfront = i < 14;
    const hx = waterfront ? (20 + rand() * 340) : (-290 + rand() * 620);
    const hz = waterfront ? (-135 + rand() * 45) : (-105 + rand() * 145);
    const hy = Math.max(0.5, reisMagosLocalY(hx, hz));
    eu.set(0, rand() * Math.PI, 0);
    sc.set(0.75 + rand() * 0.45, 0.85 + rand() * 0.25, 0.75 + rand() * 0.45);
    m4.compose(new THREE.Vector3(hx, hy + 1.2, hz), qt.setFromEuler(eu), sc);
    houseWalls.setMatrixAt(i, m4);
    col.setHex(wallTones[i % wallTones.length]);
    houseWalls.setColorAt(i, col);

    eu.set(0, Math.PI / 4 + eu.y, 0);
    m4.compose(new THREE.Vector3(hx, hy + 5.2, hz), qt.setFromEuler(eu), sc);
    houseRoofs.setMatrixAt(i, m4);
  }
  houseWalls.instanceMatrix.needsUpdate = true;
  if (houseWalls.instanceColor) houseWalls.instanceColor.needsUpdate = true;
  houseRoofs.instanceMatrix.needsUpdate = true;
  coast.add(houseWalls, houseRoofs);

  return coast;
}

// Single static InstancedMesh (~800 low-profile dark Goan canopy tufts) covering both hills
function makeDistantHillForests(patchProp, aguadaGroup, reisGroup) {
  const rand = makeRand(951);
  const count = 800;
  const geo = makeFoliagePuffGeometry(1, 1, 7, 0.45);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 });
  patchProp(mat);

  const forest = new THREE.InstancedMesh(geo, mat, count);
  forest.castShadow = false;
  forest.receiveShadow = false;

  const m4 = new THREE.Matrix4();
  const qt = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const sc = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const col = new THREE.Color();
  const forestPalette = [0x1c3018, 0x243b1e, 0x2e4524, 0x182915];
  const coconutPalette = [0x293f1f, 0x23381b, 0x314723];

  aguadaGroup.updateMatrixWorld(true);
  reisGroup.updateMatrixWorld(true);

  for (let i = 0; i < count; i++) {
    const isReis = i < 420;
    if (isReis) {
      const lx = (rand() - 0.5) * 1020;
      const lz = (rand() - 0.5) * 340;
      const ly = reisMagosLocalY(lx, lz);
      if (ly < 0.2) {
        sc.set(0, 0, 0);
        m4.compose(pos.set(0, -50, 0), qt, sc);
        forest.setMatrixAt(i, m4);
        continue;
      }
      pos.set(lx, ly + 0.65, lz).applyMatrix4(reisGroup.matrixWorld);
      const isPalm = ly < 7.5;
      // ~70% smaller & flattened canopy tufts so hills look like dense Goan forest
      const s = isPalm ? (1.5 + rand() * 1.4) : (2.1 + rand() * 2.1);
      sc.set(s * (0.9 + rand() * 0.4), s * (0.36 + rand() * 0.18), s * (0.9 + rand() * 0.4));
      col.setHex(isPalm
        ? coconutPalette[Math.floor(rand() * coconutPalette.length)]
        : forestPalette[Math.floor(rand() * forestPalette.length)]);
    } else {
      const lx = (rand() - 0.5) * 2060;
      const lz = (rand() - 0.5) * 680;
      const ly = aguadaLocalY(lx, lz);
      if (ly < 0.5) {
        sc.set(0, 0, 0);
        m4.compose(pos.set(0, -50, 0), qt, sc);
        forest.setMatrixAt(i, m4);
        continue;
      }
      pos.set(lx, ly + 1.3, lz).applyMatrix4(aguadaGroup.matrixWorld);
      const isPalm = ly < 18.0;
      const s = isPalm ? (3.4 + rand() * 2.6) : (4.8 + rand() * 4.4);
      sc.set(s * (0.9 + rand() * 0.4), s * (0.38 + rand() * 0.18), s * (0.9 + rand() * 0.4));
      col.setHex(isPalm
        ? coconutPalette[Math.floor(rand() * coconutPalette.length)]
        : forestPalette[Math.floor(rand() * forestPalette.length)]);
    }
    eu.set(0, rand() * Math.PI * 2, 0);
    m4.compose(pos, qt.setFromEuler(eu), sc);
    forest.setMatrixAt(i, m4);
    forest.setColorAt(i, col);
  }
  forest.instanceMatrix.needsUpdate = true;
  if (forest.instanceColor) forest.instanceColor.needsUpdate = true;
  forest.computeBoundingSphere();
  return forest;
}

// Authentic Goan Coastal Birds: Brahminy Kites (soaring) & Coastal Gulls (soaring + boulder-perched)
function makeCoastalBirdMesh(patchProp, isKite = false) {
  const bird = new THREE.Group();
  const bodyColor = isKite ? 0xf5f2eb : 0xf2f0eb;
  const wingColor = isKite ? 0x7a3b1e : 0x8c96a0;
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.75 });
  const wingMat = new THREE.MeshStandardMaterial({ color: wingColor, roughness: 0.78, side: THREE.DoubleSide });
  patchProp(bodyMat);
  patchProp(wingMat);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 5), bodyMat);
  body.scale.set(0.85, 0.75, 1.8);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 5), bodyMat);
  head.position.set(0, 0.06, -0.22);

  const wingGeoL = new THREE.PlaneGeometry(0.62, 0.22);
  wingGeoL.translate(-0.31, 0, 0);
  const wingL = new THREE.Mesh(wingGeoL, wingMat);
  wingL.position.set(-0.06, 0.04, -0.02);

  const wingGeoR = new THREE.PlaneGeometry(0.62, 0.22);
  wingGeoR.translate(0.31, 0, 0);
  const wingR = new THREE.Mesh(wingGeoR, wingMat);
  wingR.position.set(0.06, 0.04, -0.02);

  bird.add(body, head, wingL, wingR);
  return { bird, head, wingL, wingR };
}

// Distant high-altitude commercial airplane flyby with strobes & contrail
function makeDistantAirplane(patchProp) {
  const plane = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.45 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xcbd4dc, roughness: 0.5 });
  const contrailMat = new THREE.MeshBasicMaterial({
    color: 0xfff5e8,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const redStrobeMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const greenStrobeMat = new THREE.MeshBasicMaterial({ color: 0x34c759 });
  patchProp(bodyMat);
  patchProp(wingMat);

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 16, 8), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(17, 0.22, 2.4), wingMat);
  wing.position.set(0, 0, -0.5);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 2.0), wingMat);
  tail.position.set(0, 1.6, 6.8);

  const redStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), redStrobeMat);
  redStrobe.position.set(-8.5, 0.1, -0.5);
  const greenStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), greenStrobeMat);
  greenStrobe.position.set(8.5, 0.1, -0.5);

  const contrail = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 160), contrailMat);
  contrail.rotation.x = -Math.PI / 2;
  contrail.position.set(0, 0, 88);

  plane.add(fuselage, wing, tail, redStrobe, greenStrobe, contrail);
  return { plane, redStrobe, greenStrobe };
}

// --- Beach Loungers & Striped Umbrellas --------------------------------------

function makeBeachLounger(patchProp) {
  const chair = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.85 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0xf2eadc, roughness: 0.85 });
  patchProp(woodMat);
  patchProp(canvasMat);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 1.9), woodMat);
  frame.position.y = 0.28;
  frame.castShadow = true;
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 1.3), canvasMat);
  cushion.position.set(0, 0.35, 0.25);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), canvasMat);
  back.position.set(0, 0.56, -0.62);
  back.rotation.x = 0.58;
  back.castShadow = true;

  chair.add(frame, cushion, back);
  return chair;
}

function makeBeachUmbrella(patchProp, stripeHex = 0xc95b3c) {
  const umb = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x704c2e, roughness: 0.8 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.85, side: THREE.DoubleSide });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.85, side: THREE.DoubleSide });
  [poleMat, canopyMat, trimMat].forEach(patchProp);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.4, 8), poleMat);
  pole.position.y = 1.2;
  pole.castShadow = true;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.45, 8, 1, true), canopyMat);
  canopy.position.y = 2.25;
  canopy.castShadow = true;
  const valance = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.14, 8, 1, true), trimMat);
  valance.position.y = 1.98;

  umb.add(pole, canopy, valance);
  umb.rotation.z = 0.14;
  return umb;
}

// --- Main Environment Builder -------------------------------------------------

function makeDistantHorizonVessel(patchProp, { kind = 'barge', scale = 1.0 } = {}) {
  const vessel = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: kind === 'barge' ? 0x222931 : 0x253646,
    roughness: 0.85,
    metalness: 0.15,
  });
  patchProp(hullMat);
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x763128,
    roughness: 0.88,
  });
  patchProp(bootMat);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x3b4148,
    roughness: 0.9,
  });
  patchProp(deckMat);
  const cargoMat = new THREE.MeshStandardMaterial({
    color: 0x4f453c,
    roughness: 0.95,
  });
  patchProp(cargoMat);
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xe3ddd1,
    roughness: 0.72,
  });
  patchProp(bridgeMat);
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x18222b,
    roughness: 0.35,
    metalness: 0.2,
  });
  patchProp(winMat);
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xeaf2f6,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  patchProp(wakeMat);

  const len = kind === 'barge' ? 48 : 42;
  const beam = kind === 'barge' ? 9.5 : 8.2;
  const hullH = kind === 'barge' ? 3.4 : 3.8;

  // Main hull + tapered bow
  const hull = new THREE.Mesh(new THREE.BoxGeometry(beam, hullH, len * 0.78), hullMat);
  hull.position.set(0, hullH * 0.35, -len * 0.06);
  vessel.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(beam * 0.52, len * 0.26, 4), hullMat);
  bow.rotation.x = Math.PI * 0.5;
  bow.rotation.y = Math.PI * 0.25;
  bow.scale.set(1.0, 1.0, hullH / (beam * 0.74));
  bow.position.set(0, hullH * 0.38, len * 0.43);
  vessel.add(bow);

  // Rust-red waterline band
  const boot = new THREE.Mesh(new THREE.BoxGeometry(beam + 0.16, 1.1, len * 0.79), bootMat);
  boot.position.set(0, 0.35, -len * 0.06);
  vessel.add(boot);

  if (kind === 'barge') {
    // Low cargo hold & ore mound
    const coaming = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.76, 1.2, len * 0.52), deckMat);
    coaming.position.set(0, hullH * 0.85, len * 0.04);
    vessel.add(coaming);

    const cargo = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.68, 1.4, len * 0.46), cargoMat);
    cargo.position.set(0, hullH * 0.98, len * 0.04);
    vessel.add(cargo);

    // Rear multi-tier bridge
    const bridge1 = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.78, 3.2, 7.5), bridgeMat);
    bridge1.position.set(0, hullH * 0.85 + 1.5, -len * 0.34);
    vessel.add(bridge1);

    const bridge2 = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.64, 2.2, 5.2), bridgeMat);
    bridge2.position.set(0, hullH * 0.85 + 4.1, -len * 0.34);
    vessel.add(bridge2);

    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.66, 0.75, 4.6), winMat);
    winStrip.position.set(0, hullH * 0.85 + 4.3, -len * 0.33);
    vessel.add(winStrip);

    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 3.2, 8), bootMat);
    funnel.position.set(0, hullH * 0.85 + 5.8, -len * 0.38);
    vessel.add(funnel);
  } else {
    // Offshore ship / large trawler superstructure
    const super1 = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.72, 3.0, 9.5), bridgeMat);
    super1.position.set(0, hullH * 0.85 + 1.4, -len * 0.14);
    vessel.add(super1);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.6, 2.1, 5.4), bridgeMat);
    bridge.position.set(0, hullH * 0.85 + 3.8, -len * 0.12);
    vessel.add(bridge);

    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.62, 0.7, 5.0), winMat);
    winStrip.position.set(0, hullH * 0.85 + 4.0, -len * 0.11);
    vessel.add(winStrip);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 7.5, 6), bridgeMat);
    mast.position.set(0, hullH * 0.85 + 6.5, -len * 0.15);
    vessel.add(mast);

    const crane = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 11.0), deckMat);
    crane.position.set(0, hullH * 0.85 + 3.2, len * 0.15);
    crane.rotation.x = -0.25;
    vessel.add(crane);
  }

  // Faint trailing wake
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(beam * 0.72, len * 1.1), wakeMat);
  wake.rotation.x = -Math.PI * 0.5;
  wake.position.set(0, 0.08, -len * 0.98);
  vessel.add(wake);

  vessel.scale.setScalar(scale);
  vessel.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  return vessel;
}

function makeDolphinMesh(patchProp) {
  const dolphin = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x35414c,
    roughness: 0.35,
    metalness: 0.08,
  });
  patchProp(bodyMat);
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x8f9da8,
    roughness: 0.42,
    metalness: 0.05,
  });
  patchProp(bellyMat);

  // Sleek fusiform body oriented along +Z forward
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bodyMat);
  body.scale.set(0.78, 0.92, 3.6);
  dolphin.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), bellyMat);
  belly.scale.set(0.72, 0.65, 3.1);
  belly.position.set(0, -0.09, 0.08);
  dolphin.add(belly);

  // Tapered snout / rostrum
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 8), bodyMat);
  snout.rotation.x = Math.PI * 0.5;
  snout.position.set(0, -0.04, 1.28);
  dolphin.add(snout);

  // Curved dorsal fin
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 6), bodyMat);
  dorsal.scale.set(0.35, 1.0, 1.45);
  dorsal.rotation.x = -0.38;
  dorsal.position.set(0, 0.34, -0.08);
  dolphin.add(dorsal);

  // Side pectoral flippers
  for (const side of [-1, 1]) {
    const flipper = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 5), bodyMat);
    flipper.scale.set(0.3, 1.0, 0.85);
    flipper.rotation.z = side * 1.05;
    flipper.rotation.x = -0.35;
    flipper.position.set(side * 0.28, -0.14, 0.34);
    dolphin.add(flipper);
  }

  // Horizontal tail flukes
  const tailShaft = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.65, 8), bodyMat);
  tailShaft.rotation.x = -Math.PI * 0.5;
  tailShaft.position.set(0, -0.02, -1.25);
  dolphin.add(tailShaft);

  const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.26), bodyMat);
  fluke.position.set(0, -0.02, -1.52);
  dolphin.add(fluke);

  dolphin.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  return dolphin;
}

export function buildEnvironmentProps({ patchProp, reflectionLayer = 1 }) {
  const group = new THREE.Group();
  const rand = makeRand(909);
  const windUniform = { value: 0 };

  const attachWindSway = (mat, amp = 0.08) => {
    const orig = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, renderer) => {
      orig(shader, renderer);
      shader.uniforms.uWindTime = windUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float tip = clamp(length(position.xz) / 2.2 + max(position.y, 0.0) * 0.2, 0.0, 1.0);
          transformed.x += sin(uWindTime * 1.45 + position.z * 0.8 + position.y) * ${amp.toFixed(3)} * tip;
          transformed.y += cos(uWindTime * 1.15 + position.x * 0.9) * ${(amp * 0.55).toFixed(3)} * tip;`
        );
    };
    mat.customProgramCacheKey = () => `gelatin-prop-wind3d-${amp}`;
  };

  const m4 = new THREE.Matrix4();
  const qt = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x594333, roughness: 0.92 });
  patchProp(trunkMat);

  // --- 1. 3D Coconut Palms (Promenade garden, Resort setback & Left-side backdrop) ---
  const palmAnchors = [];
  for (let z = 44; z >= -98; z -= 6.5) {
    const x = -8.6 - rand() * 4.5;
    if (isClearOfResort(x, z, 3.8)) {
      palmAnchors.push({ x, y: miramarHeight(x, z) - 0.15, z, scale: 0.88 + rand() * 0.36, yaw: (rand() - 0.5) * 0.9 });
    }
    if (rand() > 0.25) {
      const x2 = x - 6.5 - rand() * 10.0;
      const z2 = z + (rand() - 0.5) * 4.5;
      if (isClearOfResort(x2, z2, 4.2)) {
        palmAnchors.push({ x: x2, y: miramarHeight(x2, z2) - 0.15, z: z2, scale: 0.85 + rand() * 0.45, yaw: (rand() - 0.5) * 1.4 });
      }
    }
  }

  const palmFrondMat = new THREE.MeshStandardMaterial({
    map: makeLeafyNoiseTexture('#446929', '#2b4718', '#688a3a'),
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  patchProp(palmFrondMat);
  attachWindSway(palmFrondMat, 0.1);

  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x4b331d, roughness: 0.85 });
  patchProp(coconutMat);

  const trunks = new THREE.InstancedMesh(makePalmTrunkGeometry(), trunkMat, palmAnchors.length);
  const crowns = new THREE.InstancedMesh(make3DPalmCrownGeometry(), palmFrondMat, palmAnchors.length);
  const coconuts = new THREE.InstancedMesh(makeCoconutClusterGeometry(), coconutMat, palmAnchors.length);
  trunks.castShadow = true;
  trunks.receiveShadow = true;
  crowns.castShadow = false;
  crowns.receiveShadow = true;

  palmAnchors.forEach((p, i) => {
    eu.set(0, p.yaw, 0);
    sc.setScalar(p.scale);
    m4.compose(new THREE.Vector3(p.x, p.y, p.z), qt.setFromEuler(eu), sc);
    trunks.setMatrixAt(i, m4);

    const tipOffset = new THREE.Vector3(1.45 * p.scale, 9.1 * p.scale, 0).applyEuler(eu);
    m4.compose(new THREE.Vector3(p.x + tipOffset.x, p.y + tipOffset.y, p.z + tipOffset.z), qt.setFromEuler(eu), sc);
    crowns.setMatrixAt(i, m4);
    coconuts.setMatrixAt(i, m4);
  });
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  coconuts.instanceMatrix.needsUpdate = true;
  group.add(trunks, crowns, coconuts);

  // --- 2. 3D Flowering Shrubs & Blossom Buds (Promenade planters & garden berm) ---
  const shrubSpots = [];
  for (const pz of [41, 31, 21, 11, 2]) {
    shrubSpots.push({ x: MIRAMAR.promenade.xLand + 0.42, y: MIRAMAR.promenade.deckY + 0.42, z: pz, s: 0.68 });
  }
  for (let z = 45; z >= -2; z -= 2.4) {
    shrubSpots.push({ x: -8.0 - rand() * 4.5, y: MIRAMAR.promenade.deckY - 0.15, z, s: 0.95 + rand() * 0.7 });
  }
  for (let z = -4; z >= -100; z -= 5.2) {
    shrubSpots.push({ x: -8.6 - rand() * 2.4, y: 3.45, z, s: 1.05 + rand() * 0.65 });
  }

  const shrubMat = new THREE.MeshStandardMaterial({
    map: makeLeafyNoiseTexture('#375a26', '#1e3614', '#527834'),
    roughness: 0.85,
  });
  patchProp(shrubMat);
  attachWindSway(shrubMat, 0.045);

  const shrubs = new THREE.InstancedMesh(make3DBushGeometry(), shrubMat, shrubSpots.length);
  shrubs.castShadow = false;
  shrubs.receiveShadow = true;

  // 3D blossom buds nestled on the outer surface of the bush mounds
  const budMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  patchProp(budMat);
  const budsPerBush = 8;
  const buds = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.085, 0), budMat, shrubSpots.length * budsPerBush);
  const bloomPalette = [0xd93878, 0xe8588f, 0xe04f3e, 0xf5e2a8, 0xf28c52];

  shrubSpots.forEach((b, i) => {
    eu.set(0, rand() * Math.PI * 2, 0);
    sc.set(b.s, b.s * (0.85 + rand() * 0.28), b.s);
    m4.compose(new THREE.Vector3(b.x, b.y, b.z), qt.setFromEuler(eu), sc);
    shrubs.setMatrixAt(i, m4);
    col.setHSL(0.25 + (rand() - 0.5) * 0.05, 0.45, 0.35 + rand() * 0.12);
    shrubs.setColorAt(i, col);

    for (let k = 0; k < budsPerBush; k++) {
      const a = rand() * Math.PI * 2;
      const r = (0.45 + rand() * 0.35) * b.s;
      const by = b.y + (0.4 + rand() * 0.45) * b.s;
      sc.setScalar(0.8 + rand() * 0.6);
      m4.compose(new THREE.Vector3(b.x + Math.cos(a) * r, by, b.z + Math.sin(a) * r), qt, sc);
      const bi = i * budsPerBush + k;
      buds.setMatrixAt(bi, m4);
      col.setHex(bloomPalette[Math.floor(rand() * bloomPalette.length)]);
      buds.setColorAt(bi, col);
    }
  });
  shrubs.instanceMatrix.needsUpdate = true;
  if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
  buds.instanceMatrix.needsUpdate = true;
  if (buds.instanceColor) buds.instanceColor.needsUpdate = true;
  group.add(shrubs, buds);

  // --- 3. 3D Broadleaf Shade Trees & Dense Left-Side Backdrop Wall ---
  const shadeSpots = [];
  // Promenade garden berm trees + dense rear backdrop blocking -X horizon
  for (let z = 44; z >= -2; z -= 7.5) {
    const x1 = -12.5 - rand() * 4.0;
    const x2 = -20.0 - rand() * 7.5;
    const z2 = z + (rand() - 0.5) * 4;
    if (isClearOfResort(x1, z, 4.2)) shadeSpots.push({ x: x1, z, s: 1.05 + rand() * 0.35 });
    if (isClearOfResort(x2, z2, 4.5)) shadeSpots.push({ x: x2, z: z2, s: 1.25 + rand() * 0.45 });
  }
  // Behind/around resort courtyard (strict clearance from roofs & walls)
  for (let z = -10; z >= -108; z -= 8.5) {
    const x1 = -12.5 - rand() * 2.5;
    const x2 = -44.0 - rand() * 6.0;
    const z2 = z + (rand() - 0.5) * 4;
    if (isClearOfResort(x1, z, 4.2)) shadeSpots.push({ x: x1, z, s: 1.05 + rand() * 0.3 });
    if (isClearOfResort(x2, z2, 4.5)) shadeSpots.push({ x: x2, z: z2, s: 1.35 + rand() * 0.45 });
  }

  const shadeCanopyMat = new THREE.MeshStandardMaterial({
    map: makeLeafyNoiseTexture('#3b5e27', '#203814', '#5d8239'),
    roughness: 0.82,
  });
  patchProp(shadeCanopyMat);
  attachWindSway(shadeCanopyMat, 0.06);

  const shadeTrunks = new THREE.InstancedMesh(makeBranchedTrunkGeometry(), trunkMat, shadeSpots.length);
  const shadeCrowns = new THREE.InstancedMesh(make3DShadeCrownGeometry(), shadeCanopyMat, shadeSpots.length);
  shadeTrunks.castShadow = true;
  shadeCrowns.castShadow = false;
  shadeCrowns.receiveShadow = true;

  shadeSpots.forEach((t, i) => {
    const gy = Math.max(2.3, miramarHeight(t.x, t.z));
    eu.set(0, rand() * Math.PI * 2, 0);
    sc.setScalar(t.s);
    m4.compose(new THREE.Vector3(t.x, gy - 0.1, t.z), qt.setFromEuler(eu), sc);
    shadeTrunks.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(t.x, gy + 3.0 * t.s, t.z), qt.setFromEuler(eu), sc);
    shadeCrowns.setMatrixAt(i, m4);
    col.setHSL(0.26 + (rand() - 0.5) * 0.04, 0.42, 0.38 + rand() * 0.14);
    shadeCrowns.setColorAt(i, col);
  });
  shadeTrunks.instanceMatrix.needsUpdate = true;
  shadeCrowns.instanceMatrix.needsUpdate = true;
  if (shadeCrowns.instanceColor) shadeCrowns.instanceColor.needsUpdate = true;
  group.add(shadeTrunks, shadeCrowns);

  // --- 4. Fuller 3D Miramar Casuarina Groves (Organic spacing, scale & lean) ---
  const casuarinaSpots = [];
  for (let z = -75; z >= -108; z -= 4.2) {
    casuarinaSpots.push({
      x: -8.3 - rand() * 5.8,
      z: z + (rand() - 0.5) * 1.8,
      s: 0.82 + rand() * 0.55,
      leanX: (rand() - 0.5) * 0.12,
      leanZ: (rand() - 0.5) * 0.12,
    });
  }
  for (let x = -8.5; x <= 17.5; x += 2.9) {
    casuarinaSpots.push({
      x: x + (rand() - 0.5) * 1.6,
      z: -107.5 - rand() * 11.0,
      s: 0.78 + rand() * 0.62,
      leanX: (rand() - 0.5) * 0.14,
      leanZ: (rand() - 0.5) * 0.14,
    });
  }

  const casMat = new THREE.MeshStandardMaterial({
    map: makeLeafyNoiseTexture('#445e39', '#2b3d24', '#5c784e'),
    roughness: 0.88,
  });
  patchProp(casMat);
  attachWindSway(casMat, 0.09);

  const casTrunks = new THREE.InstancedMesh(makeCasuarinaTrunkGeometry(), trunkMat, casuarinaSpots.length);
  const casCrowns = new THREE.InstancedMesh(make3DCasuarinaCrownGeometry(), casMat, casuarinaSpots.length);
  casTrunks.castShadow = true;
  casCrowns.castShadow = false;
  casCrowns.receiveShadow = true;

  casuarinaSpots.forEach((c, i) => {
    const gy = miramarHeight(c.x, c.z) - 0.15;
    eu.set(c.leanX, rand() * Math.PI * 2, c.leanZ);
    sc.setScalar(c.s);
    m4.compose(new THREE.Vector3(c.x, gy, c.z), qt.setFromEuler(eu), sc);
    casTrunks.setMatrixAt(i, m4);
    casCrowns.setMatrixAt(i, m4);
    col.setHSL(0.28 + (rand() - 0.5) * 0.03, 0.25, 0.42 + rand() * 0.1);
    casCrowns.setColorAt(i, col);
  });
  casTrunks.instanceMatrix.needsUpdate = true;
  casCrowns.instanceMatrix.needsUpdate = true;
  if (casCrowns.instanceColor) casCrowns.instanceColor.needsUpdate = true;
  group.add(casTrunks, casCrowns);

  // --- 5. Sandbar Projection Beach Loungers & Striped Umbrellas (Closer to water's edge) ---
  const sb = MIRAMAR.sandbar;
  const loungerSpots = [];
  for (const l of [
    { dx: 5.4, dz: -2.6, yaw: 1.42 },
    { dx: 6.1, dz: 0.1, yaw: 1.48 },
    { dx: 5.2, dz: 3.0, yaw: 1.36 },
  ]) {
    const chair = makeBeachLounger(patchProp);
    const lx = sb.x + l.dx, lz = sb.z + l.dz;
    const ly = miramarHeight(lx, lz) - 0.02;
    chair.position.set(lx, ly, lz);
    chair.rotation.y = l.yaw;
    group.add(chair);
    loungerSpots.push({ x: lx, y: ly + 0.55, z: lz, yaw: -Math.PI * 0.42 });
  }
  for (const u of [
    { dx: 4.7, dz: -1.3, color: 0xc95b3c },
    { dx: 5.5, dz: 1.8, color: 0x2a5478 },
  ]) {
    const umb = makeBeachUmbrella(patchProp, u.color);
    const ux = sb.x + u.dx, uz = sb.z + u.dz;
    umb.position.set(ux, miramarHeight(ux, uz) - 0.05, uz);
    group.add(umb);
  }

  // --- 5b. High-Craft Beached Goan Canoe & Wooden Coastal Waste Bin ---
  const cn = MIRAMAR.canoe;
  const beachedCanoe = makeBeachedGoanCanoe(patchProp);
  const canoeGroundY = miramarHeight(cn.x, cn.z);
  const slopeTilt = Math.atan2(
    miramarHeight(cn.x + 1.0, cn.z) - miramarHeight(cn.x - 1.0, cn.z),
    2.0,
  );
  beachedCanoe.scale.set(1.2, 1.4, 1.2); // 1.2x wider/longer, 1.4x taller
  beachedCanoe.position.set(cn.x, canoeGroundY - 0.08, cn.z);
  beachedCanoe.rotation.y = cn.yaw;
  beachedCanoe.rotation.z = -slopeTilt + 0.06; // settled naturally onto beach slope
  group.add(beachedCanoe);

  // 2 weathered bamboo/wooden fishing rods leaning naturally against the canoe's starboard side
  const rodWoodMat = new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.78 });
  const rodGripMat = new THREE.MeshStandardMaterial({ color: 0x3f2d20, roughness: 0.88 });
  const rodReelMat = new THREE.MeshStandardMaterial({ color: 0x9c8252, roughness: 0.45, metalness: 0.55 });
  patchProp(rodWoodMat);
  patchProp(rodGripMat);
  patchProp(rodReelMat);
  [
    { z: -0.35, tiltZ: 0.34, tiltX: 0.06 },
    { z: 0.25, tiltZ: 0.31, tiltX: -0.07 },
  ].forEach((cfg) => {
    const rod = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.022, 2.35, 7), rodWoodMat);
    shaft.position.y = 1.15;
    shaft.castShadow = false;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.36, 8), rodGripMat);
    grip.position.y = 0.22;
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 8), rodReelMat);
    reel.rotation.z = Math.PI * 0.5;
    reel.position.set(0.04, 0.42, 0);
    rod.add(shaft, grip, reel);
    rod.position.set(0.68, 0.04, cfg.z);
    rod.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    beachedCanoe.add(rod);
  });

  // Small, tasteful coastal wooden sign beside the canoe bow: fish icon + GO FISHING
  const signCanvas = makeCanvas(256, 128);
  const sctx = signCanvas.getContext('2d');
  sctx.fillStyle = '#3b291d';
  sctx.fillRect(0, 0, 256, 128);
  sctx.strokeStyle = '#5c412d';
  sctx.lineWidth = 8;
  sctx.strokeRect(6, 6, 244, 116);
  // Minimal fish icon
  sctx.fillStyle = '#f2e8d5';
  sctx.beginPath();
  sctx.ellipse(128, 42, 24, 11, 0, 0, Math.PI * 2);
  sctx.fill();
  sctx.beginPath();
  sctx.moveTo(150, 42);
  sctx.lineTo(168, 31);
  sctx.lineTo(168, 53);
  sctx.closePath();
  sctx.fill();
  sctx.fillStyle = '#3b291d';
  sctx.beginPath();
  sctx.arc(114, 40, 2.6, 0, Math.PI * 2);
  sctx.fill();
  // Crisp GO FISHING label
  sctx.fillStyle = '#f6efe2';
  sctx.font = 'bold 26px sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText('GO FISHING', 128, 86);

  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signBoardMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 });
  const signPostMat = new THREE.MeshStandardMaterial({ color: 0x453022, roughness: 0.9 });
  patchProp(signBoardMat);
  patchProp(signPostMat);

  const fishingSign = new THREE.Group();
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.86, 7), signPostMat);
  signPost.position.set(0, 0.43, -0.025);
  signPost.castShadow = false;
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.045), [
    signPostMat, signPostMat, signPostMat, signPostMat, signBoardMat, signBoardMat,
  ]);
  signBoard.position.set(0, 1.02, 0);
  signBoard.castShadow = false;
  fishingSign.add(signPost, signBoard);
  const signX = cn.x + 2.35;
  const signZ = cn.z - 1.55;
  fishingSign.position.set(signX, miramarHeight(signX, signZ) - 0.04, signZ);
  fishingSign.rotation.y = -0.58;
  group.add(fishingSign);

  const wb = MIRAMAR.wasteBin;
  const wasteBin = makeCoastalWasteBin(patchProp);
  wasteBin.position.set(wb.x, miramarHeight(wb.x, wb.z) - 0.02, wb.z);
  wasteBin.rotation.y = 0.35;
  group.add(wasteBin);

  // --- 6. Distant Headlands, Static Forests, Sky Birds & Airplane Flyby ---
  const hillTex = makeHillTerrainTexture();
  const aguada = makeAguadaCoastline(patchProp, hillTex);
  const reisMagos = makeReisMagosCoastline(patchProp, hillTex);
  const hillForests = makeDistantHillForests(patchProp, aguada, reisMagos);
  const { plane, redStrobe, greenStrobe } = makeDistantAirplane(patchProp);
  group.add(aguada, reisMagos, hillForests, plane);

  // 7 Soaring Brahminy Kites & Coastal Gulls gliding in smooth sky thermals
  const soaringBirds = [
    { cx: 85, cz: -65, r: 52, alt: 28, speed: 0.18, phase: 0.0, kite: true },
    { cx: 110, cz: -45, r: 68, alt: 36, speed: 0.14, phase: 1.8, kite: true },
    { cx: 65, cz: -90, r: 44, alt: 24, speed: 0.21, phase: 3.2, kite: false },
    { cx: 140, cz: -75, r: 78, alt: 42, speed: 0.12, phase: 4.5, kite: true },
    { cx: 95, cz: -15, r: 56, alt: 31, speed: 0.16, phase: 2.4, kite: false },
    { cx: 120, cz: 20, r: 64, alt: 34, speed: 0.15, phase: 5.1, kite: true },
    { cx: 75, cz: -50, r: 40, alt: 22, speed: 0.22, phase: 0.9, kite: false },
  ].map((cfg) => {
    const rig = makeCoastalBirdMesh(patchProp, cfg.kite);
    rig.bird.scale.setScalar(cfg.kite ? 1.35 : 1.0);
    group.add(rig.bird);
    return { ...rig, cfg };
  });

  // 4 Calm Gulls perched on the dark basalt seawall boulders (away from beach sand)
  const perchedGulls = [8, 19, 29, 39].map((bz, idx) => {
    const bx = 2.4 + (idx % 2) * 0.8;
    const by = Math.max(0.85, miramarHeight(bx, bz) + 0.65);
    const rig = makeCoastalBirdMesh(patchProp, false);
    rig.bird.scale.setScalar(0.85);
    rig.bird.position.set(bx, by, bz);
    rig.bird.rotation.y = -Math.PI * 0.45 + (idx - 1.5) * 0.3;
    group.add(rig.bird);
    return { ...rig, baseX: bx, baseY: by, baseZ: bz, phase: idx * 1.7, flying: false, flightT: 0 };
  });

  // --- 7. Repositioned & Spaced-Out Goan Boats ---
  const boatConfigs = [
    // 4 slender wooden Goan fishing canoes (rampon) in nearer/mid-water
    { kind: 'canoe', x: 54, z: 60, yaw: 0.42, color: 0x2c689c, phase: 0.2 },
    { kind: 'canoe', x: 68, z: 74, yaw: -0.35, color: 0xc44b36, phase: 1.7 },
    { kind: 'canoe', x: 58, z: 92, yaw: 0.22, color: 0xd49a35, phase: 3.1 },
    { kind: 'canoe', x: 82, z: 86, yaw: -0.18, color: 0x2f7d64, phase: 4.4 },
    // 7 larger Goan trawlers moved much further right & much further out (180m-420m)
    { kind: 'trawler', x: 155, z: 175, yaw: -0.28, scale: 1.05, hull: 0x28435a, trim: 0xc9653b, phase: 0.9 },
    { kind: 'trawler', x: 210, z: 205, yaw: 0.35, scale: 1.15, hull: 0x354d3c, trim: 0xd69b3c, phase: 2.3 },
    { kind: 'trawler', x: 175, z: 265, yaw: -0.5, scale: 1.0, hull: 0x45352d, trim: 0x3a7099, phase: 3.9 },
    { kind: 'trawler', x: 265, z: 195, yaw: 0.15, scale: 1.2, hull: 0x243b4f, trim: 0xc95238, phase: 4.8 },
    { kind: 'trawler', x: 295, z: 280, yaw: -0.18, scale: 1.12, hull: 0x2f4858, trim: 0xe09f3e, phase: 5.6 },
    { kind: 'trawler', x: 235, z: 345, yaw: 0.42, scale: 1.08, hull: 0x3a3240, trim: 0xd1603d, phase: 1.4 },
    { kind: 'trawler', x: 325, z: 245, yaw: -0.32, scale: 1.18, hull: 0x2a4552, trim: 0xc76942, phase: 2.9 },
  ];

  const boats = boatConfigs.map((cfg) => {
    const mesh = cfg.kind === 'canoe'
      ? makeGoanCanoe(patchProp, cfg.color)
      : makeGoanTrawler(patchProp, cfg.scale, cfg.hull, cfg.trim);
    mesh.position.set(cfg.x, -0.05, cfg.z);
    mesh.rotation.y = cfg.yaw;
    group.add(mesh);
    return { mesh, cfg };
  });

  // --- 8. Distant Horizon Ships & Goan Coastal Barge (Strictly Beyond Swim Boundary) ---
  const distantVessels = [
    {
      mesh: makeDistantHorizonVessel(patchProp, { kind: 'barge', scale: 1.05 }),
      baseX: 620,
      baseZ: 210,
      speed: 1.2,
      span: 140,
      phase: 0.4,
      dir: -1,
    },
    {
      mesh: makeDistantHorizonVessel(patchProp, { kind: 'ship', scale: 1.1 }),
      baseX: 740,
      baseZ: -250,
      speed: 1.35,
      span: 165,
      phase: 2.1,
      dir: 1,
    },
  ];
  for (const dv of distantVessels) {
    dv.mesh.position.set(dv.baseX, -0.15, dv.baseZ);
    dv.mesh.rotation.y = dv.dir > 0 ? 0.06 : Math.PI - 0.06;
    dv.mesh.traverse((o) => { if (o.isMesh) o.layers.enable(reflectionLayer); });
    group.add(dv.mesh);
  }

  // --- 9. Pod of Jumping Dolphins in the Golden Sun Direction (~195m-220m Offshore) ---
  const splashMat = new THREE.MeshBasicMaterial({
    color: 0xf4f8fa,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  patchProp(splashMat);
  const splashGeo = new THREE.RingGeometry(0.45, 1.0, 24);
  const splashPool = Array.from({ length: 8 }, () => {
    const ringMat = splashMat.clone();
    patchProp(ringMat);
    const ring = new THREE.Mesh(splashGeo, ringMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.visible = false;
    group.add(ring);
    return { mesh: ring, age: 99, active: false };
  });
  let nextSplashIdx = 0;
  function spawnDolphinSplash(x, z) {
    const s = splashPool[nextSplashIdx];
    nextSplashIdx = (nextSplashIdx + 1) % splashPool.length;
    s.mesh.position.set(x, 0.06, z);
    s.mesh.scale.setScalar(0.6);
    s.mesh.material.opacity = 0.65;
    s.mesh.visible = true;
    s.age = 0;
    s.active = true;
  }

  const dolphinPod = [
    { offsetAngle: 0.0, radial: 0.0, period: 6.4, timer: 1.2, maxH: 2.45, scale: 1.05 },
    { offsetAngle: 0.16, radial: 6.5, period: 7.2, timer: 3.8, maxH: 2.65, scale: 1.12 },
    { offsetAngle: -0.14, radial: -5.5, period: 7.9, timer: 5.5, maxH: 2.25, scale: 0.94 },
    { offsetAngle: 0.28, radial: 3.0, period: 8.6, timer: 0.3, maxH: 2.50, scale: 1.0 },
  ].map((cfg) => {
    const mesh = makeDolphinMesh(patchProp);
    mesh.scale.setScalar(cfg.scale);
    group.add(mesh);
    return {
      mesh,
      cfg,
      breaching: false,
      breachT: 0,
      exitSplashed: false,
      entrySplashed: false,
    };
  });

  [trunks, crowns, aguada, reisMagos].forEach((o) => o.layers.enable(reflectionLayer));
  boats.forEach(({ mesh }) => mesh.traverse((o) => { if (o.isMesh) o.layers.enable(reflectionLayer); }));

  function update(elapsed, playerPos = null, dt = 0.016) {
    windUniform.value = elapsed;
    for (const { mesh, cfg } of boats) {
      const t = elapsed + cfg.phase;
      mesh.position.y = -0.05 + Math.sin(t * 0.9) * 0.085;
      mesh.rotation.z = Math.sin(t * 1.1) * 0.03;
      mesh.rotation.x = Math.cos(t * 0.75) * 0.02;
    }

    // Distant horizon vessels drifting slowly with subtle wave pitch/roll
    for (const dv of distantVessels) {
      const omega = dv.speed / dv.span;
      const zOff = Math.sin(elapsed * omega + dv.phase) * dv.span;
      const zVel = Math.cos(elapsed * omega + dv.phase);
      dv.mesh.position.z = dv.baseZ + zOff;
      dv.mesh.position.y = -0.15 + Math.sin(elapsed * 0.55 + dv.phase) * 0.08;
      dv.mesh.rotation.y = zVel >= 0 ? 0.06 : Math.PI - 0.06;
      dv.mesh.rotation.z = Math.sin(elapsed * 0.6 + dv.phase) * 0.018;
      dv.mesh.rotation.x = Math.cos(elapsed * 0.45 + dv.phase) * 0.012;
    }

    // Pod of jumping dolphins in the golden sun-glint direction
    const podCx = 192;
    const podCz = -108;
    const podR = 22;
    const podAngularSpeed = 0.05;
    const breachDur = 1.35;
    for (const d of dolphinPod) {
      const a = elapsed * podAngularSpeed + d.cfg.offsetAngle;
      const r = podR + d.cfg.radial;
      const dx = podCx + Math.cos(a) * r;
      const dz = podCz + Math.sin(a) * r;
      // Tangent heading along circular patrol
      const heading = -a + Math.PI;
      d.mesh.position.x = dx;
      d.mesh.position.z = dz;
      d.mesh.rotation.y = heading;

      if (!d.breaching) {
        d.cfg.timer += dt;
        d.mesh.position.y = -0.75 + Math.sin(elapsed * 2.2 + d.cfg.offsetAngle * 5) * 0.12;
        d.mesh.rotation.x = 0;
        if (d.cfg.timer >= d.cfg.period) {
          d.cfg.timer = 0;
          d.breaching = true;
          d.breachT = 0;
          d.exitSplashed = false;
          d.entrySplashed = false;
        }
      } else {
        d.breachT += dt;
        const u = Math.min(1, d.breachT / breachDur);
        const yArc = 4 * d.cfg.maxH * u * (1 - u) - 0.45;
        d.mesh.position.y = yArc;
        // Nose-up on exit (-X rotation in local +Z forward), level at peak, nose-down on dive
        d.mesh.rotation.x = -(1 - 2 * u) * 0.78;
        if (!d.exitSplashed && u >= 0.06) {
          d.exitSplashed = true;
          spawnDolphinSplash(dx, dz);
        }
        if (!d.entrySplashed && u >= 0.92) {
          d.entrySplashed = true;
          spawnDolphinSplash(dx, dz);
        }
        if (u >= 1) {
          d.breaching = false;
        }
      }
    }

    // Expanding water-ripple splash rings
    for (const s of splashPool) {
      if (!s.active) continue;
      s.age += dt;
      const p = Math.min(1, s.age / 1.8);
      s.mesh.scale.setScalar(0.6 + p * 3.8);
      s.mesh.material.opacity = 0.65 * (1 - p) * (1 - p);
      if (p >= 1) {
        s.active = false;
        s.mesh.visible = false;
      }
    }

    // Soaring Brahminy Kites & Gulls in smooth sky thermals
    for (const sbBird of soaringBirds) {
      const c = sbBird.cfg;
      const a = elapsed * c.speed + c.phase;
      const bx = c.cx + Math.cos(a) * c.r;
      const bz = c.cz + Math.sin(a) * c.r;
      const by = c.alt + Math.sin(a * 2.0) * 2.4;
      sbBird.bird.position.set(bx, by, bz);
      // Tangent heading along circular thermal
      sbBird.bird.rotation.y = -a;
      sbBird.bird.rotation.z = 0.16; // gentle thermal bank
      const flapCycle = Math.sin(elapsed * 1.2 + c.phase);
      const wingAng = flapCycle > 0.65 ? Math.sin(elapsed * 9.0) * 0.35 : 0.06;
      sbBird.wingL.rotation.z = wingAng;
      sbBird.wingR.rotation.z = -wingAng;
    }

    // Perched gulls on seawall boulders (idle head turns + smooth takeoff if approached closely)
    for (const pg of perchedGulls) {
      if (!pg.flying) {
        pg.head.rotation.y = Math.sin(elapsed * 0.8 + pg.phase) * 0.45;
        pg.wingL.rotation.z = 0.18;
        pg.wingR.rotation.z = -0.18;
        if (playerPos && Math.hypot(pg.baseX - playerPos.x, pg.baseZ - playerPos.z) < 4.5) {
          pg.flying = true;
          pg.flightT = 0;
        }
      } else {
        pg.flightT += dt;
        const u = Math.min(1, pg.flightT / 10);
        const arc = u * Math.PI * 2;
        const fx = pg.baseX + Math.sin(u * Math.PI) * 18;
        const fz = pg.baseZ + Math.sin(arc) * 8;
        const fy = pg.baseY + Math.sin(u * Math.PI) * 9;
        pg.bird.position.set(fx, fy, fz);
        pg.bird.rotation.y = -arc;
        const flap = Math.sin(elapsed * 12 + pg.phase) * 0.55;
        pg.wingL.rotation.z = flap;
        pg.wingR.rotation.z = -flap;
        if (u >= 1) {
          pg.flying = false;
          pg.bird.position.set(pg.baseX, pg.baseY, pg.baseZ);
        }
      }
    }

    // Commercial airplane flyby (~1050m offshore, 45s cycle)
    const cycle = (elapsed % 45) / 45;
    const zFlight = 950 - cycle * 2400;
    const xFlight = 980 - cycle * 280;
    plane.position.set(xFlight, 275, zFlight);
    plane.rotation.y = 0.12;
    const strobeOn = (elapsed % 1.2) < 0.12;
    redStrobe.visible = strobeOn;
    greenStrobe.visible = strobeOn;
  }

  return { group, palmAnchors, loungerSpots, boats, update };
}
