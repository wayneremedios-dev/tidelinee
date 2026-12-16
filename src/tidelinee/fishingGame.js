import * as THREE from 'three';
import { MIRAMAR, miramarHeight } from './miramarLayout.js';
import { makeSculptedCanoeHullGeometry, makeWeatheredWoodTexture } from './environmentProps.js';

export const GOAN_FISH_ROSTER = [
  {
    id: 'tarle',
    localName: 'Tarle',
    englishName: 'Indian Oil Sardine',
    scientificName: 'Sardinella longiceps',
    difficulty: 'Easy',
    minKg: 0.15,
    maxKg: 0.30,
    color: 0xaec4d4,
    belly: 0xedf3f7,
    stripe: 0x3b637d,
    scale: [0.16, 0.22, 0.65],
    reelRate: 0.36,
    fightInterval: [3.2, 4.8],
    fightDur: [0.9, 1.3],
    tensionRise: 0.42,
    fact: 'Sardines (Tarle) and mackerel form the backbone of Goa’s coastal diet and traditional small-scale canoe livelihoods—clean, plankton-rich waters keep their schools thriving.',
  },
  {
    id: 'bangda',
    localName: 'Bangda',
    englishName: 'Indian Mackerel',
    scientificName: 'Rastrelliger kanagurta',
    difficulty: 'Easy',
    minKg: 0.30,
    maxKg: 0.60,
    color: 0x5d8d9e,
    belly: 0xe8eff2,
    stripe: 0x264b5e,
    scale: [0.20, 0.28, 0.85],
    reelRate: 0.32,
    fightInterval: [2.8, 4.2],
    fightDur: [1.0, 1.5],
    tensionRise: 0.48,
    fact: 'A peer-reviewed study by Goa’s CSIR–National Institute of Oceanography in the Mandovi estuary found microplastic fibers and fragments in local commercial fish including Bangda and Tarle—showing how shore litter enters the food we eat.',
  },
  {
    id: 'modso',
    localName: 'Modso',
    englishName: 'Silver Sillago / Ladyfish',
    scientificName: 'Sillago sihama',
    difficulty: 'Medium',
    minKg: 0.40,
    maxKg: 0.90,
    color: 0xc2ccd4,
    belly: 0xf4f7f9,
    stripe: 0x7a8a96,
    scale: [0.18, 0.23, 1.02],
    reelRate: 0.27,
    fightInterval: [2.4, 3.6],
    fightDur: [1.2, 1.8],
    tensionRise: 0.56,
    fact: 'CSIR–NIO research in Goa’s estuarine waters found that bottom-feeding coastal fish ingest more microplastics because weathered plastic fragments eventually sink and settle onto sandy seabeds.',
  },
  {
    id: 'paplet',
    localName: 'Paplet',
    englishName: 'Silver Pomfret',
    scientificName: 'Pampus argenteus',
    difficulty: 'Medium',
    minKg: 0.60,
    maxKg: 1.40,
    color: 0xd0d8df,
    belly: 0xf7fafc,
    stripe: 0x6f7f8c,
    scale: [0.14, 0.48, 0.72],
    reelRate: 0.24,
    fightInterval: [2.1, 3.3],
    fightDur: [1.3, 1.9],
    tensionRise: 0.62,
    fact: 'Every year from June 1 to July 31, Goa enforces a 61-day monsoon ban on mechanized trawling to protect peak fish spawning seasons—giving marine populations time to replenish.',
  },
  {
    id: 'chonak',
    localName: 'Chonak',
    englishName: 'Barramundi / Giant Sea Perch',
    scientificName: 'Lates calcarifer',
    difficulty: 'Challenging',
    minKg: 2.20,
    maxKg: 5.00,
    color: 0x8e8676,
    belly: 0xe6dfd2,
    stripe: 0x4b4439,
    scale: [0.30, 0.44, 1.32],
    reelRate: 0.19,
    fightInterval: [1.8, 2.9],
    fightDur: [1.5, 2.1],
    tensionRise: 0.72,
    fact: 'Clean mangroves and estuaries around Panaji and the Mandovi act as essential nurseries for juvenile Chonak—keeping plastic waste out of rivers and beaches protects the entire bay.',
  },
  {
    id: 'visvon',
    localName: 'Visvon / Surmai',
    englishName: 'Narrow-barred Spanish Mackerel',
    scientificName: 'Scomberomorus commerson',
    difficulty: 'Rare • Challenging',
    minKg: 3.50,
    maxKg: 8.50,
    color: 0x466d85,
    belly: 0xe7eff5,
    stripe: 0x20394a,
    scale: [0.27, 0.38, 1.68],
    reelRate: 0.16,
    fightInterval: [1.6, 2.6],
    fightDur: [1.6, 2.2],
    tensionRise: 0.78,
    fact: 'Traditional non-mechanized Goan fishermen use selective, low-impact gear that avoids scraping the seabed—supporting coastal families while keeping marine habitats healthy.',
  },
];

