"""Generate original, royalty-free cosmic DSP audio assets for My DEPI's Journey - Hassan.

Produces eight bespoke MP3 files in public/sounds/ (zero files copied from other repos):
  - charge.mp3      : Hero completion ring charge-up sweep + 11 milestone ticks + completion chord
  - hover.mp3       : Delicate frosted-glass crystalline hover tick
  - click.mp3       : Tactile holographic click + soft sub body (used for nav/UI buttons)
  - theme-light.mp3 : Radiant ascending sunrise prism chime for switching to Light Mode
  - theme-dark.mp3  : Velvety descending cosmic twilight chord for switching to Dark Mode
  - flip-open.mp3   : Stereo L->R cosmic air whoosh + ascending resonance for 3D card flip
  - flip-close.mp3  : Stereo R->L cosmic air whoosh + descending resonance for 3D card return
  - ambience.mp3    : Seamless 24-second stereo deep-space ambient synth pad (D minor 9)
"""

from __future__ import annotations

import shutil
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "sounds"
OUT.mkdir(parents=True, exist_ok=True)


def write_wav(path: Path, samples: np.ndarray, sample_rate: int) -> None:
    """Write mono (N,) or stereo (N, 2) float32/64 signal in [-1, 1] as 16-bit PCM WAV."""
    arr = np.asarray(samples, dtype=np.float64)
    peak = float(np.max(np.abs(arr))) if arr.size else 1.0
    if peak > 0.96:
        arr = arr * (0.94 / peak)
    arr = np.clip(arr, -1.0, 1.0)
    pcm = (arr * 32767.0).astype("<i2")
    channels = 1 if pcm.ndim == 1 else pcm.shape[1]
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm.tobytes())


def simple_reverb(stereo: np.ndarray, sr: int, mix: float = 0.28) -> np.ndarray:
    """Lightweight multi-tap feedback delay reverb for crystalline spatial depth."""
    out = stereo.copy()
    delays = [
        (int(sr * 0.029), 0.34, 0.24),
        (int(sr * 0.047), 0.24, 0.32),
        (int(sr * 0.071), 0.22, 0.18),
        (int(sr * 0.103), 0.14, 0.16),
    ]
    wet = np.zeros_like(stereo)
    for d, gl, gr in delays:
        if d < len(stereo):
            wet[d:, 0] += stereo[:-d, 0] * gl + stereo[:-d, 1] * (gr * 0.35)
            wet[d:, 1] += stereo[:-d, 1] * gr + stereo[:-d, 0] * (gl * 0.35)
    return out * (1.0 - mix) + wet * mix


def gen_hover(sr: int = 32000) -> np.ndarray:
    dur = 0.085
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    env = np.minimum(t / 0.004, 1.0) * np.exp(-t / 0.019)
    # Soft pitch glide up for tactile glass sparkle
    phase1 = 2 * np.pi * (1174.66 * t + 140.0 * (t**2) / dur)
    phase2 = 2 * np.pi * (2349.32 * t + 260.0 * (t**2) / dur)
    sig = (0.68 * np.sin(phase1) + 0.26 * np.sin(phase2)) * env * 0.42
    return sig


def gen_click(sr: int = 32000) -> np.ndarray:
    dur = 0.14
    t = np.linspace(0, dur, int(sr * dur), endpoint=False)
    # Warm sub thump (155Hz -> 62Hz)
    sub_env = np.minimum(t / 0.003, 1.0) * np.exp(-t / 0.024)
    sub_phase = 2 * np.pi * (62.0 * t + 93.0 * 0.022 * (1.0 - np.exp(-t / 0.022)))
    sub = np.sin(sub_phase) * sub_env * 0.48

    # Crisp glassy harmonic ping (D5 + A5)
    ping_env = np.minimum(t / 0.0025, 1.0) * np.exp(-t / 0.036)
    ping = (
        0.55 * np.sin(2 * np.pi * 587.33 * t)
        + 0.32 * np.sin(2 * np.pi * 880.0 * t)
        + 0.14 * np.sin(2 * np.pi * 1760.0 * t) * np.exp(-t / 0.015)
    ) * ping_env * 0.45
    return sub + ping


