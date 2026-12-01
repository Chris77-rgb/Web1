#!/usr/bin/env python3
"""Banda sonora procedural de la intro de Journey to the Underworld.

Toda la música y los efectos se sintetizan con numpy (sin muestras externas)
y siguen la misma línea de tiempo que intro/js/story/intro.js.

Uso: python3 tools/make_soundtrack.py build/soundtrack.wav
"""
import sys
import wave
import numpy as np

SR = 44100
DUR = 172.5
N = int(SR * DUR)
rng = np.random.default_rng(7)
L = np.zeros(N, dtype=np.float64)
R = np.zeros(N, dtype=np.float64)
DRY_L = np.zeros(N)  # efectos con menos reverberación
DRY_R = np.zeros(N)

NOTE = {'C': -9, 'C#': -8, 'Db': -8, 'D': -7, 'D#': -6, 'Eb': -6, 'E': -5, 'F': -4, 'F#': -3, 'Gb': -3,
        'G': -2, 'G#': -1, 'Ab': -1, 'A': 0, 'A#': 1, 'Bb': 1, 'B': 2}


def hz(name):
    if isinstance(name, (int, float)):
        return float(name)
    pitch, octv = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((NOTE[pitch] + (octv - 4) * 12) / 12)


def add(sig, t0, pan=0.0, gain=1.0, dry=False):
    i0 = int(t0 * SR)
    if i0 >= N:
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    n = min(len(sig), N - i0)
    a = (pan + 1) * np.pi / 4
    gl, gr = np.cos(a) * gain, np.sin(a) * gain
    if dry:
        DRY_L[i0:i0 + n] += sig[:n] * gl
        DRY_R[i0:i0 + n] += sig[:n] * gr
    else:
        L[i0:i0 + n] += sig[:n] * gl
        R[i0:i0 + n] += sig[:n] * gr


def tvec(dur):
    return np.arange(int(dur * SR)) / SR


def adsr(n, a, d, s, r, total):
    t = np.arange(n) / SR
    e = np.ones(n) * s
    e[t < a] = t[t < a] / max(a, 1e-4)
    m = (t >= a) & (t < a + d)
    e[m] = 1 - (1 - s) * (t[m] - a) / max(d, 1e-4)
    rel = t > total - r
    e[rel] *= np.clip((total - t[rel]) / max(r, 1e-4), 0, 1)
    return e


def smooth_noise(n, cutoff):
    """Ruido filtrado (paso bajo) rápido usando FFT."""
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 2)
    y = np.fft.irfft(X, n)
    return y / (np.max(np.abs(y)) + 1e-9)


def band_noise(n, lo, hi):
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n)
    return y / (np.max(np.abs(y)) + 1e-9)


# ------------------------------------------------------------------ instrumentos
def pad(freqs, t0, dur, amp=0.05, att=1.2, rel=1.5, bright=0.5, pan=0.0, vib=0.004):
    t = tvec(dur + rel)
    sig = np.zeros_like(t)
    for k, f in enumerate(freqs):
        f = hz(f)
        for det in (-0.004, 0.0, 0.0045):
            ph = rng.uniform(0, 2 * np.pi)
            fv = f * (1 + det) * (1 + vib * np.sin(2 * np.pi * 4.8 * t + ph))
            phase = 2 * np.pi * np.cumsum(fv) / SR
            for h in range(1, 6):
                sig += (bright ** (h - 1)) / h * np.sin(h * phase + ph * h)
    sig /= max(1, len(freqs) * 3)
    env = adsr(len(t), att, 0.5, 0.9, rel, dur + rel)
    add(sig * env * amp, t0, pan)


def pluck(f, t0, amp=0.12, decay=1.8, pan=0.0, bright=0.6, dur=None):
    f = hz(f)
    d = dur or decay * 2
    t = tvec(d)
    sig = np.zeros_like(t)
    for h in range(1, 9):
        sig += (bright ** (h - 1)) / h * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (1.0 / decay) * (1 + 0.6 * h))
    sig *= np.minimum(1, t / 0.004)
    add(sig * amp, t0, pan)


