import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {advanceAnnualEconomy} from '../src/domain/annualEconomy.ts';
import {advanceAutonomousNpc,npcInvitation} from '../src/domain/autonomousNpc.ts';
import {ensureNpcFinance,npcFinancialRequest,updateNpcGoal} from '../src/domain/npcFinance.ts';
import {computeSimpleStateHash} from '../src/domain/invariants.ts';
import type {RelationshipEdge} from '../src/domain/types.ts';
const life=()=>createNewHardcoreLife({seed:'final-balance',provinces:THAI_PROVINCES,startingAgeYears:30});
const npc=(over:Partial<RelationshipEdge>={}):RelationshipEdge=>({personId:'test-npc',name:'NPC',ageMonths:361,alive:true,relation:'FRIEND',affinity:90,memories:[],lifeTrait:'AMBITIOUS',monthlyIncomeSatang:3000000,savingsSatang:50000000,...over});
describe('Phase 1 final balance safeguards',()=>{
 it('normalizes legacy cumulative price indices to contemporary-baht bands',()=>{const s=life();advanceAnnualEconomy(s);s.world.costOfLivingIndex=500;s.world.annualEconomy!.wageIndex=450;s.world.annualEconomy!.inflation=2;s.simulationMonth++;advanceAnnualEconomy(s);expect(s.world.costOfLivingIndex).toBeLessThanOrEqual(125);expect(s.world.annualEconomy!.wageIndex).toBeLessThanOrEqual(110);});
 it('sets NPC goals according to debt, reserves, age and traits',()=>{const s=life(),r=npc();const f=ensureNpcFinance(s,r);expect(updateNpcGoal(s,r)).toBe('BUY_HOME');f.debtSatang=100;expect(updateNpcGoal(s,r)).toBe('BUILD_SAVINGS');f.debtSatang=0;r.ageMonths=660;expect(updateNpcGoal(s,r)).toBe('RETIREMENT');});
 it('prevents legacy NPC invitations and aid requests bypassing event cap',()=>{const s=life(),r=npc();s.social.relationships=[r];ensureNpcFinance(s,r).debtSatang=500000;s.finance.cashSatang=1000000;for(let i=0;i<48;i++){s.simulationMonth++;s.eventCooldowns['evt.fixture']=s.simulationMonth;expect(npcInvitation(s)).toBeUndefined();expect(npcFinancialRequest(s)).toBeUndefined();}});
 it('adjusts existing NPC earnings for inflation without requiring promotions',()=>{const s=life();advanceAnnualEconomy(s);s.world.annualEconomy!.inflation=4;let raised=0;for(let i=0;i<100;i++){const r=npc({personId:'wage-'+i,ageMonths:360,autonomousLife:{employment:'EMPLOYED',educationPath:'WORK'}});advanceAutonomousNpc(s,r);if(r.monthlyIncomeSatang===3096000)raised++;}expect(raised).toBeGreaterThan(0);});
 it('includes social and world changes in the deterministic receipt hash',()=>{const s=life(),before=computeSimpleStateHash(s);s.world.costOfLivingIndex+=1;expect(computeSimpleStateHash(s)).not.toBe(before);const second=computeSimpleStateHash(s);s.social.relationships[0].affinity--;expect(computeSimpleStateHash(s)).not.toBe(second);});
});
