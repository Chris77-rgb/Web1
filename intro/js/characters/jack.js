// Jack: labrador caballero (capa y bufanda azules, armadura con ribetes dorados)
import * as THREE from 'three';
import { G, mesh, group } from '../engine/toon.js';
import { Cloth } from '../engine/cloth.js';
import { Character } from './rig.js';
import { eye, brow, onEllipsoid, faceAlong, pawMedallion, pawEmblem, fluffyTail, pouch, smileMouth } from './parts.js';
import { swordBlade } from './weapons.js';

const C = {
  fur: 0xf2c27c, furDark: 0xe3a65c, muzzle: 0xf8ddb0, nose: 0x4a2a1e, eye: 0x7a4519, brow: 0x9a6430,
  blue: 0x2f4fb3, blueDark: 0x233c8c, cream: 0xf1e6c8, gold: 0xe6b24a, leather: 0x7b4a2a, belt: 0x3c2a20,
  pants: 0x4a3324, blush: 0xf49a9a,
};

export class Jack extends Character {
  constructor() {
    super('jack');
    this.build();
    this.finalize();
  }

  build() {
    const pal = this.pal, R = this.root;
    const t = (c, o) => pal.toon(c, o);
    const hips = this.j('hips', group(R, [0, 0.42, 0]));

    // --- piernas ---
    for (const side of [-1, 1]) {
      const leg = this.j(side < 0 ? 'legR' : 'legL', group(hips, [side * 0.16, 0, 0]));
      mesh(G.capsule(0.1, 0.1), t(C.pants), { parent: leg, p: [0, -0.12, 0], pal });
      mesh(G.cyl(0.118, 0.112, 0.14, 20), t(C.blue), { parent: leg, p: [0, -0.23, 0], pal });
      for (const y of [-0.17, -0.29]) mesh(G.torus(0.116, 0.014, 6, 24), t(C.gold), { parent: leg, p: [0, y, 0], r: [Math.PI / 2, 0, 0], outline: false });
      mesh(G.sphere(), t(C.muzzle), { parent: leg, p: [0, -0.335, 0.045], s: [0.13, 0.095, 0.17], pal });
    }

    // --- torso ---
    const torso = this.j('torso', group(hips, [0, 0, 0]));
    const bodyRx = 0.34, bodyRy = 0.36, bodyRz = 0.29;
    mesh(G.sphere(), t(C.blue), { parent: torso, p: [0, 0.3, 0], s: [bodyRx, bodyRy, bodyRz], pal });
    // franjas crema del tabardo
    for (const ph of [-0.42, 0.42]) {
      mesh(G.partSphere(Math.PI / 2 + ph - 0.12, 0.24, 0.35, 1.9), t(C.cream), { parent: torso, p: [0, 0.3, 0], s: [bodyRx * 1.012, bodyRy * 1.01, bodyRz * 1.02], outline: false, decal: true });
    }
    // correa de cuero cruzada
    mesh(G.torus(1, 0.07, 6, 40), t(C.leather), { parent: torso, p: [0, 0.31, 0], r: [0, Math.PI / 2, 0.7], order: 'ZYX', s: [0.3, 0.36, 0.3], outline: false });
    // faldón
    const skirt = G.custom('jackSkirt', () => new THREE.CylinderGeometry(0.305, 0.37, 0.24, 32, 1, true));
    mesh(skirt, t(C.blue, { side: THREE.DoubleSide }), { parent: torso, p: [0, 0.0, 0], pal });
    const skirtStripe = G.custom('jackSkirtStripe', () => new THREE.CylinderGeometry(0.309, 0.374, 0.236, 8, 1, true, -0.22, 0.2));
    for (const a of [0, 0.42]) mesh(skirtStripe, t(C.cream, { side: THREE.DoubleSide }), { parent: torso, p: [0, 0.0, 0], r: [0, a, 0], outline: false });
    mesh(skirtStripe, t(C.cream, { side: THREE.DoubleSide }), { parent: torso, p: [0, 0.0, 0], r: [0, -0.62, 0], outline: false });
    mesh(G.torus(0.37, 0.016, 6, 40), t(C.gold), { parent: torso, p: [0, -0.12, 0], r: [Math.PI / 2, 0, 0], outline: false });
    // cinturón y hebilla
    mesh(G.torus(0.305, 0.042, 8, 40), t(C.belt), { parent: torso, p: [0, 0.13, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1], pal });
    pawMedallion(torso, pal, { p: [0, 0.13, 0.27], radius: 0.085 });
    pouch(torso, pal, { p: [-0.21, 0.07, 0.19], r: [0, -0.7, 0], s: 0.11 });
    // espada envainada (lado izquierdo del personaje = +x)
    const sheath = this.j('sheath', group(torso, [0.3, 0.12, -0.06], [-0.75, 0, 0.35]));
    mesh(G.cyl(0.032, 0.026, 0.4, 12), t(0x5a3a26), { parent: sheath, p: [0, -0.19, 0], pal });
    mesh(G.cone(10), t(C.gold), { parent: sheath, p: [0, -0.4, 0], r: [Math.PI, 0, 0], s: [0.03, 0.05, 0.03], outline: false });
    const hilt = this.j('sheathHilt', group(sheath, [0, 0.03, 0]));
    mesh(G.box(1, 1, 1), t(C.gold), { parent: hilt, s: [0.15, 0.032, 0.05], pal });
    mesh(G.cyl(0.024, 0.024, 0.13, 10), t(C.leather), { parent: hilt, p: [0, 0.08, 0], pal });
    mesh(G.sphere(12, 8), t(C.gold), { parent: hilt, p: [0, 0.16, 0], s: 0.035, pal });

    // hombreras
    for (const side of [-1, 1]) {
      const sh = group(torso, [side * 0.3, 0.53, 0], [0, 0, -side * 0.55]);
      mesh(G.partSphere(0, Math.PI * 2, 0, Math.PI / 2), t(C.blue, { side: THREE.DoubleSide }), { parent: sh, s: [0.17, 0.13, 0.16], pal });
      mesh(G.torus(1, 0.1, 6, 32), t(C.gold), { parent: sh, r: [Math.PI / 2, 0, 0], s: [0.17, 0.16, 0.17], outline: false });
      for (const a of [-0.6, 0, 0.6]) mesh(G.sphere(8, 6), t(C.gold), { parent: sh, p: [Math.sin(a) * 0.11, 0.075, Math.cos(a) * 0.1], s: 0.02, outline: false });
    }

    // brazos
    for (const side of [-1, 1]) {
      const arm = this.j(side < 0 ? 'armR' : 'armL', group(torso, [side * 0.33, 0.47, 0], [0, 0, side * 0.12]));
      mesh(G.capsule(0.085, 0.08), t(C.blue), { parent: arm, p: [0, -0.09, 0], pal });
      mesh(G.cyl(0.097, 0.104, 0.14, 16), t(C.leather), { parent: arm, p: [0, -0.2, 0], pal });
      mesh(G.torus(0.1, 0.012, 6, 20), t(C.gold), { parent: arm, p: [0, -0.14, 0], r: [Math.PI / 2, 0, 0], outline: false });
      const hand = this.j(side < 0 ? 'handR' : 'handL', group(arm, [0, -0.31, 0]));
      mesh(G.sphere(), t(C.muzzle), { parent: hand, s: [0.095, 0.09, 0.095], pal });
    }
    // espada desenvainada (en la mano derecha)
    const blade = swordBlade(pal, { length: 0.75, width: 0.085, color: 0xdfe6ee, guard: C.gold, grip: C.leather, pommelGem: 0x3a7bff });
    blade.position.set(0, -0.02, 0.02);
    blade.rotation.set(Math.PI / 2, 0, 0);
    this.J.handR.add(blade);
    this.drawnSword = blade;
    blade.visible = false;

    // bufanda
    mesh(G.torus(0.215, 0.1, 10, 32), t(C.blue), { parent: torso, p: [0, 0.6, 0.03], r: [Math.PI / 2 - 0.22, 0, 0], pal });
    mesh(G.sphere(), t(C.blue), { parent: torso, p: [0.15, 0.55, 0.22], s: [0.095, 0.085, 0.08], pal });
    mesh(G.sphere(), t(C.blueDark), { parent: torso, p: [0.19, 0.45, 0.24], r: [0, 0, 0.4], s: [0.06, 0.1, 0.05], pal });
    // capa
    const cape = new Cloth({ pal, width: 0.6, length: 0.92, color: C.blue, trimColor: C.cream, trim: 0.07, topCurve: 0.14, flare: 0.45, seed: 2, segU: 12, segV: 14 });
    cape.restSide = -0.3;
    cape.group.position.set(0, 0.62, -0.2);
    torso.add(cape.group);
    this.cloths.push(cape);
    this.cape = cape;
    this.capeEmblem = pawEmblem(torso, pal, C.gold, 0.13, { depth: 0.2 });

    // cola
    const tail = this.j('tail', fluffyTail(torso, pal, { p: [0.1, 0.02, -0.24], color: 0xeab568, count: 5, r0: 0.075, r1: 0.115, len: 0.1 }));
    tail.userData.tailPose = { base: -0.85, curl: 0.3, side: -1.05 };

    // --- cabeza ---
    const head = this.j('head', group(torso, [0, 0.66, 0]));
    const hc = [0, 0.37, 0.02];
    const hr = [0.46, 0.41, 0.42];
    mesh(G.sphere(32, 24), t(C.fur), { parent: head, p: hc, s: hr, pal });
    // mechones en la frente
    const tufts = [[-0.1, 0.75, 0.12, 0.45, -0.35], [0.02, 0.785, 0.1, 0.3, 0.05], [0.13, 0.75, 0.12, 0.4, 0.45]];
    for (const [x, y, z, rx, rz] of tufts) {
      mesh(G.cone(10), t(C.fur), { parent: head, p: [x, y, z], r: [rx, 0, rz], s: [0.09, 0.13, 0.07], pal });
    }
    // hocico, nariz y boca
    mesh(G.sphere(), t(C.muzzle), { parent: head, p: [0, 0.25, 0.33], s: [0.21, 0.15, 0.15], pal });
    mesh(G.sphere(16, 12), t(C.nose), { parent: head, p: [0, 0.315, 0.475], s: [0.08, 0.058, 0.05], pal });
    mesh(G.sphere(8, 6), pal.basic(0xffffff), { parent: head, p: [-0.025, 0.34, 0.515], s: [0.02, 0.012, 0.01], outline: false, shadow: false });
    this.mouth = smileMouth(head, pal, { p: [0, 0.205, 0.475], size: 0.05, normal: [0, -0.25, 1] });
    // ojos
    for (const side of [-1, 1]) {
      const e = onEllipsoid(hr[0], hr[1], hr[2], side * 0.37, 0.13, 0.0);
      const ey = eye(head, pal, { pos: [hc[0] + e.p[0], hc[1] + e.p[1], hc[2] + e.p[2]], normal: e.n, w: 0.088, h: 0.108, iris: C.eye, side });
      this.eyes.push(ey);
      const b = onEllipsoid(hr[0], hr[1], hr[2], side * 0.38, 0.4, 0.0);
      const bw = brow(head, pal, C.brow, [hc[0] + b.p[0], hc[1] + b.p[1], hc[2] + b.p[2]], b.n, 0.085, 0.017);
      bw.userData.inner.rotation.z = side * 0.25;
      this.brows.push(bw);
      // rubor
      const c = onEllipsoid(hr[0], hr[1], hr[2], side * 0.62, -0.08, 0.002);
      const bl = group(head, [hc[0] + c.p[0], hc[1] + c.p[1], hc[2] + c.p[2]]);
      faceAlong(bl, ...c.n);
      mesh(G.sphere(14, 10), pal.basic(C.blush, { transparent: true, opacity: 0.85 }), { parent: bl, s: [0.065, 0.04, 0.012], outline: false, shadow: false });
    }
    // orejas caídas
    for (const side of [-1, 1]) {
      const ear = this.j(side < 0 ? 'earR' : 'earL', group(head, [side * 0.37, 0.6, -0.02], [0, side * 0.25, side * 0.32]));
      mesh(G.sphere(), t(C.furDark), { parent: ear, p: [0, -0.2, 0], s: [0.13, 0.28, 0.08], r: [0, 0, side * -0.08], pal });
    }
    this.bodyRadius = 0.45;
  }

  setSword(drawn) {
    this.drawnSword.visible = drawn;
    this.J.sheathHilt.visible = !drawn;
  }

  onCloth() {
    this.cape.attach(this.capeEmblem, 0.72, 0.8, 0.012);
    // el emblema está en el espacio de la capa: lo pasamos al del torso
    this.capeEmblem.position.add(this.cape.group.position);
  }
}
