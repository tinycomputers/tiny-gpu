"""Synthesize music bed + SFX kit (deterministic, no downloads)."""
import numpy as np, wave, os
SR = 44100
rng = np.random.default_rng(7)
def save(name, x, stereo=False):
    x = np.clip(x, -1, 1)
    if x.ndim == 1: x = np.stack([x, x], 1)
    pcm = (x * 32767).astype("<i2")
    with wave.open(name, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
def t(d): return np.arange(int(SR * d)) / SR
def env(n, a=0.005, r=0.2, curve=3):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    nr = min(n, int(r * SR)); e[-nr:] *= np.linspace(1, 0, nr) ** curve; return e
def lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y
def sine(f, d, ph=0): return np.sin(2 * np.pi * f * t(d) + ph)
os.makedirs("public/sfx", exist_ok=True)

# --- SFX ---
d = 0.7; n = int(SR * d); tt = t(d)
noise = rng.standard_normal(n)
sweep = np.cumsum(np.linspace(300, 5000, n) ** 1) / SR
whoosh = noise * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
# crude band shaping: moving lowpass via mixing
w = np.zeros(n); blocks = 40
for b in range(blocks):
    s, e = b * n // blocks, (b + 1) * n // blocks
    fc = 400 + 5000 * (b / blocks) ** 1.5
    w[s:e] = lp(whoosh[s:e], fc)
save("public/sfx/whoosh.wav", w / np.abs(w).max() * 0.7)

x = sine(880, 0.25) * np.exp(-tt[:int(SR*.25)] * 22) ; x = x * env(len(x), .001, .1)
pop = sine(520, .18) * np.exp(-t(.18) * 26) + 0.4 * sine(1040, .18) * np.exp(-t(.18) * 40)
save("public/sfx/pop.wav", pop * 0.8)
tick = sine(1800, .05) * np.exp(-t(.05) * 90) + 0.3 * rng.standard_normal(int(SR*.05)) * np.exp(-t(.05) * 120)
save("public/sfx/tick.wav", tick * 0.5)
dd = 1.2; k = sine(60 * np.exp(-t(dd) * 2.2) + 38, dd)  # thump
ph = np.cumsum(2 * np.pi * (38 + 90 * np.exp(-t(dd) * 18)) / SR)
hit = np.sin(ph) * np.exp(-t(dd) * 3.2)
save("public/sfx/hit.wav", hit * 0.9)
dr = 1.6; n = int(SR * dr); r = rng.standard_normal(n) * np.linspace(0, 1, n) ** 2.5
rb = np.zeros(n)
for b in range(32):
    s, e = b * n // 32, (b + 1) * n // 32; rb[s:e] = lp(r[s:e], 300 + 6000 * (b / 32) ** 2)
save("public/sfx/riser.wav", rb / np.abs(rb).max() * 0.55)
sh = sum(sine(f, 1.4) * np.exp(-t(1.4) * 2.4) / (i + 1) for i, f in enumerate([1318.5, 1568, 1975.5, 2637, 3136]))
save("public/sfx/shimmer.wav", sh / np.abs(sh).max() * 0.55)

# --- Music: 90 BPM, A minor, Am-F-C-G ---
BPM = 90; beat = 60 / BPM; bars = 31; total = bars * 4 * beat  # ~82s cap, trimmed later
N = int(SR * (total + 3)); L = np.zeros(N); R = np.zeros(N)
def add(x, at, pan=0.5, g=1.0):
    i = int(at * SR); e = min(N, i + len(x)); x = x[: e - i] * g
    L[i:e] += x * (1 - pan) * 1.4; R[i:e] += x * pan * 1.4
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
roots = [45, 41, 36, 43]
for bar in range(bars):
    c = chords[bar % 4]; at = bar * 4 * beat
    # pad: detuned saws via sines
    dur = 4 * beat
    pad = np.zeros(int(SR * dur))
    for m in c:
        for det in (-0.4, 0.4):
            f = mid(m + 12) * (1 + det / 100); tt_ = t(dur)
            pad += (np.sin(2 * np.pi * f * tt_) + 0.3 * np.sin(4 * np.pi * f * tt_)) * 0.05
    pad *= env(len(pad), 0.9, 1.2, 1.5)
    add(pad, at, 0.5)
    # bass
    bs = sine(mid(roots[bar % 4]), dur) * env(int(SR * dur), .02, .5, 1.5) * 0.28
    add(bs, at, 0.5)
    for b in range(4):
        # soft kick
        kk = np.sin(np.cumsum(2 * np.pi * (45 + 80 * np.exp(-t(.35) * 25)) / SR)) * np.exp(-t(.35) * 9) * 0.5
        if bar >= 1: add(kk, at + b * beat, 0.5)
        # hat on off-beat
        if bar >= 2:
            h = rng.standard_normal(int(SR * .05)) * np.exp(-t(.05) * 80) * 0.05
            add(h, at + b * beat + beat / 2, 0.6)
    # arp 8ths
    if bar >= 1:
        notes = [c[0] + 12, c[1] + 12, c[2] + 12, c[1] + 24, c[2] + 12, c[1] + 12, c[0] + 24, c[1] + 12]
        for i, m in enumerate(notes):
            nt = sine(mid(m), .4) * np.exp(-t(.4) * 9) * 0.07
            add(nt, at + i * beat / 2, 0.25 + 0.5 * (i % 2), 1.0)
mx = max(np.abs(L).max(), np.abs(R).max()); out = np.stack([L, R], 1) / mx * 0.9
dur = 80.0; n = int(SR * dur); out = out[:n]
fade = np.ones(n); fade[-int(SR * 3):] = np.linspace(1, 0, int(SR * 3)); fade[:int(SR * 1.2)] = np.linspace(0, 1, int(SR * 1.2))
save("public/audio/music.wav", out * fade[:, None])
print("done")
