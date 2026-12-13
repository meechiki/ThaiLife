import {describe, expect, it} from 'vitest';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {ACTIVITIES} from '../src/content/activities.ts';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {advanceCore, bmi, coreStats} from '../src/domain/coreStats.ts';
import {routineMonthlyCost} from '../src/domain/economyBalance.ts';
import {monthlyLivingCosts} from '../src/domain/livingCosts.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {advanceSingleMonth} from '../src/simulation/monthlyPipeline.ts';

describe('P0 body and cashflow regressions', () => {
  it('grows a 166 cm newborn to a plausible young adult weight without a sudden birthday jump', () => {
    const s=createNewHardcoreLife({seed:'body-growth',provinces:THAI_PROVINCES});
    const core=coreStats(s);core.adultHeightCm=166;
    let previous=core.weightKg;
    for(let month=1;month<=228;month++){
      s.simulationMonth=month;advanceCore(s);
      expect(core.weightKg-previous).toBeLessThan(1);
      previous=core.weightKg;
    }
    expect(core.heightCm).toBe(166);
    expect(core.weightKg).toBeGreaterThanOrEqual(51);
    expect(bmi(core)).toBeGreaterThanOrEqual(18.5);
  });

  it('lets an existing underweight adult save recover gradually without changing it on load', () => {
    const s=createNewHardcoreLife({seed:'body-legacy',provinces:THAI_PROVINCES,startingAgeYears:19});
    const core=coreStats(s);core.adultHeightCm=166;core.heightCm=166;core.weightKg=36.9;
    expect(coreStats(s).weightKg).toBe(36.9);
    for(let i=0;i<36;i++) {s.simulationMonth++;advanceCore(s);}
    expect(bmi(core)).toBeGreaterThanOrEqual(18.5);
    expect(core.weightKg).toBeLessThan(60);
  });

  it('quotes the actual monthly living charge and charges a routine once per month', () => {
    let s=createNewHardcoreLife({seed:'finance-regression',provinces:THAI_PROVINCES,startingAgeYears:25});
    s.finance.cashSatang=100_000_000;
    s.finance.ledger[s.finance.ledger.length-1].balanceAfterSatang=s.finance.cashSatang;
    const a=ACTIVITIES.find(a=>a.id==='act.weights')!;
    const set=executeCommand(s,{type:'SET_ROUTINE',activityId:a.id,days:3,minutes:60,actorId:s.playerId,expectedRevision:s.revision,commandId:'set-weight-routine'});
    expect(set.ok).toBe(true);if(!set.ok)return;s=set.state;
    const cost=routineMonthlyCost(s,a,3);
    for(let i=0;i<12;i++){
      s.phase='ACTIVE';s.pendingEvents=[];
      const next=advanceSingleMonth(s).state;
      const entries=next.finance.ledger.filter(e=>e.month===next.simulationMonth);
      const routine=entries.filter(e=>e.sourceId===a.id&&e.category==='ACTIVITY');
      const living=entries.filter(e=>e.sourceId===next.player.identity.currentProvinceId&&e.category==='LIVING');
      expect(routine).toHaveLength(1);
      expect(routine[0].amountSatang).toBe(-cost);
      expect(living).toHaveLength(1);
      expect(living[0].amountSatang).toBe(-monthlyLivingCosts(next).totalSatang);
      s=next;
    }
    for(const months of [1,3,6,12]){
      const recent=s.finance.ledger.filter(e=>e.month>s.simulationMonth-months);
      expect(recent.filter(e=>e.sourceId===a.id&&e.category==='ACTIVITY')).toHaveLength(months);
      expect(recent.filter(e=>e.sourceId===s.player.identity.currentProvinceId&&e.category==='LIVING')).toHaveLength(months);
    }
  });
});