export function getFishIllustrationSVG(id) {
  switch (id) {
    case 'tarle':
      return `<svg viewBox="0 0 140 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><linearGradient id="g-tarle" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b6e8c"/><stop offset="48%" stop-color="#b9d0de"/><stop offset="100%" stop-color="#eef5f9"/></linearGradient></defs>
        <path d="M22 38C36 27 64 25 94 31C106 33 114 36 121 38C114 41 106 44 94 46C64 51 36 49 22 38Z" fill="url(#g-tarle)" stroke="#7aa3bd" stroke-width="1.2"/>
        <path d="M19 38L5 25L12 38L5 51L19 38Z" fill="#5e87a1"/>
        <path d="M62 27L72 17L78 27Z" fill="#6b94ad"/>
        <path d="M74 47L80 54L86 46Z" fill="#9eb8c7"/>
        <path d="M98 31C96 36 96 41 98 46" stroke="#d8b66a" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="109" cy="36" r="2.2" fill="#18242e"/><circle cx="109.6" cy="35.4" r="0.7" fill="#fff"/>
      </svg>`;
    case 'bangda':
      return `<svg viewBox="0 0 140 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><linearGradient id="g-bangda" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2c5c6e"/><stop offset="45%" stop-color="#7fa9b8"/><stop offset="100%" stop-color="#ebf2f5"/></linearGradient></defs>
        <path d="M24 38C38 23 68 20 98 28C110 31 119 35 125 38C119 42 110 46 98 49C68 56 38 53 24 38Z" fill="url(#g-bangda)" stroke="#538191" stroke-width="1.2"/>
        <path d="M22 38L6 22L14 38L6 54L22 38Z" fill="#3a6b7d"/>
        <path d="M60 23L69 12L77 22Z" fill="#46798c"/><path d="M44 25L49 18L54 24Z" fill="#46798c"/>
        <path d="M36 48L40 55L44 49Z" fill="#7ea3b0"/>
        <path d="M46 29C49 32 52 29 55 32M60 27C63 30 66 27 69 30M74 27C77 30 80 27 83 30" stroke="#1e3d4a" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="32" cy="33" r="1.2" fill="#1e3d4a"/><circle cx="27" cy="34" r="1.1" fill="#1e3d4a"/>
        <circle cx="111" cy="36" r="2.4" fill="#16222b"/><circle cx="111.7" cy="35.3" r="0.75" fill="#fff"/>
      </svg>`;
    case 'modso':
      return `<svg viewBox="0 0 140 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><linearGradient id="g-modso" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#9aa8b2"/><stop offset="50%" stop-color="#d4dde3"/><stop offset="100%" stop-color="#f5f8fa"/></linearGradient></defs>
        <path d="M20 39C38 29 72 28 104 33C115 35 123 37 128 39C121 43 113 45 102 46C70 50 38 48 20 39Z" fill="url(#g-modso)" stroke="#8e9ea8" stroke-width="1.2"/>
        <path d="M18 39L5 28L10 39L5 50L18 39Z" fill="#8998a3"/>
        <path d="M68 29L76 17L82 29Z" fill="#9fb0ba"/><path d="M44 30L56 22L62 30Z" fill="#9fb0ba"/>
        <path d="M64 47L70 54L78 46Z" fill="#b4c2cb"/>
        <line x1="30" y1="39" x2="104" y2="39" stroke="#e8eff2" stroke-width="1.3" opacity="0.8"/>
        <circle cx="114" cy="37" r="2.1" fill="#1b242c"/><circle cx="114.6" cy="36.4" r="0.7" fill="#fff"/>
      </svg>`;
    case 'paplet':
      return `<svg viewBox="0 0 140 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><linearGradient id="g-paplet" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a8b6c2"/><stop offset="52%" stop-color="#e3ebf0"/><stop offset="100%" stop-color="#f7fafc"/></linearGradient></defs>
        <path d="M36 38C46 18 68 12 88 18C101 22 110 30 114 38C110 46 101 54 88 58C68 64 46 58 36 38Z" fill="url(#g-paplet)" stroke="#8a9aa8" stroke-width="1.3"/>
        <path d="M34 38L16 20L24 38L16 56L34 38Z" fill="#7d8d9c"/>
        <path d="M74 16L62 5L68 19Z" fill="#8e9eab"/><path d="M72 60L60 71L66 57Z" fill="#8e9eab"/>
        <path d="M84 36C79 39 76 42 78 45" stroke="#8595a3" stroke-width="1.3" stroke-linecap="round"/>
        <circle cx="101" cy="35" r="2.4" fill="#182229"/><circle cx="101.7" cy="34.3" r="0.8" fill="#fff"/>
      </svg>`;
    case 'chonak':
      return `<svg viewBox="0 0 140 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><linearGradient id="g-chonak" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5e5648"/><stop offset="48%" stop-color="#9e9585"/><stop offset="100%" stop-color="#e8e1d5"/></linearGradient></defs>
        <path d="M24 39C38 22 64 19 92 26C106 29 116 34 123 39C116 45 106 50 92 53C64 58 38 54 24 39Z" fill="url(#g-chonak)" stroke="#696052" stroke-width="1.2"/>
        <path d="M22 39C14 27 8 28 7 39C8 50 14 51 22 39Z" fill="#6b6254"/>
        <path d="M62 22L70 11L79 21L85 13L90 24Z" fill="#786e5e"/>
        <path d="M40 24L48 16L56 23Z" fill="#786e5e"/>
        <path d="M68 53L76 62L84 52Z" fill="#8c8272"/>
        <circle cx="109" cy="35" r="2.5" fill="#d9a441"/><circle cx="109" cy="35" r="1.4" fill="#161412"/>
      </svg>`;
    case 'visvon':
      return `<svg viewBox="0 0 140 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs><linearGradient id="g-visvon" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#274c66"/><stop offset="48%" stop-color="#6993ad"/><stop offset="100%" stop-color="#e8f1f7"/></linearGradient></defs>
        <path d="M20 38C36 25 70 23 106 29C118 31 127 35 133 38C126 42 117 45 105 47C70 52 36 50 20 38Z" fill="url(#g-visvon)" stroke="#3e6a85" stroke-width="1.2"/>
        <path d="M18 38L4 19L11 38L4 57L18 38Z" fill="#2d5570"/>
        <path d="M68 25L77 14L84 25Z" fill="#37627d"/><path d="M42 27L47 20L52 26Z" fill="#37627d"/>
        <path d="M44 30L42 44M53 29L51 45M62 28L60 46M71 28L69 46M80 28L78 46M89 29L87 45" stroke="#1b374a" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>
        <circle cx="118" cy="36" r="2.3" fill="#152029"/><circle cx="118.7" cy="35.3" r="0.75" fill="#fff"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 140 76" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M46 28L82 22L94 34L86 52L48 48L40 36Z" fill="#c96b52" opacity="0.85" stroke="#f2b8a2" stroke-width="1.4"/>
        <path d="M32 42C48 26 78 54 106 32M38 26C58 48 82 22 102 48" stroke="#62b5a8" stroke-width="1.8" stroke-dasharray="4 3" stroke-linecap="round"/>
      </svg>`;
  }
}

// Offshore canoe world coordinates:
// ~83m seaward from Miramar shoreline, facing Aguada Lighthouse (Front),
// with Tidelinee Beach & Resort on Left and open sunlit Arabian Sea & boats on Right.
const OFFSHORE_POS = { x: 96, z: -34 };
const OFFSHORE_BASE_YAW = Math.atan2(
  -(MIRAMAR.aguada.x - OFFSHORE_POS.x),
  -(MIRAMAR.aguada.z - OFFSHORE_POS.z),
);

function buildProceduralFishMesh(spec, patchProp) {
  const fish = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: 0.28,
    metalness: 0.35,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: spec.belly,
    roughness: 0.34,
    metalness: 0.22,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: spec.stripe,
    roughness: 0.48,
    metalness: 0.15,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111518, roughness: 0.15 });
  [bodyMat, bellyMat, finMat, eyeMat].forEach(patchProp);

  const [sx, sy, sz] = spec.scale;

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), bodyMat);
  body.scale.set(sx, sy, sz);
  fish.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.41, 12, 8), bellyMat);
  belly.scale.set(sx * 0.88, sy * 0.62, sz * 0.88);
  belly.position.y = -sy * 0.16;
  fish.add(belly);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(sy * 0.28, sy * 0.55, 4), finMat);
  dorsal.scale.set(0.35, 1.0, 1.5);
  dorsal.rotation.x = -0.35;
  dorsal.position.set(0, sy * 0.42, -sz * 0.05);
  fish.add(dorsal);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(sy * 0.46, sz * 0.36, 4), finMat);
  tail.scale.set(0.25, 1.0, 1.0);
  tail.rotation.x = Math.PI * 0.5;
  tail.position.set(0, 0, -sz * 0.52);
  fish.add(tail);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eye.position.set(side * sx * 0.36, sy * 0.1, sz * 0.3);
    fish.add(eye);
  }

  fish.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  return fish;
}