def bell(f, t0, amp=0.08, decay=2.5, pan=0.0):
    f = hz(f)
    t = tvec(decay * 2)
    parts = [(1, 1.0, 1.0), (2.0, 0.45, 1.6), (2.76, 0.3, 2.2), (5.4, 0.18, 3.5), (8.93, 0.08, 5)]
    sig = np.zeros_like(t)
    for r, a, dk in parts:
        sig += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dk / decay)
    sig *= np.minimum(1, t / 0.002)
    add(sig * amp, t0, pan)


def piano(f, t0, amp=0.1, dur=2.5, pan=0.0):
    f = hz(f)
    t = tvec(dur + 1.0)
    sig = np.zeros_like(t)
    for h, a in enumerate([1, 0.55, 0.32, 0.18, 0.1, 0.06], start=1):
        fh = f * h * (1 + 0.0004 * h * h)
        sig += a * np.sin(2 * np.pi * fh * t) * np.exp(-t * (0.9 + 0.45 * h))
    sig *= np.minimum(1, t / 0.003)
    rel = np.clip((dur + 1.0 - t) / 1.0, 0, 1)
    add(sig * rel * amp, t0, pan)


def flute(f, t0, dur, amp=0.07, pan=0.0):
    f = hz(f)
    t = tvec(dur + 0.25)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.4)
    phase = 2 * np.pi * np.cumsum(f * vib) / SR
    sig = np.sin(phase) + 0.18 * np.sin(2 * phase) + 0.07 * np.sin(3 * phase)
    breath = smooth_noise(len(t), 2500) * 0.05
    env = adsr(len(t), 0.06, 0.1, 0.85, 0.22, dur + 0.25)
    add((sig + breath) * env * amp, t0, pan)


def brass(freqs, t0, dur, amp=0.06, pan=0.0, att=0.05):
    t = tvec(dur + 0.4)
    sig = np.zeros_like(t)
    for f in freqs:
        f = hz(f)
        phase = 2 * np.pi * f * t * (1 + 0.003 * np.sin(2 * np.pi * 5 * t))
        bright = 0.55 + 0.3 * np.minimum(1, t / 0.15)
        for h in range(1, 9):
            sig += (bright ** (h - 1)) / h * np.sin(h * phase)
    sig /= len(freqs)
    env = adsr(len(t), att, 0.2, 0.75, 0.35, dur + 0.4)
    add(sig * env * amp, t0, pan)


def strings_trem(freqs, t0, dur, amp=0.03, pan=0.0, rate=11):
    t = tvec(dur + 0.6)
    sig = np.zeros_like(t)
    for f in freqs:
        f = hz(f)
        phase = 2 * np.pi * f * t
        for h in range(1, 6):
            sig += 0.7 ** (h - 1) / h * np.sin(h * phase)
    trem = 0.6 + 0.4 * np.sin(2 * np.pi * rate * t)
    env = adsr(len(t), 0.8, 0.3, 0.9, 0.6, dur + 0.6)
    add(sig * trem * env * amp / len(freqs), t0, pan)


def taiko(t0, amp=0.5, pitch=1.0, pan=0.0):
    t = tvec(1.2)
    f = (110 * np.exp(-t * 9) + 52) * pitch
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(phase) * np.exp(-t * 5.5)
    sig += band_noise(len(t), 80, 1500) * np.exp(-t * 40) * 0.35
    add(sig * amp, t0, pan, dry=True)


def kick(t0, amp=0.35):
    t = tvec(0.5)
    f = 140 * np.exp(-t * 30) + 45
    phase = 2 * np.pi * np.cumsum(f) / SR
    add(np.sin(phase) * np.exp(-t * 9) * amp, t0, 0, dry=True)


def shaker(t0, amp=0.04, pan=0.2):
    t = tvec(0.12)
    sig = band_noise(len(t), 4000, 12000) * np.exp(-t * 45)
    add(sig * amp, t0, pan)


def clap(t0, amp=0.08):
    t = tvec(0.25)
    sig = band_noise(len(t), 800, 5000) * (np.exp(-t * 30) + 0.5 * np.exp(-((t - 0.012) ** 2) / 2e-5))
    add(sig * amp, t0, 0.1)


