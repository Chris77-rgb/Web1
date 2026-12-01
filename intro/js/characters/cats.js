// Mushu (mago), Gajeel (samurái), Castiel (su padre, gran mago) y los gatitos bebé
import * as THREE from 'three';
import { G, mesh, group } from '../engine/toon.js';
import { Cloth } from '../engine/cloth.js';
import { Character } from './rig.js';
import {
  eye, brow, onEllipsoid, faceAlong, pointyEar, fluffyTail, whiskers, catMouth, wizardHat, gem, pawEmblem,
  pawMedallion, pouch,
} from './parts.js';
import { staff, katana, woodenSword } from './weapons.js';

const WHITE = 0xf7f4ef, BLACK = 0x2c2832, PINK_EAR = 0xf2a7b4, NOSE = 0xf0a0aa;

// Cabeza de gato con distintos patrones de pelaje
function catHead(ch, head, o) {
  const pal = ch.pal;
  const s = o.s ?? 1;
  const hr = [0.33 * s, 0.3 * s, 0.3 * s];
  const hc = [0, 0.27 * s, 0.02 * s];
  const P = (yaw, pitch, push = 0) => {
    const e = onEllipsoid(hr[0], hr[1], hr[2], yaw, pitch, push);
    return { p: [hc[0] + e.p[0], hc[1] + e.p[1], hc[2] + e.p[2]], n: e.n };
  };
  const base = o.pattern === 'mushu' ? WHITE : BLACK;
  mesh(G.sphere(32, 24), pal.toon(base), { parent: head, p: hc, s: hr, pal });

  if (o.pattern === 'mushu') {
    // gorro negro en la coronilla y mancha en la nuca (como en la foto)
    mesh(G.partSphere(0, Math.PI * 2, 0, 1.0), pal.toon(BLACK), { parent: head, p: hc, s: [hr[0] * 1.012, hr[1] * 1.012, hr[2] * 1.012], r: [-0.25, 0, 0], outline: false, decal: true });
    const n = P(Math.PI, -0.35, 0.0);
    const sp = group(head, n.p);
    faceAlong(sp, ...n.n);
    mesh(G.sphere(16, 12), pal.toon(BLACK), { parent: sp, s: [0.07 * s, 0.06 * s, 0.03 * s], outline: false, decal: true });
  } else if (o.pattern === 'gajeel') {
    const b = P(0, 0.1, -0.012 * s);
    const bl = group(head, b.p);
    faceAlong(bl, ...b.n);
    mesh(G.sphere(16, 12), pal.toon(WHITE), { parent: bl, s: [0.03 * s, 0.15 * s, 0.03 * s], outline: false, decal: true });
    const m = P(0, -0.36, -0.03 * s);
    const ml = group(head, m.p);
    faceAlong(ml, ...m.n);
    mesh(G.sphere(20, 14), pal.toon(WHITE), { parent: ml, s: [0.11 * s, 0.085 * s, 0.05 * s], outline: false, decal: true });
  } else if (o.pattern === 'castiel') {
    const f = P(0, -0.33, -0.045 * s);
    const fl = group(head, f.p);
    faceAlong(fl, ...f.n);
    mesh(G.sphere(24, 16), pal.toon(WHITE), { parent: fl, s: [0.17 * s, 0.12 * s, 0.07 * s], outline: false, decal: true });
    const b = P(0, 0.12, -0.014 * s);
    const bl = group(head, b.p);
    faceAlong(bl, ...b.n);
    mesh(G.sphere(16, 12), pal.toon(WHITE), { parent: bl, s: [0.05 * s, 0.17 * s, 0.035 * s], outline: false, decal: true });
  }

  // mejillas esponjosas
  const cheekCol = o.pattern === 'mushu' ? WHITE : o.pattern === 'castiel' ? WHITE : BLACK;
  for (const side of [-1, 1]) {
    for (const [dy, dr] of [[-0.18, 0.0], [-0.36, 0.25]]) {
      const c = P(side * 1.15, dy, -0.02 * s);
      const tuft = group(head, c.p);
      tuft.lookAt(new THREE.Vector3(c.p[0] + c.n[0], c.p[1] + c.n[1] - 0.4, c.p[2] + c.n[2]));
      mesh(G.cone(8), pal.toon(dy < -0.3 ? cheekCol : base), { parent: tuft, r: [Math.PI / 2, 0, 0], p: [0, 0, 0.03 * s], s: [0.06 * s, 0.11 * s, 0.05 * s], pal });
    }
  }
  // hocico, nariz y boca
  const mz = P(0, -0.3, -0.03 * s);
  const muz = group(head, mz.p);
  faceAlong(muz, ...mz.n);
  mesh(G.sphere(20, 14), pal.toon(WHITE), { parent: muz, s: [0.12 * s, 0.075 * s, 0.07 * s], outline: o.pattern === 'mushu' ? false : false });
  const ns = P(0, -0.17, 0.004 * s);
  const nose = group(head, ns.p);
  faceAlong(nose, ...ns.n);
  mesh(G.sphere(12, 8), pal.toon(NOSE), { parent: nose, s: [0.03 * s, 0.021 * s, 0.018 * s], outline: false });
  const mo = P(0, -0.27, 0.0);
  ch.mouth = catMouth(head, pal, { p: mo.p, size: 0.02 * s, normal: mo.n });
  for (const side of [-1, 1]) {
    const w = P(side * 0.26, -0.25, 0.0);
    whiskers(head, pal, { p: w.p, side, len: 0.24 * s, color: o.pattern === 'mushu' ? 0x8a8288 : 0xf4f0ea, spread: 0.14, thick: 0.004 * s });
  }
  // ojos y cejas
  for (const side of [-1, 1]) {
    const e = P(side * 0.4, 0.04);
    ch.eyes.push(eye(head, pal, { pos: e.p, normal: e.n, w: 0.078 * s, h: 0.094 * s, iris: o.eye, pupil: 0x16100c, side, tilt: side * -0.05 }));
    const b = P(side * 0.42, 0.33);
    const bw = brow(head, pal, o.browColor ?? 0x2a2428, b.p, b.n, 0.06 * s, 0.012 * s);
    ch.brows.push(bw);
  }
  // orejas
  for (const side of [-1, 1]) {
    const e = P(side * (o.earYaw ?? 0.78), o.earPitch ?? 0.72, -0.03 * s);
    const ear = pointyEar(head, pal, {
      p: e.p, r: [-0.1, 0, -side * (o.earTilt ?? 0.42)], w: 0.115 * s, h: (o.earH ?? 0.21) * s, outer: o.earColor ?? BLACK, inner: PINK_EAR,
    });
    ch.j(side < 0 ? 'earR' : 'earL', ear);
  }
  return { hc, hr, P };
}

