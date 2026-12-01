// Estilo "toon": materiales con sombreado por bandas y contorno negro
// (técnica de casco invertido), para imitar el aspecto de los sprites.
import * as THREE from 'three';

const OUTLINE_COLOR = 0x1c1216;

let gradientTex = null;
export function gradientMap() {
  if (gradientTex) return gradientTex;
  // 3 bandas de luz: sombra, medio tono y luz
  const data = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  gradientTex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradientTex.minFilter = THREE.NearestFilter;
  gradientTex.magFilter = THREE.NearestFilter;
  gradientTex.generateMipmaps = false;
  gradientTex.needsUpdate = true;
  return gradientTex;
}

// Material de contorno: empuja los vértices a lo largo de la normal en
// espacio de vista y dibuja solo las caras traseras en color oscuro.
export function makeOutlineMaterial(width = 0.011, pxFactor = 0.0011, color = OUTLINE_COLOR) {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true });
  mat.userData.outline = { width, pxFactor };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOutlineW = { value: width };
    shader.uniforms.uOutlinePx = { value: pxFactor };
    mat.userData.shader = shader;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uOutlineW;\nuniform float uOutlinePx;\nvoid main() {')
      .replace('#include <project_vertex>', `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition = modelViewMatrix * mvPosition;
        vec3 nView = normalize( normalMatrix * normal );
        float depthScale = max( -mvPosition.z, 0.5 );
        mvPosition.xyz += nView * ( uOutlineW + uOutlinePx * depthScale );
        gl_Position = projectionMatrix * mvPosition;
      `);
  };
  mat.customProgramCacheKey = () => 'outline-v1';
  return mat;
}

// Paleta de materiales por personaje (para poder hacer fundidos por separado)
export class Palette {
  constructor(name = 'pal') {
    this.name = name;
    this.cache = new Map();
    this.all = [];
    this.outline = makeOutlineMaterial();
    this.all.push(this.outline);
    this._opacity = 1;
  }
  toon(color, opts = {}) {
    const key = 't' + color + JSON.stringify(opts);
    if (this.cache.has(key)) return this.cache.get(key);
    const m = new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), ...opts });
    this.cache.set(key, m);
    this.all.push(m);
    return m;
  }
  basic(color, opts = {}) {
    const key = 'b' + color + JSON.stringify(opts);
    if (this.cache.has(key)) return this.cache.get(key);
    const m = new THREE.MeshBasicMaterial({ color, ...opts });
    this.cache.set(key, m);
    this.all.push(m);
    return m;
  }
  glow(color, opacity = 1) {
    const key = 'g' + color + opacity;
    if (this.cache.has(key)) return this.cache.get(key);
    const m = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    m.userData.baseOpacity = opacity;
    this.cache.set(key, m);
    this.all.push(m);
    return m;
  }
  setOpacity(a) {
    if (a === this._opacity) return;
    this._opacity = a;
    for (const m of this.all) {
      if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.opacity;
      const wantTransparent = a < 0.999 || m.blending === THREE.AdditiveBlending;
      if (m.transparent !== wantTransparent) { m.transparent = wantTransparent; m.needsUpdate = true; }
      m.opacity = m.userData.baseOpacity * a;
      if (m !== this.outline && m.blending !== THREE.AdditiveBlending) m.depthWrite = a > 0.6;
    }
  }
}