def boom(t0, amp=0.6, length=3.0):
    t = tvec(length)
    f = 70 * np.exp(-t * 3) + 32
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(phase) * np.exp(-t * 1.6)
    sig += smooth_noise(len(t), 300) * np.exp(-t * 2.5) * 0.5
    add(sig * amp, t0, 0, dry=True)
    add(sig * amp * 0.4, t0, 0)


def cymbal(t0, amp=0.12, length=3.5, reverse=False):
    t = tvec(length)
    sig = band_noise(len(t), 3000, 16000)
    env = np.exp(-t * 1.4)
    if reverse:
        env = env[::-1] * np.minimum(1, (length - t) / 0.05)
    add(sig * env * amp, t0, 0)


def whoosh(t0, dur=0.5, amp=0.15, pan=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = band_noise(n, 300, 5000)
    env = np.sin(np.pi * t / dur) ** 2
    add(sig * env * amp, t0, pan, dry=True)


def clash(t0, amp=0.25, pan=0.0):
    t = tvec(1.6)
    sig = np.zeros_like(t)
    for f, a, d in [(2150, 1, 6), (3310, 0.7, 7), (4720, 0.5, 9), (6230, 0.35, 11), (1520, 0.5, 5)]:
        sig += a * np.sin(2 * np.pi * f * t) * np.exp(-t * d)
    sig += band_noise(len(t), 2000, 12000) * np.exp(-t * 35) * 1.2
    add(sig * amp * 0.35, t0, pan, dry=True)
    add(sig * amp * 0.25, t0, pan)


def shing(t0, amp=0.18):
    t = tvec(1.4)
    f = 3800 + 1800 * np.minimum(1, t / 0.25)
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(phase) * np.exp(-t * 3) + band_noise(len(t), 5000, 14000) * np.exp(-t * 6) * 0.4
    add(sig * amp * 0.5, t0, 0.2)


def thud(t0, amp=0.35):
    t = tvec(0.6)
    f = 90 * np.exp(-t * 12) + 40
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(phase) * np.exp(-t * 10) + smooth_noise(len(t), 600) * np.exp(-t * 20) * 0.6
    add(sig * amp, t0, 0, dry=True)


def ding(t0, amp=0.12):
    for f, d in [('A5', 0), ('E6', 0.05)]:
        bell(f, t0 + d, amp=amp, decay=0.9)


def sparkle_run(t0, notes, step=0.07, amp=0.05, decay=1.4):
    for i, n in enumerate(notes):
        bell(n, t0 + i * step, amp=amp, decay=decay, pan=np.sin(i * 1.7) * 0.6)


def heartbeat(t0, amp=0.35):
    kick(t0, amp)
    kick(t0 + 0.22, amp * 0.7)


def rain_noise(t0, t1, amp=0.05):
    n = int((t1 - t0) * SR)
    t = np.arange(n) / SR
    sig = band_noise(n, 1500, 9000)
    drops = (rng.random(n) < 0.0009) * rng.uniform(0.3, 1, n)
    sig = sig * 0.7 + np.convolve(drops, np.exp(-np.arange(400) / 60), 'same') * 0.8
    env = np.minimum(1, t / 1.5) * np.minimum(1, (t1 - t0 - t) / 2.0)
    add(sig * env * amp, t0, 0)


def swirl(t0, dur, amp=0.12, f0=200, f1=2400):
    n = int(dur * SR)
    t = np.arange(n) / SR
    base = rng.standard_normal(n)
    out = np.zeros(n)
    seg = 2048
    for s in range(0, n, seg):
        k = s / n
        fc = f0 * (f1 / f0) ** k
        x = base[s:s + seg]
        X = np.fft.rfft(x, seg)
        f = np.fft.rfftfreq(seg, 1 / SR)
        X *= np.exp(-((f - fc) / (fc * 0.35)) ** 2)
        y = np.fft.irfft(X, seg)[:len(x)]
        out[s:s + len(x)] = y
    out /= np.max(np.abs(out)) + 1e-9
    env = np.sin(np.pi * np.minimum(1, t / dur)) ** 1.5
    add(out * env * amp, t0, 0)


def paper(t0, amp=0.08):
    t = tvec(0.5)
    sig = band_noise(len(t), 1500, 9000) * (np.abs(np.sin(t * 60)) ** 3) * np.exp(-t * 6)
    add(sig * amp, t0, 0.1, dry=True)


def pop(t0, amp=0.08):
    t = tvec(0.25)
    f = 600 + 900 * np.minimum(1, t / 0.05)
    phase = 2 * np.pi * np.cumsum(f) / SR
    add(np.sin(phase) * np.exp(-t * 18) * amp, t0, 0)


CH = {
    'D': ['D3', 'A3', 'D4', 'F#4'], 'Bm': ['B2', 'F#3', 'B3', 'D4'], 'G': ['G2', 'D3', 'G3', 'B3'], 'A': ['A2', 'E3', 'A3', 'C#4'],
    'F#m': ['F#2', 'C#3', 'F#3', 'A3'], 'Em': ['E2', 'B2', 'E3', 'G3'], 'C': ['C3', 'G3', 'C4', 'E4'],
    'Dm': ['D3', 'A3', 'D4', 'F4'], 'Bb': ['Bb2', 'F3', 'Bb3', 'D4'], 'Gm': ['G2', 'D3', 'G3', 'Bb3'], 'F': ['F2', 'C3', 'F3', 'A3'],
    'Am': ['A2', 'E3', 'A3', 'C4'],
}
ARP = {
    'D': ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], 'Bm': ['B3', 'D4', 'F#4', 'B4', 'D5', 'F#5'], 'G': ['G3', 'B3', 'D4', 'G4', 'B4', 'D5'],
    'A': ['A3', 'C#4', 'E4', 'A4', 'C#5', 'E5'], 'F#m': ['F#3', 'A3', 'C#4', 'F#4', 'A4', 'C#5'], 'C': ['C4', 'E4', 'G4', 'C5', 'E5', 'G5'],
    'Dm': ['D4', 'F4', 'A4', 'D5', 'F5', 'A5'], 'Bb': ['Bb3', 'D4', 'F4', 'Bb4', 'D5', 'F5'], 'Gm': ['G3', 'Bb3', 'D4', 'G4', 'Bb4', 'D5'],
    'F': ['F3', 'A3', 'C4', 'F4', 'A4', 'C5'], 'Em': ['E3', 'G3', 'B3', 'E4', 'G4', 'B4'],
}