function catLegs(ch, hips, o) {
  const pal = ch.pal;
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = ch.j(side < 0 ? 'legR' : 'legL', group(hips, [side * o.legX, 0, 0]));
    mesh(G.capsule(o.legR, o.legLen), pal.toon(o.pants), { parent: leg, p: [0, -o.legLen * 0.5 - o.legR * 0.4, 0], pal });
    if (o.wrap) {
      mesh(G.cyl(o.legR * 1.12, o.legR * 1.08, o.legLen * 0.8, 14), pal.toon(o.wrap), { parent: leg, p: [0, -o.legLen * 0.75, 0], pal });
      mesh(G.torus(o.legR * 1.12, 0.01, 6, 18), pal.toon(0xd9a93a), { parent: leg, p: [0, -o.legLen * 0.5, 0], r: [Math.PI / 2, 0, 0], outline: false });
    }
    mesh(G.sphere(), pal.toon(WHITE), { parent: leg, p: [0, -o.footY, 0.03], s: o.foot, pal });
    legs.push(leg);
  }
  return legs;
}

function catArms(ch, torso, o) {
  const pal = ch.pal;
  for (const side of [-1, 1]) {
    const arm = ch.j(side < 0 ? 'armR' : 'armL', group(torso, [side * o.x, o.y, 0], [0, 0, side * 0.14]));
    if (o.bell) {
      mesh(G.cyl(o.r * 0.9, o.r * 1.7, o.len, 18, true), pal.toon(o.color, { side: THREE.DoubleSide }), { parent: arm, p: [0, -o.len / 2, 0], pal });
      mesh(G.torus(o.r * 1.7, 0.014, 6, 24), pal.toon(0xe8b23a), { parent: arm, p: [0, -o.len, 0], r: [Math.PI / 2, 0, 0], outline: false });
      mesh(G.sphere(16, 12), pal.toon(o.color), { parent: arm, p: [0, -0.01, 0], s: o.r * 1.05, pal });
    } else {
      mesh(G.capsule(o.r, o.len * 0.6), pal.toon(o.color), { parent: arm, p: [0, -o.len / 2, 0], pal });
      if (o.cuff) mesh(G.torus(o.r * 1.05, 0.012, 6, 20), pal.toon(o.cuff), { parent: arm, p: [0, -o.len * 0.8, 0], r: [Math.PI / 2, 0, 0], outline: false });
    }
    const hand = ch.j(side < 0 ? 'handR' : 'handL', group(arm, [0, -o.len - o.paw * 0.4, 0]));
    mesh(G.sphere(16, 12), pal.toon(WHITE), { parent: hand, s: o.paw, pal });
  }
}

