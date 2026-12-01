// Utilidades de animación deterministas: todo se calcula a partir del tiempo t,
// así se puede saltar a cualquier momento y capturar fotograma a fotograma.

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const smoother = (k) => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); };
export const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
export const easeIn = (k) => Math.pow(clamp(k), 3);
export const easeInOut = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const easeOutBack = (k) => { k = clamp(k); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
export const easeOutElastic = (k) => {
  k = clamp(k);
  if (k === 0 || k === 1) return k;
  return Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
};

// Rango normalizado: 0 antes de a, 1 después de b
export const range = (t, a, b) => clamp((t - a) / (b - a));
// Pulso suave: sube en [a, a+fi], se mantiene, baja en [b-fo, b]
export const pulse = (t, a, b, fi = 0.4, fo = 0.4) => Math.min(smooth(range(t, a, a + fi)), 1 - smooth(range(t, b - fo, b)));

// Interpolación de fotogramas clave: keys = [[t, valor], ...] (valor número o array)
export function keys(t, ks, ease = smooth) {
  if (t <= ks[0][0]) return copy(ks[0][1]);
  for (let i = 0; i < ks.length - 1; i++) {
    const [t0, v0, e] = ks[i];
    const [t1, v1] = ks[i + 1];
    if (t <= t1) {
      const k = (e || ease)((t - t0) / (t1 - t0 || 1));
      if (Array.isArray(v0)) return v0.map((v, j) => v + (v1[j] - v) * k);
      return v0 + (v1 - v0) * k;
    }
  }
  return copy(ks[ks.length - 1][1]);
}
const copy = (v) => (Array.isArray(v) ? v.slice() : v);

// Generador pseudoaleatorio con semilla
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
// Hash determinista de un entero a [0,1)
export function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Parpadeo: devuelve apertura del ojo (1 abierto, 0 cerrado)
export function blink(t, seed = 0) {
  const period = 3.1 + hash(seed) * 1.7;
  const local = (t + hash(seed + 7) * period) % period;
  const d = 0.16;
  if (local < d) {
    const k = local / d;
    return Math.abs(Math.cos(k * Math.PI));
  }
  return 1;
}

// Ruido suave 1D
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const a = hash(i + seed * 101), b = hash(i + 1 + seed * 101);
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
}