function buildLitterSnagMesh(patchProp) {
  const g = new THREE.Group();
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0xd96b4e,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e68,
    roughness: 0.9,
    wireframe: true,
  });
  patchProp(wrapMat);
  patchProp(netMat);

  const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), wrapMat);
  bag.scale.set(1.2, 0.55, 0.9);
  const net = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 0), netMat);
  g.add(bag, net);
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  return g;
}

export function createFishingGame({
  scene,
  camera,
  patchProp,
  ambientAudio,
  uiOverlay,
  player,
  cleanup,
  mobile = false,
  onShoreExitReady = null,
}) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  // --- 1. Offshore Sculpted Goan Canoe ---
  const boatGroup = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    map: makeWeatheredWoodTexture(),
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2c689c, roughness: 0.74 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x543b28, roughness: 0.88 });
  patchProp(hullMat);
  patchProp(trimMat);
  patchProp(benchMat);

  const hull = new THREE.Mesh(makeSculptedCanoeHullGeometry(), hullMat);
  boatGroup.add(hull);

  for (const bz of [-0.95, 0, 0.95]) {
    const bw = bz === 0 ? 1.02 : 0.84;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.04, 0.22), benchMat);
    bench.position.set(0, 0.38, bz);
    boatGroup.add(bench);
  }
  const gunwaleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.3), trimMat);
  gunwaleTrim.position.set(0.51, 0.56, 0);
  const gunwaleTrimL = gunwaleTrim.clone();
  gunwaleTrimL.position.x = -0.51;
  boatGroup.add(gunwaleTrim, gunwaleTrimL);

  // Raised slatted wooden floorboards (duckboards) so interior stays dry above waterline
  for (const bz of [-0.9, 0, 0.9]) {
    const batten = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.06), benchMat);
    batten.position.set(0, 0.21, bz);
    boatGroup.add(batten);
  }
  for (let px = -0.27; px <= 0.271; px += 0.135) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 2.6), benchMat);
    plank.position.set(px, 0.235, 0);
    boatGroup.add(plank);
  }

  boatGroup.scale.set(1.25, 1.35, 1.25);
  boatGroup.position.set(OFFSHORE_POS.x, 0, OFFSHORE_POS.z);
  boatGroup.rotation.y = OFFSHORE_BASE_YAW;
  boatGroup.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  root.add(boatGroup);

  // --- 2. Dynamic 3D Bending Fishing Rod ---
  const rodPivot = new THREE.Group();
  rodPivot.position.set(0.28, 0.78, -0.32);
  boatGroup.add(rodPivot);

  const gripMat = new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.88 });
  const reelMat = new THREE.MeshStandardMaterial({ color: 0xc29e59, roughness: 0.38, metalness: 0.65 });
  const rodShaftMat = new THREE.MeshStandardMaterial({ color: 0x9b7444, roughness: 0.68 });
  patchProp(gripMat);
  patchProp(reelMat);
  patchProp(rodShaftMat);

  const corkGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.34, 8), gripMat);
  corkGrip.rotation.x = Math.PI * 0.5;
  corkGrip.position.set(0, 0, -0.1);
  rodPivot.add(corkGrip);

  const reelGroup = new THREE.Group();
  reelGroup.position.set(0.032, -0.02, -0.22);
  const reelSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.046, 10), reelMat);
  reelSpool.rotation.z = Math.PI * 0.5;
  const reelHandle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.065, 0.014), reelMat);
  reelHandle.position.set(0.03, 0.03, 0);
  reelGroup.add(reelSpool, reelHandle);
  rodPivot.add(reelGroup);

  // Deformable 13-ring rod shaft updated along QuadraticBezierCurve3 in-place
  const ROD_SEGS = 12;
  const RAD_SEGS = 6;
  const rodVerts = new Float32Array((ROD_SEGS + 1) * RAD_SEGS * 3);
  const rodIndices = [];
  for (let i = 0; i < ROD_SEGS; i++) {
    for (let j = 0; j < RAD_SEGS; j++) {
      const nextJ = (j + 1) % RAD_SEGS;
      const a = i * RAD_SEGS + j;
      const b = i * RAD_SEGS + nextJ;
      const c = (i + 1) * RAD_SEGS + nextJ;
      const d = (i + 1) * RAD_SEGS + j;
      rodIndices.push(a, b, d, b, c, d);
    }
  }
  const rodGeo = new THREE.BufferGeometry();
  rodGeo.setAttribute('position', new THREE.BufferAttribute(rodVerts, 3));
  rodGeo.setIndex(rodIndices);
  const rodShaftMesh = new THREE.Mesh(rodGeo, rodShaftMat);
  rodShaftMesh.frustumCulled = false;
  rodShaftMesh.castShadow = false;
  rodShaftMesh.receiveShadow = false;
  rodPivot.add(rodShaftMesh);

  const rodCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, -0.26),
    new THREE.Vector3(0, 0.25, -1.1),
    new THREE.Vector3(0, 0.35, -2.05),
  );
  const rodTipLocal = new THREE.Vector3(0, 0.35, -2.05);
  const rodTipWorld = new THREE.Vector3();

  function updateRodGeometry(backFlex, bendDown, bendSide, vib) {
    rodCurve.v0.set(0, 0, -0.26);
    rodCurve.v1.set(bendSide * 0.25, 0.28 + backFlex * 0.38 - bendDown * 0.12, -1.12 + backFlex * 0.24);
    rodCurve.v2.set(
      bendSide * 0.65 + vib * 0.03,
      0.34 + backFlex * 0.68 - bendDown * 0.85 + vib * 0.035,
      -2.06 + backFlex * 0.42 + bendDown * 0.28,
    );
    rodTipLocal.copy(rodCurve.v2);

    const posAttr = rodGeo.getAttribute('position');
    const pt = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const norm = new THREE.Vector3();
    const binorm = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= ROD_SEGS; i++) {
      const t = i / ROD_SEGS;
      rodCurve.getPoint(t, pt);
      rodCurve.getTangent(t, tan);
      norm.crossVectors(tan, up).normalize();
      if (norm.lengthSq() < 0.01) norm.set(1, 0, 0);
      binorm.crossVectors(norm, tan).normalize();
      const radius = 0.018 * (1 - t * 0.68);
      for (let j = 0; j < RAD_SEGS; j++) {
        const ang = (j / RAD_SEGS) * Math.PI * 2;
        const ca = Math.cos(ang) * radius;
        const sa = Math.sin(ang) * radius;
        const idx = (i * RAD_SEGS + j) * 3;
        rodVerts[idx] = pt.x + norm.x * ca + binorm.x * sa;
        rodVerts[idx + 1] = pt.y + norm.y * ca + binorm.y * sa;
        rodVerts[idx + 2] = pt.z + norm.z * ca + binorm.z * sa;
      }
    }
    posAttr.needsUpdate = true;
    rodGeo.computeVertexNormals();
  }
  updateRodGeometry(0, 0.06, 0, 0);

  // --- 3. Fishing Line, Bobber, Fish Shadow & Splash Rings ---
  const linePts = new Float32Array(6 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePts, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0xeaf2f6,
    transparent: true,
    opacity: 0.72,
  });
  patchProp(lineMat);
  const fishingLine = new THREE.Line(lineGeo, lineMat);
  fishingLine.frustumCulled = false;
  root.add(fishingLine);

  const bobberGroup = new THREE.Group();
  const bobTopMat = new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.4 });
  const bobBotMat = new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.45 });
  patchProp(bobTopMat);
  patchProp(bobBotMat);
  const bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), bobTopMat);
  const bobBot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), bobBotMat);
  const bobTip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), bobTopMat);
  bobTip.position.y = 0.09;
  bobberGroup.add(bobTop, bobBot, bobTip);
  bobberGroup.visible = false;
  root.add(bobberGroup);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0c1b24,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  patchProp(shadowMat);
  const fishShadow = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), shadowMat);
  fishShadow.scale.set(0.55, 1.5, 1);
  fishShadow.rotation.x = -Math.PI * 0.5;
  fishShadow.visible = false;
  root.add(fishShadow);

  const splashMatBase = new THREE.MeshBasicMaterial({
    color: 0xf4f8fa,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  patchProp(splashMatBase);
  const splashGeo = new THREE.RingGeometry(0.18, 0.34, 20);
  const splashPool = Array.from({ length: 8 }, () => {
    const rMat = splashMatBase.clone();
    patchProp(rMat);
    const ring = new THREE.Mesh(splashGeo, rMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.visible = false;
    root.add(ring);
    return { mesh: ring, age: 99, active: false, maxScale: 3.2 };
  });
  let nextSplash = 0;
  function spawnSplash(x, y, z, maxScale = 3.2) {
    const s = splashPool[nextSplash];
    nextSplash = (nextSplash + 1) % splashPool.length;
    s.mesh.position.set(x, y + 0.05, z);
    s.mesh.scale.setScalar(0.5);
    s.mesh.material.opacity = 0.68;
    s.mesh.visible = true;
    s.age = 0;
    s.active = true;
    s.maxScale = maxScale;
  }

  // --- 4. 3D Catch Preview Group ---
  const previewAnchor = new THREE.Group();
  previewAnchor.visible = false;
  root.add(previewAnchor);
  let previewMesh = null;

  // --- 5. State & Transitions ---
  let active = false;
  let transPhase = 'none'; // 'enter_up' | 'enter_peak' | 'enter_down' | 'exit_up' | 'exit_peak' | 'exit_down'
  let transT = 0;
  let headYaw = 0;
  let headPitch = 0.04;
  let targetHeadYaw = 0;
  let targetHeadPitch = 0.04;
  let boatY = 0;
  let boatPitch = 0;
  let boatRoll = 0;
  const waveHeights = [0, 0, 0, 0, 0]; // bow, stern, port, starboard, bobber

  let phase = 'READY'; // READY | AIMING | CAST_FLIGHT | WAITING | BITE | REELING | CAUGHT
  let isHolding = false;
  let aimCharge = 0;
  let castTime = 0;
  const castStart = new THREE.Vector3();
  const castEnd = new THREE.Vector3();
  const bobberPos = new THREE.Vector3();
  let waitTimer = 0;
  let waitDuration = 4.0;
  let nibbleCount = 0;
  let nextNibbleAt = 2.0;
  let biteTimer = 0;

  let currentCatch = null; // { kind: 'fish', spec, weight } | { kind: 'litter' }
  let reelProgress = 0;
  let lineTension = 0;
  let isFighting = false;
  let fightTimer = 0;
  let fightSplashTimer = 0;
  let reelTickTimer = 0;
  let totalDist = 18;
  let hasShownTip = false;
  let litterCaughtOnce = false;
  const caughtSpecies = new Set();
  const bestWeights = {};

  let showcaseTimer = 0;
  let showcaseScale = 1.0;
  let showcaseDist = 1.48;
  const showcaseLiftStart = new THREE.Vector3();
  const showcaseTargetPos = new THREE.Vector3();
  let releaseTimer = 0;
  let releaseSplashed = false;
  const releaseStartPos = new THREE.Vector3();
  const releaseTargetPos = new THREE.Vector3();
  let releaseStartYaw = 0;

  // Temp vectors
  const _fwd = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

  function getBoatPointXZ(lx, lz) {
    const c = Math.cos(OFFSHORE_BASE_YAW);
    const s = Math.sin(OFFSHORE_BASE_YAW);
    return {
      x: OFFSHORE_POS.x + lx * c + lz * s,
      z: OFFSHORE_POS.z - lx * s + lz * c,
    };
  }

  function getWaterQueryPoints() {
    const bow = getBoatPointXZ(0, -2.5);
    const stern = getBoatPointXZ(0, 2.5);
    const port = getBoatPointXZ(-0.7, 0);
    const stbd = getBoatPointXZ(0.7, 0);
    const bob = (phase === 'WAITING' || phase === 'BITE' || phase === 'REELING')
      ? { x: bobberPos.x, z: bobberPos.z }
      : phase === 'RELEASE'
        ? { x: releaseTargetPos.x, z: releaseTargetPos.z }
        : getBoatPointXZ(0.8, -12);
    return [bow, stern, port, stbd, bob];
  }

  function setWaveHeights(bowH, sternH, portH, stbdH, bobH) {
    waveHeights[0] = bowH;
    waveHeights[1] = sternH;
    waveHeights[2] = portH;
    waveHeights[3] = stbdH;
    waveHeights[4] = bobH;
  }

  function pickCatch() {
    const litterChance = litterCaughtOnce ? 0.08 : 0.15;
    if (Math.random() < litterChance) {
      return { kind: 'litter' };
    }
    const r = Math.random();
    let spec;
    if (r < 0.25) spec = GOAN_FISH_ROSTER[0]; // Tarle
    else if (r < 0.50) spec = GOAN_FISH_ROSTER[1]; // Bangda
    else if (r < 0.68) spec = GOAN_FISH_ROSTER[2]; // Modso
    else if (r < 0.83) spec = GOAN_FISH_ROSTER[3]; // Paplet
    else if (r < 0.94) spec = GOAN_FISH_ROSTER[4]; // Chonak
    else spec = GOAN_FISH_ROSTER[5]; // Visvon
    const weight = +(spec.minKg + Math.random() * (spec.maxKg - spec.minKg)).toFixed(2);
    return { kind: 'fish', spec, weight };
  }

  function resetFishingCycle(msg = 'Hold Click (or Hold button) to throw your line, then release') {
    phase = 'READY';
    isHolding = false;
    aimCharge = 0;
    reelProgress = 0;
    lineTension = 0;
    isFighting = false;
    bobberGroup.visible = false;
    fishShadow.visible = false;
    previewAnchor.visible = false;
    if (previewMesh) {
      previewAnchor.remove(previewMesh);
      previewMesh = null;
    }
    uiOverlay?.updateFishingState?.({
      phase: 'READY',
      prompt: msg,
      mobLabel: 'Hold to Throw',
      progress: 0,
      tension: 0,
      aimPower: 0,
      fighting: false,
    });
  }

  function startEnter() {
    if (active || transPhase !== 'none') return;
    active = false;
    transPhase = 'enter_up';
    transT = 0;
    player.setEnabled(false);
    document.exitPointerLock?.();
    uiOverlay?.setPrompt?.(null);
    uiOverlay?.setFishingVeil?.(0);
  }

  function startExit() {
    if (!active || transPhase !== 'none') return;
    isHolding = false;
    transPhase = 'exit_up';
    transT = 0;
    document.exitPointerLock?.();
    uiOverlay?.closeFishingModals?.();
  }

  function finishEnterPeak() {
    active = true;
    root.visible = true;
    headYaw = 0;
    headPitch = 0.04;
    targetHeadYaw = 0;
    targetHeadPitch = 0.04;
    boatY = 0;
    boatPitch = 0;
    boatRoll = 0;
    resetFishingCycle();
    uiOverlay?.setFishingActive?.(true, {
      caughtIds: Array.from(caughtSpecies),
      bestWeights: { ...bestWeights },
      showFirstTip: !hasShownTip,
    });
    hasShownTip = true;
  }

  function finishExitPeak() {
    active = false;
    root.visible = false;
    uiOverlay?.setFishingActive?.(false);
    const cn = MIRAMAR.canoe;
    const sx = cn.x + 2.4;
    const sz = cn.z + 1.2;
    const sy = miramarHeight(sx, sz) + MIRAMAR.spawn.eyeHeight;
    player.pos.set(sx, sy, sz);
    player.smoothGroundY = sy - MIRAMAR.spawn.eyeHeight;
    player.yaw = -Math.PI * 0.45;
    player.pitch = -0.025;
    player.targetYaw = player.yaw;
    player.targetPitch = player.pitch;
    player.syncCamera();
    onShoreExitReady?.();
  }

  function lookDelta(dx, dy) {
    if (!active || transPhase !== 'none') return;
    targetHeadYaw = THREE.MathUtils.clamp(targetHeadYaw + dx, -2.094, 2.094);
    targetHeadPitch = THREE.MathUtils.clamp(targetHeadPitch + dy, -0.61, 0.96);
  }

  function handlePointerDown() {
    if (!active || transPhase !== 'none') return;
    if (uiOverlay?.isFishingModalOpen?.()) return;
    ambientAudio?.unlock?.();
    if (phase === 'READY') {
      phase = 'AIMING';
      isHolding = true;
      aimCharge = 0;
    } else if (phase === 'BITE') {
      // Hooked the fish!
      phase = 'REELING';
      isHolding = true;
      reelProgress = 0.08;
      lineTension = 0.16;
      currentCatch = pickCatch();
      isFighting = false;
      fightTimer = currentCatch.kind === 'fish'
        ? currentCatch.spec.fightInterval[0] + Math.random() * (currentCatch.spec.fightInterval[1] - currentCatch.spec.fightInterval[0])
        : 99;
      ambientAudio?.playFishingHook?.();
      spawnSplash(bobberPos.x, bobberPos.y, bobberPos.z, 3.6);
    } else if (phase === 'REELING') {
      isHolding = true;
    }
  }

  function handlePointerUp() {
    if (!active) return;
    if (phase === 'AIMING' && isHolding) {
      isHolding = false;
      // Launch bobber in parabolic arc
      const castDist = 12 + THREE.MathUtils.clamp(aimCharge / 1.4, 0, 1) * 14;
      totalDist = castDist;
      const castYaw = OFFSHORE_BASE_YAW + headYaw * 0.65;
      _fwd.set(-Math.sin(castYaw), 0, -Math.cos(castYaw));
      rodTipLocal.applyMatrix4(rodPivot.matrixWorld);
      castStart.copy(rodTipLocal);
      castEnd.set(
        OFFSHORE_POS.x + _fwd.x * castDist,
        0,
        OFFSHORE_POS.z + _fwd.z * castDist,
      );
      castTime = 0;
      phase = 'CAST_FLIGHT';
      bobberGroup.visible = true;
      bobberPos.copy(castStart);
      ambientAudio?.playFishingCast?.();
    } else {
      isHolding = false;
    }
  }

  function releaseCatch() {
    if (phase !== 'CAUGHT') return;
    if (!mobile && !uiOverlay?.isMenuOpen?.()) {
      player.lockPointer?.();
    }
    phase = 'RELEASE';
    releaseTimer = 0;
    releaseSplashed = false;
    releaseStartPos.copy(previewAnchor.position);
    releaseStartYaw = previewAnchor.rotation.y;

    camera.getWorldDirection(_fwd);
    const hLen = Math.hypot(_fwd.x, _fwd.z) || 1;
    releaseTargetPos.set(
      OFFSHORE_POS.x + (_fwd.x / hLen) * 4.4,
      waveHeights[4],
      OFFSHORE_POS.z + (_fwd.z / hLen) * 4.4,
    );

    if (currentCatch?.kind === 'litter') {
      ambientAudio?.playChime?.();
      uiOverlay?.updateFishingState?.({
        phase: 'RELEASE',
        prompt: 'Cleared from the bay!',
        mobLabel: '',
        progress: 1,
        tension: 0,
        aimPower: 0,
        fighting: false,
      });
    } else {
      uiOverlay?.updateFishingState?.({
        phase: 'RELEASE',
        prompt: `Releasing ${currentCatch?.spec?.localName || 'catch'} back to sea...`,
        mobLabel: '',
        progress: 1,
        tension: 0,
        aimPower: 0,
        fighting: false,
      });
    }
  }

  function update(dt, elapsed) {
    // Handle sky-look cinematic transitions
    if (transPhase !== 'none') {
      transT += dt;
      if (transPhase === 'enter_up') {
        const u = Math.min(1, transT / 1.05);
        const s = u * u * (3 - 2 * u);
        camera.rotation.order = 'YXZ';
        camera.rotation.x = THREE.MathUtils.lerp(player.pitch, 1.15, s);
        uiOverlay?.setFishingVeil?.(s);
        if (u >= 1) {
          transPhase = 'enter_peak';
          transT = 0;
          finishEnterPeak();
        }
        return;
      }
      if (transPhase === 'enter_peak') {
        if (transT >= 0.35) {
          transPhase = 'enter_down';
          transT = 0;
        }
        return;
      }
      if (transPhase === 'enter_down') {
        const u = Math.min(1, transT / 1.0);
        const s = u * u * (3 - 2 * u);
        uiOverlay?.setFishingVeil?.(1 - s);
        const avgWave = (waveHeights[0] + waveHeights[1] + waveHeights[2] + waveHeights[3]) * 0.25;
        boatY = Math.max(avgWave, (waveHeights[0] + waveHeights[1]) * 0.5) + 0.34;
        boatGroup.position.y = boatY;
        camera.position.set(OFFSHORE_POS.x, boatGroup.position.y + 1.48, OFFSHORE_POS.z + 0.12);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = OFFSHORE_BASE_YAW;
        camera.rotation.x = THREE.MathUtils.lerp(1.15, 0.04, s);
        if (u >= 1) {
          transPhase = 'none';
          uiOverlay?.setFishingVeil?.(0);
          if (!mobile && !uiOverlay?.isFishingModalOpen?.()) {
            player.lockPointer?.();
          }
        }
        return;
      }
      if (transPhase === 'exit_up') {
        const u = Math.min(1, transT / 0.95);
        const s = u * u * (3 - 2 * u);
        camera.rotation.order = 'YXZ';
        camera.rotation.x = THREE.MathUtils.lerp(headPitch, 1.15, s);
        uiOverlay?.setFishingVeil?.(s);
        if (u >= 1) {
          transPhase = 'exit_peak';
          transT = 0;
          finishExitPeak();
        }
        return;
      }
      if (transPhase === 'exit_peak') {
        if (transT >= 0.3) {
          transPhase = 'exit_down';
          transT = 0;
        }
        return;
      }
      if (transPhase === 'exit_down') {
        const u = Math.min(1, transT / 0.95);
        const s = u * u * (3 - 2 * u);
        uiOverlay?.setFishingVeil?.(1 - s);
        camera.rotation.order = 'YXZ';
        camera.rotation.x = THREE.MathUtils.lerp(1.15, -0.025, s);
        if (u >= 1) {
          transPhase = 'none';
          uiOverlay?.setFishingVeil?.(0);
          player.setEnabled(true);
          if (!mobile && !uiOverlay?.isMenuOpen?.()) {
            player.engage?.();
          }
        }
        return;
      }
    }

    if (!active) return;

    // Smooth 4-point wave bobbing (keep hull buoyant above wave crests)
    const avgY = (waveHeights[0] + waveHeights[1] + waveHeights[2] + waveHeights[3]) * 0.25;
    const targetY = Math.max(avgY, (waveHeights[0] + waveHeights[1]) * 0.5) + 0.34;
    const targetPitch = Math.atan2(waveHeights[0] - waveHeights[1], 5.0) * 0.55;
    const targetRoll = Math.atan2(waveHeights[2] - waveHeights[3], 1.4) * 0.45;
    const damp = 1 - Math.exp(-dt * 4.5);
    boatY = THREE.MathUtils.lerp(boatY, targetY, damp);
    boatPitch = THREE.MathUtils.lerp(boatPitch, targetPitch, damp);
    boatRoll = THREE.MathUtils.lerp(boatRoll, targetRoll, damp);

    boatGroup.position.set(OFFSHORE_POS.x, boatY, OFFSHORE_POS.z);
    boatGroup.rotation.set(boatPitch, OFFSHORE_BASE_YAW, boatRoll, 'YXZ');

    // Smooth seated head-look
    const headDamp = 1 - Math.exp(-dt * 14);
    headYaw = THREE.MathUtils.lerp(headYaw, targetHeadYaw, headDamp);
    headPitch = THREE.MathUtils.lerp(headPitch, targetHeadPitch, headDamp);

    camera.position.set(
      OFFSHORE_POS.x,
      boatGroup.position.y + 1.48,
      OFFSHORE_POS.z,
    );
    _euler.set(headPitch + boatPitch * 0.35, OFFSHORE_BASE_YAW + headYaw, boatRoll * 0.25, 'YXZ');
    camera.quaternion.setFromEuler(_euler);

    // Rod follows gentle subset of player look
    rodPivot.rotation.y = THREE.MathUtils.clamp(headYaw * 0.45, -0.75, 0.75);

    // Fishing gameplay state machine
    let backFlex = 0;
    let bendDown = 0.06;
    let vib = 0;

    if (phase === 'AIMING') {
      aimCharge = Math.min(1.4, aimCharge + dt);
      backFlex = Math.min(1, aimCharge / 1.4);
      uiOverlay?.updateFishingState?.({
        phase: 'AIMING',
        prompt: 'Release to throw your line!',
        mobLabel: 'Release!',
        progress: 0,
        tension: 0,
        aimPower: backFlex,
        fighting: false,
      });
    } else if (phase === 'CAST_FLIGHT') {
      castTime += dt * 1.45;
      const u = Math.min(1, castTime);
      bobberPos.lerpVectors(castStart, castEnd, u);
      bobberPos.y = THREE.MathUtils.lerp(castStart.y, waveHeights[4], u) + 4 * 2.4 * u * (1 - u);
      bobberGroup.position.copy(bobberPos);
      if (u >= 1) {
        phase = 'WAITING';
        waitTimer = 0;
        waitDuration = 2.5 + Math.pow(Math.random(), 0.85) * 11.0;
        nibbleCount = 0;
        nextNibbleAt = waitDuration > 6.0
          ? waitDuration - (2.2 + Math.random() * 1.3)
          : waitDuration + 10;
        spawnSplash(bobberPos.x, waveHeights[4], bobberPos.z, 2.8);
        ambientAudio?.playSplash?.(0);
      }
      uiOverlay?.updateFishingState?.({
        phase: 'WAITING',
        prompt: 'Line out — watch the bobber...',
        mobLabel: 'Watching...',
        progress: 0,
        tension: 0,
        aimPower: 0,
        fighting: false,
      });
    } else if (phase === 'WAITING') {
      waitTimer += dt;
      bobberPos.y = waveHeights[4] + Math.sin(elapsed * 3.1) * 0.025;
      if (waitTimer >= nextNibbleAt && nibbleCount < 2) {
        nibbleCount++;
        nextNibbleAt = nibbleCount === 1 && waitDuration > 9.0
          ? waitDuration - (0.9 + Math.random() * 0.5)
          : waitDuration + 10;
        bobberPos.y -= 0.08;
        spawnSplash(bobberPos.x, waveHeights[4], bobberPos.z, 1.8);
        ambientAudio?.playSplash?.(-1);
        fishShadow.visible = true;
      }
      if (fishShadow.visible) {
        const ang = elapsed * 2.1;
        fishShadow.position.set(
          bobberPos.x + Math.cos(ang) * 0.55,
          waveHeights[4] - 0.25,
          bobberPos.z + Math.sin(ang) * 0.55,
        );
        fishShadow.rotation.z = -ang;
      }
      bobberGroup.position.copy(bobberPos);
      if (waitTimer >= waitDuration) {
        phase = 'BITE';
        biteTimer = 2.5;
        spawnSplash(bobberPos.x, waveHeights[4], bobberPos.z, 3.8);
        ambientAudio?.playFishingBite?.();
      }
      uiOverlay?.updateFishingState?.({
        phase: 'WAITING',
        prompt: 'Watch the floating bobber for a bite...',
        mobLabel: 'Waiting...',
        progress: 0,
        tension: 0,
        aimPower: 0,
        fighting: false,
      });
    } else if (phase === 'BITE') {
      biteTimer -= dt;
      bobberPos.y = waveHeights[4] - 0.22 + Math.sin(elapsed * 22) * 0.04;
      bobberGroup.position.copy(bobberPos);
      bendDown = 0.24;
      vib = Math.sin(elapsed * 26);
      uiOverlay?.updateFishingState?.({
        phase: 'BITE',
        prompt: 'A fish bit! Click / Tap now!',
        mobLabel: 'Tap Now!',
        progress: 0,
        tension: 0.2,
        aimPower: 0,
        fighting: false,
      });
      if (biteTimer <= 0) {
        resetFishingCycle('Missed the bite — hold to throw your line again');
      }
    } else if (phase === 'REELING') {
      const isFish = currentCatch?.kind === 'fish';
      if (isFish) {
        fightTimer -= dt;
        if (fightTimer <= 0) {
          isFighting = !isFighting;
          const range = isFighting ? currentCatch.spec.fightDur : currentCatch.spec.fightInterval;
          fightTimer = range[0] + Math.random() * (range[1] - range[0]);
          if (isFighting) spawnSplash(bobberPos.x, waveHeights[4], bobberPos.z, 3.5);
        }
      }

      if (isFighting) {
        fightSplashTimer -= dt;
        if (fightSplashTimer <= 0) {
          fightSplashTimer = 0.34;
          spawnSplash(bobberPos.x, waveHeights[4], bobberPos.z, 2.7);
        }
      }

      if (isHolding) {
        const rate = isFish ? currentCatch.spec.reelRate : 0.42;
        reelProgress = Math.min(1, reelProgress + (isFighting ? rate * 0.25 : rate) * dt);
        const rise = isFish ? currentCatch.spec.tensionRise : 0.18;
        lineTension = Math.min(1.05, lineTension + (isFighting ? rise * 1.65 : rise * 0.32) * dt);
        reelGroup.rotation.x -= dt * 14;
        reelTickTimer -= dt;
        if (reelTickTimer <= 0) {
          reelTickTimer = 0.11;
          ambientAudio?.playReelTick?.();
        }
      } else {
        lineTension = Math.max(0, lineTension - dt * 0.68);
        reelProgress = Math.max(0.02, reelProgress - (isFighting ? 0.045 : 0.015) * dt);
      }

      // Move bobber closer toward boat as reelProgress increases
      const curDist = THREE.MathUtils.lerp(totalDist, 2.8, reelProgress);
      const dirX = castEnd.x - OFFSHORE_POS.x;
      const dirZ = castEnd.z - OFFSHORE_POS.z;
      const dLen = Math.hypot(dirX, dirZ) || 1;
      const thrash = isFighting ? Math.sin(elapsed * 24) * 0.55 : 0;
      bobberPos.set(
        OFFSHORE_POS.x + (dirX / dLen) * curDist + (-dirZ / dLen) * thrash,
        waveHeights[4] - (isFighting ? 0.18 : 0.08),
        OFFSHORE_POS.z + (dirZ / dLen) * curDist + (dirX / dLen) * thrash,
      );
      bobberGroup.position.copy(bobberPos);
      fishShadow.visible = true;
      fishShadow.position.set(bobberPos.x, waveHeights[4] - 0.28, bobberPos.z);

      bendDown = 0.25 + lineTension * 0.72;
      vib = isFighting ? Math.sin(elapsed * 32) : (isHolding ? Math.sin(elapsed * 16) * 0.35 : 0);

      uiOverlay?.updateFishingState?.({
        phase: 'REELING',
        prompt: isFighting
          ? 'Fish splashing! Let go until it calms!'
          : 'Hold to pull the fish in — let go when it splashes red!',
        mobLabel: isFighting ? 'Let Go!' : 'Hold to Reel',
        progress: reelProgress,
        tension: Math.min(1, lineTension),
        aimPower: 0,
        fighting: isFighting,
      });

      if (lineTension >= 1.0) {
        ambientAudio?.playSplash?.(-2);
        resetFishingCycle('It slipped free — throw your line again anytime');
      } else if (reelProgress >= 1.0) {
        phase = 'SHOWCASE';
        showcaseTimer = 0;
        isHolding = false;
        bobberGroup.visible = false;
        fishShadow.visible = false;
        ambientAudio?.playSeaGlassSparkle?.();

        if (currentCatch.kind === 'fish') {
          caughtSpecies.add(currentCatch.spec.id);
          bestWeights[currentCatch.spec.id] = Math.max(
            bestWeights[currentCatch.spec.id] || 0,
            currentCatch.weight,
          );
          previewMesh = buildProceduralFishMesh(currentCatch.spec, patchProp);
          showcaseScale = THREE.MathUtils.clamp(0.82 / Math.max(0.45, currentCatch.spec.scale[2]), 0.58, 1.35);
          showcaseDist = 1.48;
        } else {
          litterCaughtOnce = true;
          previewMesh = buildLitterSnagMesh(patchProp);
          showcaseScale = 1.1;
          showcaseDist = 1.38;
          if (cleanup?.collectBonus) {
            const cRes = cleanup.collectBonus();
            uiOverlay?.updateCleanupCount?.(cRes.collected, cRes.total);
          }
        }
        previewAnchor.add(previewMesh);
        previewAnchor.scale.setScalar(showcaseScale);
        previewAnchor.rotation.set(0, 0, 0);
        showcaseLiftStart.set(bobberPos.x, waveHeights[4] - 0.1, bobberPos.z);
        previewAnchor.position.copy(showcaseLiftStart);
        previewAnchor.visible = true;

        uiOverlay?.updateFishingState?.({
          phase: 'SHOWCASE',
          prompt: currentCatch.kind === 'fish'
            ? `Caught: ${currentCatch.spec.localName}!`
            : 'Cleared drifted ocean litter!',
          mobLabel: '',
          progress: 1,
          tension: 0,
          aimPower: 0,
          fighting: false,
        });
      }
    } else if (phase === 'SHOWCASE') {
      showcaseTimer += dt;
      const liftU = Math.min(1, showcaseTimer / 0.45);
      const liftEase = 1 - Math.pow(1 - liftU, 3);
      camera.getWorldDirection(_fwd);
      camera.getWorldPosition(showcaseTargetPos).addScaledVector(_fwd, showcaseDist);
      showcaseTargetPos.y -= 0.06;
      showcaseTargetPos.y += Math.sin(elapsed * 3.4) * 0.03;

      previewAnchor.position.lerpVectors(showcaseLiftStart, showcaseTargetPos, liftEase);
      previewAnchor.rotation.y = (showcaseTimer / 2.4) * Math.PI * 2 * 1.25;
      previewAnchor.rotation.z = Math.sin(elapsed * 8.5) * 0.07;
      previewAnchor.rotation.x = 0;

      if (showcaseTimer >= 2.4) {
        phase = 'CAUGHT';
        document.exitPointerLock?.();
        uiOverlay?.showFishingCatch?.(currentCatch, caughtSpecies.size, { ...bestWeights });
      }
    } else if (phase === 'CAUGHT') {
      // Position 3D catch preview gently hovering in front of camera behind Catch Card
      camera.getWorldDirection(_fwd);
      camera.getWorldPosition(previewAnchor.position).addScaledVector(_fwd, showcaseDist);
      previewAnchor.position.y -= 0.06;
      previewAnchor.rotation.y += dt * 0.85;
      previewAnchor.rotation.z = Math.sin(elapsed * 3.2) * 0.06;
    } else if (phase === 'RELEASE') {
      releaseTimer += dt;
      if (currentCatch?.kind === 'litter') {
        const u = Math.min(1, releaseTimer / 0.55);
        previewAnchor.position.y = releaseStartPos.y + u * 0.8;
        previewAnchor.scale.setScalar(showcaseScale * Math.max(0.01, 1 - u));
        previewAnchor.rotation.y = releaseStartYaw + u * Math.PI;
        if (u >= 1) resetFishingCycle();
      } else {
        if (releaseTimer < 0.35) {
          // Crisp 0.35s clear view before arcing into the waves
          previewAnchor.position.y = releaseStartPos.y + Math.sin(elapsed * 3.4) * 0.02;
          previewAnchor.rotation.y = releaseStartYaw + releaseTimer * 0.6;
        } else if (releaseTimer < 1.0) {
          const u = (releaseTimer - 0.35) / 0.65;
          const waveY = waveHeights[4];
          previewAnchor.position.x = THREE.MathUtils.lerp(releaseStartPos.x, releaseTargetPos.x, u);
          previewAnchor.position.z = THREE.MathUtils.lerp(releaseStartPos.z, releaseTargetPos.z, u);
          previewAnchor.position.y = THREE.MathUtils.lerp(releaseStartPos.y, waveY, u) + 4 * 0.55 * u * (1 - u);
          previewAnchor.rotation.x = THREE.MathUtils.lerp(0, -1.05, u);
          previewAnchor.rotation.z = Math.sin(elapsed * 10) * 0.08;
        } else {
          if (!releaseSplashed) {
            releaseSplashed = true;
            spawnSplash(releaseTargetPos.x, waveHeights[4], releaseTargetPos.z, 3.4);
            ambientAudio?.playReleaseSplash?.();
          }
          const v = Math.min(1, (releaseTimer - 1.0) / 0.35);
          previewAnchor.position.x = releaseTargetPos.x + (releaseTargetPos.x - releaseStartPos.x) * 0.25 * v;
          previewAnchor.position.z = releaseTargetPos.z + (releaseTargetPos.z - releaseStartPos.z) * 0.25 * v;
          previewAnchor.position.y = waveHeights[4] - v * 0.72;
          previewAnchor.scale.setScalar(showcaseScale * (1 - v * 0.94));
          if (v >= 1) resetFishingCycle();
        }
      }
    }

    updateRodGeometry(backFlex, bendDown, 0, vib);

    // Update fishing line from rod tip to bobber
    if (bobberGroup.visible) {
      fishingLine.visible = true;
      rodPivot.updateMatrixWorld(true);
      rodTipWorld.copy(rodTipLocal).applyMatrix4(rodPivot.matrixWorld);
      const sag = (phase === 'WAITING') ? 0.32 : 0.04;
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const x = THREE.MathUtils.lerp(rodTipWorld.x, bobberPos.x, t);
        const y = THREE.MathUtils.lerp(rodTipWorld.y, bobberPos.y + 0.12, t) - Math.sin(t * Math.PI) * sag;
        const z = THREE.MathUtils.lerp(rodTipWorld.z, bobberPos.z, t);
        linePts[i * 3] = x;
        linePts[i * 3 + 1] = y;
        linePts[i * 3 + 2] = z;
      }
      lineGeo.getAttribute('position').needsUpdate = true;
    } else {
      fishingLine.visible = false;
    }

    // Update splash rings
    for (const s of splashPool) {
      if (!s.active) continue;
      s.age += dt;
      const p = Math.min(1, s.age / 1.4);
      s.mesh.scale.setScalar(0.5 + p * s.maxScale);
      s.mesh.material.opacity = 0.65 * (1 - p) * (1 - p);
      if (p >= 1) {
        s.active = false;
        s.mesh.visible = false;
      }
    }
  }

  return {
    isActive: () => active,
    isTransitioning: () => transPhase !== 'none',
    startEnter,
    startExit,
    lookDelta,
    handlePointerDown,
    handlePointerUp,
    releaseCatch,
    getCaughtIds: () => Array.from(caughtSpecies),
    getBestWeights: () => ({ ...bestWeights }),
    getWaterQueryPoints,
    setWaveHeights,
    update,
  };
}
