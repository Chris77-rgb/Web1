// Perros soldados de Hades: el capitán blanco (élite) y los soldados rasos morados
import * as THREE from 'three';
import { G, mesh, group } from '../engine/toon.js';
import { Cloth } from '../engine/cloth.js';
import { Character } from './rig.js';
import { eye, brow, onEllipsoid, faceAlong, pointyEar, fluffyTail, gem } from './parts.js';
import { broadBlade, swordBlade } from './weapons.js';

const BONE = 0xe2d7bc;

function skull(parent, pal, o) {
  const { p, r = [0, 0, 0], s = 0.1, color = BONE, dark = 0x2a1e1e } = o;
  const g = group(parent, p, r);
  mesh(G.sphere(18, 14), pal.toon(color), { parent: g, s: [s, s * 0.9, s * 0.92], pal });
  mesh(G.box(1, 1, 1), pal.toon(color), { parent: g, p: [0, -s * 0.7, s * 0.25], s: [s * 1.1, s * 0.45, s * 0.9], pal });
  for (const side of [-1, 1]) {
    mesh(G.sphere(10, 8), pal.basic(dark), { parent: g, p: [side * s * 0.38, -s * 0.05, s * 0.78], s: [s * 0.26, s * 0.3, s * 0.15], outline: false, shadow: false });
  }
  mesh(G.sphere(8, 6), pal.basic(dark), { parent: g, p: [0, -s * 0.38, s * 0.86], s: [s * 0.1, s * 0.12, s * 0.08], outline: false, shadow: false });
  for (let i = -1; i <= 1; i++) mesh(G.box(1, 1, 1), pal.basic(dark), { parent: g, p: [i * s * 0.25, -s * 0.72, s * 0.71], s: [s * 0.04, s * 0.3, s * 0.02], outline: false, shadow: false });
  return g;
}

export class HadesSoldier extends Character {
  constructor(kind = 'raso', idx = 0) {
    super(kind === 'elite' ? 'elite' : 'raso' + idx);
    this.kind = kind;
    this.seed += idx * 13;
    this.build();
    this.finalize();
  }

