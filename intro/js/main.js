// Punto de entrada: crea el renderizador y reproduce la intro.
// Modos (parámetros de la URL):
//   ?capture=1      control externo fotograma a fotograma (para generar el vídeo)
//   ?t=SEG          empieza en ese segundo (depuración)
//   ?showcase=...   muestra los personajes (depuración de modelos)
import * as THREE from 'three';

const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture');
const SHOWCASE = params.get('showcase');
const W = 1280, H = 720;

const stage = document.getElementById('stage');
const canvas = document.getElementById('view');
if (CAPTURE || SHOWCASE) document.body.classList.add('capture');

function fitStage() {
  const s = CAPTURE ? 1 : Math.min(window.innerWidth / W, window.innerHeight / H);
  stage.style.setProperty('--scale', s);
  return s;
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: CAPTURE, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
function resize() {
  const s = fitStage();
  const dpr = CAPTURE ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(Math.min(s * dpr, 2));
  renderer.setSize(W, H, false);
}
resize();
window.addEventListener('resize', resize);

async function boot() {
  await document.fonts.ready;
  if (SHOWCASE) {
    const { runShowcase } = await import('./showcase.js');
    await runShowcase(renderer, SHOWCASE, params);
    return;
  }
  const { createIntro } = await import('./story/intro.js');
  const intro = await createIntro(renderer, { capture: CAPTURE, W, H });
  window.__intro = intro;

  if (CAPTURE) {
    window.__ready = true;
    return;
  }

  // ---- reproducción en el navegador ----
  const music = document.getElementById('music');
  const startScreen = document.getElementById('start-screen');
  const skipBtn = document.getElementById('skip-btn');
  const endScreen = document.getElementById('end-screen');
  let playing = false, t0 = 0, startAt = parseFloat(params.get('t') || '0');

  // El reloj de la animación manda; la música se resincroniza si se desvía
  const clock = () => startAt + (performance.now() - t0) / 1000;
  const syncMusic = (t) => {
    if (music.paused || music.readyState < 2) return;
    if (Math.abs(music.currentTime - t) > 0.25 && t < music.duration) music.currentTime = t;
  };
  intro.renderAt(startAt);

  function start() {
    startScreen.hidden = true;
    skipBtn.hidden = false;
    endScreen.hidden = true;
    playing = true;
    t0 = performance.now();
    music.currentTime = startAt;
    music.play().catch(() => {});
    requestAnimationFrame(loop);
  }
  function loop() {
    if (!playing) return;
    const t = clock();
    syncMusic(t);
    intro.renderAt(Math.min(t, intro.duration));
    if (t >= intro.duration) return finish();
    requestAnimationFrame(loop);
  }
  function finish() {
    playing = false;
    skipBtn.hidden = true;
    endScreen.hidden = false;
    // Evento para integrar la intro en el juego
    window.dispatchEvent(new CustomEvent('intro:finished'));
  }
  document.getElementById('start-btn').addEventListener('click', start);
  document.getElementById('replay-btn').addEventListener('click', () => { startAt = 0; music.currentTime = 0; start(); });
  skipBtn.addEventListener('click', () => {
    startAt = intro.skipTo;
    t0 = performance.now();
    music.currentTime = intro.skipTo;
  });
  if (params.has('autoplay')) start();
}

boot().catch((e) => {
  console.error(e);
  window.__error = String(e && e.stack || e);
});
