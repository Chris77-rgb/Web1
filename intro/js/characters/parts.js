// Piezas reutilizables para los personajes (ojos, orejas, emblemas, gemas...)
import * as THREE from 'three';
import { G, mesh, group, taperedTube } from '../engine/toon.js';

// Orienta un objeto para que su eje +Z apunte en la dirección de la normal (x,y,z)
export function faceAlong(obj, nx, ny, nz) {
  const n = new THREE.Vector3(nx, ny, nz).normalize();
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
}

// Punto sobre un elipsoide (centrado en el origen) dado un ángulo horizontal (yaw) y vertical (pitch)
export function onEllipsoid(rx, ry, rz, yaw, pitch, push = 0) {
  const x = Math.sin(yaw) * Math.cos(pitch);
  const y = Math.sin(pitch);
  const z = Math.cos(yaw) * Math.cos(pitch);
  // normal del elipsoide en ese punto
  const nx = x / rx, ny = y / ry, nz = z / rz;
  const nl = Math.hypot(nx, ny, nz);
  return {
    p: [x * rx + (nx / nl) * push, y * ry + (ny / nl) * push, z * rz + (nz / nl) * push],
    n: [nx / nl, ny / nl, nz / nl],
  };
}

// Ojo grande estilo chibi. Devuelve el grupo; su escala Y se usa para parpadear.
export function eye(parent, pal, o) {
  const {
    pos, normal, w = 0.08, h = 0.1, iris = 0x6b3b16, pupil = 0x1a0d08, slit = false,
    rimColor = 0x1c1216, glow = false, tilt = 0, side = 1, pupilScale = 1,
  } = o;
  const g = group(parent);
  g.position.set(pos[0], pos[1], pos[2]);
  faceAlong(g, normal[0], normal[1], normal[2]);
  const inner = group(g);
  inner.rotation.z = tilt;
  const lid = group(inner); // se escala en Y para parpadear
  const rimMat = pal.basic(rimColor);
  const irisMat = glow ? pal.basic(iris) : pal.basic(iris);
  mesh(G.sphere(20, 14), rimMat, { parent: lid, s: [w, h, w * 0.45], outline: false, shadow: false });
  mesh(G.sphere(20, 14), irisMat, { parent: lid, p: [0, -h * 0.04, w * 0.12], s: [w * 0.84, h * 0.84, w * 0.4], outline: false, shadow: false });
  if (slit) {
    mesh(G.sphere(16, 12), pal.basic(pupil), { parent: lid, p: [0, 0, w * 0.22], s: [w * 0.26 * pupilScale, h * 0.66, w * 0.3], outline: false, shadow: false });
  } else {
    mesh(G.sphere(16, 12), pal.basic(pupil), { parent: lid, p: [0, -h * 0.06, w * 0.2], s: [w * 0.5 * pupilScale, h * 0.56 * pupilScale, w * 0.3], outline: false, shadow: false });
  }
  if (!glow) {
    // brillos
    mesh(G.sphere(12, 8), pal.basic(0xffffff), { parent: lid, p: [w * 0.32 * side, h * 0.36, w * 0.36], s: [w * 0.3, w * 0.34, w * 0.15], outline: false, shadow: false });
    mesh(G.sphere(10, 8), pal.basic(0xffffff), { parent: lid, p: [-w * 0.3 * side, -h * 0.34, w * 0.36], s: [w * 0.14, w * 0.14, w * 0.1], outline: false, shadow: false });
  } else {
    mesh(G.sphere(12, 8), pal.basic(0xffd0c0), { parent: lid, p: [w * 0.25 * side, h * 0.25, w * 0.36], s: [w * 0.18, w * 0.18, w * 0.12], outline: false, shadow: false });
  }
  g.userData.lid = lid;
  g.userData.inner = inner;
  g.userData.baseTilt = tilt;
  g.userData.side = side;
  return g;
}

