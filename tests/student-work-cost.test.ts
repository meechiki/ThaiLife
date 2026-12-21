import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {studentWorkCost,partTimeMonthly} from '../src/domain/economyBalance.ts';
import {PART_TIME} from '../src/content/careerExtras.ts';
import {settleCareerMonth} from '../src/simulation/careerEconomy.ts';
const make=(age=16)=>{const s=createNewHardcoreLife({seed:'minor-work-cost',provinces:THAI_PROVINCES});s.simulationMonth=s.player.birthMonth+age*12;return s;};
describe('minor work expenses',()=>{
 it('uses current household resources and excludes adults and zero earnings',()=>{
 const s=make();const h=s.social.household!;s.world.costOfLivingIndex=100;h.monthlyIncomeSatang=1000000;h.monthlyExpensesSatang=2000000;h.cashSatang=0;h.debtSatang=100000;
 expect(studentWorkCost(s,10000)).toBe(4000);
 h.monthlyIncomeSatang=6000000;h.cashSatang=20000000;h.debtSatang=0;expect(studentWorkCost(s,10000)).toBe(3000);
 h.monthlyIncomeSatang=15000000;h.cashSatang=30000000;expect(studentWorkCost(s,10000)).toBe(2000);
 expect(studentWorkCost(s,0)).toBe(0);s.simulationMonth=s.player.birthMonth+216;expect(studentWorkCost(s,10000)).toBe(0);
 });
 it('books one separate expense while preserving gross wages',()=>{
 const s=make();const j=PART_TIME.find(j=>j.id==='admin')!;
 s.player.careerExtras={freelanceCompleted:0,freelanceReputation:50,partTime:{jobId:j.id,startedMonth:s.simulationMonth}};
 const gross=partTimeMonthly(s,j),cost=studentWorkCost(s,gross);expect(cost).toBeGreaterThan(0);
 const out=settleCareerMonth(s,[]);expect(out.wageGross).toBe(gross);
 const rows=s.finance.ledger.filter(x=>x.month===s.simulationMonth&&x.sourceId==='student-work-cost');expect(rows).toHaveLength(1);expect(rows[0].amountSatang).toBe(-cost);
 });
});
