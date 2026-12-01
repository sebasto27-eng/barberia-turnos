# Música y efectos 8-bit originales para video5 (sin derechos de terceros)
import numpy as np, wave, sys
SR = 44100; DUR = 20.0
out = np.zeros(int(SR * DUR))
def note(f): return 440 * 2 ** ((f - 69) / 12)
def sq(freq, dur, vol=.2, duty=.5, decay=6.0):
    t = np.arange(int(SR * dur)) / SR
    w = np.where((t * freq) % 1 < duty, 1.0, -1.0)
    env = np.exp(-t * decay) if decay else np.ones_like(t)
    a = int(.004 * SR); env[:a] *= np.linspace(0, 1, a)
    return w * env * vol
def tri(freq, dur, vol=.25):
    t = np.arange(int(SR * dur)) / SR
    w = 2 * np.abs(2 * ((t * freq) % 1) - 1) - 1
    env = np.ones_like(t); r = int(.02 * SR); env[-r:] = np.linspace(1, 0, r)
    return w * env * vol
def noise(dur, vol=.08, decay=40):
    t = np.arange(int(SR * dur)) / SR
    return np.random.uniform(-1, 1, len(t)) * np.exp(-t * decay) * vol
def add(sig, at):
    i = int(at * SR); j = min(len(out), i + len(sig)); out[i:j] += sig[: j - i]
BEAT = 60 / 150; E = BEAT / 2
# Nivel 1 (tenso, La menor): 0 – 6.6
bass1 = [45, 45, 41, 40]; arp1 = [[69, 72, 76], [69, 72, 76], [65, 69, 72], [64, 68, 71]]
t = 0
while t < 6.6:
    bar = int(t / (BEAT * 4)) % 4
    for k in range(8):
        tt = t + k * E
        if tt >= 6.6: break
        add(tri(note(bass1[bar]), E * .9, .22), tt)
        add(sq(note(arp1[bar][k % 3] + 12), E * .8, .07, .25, 9), tt)
        if k % 2: add(noise(.05, .05), tt)
    t += BEAT * 4
# Power-up (6.6 – 9.6): subida + arpegio brillante
for i in range(14): add(sq(note(60 + i * 2), .06, .12, .5, 3), 6.6 + i * .05)
for i, n in enumerate([72, 76, 79, 84, 88, 91, 96]): add(sq(note(n), .09, .14, .25, 4), 7.3 + i * .07)
for k in range(8): add(sq(note([84, 88, 91, 88][k % 4]), .12, .06, .5, 5), 8.0 + k * .18)
# Nivel 2 (alegre, Do mayor): 9.6 – 20
bass2 = [48, 43, 45, 41]; arp2 = [[72, 76, 79], [67, 71, 74], [69, 72, 76], [65, 69, 72]]
t = 9.6
while t < DUR:
    bar = int((t - 9.6) / (BEAT * 4)) % 4
    for k in range(8):
        tt = t + k * E
        if tt >= DUR - .3: break
        v = .6 if tt > 15.4 else 1
        add(tri(note(bass2[bar]), E * .9, .22 * v), tt)
        add(sq(note(arp2[bar][k % 3] + 12), E * .8, .07 * v, .25, 9), tt)
        if k % 2 == 0: add(noise(.04, .05 * v), tt)
    t += BEAT * 4
# Efectos
for i in range(12): add(sq(note(88), .05, .10, .5, 20), .4 + i * .5); add(sq(note(93), .05, .08, .5, 20), .45 + i * .5)
for k in range(12): add(sq(note(83), .07, .11, .5, 8), 9.8 + k * .45); add(sq(note(88), .18, .11, .5, 6), 9.87 + k * .45)
for i, n in enumerate([72, 76, 79, 84]): add(sq(note(n), .14, .15, .5, 4), 15.4 + i * .12)
add(sq(note(88), .7, .13, .5, 2.5), 15.9); add(tri(note(48), .9, .25), 15.9)
# fade final y normalizar
f = int(1.2 * SR); out[-f:] *= np.linspace(1, 0, f)
out = out / max(1e-9, np.abs(out).max()) * .85
pcm = (out * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("ok")
