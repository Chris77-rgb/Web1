// Textos en pantalla: narración, diálogos, carta, título, fundidos y bandas de cine
import { clamp, smooth, range, keys } from '../engine/anim.js';

const $ = (s) => document.querySelector(s);

function typeHTML(text, n) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
  return `<span>${esc(text.slice(0, n))}</span><span style="opacity:0">${esc(text.slice(n))}</span>`;
}

export class Overlay {
  constructor(cues, opts = {}) {
    this.cues = cues;
    this.fadeKeys = opts.fade || [[0, 1]];
    this.flashKeys = opts.flash || [];
    this.barKeys = opts.bars || [[0, 0]];
    this.el = {
      narr: $('#narration'), narrSpan: $('#narration span'),
      dialog: $('#dialog'), dName: $('#dialog .name'), dText: $('#dialog .text'), dArrow: $('#dialog .arrow'),
      letter: $('#letter'), lText: $('#letter .text'), lSeal: $('#letter .seal'), lPaper: $('#letter .paper'),
      title: $('#title'), shade: $('#title-shade'), fade: $('#fade'), barTop: $('#bar-top'), barBottom: $('#bar-bottom'),
    };
    this.flash = document.createElement('div');
    Object.assign(this.flash.style, { position: 'absolute', inset: '0', background: '#fff', opacity: '0', pointerEvents: 'none' });
    document.getElementById('overlay').insertBefore(this.flash, this.el.barTop);
    this.cache = {};
  }

  set(key, el, prop, value) {
    const k = key + prop;
    if (this.cache[k] === value) return;
    this.cache[k] = value;
    if (prop === 'html') el.innerHTML = value;
    else if (prop === 'text') el.textContent = value;
    else el.style[prop] = value;
  }

  update(t) {
    const E = this.el;
    // narración
    const n = this.cues.find((c) => c.type === 'narr' && t >= c.t0 && t < c.t1);
    if (n) {
      const a = Math.min(smooth(range(t, n.t0, n.t0 + 0.55)), 1 - smooth(range(t, n.t1 - 0.55, n.t1)));
      this.set('ns', E.narrSpan, 'text', n.text);
      this.set('n', E.narr, 'opacity', a.toFixed(3));
      this.set('n', E.narr, 'transform', `translateY(${((1 - a) * 8).toFixed(2)}px)`);
    } else this.set('n', E.narr, 'opacity', '0');

    // diálogo
    const d = this.cues.find((c) => c.type === 'dialog' && t >= c.t0 && t < c.t1);
    if (d) {
      const a = Math.min(smooth(range(t, d.t0, d.t0 + 0.35)), 1 - smooth(range(t, d.t1 - 0.35, d.t1)));
      const cps = d.cps || 26;
      const chars = Math.floor(clamp((t - d.t0 - 0.35) * cps, 0, d.text.length));
      this.set('dn', E.dName, 'text', d.name);
      this.set('dt', E.dText, 'html', typeHTML(d.text, chars));
      this.set('d', E.dialog, 'opacity', a.toFixed(3));
      this.set('d', E.dialog, 'transform', `translateY(${((1 - a) * 14).toFixed(2)}px)`);
      const done = chars >= d.text.length;
      this.set('da', E.dArrow, 'opacity', done ? String(0.5 + 0.5 * Math.round((Math.sin(t * 7) + 1) / 2)) : '0');
    } else this.set('d', E.dialog, 'opacity', '0');

    // carta
    const l = this.cues.find((c) => c.type === 'letter' && t >= c.t0 && t < c.t1);
    if (l) {
      const a = Math.min(smooth(range(t, l.t0, l.t0 + 0.7)), 1 - smooth(range(t, l.t1 - 0.7, l.t1)));
      const k = range(t, l.typeStart, l.typeEnd);
      const chars = Math.floor(k * l.text.length);
      this.set('lt', E.lText, 'html', typeHTML(l.text, chars));
      this.set('l', E.letter, 'opacity', a.toFixed(3));
      const s = 0.92 + 0.08 * smooth(range(t, l.t0, l.t0 + 0.9));
      this.set('lp', E.lPaper, 'transform', `rotate(-1.2deg) scale(${s.toFixed(4)})`);
      const seal = smooth(range(t, l.typeEnd + 0.1, l.typeEnd + 0.6));
      this.set('ls', E.lSeal, 'opacity', seal.toFixed(3));
      this.set('ls', E.lSeal, 'transform', `scale(${(1.6 - 0.6 * seal).toFixed(3)})`);
    } else this.set('l', E.letter, 'opacity', '0');

    // título
    const ti = this.cues.find((c) => c.type === 'title' && t >= c.t0 && t < c.t1);
    if (ti) {
      const a = Math.min(smooth(range(t, ti.t0, ti.t0 + 1.4)), 1 - smooth(range(t, ti.t1 - 1.0, ti.t1)));
      const s = 0.9 + 0.1 * smooth(range(t, ti.t0, ti.t0 + 3));
      this.set('ti', E.title, 'opacity', a.toFixed(3));
      this.set('ts', E.shade, 'opacity', a.toFixed(3));
      this.set('ti', E.title, 'transform', `scale(${s.toFixed(4)})`);
      this.set('ti', E.title, 'letterSpacing', `${(6 * (1 - smooth(range(t, ti.t0, ti.t0 + 3)))).toFixed(2)}px`);
    } else { this.set('ti', E.title, 'opacity', '0'); this.set('ts', E.shade, 'opacity', '0'); }

    // fundido a negro, destello blanco y bandas
    const f = clamp(keys(t, this.fadeKeys, (k) => k));
    this.set('f', E.fade, 'opacity', f.toFixed(3));
    const fl = this.flashKeys.length ? clamp(keys(t, this.flashKeys, (k) => k)) : 0;
    this.set('fl', this.flash, 'opacity', fl.toFixed(3));
    const bars = keys(t, this.barKeys);
    this.set('b', E.barTop, 'height', `${bars.toFixed(1)}px`);
    this.set('bb', E.barBottom, 'height', `${bars.toFixed(1)}px`);
  }
}
