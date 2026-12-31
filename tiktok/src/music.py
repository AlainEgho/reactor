# The score: an original battle march, 120 beats a minute, made from nothing but numpy. Writes work/music.wav (48 kHz stereo, 30 s).
# Bars are two seconds long, so every cut of the film falls on a bar line.
import numpy as np, wave
SR = 48000; LEN = 30.0; N = int(SR * LEN); rng = np.random.default_rng(4)
L = np.zeros(N + SR * 4); R = np.zeros(N + SR * 4); WET = np.zeros(N + SR * 4)

def add(x, t, vol=1.0, pan=0.0, wet=0.2):
    i = int(t * SR)
    if i < 0 or i >= N: return
    n = min(len(x), len(L) - i); x = x[:n] * vol
    L[i:i + n] += x * np.cos((pan + 1) * np.pi / 4) * 1.2; R[i:i + n] += x * np.sin((pan + 1) * np.pi / 4) * 1.2; WET[i:i + n] += x * wet

def T(s): return np.arange(int(s * SR)) / SR
def fft_filter(x, lo=0, hi=1e9, soft=.25):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    g = np.ones_like(f)
    if lo > 0: g *= 1 / (1 + (lo / f) ** 4)
    if hi < 2e4: g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))
def noise(s, lo=0, hi=1e9): return fft_filter(rng.standard_normal(int(s * SR)), lo, hi)
def hz(m): return 440 * 2 ** ((m - 69) / 12)

# ---------- Drums ----------
def taiko(p=1.0, big=True):
    t = T(1.4 if big else .6); f = (48 if big else 82) * p; ph = 2 * np.pi * np.cumsum(f * (1 + 1.9 * np.exp(-t * 34))) / SR
    body = np.sin(ph) * np.exp(-t * (3.6 if big else 9)) + .35 * np.sin(ph * 1.59) * np.exp(-t * 11)
    slap = noise(len(t) / SR, 250, 2600)[:len(t)] * np.exp(-t * 42) * .8
    return np.tanh((body + slap) * 1.7) * .8
def snare():
    t = T(.28); return np.tanh((noise(.28, 900, 9000)[:len(t)] * np.exp(-t * 17) * 1.0 + np.sin(2 * np.pi * 205 * t) * np.exp(-t * 26) * .7) * 1.4) * .5
def hat(o=False):
    s = .22 if o else .05; t = T(s); return noise(s, 7500)[:len(t)] * np.exp(-t * (14 if o else 75)) * .35
def clap():
    t = T(.3); e = sum(np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0, .011, .023)) * .5 + np.exp(-t * 14) * .5; return noise(.3, 800, 7000)[:len(t)] * e * .5
def crash():
    t = T(2.6); return noise(2.6, 3200, 15000)[:len(t)] * np.exp(-t * 1.7) * .33
def impact():
    t = T(2.6); f = 32 + 95 * np.exp(-t * 7); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.7); return np.tanh((x * 1.5 + noise(2.6, 30, 420)[:len(t)] * np.exp(-t * 3.2) * 1.4) * 1.3) * .85

# ---------- Tones ----------
def saw(f, t, det=0): return 2 * ((f * (1 + det) * t + rng.random()) % 1) - 1
def brass(m, s, bright=5.0):  # a section: several saws, a filter that opens as the note swells
    t = T(s + .18); f = hz(m); x = sum(saw(f, t, d) for d in (-.006, -.0025, 0, .003, .0065)) / 5
    a = fft_filter(x, 40, f * 2.2); b = fft_filter(x, 40, f * bright); sw = np.clip(t / .07, 0, 1) * np.exp(-t * 1.1)
    env = np.clip(t / .025, 0, 1) * np.where(t < s, 1 - .25 * t / s, .75 * np.exp(-(t - s) * 28)); return (a * (1 - sw) + b * sw) * env
def strings(m, s=.12):  # short bow strokes
    t = T(s + .1); f = hz(m); x = sum(saw(f, t, d) for d in (-.005, 0, .005)) / 3; return fft_filter(x, 120, min(5200, f * 9)) * np.clip(t / .006, 0, 1) * np.exp(-t * 13)
