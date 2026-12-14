import {describe,it,expect} from 'vitest';
import {monthlyMortalityRisk} from '../src/simulation/monthlyPipeline.ts';
describe('monthly mortality tuning',()=>{
  it('allows intervention on the first critical month at every age',()=>{
    for(const age of [0,20,40,60,80,100]) expect(monthlyMortalityRisk(age,0,1)).toBe(0);
  });
  it('increases critical risk with age and duration',()=>{
    for(const age of [20,40,60,80]) expect(monthlyMortalityRisk(age,0,6)).toBeGreaterThan(monthlyMortalityRisk(age,0,2));
    expect(monthlyMortalityRisk(20,0,6)).toBeLessThan(monthlyMortalityRisk(80,0,6));
    expect(monthlyMortalityRisk(20,0,6)).toBeCloseTo(.05);
    expect(monthlyMortalityRisk(80,0,6)).toBeCloseTo(.25);
  });
  it('does not add young healthy mortality and bounds extreme ages',()=>{
    expect(monthlyMortalityRisk(25,70,0)).toBe(0);
    expect(monthlyMortalityRisk(80,70,0)).toBeCloseTo(.04);
    expect(monthlyMortalityRisk(1000,10,0)).toBeLessThanOrEqual(1);
  });
});
