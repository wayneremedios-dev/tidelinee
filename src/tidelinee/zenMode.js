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
      // Pitch +5 deg upward so ~90% of viewport is shimmering ocean, sun & sky
      this._euler.set(0.088, seat.yaw, 0, 'YXZ');
    } else {
      this.targetPos.set(player.pos.x, player.pos.y - 0.55, player.pos.z);
      this._euler.set(0.085, -Math.PI * 0.44, 0, 'YXZ');
    }
    this.targetQuat.setFromEuler(this._euler);
    player.setEnabled(false);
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
      return {
        phase: 'Inhale',
        remaining: Math.ceil(5 - cyc),
        scale: 0.68 + 0.47 * ease,
        focusBlur: ease, // 0 -> 1 smoothly blurring outer periphery
      };
    }
    if (cyc < 10) {
      return {
        phase: 'Hold',
        remaining: Math.ceil(10 - cyc),
        scale: 1.15,
        focusBlur: 1.0,
      };
    }
    const t = (cyc - 10) / 5;
    const ease = t * t * (3 - 2 * t);
    return {
      phase: 'Exhale',
      remaining: Math.ceil(15 - cyc),
      scale: 1.15 - 0.47 * ease,
      focusBlur: 1.0 - ease, // 1 -> 0 smoothly clearing periphery
    };
  }
}