def harp_arp(chord, t0, dur, step, amp=0.06, up=True, pan=0.0):
    notes = ARP[chord]
    seq = notes + notes[-2:0:-1]
    k = 0
    t = t0
    while t < t0 + dur - 0.01:
        pluck(seq[k % len(seq)], t, amp=amp, decay=1.2, pan=pan + 0.2 * np.sin(k), bright=0.5)
        k += 1
        t += step


def melody(notes, t0, beat, inst='flute', amp=0.07, pan=0.0):
    t = t0
    for n, b in notes:
        if n != '-':
            if inst == 'flute':
                flute(n, t, b * beat * 0.95, amp=amp, pan=pan)
            elif inst == 'bell':
                bell(n, t, amp=amp, decay=1.6, pan=pan)
            elif inst == 'piano':
                piano(n, t, amp=amp, dur=b * beat + 0.8, pan=pan)
            elif inst == 'brass':
                brass([n], t, b * beat * 0.9, amp=amp, pan=pan)
        t += b * beat
    return t


# ================================================================== PARTITURA
# A · Atardecer (0–22): nana en Re mayor, 76 bpm
beat = 60 / 76
bar = 4 * beat
prog = ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G']
for i, c in enumerate(prog):
    t = 0.4 + i * bar
    pad(CH[c], t, bar + 0.3, amp=0.07, att=0.9 if i else 2.0, rel=1.2)
    harp_arp(c, t, bar, beat / 2, amp=0.045)
    pluck(CH[c][0].replace('3', '2') if '3' in CH[c][0] else CH[c][0], t, amp=0.09, decay=2.2, bright=0.3)
melody([('A4', 2), ('D5', 1), ('F#5', 1), ('E5', 1.5), ('D5', 0.5), ('B4', 2), ('G4', 1), ('B4', 1), ('D5', 1), ('G5', 1),
        ('F#5', 2), ('E5', 2), ('D5', 1), ('F#5', 1), ('A5', 2), ('G5', 1), ('F#5', 1), ('D5', 2), ('E5', 2), ('C#5', 1), ('E5', 1)],
       0.4 + bar * 0.0 + 1.2, beat, 'flute', amp=0.06, pan=-0.1)
