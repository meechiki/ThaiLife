import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {activityGroupVisible} from '../src/ui/ageUnlocks.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {isGuardian} from '../src/domain/family.ts';
import {PET_OFFERS} from '../src/domain/pets.ts';
import type {GameState} from '../src/domain/types.ts';
const life=(age:number)=>{const s=createNewHardcoreLife({seed:'pet-nav',provinces:THAI_PROVINCES});s.simulationMonth=age*12;return s;};
const acquire=(s:GameState,id:string)=>executeCommand(s,{type:'SOCIAL_ACTION',actorId:s.playerId,expectedRevision:s.revision,commandId:'test-pet',action:'ADOPT',targetId:id});
describe('age-aware pet acquisition',()=>{
 it('reveals both pet paths at age 6 and rejects younger acquisition',()=>{expect(activityGroupVisible(life(5),'PETS')).toBe(false);expect(acquire(life(5),'CAT').ok).toBe(false);expect(activityGroupVisible(life(6),'PETS')).toBe(true);expect(activityGroupVisible(life(6),'SHOP')).toBe(true);});
 it('uses the family budget for a child and requires guardian consent',()=>{const s=life(8);for(const r of s.social.relationships)if(isGuardian(r))r.affinity=90;const h=s.social.household!;h.cashSatang=10000000;h.monthlyIncomeSatang=5000000;h.monthlyExpensesSatang=1000000;const before=s.finance.cashSatang;const result=acquire(s,'CAT');expect(result.ok).toBe(true);if(result.ok){expect(result.state.finance.cashSatang).toBe(before);expect(result.state.social.household!.cashSatang).toBe(10000000-120000);expect(result.state.social.relationships.some(r=>r.personId==='npc-test-pet'&&r.relation==='PET')).toBe(true);}for(const r of s.social.relationships)if(isGuardian(r))r.affinity=0;expect(acquire(s,'CAT').ok).toBe(false);});
 it('uses personal cash from age 18 for both store purchases and adoption',()=>{for(const id of ['CAT','HAMSTER']){const s=life(18);s.finance.cashSatang=1000000;const h=s.social.household!.cashSatang;const result=acquire(s,id);expect(result.ok).toBe(true);if(result.ok){expect(result.state.finance.cashSatang).toBe(1000000-PET_OFFERS.find(p=>p.id===id)!.cost*100);expect(result.state.social.household!.cashSatang).toBe(h);}}});
});