// Coloca un emblema sobre una superficie de revolución (perfil [[r,y],...])
function onLathe(profile, y, ang, push = 0.005) {
  let r = profile[0][0];
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
    if ((y <= y0 && y >= y1) || (y >= y0 && y <= y1)) { r = r0 + (r1 - r0) * ((y - y0) / (y1 - y0 || 1)); break; }
  }
  return { p: [Math.sin(ang) * (r + push), y, Math.cos(ang) * (r + push)], n: [Math.sin(ang), 0, Math.cos(ang)] };
}

// ------------------------------------------------------------------
export class Mushu extends Character {
  constructor() { super('mushu'); this.build(); this.finalize(); }
  build() {
    const pal = this.pal, R = this.root;
    const BLUE = 0x2b55c8, RED = 0xc42f3a, GOLD = 0xe8b23a;
    const hips = this.j('hips', group(R, [0, 0.27, 0]));
    catLegs(this, hips, { legX: 0.1, legR: 0.07, legLen: 0.05, pants: 0x2a4aa8, footY: 0.2, foot: [0.085, 0.062, 0.115] });
    const torso = this.j('torso', group(hips, [0, 0, 0]));
    mesh(G.sphere(), pal.toon(BLUE), { parent: torso, p: [0, 0.2, 0], s: [0.22, 0.24, 0.2], pal });
    // túnica
    const prof = [[0.13, 0.42], [0.19, 0.37], [0.225, 0.27], [0.24, 0.15], [0.27, 0.02], [0.3, -0.1], [0.305, -0.13]];
    mesh(G.lathe('mushuRobe', prof.map(([r, y]) => [r, y]).reverse(), 36), pal.toon(BLUE, { side: THREE.DoubleSide }), { parent: torso, pal });
    const front = G.custom('mushuFront', () => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * 1.012, y)).reverse(), 10, -0.28, 0.56));
    mesh(front, pal.toon(RED, { side: THREE.DoubleSide }), { parent: torso, outline: false });
    for (const a of [-0.3, 0.27]) {
      const edge = G.custom('mushuEdge', () => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * 1.02, y)).reverse(), 3, 0, 0.05));
      mesh(edge, pal.toon(GOLD, { side: THREE.DoubleSide }), { parent: torso, r: [0, a, 0], outline: false });
    }
    mesh(G.torus(0.305, 0.015, 6, 40), pal.toon(GOLD), { parent: torso, p: [0, -0.125, 0], r: [Math.PI / 2, 0, 0], outline: false });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.31;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.35) continue;
      const q = onLathe(prof, -0.07, a, 0.006);
      const tri = group(torso, q.p);
      faceAlong(tri, ...q.n);
      mesh(G.cone(3), pal.toon(GOLD), { parent: tri, r: [0, 0, 0], s: [0.03, 0.05, 0.004], outline: false });
    }
    // cinturón
    mesh(G.torus(0.243, 0.022, 6, 32), pal.toon(0x6b4428), { parent: torso, p: [0, 0.12, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.9, 1], pal });
    pouch(torso, pal, { p: [-0.17, 0.08, 0.14], r: [0, -0.8, 0], s: 0.075, color: 0x7a4b2a });
    gem(torso, pal, { p: [0, 0.13, 0.225], size: 0.03, color: 0x3f8cff });
    // cuello
    mesh(G.torus(0.14, 0.045, 8, 28), pal.toon(BLUE), { parent: torso, p: [0, 0.41, 0], r: [Math.PI / 2 - 0.15, 0, 0], pal });
    mesh(G.torus(0.14, 0.012, 6, 28), pal.toon(GOLD), { parent: torso, p: [0, 0.445, 0.005], r: [Math.PI / 2 - 0.15, 0, 0], outline: false });
    catArms(this, torso, { x: 0.22, y: 0.34, len: 0.2, r: 0.07, color: BLUE, bell: true, paw: 0.064 });
    // bastón en la mano izquierda (+x)
    const st = staff(pal, { length: 1.0, orbR: 0.07, key: 'mushuStaff' });
    st.position.set(0, 0.46, 0.03);
    this.J.handL.add(st);
    this.staff = st;
    // cola
    const tail = this.j('tail', fluffyTail(torso, pal, { p: [0, 0.03, -0.17], color: BLACK, count: 6, r0: 0.055, r1: 0.095, len: 0.085 }));
    tail.userData.tailPose = { base: -1.0, curl: 0.38, side: 0.5 };
    // cabeza
    const head = this.j('head', group(torso, [0, 0.42, 0]));
    catHead(this, head, { pattern: 'mushu', eye: 0xe8a33a, earYaw: 1.0, earPitch: 0.62, earTilt: 0.62, earH: 0.2, browColor: 0x2a2428 });
    const hat = wizardHat(head, pal, {
      p: [0, 0.49, -0.02], r: [-0.12, 0, 0.06], brimR: 0.45, coneR: 0.19, height: 0.52, color: 0x2c56c9, band: RED,
      bend: [-0.16, 0.0, -0.18], droop: 0.26, key: 'mushuHat',
    });
    const tip = hat.userData.tip;
    mesh(G.sphere(16, 12), pal.toon(0xf0b53a), { parent: hat, p: [tip[0], tip[1] - 0.03, tip[2]], s: 0.052, pal });
    gem(hat, pal, { p: [0, 0.06, 0.2], r: [-0.08, 0, 0], size: 0.045, color: 0x3f8cff });
    this.j('hat', hat);
  }
}