  build() {
    const pal = this.pal, R = this.root;
    const elite = this.kind === 'elite';
    const C = elite
      ? { fur: 0xf2eeea, furShade: 0xcfc6cc, inner: 0xa06a8c, armor: 0x2c2428, armor2: 0x3a3034, trim: 0xc89a3a, cape: 0x8e1c26, scarf: 0x3a3436, pants: 0x241e22 }
      : { fur: 0x3d3150, furShade: 0x2c233b, inner: 0x9a62b8, armor: 0xa3242c, armor2: 0x7d1a22, trim: 0xd9a440, cape: 0xb0262e, scarf: 0xb0262e, pants: 0x241c2e };
    const hips = this.j('hips', group(R, [0, 0.38, 0]));
    for (const side of [-1, 1]) {
      const leg = this.j(side < 0 ? 'legR' : 'legL', group(hips, [side * 0.14, 0, 0]));
      mesh(G.capsule(0.085, 0.08), pal.toon(C.pants), { parent: leg, p: [0, -0.12, 0], pal });
      mesh(G.cyl(0.098, 0.092, 0.12, 16), pal.toon(C.armor), { parent: leg, p: [0, -0.21, 0], pal });
      mesh(G.torus(0.096, 0.013, 6, 20), pal.toon(C.trim), { parent: leg, p: [0, -0.15, 0], r: [Math.PI / 2, 0, 0], outline: false });
      mesh(G.torus(0.093, 0.013, 6, 20), pal.toon(C.trim), { parent: leg, p: [0, -0.26, 0], r: [Math.PI / 2, 0, 0], outline: false });
      mesh(G.sphere(), pal.toon(C.fur), { parent: leg, p: [0, -0.31, 0.04], s: [0.1, 0.075, 0.14], pal });
    }
    const torso = this.j('torso', group(hips, [0, 0, 0]));
    mesh(G.sphere(), pal.toon(C.armor), { parent: torso, p: [0, 0.27, 0], s: [0.27, 0.3, 0.23], pal });
    // faldón
    const sk = G.custom('wolfSkirt', () => new THREE.CylinderGeometry(0.25, 0.32, 0.2, 28, 1, true));
    mesh(sk, pal.toon(elite ? C.cape : C.armor2, { side: THREE.DoubleSide }), { parent: torso, p: [0, 0.0, 0], pal });
    mesh(G.torus(0.32, 0.013, 6, 36), pal.toon(C.trim), { parent: torso, p: [0, -0.1, 0], r: [Math.PI / 2, 0, 0], outline: false });
    // cinturón
    mesh(G.torus(0.25, 0.035, 8, 32), pal.toon(elite ? C.trim : 0x3a2620), { parent: torso, p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1], pal });
    if (elite) {
      gem(torso, pal, { p: [0, 0.1, 0.22], size: 0.05, color: 0xd8202c, frame: C.trim });
      // ribetes dorados en V
      for (const side of [-1, 1]) mesh(G.box(1, 1, 1), pal.toon(C.trim), { parent: torso, p: [side * 0.07, 0.3, 0.2], r: [-0.3, 0, -side * 0.55], s: [0.03, 0.24, 0.02], outline: false });
    } else {
      mesh(G.cyl(1, 1, 1, 20), pal.toon(C.trim), { parent: torso, p: [0, 0.1, 0.215], r: [Math.PI / 2, 0, 0], s: [0.045, 0.03, 0.045], pal });
      // peto dorado con calavera
      const plate = group(torso, [0, 0.33, 0.19], [-0.25, 0, 0]);
      mesh(G.cyl(1, 1, 1, 24), pal.toon(C.trim), { parent: plate, r: [Math.PI / 2, 0, 0], s: [0.085, 0.03, 0.085], pal });
      skull(plate, pal, { p: [0, 0.005, 0.025], s: 0.05, color: 0x8a5a20, dark: 0x3a2010 });
    }
    // hombreras
    for (const side of [-1, 1]) {
      const sh = group(torso, [side * 0.26, 0.45, 0], [0, 0, -side * 0.5]);
      if (elite && side < 0) {
        mesh(G.partSphere(0, Math.PI * 2, 0, Math.PI / 2), pal.toon(C.armor2, { side: THREE.DoubleSide }), { parent: sh, s: [0.15, 0.11, 0.14], pal });
        skull(sh, pal, { p: [0, 0.09, 0.02], r: [0, 0.3, side * -0.5], s: 0.085 });
      } else {
        mesh(G.partSphere(0, Math.PI * 2, 0, Math.PI / 2), pal.toon(elite ? C.armor2 : C.trim, { side: THREE.DoubleSide }), { parent: sh, s: [0.15, 0.11, 0.14], pal });
        mesh(G.torus(1, 0.1, 6, 28), pal.toon(elite ? C.trim : 0x7d1a22), { parent: sh, r: [Math.PI / 2, 0, 0], s: [0.15, 0.14, 0.14], outline: false });
      }
    }
    // brazos
    for (const side of [-1, 1]) {
      const arm = this.j(side < 0 ? 'armR' : 'armL', group(torso, [side * 0.29, 0.4, 0], [0, 0, side * 0.14]));
      mesh(G.capsule(0.075, 0.08), pal.toon(elite ? 0x241e22 : C.pants), { parent: arm, p: [0, -0.09, 0], pal });
      mesh(G.cyl(0.088, 0.094, 0.12, 14), pal.toon(C.armor), { parent: arm, p: [0, -0.19, 0], pal });
      mesh(G.torus(0.09, 0.012, 6, 18), pal.toon(C.trim), { parent: arm, p: [0, -0.135, 0], r: [Math.PI / 2, 0, 0], outline: false });
      const hand = this.j(side < 0 ? 'handR' : 'handL', group(arm, [0, -0.29, 0]));
      mesh(G.sphere(16, 12), pal.toon(C.fur), { parent: hand, s: 0.08, pal });
    }
    // arma en la mano derecha (-x)
    const weapon = elite
      ? broadBlade(pal, { length: 0.82, width: 0.16 })
      : swordBlade(pal, { length: 0.6, width: 0.085, color: 0xc9ced6, guard: C.trim, grip: 0x3a2620, key: 'wolfsword' });
    weapon.position.set(0, -0.01, 0.02);
    weapon.rotation.set(Math.PI / 2 - 0.35, 0, 0);
    this.J.handR.add(weapon);
    this.weapon = weapon;
    // bufanda y capa
    mesh(G.torus(0.17, 0.07, 8, 28), pal.toon(C.scarf), { parent: torso, p: [0, 0.53, 0.02], r: [Math.PI / 2 - 0.2, 0, 0], pal });
    const cape = new Cloth({
      pal, width: 0.56, length: elite ? 0.85 : 0.6, color: C.cape, trimColor: C.cape, trim: 0, topCurve: 0.14, flare: 0.5,
      seed: 3 + this.seed % 7, segU: 14, segV: 12, jag: 0.3, jagCount: elite ? 5 : 4,
    });
    cape.group.position.set(0, 0.52, -0.17);
    cape.restSide = elite ? -0.15 : 0.12;
    torso.add(cape.group);
    this.cloths.push(cape);
    // cola
    const tail = this.j('tail', fluffyTail(torso, pal, { p: [0, 0.02, -0.22], color: C.fur, count: 6, r0: 0.07, r1: 0.12, len: 0.1 }));
    tail.userData.tailPose = { base: -1.3, curl: 0.3, side: elite ? 0.6 : -0.5 };

