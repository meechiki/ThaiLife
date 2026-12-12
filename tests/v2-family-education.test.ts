import { describe,it,expect } from 'vitest';
import { createNewHardcoreLife } from '../src/domain/characterGen.ts';
import { THAI_PROVINCES } from '../src/content/provinces.ts';
import { executeCommand } from '../src/simulation/commandHandler.ts';
import { advanceSingleMonth } from '../src/simulation/monthlyPipeline.ts';
import { hasEquivalentDegree } from '../src/content/education.ts';
describe('Family and education V2',()=>{
 it('birth has zero personal cash and a separate household',()=>{
   const s=createNewHardcoreLife({seed:'family-v2',provinces:THAI_PROVINCES});
   expect(s.finance.cashSatang).toBe(0);expect(s.social.household?.cashSatang).toBeGreaterThan(0);
   expect(s.finance.ledger.at(-1)?.balanceAfterSatang).toBe(0);
 });
 it('primary schooling auto-enrolls without personal money',()=>{
   const s=createNewHardcoreLife({seed:'school-v2',provinces:THAI_PROVINCES});
   s.simulationMonth=71;s.social.household!.cashSatang=0;
   const n=advanceSingleMonth(s).state;
   expect(n.player.education.currentEnrollment?.programId).toBeTruthy();
   expect(n.player.education.currentEnrollment?.fundingSource).toBe('FAMILY');
   expect(n.finance.cashSatang).toBeGreaterThanOrEqual(0);
 });
 it('M1 choice pauses time and public fallback is available',()=>{
   const s=createNewHardcoreLife({seed:'school-v2',provinces:THAI_PROVINCES});
   s.simulationMonth=143;s.player.education.completedDegreeIds=['edu.primary'];
   const n=advanceSingleMonth(s).state;
   expect(n.pendingEvents[0]?.eventId).toBe('school.lower');
   const r=executeCommand(n,{type:'RESOLVE_EVENT_CHOICE',commandId:'choice',actorId:n.playerId,expectedRevision:n.revision,eventInstanceId:n.pendingEvents[0].eventInstanceId,choiceId:'edu.lower_sec'});
   expect(r.ok).toBe(true);if(r.ok)expect(r.state.player.education.currentEnrollment?.programId).toBe('edu.lower_sec');
 });
 it('maps vocational qualifications without treating every specialized certificate as a bachelor',()=>{
   expect(hasEquivalentDegree(['edu.dual_voc'],'edu.upper_sec')).toBe(true);
   expect(hasEquivalentDegree(['edu.nursing_assistant'],'edu.bachelor_gov')).toBe(false);
 });
 it('talking to a parent updates relationship and preserves cash',()=>{
   const s=createNewHardcoreLife({seed:'relation-v2',provinces:THAI_PROVINCES});
   const r=executeCommand(s,{type:'INTERACT_RELATIONSHIP',commandId:'talk',actorId:s.playerId,expectedRevision:s.revision,personId:'npc-father',action:'TALK'});
   expect(r.ok).toBe(true);
   if(r.ok){expect(r.state.social.relationships[0].affinity).toBeGreaterThan(s.social.relationships[0].affinity);expect(r.state.finance.cashSatang).toBe(0);}
 });
});
