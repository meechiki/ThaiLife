import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {ensureContextPeople,workplaceReview,workplaceReviewChance} from '../src/domain/lifeContext.ts';
const make=()=>{const s=createNewHardcoreLife({seed:'work-review',provinces:THAI_PROVINCES,startingAgeYears:25});s.player.employment={careerId:'career.software_dev',companyName:'A',levelIndex:0,monthlySalarySatang:2000000,startedMonth:s.simulationMonth-12,performanceScore:80};return s;};
describe('workplace review',()=>{
 it('is neutral without contacts and preserves zero eligibility',()=>{const s=make();expect(workplaceReviewChance(s,.5)).toBe(.5);expect(workplaceReviewChance(s,0)).toBe(0);});
 it('rewards current relationships within bounds without changing performance',()=>{const s=make();ensureContextPeople(s);for(const r of s.social.relationships)if(r.contextRole==='BOSS'||r.contextRole==='COWORKER')r.affinity=100;expect(workplaceReviewChance(s,.5)).toBeCloseTo(.6);expect(workplaceReviewChance(s,.94)).toBe(.95);expect(s.player.employment!.performanceScore).toBe(80);expect(workplaceReviewChance(s,0)).toBe(0);});
 it('ignores dead contacts and former workplaces',()=>{const s=make();ensureContextPeople(s);for(const r of s.social.relationships)if(r.contextRole==='BOSS'||r.contextRole==='COWORKER'){r.affinity=-100;r.alive=false;}expect(workplaceReview(s).modifier).toBe(0);for(const r of s.social.relationships)if(r.contextRole==='BOSS'||r.contextRole==='COWORKER')r.alive=true;s.player.employment!.startedMonth++;expect(workplaceReview(s).modifier).toBe(0);});
});
