export type SoundName =
  | 'hover'
  | 'click'
  | 'themeLight'
  | 'themeDark'
  | 'flipOpen'
  | 'flipClose'
  | 'charge';

const AMBIENCE_STORAGE_KEY = 'depi-ambience';
const AMBIENCE_URL = '/sounds/ambience.mp3';
const AMBIENCE_TARGET_VOLUME = 0.055;
const AMBIENCE_CROSSFADE_SEC = 2.4;
const AMBIENCE_CROSSFADE_LEAD = 2.8;

const SOUND_MAP: Record<SoundName, { url: string; volume: number }> = {
  hover: { url: '/sounds/hover.mp3', volume: 0.22 },
  click: { url: '/sounds/click.mp3', volume: 0.34 },
  themeLight: { url: '/sounds/theme-light.mp3', volume: 0.42 },
  themeDark: { url: '/sounds/theme-dark.mp3', volume: 0.44 },
  flipOpen: { url: '/sounds/flip-open.mp3', volume: 0.42 },
  flipClose: { url: '/sounds/flip-close.mp3', volume: 0.42 },
  charge: { url: '/sounds/charge.mp3', volume: 0.44 },
};

const HOVER_SELECTOR = [
  'a[href]',
  'button:not(:disabled)',
  '.module-card',
  '.capstone-card',
  '.workspace-card',
  '.project-card',
  '.skill-card',
  '.profile-id-card',
  '.pager-link',
  '.marquee-track li',
  '.tag-list li',
  '[data-flip-card]',
  '#ringCard',
  '[role="button"]:not([aria-disabled="true"])',
].join(',');

const CLICK_SELECTOR =
  'a[href], button:not(:disabled), [role="button"]:not([aria-disabled="true"])';

let initialized = false;
let ambienceEnabled = true;
let audioCtx: AudioContext | null = null;
const buffers = new Map<SoundName, AudioBuffer>();
let preloadPromise: Promise<void> | null = null;
let lastHoverAt = 0;
let lastHoveredEl: Element | null = null;
let activeChargeNode: AudioBufferSourceNode | null = null;
let activeChargeEl: HTMLAudioElement | null = null;

// Seamless dual-deck equal-power crossfade background music engine
let decks: [HTMLAudioElement, HTMLAudioElement] | null = null;
let activeDeckIdx: 0 | 1 = 0;
let crossfading = false;
let fadeRaf = 0;
let fadeSeq = 0;
let loopMonitorTimer = 0;
let ambienceStartAttempt: Promise<boolean> | null = null;

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) !== 'muted';
  } catch {
    return true;
  }
}

function writeFlag(key: string, val: boolean): void {
  try {
    localStorage.setItem(key, val ? 'on' : 'muted');
  } catch {
    // Ignore storage restrictions
  }
}

export function isSoundEnabled(): boolean {
  return true;
}

