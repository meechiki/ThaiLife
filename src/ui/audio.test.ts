import { describe, it, expect } from 'vitest';
import { defaults, normalizeAudio } from './audio.ts';
describe('audio preferences', () => {
  it('defaults safely for old or malformed preferences', () => {
    expect(normalizeAudio(null)).toEqual(defaults);
    expect(normalizeAudio({master: NaN, sfx: 'bad'})).toEqual(defaults);
  });
  it('clamps volume and preserves mute', () => {
    expect(normalizeAudio({master: 120, sfx: -5, muted: true})).toEqual({master:100,sfx:0,muted:true});
  });
});
