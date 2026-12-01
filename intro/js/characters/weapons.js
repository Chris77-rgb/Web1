// Armas y bastones modelados por código
import * as THREE from 'three';
import { G, mesh, group, taperedTube, glowSprite } from '../engine/toon.js';

function extrude(key, shape, depth = 0.02, bevel = 0.006) {
  return G.custom(key, () => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 10,
    });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    return g;
  });
}

// Espada recta: la hoja sale hacia +Y desde la guarda; el puño hacia -Y
export function swordBlade(pal, o = {}) {
  const { length = 0.7, width = 0.08, color = 0xdfe6ee, guard = 0xe6b24a, grip = 0x7b4a2a, pommelGem = null, key = 'sword', dark = false, vein = null } = o;
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const w = width / 2;
  s.moveTo(-w, 0);
  s.lineTo(-w * 0.92, length * 0.78);
  s.lineTo(0, length);
  s.lineTo(w * 0.92, length * 0.78);
  s.lineTo(w, 0);
  s.lineTo(-w, 0);
  const bladeGeo = extrude(key + 'blade' + length + width, s, 0.018, 0.006);
  mesh(bladeGeo, pal.toon(color, dark ? {} : { emissive: 0x334455, emissiveIntensity: 0.25 }), { parent: g, pal });
  // filo central
  mesh(G.box(1, 1, 1), pal.toon(dark ? 0x1a1418 : 0xffffff), { parent: g, p: [0, length * 0.42, 0], s: [width * 0.12, length * 0.8, 0.032], outline: false });
  if (vein) {
    const vm = pal.basic(vein);
    mesh(G.box(1, 1, 1), vm, { parent: g, p: [0, length * 0.45, 0], s: [width * 0.1, length * 0.78, 0.036], outline: false, shadow: false });
    for (const [y, a, l] of [[0.25, 0.7, 0.22], [0.45, -0.6, 0.2], [0.62, 0.65, 0.16], [0.34, -0.7, 0.14]]) {
      mesh(G.box(1, 1, 1), vm, { parent: g, p: [Math.sin(a) * l * width * 2.2, length * y, 0], r: [0, 0, a], s: [width * 0.08, length * l, 0.036], outline: false, shadow: false });
    }
  }
  mesh(G.box(1, 1, 1), pal.toon(guard), { parent: g, p: [0, 0, 0], s: [width * 2.4, 0.035, 0.06], pal });
  mesh(G.cyl(0.022, 0.024, 0.15, 10), pal.toon(grip), { parent: g, p: [0, -0.08, 0], pal });
  if (pommelGem) {
    mesh(G.sphere(12, 8), pal.toon(guard), { parent: g, p: [0, -0.17, 0], s: 0.035, pal });
    mesh(G.sphere(10, 8), pal.toon(pommelGem, { emissive: pommelGem, emissiveIntensity: 0.5 }), { parent: g, p: [0, -0.17, 0.025], s: 0.018, outline: false });
  } else {
    mesh(G.sphere(12, 8), pal.toon(guard), { parent: g, p: [0, -0.17, 0], s: 0.03, pal });
  }
  return g;
}

