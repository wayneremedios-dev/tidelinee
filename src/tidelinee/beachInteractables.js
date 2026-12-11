import * as THREE from 'three';
import { MIRAMAR, miramarHeight, miramarShoreX } from './miramarLayout.js';

function makeBeachBallTexture(panels) {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const pw = w / panels.length;
  panels.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * pw, 0, pw + 1, h);
  });

  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(0, 0, w, h * 0.14);
  ctx.fillRect(0, h * 0.86, w, h * 0.14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBeachInteractables({ patchProp, reflectionLayer = 1 }) {
  const group = new THREE.Group();
  const radius = 0.32;
  const ballGeo = new THREE.SphereGeometry(radius, 24, 18);

  const createBall = (x, z, palette) => {
    const mat = new THREE.MeshStandardMaterial({
      map: makeBeachBallTexture(palette),
      roughness: 0.28,
      metalness: 0.02,
    });
    patchProp(mat);
    const mesh = new THREE.Mesh(ballGeo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.layers.enable(reflectionLayer);
    group.add(mesh);

    const pos = new THREE.Vector3(x, miramarHeight(x, z) + radius, z);
    mesh.position.copy(pos);
    return {
      mesh,
      pos,
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
    };
  };

  // 1. Existing sandbar ball + 2. Early beach stretch ball (turquoise/coral/white)
  const balls = [
    createBall(MIRAMAR.sandbar.x - 1.5, MIRAMAR.sandbar.z + 1.4, ['#f4f1ea', '#d6453a', '#f4f1ea', '#2b6cb0', '#f4f1ea', '#e8b535']),
    createBall(5.8, -34.0, ['#f4f1ea', '#27a39f', '#f4f1ea', '#e86a4f', '#f4f1ea', '#2b5e7a']),
  ];

  // 6 organically sculpted smooth coastal river pebbles nestled beside the rocks near the stairs
  const pebbleGeo = new THREE.IcosahedronGeometry(0.085, 1);
  const pPos = pebbleGeo.attributes.position;
  for (let k = 0; k < pPos.count; k++) {
    pPos.setY(k, pPos.getY(k) * 0.38);
    pPos.setX(k, pPos.getX(k) * (1 + 0.14 * Math.sin(k * 1.7)));
  }
  pebbleGeo.computeVertexNormals();

  const pebbleTones = [0x7e7a70, 0x928878, 0x6b6760, 0x878175, 0x998e7c, 0x747068];
  const pileX = -0.45;
  const pileZ = -8.5;
  const pileY = miramarHeight(pileX, pileZ);
  const pebbleGroup = new THREE.Group();
  pebbleGroup.position.set(pileX, pileY + 0.02, pileZ);
  for (let i = 0; i < 6; i++) {
    const pMat = new THREE.MeshStandardMaterial({ color: pebbleTones[i], roughness: 0.58 });
    patchProp(pMat);
    const pMesh = new THREE.Mesh(pebbleGeo, pMat);
    const a = (i / 6) * Math.PI * 2;
    pMesh.position.set(Math.cos(a) * 0.16, (i % 2) * 0.012, Math.sin(a) * 0.14);
    pMesh.rotation.set(0.08 * (i % 3), i * 1.1, 0.05);
    pMesh.scale.setScalar(0.85 + (i % 3) * 0.18);
    pebbleGroup.add(pMesh);
  }
  group.add(pebbleGroup);

  // Active skipping stone & expanding water-ripple ring pool
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7c786e, roughness: 0.55 });
  patchProp(stoneMat);
  const activeStone = new THREE.Mesh(pebbleGeo, stoneMat);
  activeStone.visible = false;
  group.add(activeStone);

  const _camDir = new THREE.Vector3();
  const _toPebbles = new THREE.Vector3();
  function isLookingAtPebbles(camera) {
    _toPebbles.subVectors(pebbleGroup.position, camera.position);
    const d = _toPebbles.length();
    if (d > 3.5) return false;
    camera.getWorldDirection(_camDir);
    return _camDir.dot(_toPebbles.divideScalar(d || 1)) > 0.72;
  }

  const ripples = Array.from({ length: 8 }, () => {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 20), rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    group.add(ring);
    return { ring, mat: rMat, age: 0, maxAge: 1.1, active: false };
  });
  let rippleIdx = 0;

  let skipState = null;
  function spawnRipple(x, y, z) {
    const r = ripples[rippleIdx];
    rippleIdx = (rippleIdx + 1) % ripples.length;
    r.ring.position.set(x, y + 0.04, z);
    r.ring.scale.setScalar(1);
    r.ring.visible = true;
    r.mat.opacity = 0.72;
    r.age = 0;
    r.active = true;
  }

  function skipStone(camera, onBounce = null, onComplete = null) {
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0);
    dir.normalize();

    const maxSkips = 3 + Math.floor(Math.random() * 4); // 3 to 6 skips
    const pos = camera.position.clone().addScaledVector(dir, 1.0);
    pos.y = Math.max(0.4, camera.position.y - 0.35);

    activeStone.position.copy(pos);
    activeStone.visible = true;
    skipState = {
      pos,
      vel: new THREE.Vector3(dir.x * 16.5, 1.4, dir.z * 16.5),
      skips: 0,
      maxSkips,
      onBounce,
      onComplete,
    };
  }

  const rotAxis = new THREE.Vector3();
  const rotQuat = new THREE.Quaternion();

  function updateBall(b, dt, playerPos, playerMoveVel, elapsed) {
    const dx = b.pos.x - playerPos.x;
    const dz = b.pos.z - playerPos.z;
    const dist = Math.hypot(dx, dz);
    const hitDist = radius + 0.62;

    if (dist < hitDist && dist > 1e-4) {
      const nx = dx / dist;
      const nz = dz / dist;
      b.pos.x = playerPos.x + nx * hitDist;
      b.pos.z = playerPos.z + nz * hitDist;

      const pSpeed = playerMoveVel ? Math.hypot(playerMoveVel.x, playerMoveVel.y) : 0;
      const kickSpeed = Math.max(2.6, pSpeed * 1.45);
      b.vel.x = nx * kickSpeed + (playerMoveVel?.x || 0) * 0.35;
      b.vel.z = nz * kickSpeed + (playerMoveVel?.y || 0) * 0.35;
      b.vel.y = Math.max(b.vel.y, 1.8 + Math.min(2.2, pSpeed * 0.35));
      b.angVel.set(b.vel.z / radius, 0.6, -b.vel.x / radius);
    }

    const groundY = miramarHeight(b.pos.x, b.pos.z);
    const inWater = groundY < -0.05;

    if (inWater && b.pos.y <= radius + 0.08) {
      const waterLevel = 0.03 + Math.sin(elapsed * 2.4 + b.pos.x * 0.4) * 0.045;
      b.pos.y += (waterLevel + radius * 0.45 - b.pos.y) * Math.min(1, dt * 6);
      b.vel.y = 0;
      b.vel.x -= 0.45 * dt;
      b.vel.multiplyScalar(Math.exp(-dt * 2.2));
      b.angVel.multiplyScalar(Math.exp(-dt * 2.5));
    } else {
      b.vel.y -= 12.0 * dt;
      b.pos.addScaledVector(b.vel, dt);

      const floorY = miramarHeight(b.pos.x, b.pos.z) + radius;
      if (b.pos.y < floorY) {
        b.pos.y = floorY;
        b.vel.y = b.vel.y < -0.6 ? -b.vel.y * 0.45 : 0;
        const damp = Math.exp(-dt * 3.2);
        b.vel.x *= damp;
        b.vel.z *= damp;
        b.angVel.set(b.vel.z / radius, b.angVel.y * damp, -b.vel.x / radius);
      } else {
        b.vel.x *= Math.exp(-dt * 0.4);
        b.vel.z *= Math.exp(-dt * 0.4);
      }
    }

    if (b.pos.x < MIRAMAR.beach.xLandLimit + radius) {
      b.pos.x = MIRAMAR.beach.xLandLimit + radius;
      b.vel.x = Math.abs(b.vel.x) * 0.5;
    }
    if (b.pos.x > 54) {
      b.pos.x = 54;
      b.vel.x = -Math.abs(b.vel.x) * 0.5;
    }
    if (b.pos.z > -8.5) {
      b.pos.z = -8.5;
      b.vel.z = -Math.abs(b.vel.z) * 0.5;
    }
    if (b.pos.z < MIRAMAR.beach.zEnd + 4) {
      b.pos.z = MIRAMAR.beach.zEnd + 4;
      b.vel.z = Math.abs(b.vel.z) * 0.5;
    }

    const angSpeed = b.angVel.length();
    if (angSpeed > 1e-4) {
      rotAxis.copy(b.angVel).divideScalar(angSpeed);
      rotQuat.setFromAxisAngle(rotAxis, angSpeed * dt);
      b.mesh.quaternion.premultiply(rotQuat).normalize();
    }
    b.mesh.position.copy(b.pos);
  }

  function update(dt, playerPos, playerMoveVel, elapsed, waterSurfaceY = 0) {
    dt = Math.min(dt, 0.05);
    for (const b of balls) updateBall(b, dt, playerPos, playerMoveVel, elapsed);

    // Update active skipping stone
    if (skipState) {
      skipState.vel.y -= 13.5 * dt;
      skipState.pos.addScaledVector(skipState.vel, dt);
      activeStone.position.copy(skipState.pos);
      activeStone.rotation.y += 18 * dt;

      const bedY = miramarHeight(skipState.pos.x, skipState.pos.z);
      const surfY = Math.max(bedY, waterSurfaceY);
      if (skipState.pos.y <= surfY + 0.03) {
        if (bedY < -0.05 && skipState.skips < skipState.maxSkips) {
          skipState.skips++;
          skipState.pos.y = surfY + 0.04;
          skipState.vel.y = 2.6 + Math.random() * 0.8;
          skipState.vel.x *= 0.84;
          skipState.vel.z *= 0.84;
          spawnRipple(skipState.pos.x, surfY, skipState.pos.z);
          skipState.onBounce?.(skipState.skips);
        } else {
          // Final sink
          if (bedY < -0.05) spawnRipple(skipState.pos.x, surfY, skipState.pos.z);
          const count = skipState.skips;
          const cb = skipState.onComplete;
          activeStone.visible = false;
          skipState = null;
          if (count > 0) cb?.(count);
        }
      }
    }

    // Update expanding water ripples
    for (const r of ripples) {
      if (!r.active) continue;
      r.age += dt;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        r.active = false;
        r.ring.visible = false;
      } else {
        r.ring.scale.setScalar(1 + t * 5.5);
        r.mat.opacity = 0.72 * (1 - t);
      }
    }
  }

  return { group, balls, skipStone, isLookingAtPebbles, update };
}
