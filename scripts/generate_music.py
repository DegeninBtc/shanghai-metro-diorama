import os
import wave
import numpy as np

SR = 48000
DURATION = 32.0
N_SAMPLES = int(SR * DURATION)
BPM = 120.0
BEAT_SEC = 60.0 / BPM  # Exactly 0.500s per beat, 2.000s per bar!


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


def add_stereo(buf_l, buf_r, sig, start_sec, pan=0.0, gain=1.0):
    idx = int(start_sec * SR)
    if idx >= N_SAMPLES or idx + len(sig) <= 0:
        return
    src_start = max(0, -idx)
    dst_start = max(0, idx)
    length = min(len(sig) - src_start, N_SAMPLES - dst_start)
    if length <= 0:
        return
    angle = (pan + 1.0) * 0.25 * np.pi
    gl = np.cos(angle) * gain
    gr = np.sin(angle) * gain
    chunk = sig[src_start:src_start + length]
    buf_l[dst_start:dst_start + length] += chunk * gl
    buf_r[dst_start:dst_start + length] += chunk * gr


def synth_rhodes_stab(midi, dur_sec, vel=0.7):
    n = int((dur_sec + 0.9) * SR)
    t = np.arange(n) / SR
    f = midi_to_hz(midi)
    env = (1.0 - np.exp(-t * 140.0)) * np.exp(-t * 2.1)
    bell = np.exp(-t * 18.0)
    sig = (
        0.68 * np.sin(2 * np.pi * f * t)
        + 0.24 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 2.4)
        + 0.10 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 3.8)
        + 0.16 * np.sin(2 * np.pi * 7 * f * t) * bell
    )
    return sig * env * vel


def synth_guzheng_pluck(midi, dur_sec, vel=0.78, bend_semis=0.0):
    n = int((dur_sec + 1.0) * SR)
    t = np.arange(n) / SR
    f0 = midi_to_hz(midi)
    pitch_mult = (2.0 ** (bend_semis * np.exp(-t * 14.0) / 12.0)) * (
        1.0 + 0.0028 * np.sin(2 * np.pi * 6.0 * t) * (1.0 - np.exp(-t * 5.0))
    )
    phase = 2 * np.pi * np.cumsum(f0 * pitch_mult) / SR
    attack = 1.0 - np.exp(-t * 320.0)
    sig = (
        0.58 * np.sin(phase) * np.exp(-t * 2.0)
        + 0.30 * np.sin(2 * phase) * np.exp(-t * 3.0)
        + 0.16 * np.sin(3 * phase) * np.exp(-t * 4.5)
        + 0.09 * np.sin(4 * phase) * np.exp(-t * 6.5)
    )
    return sig * attack * vel


def synth_funk_bass(midi, dur_sec, vel=0.85):
    n = int((dur_sec + 0.22) * SR)
    t = np.arange(n) / SR
    f = midi_to_hz(midi)
    env = (1.0 - np.exp(-t * 150.0)) * np.exp(-t * 4.2)
    sig = (
        0.78 * np.sin(2 * np.pi * f * t)
        + 0.34 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 5.5)
        + 0.14 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 9.0)
    )
    return sig * env * vel


def synth_punchy_kick(vel=0.75):
    n = int(0.28 * SR)
    t = np.arange(n) / SR
    freq = 46.0 + 115.0 * np.exp(-t * 36.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    click = np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 240.0) * 0.2
    env = np.exp(-t * 13.5)
    return (np.sin(phase) * env + click) * vel


def synth_snare(vel=0.45, rng=None):
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 210 * t) * np.exp(-t * 28.0) * 0.55
    noise = rng.standard_normal(n)
    hp = np.diff(noise, prepend=0.0)
    snap = hp * np.exp(-t * 22.0) * 0.65
    return (body + snap) * vel


def synth_hihat(dur=0.07, vel=0.16, rng=None):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    hp = np.diff(np.diff(noise, prepend=0.0), prepend=0.0)
    env = np.exp(-t * (28.0 / max(dur, 0.04)))
    return hp * env * vel * 0.5


def synth_cut_impact(vel=0.55, rng=None):
    """Crisp beat-drop cinematic sub + airy cymbal shimmer for camera cuts (卡点音效)."""
    n = int(0.65 * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (55.0 + 60.0 * np.exp(-t * 16.0)) * t) * np.exp(-t * 7.0) * 0.75
    noise = rng.standard_normal(n)
    shimmer = np.diff(noise, prepend=0.0) * np.exp(-t * 6.5) * 0.22
    return (sub + shimmer) * vel