// Ceja: pequeña cápsula oscura
export function brow(parent, pal, color, pos, normal, len = 0.09, thick = 0.018) {
  const g = group(parent);
  g.position.set(pos[0], pos[1], pos[2]);
  faceAlong(g, normal[0], normal[1], normal[2]);
  const inner = group(g);
  mesh(G.capsule(thick, len, 4, 8), pal.basic(color), { parent: inner, r: [0, 0, Math.PI / 2], outline: false, shadow: false });
  g.userData.inner = inner;
  return g;
}

// Emblema de huella (almohadilla + 4 deditos), mirando hacia +Z
export function pawEmblem(parent, pal, color, size = 0.1, o = {}) {
  const g = group(parent);
  if (o.p) g.position.set(...o.p);
  if (o.r) g.rotation.set(...o.r);
  const m = pal.toon(color, o.emissive ? { emissive: color, emissiveIntensity: o.emissive } : {});
  const depth = o.depth ?? 0.25;
  mesh(G.sphere(16, 10), m, { parent: g, p: [0, -size * 0.22, 0], s: [size * 0.42, size * 0.34, size * depth], outline: false });
  const toes = [[-0.42, 0.18], [-0.15, 0.42], [0.15, 0.42], [0.42, 0.18]];
  for (const [x, y] of toes) {
    mesh(G.sphere(12, 8), m, { parent: g, p: [x * size, y * size, 0], s: [size * 0.15, size * 0.18, size * depth * 0.8], outline: false });
  }
  return g;
}

// Disco dorado con huella (hebillas, medallones)
export function pawMedallion(parent, pal, o) {
  const { p = [0, 0, 0], r = [0, 0, 0], radius = 0.09, disc = 0xe6b24a, paw = 0xd9822b, rim = 0x3a2a20, thick = 0.035 } = o;
  const g = group(parent, p, r);
  mesh(G.cyl(1, 1, 1, 24), pal.toon(disc), { parent: g, r: [Math.PI / 2, 0, 0], s: [radius, thick, radius], pal });
  mesh(G.cyl(1, 1, 1, 24), pal.toon(rim), { parent: g, r: [Math.PI / 2, 0, 0], p: [0, 0, thick * 0.3], s: [radius * 0.78, thick * 0.6, radius * 0.78], outline: false });
  pawEmblem(g, pal, paw, radius * 1.2, { p: [0, radius * 0.02, thick * 0.62], depth: 0.18 });
  return g;
}

// Gema facetada con marco dorado
export function gem(parent, pal, o) {
  const { p = [0, 0, 0], r = [0, 0, 0], size = 0.06, color = 0x2f7bff, frame = 0xe8b23a, glow = 0.5, frameScale = 1.45 } = o;
  const g = group(parent, p, r);
  mesh(G.octa(), pal.toon(frame), { parent: g, s: [size * frameScale * 0.8, size * frameScale, size * 0.35], pal });
  mesh(G.octa(), pal.toon(color, { emissive: color, emissiveIntensity: glow }), { parent: g, p: [0, 0, size * 0.18], s: [size * 0.62, size * 0.82, size * 0.3], outline: false });
  mesh(G.sphere(8, 6), pal.basic(0xffffff), { parent: g, p: [-size * 0.18, size * 0.28, size * 0.32], s: size * 0.1, outline: false, shadow: false });
  return g;
}

// Oreja de gato/lobo: cono aplanado con interior rosado
export function pointyEar(parent, pal, o) {
  const { p, r = [0, 0, 0], w = 0.11, h = 0.22, outer, inner, depth = 0.55, innerScale = 0.62 } = o;
  const g = group(parent, p, r);
  mesh(G.softCone(14), pal.toon(outer), { parent: g, p: [0, h / 2, 0], s: [w, h, w * depth], pal });
  mesh(G.softCone(12), pal.toon(inner), { parent: g, p: [0, h * 0.42, w * depth * 0.45], s: [w * innerScale, h * 0.8, w * depth * 0.4], outline: false, decal: true });
  return g;
}

