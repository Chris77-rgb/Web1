// Efectos visuales deterministas (todo depende del tiempo t)
import * as THREE from 'three';
import { G, mesh, group, Palette, glowSprite } from '../engine/toon.js';
import { hash, clamp, smooth, range, easeOut, easeOutBack } from '../engine/anim.js';

// ---------------------------------------------------------------
// Sistema de partículas: cada fotograma se rellena desde cero
export class PointPool {
  constructor(max = 2000, { additive = true, shape = 'soft' } = {}) {
    this.max = max;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.size = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('acolor', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('asize', new THREE.BufferAttribute(this.size, 1));
    g.setDrawRange(0, 0);
    this.geo = g;
    const shapes = { soft: 0, star: 1, drop: 2, smoke: 3 };
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uPx: { value: 600 }, uShape: { value: shapes[shape] } },
      vertexShader: `
        attribute vec4 acolor; attribute float asize; uniform float uPx; varying vec4 vColor;
        void main(){ vColor = acolor; vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_PointSize = asize * uPx / max(-mv.z, 0.1); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `
        uniform float uShape; varying vec4 vColor;
        void main(){
          vec2 p = gl_PointCoord * 2.0 - 1.0; float a;
          if (uShape < 0.5) { a = smoothstep(1.0, 0.0, length(p)); a *= a; }
          else if (uShape < 1.5) { float d = length(p); float cross = max(1.0 - abs(p.x) * 6.0, 0.0) * (1.0 - abs(p.y)) + max(1.0 - abs(p.y) * 6.0, 0.0) * (1.0 - abs(p.x));
            a = clamp(cross + smoothstep(0.5, 0.0, d), 0.0, 1.0); }
          else if (uShape < 2.5) { a = smoothstep(1.0, 0.7, length(p)); }
          else { float d = length(p); a = smoothstep(1.0, 0.35, d) * 0.8; }
          gl_FragColor = vec4(vColor.rgb, vColor.a * a);
          if (gl_FragColor.a < 0.003) discard;
        }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
    this.n = 0;
  }
  begin() { this.n = 0; }
  add(x, y, z, size, color, a = 1) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.col[i * 4] = color.r; this.col[i * 4 + 1] = color.g; this.col[i * 4 + 2] = color.b; this.col[i * 4 + 3] = a;
    this.size[i] = size;
  }
  end(camera) {
    this.geo.setDrawRange(0, this.n);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.acolor.needsUpdate = true;
    this.geo.attributes.asize.needsUpdate = true;
    if (camera) this.mat.uniforms.uPx.value = 720 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  }
}

const _c = new THREE.Color();
const col = (hex) => _c.set(hex);

// Chispas mágicas alrededor de un punto
export function sparkles(pool, t, center, o = {}) {
  const { count = 40, radius = 0.6, color = 0x8fd6ff, size = 0.09, rise = 0.6, seed = 1, intensity = 1, swirl = 1 } = o;
  for (let i = 0; i < count; i++) {
    const h1 = hash(i * 3.1 + seed), h2 = hash(i * 7.7 + seed * 2), h3 = hash(i * 1.3 + seed * 5);
    const life = 1.2 + h3 * 1.4;
    const ph = ((t + h1 * life) % life) / life;
    const a = h2 * Math.PI * 2 + t * swirl * (0.6 + h1);
    const r = radius * (0.3 + 0.7 * h3) * (1 - ph * 0.3);
    const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
    const y = center.y + (h1 - 0.5) * radius * 0.6 + ph * rise;
    const tw = Math.sin(ph * Math.PI) * (0.6 + 0.4 * Math.sin(t * 13 + i));
    pool.add(x, y, z, size * (0.6 + h2 * 0.8), col(i % 4 === 0 ? 0xffffff : color), tw * intensity);
  }
}

