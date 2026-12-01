// Tela procedural (capas, bufandas): una malla que se deforma con el viento
// y el movimiento del personaje, con contorno propio para el estilo cartoon.
import * as THREE from 'three';
import { gradientMap } from './toon.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

export class Cloth {
  constructor(o) {
    this.W = o.width ?? 0.7;
    this.L = o.length ?? 0.9;
    this.topCurve = o.topCurve ?? 0.18;   // curvatura del borde superior (alrededor de la espalda)
    this.flare = o.flare ?? 0.35;          // se ensancha hacia abajo
    this.baseAngle = o.baseAngle ?? 0.12;  // inclinación hacia atrás en reposo
    this.jag = o.jag ?? 0;                 // bordes rasgados (capa de los soldados)
    this.jagCount = o.jagCount ?? 5;
    this.trim = o.trim ?? 0;               // ancho del ribete (en u/v)
    this.trimSides = o.trimSides ?? true;
    this.side = o.sideSwing ?? 0;          // desplazamiento lateral (bufandas)
    this.seed = o.seed ?? 1;
    this.olWidth = o.outline ?? 0.022;
    this.layoutFn = o.layout || null;
    const segU = o.segU ?? 12, segV = o.segV ?? 12;

    const uVals = [], vVals = [];
    for (let i = 0; i <= segU; i++) uVals.push(i / segU);
    for (let i = 0; i <= segV; i++) vVals.push(i / segV);
    if (this.trim > 0) {
      const t = this.trim;
      if (this.trimSides) uVals.push(t, t + 0.002, 1 - t, 1 - t - 0.002);
      vVals.push(1 - t, 1 - t - 0.002);
    }
    this.uVals = [...new Set(uVals.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
    this.vVals = [...new Set(vVals.map((x) => +x.toFixed(4)))].sort((a, b) => a - b);

    this.geo = this._makeGeo(this.uVals, this.vVals, o.color ?? 0x2e4aa8, o.trimColor ?? 0xf1e6c8);
    // contorno: misma tela, un poco más grande y detrás
    const du = this.olWidth / this.W, dv = this.olWidth / this.L;
    this.olU = this.uVals.map((u) => (u <= 0 ? -du : u >= 1 ? 1 + du : u));
    this.olV = this.vVals.map((v) => (v >= 1 ? 1 + dv : v));
    this.olGeo = this._makeGeo(this.olU, this.olV, 0, 0, false);

    this.mat = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, gradientMap: gradientMap() });
    this.olMat = new THREE.MeshBasicMaterial({
      color: 0x1c1216, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 6,
    });
    if (o.pal) { o.pal.all.push(this.mat, this.olMat); }
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.ol = new THREE.Mesh(this.olGeo, this.olMat);
    this.ol.castShadow = false;
    this.group = new THREE.Group();
    this.group.add(this.mesh, this.ol);
    this.params = { lift: 0, wind: 0.3, t: 0, side: 0 };
    this.update(0, {});
  }

  _makeGeo(us, vs, colA, colB, colored = true) {
    const nu = us.length, nv = vs.length;
    const pos = new Float32Array(nu * nv * 3);
    const idx = [];
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < nu - 1; i++) {
        const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1;
        // recorte para bordes rasgados
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    if (colored) {
      const col = new Float32Array(nu * nv * 3);
      const A = new THREE.Color(colA), B = new THREE.Color(colB);
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          const u = us[i], v = vs[j];
          const t = this.trim;
          const isTrim = t > 0 && ((this.trimSides && (u < t || u > 1 - t)) || v > 1 - t);
          const c = isTrim ? B : A;
          const k = (j * nu + i) * 3;
          col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
        }
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    g.userData.us = us; g.userData.vs = vs;
    return g;
  }

  // Posición de un punto (u,v) de la tela en coordenadas locales
  layout(u, v, out) {
    const p = this.params;
    if (this.layoutFn) return this.layoutFn(u, v, p, out, this);
    const W = this.W, L = this.L;
    // longitud efectiva (bordes rasgados)
    let vv = v;
    if (this.jag > 0) {
      const f = Math.abs(((u * this.jagCount) % 1) - 0.5) * 2; // 0..1 diente de sierra
      vv = v * (1 - this.jag * (1 - f));
    }
    const x0 = (u - 0.5) * W;
    const zTop = -this.topCurve * (1 - (2 * u - 1) * (2 * u - 1));
    // integra la curva a lo largo de v (de arriba a abajo)
    const steps = 8;
    let y = 0, z = zTop;
    const t = p.t;
    for (let s = 0; s < steps; s++) {
      const vs = ((s + 0.5) / steps) * vv;
      const ripple = Math.sin(u * 5.0 + t * (3.0 + p.wind * 4) - vs * 5 + this.seed) * (0.05 + p.wind * 0.18) * vs;
      const ang = this.baseAngle + p.lift * (0.35 + 1.0 * vs) + ripple + p.wind * 0.25 * vs;
      const segLen = (vv * L) / steps;
      y -= Math.cos(ang) * segLen;
      z -= Math.sin(ang) * segLen;
    }
    const sway = Math.sin(t * 2.3 + this.seed * 3 + u * 2) * 0.04 * vv * (0.5 + p.wind) + ((p.side || 0) + (this.restSide || 0)) * vv * vv;
    const x = x0 * (1 + this.flare * vv) + sway;
    out.set(x, y, z);
    return out;
  }

  update(t, params) {
    Object.assign(this.params, params, { t });
    this._fill(this.geo, this.uVals, this.vVals);
    this._fill(this.olGeo, this.olU, this.olV, true);
  }

  _fill(g, us, vs, isOl = false) {
    const pos = g.attributes.position.array;
    const nu = us.length;
    let k = 0;
    for (let j = 0; j < vs.length; j++) {
      for (let i = 0; i < nu; i++) {
        this.layout(us[i], vs[j], _a);
        pos[k++] = _a.x; pos[k++] = _a.y; pos[k++] = _a.z;
      }
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }

  // Coloca un objeto pegado a la tela en (u, v), orientado según su superficie
  attach(obj, u, v, offset = 0.01) {
    this.layout(u, v, _a);
    this.layout(Math.min(u + 0.02, 1), v, _b);
    this.layout(u, Math.min(v + 0.02, 1), _c);
    const tu = _b.sub(_a).normalize();
    const tv = _c.sub(_a).normalize();
    const n = new THREE.Vector3().crossVectors(tu, tv).normalize(); // apunta hacia fuera (atrás)
    const up = tv.clone().negate();
    up.addScaledVector(n, -up.dot(n)).normalize();
    const x = new THREE.Vector3().crossVectors(up, n).normalize();
    const m = new THREE.Matrix4().makeBasis(x, up, n);
    obj.quaternion.setFromRotationMatrix(m);
    obj.position.copy(_a).addScaledVector(n, offset);
  }
}
