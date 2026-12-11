import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { miramarHeight, miramarShoreX } from './miramarLayout.js';

function makeRand(seed = 613) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function makeSeagrassClumpGeometry() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const h = 0.55 + (i % 3) * 0.22;
    const g = new THREE.PlaneGeometry(0.08, h, 1, 4);
    g.translate(0, h * 0.5, 0);
    const pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const y = pos.getY(k);
      const t = y / h;
      pos.setZ(k, pos.getZ(k) + t * t * 0.14);
      pos.setX(k, pos.getX(k) * (1 - t * 0.75));
    }
    g.rotateY((i / 5) * Math.PI * 2);
    g.translate((i - 2) * 0.04, 0, ((i % 2) - 0.5) * 0.06);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function makeFishGeometry() {
  const body = new THREE.SphereGeometry(0.08, 8, 6);
  body.scale(0.55, 0.9, 2.4);
  const tail = new THREE.ConeGeometry(0.075, 0.14, 4);
  tail.rotateX(Math.PI / 2);
  tail.scale(0.35, 1.0, 1.0);
  tail.translate(0, 0, 0.22);
  const merged = mergeGeometries([body, tail], false);
  body.dispose();
  tail.dispose();
  merged.computeVertexNormals();
  return merged;
}

function makeOliveRidleyTurtle(patchProp, scale = 1.0) {
  const turtle = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x3b4f32, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x526342, roughness: 0.75 });
  patchProp(shellMat);
  patchProp(skinMat);

  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), shellMat);
  shell.scale.set(0.88, 0.38, 1.18);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), skinMat);
  head.scale.set(0.85, 0.75, 1.25);
  head.position.set(0, -0.02, -0.58);

  const flipGeoL = new THREE.BoxGeometry(0.56, 0.035, 0.18);
  flipGeoL.translate(-0.28, 0, 0);
  const flipL = new THREE.Mesh(flipGeoL, skinMat);
  flipL.position.set(-0.28, -0.04, -0.22);
  flipL.rotation.y = 0.25;

  const flipGeoR = new THREE.BoxGeometry(0.56, 0.035, 0.18);
  flipGeoR.translate(0.28, 0, 0);
  const flipR = new THREE.Mesh(flipGeoR, skinMat);
  flipR.position.set(0.28, -0.04, -0.22);
  flipR.rotation.y = -0.25;

  const rearGeo = new THREE.BoxGeometry(0.24, 0.03, 0.14);
  const rearL = new THREE.Mesh(rearGeo, skinMat);
  rearL.position.set(-0.2, -0.06, 0.48);
  rearL.rotation.y = 0.4;
  const rearR = new THREE.Mesh(rearGeo, skinMat);
  rearR.position.set(0.2, -0.06, 0.48);
  rearR.rotation.y = -0.4;

  turtle.add(shell, head, flipL, flipR, rearL, rearR);
  turtle.scale.setScalar(scale);
  return { turtle, flipL, flipR };
}