// Explosión radial que empieza en t0
export function burst(pool, t, t0, center, o = {}) {
  const { count = 60, speed = 3, life = 1.2, color = 0xffffff, size = 0.12, gravity = -2, seed = 3, up = 0.5, flat = false } = o;
  const lt = t - t0;
  if (lt < 0 || lt > life * 1.6) return;
  for (let i = 0; i < count; i++) {
    const h1 = hash(i * 2.3 + seed), h2 = hash(i * 5.1 + seed), h3 = hash(i * 9.7 + seed);
    const l = life * (0.6 + h3 * 0.8);
    if (lt > l) continue;
    const a = h1 * Math.PI * 2, el = flat ? (h2 - 0.5) * 0.4 : (h2 - 0.3) * Math.PI * 0.8;
    const v = speed * (0.4 + h3 * 0.8);
    const k = 1 - Math.pow(1 - lt / l, 2);
    const d = v * l * k * 0.6;
    const x = center.x + Math.cos(a) * Math.cos(el) * d;
    const z = center.z + Math.sin(a) * Math.cos(el) * d;
    const y = center.y + Math.sin(el) * d + up * lt + 0.5 * gravity * lt * lt;
    pool.add(x, y, z, size * (1 - lt / l * 0.6), col(color), 1 - lt / l);
  }
}

// Humo (partículas grandes con mezcla normal)
export function smoke(pool, t, center, o = {}) {
  const { count = 18, radius = 0.8, color = 0x2a1a2e, size = 1.2, rise = 1.2, seed = 9, alpha = 0.7, life = 2.2, spread = 0.4 } = o;
  for (let i = 0; i < count; i++) {
    const h1 = hash(i * 4.3 + seed), h2 = hash(i * 8.1 + seed), h3 = hash(i * 2.9 + seed);
    const ph = ((t + h1 * life) % life) / life;
    const a = h2 * Math.PI * 2;
    const r = radius * h3 + spread * ph;
    pool.add(center.x + Math.cos(a) * r, center.y + ph * rise, center.z + Math.sin(a) * r, size * (0.5 + ph), col(color), Math.sin(ph * Math.PI) * alpha);
  }
}

// ---------------------------------------------------------------
// Signo de exclamación 3D sobre la cabeza
export function makeExclaim(pal) {
  const g = new THREE.Group();
  const m = pal.toon(0xffd23f, { emissive: 0xffb000, emissiveIntensity: 0.35 });
  mesh(G.capsule(0.07, 0.22), m, { parent: g, p: [0, 0.18, 0], pal });
  mesh(G.sphere(12, 10), m, { parent: g, p: [0, -0.12, 0], s: 0.075, pal });
  return g;
}

// Corazón 3D
export function makeHeart(pal) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.15, -0.3, -0.62, -0.1, -0.5, 0.2);
  s.bezierCurveTo(-0.4, 0.48, -0.08, 0.5, 0, 0.25);
  s.bezierCurveTo(0.08, 0.5, 0.4, 0.48, 0.5, 0.2);
  s.bezierCurveTo(0.62, -0.1, 0.15, -0.3, 0, -0.5);
  const geo = G.custom('heart', () => {
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 16 });
    g.center();
    return g;
  });
  const g = new THREE.Group();
  mesh(geo, pal.toon(0xff6b8f, { emissive: 0xff3366, emissiveIntensity: 0.25 }), { parent: g, s: 0.35, pal, shadow: false });
  return g;
}