// Hoja ancha de los soldados de élite
export function broadBlade(pal, o = {}) {
  const { length = 0.85, width = 0.15, color = 0x2a2228, guard = 0xc89a3a, grip = 0x3a2a24, vein = 0xff3030 } = o;
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const w = width / 2;
  s.moveTo(-w * 0.8, 0);
  s.lineTo(-w, length * 0.3);
  s.lineTo(-w * 0.9, length * 0.8);
  s.lineTo(0, length);
  s.lineTo(w * 1.05, length * 0.72);
  s.lineTo(w * 0.95, length * 0.25);
  s.lineTo(w * 0.8, 0);
  s.lineTo(-w * 0.8, 0);
  mesh(extrude('broad' + length, s, 0.03, 0.008), pal.toon(color), { parent: g, pal });
  const vm = pal.basic(vein);
  const cracks = [[0, 0.1, 0.55, 0.05, 0], [-0.25, 0.3, 0.25, 0.6, 1], [0.28, 0.42, 0.22, -0.7, 1], [-0.2, 0.6, 0.18, 0.5, 1], [0.1, 0.72, 0.15, -0.3, 1]];
  for (const [x, y, l, a] of cracks) {
    for (const z of [0.021, -0.021]) {
      mesh(G.box(1, 1, 1), vm, { parent: g, p: [x * width, length * (y + l / 2), z], r: [0, 0, a], s: [width * 0.07, length * l, 0.006], outline: false, shadow: false });
    }
  }
  mesh(G.box(1, 1, 1), pal.toon(guard), { parent: g, s: [width * 1.9, 0.045, 0.08], pal });
  mesh(G.cyl(0.026, 0.028, 0.16, 10), pal.toon(grip), { parent: g, p: [0, -0.09, 0], pal });
  mesh(G.sphere(12, 8), pal.toon(guard), { parent: g, p: [0, -0.18, 0], s: 0.035, pal });
  return g;
}

// Katana curva de Gajeel
export function katana(pal, o = {}) {
  const { length = 0.78, color = 0xdfe6ee, guard = 0xe1b04a, wrap = 0x2a3478, tassel = 0x2a3478 } = o;
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const w = 0.045;
  const curve = 0.07;
  // lomo y filo curvados
  s.moveTo(-w / 2, 0);
  s.quadraticCurveTo(-w / 2 + curve * 0.6, length * 0.55, curve, length);
  s.lineTo(curve + 0.004, length * 0.985);
  s.quadraticCurveTo(w / 2 + curve * 0.5, length * 0.5, w / 2, 0);
  s.lineTo(-w / 2, 0);
  mesh(extrude('katana' + length, s, 0.012, 0.004), pal.toon(color, { emissive: 0x334466, emissiveIntensity: 0.3 }), { parent: g, pal });
  // línea de temple
  mesh(G.box(1, 1, 1), pal.basic(0xffffff), { parent: g, p: [0.022, length * 0.4, 0], r: [0, 0, -0.06], s: [0.006, length * 0.75, 0.02], outline: false, shadow: false });
  // tsuba
  mesh(G.cyl(1, 1, 1, 20), pal.toon(guard), { parent: g, p: [0, 0, 0], s: [0.065, 0.022, 0.05], pal });
  mesh(G.box(1, 1, 1), pal.toon(guard), { parent: g, p: [0, 0.03, 0], s: [0.05, 0.04, 0.025], outline: false });
  // empuñadura
  mesh(G.cyl(0.024, 0.026, 0.22, 10), pal.toon(wrap), { parent: g, p: [0, -0.12, 0], pal });
  for (let i = 0; i < 4; i++) {
    mesh(G.octa(), pal.toon(0xf1e6c8), { parent: g, p: [0, -0.04 - i * 0.05, 0.022], s: [0.012, 0.016, 0.006], outline: false });
  }
  mesh(G.cyl(0.028, 0.028, 0.03, 12), pal.toon(guard), { parent: g, p: [0, -0.245, 0], pal });
  // borla con cascabel
  const ts = group(g, [0, -0.26, 0]);
  mesh(G.cyl(0.004, 0.004, 0.08, 5), pal.toon(0xd9a93a), { parent: ts, p: [0, -0.04, 0], outline: false });
  mesh(G.sphere(12, 8), pal.toon(guard), { parent: ts, p: [0, -0.09, 0], s: 0.028, pal });
  mesh(G.cone(10), pal.toon(tassel), { parent: ts, p: [0, -0.16, 0], s: [0.035, 0.1, 0.035], pal });
  g.userData.tassel = ts;
  return g;
}

