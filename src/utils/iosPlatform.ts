/**
 * iOS Safari / Standalone PWA & Capacitor WebKit helpers:
 * - Reliable device & standalone detection
 * - First-touch Web Audio API unlocker so Kettlebell Iron Gong cues work on iPhone
 * - Dual Wake Lock (Screen Wake Lock API + silent Web Audio keep-alive)
 */

let sharedAudioCtx: AudioContext | null = null;
let audioUnlockAttached = false;

function getOrCreateAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function initIosAudioUnlock(): void {
  if (audioUnlockAttached || typeof window === 'undefined') return;
  audioUnlockAttached = true;

  const unlock = () => {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  };

  window.addEventListener('touchstart', unlock, { passive: true, once: true });
  window.addEventListener('pointerdown', unlock, { passive: true, once: true });
}

export function playIronTone(
  freq: number,
  durationMs: number,
  volume: number,
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // ignore audio playback errors
  }
}

export const PUBLIC_HTTPS_URL =
  'https://y1g1th.github.io/kettlebell-anatomy-atlas/';

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /WhatsApp|Instagram|FBAN|FBAV|Line/i.test(navigator.userAgent || '');
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandaloneApp(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}

export interface RoomWakeLockHandle {
  release: () => void;
}

export function acquireRoomWakeLock(): RoomWakeLockHandle {
  let active = true;
  let sentinel: { release: () => Promise<void> } | null = null;

  const requestNativeWakeLock = async () => {
    if (!active) return;
    try {
      const nav = navigator as Navigator & {
        wakeLock?: {
          request: (type: 'screen') => Promise<{ release: () => Promise<void> }>;
        };
      };
      if (nav.wakeLock) {
        sentinel = await nav.wakeLock.request('screen');
      }
    } catch {
      // Fallback handled by silent audio keep-alive & native iOS/Android flags
    }
  };

  void requestNativeWakeLock();

  const onVis = () => {
    if (document.visibilityState === 'visible') {
      void requestNativeWakeLock();
    }
  };
  document.addEventListener('visibilitychange', onVis);

  // Subtle silent audio heartbeat keeps iOS Safari WebKit media session active during sets
  const heartbeatId = window.setInterval(() => {
    if (!active) return;
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.00001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch {
      // ignore
    }
  }, 20000);

  return {
    release: () => {
      active = false;
      window.clearInterval(heartbeatId);
      document.removeEventListener('visibilitychange', onVis);
      void sentinel?.release().catch(() => undefined);
      sentinel = null;
    },
  };
}