// ---------------------------------------------------------------
// Columna de luz (magia de Mushu, llegada de Castiel)
export function makeLightColumn(color = 0x6fc8ff) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uTime; uniform float uAlpha; varying vec2 vUv;
      void main(){
        float fadeY = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
        float stripes = 0.65 + 0.35 * sin(vUv.x * 6.2831 * 6.0 + vUv.y * 18.0 - uTime * 6.0);
        float core = 0.75 + 0.25 * sin(vUv.y * 30.0 - uTime * 10.0);
        float a = fadeY * stripes * core * uAlpha;
        gl_FragColor = vec4(uColor * (1.2 + 0.8 * stripes), a);
      }`,
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32, 8, true), mat);
  m.renderOrder = 15;
  m.userData.mat = mat;
  return m;
}

// Anillo expansivo
export function makeRing(color = 0x8fd6ff) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64), mat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 14;
  return m;
}

// Círculo de runas en el suelo
export function makeRuneCircle(color = 0x7fd0ff) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const add = (geo, r = 0) => { const m = new THREE.Mesh(geo, mat); m.rotation.set(-Math.PI / 2, 0, r); g.add(m); return m; };
  add(new THREE.RingGeometry(0.95, 1.0, 72));
  add(new THREE.RingGeometry(0.72, 0.75, 72));
  const inner = new THREE.Group();
  g.add(inner);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.16), mat);
    r.rotation.set(-Math.PI / 2, 0, -a);
    r.position.set(Math.cos(a) * 0.85, 0.001, Math.sin(a) * 0.85);
    inner.add(r);
    const r2 = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.09), mat);
    r2.rotation.set(-Math.PI / 2, 0, -a + 0.8);
    r2.position.set(Math.cos(a + 0.26) * 0.85, 0.001, Math.sin(a + 0.26) * 0.85);
    inner.add(r2);
  }
  // estrella de seis puntas
  for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 3) * Math.PI * 2 + k * Math.PI / 3;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.72, 0.002, Math.sin(a) * 0.72));
    }
    const tri = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 30, 0.012, 4, false), mat);
    inner.add(tri);
  }
  g.userData.inner = inner;
  g.userData.mat = mat;
  g.renderOrder = 13;
  return g;
}

// Portal al inframundo (disco con remolino)
export function makePortal() {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uOpen: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform float uOpen; varying vec2 vUv;
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float sw = sin(a * 5.0 + r * 9.0 - uTime * 3.5) * 0.5 + 0.5;
        float sw2 = sin(a * 3.0 - r * 14.0 + uTime * 2.0) * 0.5 + 0.5;
        float edge = smoothstep(uOpen, uOpen - 0.08, r);
        vec3 deep = vec3(0.05, 0.0, 0.12);
        vec3 purple = vec3(0.45, 0.12, 0.85);
        vec3 cyan = vec3(0.35, 0.75, 1.0);
        vec3 col = mix(deep, purple, sw * smoothstep(0.0, 0.9, r));
        col = mix(col, cyan, pow(sw2, 6.0) * 0.6 * r);
        float rim = smoothstep(uOpen - 0.18, uOpen - 0.02, r) * edge;
        col += vec3(0.6, 0.45, 1.0) * rim * 1.4;
        gl_FragColor = vec4(col, edge * 0.97);
      }`,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), mat);
  g.add(disc);
  const glow = glowSprite(0x9a6aff, 5, 0.8);
  glow.position.z = -0.05;
  g.add(glow);
  g.userData.mat = mat;
  g.userData.glow = glow;
  return g;
}

// Lluvia: segmentos que caen
export class Rain {
  constructor(count = 900, area = 18, height = 14) {
    this.count = count; this.area = area; this.height = height;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(count * 6);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcfdcf0, transparent: true, opacity: 0.45, fog: true }));
    this.mesh.frustumCulled = false;
    this.geo = g;
  }
  update(t, center, intensity = 1) {
    const n = Math.floor(this.count * intensity);
    for (let i = 0; i < this.count; i++) {
      const k = i * 6;
      if (i >= n) { for (let j = 0; j < 6; j++) this.pos[k + j] = 0; continue; }
      const h1 = hash(i * 1.7), h2 = hash(i * 3.3), h3 = hash(i * 5.9);
      const speed = 11 + h3 * 4;
      const y = this.height - ((t * speed + h3 * this.height) % this.height);
      const x = center.x + (h1 - 0.5) * this.area, z = center.z + (h2 - 0.5) * this.area;
      this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z;
      this.pos[k + 3] = x + 0.05; this.pos[k + 4] = y + 0.45; this.pos[k + 5] = z + 0.02;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}

export { col as fxColor };