// Bastón de mago: vara de madera, garras doradas y orbe brillante
export function staff(pal, o = {}) {
  const { length = 1.05, wood = 0x7a4b2c, gold = 0xe8b23a, orb = 0x58c4ff, orbR = 0.075, big = false, key = 'staff' } = o;
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const k = i / 6;
    pts.push([Math.sin(k * 7) * 0.012, -length * 0.85 + k * length * 0.85, Math.cos(k * 5) * 0.01]);
  }
  const shaft = taperedTube(pts, [[0, big ? 0.03 : 0.022], [1, big ? 0.04 : 0.03]], 10, false);
  mesh(G.custom(key + 'shaft', () => shaft), pal.toon(wood), { parent: g, pal });
  if (big) {
    // espiral dorada
    const hel = [];
    for (let i = 0; i <= 40; i++) {
      const k = i / 40;
      const a = k * Math.PI * 10;
      hel.push([Math.cos(a) * 0.042, -length * 0.8 + k * length * 0.75, Math.sin(a) * 0.042]);
    }
    const helix = taperedTube(hel, [[0, 0.01], [1, 0.012]], 6, false);
    mesh(G.custom(key + 'helix', () => helix), pal.toon(gold), { parent: g, outline: false });
  } else {
    for (const y of [-0.55, -0.25]) mesh(G.torus(0.032, 0.01, 6, 16), pal.toon(gold), { parent: g, p: [0, y, 0], r: [Math.PI / 2, 0, 0], outline: false });
  }
  // cabeza del bastón
  const head = group(g, [0, 0.0, 0]);
  mesh(G.cyl(0.04, 0.03, 0.08, 12), pal.toon(gold), { parent: head, p: [0, 0.02, 0], pal });
  const clawN = big ? 4 : 3;
  for (let i = 0; i < clawN; i++) {
    const a = (i / clawN) * Math.PI * 2 + 0.4;
    const claw = group(head, [0, 0.06, 0], [0, a, 0]);
    const cp = taperedTube([[0, 0, 0], [orbR * 1.0, orbR * 0.8, 0], [orbR * 1.25, orbR * 2.0, 0], [orbR * 0.55, orbR * 3.0, 0]], [[0, 0.022], [0.6, 0.016], [1, 0.004]], 8, true);
    mesh(G.custom(key + 'claw' + orbR, () => cp), pal.toon(gold), { parent: claw, pal });
  }
  const orbY = 0.06 + orbR * 1.6;
  const orbMesh = mesh(big ? G.ico(1) : G.sphere(20, 14), pal.toon(orb, { emissive: orb, emissiveIntensity: 0.9 }), { parent: head, p: [0, orbY, 0], s: orbR, pal });
  mesh(G.sphere(8, 6), pal.basic(0xffffff), { parent: head, p: [-orbR * 0.35, orbY + orbR * 0.4, orbR * 0.6], s: orbR * 0.22, outline: false, shadow: false });
  const glow = glowSprite(orb, orbR * 7, 0.75);
  glow.position.set(0, orbY, 0);
  head.add(glow);
  g.userData.orb = orbMesh;
  g.userData.glow = glow;
  g.userData.orbPos = new THREE.Vector3(0, orbY, 0);
  g.userData.head = head;
  return g;
}

// Espada de madera para entrenar
export function woodenSword(pal, o = {}) {
  const { length = 0.55 } = o;
  const g = new THREE.Group();
  mesh(G.box(1, 1, 1), pal.toon(0xc8955a), { parent: g, p: [0, length / 2, 0], s: [0.05, length, 0.025], pal });
  mesh(G.box(1, 1, 1), pal.toon(0x8a5a36), { parent: g, s: [0.14, 0.03, 0.04], pal });
  mesh(G.cyl(0.02, 0.02, 0.12, 8), pal.toon(0x6b4228), { parent: g, p: [0, -0.065, 0], pal });
  return g;
}