def synth_riser(dur=0.5, vel=0.22, rng=None):
    """Short reverse whoosh leading right into a downbeat camera cut."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    hp = np.diff(noise, prepend=0.0)
    env = (t / dur) ** 2.6
    return hp * env * vel * 0.5


def apply_stereo_reverb(buf_l, buf_r, mix=0.22):
    out_l = buf_l.copy()
    out_r = buf_r.copy()
    taps_l = [(0.031, 0.24), (0.067, 0.18), (0.113, 0.13), (0.179, 0.09)]
    taps_r = [(0.037, 0.23), (0.073, 0.17), (0.127, 0.12), (0.193, 0.08)]
    wet_l = np.zeros_like(buf_l)
    wet_r = np.zeros_like(buf_r)
    for d, g in taps_l:
        k = int(d * SR)
        wet_l[k:] += buf_l[:-k] * g + buf_r[:-k] * (g * 0.3)
    for d, g in taps_r:
        k = int(d * SR)
        wet_r[k:] += buf_r[:-k] * g + buf_l[:-k] * (g * 0.3)
    kernel = np.ones(7) / 7.0
    wet_l = np.convolve(wet_l, kernel, mode='same')
    wet_r = np.convolve(wet_r, kernel, mode='same')
    return out_l + wet_l * mix, out_r + wet_r * mix


def main():
    rng = np.random.default_rng(202608)
    buf_l = np.zeros(N_SAMPLES, dtype=np.float64)
    buf_r = np.zeros(N_SAMPLES, dtype=np.float64)

    # Upbeat Shanghai Nu-Jazz / City-Pop Progression (16 bars @ 120 BPM = 32.0s)
    chords = [
        (50, [62, 65, 69, 72, 76]),  # Dm9
        (43, [59, 64, 65, 69, 74]),  # G13
        (48, [60, 64, 67, 71, 74]),  # Cmaj9
        (45, [57, 61, 67, 69, 73]),  # A7 (Shanghai neon turnaround)
    ]

    # Syncopated Pentatonic Shanghai Melody (1 bar = 4 beats, lively rhythm!)
    melody_a = [
        [(0.0, 74, 0.6, 0.72, -0.3), (0.75, 76, 0.5, 0.65, 0.0), (1.5, 77, 0.75, 0.75, 0.25), (2.5, 81, 0.6, 0.72, 0.0), (3.25, 79, 0.6, 0.65, 0.0)],
        [(0.0, 76, 0.75, 0.72, 0.0), (1.0, 74, 0.5, 0.64, 0.0), (1.75, 72, 0.75, 0.68, 0.0), (2.75, 69, 1.0, 0.72, -0.4)],
        [(0.0, 72, 0.6, 0.68, 0.0), (0.75, 74, 0.5, 0.65, 0.0), (1.5, 76, 0.75, 0.74, 0.3), (2.5, 79, 0.6, 0.76, 0.0), (3.25, 81, 0.6, 0.72, 0.0)],
        [(0.0, 84, 0.8, 0.78, -0.4), (1.0, 81, 0.6, 0.70, 0.0), (2.0, 79, 0.6, 0.68, 0.0), (2.75, 76, 1.0, 0.72, 0.0)],
    ]

    melody_b = [
        [(0.0, 81, 0.6, 0.74, 0.0), (0.5, 84, 0.5, 0.70, 0.0), (1.25, 86, 0.75, 0.78, -0.3), (2.25, 84, 0.6, 0.70, 0.0), (3.0, 81, 0.8, 0.72, 0.0)],
        [(0.0, 79, 0.6, 0.72, 0.0), (0.75, 76, 0.6, 0.68, 0.0), (1.5, 74, 0.75, 0.70, 0.0), (2.5, 76, 0.5, 0.65, 0.0), (3.25, 79, 0.6, 0.70, 0.0)],
        [(0.0, 81, 0.75, 0.74, 0.3), (1.0, 79, 0.5, 0.66, 0.0), (1.75, 76, 0.75, 0.72, 0.0), (2.75, 74, 0.9, 0.68, 0.0)],
        [(0.0, 76, 0.6, 0.70, 0.0), (0.75, 79, 0.6, 0.72, 0.0), (1.5, 81, 0.8, 0.76, -0.3), (2.75, 76, 0.9, 0.70, 0.0)],
    ]

    # Exact camera cut timestamps (aligned to bars!) for beat-drop impacts & risers
    cut_times = [4.0, 8.0, 12.0, 18.0, 22.0, 26.0]
    for ct in cut_times:
        add_stereo(buf_l, buf_r, synth_riser(0.42, 0.24, rng), ct - 0.42, pan=0.0, gain=0.9)
        add_stereo(buf_l, buf_r, synth_cut_impact(0.46, rng), ct, pan=0.0, gain=0.95)

    # Opening punch right at t=0.0s (no slow fade-in!)
    add_stereo(buf_l, buf_r, synth_cut_impact(0.42, rng), 0.0, pan=0.0, gain=0.9)

    for bar in range(16):
        bar_t = bar * 2.0
        bass_root, chord_notes = chords[bar % 4]

        # 1. Punchy Rhodes Nu-Jazz chord stabs on beat 1 and syncopated 2.5
        for idx, m in enumerate(chord_notes):
            add_stereo(buf_l, buf_r, synth_rhodes_stab(m, 1.1, 0.28), bar_t + idx * 0.015, pan=-0.28 + idx * 0.14, gain=0.65)
            add_stereo(buf_l, buf_r, synth_rhodes_stab(m, 0.7, 0.21), bar_t + 2.5 * BEAT_SEC + idx * 0.012, pan=0.22 - idx * 0.1, gain=0.6)

        # 2. Bouncy Shanghai City-Pop Bassline
        bass_hits = [
            (0.0, bass_root, 0.45, 0.62),
            (1.0, bass_root, 0.35, 0.48),
            (1.5, bass_root + 12, 0.4, 0.52),
            (2.5, bass_root + 7, 0.45, 0.54),
            (3.25, bass_root + 5, 0.45, 0.50),
        ]
        for bo, bm, bd, bv in bass_hits:
            add_stereo(buf_l, buf_r, synth_funk_bass(bm, bd * BEAT_SEC, bv), bar_t + bo * BEAT_SEC, pan=-0.04, gain=0.88)

        # 3. Crisp Four-on-the-Floor + Syncopated Jazz Groove Drums
        for b in range(4):
            bt = bar_t + b * BEAT_SEC
            # Kick on 1, 2.5, 3
            if b in (0, 2):
                add_stereo(buf_l, buf_r, synth_punchy_kick(0.68), bt, pan=0.0, gain=0.85)
            if b == 1:
                add_stereo(buf_l, buf_r, synth_punchy_kick(0.45), bt + 0.5 * BEAT_SEC, pan=0.0, gain=0.78)
            # Crisp snare/clap on 2 & 4
            if b in (1, 3):
                add_stereo(buf_l, buf_r, synth_snare(0.40, rng), bt, pan=-0.08, gain=0.82)
            # 8th-note hi-hats for driving modern rhythm
            add_stereo(buf_l, buf_r, synth_hihat(0.06, 0.14, rng), bt, pan=0.32, gain=0.8)
            add_stereo(buf_l, buf_r, synth_hihat(0.09, 0.19, rng), bt + 0.5 * BEAT_SEC, pan=0.35, gain=0.8)

        # 4. Sparkling Pentatonic Shanghai Guzheng/Vibe Melody
        mset = melody_a if (bar // 4) % 2 == 0 else melody_b
        for bo, mm, bd, mv, bend in mset[bar % 4]:
            add_stereo(buf_l, buf_r, synth_guzheng_pluck(mm, bd * BEAT_SEC, mv, bend), bar_t + bo * BEAT_SEC, pan=0.18, gain=0.62)

    # Final crisp chord hit at 30.0s (last bar)
    for idx, m in enumerate([50, 62, 65, 69, 72, 76, 81]):
        add_stereo(buf_l, buf_r, synth_rhodes_stab(m, 2.0, 0.26), 30.0 + idx * 0.02, pan=-0.3 + idx * 0.1, gain=0.65)

    # Reverb
    buf_l, buf_r = apply_stereo_reverb(buf_l, buf_r, mix=0.22)

    # Very quick clean fade-in (0.04s click-free) and smooth 1.2s ending fade
    fi = int(0.04 * SR)
    fo = int(1.2 * SR)
    buf_l[:fi] *= np.linspace(0.0, 1.0, fi)
    buf_r[:fi] *= np.linspace(0.0, 1.0, fi)
    buf_l[-fo:] *= np.linspace(1.0, 0.0, fo) ** 1.6
    buf_r[-fo:] *= np.linspace(1.0, 0.0, fo) ** 1.6

    # Warm analog limiting & normalize to -1.2 dBFS
    buf_l = np.tanh(buf_l * 1.22)
    buf_r = np.tanh(buf_r * 1.22)
    peak = max(np.max(np.abs(buf_l)), np.max(np.abs(buf_r)), 1e-6)
    scale = 0.87 / peak
    buf_l *= scale
    buf_r *= scale

    out_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'output')
    os.makedirs(out_dir, exist_ok=True)
    out_wav = os.path.join(out_dir, 'shanghai_night_jazz.wav')

    stereo = np.stack([buf_l, buf_r], axis=-1)
    pcm16 = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)

    with wave.open(out_wav, 'wb') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print(f"Generated 120 BPM beat-synced Shanghai soundtrack: {out_wav} ({DURATION:.1f}s)")


if __name__ == '__main__':
    main()
