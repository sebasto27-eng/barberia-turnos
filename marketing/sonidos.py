# Diseño de sonido suave para videos de texto (sin derechos de terceros).
# Uso: python3 sonidos.py salida.wav duracion '[[t, tipo], ...]'
# tipos: b = texto (whoosh + pop), s = chip (pop chico), n = notificación, t = toque, ok = éxito, end = cierre
import numpy as np, wave, sys, json
SR = 44100; dur = float(sys.argv[2]); ev = json.loads(sys.argv[3])
rng = np.random.default_rng(7)
out = np.zeros(int(SR * dur))
T = lambda s: np.arange(int(SR * s)) / SR
def lp(x, a):  # pasa-bajos de un polo
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
    return y
def whoosh(vol=.5, d=.42):
    t = T(d); n = rng.standard_normal(len(t))
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    a = .02 + .12 * np.sin(np.pi * t / d)  # el filtro se abre y se cierra
    y = np.empty_like(n); acc = 0.0
    for i in range(len(n)): acc += a[i] * (n[i] - acc); y[i] = acc
    return y / (np.abs(y).max() + 1e-9) * env * vol
def pop(f0=170, vol=.6, d=.16):
    t = T(d); f = f0 * (1 + 1.4 * np.exp(-t * 55))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 28) * vol
def marimba(f, vol=.35, d=.9):
    t = T(d)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 6) + .25 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22) + .08 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 40)
    a = int(.003 * SR); s[:a] *= np.linspace(0, 1, a)
    return s * vol
def click(vol=.35):
    t = T(.06); n = lp(rng.standard_normal(len(t)), .35) * np.exp(-t * 180) * vol
    return n + pop(120, .25, .06)[: len(t)]
def boom(vol=.8):
    t = T(1.2); f = 55 * (1 + .6 * np.exp(-t * 12))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2) * vol
def add(s, at):
    i = int(at * SR); j = min(len(out), i + len(s))
    if i < len(out): out[i:j] += s[: j - i]
N = lambda m: 440 * 2 ** ((m - 69) / 12)
for t, k in ev:
    if k == "b": add(whoosh(.35), t - .12); add(pop(165, .55), t + .02)
    elif k == "s": add(pop(260 + rng.integers(-30, 40), .32, .1), t)
    elif k == "n": add(marimba(N(76), .32), t); add(marimba(N(83), .28), t + .11)
    elif k == "t": add(click(.5), t)
    elif k == "ok": [add(marimba(N(m), .3), t + i * .09) for i, m in enumerate([72, 76, 79, 84])]
    elif k == "end": add(whoosh(.45, .6), t - .3); add(boom(.75), t); [add(marimba(N(m), .22, 1.4), t + .05) for m in [60, 67, 76]]
# ambiente: acorde suave muy bajo con respiración lenta
t = T(dur); lfo = .6 + .4 * np.sin(2 * np.pi * .18 * t)
pad = sum(np.sin(2 * np.pi * N(m) * t + p) for m, p in [(45, 0), (52, 1.1), (57, 2.3), (64, .7)]) / 4
pad = lp(pad, .08) * lfo * .055
fi = int(1.5 * SR); pad[:fi] *= np.linspace(0, 1, fi)
import os
if not os.environ.get('SIN_AMBIENTE'): out += pad
# reverb liviano y normalización
rev = np.zeros_like(out)
for d, g in [(.037, .28), (.083, .2), (.151, .13), (.233, .08)]:
    k = int(d * SR); rev[k:] += out[:-k] * g
out = out + rev
out = out / max(1e-9, np.abs(out).max()) * .8
fo = int(1.0 * SR); out[-fo:] *= np.linspace(1, 0, fo)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print("ok")