ding(11.45, 0.11)

# B · La carta (22–42): misterio tierno, 60 bpm
for i, c in enumerate(['Bm', 'G', 'D', 'A', 'Bm']):
    t = 22.2 + i * 4
    pad(CH[c], t, 4.2, amp=0.06, att=1.5, rel=1.6, bright=0.4)
paper(23.4, 0.12)
box = ['F#5', 'D5', 'B4', 'D5', 'E5', 'B4', 'G4', 'B4', 'A4', 'D5', 'F#5', 'D5', 'C#5', 'E5', 'A4', 'C#5', 'D5', 'F#5', 'B4', 'D5']
for i, n in enumerate(box):
    bell(n, 22.5 + i * 0.98, amp=0.045, decay=2.2, pan=np.sin(i) * 0.4)
pad(['D4', 'F#4', 'A4', 'D5'], 38.5, 3.5, amp=0.035, att=2.0, rel=2.0, bright=0.6)

# C · La promesa (42–49)
for c, t, d in [('G', 42.0, 2.0), ('A', 44.0, 2.0), ('D', 46.0, 3.0)]:
    pad(CH[c], t, d + 0.2, amp=0.075, att=0.8, rel=1.4)
    strings_trem([n.replace('3', '4').replace('2', '3') for n in CH[c][1:3]], t, d, amp=0.02, rate=6)
harp_arp('D', 46.0, 2.6, 0.12, amp=0.05)
melody([('D5', 1), ('F#5', 1), ('A5', 3)], 46.05, 0.55, 'flute', amp=0.06)

# D · Montaje (49–75.5): alegre, 104 bpm
beat = 60 / 104
bar = 4 * beat
t = 49.2
prog = ['D', 'A', 'Bm', 'G']
bi = 0
while t < 65.4:
    c = prog[bi % 4]
    pad(CH[c], t, bar, amp=0.045, att=0.2, rel=0.4)
    root = CH[c][0][:-1]
    for k in range(4):
        pluck(root + '2', t + k * beat, amp=0.08 if k % 2 == 0 else 0.05, decay=0.5, bright=0.35)
    harp_arp(c, t, bar, beat / 2, amp=0.035)
    for k in range(8):
        shaker(t + k * beat / 2, amp=0.035 if k % 2 else 0.05)
    if t > 57.4:
        kick(t, 0.25); kick(t + 2 * beat, 0.2)
        clap(t + beat, 0.06); clap(t + 3 * beat, 0.06)
    t += bar
    bi += 1
glock = [('D5', .5), ('F#5', .5), ('A5', .5), ('F#5', .5), ('E5', .5), ('A5', .5), ('C#6', 1), ('D6', .5), ('B5', .5), ('F#5', 1),
         ('G5', .5), ('B5', .5), ('D6', 1), ('A5', .5), ('F#5', .5), ('A5', .5), ('D6', .5), ('C#6', 1), ('B5', 1), ('A5', 2)]
melody(glock, 49.6, beat, 'bell', amp=0.05)
melody(glock, 57.6, beat, 'bell', amp=0.045)
for k, hit in enumerate(np.arange(57.5 + 0.57, 65.5, 1.5)):
    clash(hit, 0.08)
pop(54.6, 0.08); pop(55.15, 0.07); pop(55.7, 0.07)
# lecciones de magia (65.5–81): libros, chispas y la magia de Jack
t = 65.6
seq = ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'Em', 'A']
i = 0
while t < 80.9:
    c = seq[i % len(seq)]
    d = min(1.95, 81.0 - t)
    pad(CH[c], t, d + 0.2, amp=0.05, att=0.4, rel=0.8, bright=0.55)
    harp_arp(c, t, d, beat / 3, amp=0.03)
    t += 1.95
    i += 1
for i in range(21):
    bell(['A5', 'D6', 'F#6', 'E6', 'C#6', 'A5', 'B5', 'D6'][i % 8], 66.0 + i * 0.7, amp=0.03, decay=1.5, pan=np.sin(i) * 0.6)
