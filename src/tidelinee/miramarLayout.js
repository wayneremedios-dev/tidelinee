// Single source of truth for Miramar Beach Promenade coordinates, heights,
// walkable bounds, and surface queries.
// Coordinate convention:
//   - Player spawns on the promenade facing -Z (down the promenade toward the beach).
//   - Landward side is -X; Arabian Sea is +X.
//   - Active shoreMap domain is [-900, +900] in X and Z (1800m extent).

export const MIRAMAR = {
  // Promenade deck (z: +45 -> 0, x: -7.0 -> 0.0)
  promenade: {
    zStart: 45,
    zEnd: 0,
    xLand: -7.0,
    xSea: 0.0,
    deckY: 2.6,
    seawallHeight: 0.55,
    seawallThickness: 0.42,
    copingWidth: 0.56,
    copingHeight: 0.1,
    pillarInterval: 6.0,
    lampInterval: 14.0,
  },
  // Beach access steps (z: 0 -> -7.6)
  steps: {
    zStart: 0,
    zEnd: -7.6,
    xMin: -5.6,
    xMax: -0.35,
    topY: 2.6,
    bottomY: 1.25,
    count: 8,
  },
  // Miramar Beach (z: -8 -> -112)
  beach: {
    zStart: -8.0,
    zEnd: -112.0,
    xLandLimit: -6.2,
    maxWaterDepth: 0.45,
  },
  // Sandbar projection crest (for loungers, umbrellas & beach ball)
  sandbar: {
    x: 24.0,
    z: -80.0,
  },
  // Player spawn on the promenade facing -Z
  spawn: {
    x: -3.2,
    z: 34.0,
    y: 2.6,
    eyeHeight: 1.65,
    yaw: 0, // 0 rad looks toward -Z in Three.js
  },
  // Promenade bench positions (for Zen Sit Mode)
  benches: [36, 26, 16, 6].map((z) => ({ x: -6.64, y: 3.04, z, yaw: -Math.PI / 2 })),
  // Promenade scenic viewfinder pedestal
  viewfinder: { x: -0.68, y: 2.6, z: 18.0, yaw: -Math.PI * 0.48 },
  // Promenade Goan Beach Welcome Signboard (left garden edge ahead of spawn)
  signboard: { x: -6.35, y: 2.6, z: 23.0, yaw: 0.48 },
  // Beached traditional Goan canoe & wooden waste bin
  canoe: { x: 2.4, z: -62.0, yaw: -0.88 },
  wasteBin: { x: -5.3, z: -9.4, radius: 0.55 },
  // Distant geography (Aguada headland pushed ~3.5x offshore, Reis Magos across Mandovi)
  aguada: {
    x: 1220,
    z: -1420,
  },
  reisMagos: {
    x: 340,
    z: 620,
  },
  // Anchored vessels behind-right of spawn (canoes mid-channel, trawlers far out)
  boats: {
    xMin: 52,
    xMax: 320,
    zMin: 56,
    zMax: 360,
  },
};

export function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Shoreline X coordinate (where terrain crosses y = 0) along the coast.
export function miramarShoreX(z) {
  if (z > 46) {
    // Curve the coastline back inland (+Z channel opens up for distant boats)
    const t = smoothstep(46, 105, z);
    return lerp(2.0, -58.0, t);
  }
  if (z >= 0) {
    // Promenade seawall: water laps right against the riprap
    return 2.0;
  }
  if (z > -10) {
    // Transition from seawall to upper bay indent
    const t = smoothstep(0, -10, z);
    return lerp(2.0, 11.5, t);
  }
  if (z >= -112) {
    // 1) Deeper curving bay/indent just past the stairs (z ~ -14..-46)
    const bayIndent = -4.8 * Math.exp(-(((z + 28) / 15) ** 2));
    // 2) Natural golden sandbar / sand projection jutting gently into the sea (z ~ -64..-98)
    const sandbar = 25.0 * Math.exp(-(((z + 80) / 16) ** 2));
    // Gentle baseline curve
    const base = 12.0 + (Math.abs(z + 10) / 102) * 5.0;
    return base + bayIndent + sandbar;
  }
  // Far -Z bay continuation beyond walkable boundary
  const t = smoothstep(-112, -230, z);
  return lerp(18.0, -25.0, t);
}

