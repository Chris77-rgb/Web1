// Mundo: isla con la casa de Jack, jardín de entrenamiento, bosque, mar y cielo
import * as THREE from 'three';
import { G, mesh, group, Palette, makeOutlineMaterial, gradientMap, glowSprite } from '../engine/toon.js';
import { rng, lerp } from '../engine/anim.js';
import { pawEmblem } from '../characters/parts.js';

export const SPOTS = {
  cottage: new THREE.Vector3(0, 0, 0),
  door: new THREE.Vector3(0, 0, 2.2),
  basket: new THREE.Vector3(0.0, 0, 2.75),
  yard: new THREE.Vector3(-8.5, 0, 6.5),
  dummy: new THREE.Vector3(-10.5, 0, 4.2),
  stump: new THREE.Vector3(-6.2, 0, 8.6),
  clearing: new THREE.Vector3(26, 0, -24),
  portal: new THREE.Vector3(27.5, 0, -30.5),
};

// Caminos (curvas sobre el suelo)
const PATH_MAIN = [[46, 0, 36], [34, 0, 30], [22, 0, 22], [12, 0, 12], [4, 0, 6], [0.4, 0, 3.2]];
const PATH_FOREST = [[2.5, 0, 4.5], [8, 0, 2], [14, 0, -6], [20, 0, -15], [26, 0, -24], [29, 0, -33], [30, 0, -42]];