sparkle_run(74.0, ['A5', 'C#6', 'E6', 'A6'], 0.09, 0.035)
sparkle_run(77.6, ['D6', 'F#6', 'A6', 'D7'], 0.08, 0.04)

# E · Estallido de magia (81–96)
E = 82.5
for i, n in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6', 'F#6', 'A6']):
    pluck(n, 81.1 + i * 0.15, amp=0.06, decay=1.2)
cymbal(E - 2.4, 0.12, 2.4, reverse=True)
pad(['D3', 'A3', 'D4'], 81.1, 1.5, amp=0.06, att=1.3, rel=0.3)
boom(E, 0.55)
cymbal(E, 0.14, 4.0)
pad(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], E, 7.0, amp=0.11, att=0.15, rel=2.5, bright=0.65)
brass(['D4', 'F#4', 'A4'], E, 3.0, amp=0.05)
for i in range(60):
    bell(['D6', 'F#6', 'A6', 'E6', 'B6', 'A6'][i % 6], E + 0.1 + i * 0.09, amp=0.022 * (1 - i / 70), decay=1.0, pan=np.sin(i * 0.9) * 0.8)
ding(E + 0.25, 0.08)
# calma y asombro: Jack comprende lo extraordinario de su magia
for c, tt, d in [('Bm', 88.6, 2.0), ('G', 90.6, 2.0), ('A', 92.6, 1.8), ('D', 94.4, 1.6)]:
    pad(CH[c], tt, d + 0.3, amp=0.05, att=0.6, rel=1.2, bright=0.45)
    harp_arp(c, tt, d, 0.18, amp=0.025)
melody([('F#5', 1), ('E5', 0.5), ('D5', 0.5), ('B4', 2), ('D5', 1), ('E5', 1), ('A4', 2)], 89.0, 0.62, 'flute', amp=0.05)


# Desde aquí la música sigue el tiempo de guion original (ver WARP en intro.js)
def T(x):
    if x < 98.2:
        return x + 10
    if x < 99.2:
        return 108.2 + (x - 98.2) * 3.5
    return x + 12.5


# F · Paseo por el bosque: juguetón, 112 bpm
beat = 60 / 112
bar = 4 * beat
t = T(86.0)
for c in ['G', 'D', 'C', 'D']:
    pad(CH[c], t, bar, amp=0.035, att=0.3, rel=0.3)
    r = CH[c][0][:-1]
    for k in range(4):
        pluck((r + '2') if k % 2 == 0 else CH[c][1], t + k * beat, amp=0.06, decay=0.35, bright=0.4)
    for k in range(8):
        shaker(t + k * beat / 2, amp=0.03)
    t += bar
melody([('D5', .5), ('G5', .5), ('B5', 1), ('A5', .5), ('G5', .5), ('F#5', 1), ('E5', .5), ('G5', .5), ('C6', 1), ('B5', .5),
        ('A5', .5), ('G5', 1), ('A5', 1)], T(86.2), beat, 'flute', amp=0.055)
whoosh(T(88.9), 0.35, 0.06); whoosh(T(91.2), 0.35, 0.06)

# G · Peligro: los perros de Hades (con la aparición a cámara lenta)
pad(['D2', 'A2', 'D3'], T(93.2), T(99.2) - T(93.2), amp=0.09, att=1.5, rel=0.4, bright=0.3)
strings_trem(['D5', 'Eb5'], T(94.8), T(99.2) - T(94.8), amp=0.03, rate=13)
for hb in [95.4, 96.3, 97.15, 97.95]:
    heartbeat(T(hb), 0.3)
for hb in [108.9, 109.9, 110.9]:
    heartbeat(hb, 0.34)