// ------------------------------------------------------------------
export class Gajeel extends Character {
  constructor() { super('gajeel'); this.build(); this.finalize(); }
  build() {
    const pal = this.pal, R = this.root;
    const NAVY = 0x262f6a, NAVY_D = 0x1b214e, GOLD = 0xdcaa3c, CREAM = 0xf1e6cf;
    const hips = this.j('hips', group(R, [0, 0.27, 0]));
    catLegs(this, hips, { legX: 0.11, legR: 0.075, legLen: 0.05, pants: NAVY_D, wrap: NAVY, footY: 0.2, foot: [0.085, 0.062, 0.115] });
    const torso = this.j('torso', group(hips, [0, 0, 0]));
    mesh(G.sphere(), pal.toon(NAVY), { parent: torso, p: [0, 0.22, 0], s: [0.22, 0.24, 0.2], pal });
    // cuello cruzado del kimono
    for (const side of [-1, 1]) {
      mesh(G.box(1, 1, 1), pal.toon(CREAM), { parent: torso, p: [side * 0.05, 0.3, 0.18], r: [-0.3, 0, -side * 0.5], s: [0.04, 0.2, 0.02], pal });
    }
    // hombreras
    for (const side of [-1, 1]) {
      const sh = group(torso, [side * 0.2, 0.34, 0], [0, 0, -side * 0.75]);
      mesh(G.partSphere(0, Math.PI * 2, 0, Math.PI / 2.2), pal.toon(NAVY, { side: THREE.DoubleSide }), { parent: sh, s: [0.13, 0.1, 0.13], pal });
      mesh(G.torus(1, 0.1, 6, 28), pal.toon(GOLD), { parent: sh, p: [0, 0.015, 0], r: [Math.PI / 2, 0, 0], s: [0.125, 0.125, 0.12], outline: false });
    }
    // hakama
    const hk = [[0.22, 0.13], [0.25, 0.02], [0.29, -0.13], [0.3, -0.15]];
    mesh(G.lathe('gajeelHakama', hk.slice().reverse(), 32), pal.toon(NAVY_D, { side: THREE.DoubleSide }), { parent: torso, pal });
    mesh(G.torus(0.297, 0.012, 6, 36), pal.toon(GOLD), { parent: torso, p: [0, -0.145, 0], r: [Math.PI / 2, 0, 0], outline: false });
    // creciente dorado en el lateral
    mesh(G.torus(0.035, 0.01, 6, 16, Math.PI * 1.3), pal.toon(GOLD), { parent: torso, p: [-0.24, -0.05, 0.12], r: [0, -0.9, 0.6], outline: false });
    // cinturón de cuerda con medallón
    mesh(G.torus(0.232, 0.03, 8, 32), pal.toon(CREAM), { parent: torso, p: [0, 0.12, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.9, 1], pal });
    for (const side of [-1, 1]) {
      mesh(G.sphere(12, 10), pal.toon(CREAM), { parent: torso, p: [side * 0.07, 0.12, 0.2], s: [0.05, 0.04, 0.035], pal });
      mesh(G.capsule(0.016, 0.1), pal.toon(CREAM), { parent: torso, p: [side * 0.05, 0.03, 0.21], r: [0.15, 0, side * 0.25], pal });
    }
    pawMedallion(torso, pal, { p: [0, 0.12, 0.225], radius: 0.06, disc: GOLD, paw: 0x2a2030, rim: 0x2a2030, thick: 0.03 });
    // bufanda
    mesh(G.torus(0.14, 0.05, 8, 28), pal.toon(NAVY), { parent: torso, p: [0, 0.41, 0.01], r: [Math.PI / 2 - 0.2, 0, 0], pal });
    const scarf = new Cloth({ pal, width: 0.17, length: 0.55, color: NAVY, trimColor: CREAM, trim: 0.12, trimSides: false, topCurve: 0.0, flare: 0.25, seed: 5, segU: 4, segV: 10, baseAngle: 0.5 });
    scarf.restSide = 0.32;
    scarf.group.position.set(0.1, 0.4, -0.12);
    torso.add(scarf.group);
    this.cloths.push(scarf);
    catArms(this, torso, { x: 0.215, y: 0.32, len: 0.17, r: 0.06, color: NAVY, cuff: GOLD, paw: 0.062 });
    // katana en la mano derecha (-x)
    const kt = katana(pal, { length: 0.62 });
    kt.position.set(0, 0, 0.02);
    kt.rotation.set(Math.PI / 2 - 0.5, 0, 0);
    this.J.handR.add(kt);
    this.katana = kt;
    const ws = woodenSword(pal, { length: 0.45 });
    ws.position.set(0, 0, 0.02);
    ws.rotation.set(Math.PI / 2 - 0.5, 0, 0);
    this.J.handR.add(ws);
    ws.visible = false;
    this.woodSword = ws;
    // cola
    const tail = this.j('tail', fluffyTail(torso, pal, { p: [0, 0.03, -0.17], color: BLACK, count: 6, r0: 0.06, r1: 0.1, len: 0.085 }));
    tail.userData.tailPose = { base: -1.0, curl: 0.38, side: -0.5 };
    // cabeza
    const head = this.j('head', group(torso, [0, 0.42, 0]));
    catHead(this, head, { pattern: 'gajeel', eye: 0xaab27a, earYaw: 0.72, earPitch: 0.8, earTilt: 0.42, earH: 0.24, browColor: 0x4a4552 });
    // sombrero jingasa
    const hat = this.j('hat', group(head, [0, 0.52, 0.0], [-0.1, 0, 0]));
    mesh(G.cone(32), pal.toon(NAVY_D), { parent: hat, p: [0, 0.07, 0], s: [0.5, 0.17, 0.5], pal });
    mesh(G.torus(0.5, 0.017, 6, 48), pal.toon(GOLD), { parent: hat, p: [0, -0.015, 0], r: [Math.PI / 2, 0, 0], outline: false });
    mesh(G.sphere(10, 8), pal.toon(GOLD), { parent: hat, p: [0, 0.155, 0], s: [0.03, 0.02, 0.03], outline: false });
    const pe = group(hat, [0, 0.07, 0.26], [-0.33, 0, 0]);
    pawEmblem(pe, pal, GOLD, 0.11, { depth: 0.2 });
  }
}

