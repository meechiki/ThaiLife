import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {activityCount,coreStats,advanceCore,bmiLabel} from '../src/domain/coreStats.ts';
import {ACTIVITIES} from '../src/content/activities.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {scheduleLoad} from '../src/domain/careerLoad.ts';
import {addSkillXp} from '../src/simulation/monthlyPipeline.ts';
const create=(age=20)=>createNewHardcoreLife({seed:'core-v3',provinces:THAI_PROVINCES,startingAgeYears:age});
describe('core v3',()=>{
 it('uses one annual budget independent of monthly advance',()=>{let s=create();const a=ACTIVITIES.find(a=>a.id==='act.singing')!;const r=executeCommand(s,{type:'APPLY_ACTIVITY',activityId:a.id,actorId:s.playerId,commandId:'a',expectedRevision:s.revision});expect(r.ok).toBe(true);if(!r.ok)return;s=r.state;s.simulationMonth++;expect(activityCount(s,a)).toBe(1);s.simulationMonth+=11;expect(activityCount(s,a)).toBe(0);});
 it('routine adds hours',()=>{const s=create();const r=executeCommand(s,{type:'SET_ROUTINE',activityId:'act.singing',days:3,minutes:60,actorId:s.playerId,commandId:'routine',expectedRevision:s.revision});expect(r.ok).toBe(true);if(r.ok)expect(scheduleLoad(r.state).total-scheduleLoad(s).total).toBe(3);});
 it('skill decay preserves peak and recovery history',()=>{const s=addSkillXp(create(),'skill.singing',4000);const v=s.player.skills['skill.singing'];s.simulationMonth+=27;advanceCore(s);expect(v.xp).toBeLessThan(v.peakXp!);expect(v.lastPracticeMonth).toBeLessThan(s.simulationMonth);});
 it('has plausible infant data and no adult BMI category',()=>{const s=create(0);expect(coreStats(s).weightKg).toBe(3.3);expect(bmiLabel(s)).toContain('ทารก');});
 it('bank transfers do not create wealth',()=>{const s=create();const n=Math.min(10000,s.finance.cashSatang);const r=executeCommand(s,{type:'BANK_TRANSFER',direction:'DEPOSIT',amountSatang:n,actorId:s.playerId,commandId:'bank',expectedRevision:s.revision});expect(r.ok).toBe(true);if(r.ok)expect(r.state.finance.cashSatang+r.state.finance.bankDepositSatang).toBe(s.finance.cashSatang+s.finance.bankDepositSatang);});
});
