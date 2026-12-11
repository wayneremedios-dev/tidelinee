import * as THREE from 'three';
import { miramarHeight, miramarShoreX } from './miramarLayout.js';

const CONSERVATION_NOTES = [
  {
    title: 'Arabian Sea Microplastics',
    text: 'Single-use bottles break down into microplastics under Goa’s tropical sun and tides, entering coastal food webs within weeks.',
  },
  {
    title: 'Olive Ridley Nesting',
    text: 'Goa’s sandy beaches like Morjim, Galgibaga, and Miramar border vital sea turtle corridors—clear shorelines keep hatchlings safe.',
  },
  {
    title: 'Monsoon Marine Debris',
    text: 'Strong southwest monsoon currents wash inland wrappers and plastics back onto Miramar’s tide line between June and September.',
  },
  {
    title: 'Ghost Nets & Rampon Fisheries',
    text: 'Discarded nylon fishing nets drift along the Mandovi mouth, entangling crabs, fish, and harming traditional Goan rampon fishers.',
  },
  {
    title: 'Aluminum in the Surf',
    text: 'Aluminum cans can take up to 200 years to corrode in seawater, yet recycling a single can saves enough energy to power a lamp for hours.',
  },
  {
    title: 'Sandbar Ecosystems',
    text: 'Miramar’s shifting sandbars shelter sandpipers, ghost crabs, and shorebirds that mistake bright plastic fragments for food.',
  },
  {
    title: 'Mandovi Estuary Health',
    text: 'Because Miramar sits right where the Mandovi River meets the Arabian Sea, litter here travels between mangroves and open ocean.',
  },
  {
    title: 'Every Piece Counts',
    text: 'Community morning cleanups across Panaji keep tonnes of plastic out of the sea each year—thank you for walking with care.',
  },
  {
    title: 'Protecting Coastal Dunes',
    text: 'Clean upper beaches allow native spinifex and casuarina roots to stabilize the sand naturally against high-tide erosion.',
  },
  {
    title: 'Shared Responsibility',
    text: 'Carrying one extra wrapper to a bin takes seconds—and keeps Goa’s coast thriving for everyone.',
  },
];

function makeLitterMesh(kind, patchProp) {
  const g = new THREE.Group();

  if (kind === 'bottle') {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x9bd6ee,
      roughness: 0.25,
      transparent: true,
      opacity: 0.85,
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x2176c7, roughness: 0.5 });
    patchProp(bodyMat);
    patchProp(capMat);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.078, 0.26, 8), bodyMat);
    body.rotation.z = Math.PI / 2;
    body.scale.set(1, 1, 0.72);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.045, 7), capMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = 0.15;
    g.add(body, cap);
  } else if (kind === 'can') {
    const canMat = new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.35, metalness: 0.65 });
    patchProp(canMat);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.17, 10), canMat);
    can.rotation.z = Math.PI / 2;
    g.add(can);
  } else if (kind === 'wrapper') {
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xe8b238, roughness: 0.4, metalness: 0.25 });
    patchProp(wrapMat);
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.14), wrapMat);
    wrap.rotation.y = 0.4;
    g.add(wrap);
  } else {
    const netMat = new THREE.MeshStandardMaterial({ color: 0x2c6e63, roughness: 0.9, wireframe: true });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x1f4f47, roughness: 0.95 });
    patchProp(coreMat);
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), coreMat);
    core.scale.set(1.3, 0.65, 1.1);
    const tangle = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), netMat);
    tangle.scale.set(1.35, 0.7, 1.15);
    g.add(core, tangle);
  }

  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a8,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glint = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.25, 16), glintMat);
  glint.rotation.x = -Math.PI / 2;
  glint.position.y = 0.02;
  g.add(glint);

  return { group: g, glintMat };
}

