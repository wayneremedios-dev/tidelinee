import * as THREE from 'three';
import { MIRAMAR } from './miramarLayout.js';

// Zen Sit / Meditation Mode:
// 5s Inhale -> 5s Hold -> 5s Exhale (15s cycle) with radial edge-blur focus factor.

export class ZenMode {
  constructor(camera, seats = [], { onCycleComplete = null } = {}) {
    this.camera = camera;
    this.seats = [...MIRAMAR.benches, ...seats];
    this.onCycleComplete = onCycleComplete;
    this.active = false;
    this.timer = 0;
    this.lastCycleIndex = 0;

    this.savedPos = new THREE.Vector3();
    this.savedYaw = 0;
    this.savedPitch = 0;
    this.targetPos = new THREE.Vector3();
    this.targetQuat = new THREE.Quaternion();
    this.baseYaw = 0;
    this.yawOffset = 0;
    this.pitch = 0.105; // ~+6 deg upward over the horizon
    this.targetYawOffset = 0;
    this.targetPitch = 0.105;
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
  }

  findNearbySeat(playerPos, maxDist = 2.8) {
    let best = null;
    let bestD = maxDist;
    for (const s of this.seats) {
      const d = Math.hypot(s.x - playerPos.x, s.z - playerPos.z);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  enter(player, seat = null) {
    if (this.active) return;
    this.active = true;
    this.timer = 0;
    this.lastCycleIndex = 0;

    this.savedPos.copy(player.pos);
    this.savedYaw = player.yaw;
    this.savedPitch = player.pitch;

    if (seat) {
      this.targetPos.set(seat.x, seat.y + 0.72, seat.z);
      this.baseYaw = seat.yaw;
    } else {
      this.targetPos.set(player.pos.x, player.pos.y - 0.55, player.pos.z);
      this.baseYaw = -Math.PI * 0.44;
    }
    this.yawOffset = 0;
    this.targetYawOffset = 0;
    this.pitch = 0.105;
    this.targetPitch = 0.105;
    this._euler.set(this.pitch, this.baseYaw, 0, 'YXZ');
    this.targetQuat.setFromEuler(this._euler);
    player.setEnabled(false);
  }

  lookDelta(dYaw, dPitch) {
    if (!this.active) return;
    const maxYaw = THREE.MathUtils.degToRad(65);
    const minPitch = THREE.MathUtils.degToRad(-12);
    const maxPitch = THREE.MathUtils.degToRad(50);
    this.targetYawOffset = THREE.MathUtils.clamp(this.targetYawOffset + dYaw, -maxYaw, maxYaw);
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dPitch, minPitch, maxPitch);
  }

  exit(player) {
    if (!this.active) return;
    this.active = false;
    player.pos.copy(this.savedPos);
    player.yaw = this.savedYaw;
    player.pitch = this.savedPitch;
    player.setEnabled(true);
  }

  // 5s Inhale -> 5s Hold -> 5s Exhale
  // Returns { phase, remaining, scale, focusBlur (0..1) }
  update(dt) {
    if (!this.active) return null;
    this.timer += dt;

    const k = Math.min(1, dt * 3.5);
    const lookDamp = 1 - Math.exp(-16 * dt);
    this.yawOffset += (this.targetYawOffset - this.yawOffset) * lookDamp;
    this.pitch += (this.targetPitch - this.pitch) * lookDamp;
    this._euler.set(this.pitch, this.baseYaw + this.yawOffset, 0, 'YXZ');
    this.targetQuat.setFromEuler(this._euler);

    this.camera.position.lerp(this.targetPos, k);
    this.camera.quaternion.slerp(this.targetQuat, k);

    const cycleLen = 15;
    const cycleIdx = Math.floor(this.timer / cycleLen);
    if (cycleIdx > this.lastCycleIndex) {
      this.lastCycleIndex = cycleIdx;
      this.onCycleComplete?.();
    }

    const cyc = this.timer % cycleLen;
    if (cyc < 5) {
      const t = cyc / 5;
      const ease = t * t * (3 - 2 * t);
      const startBlur = cycleIdx === 0 ? 0 : 5;
      return {
        phase: 'Inhale',
        remaining: Math.ceil(5 - cyc),
        scale: 0.68 + 0.47 * ease,
        blurPx: startBlur + (16 - startBlur) * ease,
        innerPct: 44 - 28 * ease,
        outerPct: 78 - 32 * ease,
        vignette: 0.18 + 0.34 * ease,
      };
    }
    if (cyc < 10) {
      return {
        phase: 'Hold',
        remaining: Math.ceil(10 - cyc),
        scale: 1.15,
        blurPx: 16,
        innerPct: 16,
        outerPct: 46,
        vignette: 0.52,
      };
    }
    const t = (cyc - 10) / 5;
    const ease = t * t * (3 - 2 * t);
    return {
      phase: 'Exhale',
      remaining: Math.ceil(15 - cyc),
      scale: 1.15 - 0.47 * ease,
      blurPx: 16 - 11 * ease, // relaxes to 5px residual dreamy periphery
      innerPct: 16 + 28 * ease,
      outerPct: 46 + 32 * ease,
      vignette: 0.52 - 0.28 * ease,
    };
  }
}