// ---------- Geometrías (con caché) ----------
const geoCache = new Map();
function cached(key, fn) {
  if (!geoCache.has(key)) geoCache.set(key, fn());
  return geoCache.get(key);
}
export const G = {
  sphere: (w = 28, h = 20) => cached(`s${w},${h}`, () => new THREE.SphereGeometry(1, w, h)),
  partSphere: (phiS, phiL, thS, thL, w = 28, h = 18) =>
    cached(`ps${phiS},${phiL},${thS},${thL},${w},${h}`, () => new THREE.SphereGeometry(1, w, h, phiS, phiL, thS, thL)),
  cyl: (rt = 1, rb = 1, h = 1, seg = 24, open = false) =>
    cached(`c${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)),
  cone: (seg = 16) => cached(`k${seg}`, () => new THREE.ConeGeometry(1, 1, seg)),
  capsule: (r, len, cap = 8, rad = 16) => cached(`cp${r},${len}`, () => new THREE.CapsuleGeometry(r, len, cap, rad)),
  torus: (R, r, rs = 10, ts = 36, arc = Math.PI * 2) =>
    cached(`to${R},${r},${rs},${ts},${arc}`, () => new THREE.TorusGeometry(R, r, rs, ts, arc)),
  box: (w = 1, h = 1, d = 1) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  octa: () => cached('oct', () => new THREE.OctahedronGeometry(1, 0)),
  ico: (d = 1) => cached(`ico${d}`, () => new THREE.IcosahedronGeometry(1, d)),
  dodeca: () => cached('dod', () => new THREE.DodecahedronGeometry(1, 0)),
  lathe: (key, pts, seg = 32) =>
    cached('l' + key, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg)),
  custom: (key, fn) => cached('x' + key, fn),
  // cono con la punta redondeada (evita contornos en estrella en la punta)
  softCone: (seg = 14) => cached(`sc${seg}`, () => {
    const pts = [[0.0001, -0.5], [1, -0.5], [0.72, -0.1], [0.42, 0.22], [0.16, 0.43], [0.05, 0.49], [0.0001, 0.5]];
    return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  }),
};

// Malla con contorno opcional
export function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (o.p) m.position.set(o.p[0], o.p[1], o.p[2]);
  if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2], o.order || 'XYZ');
  if (o.s !== undefined) {
    if (typeof o.s === 'number') m.scale.setScalar(o.s);
    else m.scale.set(o.s[0], o.s[1], o.s[2]);
  }
  m.castShadow = o.shadow !== false && !o.decal;
  m.receiveShadow = o.receive !== false && !o.decal;
  if (o.outline !== false && o.pal) {
    const ol = new THREE.Mesh(geo, o.olMat || o.pal.outline);
    ol.castShadow = false;
    ol.receiveShadow = false;
    ol.userData.isOutline = true;
    m.add(ol);
    m.userData.outlineMesh = ol;
  }
  if (o.parent) o.parent.add(m);
  if (o.name) m.name = o.name;
  return m;
}

export function group(parent, p, r, name) {
  const g = new THREE.Group();
  if (p) g.position.set(p[0], p[1], p[2]);
  if (r) g.rotation.set(r[0], r[1], r[2]);
  if (name) g.name = name;
  if (parent) parent.add(g);
  return g;
}

// Tubo cónico curvado (para sombreros de mago, colas, cuernos...)
export function taperedTube(points, radii, radial = 20, closeTip = true) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const segs = 40;
  const frames = curve.computeFrenetFrames(segs, false);
  const pos = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const c = curve.getPointAt(t);
    const r = sampleRadius(radii, t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const cx = Math.cos(a), sy = Math.sin(a);
      pos.push(c.x + r * (cx * N.x + sy * B.x), c.y + r * (cx * N.y + sy * B.y), c.z + r * (cx * N.z + sy * B.z));
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  if (closeTip) {
    const tip = curve.getPointAt(1);
    const ti = pos.length / 3;
    pos.push(tip.x, tip.y, tip.z);
    const base = segs * (radial + 1);
    for (let j = 0; j < radial; j++) idx.push(base + j, base + j + 1, ti);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function sampleRadius(radii, t) {
  // radii: [[t, r], ...]
  for (let i = 0; i < radii.length - 1; i++) {
    const [t0, r0] = radii[i], [t1, r1] = radii[i + 1];
    if (t >= t0 && t <= t1) {
      const k = (t - t0) / (t1 - t0 || 1);
      const s = k * k * (3 - 2 * k);
      return r0 + (r1 - r0) * s;
    }
  }
  return radii[radii.length - 1][1];
}

// Textura de brillo radial (para efectos de luz, no para personajes)
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

export function glowSprite(color, size = 1, opacity = 1) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  s.userData.baseOpacity = opacity;
  s.renderOrder = 10;
  return s;
}
