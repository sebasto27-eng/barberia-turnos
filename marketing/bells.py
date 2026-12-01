# Timbre suave (campanita) en cada aparición de texto. Uso: python3 bells.py salida.wav duracion '[[t, fuerza], ...]'
import numpy as np, wave, sys, json
SR = 44100; dur = float(sys.argv[2]); ev = json.loads(sys.argv[3])
out = np.zeros(int(SR * dur))
def bell(f0, vol):
    t = np.arange(int(SR * 1.6)) / SR
    parts = [(1, 1, 3.2), (2.0, .35, 4.5), (2.76, .18, 6.0), (5.4, .06, 9.0)]
    s = sum(a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t * d) for r, a, d in parts)
    att = int(.006 * SR); s[:att] *= np.linspace(0, 1, att)
    return s * vol
def tick(vol):
    t = np.arange(int(SR * .08)) / SR
    return np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 60) * vol
for t, kind in ev:
    i = int(t * SR)
    s = bell(1320, .35) if kind == "b" else bell(1760, .22) if kind == "s" else bell(990, .4) + bell(1485, .2) if kind == "end" else tick(.25)
    j = min(len(out), i + len(s)); out[i:j] += s[: j - i]
# reverb liviano
rev = np.zeros_like(out)
for d, g in [(.045, .35), (.09, .22), (.16, .12)]:
    k = int(d * SR); rev[k:] += out[:-k] * g
out = out + rev
out = out / max(1e-9, np.abs(out).max()) * .7
f = int(.8 * SR); out[-f:] *= np.linspace(1, 0, f)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print("ok")