def gen_theme_light(sr: int = 44100) -> np.ndarray:
    """Radiant ascending sunrise prism chime for switching into Light Mode."""
    dur = 0.44
    n = int(sr * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    stereo = np.zeros((n, 2), dtype=np.float64)

    # Bright upward crystalline arpeggio (A4 -> E5 -> B5 -> E6 -> A6 shimmer)
    notes = [
        (0.00, 440.00, 0.28, 0.28),   # A4
        (0.042, 659.25, 0.34, 0.72),  # E5
        (0.088, 987.77, 0.32, 0.34),  # B5
        (0.136, 1318.51, 0.26, 0.68), # E6
        (0.184, 1760.00, 0.16, 0.50), # A6 sunlit sparkle
    ]
    for offset, freq, amp, pan in notes:
        mask = t >= offset
        tt = t[mask] - offset
        env = np.minimum(tt / 0.005, 1.0) * np.exp(-tt / 0.115)
        tone = (
            0.66 * np.sin(2 * np.pi * freq * tt)
            + 0.25 * np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt / 0.045)
            + 0.09 * np.sin(2 * np.pi * freq * 3.0 * tt) * np.exp(-tt / 0.024)
        ) * env * amp
        stereo[mask, 0] += tone * (1.0 - pan * 0.45)
        stereo[mask, 1] += tone * (0.55 + pan * 0.45)

    # Airy upward glide underneath
    swell_env = np.sin(np.pi * np.clip(t / 0.30, 0.0, 1.0)) ** 1.4
    glide_f = 261.63 * (2.25 ** np.clip(t / 0.30, 0.0, 1.0))
    phase = 2 * np.pi * np.cumsum(glide_f) / sr
    stereo[:, 0] += np.sin(phase) * swell_env * 0.12
    stereo[:, 1] += np.sin(phase * 1.003) * swell_env * 0.12

    fade_out = np.clip((dur - t) / 0.045, 0.0, 1.0)
    stereo *= fade_out[:, None]
    return simple_reverb(stereo, sr, mix=0.36)


def gen_theme_dark(sr: int = 44100) -> np.ndarray:
    """Velvety descending cosmic twilight chord for switching into Dark Mode."""
    dur = 0.48
    n = int(sr * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    stereo = np.zeros((n, 2), dtype=np.float64)

    # Warm, deep descending nocturnal voicing (E5 -> B4 -> E4 -> B3 -> A2 sub anchor)
    notes = [
        (0.00, 659.25, 0.26, 0.68),  # E5
        (0.052, 493.88, 0.30, 0.32), # B4
        (0.108, 329.63, 0.34, 0.64), # E4
        (0.165, 220.00, 0.36, 0.36), # A3 warm dark body
        (0.195, 110.00, 0.28, 0.50), # A2 deep cosmic sub bloom
    ]
    for offset, freq, amp, pan in notes:
        mask = t >= offset
        tt = t[mask] - offset
        env = np.minimum(tt / 0.009, 1.0) * np.exp(-tt / 0.145)
        tone = (
            0.78 * np.sin(2 * np.pi * freq * tt)
            + 0.18 * np.sin(2 * np.pi * freq * 1.5 * tt) * np.exp(-tt / 0.055)
            + 0.06 * np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt / 0.03)
        ) * env * amp
        stereo[mask, 0] += tone * (1.0 - pan * 0.42)
        stereo[mask, 1] += tone * (0.58 + pan * 0.42)

    # Smooth downward cosmic veil sweep
    swell_env = np.sin(np.pi * np.clip(t / 0.36, 0.0, 1.0)) ** 1.5
    glide_f = 392.0 * (0.34 ** np.clip(t / 0.36, 0.0, 1.0))
    phase = 2 * np.pi * np.cumsum(glide_f) / sr
    stereo[:, 0] += np.sin(phase) * swell_env * 0.17
    stereo[:, 1] += np.sin(phase * 0.997) * swell_env * 0.17

    fade_out = np.clip((dur - t) / 0.055, 0.0, 1.0)
    stereo *= fade_out[:, None]
    return simple_reverb(stereo, sr, mix=0.38)


