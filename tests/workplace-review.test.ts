import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {ensureContextPeople,workplaceReview,workplaceReviewChance,workplaceJournal,lifeAction} from '../src/domain/lifeContext.ts';
const make=()=>{const s=createNewHardcoreLife({seed:'work-review',provinces:THAI_PROVINCES,startingAgeYears:25});s.player.employment={careerId:'career.software_dev',companyName:'A',levelIndex:0,monthlySalarySatang:2000000,startedMonth:s.simulationMonth-12,performanceScore:80};return s;};
describe('workplace review',()=>{
 it('is neutral without contacts and preserves zero eligibility',()=>{const s=make();expect(workplaceReviewChance(s,.5)).toBe(.5);expect(workplaceReviewChance(s,0)).toBe(0);});
 it('rewards current relationships within bounds without changing performance',()=>{const s=make();ensureContextPeople(s);for(const r of s.social.relationships)if(r.contextRole==='BOSS'||r.contextRole==='COWORKER')r.affinity=100;expect(workplaceReviewChance(s,.5)).toBeCloseTo(.6);expect(workplaceReviewChance(s,.94)).toBe(.95);expect(s.player.employment!.performanceScore).toBe(80);expect(workplaceReviewChance(s,0)).toBe(0);});
 it('ignores dead contacts and former workplaces',()=>{const s=make();ensureContextPeople(s);for(const r of s.social.relationships)if(r.contextRole==='BOSS'||r.contextRole==='COWORKER'){r.affinity=-100;r.alive=false;}expect(workplaceReview(s).modifier).toBe(0);for(const r of s.social.relationships)if(r.contextRole==='BOSS'||r.contextRole==='COWORKER')r.alive=true;s.player.employment!.startedMonth++;expect(workplaceReview(s).modifier).toBe(0);});
});

describe('workplace journal and HR',()=>{
 it('records contextual team events at most once per six months without changing RNG or performance',()=>{const s=make();ensureContextPeople(s);const rng=JSON.stringify(s.rngStates);let found=false;for(let i=0;i<120;i++){s.simulationMonth++;const event=workplaceJournal(s);if(event){found=true;expect(event.detail).toBeTruthy();expect(workplaceJournal(s)).toBeUndefined();break;}}expect(found).toBe(true);expect(JSON.stringify(s.rngStates)).toBe(rng);expect(s.player.employment!.performanceScore).toBe(80);});
 it('HR requires current living workplace conflict and improves affinity only once per year',()=>{const s=make();ensureContextPeople(s);const peer=s.social.relationships.find(r=>r.contextRole==='COWORKER')!;peer.affinity=60;expect(lifeAction(s,'HR',peer.personId).ok).toBe(false);peer.affinity=20;expect(lifeAction(s,'HR',peer.personId).ok).toBe(true);expect(peer.affinity).toBe(23);expect(lifeAction(s,'HR',peer.personId).ok).toBe(false);});
 it('does not generate team events without current employment',()=>{const s=make();ensureContextPeople(s);s.player.employment=undefined;expect(workplaceJournal(s)).toBeUndefined();});
});
