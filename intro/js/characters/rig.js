// Esqueleto simple por jerarquía de grupos + animaciones procedurales
import * as THREE from 'three';
import { Palette } from '../engine/toon.js';
import { blink, clamp } from '../engine/anim.js';
import { poseTail } from './parts.js';

export class Character {
  constructor(name) {
    this.name = name;
    this.pal = new Palette(name);
    this.root = new THREE.Group();
    this.root.name = name;
    this.joints = {};
    this.cloths = [];
    this.eyes = [];
    this.brows = [];
    this.seed = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
    this.expr = 'neutral';
    this.browBase = [];
  }

  // Registra una articulación y guarda su transformación base
  j(name, obj) {
    this.joints[name] = obj;
    obj.userData.base = {
      p: obj.position.clone(), r: obj.rotation.clone(), s: obj.scale.clone(),
    };
    return obj;
  }
  get J() { return this.joints; }

  finalize() {
    for (const k in this.joints) {
      const o = this.joints[k];
      o.userData.base = { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() };
    }
    for (const b of this.brows) b.userData.baseInner = { p: b.userData.inner.position.clone(), r: b.userData.inner.rotation.clone() };
  }

  reset() {
    for (const k in this.joints) {
      const o = this.joints[k], b = o.userData.base;
      o.position.copy(b.p); o.rotation.copy(b.r); o.scale.copy(b.s);
    }
    for (const e of this.eyes) {
      e.userData.lid.scale.y = 1;
      if (e.userData.inner) e.userData.inner.rotation.z = e.userData.baseTilt;
    }
    for (const b of this.brows) {
      b.userData.inner.position.copy(b.userData.baseInner.p);
      b.userData.inner.rotation.copy(b.userData.baseInner.r);
    }
    if (this.mouth && this.mouth.userData.smile) {
      const sm = this.mouth.userData.smile;
      sm.visible = true;
      sm.scale.y = sm.scale.x;
      this.mouth.userData.open.visible = false;
    }
    this.root.visible = true;
    this.setOpacity(1);
  }

  place(x, z, yaw = 0, y = 0) {
    this.root.position.set(x, y, z);
    this.root.rotation.set(0, yaw, 0);
  }

  setOpacity(a) { this.pal.setOpacity(a); }

  // Respiración, parpadeo, cola y orejas
  idle(t, amt = 1) {
    const J = this.J;
    const br = Math.sin(t * 2.2 + this.seed) * 0.5 + 0.5;
    if (J.torso) J.torso.scale.y = J.torso.userData.base.s.y * (1 + 0.018 * br * amt);
    if (J.head) {
      J.head.rotation.z += Math.sin(t * 0.9 + this.seed) * 0.03 * amt;
      J.head.rotation.x += Math.sin(t * 1.3 + this.seed * 2) * 0.02 * amt;
      J.head.position.y += br * 0.008 * amt;
    }
    if (J.armL) J.armL.rotation.z += -0.03 * br * amt;
    if (J.armR) J.armR.rotation.z += 0.03 * br * amt;
    this.tailWag(t, 0.5 * amt);
    this.blinkAt(t);
    this.earTwitch(t);
  }

  blinkAt(t, openness = 1) {
    const b = blink(t, this.seed) * openness;
    for (const e of this.eyes) e.userData.lid.scale.y = Math.max(0.06, b);
  }

  closeEyes(k) {
    for (const e of this.eyes) e.userData.lid.scale.y = Math.max(0.06, e.userData.lid.scale.y * (1 - k));
  }

  earTwitch(t) {
    const J = this.J;
    const ph = (t + this.seed * 0.37) % 4.3;
    const tw = ph < 0.25 ? Math.sin((ph / 0.25) * Math.PI) * 0.25 : 0;
    if (J.earL) J.earL.rotation.z += tw;
  }