// Coastal heightfield (y = 0 is mean sea level).
export function miramarHeight(x, z) {
  const shoreX = miramarShoreX(z);

  // Promenade zone (z in [0, 45]): flat terrace on -X, steep riprap drop on +X
  const promMask = smoothstep(-2.0, 2.0, z) * (1 - smoothstep(45.0, 54.0, z));
  const beachMask = smoothstep(0.0, -9.5, z);

  // --- Promenade height profile ---
  // Keep terrain 12cm below deckY (2.48m) under the paved deck so there is zero z-fighting,
  // then drop steeply from x = 0 (+2.2m) down to x = +6.2 (-2.5m) for the riprap boulders.
  const riprapDrop = smoothstep(-0.2, 6.2, x);
  let hProm = lerp(2.48, -2.5, riprapDrop);
  if (x > 6.2) {
    hProm = -2.5 - 3.5 * smoothstep(6.2, 45.0, x);
  }

  // --- Beach & general coastline height profile ---
  const dSea = x - shoreX;
  let hBeach;
  if (dSea <= 0) {
    // Inland from waterline: gentle slope up to +1.35m upper beach, then +2.05m near wall
    const inland = -dSea;
    hBeach = 1.32 * smoothstep(0, 14, inland) + 0.72 * smoothstep(14, 38, inland);
    // Slightly higher dry crest on the sandbar projection so it stays dry & golden
    const onBar = Math.exp(-(((z + 80) / 17) ** 2)) * smoothstep(0, 10, inland);
    hBeach += 0.25 * onBar;
    if (x < -12) {
      hBeach += 0.25 * Math.sin(x * 0.07 + z * 0.04) * smoothstep(-12, -35, x);
    }
  } else {
    // Offshore: gentle slope through 0m down to -3.6m at +46m, then deeper shelf (-6.5m to -9.0m)
    hBeach = -3.6 * smoothstep(0, 46, dSea) - 5.4 * smoothstep(46, 120, dSea) - 6.0 * smoothstep(120, 240, dSea);
    // Deeper trough in the curving bay indent past the stairs
    const bayTrough = Math.exp(-(((z + 28) / 16) ** 2)) * Math.exp(-(((dSea - 12) / 14) ** 2));
    hBeach -= 0.65 * bayTrough;
    // Subtle submerged shoal tail off the sandbar tip
    const barTail = Math.exp(-(((z + 80) / 15) ** 2)) * Math.exp(-(((dSea - 10) / 12) ** 2));
    hBeach += 0.45 * barTail;
  }

  let h = lerp(hProm, hBeach, beachMask);
  if (z > 45) {
    h = lerp(hBeach, hProm, promMask);
  }

  // Carve terrain cleanly 0.25m BELOW the staircase footprint so zero sand clips onto the steps
  if (z <= 0.6 && z >= -8.6 && x >= -6.6 && x <= 0.5) {
    const stepT = smoothstep(0, -7.6, z);
    const stairY = lerp(MIRAMAR.steps.topY, MIRAMAR.steps.bottomY, stepT);
    const carvedFloor = stairY - 0.28;
    const edgeFade = smoothstep(-6.6, -5.6, x) * (1 - smoothstep(-0.3, 0.5, x))
      * smoothstep(0.6, 0.0, z) * (1 - smoothstep(-7.6, -8.6, z));
    h = lerp(h, Math.min(h, carvedFloor), edgeFade);
  }

  // Deepen far offshore (+X)
  if (x > 160) {
    h -= 18.0 * smoothstep(160, 550, x);
  }

  // Taper outer domain edges (beyond ±620m) below sea level
  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  if (edgeDist > 620) {
    h = lerp(h, -36.0, smoothstep(620, 1050, edgeDist));
  }

  return h;
}

