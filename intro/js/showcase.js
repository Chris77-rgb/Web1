// Vista de depuración: personajes sobre un suelo neutro
import * as THREE from 'three';
import { makeCharacter } from './characters/index.js';

export async function runShowcase(renderer, which, params) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(params.get('bg') || '#9fd3f0');
  const cam = new THREE.PerspectiveCamera(30, 1280 / 720, 0.1, 200);
  const hemi = new THREE.HemisphereLight(0xdff2ff, 0x6a8a4a, 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.4);
  sun.position.set(4, 8, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshToonMaterial({ color: 0x8ccf63 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const names = which === 'all' ? ['jack', 'mushu', 'gajeel', 'castiel', 'elite', 'raso'] : which.split(',');
  const chars = names.map((n) => makeCharacter(n));
  const spacing = parseFloat(params.get('spacing') || '1.35');
  chars.forEach((c, i) => {
    c.place((i - (chars.length - 1) / 2) * spacing, 0, 0);
    scene.add(c.root);
  });
  const yaw = parseFloat(params.get('yaw') || '0');
  const dist = parseFloat(params.get('dist') || String(3.2 + chars.length * 1.1));
  const h = parseFloat(params.get('h') || '1.1');
  const look = parseFloat(params.get('look') || '0.9');
  const t = parseFloat(params.get('t') || '0.6');
  const expr = params.get('expr');
  const pose = params.get('pose');
  cam.position.set(Math.sin(yaw) * dist, h + dist * 0.18, Math.cos(yaw) * dist);
  cam.lookAt(0, look, 0);
  for (const c of chars) {
    c.reset();
    c.idle(t);
    if (expr) c.expression(expr, 1);
    if (pose && c.pose) c.pose(pose, t);
    c.updateCloth(t, { lift: parseFloat(params.get('lift') || '0.15'), wind: 0.3 });
  }
  renderer.render(scene, cam);
  window.__ready = true;
}