// Cola esponjosa: cadena de esferas que se puede curvar
export function fluffyTail(parent, pal, o) {
  const { p, color, count = 6, r0 = 0.1, r1 = 0.14, len = 0.11, tip } = o;
  const root = group(parent, p);
  const segs = [];
  let prev = root;
  for (let i = 0; i < count; i++) {
    const k = i / (count - 1);
    const seg = group(prev, i === 0 ? [0, 0, 0] : [0, len, 0]);
    const rr = r0 + (r1 - r0) * Math.sin(k * Math.PI * 0.85);
    const col = tip && i === count - 1 ? tip : color;
    mesh(G.sphere(18, 12), pal.toon(col), { parent: seg, p: [0, len * 0.5, 0], s: [rr, rr * 1.15, rr], pal });
    segs.push(seg);
    prev = seg;
  }
  root.userData.segs = segs;
  return root;
}

// Curva la cola: base (inclinación inicial) + curl por segmento + meneo lateral
export function poseTail(tail, base, curl, sway, swayZ = 0, side = 0) {
  const segs = tail.userData.segs;
  tail.rotation.set(base, 0, sway + side);
  for (let i = 1; i < segs.length; i++) {
    segs[i].rotation.set(curl, 0, swayZ * (i / segs.length));
  }
}

// Bigotes: cilindros muy finos
export function whiskers(parent, pal, o) {
  const { p, side = 1, color = 0xf4f0ea, len = 0.22, count = 3, spread = 0.12, thick = 0.0045 } = o;
  const g = group(parent, p);
  for (let i = 0; i < count; i++) {
    const a = (i - (count - 1) / 2) * spread;
    const pivot = group(g, [0, 0, 0], [0, side * 0.35, a * side]);
    mesh(G.cyl(1, 1, 1, 5), pal.basic(color), {
      parent: pivot, p: [side * len * 0.5, 0, 0], r: [0, 0, Math.PI / 2], s: [thick, len, thick], outline: false, shadow: false,
    });
  }
  return g;
}

// Boca de gato ("w") o sonrisa de perro, hecha con arcos de toro
export function catMouth(parent, pal, o) {
  const { p, color = 0x3a2226, size = 0.035, normal = [0, 0, 1] } = o;
  const g = group(parent, p);
  faceAlong(g, ...normal);
  const m = pal.basic(color);
  const arc = G.torus(1, 0.16, 6, 12, Math.PI);
  const w = group(g);
  mesh(arc, m, { parent: w, p: [-size, 0, 0], r: [0, 0, Math.PI], s: size, outline: false, shadow: false });
  mesh(arc, m, { parent: w, p: [size, 0, 0], r: [0, 0, Math.PI], s: size, outline: false, shadow: false });
  const openM = mesh(G.sphere(14, 10), pal.basic(0x5a1e24), { parent: g, p: [0, -size * 0.9, -0.003], s: [size * 1.1, size * 1.2, size * 0.4], outline: false, shadow: false });
  openM.visible = false;
  g.userData.smile = w;
  g.userData.open = openM;
  return g;
}

export function smileMouth(parent, pal, o) {
  const { p, color = 0x3a2226, size = 0.05, normal = [0, 0, 1], open = 0 } = o;
  const g = group(parent, p);
  faceAlong(g, ...normal);
  const arc = G.torus(1, 0.13, 6, 14, Math.PI);
  const smile = mesh(arc, pal.basic(color), { parent: g, r: [0, 0, Math.PI], s: size, outline: false, shadow: false });
  // boca abierta (para gritar / sorpresa)
  const openM = mesh(G.sphere(14, 10), pal.basic(0x5a1e24), { parent: g, p: [0, -size * 0.3, -0.005], s: [size * 0.6, size * 0.7, size * 0.25], outline: false, shadow: false });
  openM.visible = false;
  g.userData.smile = smile;
  g.userData.open = openM;
  return g;
}

