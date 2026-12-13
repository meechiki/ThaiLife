type Cue = 'tap' | 'back' | 'age' | 'success' | 'error';
export type AudioSettings = { muted: boolean; master: number; sfx: number; music: number };
export const defaults: AudioSettings = { muted: false, master: 70, sfx: 55, music: 25 };
const key = 'thailife.audio.v1';
export function normalizeAudio(value: unknown): AudioSettings {
  const v = (value && typeof value === 'object' ? value : {}) as Partial<AudioSettings>;
  const volume = (n: unknown, fallback: number) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : fallback;
  return { muted: v.muted === true, master: volume(v.master, defaults.master), sfx: volume(v.sfx, defaults.sfx), music: volume(v.music, defaults.music) };
}
export function readAudio(): AudioSettings {
  try { return normalizeAudio(JSON.parse(localStorage.getItem(key) ?? '{}')); } catch { return {...defaults}; }
}
let settings = readAudio();
let context: AudioContext | undefined;
let last = -Infinity;
export function setAudio(value: AudioSettings) {
  settings = normalizeAudio(value);
  updateMusicGain();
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

let musicGain: GainNode | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let age = 0, step = 0, next = 0;
let scene:'menu'|'school'|'work'|'life'|'event'|'ending'='menu';
export function setMusicScene(value:typeof scene){if(value!==scene){scene=value;step=0;}}
const melodies = [
 [60,64,67,72,67,64,62,67,65,69,72,69,67,64,62,60],
 [60,67,69,64,65,72,69,67,62,65,69,74,67,65,64,62],
 [57,60,64,67,64,60,55,59,62,65,62,59,60,64,67,71],
 [60,64,67,71,69,65,62,65,67,71,74,72,69,67,64,62],
 [60,64,67,64,62,65,69,65,59,62,67,62,60,64,67,60]
];
export function setMusicAge(value: number) { age = value; }
function updateMusicGain() {
 if (context && musicGain) musicGain.gain.setTargetAtTime(settings.muted || document.hidden ? 0 : .12 * settings.master/100 * settings.music/100, context.currentTime, .12);
}
function tickMusic() {
 if (!context || !musicGain || context.state !== 'running' || document.hidden || settings.muted || !settings.music || !settings.master) return;
 const now = context.currentTime;
 if(next < now) next = now + .04;
 const band = scene==='menu'?0:scene==='school'?1:scene==='event'?2:scene==='work'?3:scene==='ending'?4:age < 13 ? 0 : age < 18 ? 1 : age < 23 ? 2 : age < 60 ? 3 : 4;
 const beat = [.36,.29,.43,.4,.55][band];
 while(next < now + .15) {
   const note = melodies[band][step % 16];
   const osc = context.createOscillator(), env = context.createGain();
   osc.type = band < 2 ? 'triangle' : 'sine';
   osc.frequency.value = 440 * 2 ** ((note-69)/12);
   env.gain.setValueAtTime(0,next);
   env.gain.linearRampToValueAtTime(.45,next+.025);
   env.gain.exponentialRampToValueAtTime(.001,next+beat*.85);
   osc.connect(env);env.connect(musicGain);
   osc.onended=()=>{osc.disconnect();env.disconnect();};
   osc.start(next);osc.stop(next+beat);
   next+=beat;step++;
 }
}
export async function startMusic() {
 try {
   if(settings.muted || !settings.music || !settings.master || document.hidden) return;
   context ??= new AudioContext();
   if(context.state !== 'running') await context.resume();
   if(context.state !== 'running') return;
   if(!musicGain){musicGain=context.createGain();musicGain.gain.value=0;musicGain.connect(context.destination);}
   updateMusicGain();
   if(timer===undefined){timer=setInterval(tickMusic,100);tickMusic();}
 } catch { /* optional audio */ }
}
export function stopMusic() {
 if(timer!==undefined){clearInterval(timer);timer=undefined;}
 if(context && musicGain) musicGain.gain.setTargetAtTime(0,context.currentTime,.05);
}