export function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  let h = 0;
  // colinas suaves lejos de la zona de acción
  const hills = Math.sin(x * 0.11) * Math.cos(z * 0.09) * 1.6 + Math.sin(x * 0.05 + z * 0.07) * 2.2;
  const ramp = THREE.MathUtils.smoothstep(r, 42, 62);
  h += Math.max(0, hills + 1.2) * ramp * 1.4;
  // borde de la isla hacia el mar
  h -= THREE.MathUtils.smoothstep(r, 70, 82) * 4.5;
  return h;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.pal = new Palette('world');
    this.root = group(scene);
    this.curvesMain = new THREE.CatmullRomCurve3(PATH_MAIN.map((p) => new THREE.Vector3(...p)));
    this.curvesForest = new THREE.CatmullRomCurve3(PATH_FOREST.map((p) => new THREE.Vector3(...p)));
    this.buildLights();
    this.buildSky();
    this.buildTerrain();
    this.buildWater();
    this.buildPaths();
    this.buildCottage();
    this.buildYard();
    this.buildVegetation();
    this.buildMountains();
    this.buildClouds();
    this.buildBasket();
  }

  // ---------------- luces ----------------
  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xcfe9ff, 0x6a8a4a, 1.0);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff2dc, 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target);
    this.sunDir = new THREE.Vector3(-0.5, 0.6, 0.4).normalize();
    this.scene.fog = new THREE.Fog(0xbfe6ff, 60, 220);
  }

  setShadowFocus(x, z, size = 14) {
    const s = this.sun;
    s.target.position.set(x, 0, z);
    s.position.set(x + this.sunDir.x * 60, this.sunDir.y * 60, z + this.sunDir.z * 60);
    const c = s.shadow.camera;
    if (c.right !== size) {
      c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = 140;
      c.updateProjectionMatrix();
    }
  }

  // ---------------- cielo ----------------
  buildSky() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x4aa3e8) }, horizon: { value: new THREE.Color(0xbfe6ff) },
        bottom: { value: new THREE.Color(0xdff3ff) }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
        sunColor: { value: new THREE.Color(0xfff0c0) }, sunSize: { value: 0.0 }, stars: { value: 0 }, time: { value: 0 },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
      fragmentShader: `
        uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor;
        uniform float sunSize; uniform float stars; uniform float time; varying vec3 vDir;
        float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        void main(){
          float h = vDir.y;
          vec3 col = h > 0.0 ? mix(horizon, top, pow(smoothstep(0.0, 0.65, h), 0.8)) : mix(horizon, bottom, smoothstep(0.0, -0.2, h));
          float d = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
          col += sunColor * (pow(d, 600.0) * 2.0 * sunSize + pow(d, 12.0) * 0.35 * sunSize);
          if (stars > 0.0 && h > 0.05) {
            vec3 q = floor(vDir * 260.0);
            float s = hash(q);
            float tw = 0.6 + 0.4 * sin(time * 2.0 + s * 40.0);
            col += vec3(step(0.9965, s) * stars * tw) * smoothstep(0.05, 0.3, h);
          }
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.skyMat = mat;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), mat);
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
  }

  // Ambiente: mezcla de dos preajustes con factor k
  setMood(a, b = a, k = 0) {
    const A = MOODS[a], B = MOODS[b];
    const c = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), k);
    this.sun.color.copy(c(A.sun, B.sun));
    this.sun.intensity = lerp(A.sunI, B.sunI, k);
    this.hemi.color.copy(c(A.hemiSky, B.hemiSky));
    this.hemi.groundColor.copy(c(A.hemiGround, B.hemiGround));
    this.hemi.intensity = lerp(A.hemiI, B.hemiI, k);
    this.sunDir.set(...A.dir.map((v, i) => lerp(v, B.dir[i], k))).normalize();
    const u = this.skyMat.uniforms;
    u.top.value.copy(c(A.skyTop, B.skyTop));
    u.horizon.value.copy(c(A.skyHorizon, B.skyHorizon));
    u.bottom.value.copy(c(A.skyBottom, B.skyBottom));
    u.sunColor.value.copy(c(A.sun, B.sun));
    u.sunSize.value = lerp(A.sunDisc, B.sunDisc, k);
    u.sunDir.value.copy(this.sunDir);
    u.stars.value = lerp(A.stars || 0, B.stars || 0, k);
    this.scene.fog.color.copy(c(A.fog, B.fog));
    this.scene.fog.near = lerp(A.fogNear, B.fogNear, k);
    this.scene.fog.far = lerp(A.fogFar, B.fogFar, k);
    const win = lerp(A.windows, B.windows, k);
    this.windowMat.emissiveIntensity = win;
    this.lanternGlow.material.opacity = win * 0.9;
    this.waterMat.color.copy(c(A.water, B.water));
  }

  // ---------------- terreno ----------------
  buildTerrain() {
    const size = 190, seg = 130;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c1 = new THREE.Color(0x7cc35a), c2 = new THREE.Color(0x68b04c), c3 = new THREE.Color(0x93d06a);
    const sand = new THREE.Color(0xead7a0), rock = new THREE.Color(0x8fa070);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = terrainHeight(x, z);
      pos.setY(i, h);
      const n = Math.sin(x * 0.35 + Math.cos(z * 0.21) * 2) * 0.5 + Math.sin(z * 0.27 + x * 0.13) * 0.5;
      tmp.copy(c1).lerp(n > 0 ? c3 : c2, Math.abs(n) * 0.7);
      const r = Math.hypot(x, z);
      tmp.lerp(sand, THREE.MathUtils.smoothstep(r, 71, 75));
      if (h > 2.5) tmp.lerp(rock, THREE.MathUtils.smoothstep(h, 2.5, 5) * 0.5);
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: gradientMap() });
    this.ground = new THREE.Mesh(geo, mat);
    this.ground.receiveShadow = true;
    this.root.add(this.ground);
  }

  buildWater() {
    this.waterMat = new THREE.MeshToonMaterial({ color: 0x4fb0e0, gradientMap: gradientMap() });
    const water = new THREE.Mesh(new THREE.CircleGeometry(460, 64), this.waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.9;
    water.receiveShadow = true;
    this.root.add(water);
    const foam = new THREE.Mesh(new THREE.RingGeometry(76.5, 78.5, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
    foam.rotation.x = -Math.PI / 2;
    foam.position.y = -0.86;
    this.foam = foam;
    this.root.add(foam);
  }

  buildPaths() {
    const mk = (curve, width, key) => {
      const N = 160;
      const pos = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
        const w = width * (0.85 + 0.15 * Math.sin(t * 40));
        for (const s of [-1, 1]) {
          const x = p.x + side.x * w * s, z = p.z + side.z * w * s;
          pos.push(x, terrainHeight(x, z) + 0.03, z);
        }
        if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, this.pal.toon(0xe5cc93, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.receiveShadow = true;
      this.root.add(m);
      // borde
      const g2 = g.clone();
      const p2 = g2.attributes.position;
      for (let i = 0; i < p2.count; i++) {
        const j = Math.floor(i / 2) * 2;
        const cx = (pos[j * 3] + pos[(j + 1) * 3]) / 2, cz = (pos[j * 3 + 2] + pos[(j + 1) * 3 + 2]) / 2;
        p2.setX(i, cx + (p2.getX(i) - cx) * 1.12);
        p2.setZ(i, cz + (p2.getZ(i) - cz) * 1.12);
        p2.setY(i, p2.getY(i) - 0.005);
      }
      const m2 = new THREE.Mesh(g2, this.pal.toon(0xc9ac6c, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      m2.receiveShadow = true;
      this.root.add(m2);
    };
    mk(this.curvesMain, 0.95, 'main');
    mk(this.curvesForest, 0.8, 'forest');
  }

  // ---------------- casa de Jack ----------------
  buildCottage() {
    const pal = this.pal;
    const t = (c, o) => pal.toon(c, o);
    const H = group(this.root, [0, 0, 0], [0, 0, 0], 'cottage');
    this.cottage = H;
    const WALL = 0xf4e6c6, BEAM = 0x7a5034, ROOF = 0x3b5fc0, ROOF_D = 0x2a4596, STONE = 0xa8a39a;
    mesh(G.box(), t(STONE), { parent: H, p: [0, 0.18, 0], s: [4.5, 0.36, 3.6], pal });
    mesh(G.box(), t(WALL), { parent: H, p: [0, 1.45, 0], s: [4.1, 2.2, 3.2], pal });
    // vigas de madera
    for (const x of [-2.02, 2.02]) for (const z of [-1.57, 1.57]) mesh(G.box(), t(BEAM), { parent: H, p: [x, 1.45, z], s: [0.16, 2.25, 0.16], pal });
    for (const z of [-1.6, 1.6]) {
      mesh(G.box(), t(BEAM), { parent: H, p: [0, 2.5, z], s: [4.2, 0.14, 0.12], pal });
      mesh(G.box(), t(BEAM), { parent: H, p: [0, 0.42, z], s: [4.2, 0.14, 0.12], pal });
    }
    for (const x of [-2.07, 2.07]) mesh(G.box(), t(BEAM), { parent: H, p: [x, 2.5, 0], s: [0.12, 0.14, 3.3], pal });
    for (const [x, a] of [[-1.55, 0.75], [1.55, -0.75]]) mesh(G.box(), t(BEAM), { parent: H, p: [x, 1.85, 1.62], r: [0, 0, a], s: [0.12, 1.15, 0.08], outline: false });
    // hastiales
    const tri = new THREE.Shape();
    tri.moveTo(-2.1, 0); tri.lineTo(2.1, 0); tri.lineTo(0, 1.35); tri.lineTo(-2.1, 0);
    const gable = G.custom('gable', () => new THREE.ExtrudeGeometry(tri, { depth: 0.1, bevelEnabled: false }));
    for (const z of [1.5, -1.6]) mesh(gable, t(WALL), { parent: H, p: [0, 2.55, z], pal });
    // tejado
    for (const side of [-1, 1]) {
      const slab = group(H, [side * 1.18, 3.2, 0], [0, 0, -side * 0.57]);
      mesh(G.box(), t(ROOF), { parent: slab, s: [2.75, 0.2, 4.1], pal });
      for (let i = 0; i < 5; i++) mesh(G.box(), t(ROOF_D), { parent: slab, p: [-1.2 + i * 0.55, 0.11, 0], s: [0.06, 0.04, 4.1], outline: false });
    }
    mesh(G.cyl(0.15, 0.15, 4.3, 12), t(ROOF_D), { parent: H, p: [0, 3.95, 0], r: [Math.PI / 2, 0, 0], pal });
    // chimenea
    mesh(G.box(), t(0x9c958c), { parent: H, p: [1.15, 4.0, -0.7], s: [0.6, 1.5, 0.6], pal });
    mesh(G.box(), t(0x7d776f), { parent: H, p: [1.15, 4.78, -0.7], s: [0.72, 0.16, 0.72], pal });
    this.chimneyTop = new THREE.Vector3(1.15, 4.9, -0.7);
    // puerta
    const door = group(H, [0, 0.36, 1.62]);
    mesh(G.box(), t(0x5e3a22), { parent: door, p: [0, 0.85, 0], s: [1.15, 1.75, 0.08], pal });
    mesh(G.box(), t(0x8a5a36), { parent: door, p: [0, 0.82, 0.04], s: [0.95, 1.6, 0.06], pal });
    for (let i = -1; i <= 1; i++) mesh(G.box(), t(0x6b4428), { parent: door, p: [i * 0.31, 0.82, 0.075], s: [0.02, 1.55, 0.01], outline: false });
    mesh(G.sphere(10, 8), t(0xe6b24a), { parent: door, p: [0.33, 0.8, 0.1], s: 0.05, pal });
    // escalón
    mesh(G.box(), t(STONE), { parent: H, p: [0, 0.1, 2.0], s: [1.6, 0.2, 0.75], pal });
    // ventanas con luz cálida
    this.windowMat = new THREE.MeshToonMaterial({ color: 0xffd27a, emissive: 0xffb84a, emissiveIntensity: 0.2, gradientMap: gradientMap() });
    for (const x of [-1.3, 1.3]) {
      const w = group(H, [x, 1.55, 1.61]);
      mesh(G.box(), t(BEAM), { parent: w, s: [0.85, 0.85, 0.08], pal });
      mesh(G.box(), this.windowMat, { parent: w, p: [0, 0, 0.03], s: [0.68, 0.68, 0.04], outline: false });
      mesh(G.box(), t(BEAM), { parent: w, p: [0, 0, 0.06], s: [0.06, 0.68, 0.03], outline: false });
      mesh(G.box(), t(BEAM), { parent: w, p: [0, 0, 0.06], s: [0.68, 0.06, 0.03], outline: false });
      for (const s of [-1, 1]) mesh(G.box(), t(ROOF), { parent: w, p: [s * 0.58, 0, 0.06], s: [0.28, 0.85, 0.05], pal });
      // jardinera con flores
      mesh(G.box(), t(0x8a5a36), { parent: w, p: [0, -0.55, 0.14], s: [0.85, 0.2, 0.25], pal });
      for (let i = 0; i < 5; i++) mesh(G.sphere(10, 8), t([0xff6b8a, 0xffd23f, 0xffffff, 0xff8a3d, 0xc77dff][i]), { parent: w, p: [-0.32 + i * 0.16, -0.4, 0.15], s: 0.075, pal });
    }
    // escudo con la huella (casa del caballero)
    const sh = group(H, [-0.9, 2.15, 1.66]);
    mesh(G.cyl(0.26, 0.26, 0.05, 6), t(0x2f4fb3), { parent: sh, r: [Math.PI / 2, 0, 0], pal });
    pawEmblem(sh, pal, 0xe6b24a, 0.22, { p: [0, 0, 0.035], depth: 0.15 });
    // farol
    const lamp = group(H, [0.85, 1.9, 1.75]);
    mesh(G.box(), t(0x3a2a20), { parent: lamp, s: [0.16, 0.22, 0.16], pal });
    mesh(G.box(), this.windowMat, { parent: lamp, s: [0.12, 0.17, 0.17], outline: false });
    mesh(G.cone(4), t(0x3a2a20), { parent: lamp, p: [0, 0.16, 0], r: [0, Math.PI / 4, 0], s: [0.14, 0.1, 0.14], pal });
    this.lanternGlow = glowSprite(0xffc46a, 1.4, 0.6);
    lamp.add(this.lanternGlow);
    // barril y cajas
    mesh(G.cyl(0.32, 0.3, 0.75, 14), t(0x9a6a3c), { parent: H, p: [2.55, 0.38, 1.2], pal });
    mesh(G.torus(0.33, 0.03, 6, 20), t(0x5a4a3c), { parent: H, p: [2.55, 0.58, 1.2], r: [Math.PI / 2, 0, 0], outline: false });
    mesh(G.box(), t(0xb07a46), { parent: H, p: [2.65, 0.3, 0.3], r: [0, 0.3, 0], s: [0.6, 0.6, 0.6], pal });
    // valla del jardín
    const fence = (x0, z0, x1, z1) => {
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1));
      for (let i = 0; i <= n; i++) {
        const k = i / n, x = lerp(x0, x1, k), z = lerp(z0, z1, k);
        mesh(G.box(), t(0xa8774a), { parent: this.root, p: [x, 0.45, z], s: [0.14, 0.9, 0.14], pal });
      }
      const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
      for (const y of [0.35, 0.7]) mesh(G.box(), t(0xc08e5c), { parent: this.root, p: [(x0 + x1) / 2, y, (z0 + z1) / 2], r: [0, -ang, 0], s: [len, 0.09, 0.06], pal });
    };
    fence(-4.6, 4.7, 2.0, 5.5);
    fence(4.0, 5.3, 5.3, 4.4);
    fence(5.3, 4.4, 5.4, 0.9);
  }

  // ---------------- patio de entrenamiento ----------------
  buildYard() {
    const pal = this.pal, t = (c, o) => pal.toon(c, o);
    // muñeco de paja
    const d = group(this.root, SPOTS.dummy.toArray(), [0, 0.5, 0]);
    this.dummy = d;
    mesh(G.cyl(0.06, 0.06, 1.6, 8), t(0x7a5034), { parent: d, p: [0, 0.8, 0], pal });
    mesh(G.cyl(0.3, 0.26, 0.75, 14), t(0xe3c77a), { parent: d, p: [0, 1.0, 0], pal });
    mesh(G.cyl(0.05, 0.05, 1.0, 8), t(0x7a5034), { parent: d, p: [0, 1.22, 0], r: [0, 0, Math.PI / 2], pal });
    mesh(G.sphere(16, 12), t(0xd8b56a), { parent: d, p: [0, 1.62, 0], s: [0.24, 0.26, 0.24], pal });
    for (const [r, c] of [[0.2, 0xd63a3a], [0.13, 0xffffff], [0.06, 0xd63a3a]]) {
      mesh(G.cyl(r, r, 0.02, 20), t(c), { parent: d, p: [0, 1.02, 0.27 + (0.2 - r) * 0.05], r: [Math.PI / 2, 0, 0], outline: false });
    }
    for (const y of [0.75, 1.25]) mesh(G.torus(0.29, 0.02, 6, 20), t(0x8a6a3a), { parent: d, p: [0, y, 0], r: [Math.PI / 2, 0, 0], outline: false });
    // tocón con libros
    const st = group(this.root, SPOTS.stump.toArray());
    this.stump = st;
    mesh(G.cyl(0.55, 0.65, 0.6, 16), t(0x8a5a36), { parent: st, p: [0, 0.3, 0], pal });
    mesh(G.cyl(0.5, 0.5, 0.02, 16), t(0xd8b07a), { parent: st, p: [0, 0.61, 0], outline: false });
    const books = [[0x3b5fc0, 0.0, 0.1], [0xb5323a, 0.3, 0.09], [0x3f8a4a, -0.2, 0.08]];
    let y = 0.62;
    for (const [c, a, h] of books) {
      const b = group(st, [-0.15, y + h / 2, -0.12], [0, a, 0]);
      mesh(G.box(), t(c), { parent: b, s: [0.42, h, 0.3], pal });
      mesh(G.box(), t(0xf3ead2), { parent: b, p: [0.02, 0, 0], s: [0.4, h * 0.7, 0.28], outline: false });
      y += h;
    }
    // libro abierto
    const ob = group(st, [0.18, 0.66, 0.18], [0, -0.4, 0]);
    this.openBook = ob;
    for (const s of [-1, 1]) {
      const pg = group(ob, [0, 0, 0], [0, 0, s * 0.18]);
      mesh(G.box(), t(0x6b2a2a), { parent: pg, p: [s * 0.17, -0.01, 0], s: [0.34, 0.02, 0.44], pal });
      mesh(G.box(), t(0xf8eed6), { parent: pg, p: [s * 0.16, 0.01, 0], s: [0.3, 0.025, 0.4], outline: false });
      for (let i = 0; i < 5; i++) mesh(G.box(), pal.basic(0x8a7a60), { parent: pg, p: [s * 0.16, 0.025, -0.13 + i * 0.065], s: [0.22, 0.002, 0.012], outline: false, shadow: false });
    }
    // estante de armas
    const rack = group(this.root, [-12.2, 0, 6.5], [0, 1.2, 0]);
    for (const x of [-0.6, 0.6]) mesh(G.box(), t(0x7a5034), { parent: rack, p: [x, 0.6, 0], s: [0.1, 1.2, 0.1], pal });
    mesh(G.box(), t(0x7a5034), { parent: rack, p: [0, 1.1, 0], s: [1.35, 0.08, 0.12], pal });
    for (let i = 0; i < 3; i++) {
      mesh(G.box(), t(0xc8955a), { parent: rack, p: [-0.35 + i * 0.35, 0.65, 0.08], r: [0, 0, 0.05], s: [0.05, 0.95, 0.025], pal });
    }
  }

  // ---------------- árboles, arbustos, flores, rocas ----------------
  buildVegetation() {
    const rand = rng(1234);
    const avoid = (x, z) => {
      if (Math.hypot(x, z) < 6.5) return true; // casa
      if (Math.hypot(x - SPOTS.yard.x, z - SPOTS.yard.z) < 5.5) return true;
      if (Math.hypot(x - SPOTS.clearing.x, z - SPOTS.clearing.z) < (z > SPOTS.clearing.z ? 11.5 : 8.5)) return true;
      if (Math.hypot(x - SPOTS.portal.x, z - SPOTS.portal.z) < 4) return true;
      for (const c of [this.curvesMain, this.curvesForest]) {
        for (let i = 0; i <= 60; i++) {
          const p = c.getPointAt(i / 60);
          if (Math.hypot(p.x - x, p.z - z) < 2.4) return true;
        }
      }
      return Math.hypot(x, z) > 70;
    };
    const trees = [];
    const tryAdd = (x, z, kind, s) => { if (!avoid(x, z)) trees.push({ x, z, kind, s }); };
    // bosque denso al noreste (alrededor del claro)
    for (let i = 0; i < 260; i++) {
      const a = rand() * Math.PI * 2, r = 8.5 + Math.pow(rand(), 0.7) * 22;
      tryAdd(SPOTS.clearing.x + Math.cos(a) * r, SPOTS.clearing.z + Math.sin(a) * r, rand() < 0.45 ? 'pine' : 'round', 0.85 + rand() * 0.6);
    }
    // árboles dispersos por la isla
    for (let i = 0; i < 170; i++) {
      const x = (rand() - 0.5) * 140, z = (rand() - 0.5) * 140;
      if (Math.hypot(x, z) < 12 && rand() < 0.8) continue;
      tryAdd(x, z, rand() < 0.3 ? 'pine' : 'round', 0.8 + rand() * 0.7);
    }
    // algunos árboles cerca de la casa (fondo)
    for (const [x, z, k, s] of [[-5.2, -4.2, 'round', 1.25], [4.8, -3.8, 'round', 1.1], [-7.5, -1.5, 'pine', 1.2], [7.2, -6.5, 'pine', 1.3], [-3, -8, 'round', 1.4], [9.5, 3, 'round', 1.0], [-13.5, 9.5, 'round', 1.15], [-14.5, 2, 'pine', 1.2]]) {
      trees.push({ x, z, kind: k, s });
    }
    this.treeList = trees;
    const rounds = trees.filter((t) => t.kind === 'round');
    const pines = trees.filter((t) => t.kind === 'pine');
    const canopyCols = [0x5dad48, 0x4f9e3e, 0x6cbb52, 0x58a646];
    const pineCols = [0x3e8a4f, 0x357d46, 0x469659];
    const instanced = (geo, mat, count, outline = true, shadow = true) => {
      const im = new THREE.InstancedMesh(geo, mat, count);
      im.castShadow = shadow; im.receiveShadow = true;
      this.root.add(im);
      let ol = null;
      if (outline) {
        ol = new THREE.InstancedMesh(geo, this.pal.outline, count);
        ol.instanceMatrix = im.instanceMatrix;
        this.root.add(ol);
      }
      return { im, ol };
    };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    const setI = (im, i, x, y, z, sx, sy, sz, ry = 0, col) => {
      q.setFromEuler(new THREE.Euler(0, ry, 0));
      m4.compose(ps.set(x, y, z), q, sc.set(sx, sy, sz));
      im.setMatrixAt(i, m4);
      if (col !== undefined) im.setColorAt(i, new THREE.Color(col));
    };
    // troncos
    const trunks = instanced(G.cyl(0.16, 0.24, 1, 8), this.pal.toon(0x8a5a36), trees.length);
    trees.forEach((t, i) => {
      const h = terrainHeight(t.x, t.z);
      setI(trunks.im, i, t.x, h + (t.kind === 'pine' ? 0.5 : 0.75) * t.s, t.z, t.s, (t.kind === 'pine' ? 1.0 : 1.5) * t.s, t.s);
    });
    // copas redondas: 4 esferas por árbol
    const blobs = instanced(G.sphere(18, 12), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradientMap() }), rounds.length * 4);
    let bi = 0;
    rounds.forEach((t) => {
      const h = terrainHeight(t.x, t.z);
      const r = rand;
      const base = canopyCols[Math.floor(r() * canopyCols.length)];
      const parts = [[0, 2.15, 0, 1.05], [0.55, 1.75, 0.25, 0.75], [-0.5, 1.8, -0.2, 0.8], [0.05, 2.75, -0.1, 0.7]];
      for (const [x, y, z, rr] of parts) {
        const k = rr * t.s;
        setI(blobs.im, bi++, t.x + x * t.s, h + y * t.s, t.z + z * t.s, k, k * 0.92, k, 0, base);
      }
    });
    // pinos: 3 conos
    const cones = instanced(G.cone(10), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradientMap() }), pines.length * 3);
    let ci = 0;
    pines.forEach((t) => {
      const h = terrainHeight(t.x, t.z);
      const col = pineCols[Math.floor(rand() * pineCols.length)];
      for (const [y, r, hh] of [[1.4, 1.15, 1.5], [2.3, 0.9, 1.3], [3.1, 0.62, 1.1]]) {
        setI(cones.im, ci++, t.x, h + y * t.s, t.z, r * t.s, hh * t.s, r * t.s, rand() * 3, col);
      }
    });
    // arbustos
    const bushes = [];
    for (let i = 0; i < 160; i++) {
      const x = (rand() - 0.5) * 120, z = (rand() - 0.5) * 120;
      if (!avoid(x, z) || (Math.hypot(x, z) > 7 && Math.hypot(x, z) < 12 && rand() < 0.5)) {
        if (Math.hypot(x, z) < 6.5 || Math.hypot(x, z) > 70) continue;
        bushes.push([x, z, 0.4 + rand() * 0.45]);
      }
    }
    // arbustos del claro (para los ojos rojos)
    for (let i = 0; i < 12; i++) {
      const a = Math.PI + (i / 11) * Math.PI;
      bushes.push([SPOTS.clearing.x + Math.cos(a) * 8.6, SPOTS.clearing.z + Math.sin(a) * 8.6, 0.75 + rand() * 0.3]);
    }
    this.bushSpots = bushes.slice(-12);
    const bush = instanced(G.sphere(14, 10), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradientMap() }), bushes.length * 2);
    bushes.forEach(([x, z, s], i) => {
      const h = terrainHeight(x, z);
      setI(bush.im, i * 2, x, h + s * 0.45, z, s * 1.2, s * 0.85, s, 0, 0x4f9e3e);
      setI(bush.im, i * 2 + 1, x + s * 0.6, h + s * 0.35, z + s * 0.2, s * 0.8, s * 0.65, s * 0.8, 0, 0x5dad48);
    });
    // flores
    const flowers = [];
    for (let i = 0; i < 700; i++) {
      const x = (rand() - 0.5) * 110, z = (rand() - 0.5) * 110;
      if (Math.hypot(x, z) < 4.5 || Math.hypot(x, z) > 68) continue;
      flowers.push([x, z, [0xffffff, 0xffe066, 0xff8fb1, 0xb69cff, 0xff9f5a][Math.floor(rand() * 5)]]);
    }
    const fl = instanced(G.sphere(6, 4), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradientMap() }), flowers.length, false, false);
    flowers.forEach(([x, z, c], i) => setI(fl.im, i, x, terrainHeight(x, z) + 0.12, z, 0.09, 0.07, 0.09, 0, c));
    // matas de hierba
    const grass = [];
    for (let i = 0; i < 900; i++) {
      const x = (rand() - 0.5) * 110, z = (rand() - 0.5) * 110;
      if (Math.hypot(x, z) < 4 || Math.hypot(x, z) > 68) continue;
      grass.push([x, z, rand()]);
    }
    const gr = instanced(G.cone(4), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradientMap() }), grass.length * 3, false, false);
    grass.forEach(([x, z, r], i) => {
      const h = terrainHeight(x, z);
      for (let k = 0; k < 3; k++) {
        const ox = (k - 1) * 0.09;
        q.setFromEuler(new THREE.Euler(0, 0, (k - 1) * 0.35));
        m4.compose(ps.set(x + ox, h + 0.13, z), q, sc.set(0.05, 0.28 + r * 0.12, 0.05));
        gr.im.setMatrixAt(i * 3 + k, m4);
        gr.im.setColorAt(i * 3 + k, new THREE.Color(r > 0.5 ? 0x5aa844 : 0x6cbc50));
      }
    });
    // rocas
    const rocks = [];
    for (let i = 0; i < 70; i++) {
      const x = (rand() - 0.5) * 130, z = (rand() - 0.5) * 130;
      if (avoid(x, z) && Math.hypot(x, z) < 70) continue;
      if (Math.hypot(x, z) < 8 || Math.hypot(x, z) > 74) continue;
      rocks.push([x, z, 0.3 + rand() * 0.8]);
    }
    const rk = instanced(G.dodeca(), this.pal.toon(0x9a9690), rocks.length);
    rocks.forEach(([x, z, s], i) => setI(rk.im, i, x, terrainHeight(x, z) + s * 0.3, z, s, s * 0.7, s * 0.9, i));
    for (const o of [trunks, blobs, cones, bush, fl, gr, rk]) {
      o.im.instanceMatrix.needsUpdate = true;
      if (o.im.instanceColor) o.im.instanceColor.needsUpdate = true;
      o.im.computeBoundingSphere();
      if (o.ol) o.ol.computeBoundingSphere();
    }
  }

  buildMountains() {
    const pal = this.pal;
    const list = [[-120, -150, 34, 52], [-60, -175, 28, 44], [10, -190, 40, 60], [80, -170, 30, 46], [140, -120, 36, 50], [-170, -60, 30, 40], [170, -30, 26, 36]];
    for (const [x, z, r, h] of list) {
      mesh(G.cone(9), pal.toon(0x7c8fb8), { parent: this.root, p: [x, h / 2 - 4, z], s: [r, h, r], pal, shadow: false });
      mesh(G.cone(9), pal.toon(0xf4f8ff), { parent: this.root, p: [x, h - 4 - h * 0.14, z], s: [r * 0.29, h * 0.29, r * 0.29], outline: false, shadow: false });
    }
  }

  buildClouds() {
    const rand = rng(77);
    this.clouds = [];
    const mat = this.pal.toon(0xffffff);
    for (let i = 0; i < 14; i++) {
      const c = group(this.root, [(rand() - 0.5) * 300, 38 + rand() * 25, -60 - rand() * 160]);
      const n = 4 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) {
        const s = 5 + rand() * 5;
        mesh(G.sphere(14, 10), mat, { parent: c, p: [(k - n / 2) * 5 + rand() * 2, rand() * 2, rand() * 3], s: [s, s * 0.7, s], pal: this.pal, shadow: false });
      }
      c.userData.speed = 0.4 + rand() * 0.6;
      c.userData.x0 = c.position.x;
      this.clouds.push(c);
    }
  }

  // ---------------- cesta con los gatitos y la carta ----------------
  buildBasket() {
    const pal = this.pal, t = (c, o) => pal.toon(c, o);
    const B = group(this.root, SPOTS.basket.toArray(), [0, 0, 0], 'basket');
    this.basket = B;
    const W1 = 0xc08a4e, W2 = 0xa8743c;
    mesh(G.cyl(0.34, 0.3, 0.06, 24), t(W2), { parent: B, p: [0, 0.03, 0], pal });
    for (let i = 0; i < 5; i++) {
      const r = 0.31 + i * 0.022;
      mesh(G.torus(r, 0.034, 8, 28), t(i % 2 ? W1 : W2), { parent: B, p: [0, 0.06 + i * 0.058, 0], r: [Math.PI / 2, 0, 0], s: [1.25, 1, 1], pal });
    }
    mesh(G.torus(0.41, 0.04, 8, 30), t(0x9a6634), { parent: B, p: [0, 0.34, 0], r: [Math.PI / 2, 0, 0], s: [1.25, 1, 1], pal });
    const handle = group(B, [0, 0.34, 0]);
    this.basketHandle = handle;
    mesh(G.torus(0.42, 0.03, 8, 24, Math.PI), t(W2), { parent: handle, r: [0, 0, 0], s: [1.2, 1.0, 1], pal });
    // mantita
    mesh(G.sphere(20, 14), t(0xbcdcf2), { parent: B, p: [0, 0.3, 0], s: [0.46, 0.09, 0.37], pal });
    mesh(G.torus(0.42, 0.05, 8, 20, Math.PI * 0.6), t(0xa9cdea), { parent: B, p: [0, 0.33, 0], r: [Math.PI / 2, 0, 0.9], s: [1.15, 1, 1], pal });
    // carta
    const letter = group(B, [0.05, 0.34, 0.33], [-0.95, 0, 0.12]);
    this.letterProp = letter;
    mesh(G.box(), t(0xf6ecd2), { parent: letter, s: [0.3, 0.2, 0.012], pal });
    mesh(G.box(), t(0xe8dab8), { parent: letter, p: [0, 0.04, 0.008], r: [0, 0, Math.PI / 4], s: [0.15, 0.15, 0.004], outline: false });
    mesh(G.cyl(0.04, 0.04, 0.015, 16), t(0x2f63d8), { parent: letter, p: [0, 0.0, 0.014], r: [Math.PI / 2, 0, 0], pal });
    this.babySeats = [new THREE.Vector3(-0.15, 0.16, -0.02), new THREE.Vector3(0.15, 0.16, 0.0)];
  }

  update(t) {
    for (const c of this.clouds) {
      c.position.x = ((c.userData.x0 + t * c.userData.speed + 150) % 300) - 150;
    }
    this.skyMat.uniforms.time.value = t;
  }
}

// Preajustes de ambiente
export const MOODS = {
  dusk: {
    sun: 0xff9a52, sunI: 2.2, hemiSky: 0xffb48a, hemiGround: 0x5a4650, hemiI: 0.9, dir: [-0.75, 0.3, 0.5],
    skyTop: 0x4a5fb0, skyHorizon: 0xffa66e, skyBottom: 0xffc08a, sunDisc: 1.0, fog: 0xf0a882, fogNear: 40, fogFar: 170,
    windows: 1.0, water: 0x5a9ccc, stars: 0,
  },
  day: {
    sun: 0xfff3e0, sunI: 2.5, hemiSky: 0xd4ecff, hemiGround: 0x6a8a4a, hemiI: 1.15, dir: [-0.45, 0.75, 0.48],
    skyTop: 0x4aa3e8, skyHorizon: 0xc3e8ff, skyBottom: 0xe0f4ff, sunDisc: 0.6, fog: 0xc3e8ff, fogNear: 60, fogFar: 230,
    windows: 0.0, water: 0x4fb0e0, stars: 0,
  },
  forest: {
    sun: 0xfff0d0, sunI: 2.2, hemiSky: 0xc8e8d0, hemiGround: 0x4a6a3a, hemiI: 1.05, dir: [-0.35, 0.8, 0.45],
    skyTop: 0x5aa8e0, skyHorizon: 0xcfeede, skyBottom: 0xe0f4ff, sunDisc: 0.5, fog: 0xbfe0cf, fogNear: 30, fogFar: 140,
    windows: 0.0, water: 0x4fb0e0, stars: 0,
  },
  danger: {
    sun: 0xff8066, sunI: 1.9, hemiSky: 0xb070a8, hemiGround: 0x3a2a3e, hemiI: 1.3, dir: [0.3, 0.6, -0.6],
    skyTop: 0x24103a, skyHorizon: 0x9a2c4c, skyBottom: 0x3a1020, sunDisc: 0.0, fog: 0x5a2448, fogNear: 16, fogFar: 85,
    windows: 0.0, water: 0x2a2050, stars: 0,
  },
  grey: {
    sun: 0xaab8cc, sunI: 0.8, hemiSky: 0x9aa8bc, hemiGround: 0x4a564a, hemiI: 1.25, dir: [-0.2, 0.9, 0.3],
    skyTop: 0x56627a, skyHorizon: 0x9aa6b6, skyBottom: 0x8a96a6, sunDisc: 0.0, fog: 0x8e9aaa, fogNear: 14, fogFar: 85,
    windows: 0.0, water: 0x5a6a80, stars: 0,
  },
  magic: {
    sun: 0xdce8ff, sunI: 1.7, hemiSky: 0xb4c4ff, hemiGround: 0x4a5a6a, hemiI: 1.15, dir: [-0.1, 0.9, 0.3],
    skyTop: 0x1a2a6a, skyHorizon: 0x6a8ad0, skyBottom: 0x4a5a90, sunDisc: 0.0, fog: 0x5a72b0, fogNear: 18, fogFar: 100,
    windows: 0.0, water: 0x3a5080, stars: 0.6,
  },
  twilight: {
    sun: 0xe0c4ff, sunI: 1.35, hemiSky: 0xb8a4e8, hemiGround: 0x3a3058, hemiI: 1.15, dir: [0.2, 0.5, -0.8],
    skyTop: 0x120a34, skyHorizon: 0x6a3a9a, skyBottom: 0x2a1a50, sunDisc: 0.0, fog: 0x3a2a6a, fogNear: 18, fogFar: 110,
    windows: 0.0, water: 0x2a2050, stars: 1.0,
  },
};
