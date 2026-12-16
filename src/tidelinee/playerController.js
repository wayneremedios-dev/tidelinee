import * as THREE from 'three';
import {
  MIRAMAR,
  getGroundHeight,
  getSurfaceType,
  clampPlayerPosition,
} from './miramarLayout.js';

const SURFACE_PROFILES = {
  promenade: { walk: 2.0, sprint: 6.5, bobAmp: 0.011, stepRate: 1.5 },
  stairs: { walk: 1.9, sprint: 6.2, bobAmp: 0.008, stepRate: 1.4 },
  dry_sand: { walk: 1.65, sprint: 6.0, bobAmp: 0.009, stepRate: 1.35 },
  wet_sand: { walk: 1.68, sprint: 6.0, bobAmp: 0.009, stepRate: 1.38 },
  shallow_water: { walk: 1.3, sprint: 3.4, bobAmp: 0.007, stepRate: 1.15 },
  swimming: { walk: 1.9, sprint: 3.2, bobAmp: 0.0, stepRate: 0.9 },
};

export class PlayerController {
  constructor(camera, domElement, { mobile = false, onStep = null, onLockChange = null, onFirstWalk = null, onPauseRequest = null, onOuterSwimBoundary = null } = {}) {
    this.camera = camera;
    this.domElement = domElement;
    this.mobile = mobile;
    this.onStep = onStep;
    this.onLockChange = onLockChange;
    this.onFirstWalk = onFirstWalk;
    this.onPauseRequest = onPauseRequest;
    this.onOuterSwimBoundary = onOuterSwimBoundary;
    this._lastOuterNotice = -10;

    this.enabled = true;
    this.locked = false;
    this.hasWalked = false;

    this.pos = new THREE.Vector3(
      MIRAMAR.spawn.x,
      MIRAMAR.spawn.y + MIRAMAR.spawn.eyeHeight,
      MIRAMAR.spawn.z,
    );
    this.smoothGroundY = MIRAMAR.spawn.y;
    this.yaw = MIRAMAR.spawn.yaw;
    this.pitch = -0.025;
    this.currentSurface = getSurfaceType(this.pos.x, this.pos.z);

    this.baseFov = camera.fov;
    this.sprintBlend = 0;
    this.joySprint = false;
    this.touchDive = false;
    this.touchSurface = false;
    this.isSwimming = false;
    this.diveOffset = 0;
    this.waterDepth = 0;
    this.moveVel = new THREE.Vector2();
    this.bobPhase = 0;
    this.prevBobSign = 1;
    this.keys = new Set();
    this.joyInput = { x: 0, y: 0 };
    this.lookMode = 'touch'; // 'touch' | 'arrows'
    this.arrowLook = { x: 0, y: 0 };
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.lookTouchId = null;
    this.lookLast = { x: 0, y: 0 };

    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');

    this._bindEvents();
    if (this.mobile) this._createMobileControls();
    this.resetToSpawn();
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (!this.enabled) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
      }
      if ((e.code === 'KeyM' || e.code === 'KeyP') && !e.repeat) {
        this.onPauseRequest?.();
        return;
      }
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    this._onMouseMove = (e) => {
      if (!this.enabled || !this.locked) return;
      const sens = 0.0021;
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -1.25, 1.25);
      this.targetYaw = this.yaw;
      this.targetPitch = this.pitch;
    };
    this._onPointerLockChange = () => {
      this.locked = document.pointerLockElement === this.domElement;
      if (!this.locked) this.resetInputs();
      this.onLockChange?.(this.locked);
    };
    this._onWindowBlur = () => {
      this.resetInputs();
    };
    this._onVisibilityChange = () => {
      if (document.hidden) this.resetInputs();
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onWindowBlur);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);

    if (this.mobile) {
      this.domElement.addEventListener('touchstart', (e) => {
        if (!this.enabled || this.lookMode !== 'touch') return;
        if (e.target !== this.domElement) return;
        for (const t of e.changedTouches) {
          if (this.lookTouchId === null && t.identifier !== this.joyTouchId && t.clientX > window.innerWidth * 0.28) {
            this.lookTouchId = t.identifier;
            this.lookLast.x = t.clientX;
            this.lookLast.y = t.clientY;
          }
        }
      }, { passive: true });

      this.domElement.addEventListener('touchmove', (e) => {
        if (!this.enabled || this.lookMode !== 'touch' || this.lookTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) {
            const dx = t.clientX - this.lookLast.x;
            const dy = t.clientY - this.lookLast.y;
            this.lookLast.x = t.clientX;
            this.lookLast.y = t.clientY;
            // Standard intuitive touch-drag (right -> right, up -> up) with lower pitch sensitivity
            this.targetYaw -= dx * 0.0042;
            this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - dy * 0.0023, -1.22, 1.22);
          }
        }
      }, { passive: true });

      const endLook = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) this.lookTouchId = null;
        }
      };
      this.domElement.addEventListener('touchend', endLook, { passive: true });
      this.domElement.addEventListener('touchcancel', endLook, { passive: true });
    }
  }

  _createMobileControls() {
    const zone = document.createElement('div');
    zone.id = 't-joy-zone';
    Object.assign(zone.style, {
      position: 'fixed',
      left: '20px',
      bottom: 'max(22px, env(safe-area-inset-bottom))',
      width: '116px',
      height: '116px',
      boxSizing: 'border-box',
      borderRadius: '50%',
      background: 'rgba(18, 24, 30, 0.36)',
      border: '1.5px solid rgba(255, 236, 205, 0.26)',
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
      touchAction: 'none',
      zIndex: '28',
      display: 'none',
      transition: 'border-color 0.18s ease, box-shadow 0.18s ease',
    });

    const knob = document.createElement('div');
    Object.assign(knob.style, {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: '44px',
      height: '44px',
      marginLeft: '-22px',
      marginTop: '-22px',
      borderRadius: '50%',
      background: 'rgba(255, 240, 215, 0.66)',
      boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
      pointerEvents: 'none',
    });
    zone.appendChild(knob);
    document.body.appendChild(zone);
    this.mobileJoyEl = zone;
    this.mobileJoyKnob = knob;
    this.joyTouchId = null;

    this.joyOrigin = null;
    const updateJoy = (clientX, clientY) => {
      if (!this.joyOrigin) return;
      const { centerX, centerY, maxRadius } = this.joyOrigin;
      const dx = clientX - centerX;
      const dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);

      const clampedDist = Math.min(dist, maxRadius);
      const dirX = dist > 0.001 ? dx / dist : 0;
      const dirY = dist > 0.001 ? dy / dist : 0;

      knob.style.transform = `translate(${dirX * clampedDist}px, ${dirY * clampedDist}px)`;

      const mag = Math.min(dist / maxRadius, 1.0);
      const normMag = mag <= 0.10 ? 0 : (mag - 0.10) / 0.90;

      // UP on screen (dy < 0) = +1.0 forward (W); RIGHT on screen (dx > 0) = +1.0 right (D)
      this.joyInput.x = dirX * normMag;
      this.joyInput.y = -dirY * normMag;
      this.joySprint = mag >= 0.82;

      zone.style.borderColor = this.joySprint ? 'rgba(245, 196, 67, 0.88)' : 'rgba(255, 236, 205, 0.26)';
      zone.style.boxShadow = this.joySprint ? '0 0 16px rgba(245, 196, 67, 0.45)' : 'none';
    };

    const resetJoyState = () => {
      this.joyTouchId = null;
      this.joyOrigin = null;
      this.joySprint = false;
      knob.style.transform = 'translate(0px, 0px)';
      zone.style.borderColor = 'rgba(255, 236, 205, 0.26)';
      zone.style.boxShadow = 'none';
      this.joyInput.x = 0;
      this.joyInput.y = 0;
    };

    zone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!this.enabled) return;
      const t = e.changedTouches[0];
      const rect = zone.getBoundingClientRect();
      const maxRadius = rect.width > 0 ? Math.min(rect.width, rect.height) * 0.44 : 50;
      this.joyOrigin = {
        centerX: rect.left + rect.width * 0.5,
        centerY: rect.top + rect.height * 0.5,
        maxRadius: maxRadius || 50,
      };
      this.joyTouchId = t.identifier;
      if (!this.hasWalked) {
        this.hasWalked = true;
        this.onFirstWalk?.();
      }
      updateJoy(t.clientX, t.clientY);
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (this.joyTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyTouchId) {
          e.preventDefault();
          updateJoy(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    const onWindowTouchEnd = (e) => {
      if (this.joyTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyTouchId) {
          resetJoyState();
          break;
        }
      }
    };
    window.addEventListener('touchend', onWindowTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onWindowTouchEnd, { passive: false });
    this._resetMobileJoy = resetJoyState;
  }

  setLookMode(mode) {
    this.lookMode = mode === 'arrows' ? 'arrows' : 'touch';
    this.lookTouchId = null;
    this.arrowLook.x = 0;
    this.arrowLook.y = 0;
  }

  setArrowLook(x, y) {
    this.arrowLook.x = x;
    this.arrowLook.y = y;
  }

  setTouchSwim(dive, surface) {
    this.touchDive = dive;
    this.touchSurface = surface;
  }

  setMobileHudVisible(visible) {
    if (this.mobileJoyEl) {
      this.mobileJoyEl.style.display = visible && this.enabled ? 'block' : 'none';
    }
  }

  lockPointer() {
    if (!this.mobile && document.pointerLockElement !== this.domElement) {
      this.domElement.requestPointerLock?.();
    }
  }

  engage() {
    if (!this.enabled) return;
    this.lockPointer();
    if (this.mobile) {
      this.setMobileHudVisible(true);
    }
  }

  resetInputs() {
    this.keys.clear();
    this.sprintBlend = 0;
    this.joySprint = false;
    this.moveVel.set(0, 0);
    this.joyInput.x = 0;
    this.joyInput.y = 0;
    this.arrowLook.x = 0;
    this.arrowLook.y = 0;
    this._resetMobileJoy?.();
  }

  resetToSpawn() {
    this.pos.set(
      MIRAMAR.spawn.x,
      MIRAMAR.spawn.y + MIRAMAR.spawn.eyeHeight,
      MIRAMAR.spawn.z,
    );
    this.smoothGroundY = MIRAMAR.spawn.y;
    this.yaw = MIRAMAR.spawn.yaw;
    this.pitch = -0.025;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.isSwimming = false;
    this.diveOffset = 0;
    this.resetInputs();
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.syncCamera();
  }

  release() {
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock?.();
    }
    this.resetInputs();
  }

  setEnabled(val) {
    this.enabled = val;
    if (!val) {
      this.release();
      this.joyTouchId = null;
      this.lookTouchId = null;
      this.touchDive = false;
      this.touchSurface = false;
      this.setMobileHudVisible(false);
    } else {
      this.joyTouchId = null;
      this.lookTouchId = null;
      this.resetInputs();
      if (this.mobile) this.setMobileHudVisible(true);
      this.syncCamera();
    }
  }

  getCurrentSurface() {
    return this.currentSurface;
  }

  syncCamera() {
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this._euler);
    this.camera.position.copy(this.pos);
  }

  update(dt, waterSurfaceY = 0) {
    if (!this.enabled) return;
    dt = Math.min(dt, 0.05);

    if (this.mobile) {
      if (this.lookMode === 'arrows' && (this.arrowLook.x !== 0 || this.arrowLook.y !== 0)) {
        this.targetYaw -= this.arrowLook.x * 1.45 * dt;
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + this.arrowLook.y * 0.95 * dt, -1.22, 1.22);
      }
      const damp = 1 - Math.exp(-18 * dt);
      this.yaw += (this.targetYaw - this.yaw) * damp;
      this.pitch += (this.targetPitch - this.pitch) * damp;
    }

    // Gather movement input (WASD / Arrows on desktop, virtual thumbstick on mobile)
    let moveF = this.joyInput.y;
    let moveR = this.joyInput.x;

    if (this.locked || this.keys.size > 0) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;
    }

    const len = Math.hypot(moveF, moveR);
    const moving = len > 0.05;
    if (len > 1) {
      moveF /= len;
      moveR /= len;
    }

    if (moving && !this.hasWalked) {
      this.hasWalked = true;
      this.onFirstWalk?.();
    }

    const groundY = getGroundHeight(this.pos.x, this.pos.z);
    this.waterDepth = waterSurfaceY - groundY;
    const rawSurface = getSurfaceType(this.pos.x, this.pos.z);
    this.isSwimming = rawSurface === 'shallow_water' && this.waterDepth > 1.25;
    this.currentSurface = this.isSwimming ? 'swimming' : rawSurface;

    const prof = SURFACE_PROFILES[this.currentSurface] || SURFACE_PROFILES.dry_sand;
    const spaceHeld = this.keys.has('Space');
    const shiftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const wantSprint = moving && (shiftHeld || this.joySprint || (spaceHeld && this.diveOffset >= -0.05));
    this.sprintBlend += ((wantSprint ? 1 : 0) - this.sprintBlend) * Math.min(1, dt * 10);

    // Subtle +5 deg FOV widening when sprinting
    const targetFov = this.baseFov + 5.0 * this.sprintBlend;
    if (Math.abs(this.camera.fov - targetFov) > 0.01) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    if (moving) {
      this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const speed = THREE.MathUtils.lerp(prof.walk, prof.sprint, this.sprintBlend) * Math.min(1, len);
      const vx = (this._forward.x * moveF + this._right.x * moveR) * speed;
      const vz = (this._forward.z * moveF + this._right.z * moveR) * speed;
      this.moveVel.set(vx, vz);
      const nx = this.pos.x + vx * dt;
      const nz = this.pos.z + vz * dt;
      const clamped = clampPlayerPosition(nx, nz);
      this.pos.x = clamped.x;
      this.pos.z = clamped.z;
      if (clamped.hitOuter) {
        const now = performance.now() * 0.001;
        if (now - this._lastOuterNotice > 6) {
          this._lastOuterNotice = now;
          this.onOuterSwimBoundary?.();
        }
      }

      if (!this.isSwimming) {
        const rate = prof.stepRate * (1.0 + 0.4 * this.sprintBlend);
        this.bobPhase += dt * rate * Math.PI * 2;
        const s = Math.sin(this.bobPhase);
        if (s < 0 && this.prevBobSign >= 0) {
          this.onStep?.(this.currentSurface);
        }
        this.prevBobSign = s;
      }
    } else {
      this.moveVel.set(0, 0);
      this.bobPhase *= Math.max(0, 1 - dt * 6);
    }

    // Smooth vertical tracking: walking vs swimming & diving
    const newGroundY = getGroundHeight(this.pos.x, this.pos.z);
    if (this.isSwimming) {
      const diveKey = this.keys.has('KeyC') || this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.touchDive;
      const surfaceKey = spaceHeld || this.touchSurface;
      const lookingDown = moving && moveF > 0.2 && this.pitch < -0.28;
      if (diveKey || lookingDown) {
        this.diveOffset -= 2.2 * dt;
      } else if (surfaceKey && this.diveOffset < 0) {
        this.diveOffset = Math.min(0, this.diveOffset + 2.7 * dt);
      } else if (this.diveOffset > -0.1) {
        this.diveOffset += (0 - this.diveOffset) * Math.min(1, dt * 3);
      }
      const minEyeY = Math.max(-7.5, newGroundY + 0.45);
      const surfEyeY = waterSurfaceY + 0.28;
      this.diveOffset = Math.max(minEyeY - surfEyeY, Math.min(0, this.diveOffset));
      const targetY = surfEyeY + this.diveOffset;
      this.pos.y += (targetY - this.pos.y) * Math.min(1, dt * 8);
      this.smoothGroundY = newGroundY;
    } else {
      this.diveOffset = 0;
      this.smoothGroundY += (newGroundY - this.smoothGroundY) * Math.min(1, dt * 12);
      const bobAmp = prof.bobAmp * (1.0 + 0.25 * this.sprintBlend);
      const bobOffset = moving ? Math.sin(this.bobPhase) * bobAmp : 0;
      this.pos.y = this.smoothGroundY + MIRAMAR.spawn.eyeHeight + bobOffset;
    }

    this.syncCamera();
  }
}