def pad(m, s):
    t = T(s); f = hz(m); x = sum(saw(f, t, d) for d in (-.008, -.003, .002, .007)) / 4; return fft_filter(x, 60, 1300) * np.minimum(1, t / .3) * np.minimum(1, (s - t) / .3)
def bass(m, s):
    t = T(s); f = hz(m); return np.tanh((np.sin(2 * np.pi * f * t) + .45 * fft_filter(saw(f, t), 30, 600)) * 1.4) * np.minimum(1, t / .006) * np.minimum(1, (s - t) / .03) * np.exp(-t * 1.6)
def riser(s):
    t = T(s); k = t / s; n = rng.standard_normal(len(t)); lo = fft_filter(n, 300, 1500); hi = fft_filter(n, 2500, 9000); f = 180 * 2 ** (k * 2.6)
    return (lo * (1 - k) + hi * k) * k ** 2 * .5 + np.sin(2 * np.pi * np.cumsum(f) / SR) * k ** 2.4 * .22
def braam(m, s=2.0):
    t = T(s); x = sum(saw(hz(m + o), t, d) for o in (0, 12, 7) for d in (-.007, .006)) / 6; a = np.tanh(fft_filter(x, 28, 850) * 3.2); return a * np.minimum(1, t / .02) * np.exp(-t * 1.35)