export function createCleanupSystem({ patchProp }) {
  const group = new THREE.Group();
  const GOAL = 10;

  // 9 on shore (strictly +0.09m above sand) + 6 floating in swimmable water (depth 0.8m-3.5m)
  const specs = [
    // 9 Shore items
    { kind: 'bottle', z: -15, dx: -1.8, floating: false },
    { kind: 'wrapper', z: -23, dx: -3.0, floating: false },
    { kind: 'can', z: -32, dx: -1.5, floating: false },
    { kind: 'net', z: -41, dx: -1.2, floating: false },
    { kind: 'bottle', z: -51, dx: -2.4, floating: false },
    { kind: 'wrapper', z: -60, dx: -3.4, floating: false },
    { kind: 'can', z: -71, dx: -2.0, floating: false },
    { kind: 'bottle', z: -83, dx: -2.8, floating: false },
    { kind: 'wrapper', z: -95, dx: -2.5, floating: false },
    // 6 Floating ocean items
    { kind: 'bottle', z: -20, dx: 10.5, floating: true },
    { kind: 'net', z: -36, dx: 12.0, floating: true },
    { kind: 'can', z: -53, dx: 13.5, floating: true },
    { kind: 'bottle', z: -68, dx: 11.5, floating: true },
    { kind: 'wrapper', z: -81, dx: 15.0, floating: true },
    { kind: 'net', z: -92, dx: 12.5, floating: true },
  ];

  const items = specs.map((sp, i) => {
    const x = miramarShoreX(sp.z) + sp.dx;
    const baseY = miramarHeight(x, sp.z);
    const { group: mesh, glintMat } = makeLitterMesh(sp.kind, patchProp);
    const y = sp.floating ? 0.04 : baseY + 0.09;
    mesh.position.set(x, y, sp.z);
    mesh.rotation.y = i * 1.3;
    group.add(mesh);
    return {
      id: i,
      kind: sp.kind,
      floating: sp.floating,
      mesh,
      glintMat,
      x,
      z: sp.z,
      baseY,
      collected: false,
      dissolveT: -1,
      note: CONSERVATION_NOTES[i % CONSERVATION_NOTES.length],
    };
  });

  let collectedCount = 0;
  let completed = false;
  let hoveredItem = null;
  const _camDir = new THREE.Vector3();
  const _toItem = new THREE.Vector3();

  function update(camera, waterSurfaceY, elapsed, dt = 0.016) {
    camera.getWorldDirection(_camDir);
    let best = null;
    let bestDist = 3.2;

    for (const item of items) {
      if (item.collected) continue;

      // Golden dissolve animation after 10/10 completion
      if (item.dissolveT >= 0) {
        item.dissolveT += dt / 1.4;
        const s = Math.max(0, 1 - item.dissolveT);
        item.mesh.scale.setScalar(s);
        item.glintMat.opacity = 0.8 * Math.sin(Math.min(1, item.dissolveT) * Math.PI);
        if (item.dissolveT >= 1) {
          item.collected = true;
          item.mesh.visible = false;
        }
        continue;
      }

      if (item.floating) {
        const surfY = Math.max(item.baseY + 0.08, waterSurfaceY + 0.02);
        item.mesh.position.y = surfY + Math.sin(elapsed * 2.1 + item.id) * 0.04;
        item.mesh.rotation.z = Math.sin(elapsed * 1.5 + item.id) * 0.14;
      } else {
        item.mesh.position.y = item.baseY + 0.09;
      }

      _toItem.subVectors(item.mesh.position, camera.position);
      const dist = _toItem.length();

      const glintRadius = item.floating ? 8.0 : 5.0;
      if (dist < glintRadius) {
        const pulse = (item.floating ? 0.35 : 0.25) + 0.2 * Math.sin(elapsed * 3.5 + item.id);
        item.glintMat.opacity = pulse * (1 - dist / glintRadius);
      } else {
        item.glintMat.opacity = 0;
      }

      if (!completed && dist < bestDist) {
        _toItem.divideScalar(dist || 1);
        if (_camDir.dot(_toItem) > 0.7) {
          bestDist = dist;
          best = item;
        }
      }
    }

    hoveredItem = best;
    return hoveredItem;
  }

  function collectHovered() {
    if (!hoveredItem || hoveredItem.collected || completed) return null;
    const item = hoveredItem;
    item.collected = true;
    item.mesh.visible = false;
    hoveredItem = null;
    collectedCount++;

    const note = CONSERVATION_NOTES[(collectedCount - 1) % CONSERVATION_NOTES.length];
    if (collectedCount >= GOAL) {
      completed = true;
      // Dissolve remaining uncollected items softly in golden light
      for (const rem of items) {
        if (!rem.collected) rem.dissolveT = 0;
      }
    }

    return {
      collected: collectedCount,
      total: GOAL,
      note,
      completed,
    };
  }

  function reset() {
    collectedCount = 0;
    completed = false;
    hoveredItem = null;
    for (const item of items) {
      item.collected = false;
      item.dissolveT = -1;
      item.mesh.visible = true;
      item.mesh.scale.setScalar(1);
      item.glintMat.opacity = 0;
    }
  }

  return {
    group,
    update,
    collectHovered,
    reset,
    getProgress: () => ({ collected: collectedCount, total: GOAL }),
  };
}
