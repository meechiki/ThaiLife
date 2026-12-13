import { describe, it, expect } from 'vitest';
import { defaults, normalizeAudio } from './audio.ts';
describe('audio preferences', () => {
  it('defaults safely for old or malformed preferences', () => {
    expect(normalizeAudio(null)).toEqual(defaults);
    expect(normalizeAudio({master: NaN, sfx: 'bad'})).toEqual(defaults);
  });
  it('clamps volume and preserves mute', () => {
    expect(normalizeAudio({master: 120, sfx: -5, muted: true})).toEqual({master:100,sfx:0,music:25,muted:true});
  });
});

it('migrates old audio preferences and clamps music',()=>{expect(normalizeAudio({sfx:20}).music).toBe(25);expect(normalizeAudio({music:150}).music).toBe(100);});
