import * as THREE from 'three';
import { miramarHeight, getSurfaceType } from './miramarLayout.js';

function makeFootprintTexture() {
  const w = 128;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Soft heel depression
  const heelGrad = ctx.createRadialGradient(w * 0.5, h * 0.74, 4, w * 0.5, h * 0.74, 28);
  heelGrad.addColorStop(0, 'rgba(20, 14, 8, 0.72)');
  heelGrad.addColorStop(0.65, 'rgba(30, 22, 12, 0.36)');
  heelGrad.addColorStop(1, 'rgba(30, 22, 12, 0)');
  ctx.fillStyle = heelGrad;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.74, 24, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ball of foot depression
  const ballGrad = ctx.createRadialGradient(w * 0.52, h * 0.36, 5, w * 0.52, h * 0.36, 34);
  ballGrad.addColorStop(0, 'rgba(20, 14, 8, 0.78)');
  ballGrad.addColorStop(0.65, 'rgba(30, 22, 12, 0.38)');
  ballGrad.addColorStop(1, 'rgba(30, 22, 12, 0)');
  ctx.fillStyle = ballGrad;
  ctx.beginPath();
  ctx.ellipse(w * 0.52, h * 0.36, 28, 36, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Subtle toe impressions
  const toes = [
    [0.34, 0.16, 8, 10],
    [0.46, 0.14, 6.5, 8.5],
    [0.57, 0.16, 6, 8],
    [0.67, 0.19, 5.5, 7],
    [0.75, 0.24, 4.5, 6],
  ];
  for (const [tx, ty, rx, ry] of toes) {
    ctx.fillStyle = 'rgba(22, 15, 8, 0.5)';
    ctx.beginPath();
    ctx.ellipse(w * tx, h * ty, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function sampleSandNormal(x, z, out) {
  const e = 0.25;
  const hx0 = miramarHeight(x - e, z);
  const hx1 = miramarHeight(x + e, z);
  const hz0 = miramarHeight(x, z - e);
  const hz1 = miramarHeight(x, z + e);
  return out.set(hx0 - hx1, 2 * e, hz0 - hz1).normalize();
}

export function createSandFootprints({ patchProp, capacity = 80 } = {}) {
  const geo = new THREE.PlaneGeometry(0.18, 0.34);
  geo.rotateX(-Math.PI / 2);

  const fadeArray = new Float32Array(capacity);
  const fadeAttr = new THREE.InstancedBufferAttribute(fadeArray, 1);
  fadeAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aFade', fadeAttr);

  const tex = makeFootprintTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  patchProp?.(mat);

  const origCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    origCompile?.(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vFootFade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFootFade = aFade;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFootFade;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= vFootFade;');
  };
  mat.customProgramCacheKey = () => 'gelatin-prop-footprint';

  const mesh = new THREE.InstancedMesh(geo, mat, capacity);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;

  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < capacity; i++) {
    mesh.setMatrixAt(i, zeroMat);
    mesh.setColorAt(i, new THREE.Color(0x8a7352));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const slots = Array.from({ length: capacity }, () => ({
    active: false,
    born: 0,
    maxAge: 30,
  }));

  let head = 0;
  let leftFoot = true;
  let distAccum = 0;
  let lastX = null;
  let lastZ = null;

  const _nrm = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _qSlope = new THREE.Quaternion();
  const _qYaw = new THREE.Quaternion();
  const _sc = new THREE.Vector3();
  const _pos = new THREE.Vector3();
  const _m4 = new THREE.Matrix4();
  const _col = new THREE.Color();

  function stamp(x, z, headingYaw, surface, elapsed) {
    const side = leftFoot ? -1 : 1;
    leftFoot = !leftFoot;

    // Lateral offset +-0.14m perpendicular to walking heading
    const rx = Math.cos(headingYaw) * 0.14 * side;
    const rz = -Math.sin(headingYaw) * 0.14 * side;
    const fx = x + rx;
    const fz = z + rz;
    const fy = miramarHeight(fx, fz) + 0.015;

    sampleSandNormal(fx, fz, _nrm);
    _qSlope.setFromUnitVectors(_up, _nrm);
    _qYaw.setFromAxisAngle(_up, headingYaw);
    _qSlope.multiply(_qYaw);

    _pos.set(fx, fy, fz);
    // Mirror X for left vs right foot
    _sc.set(side < 0 ? -1 : 1, 1, 1);
    _m4.compose(_pos, _qSlope, _sc);

    const idx = head;
    head = (head + 1) % capacity;

    mesh.setMatrixAt(idx, _m4);
    mesh.instanceMatrix.needsUpdate = true;

    const isWet = surface === 'wet_sand';
    _col.setRGB(isWet ? 0.56 : 0.78, isWet ? 0.45 : 0.65, isWet ? 0.30 : 0.45);
    mesh.setColorAt(idx, _col);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    slots[idx].active = true;
    slots[idx].born = elapsed;
    slots[idx].maxAge = isWet ? 8.0 : 30.0;
    fadeArray[idx] = isWet ? 0.88 : 0.65;
    fadeAttr.needsUpdate = true;
  }

  function update(playerPos, playerMoveVel, elapsed) {
    if (lastX === null) {
      lastX = playerPos.x;
      lastZ = playerPos.z;
    }

    const dx = playerPos.x - lastX;
    const dz = playerPos.z - lastZ;
    const stepD = Math.hypot(dx, dz);
    lastX = playerPos.x;
    lastZ = playerPos.z;

    const surface = getSurfaceType(playerPos.x, playerPos.z);
    if (surface === 'dry_sand' || surface === 'wet_sand') {
      distAccum += stepD;
      if (distAccum >= 0.72) {
        distAccum = 0;
        const vx = playerMoveVel?.x ?? dx;
        const vz = playerMoveVel?.y ?? dz;
        const headingYaw = Math.hypot(vx, vz) > 1e-4 ? Math.atan2(-vx, -vz) : 0;
        stamp(playerPos.x, playerPos.z, headingYaw, surface, elapsed);
      }
    } else {
      distAccum = 0;
    }

    // Update per-instance fade smoothly
    let dirtyFade = false;
    for (let i = 0; i < capacity; i++) {
      const s = slots[i];
      if (!s.active) continue;
      const age = elapsed - s.born;
      if (age >= s.maxAge) {
        s.active = false;
        fadeArray[i] = 0;
        mesh.setMatrixAt(i, zeroMat);
        mesh.instanceMatrix.needsUpdate = true;
        dirtyFade = true;
      } else {
        const lifeT = age / s.maxAge;
        const baseAlpha = s.maxAge < 15 ? 0.88 : 0.65;
        fadeArray[i] = baseAlpha * (1 - lifeT * lifeT);
        dirtyFade = true;
      }
    }
    if (dirtyFade) fadeAttr.needsUpdate = true;
  }

  return { mesh, update };
}