export function createUnderwaterLife({ patchProp }) {
  const group = new THREE.Group();
  const rand = makeRand(613);
  const swayUniform = { value: 0 };

  // --- 1. Deep-Water Seagrass Only (>= 30m offshore & groundY <= -2.6m) ---
  const grassCount = 240;
  const grassGeo = makeSeagrassClumpGeometry();
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  patchProp(grassMat);
  const origGrassCompile = grassMat.onBeforeCompile;
  grassMat.onBeforeCompile = (shader, renderer) => {
    origGrassCompile(shader, renderer);
    shader.uniforms.uSwayTime = swayUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSwayTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float tip = clamp(position.y / 0.9, 0.0, 1.0);
        transformed.x += sin(uSwayTime * 1.6 + position.z * 3.0) * 0.12 * tip;`
      );
  };
  grassMat.customProgramCacheKey = () => 'gelatin-prop-seagrass';

  const seagrass = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  seagrass.castShadow = false;
  seagrass.receiveShadow = true;

  const m4 = new THREE.Matrix4();
  const qt = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();

  for (let i = 0; i < grassCount; i++) {
    const z = -16 - rand() * 84;
    const x = miramarShoreX(z) + 32 + rand() * 32; // >= 32m offshore
    const gy = miramarHeight(x, z);
    if (gy > -2.6 || gy < -6.5) {
      sc.set(0, 0, 0);
      m4.compose(new THREE.Vector3(0, -25, 0), qt, sc);
      seagrass.setMatrixAt(i, m4);
      continue;
    }
    eu.set(0, rand() * Math.PI * 2, 0);
    sc.setScalar(0.8 + rand() * 0.85);
    m4.compose(new THREE.Vector3(x, gy - 0.03, z), qt.setFromEuler(eu), sc);
    seagrass.setMatrixAt(i, m4);
    col.setHSL(0.24 + (rand() - 0.5) * 0.06, 0.42, 0.24 + rand() * 0.12);
    seagrass.setColorAt(i, col);
  }
  seagrass.instanceMatrix.needsUpdate = true;
  if (seagrass.instanceColor) seagrass.instanceColor.needsUpdate = true;
  group.add(seagrass);

  // --- 2. Deep-Water Goan Fish Schools (45 Indian Mackerel, strictly <= -0.95m) ---
  const fishCount = 45;
  const fishMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.65,
  });
  patchProp(fishMat);
  const fishMesh = new THREE.InstancedMesh(makeFishGeometry(), fishMat, fishCount);
  fishMesh.castShadow = false;

  const schoolCenters = [
    { cx: miramarShoreX(-32) + 42, cz: -32, y: -2.0, r: 8, speed: 0.34 },
    { cx: miramarShoreX(-62) + 46, cz: -62, y: -2.3, r: 10, speed: -0.28 },
    { cx: miramarShoreX(-88) + 48, cz: -88, y: -2.1, r: 9, speed: 0.30 },
  ];
  const fishData = [];
  for (let i = 0; i < fishCount; i++) {
    const sIdx = i % schoolCenters.length;
    fishData.push({
      school: schoolCenters[sIdx],
      angleOffset: (i / 15) * Math.PI * 2 + (rand() - 0.5) * 0.4,
      radOffset: (rand() - 0.5) * 3.0,
      yOffset: (rand() - 0.5) * 0.5,
      scale: 0.85 + rand() * 0.55,
    });
    col.setHex(i % 4 === 0 ? 0xd9b86c : 0xa8c2cf);
    fishMesh.setColorAt(i, col);
  }
  if (fishMesh.instanceColor) fishMesh.instanceColor.needsUpdate = true;
  group.add(fishMesh);

  // --- 3. Deep-Water Olive Ridley Sea Turtle (strictly >= 34m offshore & <= -0.95m) ---
  const turtleRig = makeOliveRidleyTurtle(patchProp, 1.0);
  group.add(turtleRig.turtle);

  // --- 4. 4 Tiny Baby Olive Ridley Hatchlings on the Beach (~0.18m long) ---
  const hatchlingConfigs = [
    { z: -24, phase: 0 },
    { z: -46, phase: 11 },
    { z: -66, phase: 22 },
    { z: -88, phase: 33 },
  ];
  const hatchlings = hatchlingConfigs.map((cfg) => {
    const rig = makeOliveRidleyTurtle(patchProp, 0.16);
    rig.turtle.rotation.y = -Math.PI * 0.5; // face +X toward the sea
    group.add(rig.turtle);
    return { ...rig, cfg };
  });

  // --- 5. 3 Deep-Water Sea-Glass Treasures (groundY <= -2.6m) with Shimmer & Bubbles ---
  const glassSpots = [
    { z: -28, dx: 38, color: 0x3ad6a8 },
    { z: -58, dx: 42, color: 0x45d1e6 },
    { z: -86, dx: 46, color: 0x52e09b },
  ];
  const glassGeo = new THREE.OctahedronGeometry(0.18, 0);
  const causticRingGeo = new THREE.RingGeometry(0.24, 0.34, 18);
  const bubbleGeo = new THREE.SphereGeometry(0.032, 6, 5);

  const glassItems = glassSpots.map((sp, i) => {
    const gx = miramarShoreX(sp.z) + sp.dx;
    const gy = miramarHeight(gx, sp.z);
    const holder = new THREE.Group();
    holder.position.set(gx, gy + 0.14, sp.z);

    const mat = new THREE.MeshStandardMaterial({
      color: sp.color,
      emissive: 0x4de8c8,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.15,
    });
    patchProp(mat);
    const mesh = new THREE.Mesh(glassGeo, mat);
    mesh.scale.set(1.2, 0.58, 0.95);
    mesh.rotation.set(0.2, i * 1.1, 0.15);
    holder.add(mesh);

    // Subtle rotating caustic glint ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xa8fff0,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(causticRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.06;
    holder.add(ring);

    // Rising stream of 5 soft shimmering underwater light bubbles
    const bubbleMat = new THREE.MeshBasicMaterial({
      color: 0xc2fff4,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const bubbles = Array.from({ length: 5 }, (_, bi) => {
      const b = new THREE.Mesh(bubbleGeo, bubbleMat);
      holder.add(b);
      return { mesh: b, phase: bi * 0.2 };
    });

    group.add(holder);
    return { id: i, holder, mesh, ring, ringMat, bubbles, collected: false };
  });

  let glassFound = 0;
  let hoveredGlass = null;
  const _camDir = new THREE.Vector3();
  const _toGlass = new THREE.Vector3();

  function update(camera, elapsed) {
    swayUniform.value = elapsed;

    // Update deep-water fish schools (clamped strictly between groundY + 0.65 and -0.95)
    for (let i = 0; i < fishCount; i++) {
      const f = fishData[i];
      const s = f.school;
      const a = elapsed * s.speed + f.angleOffset;
      const r = s.r + f.radOffset;
      const fx = Math.max(miramarShoreX(s.cz) + 30, s.cx + Math.cos(a) * r);
      const fz = s.cz + Math.sin(a) * r;
      const gy = miramarHeight(fx, fz);
      const targetY = s.y + f.yOffset + Math.sin(elapsed * 2 + i) * 0.12;
      const fy = Math.min(-0.95, Math.max(gy + 0.65, targetY));
      const heading = (s.speed > 0 ? -a : -a + Math.PI) + Math.sin(elapsed * 10 + i) * 0.08;
      eu.set(0, heading, 0);
      sc.setScalar(f.scale);
      m4.compose(new THREE.Vector3(fx, fy, fz), qt.setFromEuler(eu), sc);
      fishMesh.setMatrixAt(i, m4);
    }
    fishMesh.instanceMatrix.needsUpdate = true;

    // Update adult Olive Ridley turtle in deep offshore shelf (<= -0.95m)
    const ta = elapsed * 0.08;
    const tz = -58 + Math.sin(ta) * 24;
    const tx = miramarShoreX(tz) + 46 + Math.cos(ta) * 10;
    const tGround = miramarHeight(tx, tz);
    const ty = Math.min(-0.95, Math.max(tGround + 0.65, -2.0 + Math.sin(elapsed * 0.6) * 0.25));
    turtleRig.turtle.position.set(tx, ty, tz);
    turtleRig.turtle.rotation.y = -ta;
    const stroke = Math.sin(elapsed * 1.9);
    turtleRig.flipL.rotation.z = stroke * 0.42;
    turtleRig.flipR.rotation.z = -stroke * 0.42;

    // Update 4 Baby Olive Ridley hatchlings crawling from dry sand into the surf
    for (const h of hatchlings) {
      const cycleLen = 46; // 36s crawl+swim, 10s hidden before respawn
      const t = (elapsed + h.cfg.phase) % cycleLen;
      if (t > 36) {
        h.turtle.visible = false;
        continue;
      }
      h.turtle.visible = true;
      const u = t / 36;
      const shoreX = miramarShoreX(h.cfg.z);
      const startX = shoreX - 10.5;
      const endX = shoreX + 18.0;
      const hx = startX + (endX - startX) * u;
      const hz = h.cfg.z + Math.sin(u * 12) * 0.35;
      const groundY = miramarHeight(hx, hz);
      const inWater = groundY < -0.08;
      const hy = inWater ? Math.max(groundY + 0.05, -0.14) : groundY + 0.04;
      h.turtle.position.set(hx, hy, hz);
      h.turtle.rotation.y = -Math.PI * 0.5 + Math.cos(u * 12) * 0.12;
      const flap = Math.sin(elapsed * (inWater ? 8.0 : 5.5) + h.cfg.phase) * 0.48;
      h.flipL.rotation.z = flap;
      h.flipR.rotation.z = -flap;
    }

    // Check Sea Glass shimmer, proximity distance & generous 3.5m look target
    camera.getWorldDirection(_camDir);
    let best = null;
    let bestD = 3.5;
    let nearestDist = Infinity;
    for (const g of glassItems) {
      if (g.collected) continue;
      g.mesh.rotation.y += 0.012;
      g.ring.rotation.z = elapsed * 0.8 + g.id;
      g.ringMat.opacity = 0.32 + 0.22 * Math.sin(elapsed * 2.8 + g.id);

      for (const b of g.bubbles) {
        const bt = (elapsed * 0.38 + b.phase) % 1;
        b.mesh.position.set(Math.sin(bt * 6 + g.id) * 0.08, 0.05 + bt * 1.85, Math.cos(bt * 5) * 0.08);
        b.mesh.scale.setScalar(1 - bt * 0.45);
      }

      _toGlass.subVectors(g.holder.position, camera.position);
      const d = _toGlass.length();
      if (d < nearestDist) nearestDist = d;
      if (d < bestD) {
        _toGlass.divideScalar(d || 1);
        if (_camDir.dot(_toGlass) > 0.68) {
          bestD = d;
          best = g;
        }
      }
    }
    hoveredGlass = best;
    return { hoveredGlass, nearestDist };
  }

  function collectHoveredGlass() {
    if (!hoveredGlass || hoveredGlass.collected) return null;
    hoveredGlass.collected = true;
    hoveredGlass.holder.visible = false;
    hoveredGlass = null;
    glassFound++;
    return { found: glassFound, total: glassItems.length };
  }

  function reset() {
    glassFound = 0;
    hoveredGlass = null;
    for (const g of glassItems) {
      g.collected = false;
      g.holder.visible = true;
    }
  }

  return { group, update, collectHoveredGlass, reset, getGlassCount: () => ({ found: glassFound, total: glassItems.length }) };
}
