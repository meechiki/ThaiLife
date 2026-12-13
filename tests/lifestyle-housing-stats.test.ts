import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {advanceCore,ensureCore,applyCoreActivity} from '../src/domain/coreStats.ts';
import {ACTIVITIES} from '../src/content/activities.ts';
import {assetOffers,PROPERTY} from '../src/domain/assetInventory.ts';
import {RENT_TYPES,rentPrice,housingAction} from '../src/domain/housing.ts';
import {verifyStateInvariants} from '../src/domain/invariants.ts';
const make=()=>createNewHardcoreLife({seed:'balanced-life-test',provinces:THAI_PROVINCES,startingAgeYears:25});
describe('stat recovery and expanded housing',()=>{
 it('recovers low happiness in a stable low-stress life',()=>{const s=make();s.player.stats.primary.happiness.base=20;s.player.stats.primary.stress.base=0;const before=s.player.stats.primary.happiness.base;for(let i=0;i<6;i++){s.simulationMonth++;advanceCore(s);}expect(s.player.stats.primary.happiness.base).toBeGreaterThanOrEqual(before+6);});
 it('allows adult knowledge to decay, and practice resets inactivity',()=>{const s=make();delete s.player.education.currentEnrollment;const c=ensureCore(s);c.lastLearningMonth=s.simulationMonth;c.knowledge=90;c.analysis=90;c.learning=90;c.memory=90;c.focus=90;s.player.stats.primary.intelligence.base=90;for(let i=0;i<36;i++){s.simulationMonth++;advanceCore(s);}expect(s.player.stats.primary.intelligence.base).toBeLessThan(90);expect(c.knowledge).toBeLessThan(90);const a=ACTIVITIES.find(a=>a.id==='act.chess')!;applyCoreActivity(s,a,1);expect(c.lastLearningMonth).toBe(s.simulationMonth);});
 it('has diverse local housing with stable IDs and eight rental options',()=>{const s=make();const offers=assetOffers(s).filter(a=>PROPERTY.includes(a.kind));expect(offers.length).toBeGreaterThanOrEqual(26);expect(new Set(offers.map(a=>a.id)).size).toBe(offers.length);expect(RENT_TYPES).toHaveLength(8);s.finance.cashSatang=10_000_000;s.finance.ledger[s.finance.ledger.length-1].balanceAfterSatang=s.finance.cashSatang;const amount=rentPrice(s,'APARTMENT');expect(housingAction(s,'HOME_RENT','APARTMENT').ok).toBe(true);expect(s.finance.housing?.rentType).toBe('APARTMENT');expect(s.finance.ledger.at(-1)?.amountSatang).toBe(-amount);expect(verifyStateInvariants(s)).toEqual([]);});
});