swirl(T(96.4), T(99.0) - T(96.4), amp=0.1, f0=120, f1=600)
cymbal(T(99.2) - 2.0, 0.1, 2.0, reverse=True)
beat = 60 / 132
bar = 4 * beat
t = T(99.2)
chase = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Bb', 'F', 'A', 'Dm', 'Bb', 'C', 'A']
ci = 0
while t < T(113.6):
    c = chase[ci % len(chase)]
    for k in range(8):
        taiko(t + k * beat / 2, 0.32 if k % 2 == 0 else 0.16, pitch=1.0 if k % 4 else 1.15)
    root = CH[c][0][:-1]
    for k in range(8):
        pluck(root + ('2' if k % 4 != 2 else '3'), t + k * beat / 2, amp=0.075, decay=0.22, bright=0.7)
    if t > T(102.9):
        brass([n for n in CH[c][1:]], t, bar * 0.9, amp=0.045)
        if t > T(109.4):
            strings_trem([CH[c][2], CH[c][3]], t, bar, amp=0.03, rate=16)
    else:
        strings_trem([CH[c][2]], t, bar, amp=0.025, rate=16)
    t += bar
    ci += 1
# efectos de la pelea
whoosh(T(103.1), 0.9, 0.16)
thud(T(104.05), 0.4)
shing(T(104.45), 0.22)
for s0 in [106.1, 107.4, 108.8]:
    whoosh(T(s0) - 0.3, 0.35, 0.12)
    clash(T(s0), 0.32)
for k in range(24):
    taiko(T(110.0) + k * 0.13, 0.05 + 0.012 * k, pitch=1.4)
cymbal(T(111.0), 0.12, 2.85, reverse=True)

# H · La caída
whoosh(T(113.55), 0.35, 0.16)
clash(T(113.85), 0.35)
boom(T(113.85), 0.6, 4.0)
strings_trem(['A5'], T(114.0), 4.0, amp=0.03, rate=3)
for hb in [114.8, 115.9, 117.2]:
    heartbeat(T(hb), 0.22)
thud(T(117.6), 0.3)
for n, tt in [('A4', 115.6), ('F4', 116.4), ('D4', 117.2)]:
    piano(n, T(tt), amp=0.09, dur=1.8)
for i, n in enumerate(['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6']):
    bell(n, T(117.7) + i * 0.42, amp=0.04, decay=2.4, pan=-0.3 + i * 0.12)
pad(['D4', 'A4', 'F#5'], T(117.6), 2.0, amp=0.04, att=1.2, rel=1.2, bright=0.7)

# I · Llanto: piano en Re menor, 66 bpm
beat = 60 / 66
rain_noise(T(120.4), T(132.5), 0.05)
for c, tt in [('Dm', 121.0), ('Bb', 123.7), ('Gm', 126.4), ('A', 129.1)]:
    pad(CH[c], T(tt), 2.9, amp=0.04, att=1.0, rel=1.2, bright=0.35)
    piano(CH[c][0].replace('3', '2') if '3' in CH[c][0] else CH[c][0], T(tt), amp=0.07, dur=2.5)
melody([('A4', 1), ('F4', 1), ('E4', 1), ('D4', 1), ('D4', 1), ('C4', 1), ('Bb3', 1), ('A3', 1), ('G3', 1), ('Bb3', 1), ('D4', 1), ('G4', 1)],
       T(121.0), beat * 0.74, 'piano', amp=0.085)

# J · Castiel
cymbal(T(128.9), 0.1, 2.2, reverse=True)
for i, n in enumerate(['D4', 'F#4', 'A4', 'B4', 'D5', 'F#5', 'A5', 'B5', 'D6']):
    pluck(n, T(129.7) + i * 0.14, amp=0.05, decay=1.5)
bell('D6', T(131.1), 0.08, 3.0); bell('A5', T(131.12), 0.06, 3.0); bell('F#6', T(131.15), 0.05, 3.0)
pad(['D3', 'A3', 'D4', 'E4', 'F#4', 'A4'], T(131.0), 2.4, amp=0.09, att=0.2, rel=1.5, bright=0.7)
beat = 60 / 70
t = T(133.3)
for c in ['Bm', 'G', 'D', 'A']:
    pad(CH[c], t, 2.7, amp=0.045, att=0.9, rel=1.0, bright=0.45)
    harp_arp(c, t, 2.6, beat / 2, amp=0.025)
    t += 2.7
pad(CH['D'], t, 3.0, amp=0.045, att=0.9, rel=1.0, bright=0.45)
for i, n in enumerate(['F#5', 'E5', 'D5', 'A4', 'B4', 'D5', 'E5', 'F#5']):
    bell(n, T(134.0) + i * 1.3, amp=0.03, decay=2.0, pan=np.sin(i) * 0.5)
