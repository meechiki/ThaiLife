import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {lifestyleEffect} from '../src/domain/lifestyle.ts';
const make=()=>{const s=createNewHardcoreLife({seed:'debt-lifestyle',provinces:THAI_PROVINCES});s.simulationMonth=s.player.birthMonth+25*12;s.player.lifestyleEffects={health:8,happiness:13,appearance:-5};return s;};
describe('lifestyle debt bonus guard',()=>{
 it('suppresses positive modifiers immediately without mutating stored effects',()=>{const s=make();s.finance.cashSatang=-1;expect(lifestyleEffect(s,'health')).toBe(0);expect(lifestyleEffect(s,'happiness')).toBe(0);expect(lifestyleEffect(s,'appearance')).toBe(-5);expect(s.player.lifestyleEffects).toEqual({health:8,happiness:13,appearance:-5});});
 it('retains funded modifiers at zero balance and ignores childhood modifiers',()=>{const s=make();s.finance.cashSatang=0;expect(lifestyleEffect(s,'health')).toBe(8);s.simulationMonth=s.player.birthMonth+17*12;expect(lifestyleEffect(s,'health')).toBe(0);});
});