// Lágrima (para la escena triste)
export function tearDrop(pal) {
  const g = new THREE.Group();
  mesh(G.sphere(12, 10), pal.basic(0x9fd8ff, { transparent: true, opacity: 0.9 }), { parent: g, s: [0.022, 0.03, 0.022], outline: false, shadow: false });
  return g;
}

// Sombrero de mago: ala + cono curvado + banda
export function wizardHat(parent, pal, o) {
  const {
    p = [0, 0, 0], r = [0, 0, 0], brimR = 0.5, coneR = 0.25, height = 0.62, color = 0x2c56c9, trim = 0xe8b23a,
    band = 0xc8323a, bend = [-0.22, 0.0, -0.12], droop = 0.25, key = 'hat',
  } = o;
  const g = group(parent, p, r);
  // ala con el borde levantado
  const brimPts = [];
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const rr = coneR * 0.9 + (brimR - coneR * 0.9) * k;
    const y = 0.02 * Math.sin(k * Math.PI) + Math.pow(k, 3) * 0.06;
    brimPts.push([rr, y]);
  }
  for (let i = N; i >= 0; i--) {
    const k = i / N;
    const rr = coneR * 0.9 + (brimR - coneR * 0.9) * k;
    const y = 0.02 * Math.sin(k * Math.PI) + Math.pow(k, 3) * 0.06 - 0.025;
    brimPts.push([rr, y]);
  }
  mesh(G.lathe(key + 'brim', brimPts, 40), pal.toon(color), { parent: g, pal });
  mesh(G.torus(brimR, 0.022, 8, 48), pal.toon(trim), { parent: g, p: [0, 0.048, 0], r: [Math.PI / 2, 0, 0], pal });
  // cono curvado
  const cone = taperedTube(
    [[0, 0, 0], [0, height * 0.45, 0], [bend[0] * 0.5, height * 0.8, bend[2] * 0.5], [bend[0], height + bend[1], bend[2]], [bend[0] - droop * 0.6, height - droop * 0.5, bend[2] - 0.05]],
    [[0, coneR], [0.35, coneR * 0.72], [0.7, coneR * 0.32], [1, 0.03]], 24, true,
  );
  const coneGeo = G.custom(key + 'cone', () => cone);
  mesh(coneGeo, pal.toon(color), { parent: g, p: [0, 0.01, 0], pal });
  // banda
  mesh(G.cyl(coneR * 0.97, coneR * 1.02, 0.09, 32, true), pal.toon(band, { side: THREE.DoubleSide }), { parent: g, p: [0, 0.06, 0], pal });
  mesh(G.torus(coneR * 1.02, 0.012, 6, 40), pal.toon(trim), { parent: g, p: [0, 0.105, 0], r: [Math.PI / 2, 0, 0], outline: false });
  mesh(G.torus(coneR * 1.03, 0.012, 6, 40), pal.toon(trim), { parent: g, p: [0, 0.018, 0], r: [Math.PI / 2, 0, 0], outline: false });
  g.userData.tip = [bend[0] - droop * 0.6, height - droop * 0.5, bend[2] - 0.05];
  return g;
}

// Pequeña bolsa de cuero
export function pouch(parent, pal, o) {
  const { p, r = [0, 0, 0], color = 0x7a4b2a, flap = 0x5e3820, s = 0.1 } = o;
  const g = group(parent, p, r);
  mesh(G.box(1, 1, 1), pal.toon(color), { parent: g, s: [s, s * 0.9, s * 0.55], pal });
  mesh(G.box(1, 1, 1), pal.toon(flap), { parent: g, p: [0, s * 0.3, s * 0.06], s: [s * 1.04, s * 0.38, s * 0.5], pal });
  mesh(G.sphere(8, 6), pal.toon(0xe6b24a), { parent: g, p: [0, s * 0.12, s * 0.31], s: s * 0.09, outline: false });
  return g;
}

export function setVisibleDeep(obj, v) { obj.visible = v; }