// ------------------------------------------------------------------
export class Castiel extends Character {
  constructor() { super('castiel'); this.build(); this.finalize(); }
  build() {
    const pal = this.pal, R = this.root;
    const BLUE = 0x2448c4, BLUE_D = 0x1b3592, GOLD = 0xe8b23a;
    const hips = this.j('hips', group(R, [0, 0.45, 0]));
    catLegs(this, hips, { legX: 0.13, legR: 0.08, legLen: 0.2, pants: BLUE_D, footY: 0.39, foot: [0.1, 0.07, 0.14] });
    const torso = this.j('torso', group(hips, [0, 0, 0]));
    mesh(G.sphere(), pal.toon(BLUE), { parent: torso, p: [0, 0.33, 0], s: [0.28, 0.36, 0.24], pal });
    const prof = [[0.17, 0.7], [0.26, 0.62], [0.29, 0.42], [0.31, 0.18], [0.35, -0.1], [0.41, -0.32], [0.46, -0.43], [0.45, -0.45]];
    mesh(G.lathe('castielRobe', prof.slice().reverse(), 40), pal.toon(BLUE, { side: THREE.DoubleSide }), { parent: torso, pal });
    const front = G.custom('castielFront', () => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * 1.01, y)).reverse(), 10, -0.22, 0.44));
    mesh(front, pal.toon(BLUE_D, { side: THREE.DoubleSide }), { parent: torso, outline: false });
    for (const a of [-0.24, 0.22]) {
      const edge = G.custom('castielEdge', () => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * 1.018, y)).reverse(), 3, 0, 0.05));
      mesh(edge, pal.toon(GOLD, { side: THREE.DoubleSide }), { parent: torso, r: [0, a, 0], outline: false });
    }
    // runas doradas en el panel delantero
    for (let i = 0; i < 4; i++) {
      const q = onLathe(prof, -0.04 - i * 0.09, 0, 0.012);
      const rg = group(torso, q.p);
      faceAlong(rg, ...q.n);
      mesh(G.box(1, 1, 1), pal.toon(GOLD), { parent: rg, r: [0, 0, i % 2 ? 0.785 : 0], s: [0.035, 0.035, 0.006], outline: false });
    }
    mesh(G.torus(0.458, 0.018, 6, 48), pal.toon(GOLD), { parent: torso, p: [0, -0.445, 0], r: [Math.PI / 2, 0, 0], outline: false });
    // triángulos y huellas doradas en el bajo
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.22;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.3) continue;
      const q = onLathe(prof, -0.38, a, 0.008);
      const tri = group(torso, q.p);
      faceAlong(tri, ...q.n);
      mesh(G.cone(3), pal.toon(GOLD), { parent: tri, s: [0.04, 0.06, 0.004], outline: false });
    }
    for (const a of [0.9, 2.0, -0.9, -2.0, 3.14]) {
      const q = onLathe(prof, -0.2, a, 0.01);
      const pw = group(torso, q.p);
      faceAlong(pw, ...q.n);
      pawEmblem(pw, pal, GOLD, 0.075, { depth: 0.15 });
    }
    // cinturón y libro
    mesh(G.torus(0.31, 0.025, 6, 36), pal.toon(0x6b4428), { parent: torso, p: [0, 0.17, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.85, 1], pal });
    const book = group(torso, [-0.21, 0.09, 0.18], [0, -0.7, 0]);
    mesh(G.box(1, 1, 1), pal.toon(0x2a2d55), { parent: book, s: [0.13, 0.16, 0.06], pal });
    pawEmblem(book, pal, GOLD, 0.06, { p: [0, 0, 0.032], depth: 0.2 });
    // cuerda blanca sobre el pecho
    mesh(G.torus(0.17, 0.016, 6, 24, Math.PI), pal.toon(0xf2ece0), { parent: torso, p: [0, 0.57, 0.18], r: [-0.45, 0, Math.PI], pal });
    // cuello y medallón
    mesh(G.torus(0.17, 0.06, 8, 30), pal.toon(BLUE), { parent: torso, p: [0, 0.68, 0], r: [Math.PI / 2 - 0.12, 0, 0], pal });
    mesh(G.torus(0.17, 0.014, 6, 30), pal.toon(GOLD), { parent: torso, p: [0, 0.72, 0.01], r: [Math.PI / 2 - 0.12, 0, 0], outline: false });
    pawMedallion(torso, pal, { p: [0, 0.62, 0.22], r: [-0.25, 0, 0], radius: 0.06, disc: GOLD, paw: 0x2a2030, rim: 0x1b2a6a, thick: 0.03 });
    // capa
    const cape = new Cloth({ pal, width: 0.62, length: 1.0, color: BLUE, trimColor: GOLD, trim: 0.05, topCurve: 0.16, flare: 0.35, seed: 9, segU: 12, segV: 14 });
    cape.group.position.set(0, 0.67, -0.17);
    torso.add(cape.group);
    this.cloths.push(cape);
    catArms(this, torso, { x: 0.28, y: 0.55, len: 0.3, r: 0.08, color: BLUE, bell: true, paw: 0.075 });
    // bastón grande en la mano izquierda (+x)
    const st = staff(pal, { length: 1.85, orbR: 0.11, big: true, wood: 0x5a3824, key: 'castielStaff' });
    st.position.set(0, 0.9, 0.03);
    this.J.handL.add(st);
    this.staff = st;
    // cola
    const tail = this.j('tail', fluffyTail(torso, pal, { p: [0, -0.1, -0.25], color: BLACK, count: 7, r0: 0.07, r1: 0.12, len: 0.11 }));
    tail.userData.tailPose = { base: -1.1, curl: 0.3, side: -0.7 };
    // cabeza
    const head = this.j('head', group(torso, [0, 0.72, 0]));
    catHead(this, head, { s: 1.12, pattern: 'castiel', eye: 0x6cc04a, earYaw: 1.0, earPitch: 0.62, earTilt: 0.62, earH: 0.22, browColor: 0x4a4552 });
    const hat = wizardHat(head, pal, {
      p: [0, 0.54, -0.02], r: [-0.1, 0, 0.05], brimR: 0.6, coneR: 0.23, height: 0.78, color: BLUE, band: BLUE_D,
      bend: [-0.28, 0.0, -0.15], droop: 0.4, key: 'castielHat',
    });
    const tip = hat.userData.tip;
    gem(hat, pal, { p: [tip[0] - 0.02, tip[1] - 0.06, tip[2]], r: [0, 0.4, 0.3], size: 0.06, color: 0x3f8cff });
    gem(hat, pal, { p: [0, 0.07, 0.238], r: [-0.05, 0, 0], size: 0.06, color: 0x3f8cff });
    for (const a of [-0.75, 0.75]) {
      const pw = group(hat, [Math.sin(a) * 0.24, 0.06, Math.cos(a) * 0.24], [0, a, 0]);
      pawEmblem(pw, pal, GOLD, 0.05, { depth: 0.2 });
    }
    this.j('hat', hat);
  }
}