swirl(T(144.2), 3.0, amp=0.13, f0=150, f1=3000)
pad(['D2', 'A2', 'D3', 'F3', 'A3'], T(144.4), 2.6, amp=0.08, att=1.5, rel=0.8, bright=0.5)
sparkle_run(T(145.0), ['A5', 'D6', 'E6', 'F#6', 'A6'], 0.1, 0.035)

# K · Final heroico: Re mayor, 84 bpm
beat = 60 / 84
bar = 4 * beat
t = T(147.0)
for c in ['D', 'Bm', 'G', 'A', 'D']:
    pad(CH[c], t, bar + 0.2, amp=0.075, att=0.5, rel=1.0, bright=0.6)
    strings_trem([CH[c][2], CH[c][3]], t, bar, amp=0.02, rate=7)
    harp_arp(c, t, bar, beat / 2, amp=0.035)
    taiko(t, 0.25, pitch=0.9)
    taiko(t + 2 * beat, 0.15, pitch=0.9)
    t += bar
theme = [('A4', 1), ('D5', 1), ('F#5', 1.5), ('E5', .5), ('D5', 1), ('B4', 1), ('D5', 2), ('G5', 1), ('F#5', 1), ('E5', 1), ('D5', 1),
         ('C#5', 2), ('E5', 2), ('D5', 4)]
melody(theme, T(147.0), beat, 'brass', amp=0.05)
melody(theme, T(147.0), beat, 'flute', amp=0.045, pan=0.15)
boom(T(152.2), 0.5, 4.0)
cymbal(T(152.2), 0.12, 4.0)
pad(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], T(152.2), 6.0, amp=0.08, att=0.1, rel=2.0, bright=0.7)
swirl(T(154.6), 1.6, amp=0.1, f0=400, f1=4000)
sparkle_run(T(155.3), ['D6', 'F#6', 'A6', 'D7', 'F#7'], 0.07, 0.03)

# ================================================================== mezcla
print('reverberación...')
ir_len = int(2.6 * SR)
ti = np.arange(ir_len) / SR
irL = rng.standard_normal(ir_len) * np.exp(-ti * 2.6)
irR = rng.standard_normal(ir_len) * np.exp(-ti * 2.6)
irL[:200] *= np.linspace(0, 1, 200)
irR[:200] *= np.linspace(0, 1, 200)
irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
size = 1 << int(np.ceil(np.log2(N + ir_len)))


def conv(x, ir):
    return np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[:N]


wet = 0.32
outL = L + DRY_L + wet * conv(L + 0.3 * DRY_L, irL)
outR = R + DRY_R + wet * conv(R + 0.3 * DRY_R, irR)

# compresión lenta: sube las partes suaves sin aplastar los golpes
def moving_avg(x, win):
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[win:] - c[:-win]) / win
    pad_l = win // 2
    return np.concatenate([np.full(pad_l, y[0]), y, np.full(len(x) - len(y) - pad_l, y[-1])])


mono = 0.5 * (outL + outR)
env = np.sqrt(moving_avg(mono ** 2, int(0.5 * SR)) + 1e-10)
target = np.sqrt(np.mean(mono ** 2)) * 1.6
g = np.clip(target / env, 0.35, 4.0) ** 0.55
g = moving_avg(moving_avg(g, int(1.2 * SR)), int(0.6 * SR))
outL *= g
outR *= g

# fundidos de entrada y salida
t = np.arange(N) / SR
fade = np.minimum(1, t / 1.2) * np.clip((DUR - t) / 1.6, 0, 1)
outL *= fade; outR *= fade
# nivel objetivo ~ -17 dB RMS con limitador suave para los picos
rms = np.sqrt(np.mean((0.5 * (outL + outR)) ** 2))
gain = 10 ** (-17 / 20) / rms
outL = np.tanh(outL * gain * 1.25) / 1.25
outR = np.tanh(outR * gain * 1.25) / 1.25
stereo = np.stack([outL, outR], axis=1)
pcm = (np.clip(stereo, -1, 1) * 32767 * 0.95).astype(np.int16)
out = sys.argv[1] if len(sys.argv) > 1 else 'build/soundtrack.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('->', out, f'{DUR:.0f} s')