    // --- cabeza de lobo ---
    const head = this.j('head', group(torso, [0, 0.55, 0]));
    const hr = [0.32, 0.29, 0.3], hc = [0, 0.27, 0];
    const P = (yaw, pitch, push = 0) => {
      const e = onEllipsoid(hr[0], hr[1], hr[2], yaw, pitch, push);
      return { p: [hc[0] + e.p[0], hc[1] + e.p[1], hc[2] + e.p[2]], n: e.n };
    };
    mesh(G.sphere(30, 22), pal.toon(C.fur), { parent: head, p: hc, s: hr, pal });
    // hocico alargado
    mesh(G.sphere(20, 14), pal.toon(C.fur), { parent: head, p: [0, 0.19, 0.26], r: [0.15, 0, 0], s: [0.12, 0.095, 0.2], pal });
    mesh(G.sphere(12, 10), pal.toon(0x1a1418), { parent: head, p: [0, 0.225, 0.455], s: [0.045, 0.033, 0.035], pal });
    mesh(G.torus(0.035, 0.007, 5, 10, Math.PI), pal.basic(0x1a1418), { parent: head, p: [0, 0.135, 0.42], r: [-0.3, 0, 0], outline: false, shadow: false });
    // pelo en punta: coronilla, mejillas y nuca
    const spikes = [
      [0, 0.66, -0.05, -0.5, 0, 0.1, 0.22], [-0.12, 0.6, -0.1, -0.7, 0, 0.5, 0.2], [0.12, 0.6, -0.1, -0.7, 0, -0.5, 0.2],
      [0, 0.52, -0.25, -1.4, 0, 0, 0.2], [-0.2, 0.45, -0.2, -1.2, 0, 0.9, 0.18], [0.2, 0.45, -0.2, -1.2, 0, -0.9, 0.18],
      [0.07, 0.64, 0.07, 0.4, 0, -0.3, 0.16], [-0.06, 0.62, 0.1, 0.6, 0, 0.3, 0.14],
    ];
    for (const [x, y, z, rx, ry, rz, h] of spikes) {
      mesh(G.cone(8), pal.toon(C.fur), { parent: head, p: [x, y, z], r: [rx, ry, rz], s: [0.08, h, 0.07], pal });
    }
    for (const side of [-1, 1]) {
      for (const [dy, len] of [[-0.05, 0.2], [-0.32, 0.17], [-0.55, 0.12]]) {
        const c = P(side * 1.2, dy, -0.03);
        const tuft = group(head, c.p);
        tuft.lookAt(new THREE.Vector3(c.p[0] + c.n[0] * 2, c.p[1] + c.n[1] - 0.6, c.p[2] + c.n[2] - 0.2));
        mesh(G.cone(8), pal.toon(C.fur), { parent: tuft, r: [Math.PI / 2, 0, 0], p: [0, 0, 0.05], s: [0.07, len, 0.06], pal });
      }
    }
    // ojos rojos brillantes y cejas enfadadas
    for (const side of [-1, 1]) {
      const e = P(side * 0.36, 0.1);
      this.eyes.push(eye(head, pal, { pos: e.p, normal: e.n, w: 0.068, h: 0.06, iris: 0xff2a2a, pupil: 0x6a0a10, glow: true, side, tilt: side * 0.32, pupilScale: 0.7 }));
      const b = P(side * 0.36, 0.3);
      const bw = brow(head, pal, elite ? 0x5a4a52 : 0x16101c, b.p, b.n, 0.08, 0.018);
      bw.userData.inner.rotation.z = side * 0.45;
      this.brows.push(bw);
    }
    // brillo rojo de los ojos (se activa en la oscuridad)
    // orejas altas
    for (const side of [-1, 1]) {
      const e = P(side * 0.62, 0.72, -0.04);
      const ear = pointyEar(head, pal, { p: e.p, r: [-0.15, 0, -side * 0.28], w: 0.12, h: 0.33, outer: C.fur, inner: C.inner, depth: 0.5 });
      this.j(side < 0 ? 'earR' : 'earL', ear);
    }
    if (elite) {
      // corona de laurel roja en el lado izquierdo
      const laurel = group(head, [0.17, 0.5, 0.12], [0.2, 0.5, -0.5]);
      for (let i = 0; i < 5; i++) {
        const a = i * 0.32;
        const leaf = group(laurel, [Math.sin(a) * 0.12, Math.cos(a) * 0.12 - 0.12, 0], [0, 0, -a - 0.5]);
        mesh(G.sphere(12, 8), pal.toon(0xb5232e), { parent: leaf, p: [0.04, 0, 0], s: [0.055, 0.022, 0.012], pal });
        mesh(G.sphere(12, 8), pal.toon(0xb5232e), { parent: leaf, p: [-0.035, 0.012, 0], r: [0, 0, 0.6], s: [0.05, 0.02, 0.012], pal });
      }
    }
  }
}