// ------------------------------------------------------------------
// Gatito recién nacido (en la cesta). pattern: 'mushu' | 'gajeel'
export class BabyKitten extends Character {
  constructor(pattern) { super('baby_' + pattern); this.pattern = pattern; this.build(); this.finalize(); }
  build() {
    const pal = this.pal, R = this.root;
    const isM = this.pattern === 'mushu';
    const body = this.j('torso', group(R, [0, 0, 0]));
    mesh(G.sphere(), pal.toon(BLACK), { parent: body, p: [0, 0.09, 0], s: [0.14, 0.12, 0.13], pal });
    const head = this.j('head', group(body, [0, 0.16, 0.02]));
    const hr = [0.15, 0.135, 0.14], hc = [0, 0.11, 0];
    mesh(G.sphere(28, 20), pal.toon(isM ? WHITE : BLACK), { parent: head, p: hc, s: hr, pal });
    if (isM) {
      // coronilla negra y manchita en la nuca, como en la foto
      mesh(G.partSphere(0, Math.PI * 2, 0, 0.78), pal.toon(BLACK), { parent: head, p: hc, s: [hr[0] * 1.015, hr[1] * 1.015, hr[2] * 1.015], r: [-0.3, 0, 0], outline: false, decal: true });
      const e = onEllipsoid(hr[0], hr[1], hr[2], Math.PI, -0.62, 0);
      const sp = group(head, [hc[0] + e.p[0], hc[1] + e.p[1], hc[2] + e.p[2]]);
      faceAlong(sp, ...e.n);
      mesh(G.sphere(14, 10), pal.toon(BLACK), { parent: sp, s: [0.032, 0.026, 0.012], outline: false, decal: true });
    }
    for (const side of [-1, 1]) {
      const e = onEllipsoid(hr[0], hr[1], hr[2], side * 0.85, 0.62, -0.01);
      const ear = pointyEar(head, pal, {
        p: [hc[0] + e.p[0], hc[1] + e.p[1], hc[2] + e.p[2]], r: [0, 0, -side * 0.5], w: 0.075, h: 0.1,
        outer: isM ? 0x3a3640 : BLACK, inner: isM ? 0xf2e8ea : PINK_EAR, innerScale: 0.7,
      });
      this.j(side < 0 ? 'earR' : 'earL', ear);
      // ojos cerrados (dormidos)
      const ey = onEllipsoid(hr[0], hr[1], hr[2], side * 0.42, 0.0, 0.002);
      const eg = group(head, [hc[0] + ey.p[0], hc[1] + ey.p[1], hc[2] + ey.p[2]]);
      faceAlong(eg, ...ey.n);
      mesh(G.torus(0.025, 0.006, 5, 10, Math.PI), pal.basic(isM ? 0x2a2026 : 0x8a8290), { parent: eg, r: [0, 0, Math.PI], outline: false, shadow: false });
    }
    const ns = onEllipsoid(hr[0], hr[1], hr[2], 0, -0.25, 0.004);
    const nose = group(head, [hc[0] + ns.p[0], hc[1] + ns.p[1], hc[2] + ns.p[2]]);
    faceAlong(nose, ...ns.n);
    mesh(G.sphere(10, 8), pal.toon(NOSE), { parent: nose, s: [0.018, 0.012, 0.01], outline: false });
  }
  idle(t) {
    const J = this.J;
    J.head.rotation.z = Math.sin(t * 1.1 + this.seed) * 0.06;
    J.head.rotation.x = Math.sin(t * 0.7 + this.seed) * 0.04;
    J.torso.scale.y = 1 + Math.sin(t * 2.6 + this.seed) * 0.03;
    this.earTwitch(t);
  }
}