function getContext(): AudioContext | null {
  if (audioCtx && audioCtx.state !== 'closed') return audioCtx;
  const Ctor =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor({ latencyHint: 'interactive' });
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

function ensureBuffers(): Promise<void> {
  if (preloadPromise) return preloadPromise;
  const ctx = getContext();
  if (!ctx) return Promise.resolve();

  preloadPromise = Promise.all(
    (Object.entries(SOUND_MAP) as [SoundName, { url: string; volume: number }][]).map(
      async ([name, def]) => {
        try {
          const res = await fetch(def.url, { cache: 'force-cache' });
          if (!res.ok) return;
          const decoded = await ctx.decodeAudioData(await res.arrayBuffer());
          buffers.set(name, decoded);
        } catch {
          // Fallback playback handles missing/undecoded files gracefully
        }
      },
    ),
  ).then(() => undefined);

  return preloadPromise;
}

/* ==========================================================================
   Seamless Dual-Deck Equal-Power Crossfade Background Music Loop
   ========================================================================== */
function createDeck(): HTMLAudioElement {
  const audio = new Audio(AMBIENCE_URL);
  audio.preload = ambienceEnabled ? 'auto' : 'none';
  audio.loop = false;
  audio.volume = 0;
  return audio;
}

function getDecks(): [HTMLAudioElement, HTMLAudioElement] {
  if (decks) return decks;
  const d0 = createDeck();
  const d1 = createDeck();
  decks = [d0, d1];

  // Safety fallback if a background-throttled tab ever reaches track end before crossfade
  const handleEnded = (idx: 0 | 1) => {
    if (!ambienceEnabled || idx !== activeDeckIdx || crossfading) return;
    const nextIdx: 0 | 1 = idx === 0 ? 1 : 0;
    const nextDeck = decks![nextIdx];
    activeDeckIdx = nextIdx;
    nextDeck.currentTime = 0;
    nextDeck.volume = AMBIENCE_TARGET_VOLUME;
    void nextDeck.play().catch(() => {});
  };

  d0.addEventListener('ended', () => handleEnded(0));
  d1.addEventListener('ended', () => handleEnded(1));
  return decks;
}

function startLoopMonitor(): void {
  if (loopMonitorTimer) return;
  loopMonitorTimer = window.setInterval(() => {
    if (!ambienceEnabled || !decks || crossfading) return;
    const active = decks[activeDeckIdx];
    if (active.paused || !Number.isFinite(active.duration) || active.duration <= 4) return;
    const remaining = active.duration - active.currentTime;
    if (remaining <= AMBIENCE_CROSSFADE_LEAD) {
      triggerEqualPowerCrossfade();
    }
  }, 160);
}

function stopLoopMonitor(): void {
  if (loopMonitorTimer) {
    window.clearInterval(loopMonitorTimer);
    loopMonitorTimer = 0;
  }
}

function triggerEqualPowerCrossfade(): void {
  if (!ambienceEnabled || !decks || crossfading) return;
  const fromIdx = activeDeckIdx;
  const toIdx: 0 | 1 = fromIdx === 0 ? 1 : 0;
  const fromDeck = decks[fromIdx];
  const toDeck = decks[toIdx];

  crossfading = true;
  toDeck.preload = 'auto';
  toDeck.currentTime = 0;
  toDeck.volume = 0;

  void toDeck
    .play()
    .then(() => {
      if (!ambienceEnabled) {
        toDeck.pause();
        crossfading = false;
        return;
      }
      const seq = ++fadeSeq;
      window.cancelAnimationFrame(fadeRaf);
      const startFromVol = Math.max(fromDeck.volume, AMBIENCE_TARGET_VOLUME);
      const startAt = performance.now();
      const durationMs = AMBIENCE_CROSSFADE_SEC * 1000;

      const step = (now: number) => {
        if (seq !== fadeSeq || !ambienceEnabled) {
          crossfading = false;
          return;
        }
        const u = Math.min(1, (now - startAt) / durationMs);
        // Equal-power cos/sin curve preserves constant perceived loudness with zero dip
        const outGain = Math.cos(u * Math.PI * 0.5);
        const inGain = Math.sin(u * Math.PI * 0.5);
        fromDeck.volume = Math.max(0, Math.min(1, startFromVol * outGain));
        toDeck.volume = Math.max(0, Math.min(1, AMBIENCE_TARGET_VOLUME * inGain));

        if (u < 1) {
          fadeRaf = window.requestAnimationFrame(step);
        } else {
          fadeRaf = 0;
          fromDeck.pause();
          fromDeck.currentTime = 0;
          fromDeck.volume = 0;
          toDeck.volume = AMBIENCE_TARGET_VOLUME;
          activeDeckIdx = toIdx;
          crossfading = false;
        }
      };

      fadeRaf = window.requestAnimationFrame(step);
    })
    .catch(() => {
      crossfading = false;
    });
}

function fadeAllDecks(target: number, durationMs: number, onDone?: () => void): void {
  if (!decks) {
    onDone?.();
    return;
  }
  const [d0, d1] = decks;
  const seq = ++fadeSeq;
  window.cancelAnimationFrame(fadeRaf);
  const start0 = d0.volume;
  const start1 = d1.volume;
  const startAt = performance.now();
  const target0 = target === 0 ? 0 : activeDeckIdx === 0 ? target : 0;
  const target1 = target === 0 ? 0 : activeDeckIdx === 1 ? target : 0;

  const step = (now: number) => {
    if (seq !== fadeSeq) return;
    const u = Math.min(1, (now - startAt) / durationMs);
    const eased = u * u * (3 - 2 * u);
    d0.volume = Math.max(0, Math.min(1, start0 + (target0 - start0) * eased));
    d1.volume = Math.max(0, Math.min(1, start1 + (target1 - start1) * eased));
    if (u < 1) {
      fadeRaf = window.requestAnimationFrame(step);
    } else {
      fadeRaf = 0;
      onDone?.();
    }
  };

  fadeRaf = window.requestAnimationFrame(step);
}

async function startAmbience(fadeFromZero = false): Promise<boolean> {
  if (!ambienceEnabled) return false;
  const [d0, d1] = getDecks();
  const active = activeDeckIdx === 0 ? d0 : d1;
  active.preload = 'auto';

  if (!active.paused) {
    if (fadeFromZero) active.volume = 0;
    fadeAllDecks(AMBIENCE_TARGET_VOLUME, 1400);
    startLoopMonitor();
    return true;
  }
  if (ambienceStartAttempt) return ambienceStartAttempt;

  active.volume = 0;
  ambienceStartAttempt = active
    .play()
    .then(() => {
      if (!ambienceEnabled) {
        active.pause();
        return false;
      }
      startLoopMonitor();
      fadeAllDecks(AMBIENCE_TARGET_VOLUME, 1500);
      return true;
    })
    .catch(() => false)
    .finally(() => {
      ambienceStartAttempt = null;
    });
  return ambienceStartAttempt;
}

function stopAmbience(): void {
  crossfading = false;
  stopLoopMonitor();
  if (!decks) return;
  const [d0, d1] = decks;
  if (d0.paused && d1.paused) {
    d0.volume = 0;
    d1.volume = 0;
    return;
  }
  fadeAllDecks(0, 750, () => {
    if (!ambienceEnabled) {
      d0.pause();
      d1.pause();
    }
  });
}

/* ==========================================================================
   Original Cosmic UI Sound Effects (Hover, Click, Distinct Theme Switch, Flip, Charge)
   ========================================================================== */
function stopActiveCharge(): void {
  if (activeChargeNode) {
    try {
      activeChargeNode.stop();
      activeChargeNode.disconnect();
    } catch {
      // Ignore already stopped source
    }
    activeChargeNode = null;
  }
  if (activeChargeEl) {
    try {
      activeChargeEl.pause();
      activeChargeEl.currentTime = 0;
    } catch {
      // Ignore
    }
    activeChargeEl = null;
  }
}

function playSynthFallback(ctx: AudioContext, name: SoundName): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type =
    name === 'hover' || name === 'charge' || name === 'themeLight' || name === 'themeDark'
      ? 'sine'
      : 'triangle';

  const freqs: Record<SoundName, [number, number, number]> = {
    hover: [1174, 1340, 0.05],
    click: [587, 880, 0.09],
    themeLight: [440, 1318, 0.3],
    themeDark: [659, 165, 0.34],
    flipOpen: [310, 620, 0.22],
    flipClose: [580, 290, 0.22],
    charge: [164, 587, 1.32],
  };
  const [f0, f1, dur] = freqs[name];
  osc.frequency.setValueAtTime(f0, now);
  osc.frequency.exponentialRampToValueAtTime(f1, now + dur);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(name === 'hover' ? 0.04 : 0.09, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

async function playHtmlAudioFallback(name: SoundName): Promise<boolean> {
  const def = SOUND_MAP[name];
  try {
    if (name === 'charge') stopActiveCharge();
    const audio = new Audio(def.url);
    audio.volume = def.volume;
    if (name === 'charge') activeChargeEl = audio;
    await audio.play();
    return true;
  } catch {
    return false;
  }
}

export async function playSound(name: SoundName): Promise<boolean> {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
  } catch {
    // Unsupported browser API
  }

  const ctx = getContext();
  if (!ctx) {
    return playHtmlAudioFallback(name);
  }

  try {
    if (ctx.state === 'suspended') {
      await Promise.race([
        ctx.resume(),
        new Promise<void>((resolve) => window.setTimeout(resolve, 120)),
      ]);
    }
    if (ctx.state !== 'running') {
      return playHtmlAudioFallback(name);
    }

    await ensureBuffers();
    const buffer = buffers.get(name);
    if (!buffer) {
      playSynthFallback(ctx, name);
      return true;
    }

    if (name === 'charge') stopActiveCharge();

    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buffer;
    gain.gain.setValueAtTime(SOUND_MAP[name].volume, ctx.currentTime);
    src.connect(gain).connect(ctx.destination);
    if (name === 'charge') activeChargeNode = src;
    src.onended = () => {
      if (activeChargeNode === src) activeChargeNode = null;
      src.disconnect();
      gain.disconnect();
    };
    src.start(ctx.currentTime + 0.004);
    return true;
  } catch {
    return playHtmlAudioFallback(name);
  }
}

function unlockAudio(event?: Event): void {
  const ctx = getContext();
  if (ctx?.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  void ensureBuffers();
  const clickedAmbienceToggle =
    event?.target instanceof Element && Boolean(event.target.closest('#ambienceToggle'));
  if (ambienceEnabled && !clickedAmbienceToggle) {
    const active = decks?.[activeDeckIdx];
    if (!active || active.paused) {
      void startAmbience(true);
    }
  }
}

export function initSoundSystem(): void {
  if (initialized) return;
  initialized = true;
  ambienceEnabled = readFlag(AMBIENCE_STORAGE_KEY);
  document.documentElement.dataset.ambience = ambienceEnabled ? 'on' : 'muted';

  // Prime AudioContext, preload SFX, and kick off seamless background loop on load or first gesture
  document.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
  document.addEventListener('keydown', unlockAudio, { capture: true, passive: true });
  document.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
  document.addEventListener('pointerover', unlockAudio, { once: true, capture: true, passive: true });

  void ensureBuffers();

  if (ambienceEnabled) {
    void startAmbience(true);
  }

  // Global delegated hover sound
  document.addEventListener(
    'pointerover',
    (event) => {
      if (event.pointerType === 'touch') return;
      const target = (event.target as Element | null)?.closest?.(HOVER_SELECTOR);
      if (!target || target === lastHoveredEl) return;
      if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;

      const now = performance.now();
      if (now - lastHoverAt < 85) return;
      lastHoverAt = now;
      lastHoveredEl = target;
      void playSound('hover');
    },
    { passive: true },
  );

  document.addEventListener(
    'pointerout',
    (event) => {
      if (!lastHoveredEl) return;
      if (event.relatedTarget instanceof Node && lastHoveredEl.contains(event.relatedTarget)) return;
      lastHoveredEl = null;
    },
    { passive: true },
  );

  // Global delegated click sound: theme button gets its own distinct celestial chime
  document.addEventListener(
    'click',
    (event) => {
      const control = (event.target as Element | null)?.closest?.(CLICK_SELECTOR);
      if (!control) return;
      if (control.id === 'ambienceToggle' || control.id === 'themeToggle') return;
      if (control.closest('#ringCard')) return;
      if (control.closest('[data-flip-card]') && !control.closest('.profile-id-card')) return;
      void playSound('click');
    },
    { capture: true },
  );
}

export function bindAmbienceToggle(): () => void {
  const button = document.getElementById('ambienceToggle');
  if (!button) return () => {};

  const syncUi = () => {
    button.classList.toggle('is-muted', !ambienceEnabled);
    button.setAttribute('aria-pressed', String(ambienceEnabled));
    button.setAttribute(
      'aria-label',
      ambienceEnabled ? 'Mute background music' : 'Play background music',
    );
    document.documentElement.dataset.ambience = ambienceEnabled ? 'on' : 'muted';
  };

  syncUi();

  const onClick = () => {
    ambienceEnabled = !ambienceEnabled;
    writeFlag(AMBIENCE_STORAGE_KEY, ambienceEnabled);
    syncUi();
    if (ambienceEnabled) {
      void startAmbience(true);
    } else {
      stopAmbience();
    }
    void playSound('click');
  };

  button.addEventListener('click', onClick);
  return () => button.removeEventListener('click', onClick);
}
