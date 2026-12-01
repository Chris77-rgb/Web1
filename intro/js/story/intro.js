// Guion de la intro de "Journey to the Underworld"
// Todo se calcula a partir del tiempo t, así que cualquier fotograma se puede
// reproducir de forma exacta (necesario para generar el vídeo).
import * as THREE from 'three';
import { World, SPOTS, terrainHeight } from '../world/world.js';
import { makeCharacter } from '../characters/index.js';
import { HadesSoldier } from '../characters/soldiers.js';
import { swordBlade, woodenSword } from '../characters/weapons.js';
import { Overlay } from './overlay.js';
import { pose } from './poses.js';
import {
  clamp, lerp, smooth, smoother, range, pulse, keys, easeOut, easeIn, easeInOut, easeOutBack, hash,
} from '../engine/anim.js';
import { G, mesh, group, Palette, glowSprite } from '../engine/toon.js';
import {
  PointPool, sparkles, burst, smoke, makeExclaim, makeHeart, makeLightColumn, makeRing, makeRuneCircle, makePortal, Rain,
} from '../fx/fx.js';

export const DURATION = 172.5;

// A partir del segundo 96 las escenas usan el "tiempo de guion" original:
// el tramo de la persecución se ralentiza (aparición de los perros a cámara lenta)
// para dejar leer la narración completa. [tiempo real, tiempo de guion, velocidad]
const WARP = [[96, 86, 1], [108.2, 98.2, 1 / 3.5], [111.7, 99.2, 1]];
export function toScript(t) {
  if (t < 96) return t;
  let seg = WARP[0];
  for (const w of WARP) if (t >= w[0]) seg = w;
  return seg[1] + (t - seg[0]) * seg[2];
}

// ---------------------------------------------------------------- textos
const LETTER = '«Jack, no tengo tiempo ahora para contarte más, pero debo irme a un lugar al que mis hijos todavía no pueden seguirme.\n\nTe los dejo a ti porque no se me ocurre nadie mejor a quien confiarle a mis hijos.\n\nTe prometo que volveré y te contaré más».';

export const CUES = [
  { type: 'narr', t0: 1.4, t1: 8.6, text: 'Un día, al volver de su patrulla rutinaria, el caballero Jack regresa a casa…' },
  { type: 'narr', t0: 9.4, t1: 15.4, text: '…y se encuentra una cesta frente a su puerta.' },
  { type: 'narr', t0: 16.4, t1: 22.2, text: 'Dentro hay dos gatitos bebés… y una carta.' },
  { type: 'letter', t0: 24.4, t1: 41.8, typeStart: 25.2, typeEnd: 38.6, text: LETTER },
  { type: 'dialog', t0: 42.9, t1: 48.6, name: 'Jack', text: 'Ay… Amigo, claro que lo haré.', cps: 14 },
  { type: 'narr', t0: 49.6, t1: 57.2, text: 'Jack se hace cargo de Mushu y Gajeel. Los cuida como si fueran sus propios hijos.' },
  { type: 'narr', t0: 58.0, t1: 65.2, text: 'A Gajeel le enseña todo lo que sabe sobre el manejo de la espada…' },
  { type: 'narr', t0: 66.0, t1: 73.0, text: '…pero con Mushu es diferente. Hay algo en él que lo hace especial: su conexión con la magia es muy fuerte.' },
  { type: 'narr', t0: 73.3, t1: 80.7, text: 'Por eso, decide enseñarle todo lo que sabe de magia, utilizando los libros que guarda y compartiendo con él sus propios conocimientos.' },
  { type: 'narr', t0: 82.0, t1: 87.8, text: 'Sin embargo, pronto se da cuenta de que la magia de Mushu es extraordinaria…' },
  { type: 'narr', t0: 88.1, t1: 94.4, text: '…y de que, cuando despierte todo su potencial, podría llegar a ser mucho más poderoso que cualquier mago conocido hasta entonces.' },
  { type: 'narr', t0: 96.4, t1: 102.6, text: 'Un día, Mushu y Gajeel salen sin la supervisión de Jack.' },
  { type: 'narr', t0: 103.6, t1: 107.6, text: 'Mientras están fuera, unos perros empiezan a perseguirlos.' },
  { type: 'narr', t0: 107.9, t1: 113.3, text: 'Estos animales han sido enviados por Hades para eliminar a Castiel y a toda su descendencia.' },
  { type: 'narr', t0: 113.5, t1: 116.1, text: 'Castiel es el padre de Mushu y Gajeel.' },
  { type: 'narr', t0: 116.3, t1: 120.4, text: 'Jack se interpone entre los animales y los pequeños para protegerlos…' },
  { type: 'narr', t0: 120.8, t1: 125.1, text: '…pero son demasiados…' },
  { type: 'narr', t0: 129.9, t1: 132.1, text: '…y acaba muriendo.' },
  { type: 'narr', t0: 134.1, t1: 141.3, text: 'Gajeel y Mushu lloran desconsoladamente junto al cadáver de Jack.' },
  { type: 'narr', t0: 142.2, t1: 145.5, text: 'En ese momento, aparece Castiel y les dice:' },
  { type: 'dialog', t0: 145.9, t1: 153.0, name: 'Castiel', text: 'Yo sé cómo recuperar el alma de Jack, pero, para conseguirlo, deberéis acompañarme al inframundo.', cps: 22 },
  { type: 'dialog', t0: 153.3, t1: 157.1, name: 'Castiel', text: 'Seguidme, yo os guiaré.', cps: 16 },
  { type: 'narr', t0: 160.1, t1: 164.4, text: 'Y así comienza la aventura.' },
  { type: 'title', t0: 164.7, t1: 172.2 },
];

const FADE = [
  [0, 1], [1.6, 0], [48.7, 0], [49.05, 1], [49.4, 0], [57.3, 0], [57.5, 1], [57.75, 0], [65.3, 0], [65.5, 1], [65.75, 0],
  [94.5, 0], [95.4, 1], [95.9, 1], [96.8, 0], [132.1, 0], [133.0, 1], [133.3, 1], [134.5, 0], [171.1, 0], [172.5, 1],
];
const FLASH = [
  [0, 0], [82.5, 0], [82.62, 0.85], [83.4, 0], [126.32, 0], [126.4, 0.95], [127.0, 0], [143.5, 0], [143.8, 0.6], [144.5, 0],
  [167.3, 0], [167.8, 0.7], [168.8, 0],
];
const BARS = [[0, 46], [172.5, 46]];

// ---------------------------------------------------------------- utilidades
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const yawTo = (dx, dz) => Math.atan2(dx, dz);
const angLerp = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

// Golpe de espada: sube el brazo, golpea en s0 y recupera
function strike(t, s0) {
  if (t < s0 - 0.45 || t > s0 + 0.5) return { p: 0, w: 0 };
  if (t < s0 - 0.08) return { p: 1 - smooth(range(t, s0 - 0.45, s0 - 0.12)), w: smooth(range(t, s0 - 0.45, s0 - 0.2)) };
  if (t < s0 + 0.06) return { p: smooth(range(t, s0 - 0.08, s0 + 0.06)), w: 1 };
  return { p: 1, w: 1 - smooth(range(t, s0 + 0.06, s0 + 0.5)) };
}

// Recorre una polilínea [[x,z],...] según k (0..1). Devuelve posición, dirección y distancia
function along(pts, k) {
  const seg = [];
  let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    seg.push(l); L += l;
  }
  let d = clamp(k) * L, acc = 0;
  for (let i = 0; i < seg.length; i++) {
    if (d <= acc + seg[i] || i === seg.length - 1) {
      const f = seg[i] ? (d - acc) / seg[i] : 0;
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      return { x: lerp(x0, x1, f), z: lerp(z0, z1, f), yaw: yawTo(x1 - x0, z1 - z0), dist: d, L };
    }
    acc += seg[i];
  }
  return { x: pts[0][0], z: pts[0][1], yaw: 0, dist: 0, L };
}