# ---------- The arrangement ----------
BEAT = .5; TK, TKs, SN, CL = taiko(), taiko(1.0, False), snare(), clap()
# D minor: Dm  Bb  F  C  — one chord a bar; then up a step for the finale, in the major.
CH = {'Dm': (38, [62, 65, 69]), 'Bb': (34, [62, 65, 70]), 'F': (41, [60, 65, 69]), 'C': (36, [60, 64, 67]), 'Gm': (43, [62, 67, 70]), 'A': (33, [61, 64, 69]), 'D': (38, [62, 66, 69]), 'G': (43, [62, 67, 71]), 'E': (40, [64, 68, 71])}
bars = [None, None, 'Dm', 'Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'A', 'D', 'G', 'D']

# 0-4: suspense. A clock, a low pulse, then silence before the mine goes off at 3.0.
for i in range(6): add(TKs, i * .5, .34 + .05 * i, wet=.5)
for i in range(11): add(hat(), i * .25, .5 if i % 2 else .9, .3 * (-1) ** i)
for i in range(22): add(strings(62 if i % 4 else 65, .1), i * .125, .1 + .012 * i, .25)
add(pad(38, 3.0), 0, .5, wet=.5); add(pad(45, 3.0), 0, .25, wet=.5); add(riser(1.4), 1.55, .55)
add(impact(), 3.0, 1.0, wet=.6); add(crash(), 3.0, .5, wet=.5); add(riser(.75), 3.25, .5)
for i, v in enumerate((.35, .5, .65, .85)): add(SN, 3.5 + i * .125, v)

ost = [0, 0, 2, 0, 1, 0, 2, 1]
for b in range(2, 15):
    t0 = b * 2.0; root, ch = CH[bars[b]]; last = b == 14; soft = b == 3; hot = 4 <= b < 11; fin = b >= 12
    if b == 11:  # 22-24: the flag. The band holds its breath and climbs.
        for i in range(16): add(TKs if i < 8 else SN, t0 + i * .125, .25 + i * .035)
        add(riser(1.95), t0, .95); add(pad(root + 12, 2.0), t0, .6, wet=.5); add(pad(root + 19, 2.0), t0, .4, wet=.5)
        for i in range(16): add(strings(ch[ost[i % 8]] + (12 if i >= 8 else 0)), t0 + i * .125, .3 + i * .012, .3)
        continue
    # drums
    hits = [(0, 1), (.75, .7), (1.0, .85), (1.5, .6), (1.75, .7)] if not soft else [(0, .9), (1.0, .7), (1.5, .6), (1.75, .7)]
    if last: hits = [(0, 1), (.5, .7), (1.0, 1)]
    for d, v in hits: add(TK, t0 + d, v * .95, wet=.22)
    if not last:
        for d in (.5, 1.5): add(CL if hot or fin else SN, t0 + d, .75 if not soft else .45, wet=.25)
        for i in range(8): add(hat(i % 4 == 2), t0 + i * .25 + (.125 if hot and i % 2 else 0), .55, .25 * (-1) ** i)
        for d, v in ((.25, .3), (.625, .35), (1.25, .35), (1.375, .3), (1.875, .5)): add(TKs, t0 + d, v, -.35, .3)
    add(crash(), t0, .42 if not soft else .2, .2 * (-1) ** b, .5)
    # low end
    for i in range(8 if not last else 2):
        if i in (0, 1, 3, 4, 6, 7): add(bass(root if i % 4 != 3 else root + 12, .22), t0 + i * .25, .42, wet=0)
    # strings run in sixteenths
    for i in range(16 if not last else 8): add(strings(ch[ost[i % 8]] + (12 if (hot and b % 2) or fin else 0)), t0 + i * .125, (.42 if i % 4 == 0 else .29) * (.7 if soft else 1), .35 if i % 2 else -.1, .3)
    for m in ch: add(pad(m, 2.0 if not last else 2.4), t0, .16 if not fin else .24, wet=.5)

# The tune, on the horns.
def tune(notes, t0, vol=.42, up=0):
    t = t0
    for m, d in notes:
        if m: add(brass(m + up, d * .92), t, vol, -.15, .4); add(brass(m + up - 12, d * .92, 4), t, vol * .7, .2, .3)
        t += d
add(braam(26, 2.2), 4.0, .75, wet=.4); add(braam(26, 2.2), 8.0, .55, wet=.4)
tune([(62, .75), (69, .25), (69, .5), (67, .25), (65, .25), (67, .75), (65, .25), (62, 1.0)], 4.0)
tune([(70, .75), (69, .25), (67, .5), (65, .5), (69, .75), (67, .25), (65, 1.0)], 8.0)
tune([(67, .75), (72, .25), (71, .5), (67, .5), (69, 1.0), (65, .5), (62, .5)], 12.0)
tune([(70, .75), (72, .25), (74, 1.0), (74, .5), (72, .25), (70, .25), (67, 1.0)], 16.0)
tune([(69, .5), (73, .5), (76, 1.0)], 20.0)
tune([(74, .75), (81, .25), (81, .5), (79, .25), (78, .25), (79, .75), (78, .25), (76, .5), (79, .5)], 24.0, .5)
tune([(78, .5), (74, .5), (74, 1.4)], 28.0, .5)
add(impact(), 4.0, .8, wet=.5); add(impact(), 18.0, .5); add(impact(), 24.0, 1.0, wet=.6); add(impact(), 28.0, .8, wet=.6); add(impact(), 29.0, .7, wet=.6)
for b in (10.0, 12.0, 14.0, 16.0): add(riser(.5), b - .5, .4)

# ---------- Room and glue ----------
ir_n = int(1.7 * SR); d = np.exp(-np.arange(ir_n) / SR * 3.6); M = 1 << int(np.ceil(np.log2(len(WET) + ir_n)))
for ch_, seed in ((L, 1), (R, 2)):
    ir = fft_filter(np.random.default_rng(seed).standard_normal(ir_n) * d, 180, 6000); ch_ += np.fft.irfft(np.fft.rfft(WET, M) * np.fft.rfft(ir, M), M)[:len(ch_)] * .028
x = np.stack([L[:N], R[:N]], 1); x /= np.percentile(np.abs(x), 99.7); x = np.tanh(x * 1.05) * .86
fade = np.ones(N); k = int(.35 * SR); fade[-k:] = np.linspace(1, 0, k) ** 1.5; x *= fade[:, None]
with wave.open('D:/supa/tiktok/work/music.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
print('music ok', len(x) / SR, 'peak', np.abs(x).max().round(3), 'rms by bar', [round(float(np.sqrt((x[i * SR * 2:(i + 1) * SR * 2] ** 2).mean())), 2) for i in range(15)])