// Smooth ground height for player physics (accounts for promenade deck & exact stair slope).
export function getGroundHeight(x, z) {
  const P = MIRAMAR.promenade;
  const S = MIRAMAR.steps;
  if (z >= P.zEnd && z <= P.zStart + 0.3 && x >= P.xLand && x <= P.xSea) {
    return P.deckY;
  }
  if (z >= S.zEnd && z < S.zStart && x >= S.xMin && x <= S.xMax) {
    const t = (S.zStart - z) / (S.zStart - S.zEnd);
    return lerp(S.topY, S.bottomY, Math.min(1, Math.max(0, t)));
  }
  return miramarHeight(x, z);
}

// Surface classification for footsteps & movement feel.
// Returns: 'promenade' | 'stairs' | 'dry_sand' | 'wet_sand' | 'shallow_water'
export function getSurfaceType(x, z) {
  const P = MIRAMAR.promenade;
  const S = MIRAMAR.steps;
  if (z >= P.zEnd && z <= P.zStart + 0.3 && x >= P.xLand && x <= P.xSea) {
    return 'promenade';
  }
  if (z >= S.zEnd && z < S.zStart && x >= S.xMin && x <= S.xMax) {
    return 'stairs';
  }
  const h = miramarHeight(x, z);
  if (h < -0.04) return 'shallow_water';
  if (h < 0.68) return 'wet_sand';
  return 'dry_sand';
}

// Clamp player (x, z) cleanly inside walkable Miramar boundaries.
export function clampPlayerPosition(x, z, margin = 0.45) {
  const P = MIRAMAR.promenade;
  const S = MIRAMAR.steps;
  const B = MIRAMAR.beach;

  // Longitudinal bounds (Z): back barrier of promenade to far Casuarina boundary
  z = Math.min(P.zStart - 0.85, Math.max(B.zEnd + 3.0, z));

  if (z >= 0) {
    x = Math.max(P.xLand + margin + 0.35, Math.min(P.xSea - margin - 0.45, x));
  } else if (z > S.zEnd - 0.3) {
    x = Math.max(S.xMin + margin + 0.25, Math.min(S.xMax - margin - 0.15, x));
  } else {
    // Bounded landward by laterite boundary wall at x ~ -7, and soft outer ocean swim boundary (~102m offshore)
    const maxOceanX = miramarShoreX(z) + 102;
    let hitOuter = false;
    if (x > maxOceanX) {
      x = maxOceanX;
      hitOuter = true;
    }
    x = Math.max(B.xLandLimit, x);
    if (z > -8.6 && x > S.xMax - 0.15) {
      z = -8.6;
    }

    // Gentle collision around the wooden waste bin at the foot of the stairs
    const wb = MIRAMAR.wasteBin;
    const bdx = x - wb.x;
    const bdz = z - wb.z;
    const bd = Math.hypot(bdx, bdz);
    const minBinD = wb.radius + margin * 0.6;
    if (bd < minBinD && bd > 1e-4) {
      x = wb.x + (bdx / bd) * minBinD;
      z = wb.z + (bdz / bd) * minBinD;
    }

    // Gentle 3-sphere capsule collision around the 5.8m scaled beached Goan canoe
    const cn = MIRAMAR.canoe;
    const fx = -Math.sin(cn.yaw);
    const fz = -Math.cos(cn.yaw);
    for (const offset of [-1.75, 0, 1.75]) {
      const cx = cn.x + fx * offset;
      const cz = cn.z + fz * offset;
      const cdx = x - cx;
      const cdz = z - cz;
      const cd = Math.hypot(cdx, cdz);
      const minCD = 1.05 + margin * 0.5;
      if (cd < minCD && cd > 1e-4) {
        x = cx + (cdx / cd) * minCD;
        z = cz + (cdz / cd) * minCD;
      }
    }
    return { x, z, hitOuter };
  }

  return { x, z, hitOuter: false };
}