  tailWag(t, amt = 1, speed = 4) {
    const J = this.J;
    if (!J.tail) return;
    const b = J.tail.userData.tailPose || { base: -0.6, curl: 0.25 };
    poseTail(J.tail, b.base, b.curl, Math.sin(t * speed + this.seed) * 0.35 * amt, Math.sin(t * speed * 0.8) * 0.2 * amt, b.side || 0);
  }

  // Ciclo de caminar/correr. phase en radianes; amt 0..1; run 0..1
  walk(phase, amt = 1, run = 0) {
    const J = this.J;
    const sw = Math.sin(phase);
    const legAmp = (0.55 + run * 0.35) * amt;
    const armAmp = (0.5 + run * 0.4) * amt;
    if (J.legL) J.legL.rotation.x += sw * legAmp;
    if (J.legR) J.legR.rotation.x -= sw * legAmp;
    if (J.armL) J.armL.rotation.x -= sw * armAmp;
    if (J.armR) J.armR.rotation.x += sw * armAmp;
    const bob = Math.abs(Math.cos(phase)) * (0.045 + run * 0.05) * amt;
    if (J.hips) J.hips.position.y += bob;
    if (J.torso) {
      J.torso.rotation.x += run * 0.22 * amt;
      J.torso.rotation.y += sw * 0.08 * amt;
      J.torso.rotation.z += Math.cos(phase) * 0.03 * amt;
    }
    if (J.head) J.head.rotation.x -= run * 0.12 * amt;
  }

  // Expresión: ajusta cejas y boca. k 0..1
  expression(name, k = 1) {
    const set = EXPR[name] || EXPR.neutral;
    this.brows.forEach((b, i) => {
      const side = i === 0 ? -1 : 1;
      const base = b.userData.baseInner;
      b.userData.inner.rotation.z = base.r.z + set.browRot * side * k;
      b.userData.inner.position.y = base.p.y + set.browY * k;
    });
    if (this.mouth && this.mouth.userData.open) {
      const open = set.open * k > 0.5;
      this.mouth.userData.open.visible = open;
      this.mouth.userData.smile.visible = !open;
      this.mouth.userData.smile.scale.y = this.mouth.userData.smile.scale.x * (set.smile ?? 1);
    }
    for (const e of this.eyes) {
      if (set.eyeScale) e.userData.lid.scale.y *= 1 + (set.eyeScale - 1) * k;
      if (e.userData.inner) e.userData.inner.rotation.z = e.userData.baseTilt + (set.eyeTilt || 0) * e.userData.side * k;
    }
  }

  updateCloth(t, params = {}) {
    for (const c of this.cloths) c.update(t, params);
    if (this.onCloth) this.onCloth(t, params);
  }

  // mira hacia un punto (solo la cabeza, limitado)
  lookYaw(yaw, pitch = 0) {
    if (!this.J.head) return;
    this.J.head.rotation.y += clamp(yaw, -0.9, 0.9);
    this.J.head.rotation.x += clamp(pitch, -0.6, 0.6);
  }
}

// browRot: giro de las cejas (positivo = enfadado/decidido), browY: altura
const EXPR = {
  neutral: { browRot: 0, browY: 0, open: 0, smile: 1 },
  determined: { browRot: 0.35, browY: -0.01, open: 0, smile: 0.6 },
  angry: { browRot: 0.55, browY: -0.02, open: 0, smile: -1, eyeTilt: 0.15 },
  surprised: { browRot: -0.25, browY: 0.035, open: 1, eyeScale: 1.12 },
  sad: { browRot: -0.5, browY: 0.01, open: 0, smile: -1, eyeTilt: -0.25 },
  crying: { browRot: -0.6, browY: 0.012, open: 1, eyeTilt: -0.3, eyeScale: 0.7 },
  happy: { browRot: -0.15, browY: 0.015, open: 0, smile: 1.3 },
  soft: { browRot: -0.3, browY: 0.01, open: 0, smile: 1 },
  pain: { browRot: -0.45, browY: -0.005, open: 1 },
};
