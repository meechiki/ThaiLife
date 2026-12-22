import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {advanceCore,ensureCore} from '../src/domain/coreStats.ts';

describe('adult muscle inactivity',()=>{
 it.each([10,12,20])('never increases muscle during inactivity from %s kg',(muscle)=>{
  const s=createNewHardcoreLife({seed:'muscle-decay-floor',provinces:THAI_PROVINCES,startingAgeYears:25});
  s.player.birthMonth=s.simulationMonth-300;
  s.player.routines={};
  const c=ensureCore(s);
  c.weightKg=60;c.muscleKg=muscle;c.diet='BALANCED';
  advanceCore(s);
  expect(c.muscleKg).toBeCloseTo(muscle<=12?muscle:muscle-.08);
 });
});