export async function createIntro(renderer, opts = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 900);
  const world = new World(scene);

  // ---------------- personajes ----------------
  const jack = makeCharacter('jack');
  const mushu = makeCharacter('mushu');
  const gajeel = makeCharacter('gajeel');
  const castiel = makeCharacter('castiel');
  const babyM = makeCharacter('babyMushu');
  const babyG = makeCharacter('babyGajeel');
  const elite = new HadesSoldier('elite');
  const rasos = [0, 1, 2, 3].map((i) => new HadesSoldier('raso', i));
  const soldiers = [elite, ...rasos];
  const cast = [jack, mushu, gajeel, castiel, babyM, babyG, ...soldiers];
  for (const c of cast) scene.add(c.root);

  // ---------------- objetos ----------------
  const pal = new Palette('props');
  const letterHand = group(null);
  mesh(G.box(), pal.toon(0xf6ecd2), { parent: letterHand, s: [0.34, 0.44, 0.012], pal });
  for (let i = 0; i < 6; i++) mesh(G.box(), pal.basic(0x9a8a70), { parent: letterHand, p: [0, 0.14 - i * 0.055, 0.008], s: [0.24, 0.008, 0.002], outline: false, shadow: false });
  jack.J.handR.add(letterHand);
  letterHand.position.set(0.12, -0.05, 0.12);
  letterHand.rotation.set(-0.2, 0, 0.15);

  const jackWood = woodenSword(pal, { length: 0.6 });
  jack.J.handR.add(jackWood);
  jackWood.rotation.set(Math.PI / 2, 0, 0);
  jackWood.position.set(0, -0.02, 0.02);

  const droppedSword = swordBlade(pal, { length: 0.75, width: 0.085, color: 0xdfe6ee, guard: 0xe6b24a, grip: 0x7b4a2a, pommelGem: 0x3a7bff });
  scene.add(droppedSword);

  const books = [0x3b5fc0, 0xb5323a, 0x3f8a4a].map((c) => {
    const b = group(scene);
    mesh(G.box(), pal.toon(c), { parent: b, s: [0.32, 0.08, 0.24], pal });
    mesh(G.box(), pal.toon(0xf3ead2), { parent: b, p: [0.015, 0, 0], s: [0.3, 0.056, 0.22], outline: false });
    return b;
  });

  const exclaim = makeExclaim(pal);
  scene.add(exclaim);
  const hearts = [0, 1, 2].map(() => { const h = makeHeart(pal); scene.add(h); return h; });

  const starPool = new PointPool(1600, { additive: true, shape: 'star' });
  const glowPool = new PointPool(1600, { additive: true, shape: 'soft' });
  const smokePool = new PointPool(700, { additive: false, shape: 'smoke' });
  const dropPool = new PointPool(400, { additive: false, shape: 'drop' });
  const pools = [starPool, glowPool, smokePool, dropPool];
  for (const p of pools) scene.add(p.points);

  const column = makeLightColumn(0x6fc8ff);
  scene.add(column);
  const rings = [0, 1, 2].map(() => { const r = makeRing(0x9fe0ff); scene.add(r); return r; });
  const rune = makeRuneCircle(0x7fd0ff);
  scene.add(rune);
  const portal = makePortal();
  scene.add(portal);
  const rain = new Rain(1100, 22, 14);
  scene.add(rain.mesh);
  const soul = glowSprite(0xffd27a, 1.3, 1);
  scene.add(soul);
  const soulCore = glowSprite(0xffffff, 0.45, 1);
  soul.add(soulCore);
  const swordGlint = glowSprite(0xffffff, 0.9, 1);
  scene.add(swordGlint);
  const orbGlow = glowSprite(0x6fc8ff, 3.5, 0.8);
  scene.add(orbGlow);

  // ojos rojos entre los arbustos del claro
  const eyeSpots = world.bushSpots
    .map(([x, z]) => [x, z])
    .filter(([x, z]) => z < SPOTS.clearing.z + 3)
    .slice(0, 8);
  const redEyes = eyeSpots.map(([x, z]) => {
    const g = group(scene);
    const dx = SPOTS.clearing.x - x, dz = SPOTS.clearing.z - z;
    const yaw = yawTo(dx, dz);
    g.position.set(x + Math.sin(yaw) * 0.9, 0.62, z + Math.cos(yaw) * 0.9);
    g.rotation.y = yaw;
    for (const s of [-1, 1]) {
      const e = glowSprite(0xff2020, 0.42, 1);
      e.position.set(s * 0.13, 0, 0);
      g.add(e);
      const core = glowSprite(0xffc0c0, 0.12, 1);
      core.position.set(s * 0.13, 0, 0.01);
      g.add(core);
    }
    return g;
  });

  const overlay = new Overlay(CUES, { fade: FADE, flash: FLASH, bars: BARS });

  // ---------------- ayudas ----------------
  const allProps = [letterHand, jackWood, droppedSword, ...books, exclaim, ...hearts, column, ...rings, rune, portal, rain.mesh, soul, swordGlint, orbGlow, ...redEyes];

  function resetFrame() {
    for (const c of cast) { c.root.visible = false; c.root.scale.setScalar(1); }
    for (const p of allProps) p.visible = false;
    world.basket.visible = true;
    world.letterProp.visible = true;
    jack.setSword(false);
    mushu.staff.visible = true;
    gajeel.katana.visible = true;
    gajeel.woodSword.visible = false;
    for (const p of pools) p.begin();
  }

  function use(ch, x, z, yaw = 0, scale = 1) {
    ch.reset();
    ch.place(x, z, yaw, terrainHeight(x, z));
    ch.root.scale.setScalar(scale);
    ch.root.visible = true;
    return ch;
  }

  const shakeV = V3(0, 0, 0);
  function cam(p, l, fov = 35, shake = 0, t = 0) {
    shakeV.set(Math.sin(t * 37) * 0.6 + Math.sin(t * 23) * 0.4, Math.sin(t * 29) * 0.5 + Math.sin(t * 41) * 0.5, Math.sin(t * 31) * 0.5).multiplyScalar(shake);
    camera.position.set(p[0] + shakeV.x, p[1] + shakeV.y, p[2] + shakeV.z);
    camera.lookAt(l[0] + shakeV.x * 0.5, l[1] + shakeV.y * 0.5, l[2]);
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  function camK(lt, ks, shake = 0, t = 0, ease = easeInOut) {
    const p = keys(lt, ks.map((k) => [k[0], k[1]]), ease);
    const l = keys(lt, ks.map((k) => [k[0], k[2]]), ease);
    const f = keys(lt, ks.map((k) => [k[0], k[3] ?? 35]), ease);
    cam(p, l, f, shake, t);
  }

  // Movimiento por polilínea entre t0 y t1 (tiempos locales), con ciclo de pasos
  function travel(ch, pts, lt, t0, t1, o = {}) {
    const { ease = smooth, stride = 0.55, run = 0, faceEnd = null, turn = 1 } = o;
    const k = ease(range(lt, t0, t1));
    const a = along(pts, k);
    const kPrev = ease(range(lt - 0.06, t0, t1)), kNext = ease(range(lt + 0.06, t0, t1));
    const speed = (Math.abs(kNext - kPrev) * a.L) / 0.12;
    ch.root.position.x = a.x;
    ch.root.position.z = a.z;
    ch.root.position.y = terrainHeight(a.x, a.z);
    let yaw = a.yaw;
    if (faceEnd !== null && lt > t1) yaw = faceEnd;
    else if (faceEnd !== null) yaw = angLerp(a.yaw, faceEnd, smooth(range(lt, t1 - 0.35 * turn, t1)));
    ch.root.rotation.y = yaw;
    const amt = clamp(speed / 1.2);
    return { phase: (a.dist / stride) * Math.PI, amt, speed, x: a.x, z: a.z, yaw };
  }

  function stepAnim(ch, mv, run = 0) {
    if (mv.amt > 0.01) ch.walk(mv.phase, mv.amt, run);
  }

  function worldOf(obj, out = V3()) { obj.updateWorldMatrix(true, false); return out.setFromMatrixPosition(obj.matrixWorld); }

  function hearts3(t, t0, center) {
    hearts.forEach((h, i) => {
      const lt = t - t0 - i * 0.55;
      if (lt < 0 || lt > 2.4) return;
      h.visible = true;
      h.position.set(center.x + (i - 1) * 0.5 + Math.sin(lt * 3 + i) * 0.1, center.y + lt * 0.55, center.z);
      const s = easeOutBack(range(lt, 0, 0.35)) * (1 - smooth(range(lt, 1.9, 2.4)));
      h.scale.setScalar(Math.max(0.001, s));
      h.rotation.y = Math.sin(lt * 2) * 0.4;
    });
  }

  function exclaimAt(t, t0, pos, dur = 1.6) {
    const lt = t - t0;
    if (lt < 0 || lt > dur) return;
    exclaim.visible = true;
    exclaim.position.copy(pos);
    const s = easeOutBack(range(lt, 0, 0.25)) * (1 - smooth(range(lt, dur - 0.3, dur)));
    exclaim.scale.setScalar(Math.max(0.001, s));
    exclaim.rotation.z = Math.sin(lt * 18) * 0.12 * (1 - range(lt, 0, 0.6));
    exclaim.quaternion.copy(camera.quaternion);
  }

  function chimneySmoke(t) {
    smoke(smokePool, t, world.chimneyTop, { count: 10, radius: 0.15, color: 0xe8e4e0, size: 0.9, rise: 3.2, alpha: 0.45, life: 3.5, spread: 0.6, seed: 4 });
  }

  // ---------------------------------------------------------------- escenas
  // Ruta de Jack por el camino principal hasta la puerta
  const mainCurve = world.curvesMain;
  const mainLen = mainCurve.getLength();
  const routeJack = [];
  for (let d = 30; d >= 4.6; d -= 0.5) {
    const p = mainCurve.getPointAt(clamp(1 - d / mainLen));
    routeJack.push([p.x, p.z]);
  }
  const stopPt = routeJack[routeJack.length - 1];
  const basketFront = [SPOTS.basket.x + 0.6, SPOTS.basket.z + 1.1];

  const forestCurve = world.curvesForest;
  const fPt = (u) => { const p = forestCurve.getPointAt(u); return [p.x, p.z]; };
  const forestRoute = [];
  for (let u = 0.34; u <= 0.62; u += 0.01) forestRoute.push(fPt(u));

  const JACK_FIGHT = [22.0, -18.9];
  const FACE_SOLDIERS = yawTo(23.9 - 22.0, -21.6 + 18.9);
  const FACE_KITTENS = yawTo(20.3 - 22.0, -17.3 + 18.9);
  const LIE_YAW = Math.atan2(0.6, 0.8);
  const CAST_SPOT = [24.5, -22.1];
  const PORTAL = V3(25.7, 1.55, -24.9);
  const PORTAL_FACE = V3(21.5, 1.55, -17.0);
  const KIT_M = [22.0, -19.95];
  const KIT_G = [21.0, -19.2];

  const soldierSpawn = [[25.6, -26.0], [23.0, -25.4], [27.9, -24.6], [21.3, -24.2], [28.8, -22.2]]; // élite primero
  const soldierHalt = [[23.9, -21.6], [22.7, -21.1], [24.6, -20.6], [21.4, -20.6], [25.0, -19.6]];
  const surround = [[23.4, -20.4], [21.0, -20.6], [24.0, -19.6], [20.2, -19.5], [22.3, -21.2]];

  const shots = [
    // 1 · Atardecer: Jack vuelve de su patrulla
    {
      t0: 0, t1: 9, run(lt, t) {
        world.setMood('dusk');
        const mv = travel(use(jack, 0, 0, 0), routeJack, t, 0, 11.4, { ease: (k) => k, stride: 0.6 });
        jack.idle(t, 0.5); stepAnim(jack, mv); jack.expression('happy', 0.6);
        jack.updateCloth(t, { lift: 0.25 * mv.amt, wind: 0.25 });
        use(babyM, 0, 0); use(babyG, 0, 0); placeBabies(t);
        const jp = [mv.x, mv.z];
        camK(lt, [
          [0, [jp[0] + 26, 21, jp[1] + 34], [jp[0] - 6, 0, jp[1] - 8], 34],
          [9, [jp[0] + 6.5, 3.4, jp[1] + 8.2], [jp[0] - 0.5, 0.9, jp[1] - 0.6], 34],
        ], 0, t, easeOut);
        world.setShadowFocus(jp[0], jp[1], 14);
        chimneySmoke(t);
        fireflies(t);
      },
    },
    // 2 · Algo en la puerta
    {
      t0: 9, t1: 16, run(lt, t) {
        world.setMood('dusk');
        use(jack, 0, 0, 0);
        let mv;
        if (t < 11.4) mv = travel(jack, routeJack, t, 0, 11.4, { ease: (k) => k, stride: 0.6 });
        else mv = travel(jack, [stopPt, basketFront], t, 12.7, 15.0, { stride: 0.55, faceEnd: Math.PI + 0.15 });
        if (t >= 11.4 && t < 12.7) { mv.amt = 0; jack.root.rotation.y = angLerp(jack.root.rotation.y, yawTo(-stopPt[0], -stopPt[1]), 0.5); }
        jack.idle(t, 0.6); stepAnim(jack, mv, 0.4);
        const surprise = pulse(t, 11.4, 13.2, 0.15, 0.4);
        jack.expression(t > 11.35 ? 'surprised' : 'happy', t > 11.35 ? Math.max(surprise, 0.5) : 0.6);
        jack.J.torso.rotation.x -= 0.12 * surprise;
        jack.J.armL.rotation.z += 0.3 * surprise; jack.J.armR.rotation.z -= 0.3 * surprise;
        jack.updateCloth(t, { lift: 0.25 * mv.amt, wind: 0.25 });
        exclaimAt(t, 11.45, worldOf(jack.J.head, V3()).add(V3(0, 1.15, 0)), 1.5);
        use(babyM, 0, 0); use(babyG, 0, 0); placeBabies(t);
        camK(lt, [
          [0, [-1.6, 2.2, 10.2], [3.2, 1.0, 5.2], 34],
          [3, [-2.4, 1.9, 8.6], [2.4, 0.95, 4.8], 34],
          [7, [-2.6, 1.7, 7.0], [1.0, 0.8, 3.6], 34],
        ], 0, t);
        world.setShadowFocus(2, 4, 10);
        chimneySmoke(t);
        fireflies(t);
      },
    },
    // 3 · Primer plano de la cesta (los gatitos de espaldas)
    {
      t0: 16, t1: 22.5, run(lt, t) {
        world.setMood('dusk');
        use(jack, basketFront[0], basketFront[1], Math.PI + 0.15);
        jack.idle(t, 0.5); jack.expression('surprised', 0.4);
        jack.J.torso.rotation.x += 0.15; jack.J.head.rotation.x += 0.35;
        jack.updateCloth(t, { lift: 0.05, wind: 0.2 });
        use(babyM, 0, 0); use(babyG, 0, 0); placeBabies(t);
        camK(lt, [
          [0, [-0.85, 1.75, 4.75], [0.0, 0.3, 2.75], 30],
          [6.5, [-0.65, 1.38, 4.3], [0.0, 0.3, 2.75], 30],
        ], 0, t);
        world.setShadowFocus(0, 2.8, 5);
      },
    },
    // 4 · Jack coge la carta y la lee
    {
      t0: 22.5, t1: 42, run(lt, t) {
        world.setMood('dusk');
        use(jack, basketFront[0], basketFront[1], Math.PI + 0.15);
        const turnK = smooth(range(t, 24.6, 25.6));
        jack.root.rotation.y = angLerp(Math.PI + 0.15, 0.35, turnK);
        jack.idle(t, 0.5);
        const reachK = pulse(t, 22.7, 24.2, 0.6, 0.6);
        pose.reach(jack, reachK);
        const holdK = smooth(range(t, 23.7, 24.6));
        pose.holdLetter(jack, holdK);
        if (t > 23.45) { world.letterProp.visible = false; letterHand.visible = true; }
        if (turnK > 0 && turnK < 1) jack.walk(t * 9, 0.5);
        jack.expression(t < 26 ? 'surprised' : 'soft', t < 26 ? 0.8 : smooth(range(t, 26, 28)));
        jack.updateCloth(t, { lift: 0.05, wind: 0.22 });
        use(babyM, 0, 0); use(babyG, 0, 0); placeBabies(t);
        if (t < 24.6) {
          camK(t - 22.5, [[0, [-2.3, 1.35, 4.6], [0.4, 0.7, 3.3], 34], [2.1, [-2.0, 1.3, 4.5], [0.45, 0.75, 3.4], 34]], 0, t);
        } else {
          camK(t - 24.6, [[0, [1.55, 1.6, 6.6], [0.65, 1.25, 3.85], 32], [17.4, [1.3, 1.5, 5.75], [0.62, 1.3, 3.85], 32]], 0, t);
        }
        world.setShadowFocus(0.3, 3.6, 6);
        chimneySmoke(t);
      },
    },
    // 5 · "Ay... Amigo, claro que lo haré."
    {
      t0: 42, t1: 49, run(lt, t) {
        world.setMood('dusk');
        use(jack, 0.35, 3.8, Math.PI + 0.05);
        jack.idle(t, 0.5);
        const kneelK = smooth(range(t, 42.6, 43.8));
        pose.kneel(jack, kneelK);
        pose.holdLetter(jack, 0.55 * (1 - smooth(range(t, 42.2, 43.4))));
        letterHand.visible = t < 43.3;
        jack.J.head.rotation.x += 0.18 * kneelK;
        // acaricia la cesta
        const pat = smooth(range(t, 45.6, 46.4));
        jack.J.armR.rotation.x -= 0.85 * pat; jack.J.armR.rotation.z += 0.25 * pat;
        jack.J.armR.rotation.x += Math.sin(t * 3) * 0.05 * pat;
        jack.expression('soft', 1);
        if (t > 44.2) jack.closeEyes(0.35);
        jack.updateCloth(t, { lift: 0.02, wind: 0.2 });
        use(babyM, 0, 0); use(babyG, 0, 0); placeBabies(t);
        world.letterProp.visible = false;
        camK(lt, [[0, [-1.65, 1.4, 1.95], [0.3, 1.12, 3.7], 36], [7, [-1.45, 1.32, 2.1], [0.3, 1.12, 3.72], 32]], 0, t);
        world.setShadowFocus(0, 3, 5);
      },
    },
    // 6 · Montaje: los cuida como a sus propios hijos
    {
      t0: 49, t1: 57.5, run(lt, t) {
        world.setMood('day');
        world.basket.visible = false;
        const J0 = [3.0, 8.2];
        use(jack, J0[0], J0[1], 0.45);
        jack.idle(t, 0.6); pose.sit(jack, 1); jack.expression('happy', 1);
        jack.updateCloth(t, { lift: 0.0, wind: 0.2 });
        const hug = smooth(range(t, 54.0, 54.8));
        // gatitos jugando alrededor
        for (const [ch, ph, sc] of [[mushu, 0, 0.66], [gajeel, Math.PI, 0.7]]) {
          const a = t * 1.25 + ph;
          const r = 1.25;
          const px = J0[0] + Math.cos(a) * r, pz = J0[1] + 0.35 + Math.sin(a) * r;
          const side = ch === mushu ? 1 : -1;
          const hx = J0[0] + side * 0.55 + 0.25, hz = J0[1] + 0.55;
          use(ch, lerp(px, hx, hug), lerp(pz, hz, hug), angLerp(a + Math.PI, 0.6 - side * 0.5, hug), sc);
          ch.idle(t, 1);
          if (hug < 1) { ch.walk(t * 11 + ph, 1 - hug, 0.5); pose.hop(ch, t + ph, 1 - hug, 7); }
          ch.expression('happy', 1);
          if (hug > 0) {
            ch.J.armL.rotation.x -= 1.4 * hug; ch.J.armR.rotation.x -= 1.4 * hug;
            ch.J.armL.rotation.z -= side * 0.4 * hug; ch.J.armR.rotation.z -= side * 0.4 * hug;
            ch.closeEyes(0.7 * hug);
          }
          ch.updateCloth(t, { lift: 0.3 * (1 - hug), wind: 0.2 });
        }
        mushu.staff.visible = false; gajeel.katana.visible = false;
        if (hug > 0) { jack.J.armL.rotation.z += 0.6 * hug; jack.J.armR.rotation.z -= 0.6 * hug; jack.J.armL.rotation.x -= 0.6 * hug; jack.J.armR.rotation.x -= 0.6 * hug; jack.closeEyes(0.6 * hug); }
        hearts3(t, 54.6, V3(J0[0] + 0.2, 2.2, J0[1] + 0.4));
        camK(lt, [[0, [7.2, 2.3, 13.6], [3.2, 0.75, 8.3], 32], [8.5, [5.6, 1.9, 12.2], [3.1, 0.75, 8.4], 30]], 0, t);
        world.setShadowFocus(J0[0], J0[1], 8);
        chimneySmoke(t);
      },
    },
    // 7 · Montaje: entrenamiento con la espada
    {
      t0: 57.5, t1: 65.5, run(lt, t) {
        world.setMood('day');
        world.basket.visible = false;
        const cyc = 1.5;
        const ph = ((t - 57.5) % cyc) / cyc;
        const step = Math.sin(ph * Math.PI * 2) * 0.18;
        use(jack, -9.7, 7.4, Math.PI / 2);
        jackWood.visible = true;
        jack.idle(t, 0.6); pose.guard(jack, 0.8);
        const block = pulse(ph, 0.25, 0.65, 0.1, 0.2);
        jack.J.armR.rotation.x -= 0.5 * block; jack.J.armR.rotation.z += 0.3 * block;
        jack.expression('happy', 0.7);
        jack.updateCloth(t, { lift: 0.05, wind: 0.25 });
        const gs = lerp(0.86, 0.96, range(t, 57.5, 65.5));
        use(gajeel, -8.15 + step, 7.4, -Math.PI / 2, gs);
        gajeel.katana.visible = false; gajeel.woodSword.visible = true;
        gajeel.idle(t, 0.6);
        const swing = ph < 0.45 ? smooth(range(ph, 0.05, 0.42)) : 1 - smooth(range(ph, 0.6, 0.95));
        pose.slash(gajeel, swing, 1);
        pose.hop(gajeel, t, 0.4, Math.PI * 2 / cyc);
        gajeel.expression('determined', 1);
        gajeel.updateCloth(t, { lift: 0.2, wind: 0.3 });
        // chispas al chocar
        const hitT = 57.5 + Math.floor((t - 57.5) / cyc) * cyc + cyc * 0.38;
        burst(starPool, t, hitT, V3(-8.95, 1.05, 7.45), { count: 18, speed: 2.4, life: 0.45, color: 0xfff1b0, size: 0.09, gravity: -3, seed: Math.floor(hitT * 10) });
        camK(lt, [[0, [-8.6, 1.55, 11.9], [-8.9, 0.8, 7.4], 32], [8, [-8.2, 1.45, 11.2], [-8.9, 0.85, 7.4], 30]], 0, t);
        world.setShadowFocus(-9, 7.4, 6);
      },
    },
    // 8 · Montaje: lecciones de magia (libros y conocimientos de Jack)
    {
      t0: 65.5, t1: 81.0, run(lt, t) {
        world.setMood('day');
        world.basket.visible = false;
        use(jack, -6.95, 9.55, 1.05);
        jack.idle(t, 0.6);
        pose.point(jack, smooth(range(t, 65.9, 66.6)) * (1 - smooth(range(t, 72.8, 73.5))));
        // Jack comparte su propia magia: levanta la pata con chispas doradas
        const demo = smooth(range(t, 73.8, 74.6)) * (1 - smooth(range(t, 76.6, 77.4)));
        jack.J.armR.rotation.x -= 1.9 * demo; jack.J.armR.rotation.z += 0.35 * demo;
        jack.J.head.rotation.y += 0.25 * demo;
        jack.expression(t > 77.4 ? 'happy' : 'soft', 1);
        jack.updateCloth(t, { lift: 0.05, wind: 0.25 });
        if (demo > 0.05) {
          const paw = worldOf(jack.J.handR, V3());
          sparkles(starPool, t, paw, { count: 24, radius: 0.22, color: 0xffd36a, size: 0.09, rise: 0.5, seed: 61, intensity: demo });
        }
        const ms = lerp(0.85, 0.95, range(t, 65.5, 81.0));
        use(mushu, -5.3, 9.9, -1.95, ms);
        mushu.idle(t, 0.8);
        const practice = smooth(range(t, 66.8, 67.6));
        pose.staffForward(mushu, practice * (1 - demo));
        mushu.lookYaw(0.35 * demo, 0);
        const success = smooth(range(t, 77.6, 78.4));
        pose.cast(mushu, success * 0.7);
        mushu.expression(success > 0.5 ? 'happy' : 'determined', 1);
        mushu.updateCloth(t, {});
        const orb = worldOf(mushu.staff.userData.orb, V3());
        sparkles(starPool, t, orb, { count: Math.round(10 + 30 * practice + 30 * success), radius: 0.25 + 0.35 * success, color: 0x8fd6ff, size: 0.08, rise: 0.4, seed: 11 });
        // libros flotando
        books.forEach((b, i) => {
          const fl = smooth(range(t, 68.0 + i * 0.4, 69.2 + i * 0.4));
          b.visible = true;
          const a = t * (0.9 + success * 0.6) + (i * Math.PI * 2) / 3;
          const st = SPOTS.stump;
          const rx = -5.2 + Math.cos(a) * 0.62, rz = 9.95 + Math.sin(a) * 0.62;
          const sx = st.x - 0.15, sz = st.z - 0.12;
          b.position.set(lerp(sx, rx, fl), lerp(0.66 + i * 0.09, 1.85 + Math.sin(t * 2 + i) * 0.12 + success * 0.2, fl), lerp(sz, rz, fl));
          b.rotation.set(Math.sin(t * 1.3 + i) * 0.3 * fl, a * fl, Math.sin(t * 1.7 + i) * 0.2 * fl);
          if (fl > 0.2) sparkles(glowPool, t, b.position, { count: 4, radius: 0.2, color: 0x9fe0ff, size: 0.18, rise: 0.2, seed: 20 + i, intensity: 0.5 });
        });
        camK(lt, [
          [0, [-3.1, 2.2, 14.6], [-5.9, 1.0, 9.6], 32],
          [8, [-3.4, 2.05, 14.1], [-5.95, 1.05, 9.65], 31],
          [15.5, [-3.8, 1.85, 13.4], [-6.0, 1.1, 9.7], 30],
        ], 0, t);
        world.setShadowFocus(-6, 9.5, 6);
      },
    },
    // 9 · La magia extraordinaria de Mushu
    {
      t0: 81.0, t1: 96, run(lt, t) {
        world.setMood('day');
        world.basket.visible = false;
        const M = V3(-5.3, 0, 9.9);
        const E = 82.5; // estallido
        use(jack, -7.35, 10.7, 1.2);
        jack.idle(t, 0.6);
        const shield = smooth(range(t, E, E + 0.4)) * (1 - smooth(range(t, 86.6, 87.6)));
        pose.shieldEyes(jack, shield);
        jack.J.hips.position.y -= 0.05 * shield;
        const amazed = smooth(range(t, E, E + 0.3)) * (1 - smooth(range(t, 89.2, 90.4)));
        jack.expression(amazed > 0.4 ? 'surprised' : 'soft', amazed > 0.4 ? amazed : 1);
        // se queda pensativo: inclina la cabeza mirando a Mushu
        const think = smooth(range(t, 89.6, 90.8));
        jack.J.head.rotation.z += 0.12 * think;
        jack.J.head.rotation.x += 0.06 * think;
        const wind = smooth(range(t, E, E + 0.5)) * (1 - smooth(range(t, 87.0, 89.0)));
        jack.updateCloth(t, { lift: 0.9 * wind + 0.05, wind: 0.25 + 1.2 * wind, side: 0.2 * wind });
        exclaimAt(t, E + 0.25, worldOf(jack.J.head, V3()).add(V3(0, 1.15, 0)), 1.4);
        use(mushu, M.x, M.z, -1.9, 0.95);
        mushu.idle(t, 0.8);
        const castK = smooth(range(t, 81.2, 82.1)) * (1 - smooth(range(t, 89.0, 89.8)));
        pose.cast(mushu, castK);
        const lift = smooth(range(t, E, E + 1.0)) * (1 - smooth(range(t, 88.0, 89.5)));
        mushu.root.position.y += lift * 0.35 + Math.sin(t * 3) * 0.04 * lift;
        const after = smooth(range(t, 89.8, 90.6));
        mushu.lookYaw(-0.5 * after, 0.1 * after);
        mushu.expression(after > 0.5 ? 'happy' : 'determined', 1);
        mushu.closeEyes(0.6 * lift);
        mushu.updateCloth(t, { lift: lift, wind: 0.3 + lift });
        // runas, columna y anillos
        const runeK = smooth(range(t, 81.4, 82.4)) * (1 - smooth(range(t, 89.0, 90.2)));
        if (runeK > 0) {
          rune.visible = true;
          rune.position.set(M.x, 0.03, M.z);
          rune.scale.setScalar(1.6 * easeOutBack(range(t, 81.4, 82.4)));
          rune.rotation.y = t * 0.6;
          rune.userData.inner.rotation.y = -t * 1.4;
          rune.userData.mat.opacity = runeK;
        }
        const colK = smooth(range(t, E, E + 0.5)) * (1 - smooth(range(t, 88.6, 90.0)));
        if (colK > 0) {
          column.visible = true;
          column.position.set(M.x, 5.0, M.z);
          column.scale.set(0.85 + 0.15 * Math.sin(t * 9), 10, 0.85 + 0.15 * Math.sin(t * 9));
          column.userData.mat.uniforms.uTime.value = t;
          column.userData.mat.uniforms.uAlpha.value = colK * 0.9;
        }
        rings.forEach((r, i) => {
          const r0 = E + i * 0.65;
          const k = range(t, r0, r0 + 1.6);
          if (k <= 0 || k >= 1) return;
          r.visible = true;
          r.position.set(M.x, 0.06 + i * 0.4, M.z);
          r.scale.setScalar(0.5 + easeOut(k) * 7);
          r.material.opacity = 1 - k;
        });
        const orb = worldOf(mushu.staff.userData.orb, V3());
        sparkles(starPool, t, orb, { count: 30, radius: 0.35, color: 0x8fd6ff, size: 0.1, rise: 0.4, seed: 11 });
        if (colK > 0) sparkles(starPool, t, V3(M.x, 1.2, M.z), { count: 90, radius: 1.6, color: 0x9fe0ff, size: 0.16, rise: 5, seed: 31, intensity: colK, swirl: 2 });
        if (after > 0) sparkles(glowPool, t, V3(M.x, 0.9, M.z), { count: 18, radius: 1.0, color: 0x9fe0ff, size: 0.2, rise: 1.2, seed: 33, intensity: 0.6 * after });
        burst(starPool, t, E, V3(M.x, 1.0, M.z), { count: 120, speed: 7, life: 1.6, color: 0xc8f0ff, size: 0.18, gravity: -1, seed: 7 });
        orbGlow.visible = true;
        orbGlow.position.copy(orb);
        orbGlow.material.opacity = 0.5 + 0.5 * colK;
        orbGlow.scale.setScalar(1.5 + 4 * colK);
        const sh = 0.05 * pulse(t, E, E + 1.4, 0.05, 0.8);
        camK(lt, [
          [0, [-3.5, 1.35, 15.6], [-5.9, 1.2, 9.9], 34],
          [1.5, [-3.6, 1.3, 15.4], [-5.9, 1.4, 9.9], 34],
          [3.0, [-3.8, 1.2, 15.8], [-5.8, 3.2, 9.9], 38],
          [7.0, [-3.9, 1.25, 15.2], [-5.9, 2.4, 9.9], 36],
          [9.0, [-4.4, 1.45, 14.6], [-6.1, 1.3, 10.1], 34],
          [15, [-5.0, 1.55, 13.6], [-6.4, 1.1, 10.3], 30],
        ], sh, t);
        world.setShadowFocus(-6, 10, 7);
      },
    },
    // 10 · Un día, Mushu y Gajeel salen solos
    {
      t0: 86, t1: 93, run(lt, t) {
        world.setMood('forest');
        world.basket.visible = false;
        kittensWalk(t, 86, 94.6);
        const mid = midKittens();
        const ahead = pathAhead(mid, 4.6);
        const sideK = lerp(1.4, 0.6, smooth(range(lt, 0, 7)));
        cam([ahead.x + ahead.sx * sideK, lerp(2.6, 1.9, smooth(range(lt, 0, 7))), ahead.z + ahead.sz * sideK], [mid.x, 0.65, mid.z], 34, 0, t);
        world.setShadowFocus(mid.x, mid.z, 10);
        butterflies(t, mid);
      },
    },
    // 11 · Los perros de Hades
    {
      t0: 93, t1: 103, run(lt, t) {
        const dk = smooth(range(t, 93.2, 96.5));
        world.setMood('forest', 'danger', dk);
        world.basket.visible = false;
        if (t < 99.2) {
          kittensWalk(t, 86, 94.6);
          const scared = smooth(range(t, 95.4, 96.4));
          for (const [ch, s] of [[mushu, 1], [gajeel, -1]]) {
            pose.cower(ch, scared * 0.7);
            ch.lookYaw(Math.sin(t * 2.2 + s) * 0.6 * scared, -0.1 * scared);
            ch.expression(scared > 0.3 ? 'surprised' : 'happy', 1);
          }
          if (t > 98.0) for (const ch of [mushu, gajeel]) ch.root.rotation.y = angLerp(ch.root.rotation.y, Math.PI * 0.82, smooth(range(t, 98.2, 98.9)));
        } else {
          // huyen hacia el sur
          kittensFlee(t, 99.2, 103.6);
        }
        // ojos rojos en los arbustos
        redEyes.forEach((g, i) => {
          const on = smooth(range(t, 94.9 + i * 0.22, 95.4 + i * 0.22)) * (1 - smooth(range(t, 97.8, 98.6)));
          if (on <= 0) return;
          g.visible = true;
          const bl = (Math.sin(t * 3 + i * 1.7) > 0.97) ? 0.1 : 1;
          g.scale.set(1, on * bl, 1);
        });
        // aparecen entre humo oscuro
        soldiers.forEach((s, i) => {
          const app = smooth(range(t, 97.1 + i * 0.18, 98.3 + i * 0.18));
          const sp = soldierSpawn[i];
          if (t > 96.4) smoke(smokePool, t, V3(sp[0], 0.1, sp[1]), { count: 14, radius: 0.6, color: 0x4a1f55, size: 1.1, rise: 1.6, alpha: 0.6 * (1 - smooth(range(t, 98.8, 100))), seed: 50 + i });
          if (app <= 0) return;
          const target = [mushu.root.position.x, mushu.root.position.z];
          if (t < 99.6) {
            use(s, sp[0], sp[1], yawTo(target[0] - sp[0], target[1] - sp[1]));
            s.root.position.y = -0.5 * (1 - app);
            s.setOpacity(app);
            s.idle(t, 1); s.expression('angry', 1);
            s.J.armR.rotation.x -= 0.6;
            s.updateCloth(t, { lift: 0.1, wind: 0.4 });
          } else {
            const hp = soldierHalt[i];
            use(s, 0, 0, 0);
            const mv = travel(s, [sp, [lerp(sp[0], hp[0], 0.45), lerp(sp[1], hp[1], 0.45)], [hp[0] - 1.2, hp[1] + 1.4]], t, 99.6 + i * 0.12, 105.2, { ease: (k) => k, stride: 0.6 });
            s.idle(t, 0.5); s.walk(mv.phase, mv.amt, 1); s.expression('angry', 1);
            s.J.armR.rotation.x -= 0.8;
            s.updateCloth(t, { lift: 0.5 * mv.amt, wind: 0.4 });
          }
        });
        if (t < 99.2) {
          camK(t - 93, [
            [0, [21.2, 2.5, -15.6], [25.6, 0.9, -25.4], 34],
            [6.2, [21.7, 2.0, -16.5], [25.9, 1.0, -26.2], 33],
          ], 0, t);
        } else {
          const mid = midKittens();
          camK(t - 99.2, [
            [0, [19.0, 1.5, -14.0], [mid.x + 1.2, 0.9, mid.z - 2.0], 34],
            [3.8, [18.6, 1.6, -13.4], [mid.x + 1.0, 0.9, mid.z - 1.6], 34],
          ], 0, t);
        }
        world.setShadowFocus(24, -21, 12);
        darkMist(t, dk);
      },
    },
    // 12 · Jack se interpone
    {
      t0: 103, t1: 113, run(lt, t) {
        world.setMood('danger');
        world.basket.visible = false;
        kittensFlee(t, 99.2, 103.6);
        const cower = smooth(range(t, 103.6, 104.3));
        for (const ch of [mushu, gajeel]) { pose.cower(ch, cower * 0.8); ch.expression('surprised', 1); }
        // salto de Jack
        const jk = range(t, 103.15, 104.05);
        const J0 = [17.4, -12.9], J1 = JACK_FIGHT;
        const jx = lerp(J0[0], J1[0], easeOut(jk)), jz = lerp(J0[1], J1[1], easeOut(jk));
        const faceSoldiers = yawTo(23.9 - J1[0], -21.6 - J1[1]);
        use(jack, jx, jz, faceSoldiers);
        jack.root.position.y = Math.sin(jk * Math.PI) * 2.0;
        jack.idle(t, 0.6);
        if (jk < 1) pose.jump(jack, Math.sin(jk * Math.PI));
        const land = pulse(t, 104.05, 104.5, 0.05, 0.3);
        jack.J.hips.position.y -= 0.12 * land;
        jack.setSword(t > 104.45);
        const g = smooth(range(t, 104.5, 104.9));
        pose.guard(jack, g);
        // combate
        const strikes = [106.1, 107.4, 108.8];
        let sl = 0;
        for (const s0 of strikes) {
          const st = strike(t, s0);
          if (st.w > 0) { pose.slash(jack, st.p, st.w); sl = Math.max(sl, st.w); }
        }
        const tired = smooth(range(t, 109.4, 110.5));
        jack.J.hips.position.y -= Math.abs(Math.sin(t * 3.2)) * 0.035 * tired;
        jack.J.torso.rotation.x += 0.12 * tired;
        jack.expression(tired > 0.5 ? 'pain' : 'determined', 1);
        if (tired > 0.5) jack.mouth.userData.open.visible = Math.sin(t * 6.4) > 0;
        jack.updateCloth(t, { lift: jk < 1 ? 0.9 : 0.3 + 0.4 * sl, wind: 0.5 + 0.5 * sl });
        if (t > 104.0) burst(smokePool, t, 104.05, V3(J1[0], 0.15, J1[1]), { count: 26, speed: 3, life: 0.9, color: 0x8a7060, size: 0.9, gravity: 0.3, seed: 3, up: 0.6, flat: true });
        if (t > 104.4 && t < 105.2) {
          swordGlint.visible = true;
          const tip = worldOf(jack.drawnSword, V3());
          swordGlint.position.copy(tip).add(V3(0, 0.45, 0));
          const k = pulse(t, 104.45, 105.1, 0.1, 0.4);
          swordGlint.scale.setScalar(0.4 + 1.6 * k);
          swordGlint.material.opacity = k;
        }
        for (const s0 of strikes) burst(starPool, t, s0, V3(J1[0] + 0.7, 1.0, J1[1] - 0.8), { count: 26, speed: 3.5, life: 0.5, color: 0xfff1b0, size: 0.11, gravity: -4, seed: Math.floor(s0 * 7) });
        // soldados
        soldiers.forEach((s, i) => {
          const sp = soldierSpawn[i], hp = soldierHalt[i], su = surround[i];
          use(s, 0, 0, 0);
          let mv;
          if (t < 105.2) mv = travel(s, [sp, [lerp(sp[0], hp[0], 0.45), lerp(sp[1], hp[1], 0.45)], [hp[0] - 1.2, hp[1] + 1.4]], t, 99.6 + i * 0.12, 105.2, { ease: (k) => k, stride: 0.6 });
          else mv = { amt: 0, phase: 0, x: hp[0] - 1.2, z: hp[1] + 1.4 };
          // frenan al ver a Jack
          if (t > 104.0) {
            const back = smooth(range(t, 104.0, 104.8));
            const bx = lerp(mv.x, hp[0], back), bz = lerp(mv.z, hp[1], back);
            s.root.position.set(bx, 0, bz);
            mv.amt *= 1 - back;
          }
          let x = s.root.position.x, z = s.root.position.z;
          // cargas y retrocesos
          const charge = i === 1 ? 105.6 : i === 2 ? 106.9 : i === 3 ? 108.3 : i === 4 ? 108.4 : 999;
          const hitT = i === 1 ? 106.1 : i === 2 ? 107.4 : (i === 3 || i === 4) ? 108.8 : 999;
          if (t > charge) {
            const ck = smooth(range(t, charge, hitT));
            const fx = lerp(hp[0], J1[0] + (hp[0] - J1[0]) * 0.45, ck), fz = lerp(hp[1], J1[1] + (hp[1] - J1[1]) * 0.45, ck);
            x = fx; z = fz;
            mv.amt = t < hitT ? 1 : 0;
            mv.phase = t * 14;
          }
          let knocked = 0;
          if (t > hitT) {
            const kk = range(t, hitT, hitT + 0.7);
            knocked = 1 - smooth(range(t, hitT + 0.9, hitT + 1.6));
            const dir = V3(hp[0] - J1[0], 0, hp[1] - J1[1]).normalize();
            const dist = easeOut(kk) * 1.9;
            x = J1[0] + (hp[0] - J1[0]) * 0.45 + dir.x * dist;
            z = J1[1] + (hp[1] - J1[1]) * 0.45 + dir.z * dist;
            s.root.position.y = Math.sin(Math.min(kk, 1) * Math.PI) * 0.5;
          }
          // rodean a Jack
          const sur = smooth(range(t, 109.4 + i * 0.15, 111.6 + i * 0.1));
          if (sur > 0) {
            x = lerp(x, su[0], sur); z = lerp(z, su[1], sur);
            if (sur < 1) { mv.amt = Math.max(mv.amt, 0.7); mv.phase = t * 9; }
          }
          s.root.position.x = x; s.root.position.z = z;
          s.root.rotation.y = yawTo(J1[0] - x, J1[1] - z);
          s.idle(t, 1);
          if (mv.amt > 0) s.walk(mv.phase, mv.amt, 1);
          if (knocked > 0) pose.hitBack(s, knocked);
          else if (t > charge && t < hitT + 0.1) { const st = strike(t, hitT); pose.slash(s, st.p, Math.max(st.w, 0.6)); }
          else { s.J.armR.rotation.x -= 0.7; }
          s.expression('angry', 1);
          s.updateCloth(t, { lift: 0.3 + 0.4 * mv.amt, wind: 0.5 });
        });
        const shake = 0.06 * Math.max(...strikes.map((s0) => pulse(t, s0, s0 + 0.35, 0.03, 0.3)), pulse(t, 104.05, 104.4, 0.02, 0.3));
        if (t < 105.8) {
          const lk = smooth(range(t, 103.0, 104.4));
          const jy = jack.root.position.y;
          cam([lerp(25.9, 25.5, lk), lerp(2.7, 2.5, lk), lerp(-13.4, -14.0, lk)], [lerp(19.8, 21.6, lk), 1.0 + jy * 0.7, lerp(-15.4, -18.6, lk)], 38, shake, t);
        } else if (t < 109.5) {
          camK(t - 105.8, [[0, [25.4, 2.8, -14.2], [22.1, 1.0, -19.2], 36], [3.7, [25.1, 2.5, -14.6], [22.1, 1.0, -19.3], 34]], shake, t);
        } else {
          camK(t - 109.5, [[0, [25.2, 3.8, -13.6], [22.0, 0.8, -19.4], 36], [3.5, [24.6, 3.0, -14.6], [22.0, 0.9, -19.4], 34]], shake, t);
        }
        world.setShadowFocus(22, -19, 9);
        darkMist(t, 1);
      },
    },
    // 13 · La caída de Jack
    {
      t0: 113, t1: 120.6, run(lt, t) {
        const gk = smooth(range(t, 115.5, 119.5));
        world.setMood('danger', 'grey', gk);
        world.basket.visible = false;
        const J1 = JACK_FIGHT;
        // Jack
        const fall = smooth(range(t, 117.0, 117.9));
        const turnK = smooth(range(t, 114.5, 115.7));
        use(jack, J1[0], J1[1], angLerp(FACE_SOLDIERS, FACE_KITTENS, turnK));
        jack.idle(t, 0.4 * (1 - fall));
        const hit = pulse(t, 113.85, 114.5, 0.08, 0.4);
        const kneelK = smooth(range(t, 114.3, 115.0));
        jack.setSword(t < 114.0);
        if (t < 114.0) pose.guard(jack, 1);
        pose.hitBack(jack, hit);
        pose.kneel(jack, kneelK);
        jack.J.torso.rotation.x += 0.2 * kneelK;
        jack.J.armR.rotation.x -= 0.3 * kneelK;
        const look = smooth(range(t, 115.5, 116.3)) * (1 - fall);
        jack.J.head.rotation.x -= 0.25 * look;
        jack.expression(look > 0.2 ? 'soft' : 'pain', 1);
        if (t > 116.2) jack.closeEyes(0.4 + 0.6 * smooth(range(t, 116.6, 117.6)));
        if (fall > 0) {
          jack.root.rotation.z = -1.45 * fall;
          jack.root.rotation.y = angLerp(jack.root.rotation.y, LIE_YAW, fall);
          jack.root.position.y = 0.33 * fall - 0.2 * kneelK * (1 - fall);
          jack.J.armL.rotation.z += 0.5 * fall;
        }
        jack.updateCloth(t, { lift: 0.4 * (1 - fall), wind: 0.3 });
        if (t > 114.0) {
          droppedSword.visible = true;
          const dk = smooth(range(t, 114.0, 114.6));
          droppedSword.position.set(J1[0] + 0.55, lerp(0.9, 0.05, dk), J1[1] - 0.2);
          droppedSword.rotation.set(Math.PI / 2 * dk, 0.6, 1.2 * dk);
        }
        // soldados: el capitán golpea, luego todos se desvanecen en el humo
        soldiers.forEach((s, i) => {
          const su = surround[i];
          use(s, su[0], su[1], yawTo(J1[0] - su[0], J1[1] - su[1]));
          s.idle(t * (1 - 0.6 * gk), 1);
          if (i === 0) {
            const raise = smooth(range(t, 113.0, 113.55));
            const down = smooth(range(t, 113.6, 113.85));
            pose.slash(s, down, raise);
            s.root.position.x = lerp(su[0], lerp(su[0], J1[0], 0.3), raise);
            s.root.position.z = lerp(su[1], lerp(su[1], J1[1], 0.3), raise);
          } else s.J.armR.rotation.x -= 0.7;
          s.expression('angry', 1);
          const fade = smooth(range(t, 117.8 + i * 0.15, 119.0 + i * 0.15));
          s.setOpacity(1 - fade);
          if (fade >= 1) s.root.visible = false;
          if (t > 117.4) smoke(smokePool, t, V3(s.root.position.x, 0.1, s.root.position.z), { count: 12, radius: 0.5, color: 0x3a1a48, size: 1.1, rise: 1.8, alpha: 0.6 * (1 - smooth(range(t, 119.4, 120.3))), seed: 70 + i });
          s.updateCloth(t, { lift: 0.2, wind: 0.4 });
        });
        // gatitos
        for (const [ch, route] of [[mushu, [[20.6, -16.9], [20.5, -19.3], KIT_M]], [gajeel, [[19.9, -17.6], [20.1, -18.9], KIT_G]]]) {
          use(ch, 0, 0, 0);
          const mv = travel(ch, route, t, 117.9, 119.7, { stride: 0.42, faceEnd: LIE_YAW });
          if (t < 117.9) ch.root.rotation.y = yawTo(J1[0] - route[0][0], J1[1] - route[0][1]);
          ch.idle(t, 1);
          stepAnim(ch, mv, 0.8);
          ch.expression(t > 116.2 ? 'crying' : 'surprised', 1);
          if (t < 117.9) pose.cower(ch, 0.8 * (1 - smooth(range(t, 117.5, 117.9))));
          ch.updateCloth(t, { lift: 0.4 * mv.amt, wind: 0.3 });
        }
        // alma de Jack
        const sk = range(t, 117.6, 120.4);
        if (sk > 0) {
          soul.visible = true;
          soul.position.set(J1[0] + Math.sin(sk * 6) * 0.15, 0.6 + easeIn(sk) * 0.6 + sk * 3.2, J1[1]);
          const a = smooth(range(t, 117.6, 118.2)) * (1 - smooth(range(t, 119.6, 120.4)));
          soul.material.opacity = a;
          soulCore.material.opacity = a;
          soul.scale.setScalar(1.2 + Math.sin(t * 7) * 0.1);
          sparkles(starPool, t, soul.position, { count: 22, radius: 0.35, color: 0xffe08a, size: 0.09, rise: -0.8, seed: 90, intensity: a });
        }
        if (t < 114.4) {
          camK(t - 113, [[0, [24.6, 1.4, -16.4], [22.6, 1.15, -19.6], 34], [1.4, [24.4, 1.3, -16.7], [22.5, 1.1, -19.5], 33]], 0.05 * pulse(t, 113.85, 114.3, 0.02, 0.3), t);
        } else if (t < 116.9) {
          camK(t - 114.4, [[0, [21.4, 1.45, -15.9], [21.95, 1.0, -18.85], 36], [2.5, [21.5, 1.35, -16.25], [21.95, 1.0, -18.85], 33]], 0, t);
        } else {
          camK(t - 116.9, [[0, [19.6, 5.2, -13.2], [21.9, 0.6, -18.8], 34], [3.7, [19.1, 7.2, -12.2], [21.9, 1.2, -18.8], 36]], 0, t);
        }
        world.setShadowFocus(21.8, -18.6, 8);
        darkMist(t, 1 - gk);
      },
    },
    // 14 · Lloran junto a Jack
    {
      t0: 120.6, t1: 129.5, run(lt, t) {
        world.setMood('grey');
        world.basket.visible = false;
        lyingJack(t);
        crying(t, 1);
        rain.mesh.visible = true;
        rain.update(t, V3(21.8, 0, -18.6), 1);
        camK(lt, [[0, [24.9, 2.3, -15.2], [22.4, 0.5, -19.4], 34], [8.9, [24.3, 1.9, -16.0], [22.4, 0.55, -19.5], 31]], 0, t);
        world.setShadowFocus(21.8, -18.6, 6);
      },
    },
    // 15 · Aparece Castiel
    {
      t0: 129.5, t1: 147, run(lt, t) {
        const mk = smooth(range(t, 129.8, 132.2));
        world.setMood('grey', 'magic', mk);
        world.basket.visible = false;
        lyingJack(t);
        const stopCry = smooth(range(t, 130.6, 131.6));
        const rainK = 1 - smooth(range(t, 130.0, 132.5));
        if (rainK > 0) { rain.mesh.visible = true; rain.update(t, V3(21.8, 0, -18.6), rainK); }
        const C = CAST_SPOT;
        // columna de luz que baja del cielo
        const down = smooth(range(t, 129.6, 130.7));
        const colA = down * (1 - smooth(range(t, 132.0, 133.4)));
        if (colA > 0) {
          column.visible = true;
          const h = 16 * down;
          column.position.set(C[0], 16 - h / 2, C[1]);
          column.scale.set(0.9, h, 0.9);
          column.userData.mat.uniforms.uTime.value = t;
          column.userData.mat.uniforms.uAlpha.value = colA;
        }
        const rk = smooth(range(t, 130.3, 131.2)) * (1 - smooth(range(t, 133.0, 134.4)));
        if (rk > 0) {
          rune.visible = true;
          rune.position.set(C[0], 0.04, C[1]);
          rune.scale.setScalar(1.3 * easeOutBack(range(t, 130.3, 131.2)));
          rune.rotation.y = t * 0.5; rune.userData.inner.rotation.y = -t;
          rune.userData.mat.opacity = rk;
        }
        burst(starPool, t, 131.1, V3(C[0], 1.0, C[1]), { count: 110, speed: 5, life: 1.6, color: 0xbfe8ff, size: 0.16, gravity: -0.5, seed: 17 });
        // Castiel
        const app = smooth(range(t, 130.9, 132.3));
        if (app > 0) {
          use(castiel, C[0], C[1], yawTo(21.6 - C[0], -19.4 - C[1]));
          castiel.root.position.y = 1.3 * (1 - easeOut(range(t, 130.9, 132.6)));
          castiel.setOpacity(app);
          castiel.idle(t, 1);
          const talking = pulse(t, 133.4, 144.4, 0.5, 0.5);
          pose.talk(castiel, t, talking);
          pose.staffForward(castiel, 0.25);
          castiel.J.head.rotation.x += 0.18;
          const turnK = smooth(range(t, 143.9, 144.7));
          castiel.root.rotation.y = angLerp(castiel.root.rotation.y, yawTo(PORTAL.x - C[0], PORTAL.z - C[1]), turnK);
          castiel.J.head.rotation.y += 0.5 * turnK;
          const raise = smooth(range(t, 144.3, 145.1));
          pose.cast(castiel, raise);
          castiel.expression('soft', 1);
          castiel.updateCloth(t, { lift: 0.25 * (1 - app) + 0.05, wind: 0.3 });
          const orb = worldOf(castiel.staff.userData.orb, V3());
          sparkles(starPool, t, orb, { count: 26, radius: 0.35, color: 0x8fd6ff, size: 0.1, rise: 0.5, seed: 13, intensity: app });
          if (t < 132.6) sparkles(starPool, t, V3(C[0], 1.0, C[1]), { count: 60, radius: 1.0, color: 0xbfe8ff, size: 0.12, rise: 2.5, seed: 18, intensity: 1 - range(t, 131.8, 132.6) });
        }
        // los gatitos dejan de llorar y le miran
        crying(t, 1 - stopCry, stopCry);
        const wipe = pulse(t, 140.9, 142.7, 0.3, 0.4);
        const stand = smooth(range(t, 142.4, 143.2));
        for (const ch of [mushu, gajeel]) {
          pose.lookUp(ch, stopCry * (1 - 0.5 * stand));
          pose.wipeTears(ch, t, wipe);
          pose.determined(ch, stand);
          if (stand > 0.5) ch.expression('determined', 1);
          else if (stopCry > 0.5) ch.expression('sad', 1);
        }
        // portal
        const pk = smooth(range(t, 144.8, 146.8));
        if (pk > 0) {
          portal.visible = true;
          portal.position.copy(PORTAL);
          portal.lookAt(PORTAL_FACE);
          portal.scale.setScalar(1.55 * easeOutBack(range(t, 144.8, 146.4)));
          portal.userData.mat.uniforms.uTime.value = t;
          portal.userData.mat.uniforms.uOpen.value = 0.2 + 0.8 * pk;
          sparkles(starPool, t, PORTAL, { count: 50, radius: 1.6, color: 0xc8a0ff, size: 0.12, rise: 0.2, seed: 41, swirl: 2.5, intensity: pk });
        }
        if (t < 133.3) {
          camK(t - 129.5, [[0, [19.8, 1.4, -15.6], [23.6, 1.6, -21.0], 36], [3.8, [20.0, 1.3, -15.9], [23.8, 1.95, -21.4], 36]], 0, t);
        } else if (t < 140.7) {
          camK(t - 133.3, [[0, [20.6, 1.65, -18.1], [24.5, 1.55, -22.1], 26], [7.4, [20.9, 1.6, -18.5], [24.5, 1.55, -22.1], 24]], 0, t);
        } else if (t < 144.1) {
          camK(t - 140.7, [[0, [22.1, 1.5, -22.7], [21.5, 0.8, -19.5], 36], [3.4, [22.05, 1.4, -22.45], [21.5, 0.8, -19.5], 34]], 0, t);
        } else {
          camK(t - 144.1, [[0, [22.6, 2.3, -15.2], [24.8, 1.5, -23.4], 34], [2.9, [22.4, 2.5, -14.8], [24.8, 1.6, -23.6], 34]], 0, t);
        }
        world.setShadowFocus(22.2, -19.6, 7);
      },
    },
    // 16 · Rumbo al inframundo
    {
      t0: 147, t1: 160, run(lt, t) {
        world.setMood('twilight');
        world.basket.visible = false;
        lyingJack(t);
        portal.visible = true;
        portal.position.copy(PORTAL);
        portal.lookAt(PORTAL_FACE);
        portal.scale.setScalar(1.55 + Math.sin(t * 2) * 0.03);
        portal.userData.mat.uniforms.uTime.value = t;
        portal.userData.mat.uniforms.uOpen.value = 1;
        sparkles(starPool, t, PORTAL, { count: 60, radius: 1.7, color: 0xc8a0ff, size: 0.12, rise: 0.2, seed: 41, swirl: 2.5 });
        const C = CAST_SPOT;
        const into = [PORTAL.x + 0.2, PORTAL.z - 0.34];
        const front = [PORTAL.x - 0.56, PORTAL.z + 0.95];
        // Castiel
        {
          use(castiel, 0, 0, 0);
          const mv = travel(castiel, [C, front, into], t, 147.6, 155.2, { ease: (k) => k, stride: 0.6 });
          castiel.idle(t, 0.6); stepAnim(castiel, mv);
          castiel.expression('soft', 1);
          const fade = smooth(range(t, 154.5, 155.3));
          castiel.setOpacity(1 - fade);
          if (fade >= 1) castiel.root.visible = false;
          castiel.updateCloth(t, { lift: 0.2 * mv.amt, wind: 0.4 });
        }
        for (const [ch, from, off, d0] of [[mushu, KIT_M, -0.45, 148.2], [gajeel, KIT_G, 0.45, 148.5]]) {
          use(ch, 0, 0, 0);
          const mv = travel(ch, [from, [front[0] - 0.4 + off, front[1] + 1.0 + off * 0.5], [into[0] + off * 0.3, into[1]]], t, d0, 155.6, { ease: (k) => k, stride: 0.42 });
          ch.idle(t, 0.8); stepAnim(ch, mv);
          ch.expression('determined', 1);
          const fade = smooth(range(t, 154.8, 155.6));
          ch.setOpacity(1 - fade);
          if (fade >= 1) ch.root.visible = false;
          ch.updateCloth(t, { lift: 0.3 * mv.amt, wind: 0.4 });
        }
        burst(starPool, t, 155.3, PORTAL, { count: 120, speed: 6, life: 1.4, color: 0xd8c0ff, size: 0.16, gravity: 0, seed: 23 });
        camK(lt, [[0, [20.4, 2.4, -14.6], [25.0, 1.5, -23.8], 34], [13, [19.6, 4.6, -12.4], [25.2, 2.3, -24.2], 36]], 0, t);
        world.setShadowFocus(22.2, -20.5, 8);
      },
    },
  ];

  // ---------------- piezas de escena reutilizadas ----------------
  function placeBabies(t) {
    const B = world.basket.position;
    const seats = world.babySeats;
    for (const [b, s, i] of [[babyM, seats[0], 0], [babyG, seats[1], 1]]) {
      b.root.visible = true;
      b.place(B.x + s.x, B.z + s.z, Math.PI + (i ? -0.15 : 0.15), B.y + s.y);
      b.idle(t);
    }
  }

  function fireflies(t) {
    for (let i = 0; i < 26; i++) {
      const h1 = hash(i * 3.3), h2 = hash(i * 7.1), h3 = hash(i * 1.9);
      const x = -6 + h1 * 16 + Math.sin(t * 0.7 + i) * 0.6;
      const z = 2 + h2 * 12 + Math.cos(t * 0.6 + i * 2) * 0.6;
      const y = 0.5 + h3 * 1.6 + Math.sin(t * 1.3 + i) * 0.25;
      const a = 0.5 + 0.5 * Math.sin(t * 3 + i * 5);
      glowPool.add(x, y, z, 0.22, new THREE.Color(0xffe27a), a * 0.9);
    }
  }

  function butterflies(t, mid) {
    for (let i = 0; i < 5; i++) {
      const a = t * (0.8 + hash(i) * 0.6) + i * 2;
      const x = mid.x + Math.cos(a) * (1.5 + hash(i + 3)) + 0.5;
      const z = mid.z + Math.sin(a * 1.3) * (1.2 + hash(i + 5)) - 0.6;
      const y = 1.0 + Math.sin(t * 4 + i) * 0.3 + hash(i + 9) * 0.6;
      glowPool.add(x, y, z, 0.2, new THREE.Color([0xfff0a0, 0xa0e0ff, 0xffb0e0][i % 3]), 0.9);
    }
  }

  function darkMist(t, k) {
    if (k <= 0.01) return;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + t * 0.05;
      const r = 10 + hash(i) * 3;
      smokePool.add(SPOTS.clearing.x + Math.cos(a) * r, 0.3 + hash(i + 4) * 0.6, SPOTS.clearing.z + Math.sin(a) * r, 3.5, new THREE.Color(0x2a0f2e), 0.2 * k);
    }
  }

  // Punto del camino del bosque por delante de los gatitos (para la cámara)
  function pathAhead(mid, dist) {
    let best = 0, bd = 1e9;
    for (let i = 0; i <= 200; i++) {
      const p = forestCurve.getPointAt(i / 200);
      const d = Math.hypot(p.x - mid.x, p.z - mid.z);
      if (d < bd) { bd = d; best = i / 200; }
    }
    const L = forestCurve.getLength();
    const u = clamp(best + dist / L, 0, 1);
    const p = forestCurve.getPointAt(u);
    const tan = forestCurve.getTangentAt(u);
    return { x: p.x, z: p.z, sx: -tan.z, sz: tan.x };
  }

  function kittensWalk(t, t0, t1) {
    for (const [ch, off, d] of [[gajeel, -0.45, 0.0], [mushu, 0.5, 0.25]]) {
      use(ch, 0, 0, 0);
      const pts = forestRoute.map(([x, z], i) => {
        const n = forestRoute[Math.min(i + 1, forestRoute.length - 1)], p = forestRoute[Math.max(i - 1, 0)];
        const dx = n[0] - p[0], dz = n[1] - p[1], l = Math.hypot(dx, dz) || 1;
        return [x - (dz / l) * off, z + (dx / l) * off];
      });
      const mv = travel(ch, pts, t, t0 + d, t1, { ease: (k) => smooth(k * 0.5 + 0.5) * 2 - 1, stride: 0.42 });
      ch.idle(t, 0.8); stepAnim(ch, mv);
      ch.expression('happy', 1);
      ch.updateCloth(t, { lift: 0.25 * mv.amt, wind: 0.3 });
      if (ch === gajeel) {
        const sw = pulse(t, 88.5, 89.6, 0.3, 0.5) + pulse(t, 90.8, 91.9, 0.3, 0.5);
        if (sw > 0) pose.slash(gajeel, smooth(sw), sw);
      } else {
        pose.staffForward(mushu, 0.3);
        sparkles(starPool, t, worldOf(mushu.staff.userData.orb, V3()), { count: 14, radius: 0.25, color: 0x8fd6ff, size: 0.08, rise: 0.4, seed: 5 });
      }
    }
  }

  function kittensFlee(t, t0, t1) {
    for (const [ch, from, to, d] of [[mushu, null, [20.6, -16.9], 0], [gajeel, null, [19.9, -17.6], 0.12]]) {
      use(ch, 0, 0, 0);
      const startT = t0 + d;
      // posición donde se pararon
      const pts0 = forestRoute.map((p) => p);
      const end = along(pts0, 1);
      const off = ch === gajeel ? -0.45 : 0.5;
      const sx = end.x + (ch === gajeel ? -0.3 : 0.4), sz = end.z + (ch === gajeel ? 0.3 : 0.1);
      const mv = travel(ch, [[sx + off * 0.2, sz], [lerp(sx, to[0], 0.5) + 0.3, lerp(sz, to[1], 0.5)], to], t, startT, t1, { ease: (k) => k, stride: 0.42 });
      ch.idle(t, 0.8);
      stepAnim(ch, mv, 1);
      if (t > t1) ch.root.rotation.y = yawTo(24 - to[0], -21.5 - to[1]);
      ch.expression('surprised', 1);
      ch.updateCloth(t, { lift: 0.6 * mv.amt, wind: 0.4 });
    }
  }

  function midKittens() {
    return V3((mushu.root.position.x + gajeel.root.position.x) / 2, 0, (mushu.root.position.z + gajeel.root.position.z) / 2);
  }

  function lyingJack(t) {
    const J1 = JACK_FIGHT;
    use(jack, J1[0], J1[1], LIE_YAW);
    pose.kneel(jack, 0.3);
    jack.root.rotation.z = -1.45;
    jack.root.position.y = 0.33;
    jack.J.armL.rotation.z += 0.5;
    jack.expression('soft', 1);
    jack.closeEyes(1);
    jack.updateCloth(t, { lift: 0.0, wind: 0.1 });
    droppedSword.visible = true;
    droppedSword.position.set(J1[0] + 0.55, 0.05, J1[1] - 0.2);
    droppedSword.rotation.set(Math.PI / 2, 0.6, 1.2);
  }

  function crying(t, k, lookK = 0) {
    for (const [ch, p, s] of [[mushu, KIT_M, 1], [gajeel, KIT_G, -1]]) {
      const toJack = yawTo(22.5 - p[0], -19.2 - p[1]);
      const toCast = yawTo(CAST_SPOT[0] - p[0], CAST_SPOT[1] - p[1]);
      use(ch, p[0], p[1], angLerp(angLerp(toJack, LIE_YAW, 0.7), toCast, smooth(lookK)));
      ch.idle(t, 1);
      pose.kneel(ch, 0.6);
      pose.cry(ch, t + s, k);
      ch.expression(k > 0.3 ? 'crying' : 'sad', 1);
      ch.updateCloth(t, { lift: 0.0, wind: 0.15 });
      if (k > 0.05) {
        for (const e of ch.eyes) {
          const ep = worldOf(e, V3());
          for (let i = 0; i < 3; i++) {
            const ph = ((t * 0.9 + i / 3 + (s > 0 ? 0 : 0.17)) % 1);
            dropPool.add(ep.x, ep.y - ph * 0.55, ep.z + 0.02, 0.05, new THREE.Color(0x8fd0ff), (1 - ph) * k);
          }
        }
      }
    }
  }

  // ---------------- render ----------------
  // Escenas 1-9 en tiempo real; 10-16 en tiempo de guion (ver WARP)
  const early = shots.slice(0, 9), late = shots.slice(9);

  function renderAt(t) {
    t = clamp(t, 0, DURATION - 1e-4);
    resetFrame();
    const list = t < 96 ? early : late;
    const st = t < 96 ? t : toScript(t);
    const shot = list.find((s) => st >= s.t0 && st < s.t1) || list[list.length - 1];
    shot.run(st - shot.t0, st);
    world.update(t);
    for (const p of pools) p.end(camera);
    overlay.update(t);
    renderer.render(scene, camera);
  }

  return { duration: DURATION, skipTo: 164.2, renderAt, scene, camera };
}