def gen_flip(open_dir: bool, sr: int = 32000) -> np.ndarray:
    dur = 0.34
    n = int(sr * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(42 if open_dir else 99)

    # Soft pink-ish filtered air sweep
    white = rng.standard_normal(n)
    # 2-pole moving average smooths harsh highs into silky air
    kernel = np.hanning(19)
    kernel /= kernel.sum()
    air = np.convolve(white, kernel, mode="same")
    # Modulate whoosh envelope
    whoosh_env = np.sin(np.pi * (t / dur)) ** 1.6
    # Subtle resonant pitch sweep
    f_start, f_end = (310.0, 620.0) if open_dir else (580.0, 290.0)
    inst_f = f_start + (f_end - f_start) * (t / dur) ** 1.15
    phase = 2 * np.pi * np.cumsum(inst_f) / sr
    tone = (0.55 * np.sin(phase) + 0.2 * np.sin(phase * 1.5)) * whoosh_env * 0.24

    # Soft magnetic latch click near 68%
    click_t = 0.21
    cmask = t >= click_t
    ctt = t[cmask] - click_t
    cf = 784.0 if open_dir else 523.25
    click_sig = np.sin(2 * np.pi * cf * ctt) * np.minimum(ctt / 0.003, 1.0) * np.exp(-ctt / 0.028) * 0.26

    # Pan smoothly L->R on open, R->L on close
    pan = (t / dur) if open_dir else (1.0 - t / dur)
    base = air * whoosh_env * 0.24 + tone
    stereo = np.zeros((n, 2), dtype=np.float64)
    stereo[:, 0] = base * (0.85 - 0.55 * pan)
    stereo[:, 1] = base * (0.30 + 0.55 * pan)
    stereo[cmask, 0] += click_sig * (0.45 if open_dir else 0.75)
    stereo[cmask, 1] += click_sig * (0.75 if open_dir else 0.45)
    return simple_reverb(stereo, sr, mix=0.22)


def gen_charge(sr: int = 32000) -> np.ndarray:
    """Hero ring charge-up (0..1.32s) + sparkling completion chord (1.32..1.90s)."""
    dur = 1.95
    n = int(sr * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    stereo = np.zeros((n, 2), dtype=np.float64)

    # 1. Rising warm harmonic power-up sweep synchronized to the 1.32s ring animation
    ramp_dur = 1.32
    rmask = t <= ramp_dur + 0.08
    tr = t[rmask]
    u = np.clip(tr / ramp_dur, 0.0, 1.0)
    # Exponential frequency glide: D3 (146.83) -> D5 (587.33)
    freq_sweep = 146.83 * (4.0 ** (u**1.35))
    ph = 2 * np.pi * np.cumsum(freq_sweep) / sr
    # Gentle fade-in and clean handoff at completion
    ramp_env = np.minimum(tr / 0.14, 1.0) * np.where(tr <= ramp_dur, 0.35 + 0.65 * (u**1.1), np.exp(-(tr - ramp_dur) / 0.03))
    sweep_l = (0.62 * np.sin(ph) + 0.26 * np.sin(ph * 1.501) + 0.12 * np.sin(ph * 2.002)) * ramp_env * 0.26
    sweep_r = (0.62 * np.sin(ph * 1.002) + 0.26 * np.sin(ph * 1.499) + 0.12 * np.sin(ph * 1.998)) * ramp_env * 0.26
    stereo[rmask, 0] += sweep_l
    stereo[rmask, 1] += sweep_r

    # 2. Eleven crystalline milestone ticks rising up D major pentatonic as ring ticks light up
    scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0, 1975.53, 2349.32]
    for i, freq in enumerate(scale):
        onset = 0.08 + (i / len(scale)) * (ramp_dur - 0.14)
        mask = t >= onset
        tt = t[mask] - onset
        env = np.minimum(tt / 0.003, 1.0) * np.exp(-tt / 0.055)
        tick = (0.75 * np.sin(2 * np.pi * freq * tt) + 0.25 * np.sin(2 * np.pi * freq * 2 * tt) * np.exp(-tt / 0.02)) * env * 0.13
        pan = 0.2 + 0.6 * (i / (len(scale) - 1))
        stereo[mask, 0] += tick * (1.0 - pan * 0.45)
        stereo[mask, 1] += tick * (0.55 + pan * 0.45)

    # 3. Radiant emerald-purple completion chord bloom at t = 1.32s (D major 9)
    bloom_t = 1.30
    bmask = t >= bloom_t
    tb = t[bmask] - bloom_t
    bloom_env = np.minimum(tb / 0.018, 1.0) * np.exp(-tb / 0.28)
    chord_freqs = [
        (293.66, 0.34, 0.50),  # D4
        (440.00, 0.28, 0.35),  # A4
        (587.33, 0.36, 0.65),  # D5
        (739.99, 0.28, 0.30),  # F#5
        (1174.66, 0.22, 0.72), # D6
        (1318.51, 0.18, 0.45), # E6 (add9 sparkle)
    ]
    for cf, amp, pan in chord_freqs:
        sig = (
            np.sin(2 * np.pi * cf * tb)
            + 0.22 * np.sin(2 * np.pi * cf * 2.0 * tb) * np.exp(-tb / 0.09)
        ) * bloom_env * amp * 0.42
        stereo[bmask, 0] += sig * (1.0 - pan * 0.45)
        stereo[bmask, 1] += sig * (0.55 + pan * 0.45)

    # Tail fade out cleanly to zero
    fade_out = np.clip((dur - t) / 0.08, 0.0, 1.0)
    stereo *= fade_out[:, None]
    return simple_reverb(stereo, sr, mix=0.34)


def gen_ambience(sr: int = 44100) -> np.ndarray:
    """Seamless 24-second stereo cosmic synth pad in D minor 9 (zero-click periodic loop)."""
    dur = 24.0
    n = int(sr * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    stereo = np.zeros((n, 2), dtype=np.float64)

    # Quantize every frequency to exact integer cycles over `dur` so the loop is mathematically seamless!
    def exact_freq(hz: float) -> float:
        return round(hz * dur) / dur

    # Lush cosmic D minor 9 voicing (D2, A2, D3, F3, C4, E4, A4)
    voices = [
        (73.42, 0.34, 0.50, 1),   # D2 warm sub pad
        (110.00, 0.25, 0.32, 2),  # A2 fifth
        (146.83, 0.23, 0.68, 3),  # D3 octave
        (174.61, 0.17, 0.28, 2),  # F3 minor third
        (261.63, 0.13, 0.74, 3),  # C4 minor seventh
        (329.63, 0.10, 0.38, 4),  # E4 ninth (celestial color)
        (440.00, 0.07, 0.64, 5),  # A4 high shimmer
    ]

    for idx, (hz, amp, pan, lfo_cycles) in enumerate(voices):
        f_l = exact_freq(hz)
        # Slightly detuned stereo twin (still exact integer cycles over 24s!)
        f_r = exact_freq(hz + (0.0833 if idx % 2 == 0 else -0.0833))
        # Periodic slow breathing LFO
        lfo_l = 0.72 + 0.28 * np.sin(2 * np.pi * (lfo_cycles / dur) * t + idx * 0.9)
        lfo_r = 0.72 + 0.28 * np.sin(2 * np.pi * (lfo_cycles / dur) * t + idx * 0.9 + 1.1)

        wave_l = (np.sin(2 * np.pi * f_l * t) + 0.15 * np.sin(4 * np.pi * f_l * t)) * lfo_l * amp
        wave_r = (np.sin(2 * np.pi * f_r * t) + 0.15 * np.sin(4 * np.pi * f_r * t)) * lfo_r * amp
        stereo[:, 0] += wave_l * (1.0 - pan * 0.35) + wave_r * (pan * 0.2)
        stereo[:, 1] += wave_r * (0.65 + pan * 0.35) + wave_l * ((1.0 - pan) * 0.2)

    # Gentle celestial starlight swells (exact periodic harmonics)
    swell = 0.5 + 0.5 * np.sin(2 * np.pi * (2.0 / dur) * t - np.pi / 2)
    shimmer_f = exact_freq(587.33)
    stereo[:, 0] += np.sin(2 * np.pi * shimmer_f * t) * (swell**2) * 0.04
    stereo[:, 1] += np.sin(2 * np.pi * exact_freq(659.25) * t) * ((1.0 - swell) ** 2) * 0.036

    return stereo * 0.36


def encode_mp3(path: Path, samples: np.ndarray, sample_rate: int, bitrate: str = "128k") -> None:
    """Write samples to a temporary WAV and transcode cleanly to MP3 via ffmpeg."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg is required on PATH to encode compact MP3 assets.")
    with tempfile.TemporaryDirectory() as tmp:
        wav_path = Path(tmp) / "src.wav"
        write_wav(wav_path, samples, sample_rate)
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(wav_path),
                "-c:a",
                "libmp3lame",
                "-b:a",
                bitrate,
                str(path),
            ],
            check=True,
        )


def main() -> None:
    # Clear old copied portfolio audio files so every asset in public/sounds/ is 100% original
    for old in list(OUT.glob("*.mp3")) + list(OUT.glob("*.wav")):
        old.unlink()
        print(f"[sounds] removed old {old.name}")

    assets = [
        ("hover.mp3", gen_hover(44100), 44100, "128k"),
        ("click.mp3", gen_click(44100), 44100, "128k"),
        ("theme-light.mp3", gen_theme_light(44100), 44100, "128k"),
        ("theme-dark.mp3", gen_theme_dark(44100), 44100, "128k"),
        ("flip-open.mp3", gen_flip(True, 44100), 44100, "128k"),
        ("flip-close.mp3", gen_flip(False, 44100), 44100, "128k"),
        ("charge.mp3", gen_charge(44100), 44100, "160k"),
        ("ambience.mp3", gen_ambience(44100), 44100, "128k"),
    ]
    for name, sig, sr, bitrate in assets:
        target = OUT / name
        encode_mp3(target, sig, sr, bitrate=bitrate)
        print(f"[sounds] generated original {name} ({target.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
