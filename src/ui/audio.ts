type Cue = 'tap' | 'back' | 'age' | 'success' | 'error';
export type AudioSettings = { muted: boolean; master: number; sfx: number };
export const defaults: AudioSettings = { muted: false, master: 70, sfx: 55 };
const key = 'thailife.audio.v1';
export function normalizeAudio(value: unknown): AudioSettings {
  const v = (value && typeof value === 'object' ? value : {}) as Partial<AudioSettings>;
  const volume = (n: unknown, fallback: number) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : fallback;
  return { muted: v.muted === true, master: volume(v.master, defaults.master), sfx: volume(v.sfx, defaults.sfx) };
}
export function readAudio(): AudioSettings {
  try { return normalizeAudio(JSON.parse(localStorage.getItem(key) ?? '{}')); } catch { return {...defaults}; }
}
let settings = readAudio();
let context: AudioContext | undefined;
let last = -Infinity;
export function setAudio(value: AudioSettings) {
  settings = normalizeAudio(value);
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* optional preference */ }
}
const notes: Record<Cue, number[]> = { tap: [660], back: [520,390], age: [440,660,880], success: [523,784], error: [330,220] };
export async function playCue(cue: Cue) {
  if (settings.muted || !settings.master || !settings.sfx || typeof document === 'undefined' || document.hidden) return;
  try {
    if (performance.now() - last < 90) return;
    last = performance.now();
    context ??= new AudioContext();
    if (context.state !== 'running') await context.resume();
    if (context.state !== 'running' || settings.muted || document.hidden) return;
    const start = context.currentTime;
    notes[cue].forEach((frequency, i) => {
      const osc = context!.createOscillator(), gain = context!.createGain();
      const t = start + i * .075;
      osc.type = 'triangle'; osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(.09 * settings.master / 100 * settings.sfx / 100, t + .008);
      gain.gain.exponentialRampToValueAtTime(.0001, t + .07);
      osc.connect(gain); gain.connect(context!.destination);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t + .08);
    });
  } catch { /* audio must never block gameplay */ }
}
