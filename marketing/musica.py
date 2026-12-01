# Música de fondo lo-fi suave, original (sin derechos de terceros). Uso: python3 musica.py salida.wav duracion
import numpy as np, wave, sys
SR = 44100; dur = float(sys.argv[2]); BPM = 88; B = 60 / BPM
rng = np.random.default_rng(3)
out = np.zeros(int(SR * dur))
T = lambda s: np.arange(int(SR * s)) / SR
N = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(s, at, buf=out):
    i = int(at * SR); j = min(len(buf), i + len(s))
    if i < len(buf): buf[i:j] += s[: j - i]
def lp(x, a):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
    return y
def epiano(m, d, vol):  # piano eléctrico cálido (seno + armónico suave + trémolo)
    t = T(d); f = N(m)
    s = np.sin(2 * np.pi * f * t) + .18 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3) + .05 * np.sin(2 * np.pi * 7 * f * t) * np.exp(-t * 12)
    env = np.exp(-t * 1.3) * (1 - np.exp(-t * 200)); r = int(.15 * SR); env[-r:] *= np.linspace(1, 0, r)
    return s * env * (1 + .12 * np.sin(2 * np.pi * 5 * t)) * vol
def bass(m, d, vol):
    t = T(d); s = np.sin(2 * np.pi * N(m) * t) + .25 * np.sin(2 * np.pi * 2 * N(m) * t)
    env = (1 - np.exp(-t * 120)) * np.exp(-t * .9); r = int(.08 * SR); env[-r:] *= np.linspace(1, 0, r)
    return s * env * vol
def kick(vol):
    t = T(.35); f = 48 * (1 + 2.2 * np.exp(-t * 30))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * vol
def snare(vol):  # rim suave
    t = T(.18); n = lp(rng.standard_normal(len(t)), .5) * np.exp(-t * 28)
    return (n * .7 + .3 * np.sin(2 * np.pi * 330 * t) * np.exp(-t * 40)) * vol
def hat(vol):
    t = T(.05); n = rng.standard_normal(len(t)); n = n - lp(n, .3)
    return n * np.exp(-t * 90) * vol
# Am9 – Fmaj7 – Cmaj7 – G6 (un compás de 4 tiempos cada uno)
CH = [([57, 60, 64, 71], 45), ([53, 57, 60, 64], 41), ([48, 52, 55, 59], 48), ([55, 59, 62, 64], 43)]
bar = 0; t = 0.0
while t < dur:
    notes, root = CH[bar % 4]
    for k, m in enumerate(notes): add(epiano(m, B * 4, .24), t + k * .018)          # acorde rasgueado suave
    add(epiano(notes[-1] + 12, B * 1.5, .09), t + B * 2.5)                             # adorno
    add(bass(root + 12, B * 1.8, .2), t); add(bass(root + 19, B * .9, .14), t + B * 2.5); add(bass(root + 12, B * .9, .14), t + B * 3.25)
    for q in range(4):
        tt = t + q * B
        if q in (0, 2): add(kick(.3), tt)
        if q in (1, 3): add(snare(.22), tt)
        add(hat(.10), tt + B / 2 + (B * .06 if q % 2 else 0)); add(hat(.06), tt)  # swing liviano
    bar += 1; t += B * 4
# vinilo: ruido muy bajo + pasa-bajos general para que suene "abrigado"
out += lp(rng.standard_normal(len(out)), .05) * .006
out = lp(out, .7)
fi = int(1.2 * SR); out[:fi] *= np.linspace(0, 1, fi)
fo = int(1.5 * SR); out[-fo:] *= np.linspace(1, 0, fo)
out = out / max(1e-9, np.abs(out).max()) * .8
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print("ok")
