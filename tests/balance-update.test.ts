import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {PART_TIME} from '../src/content/careerExtras.ts';
import {partTimeHours,partTimeMonthly,partTimeRate,validPartTimeShift} from '../src/domain/economyBalance.ts';
import {scheduleLoad} from '../src/domain/careerLoad.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {RENT_TYPES} from '../src/domain/housing.ts';
import {assetOffers,marketPrice} from '../src/domain/assetInventory.ts';
import {settleLifestyle} from '../src/domain/coreStats.ts';
const make=(age=22)=>{const s=createNewHardcoreLife({seed:'balance-update',provinces:THAI_PROVINCES,startingAgeYears:age});s.finance.cashSatang=10000000;s.finance.ledger=[];return s;};
describe('balance update',()=>{
 it('caps part time wages and validates custom shifts',()=>{const s=make();for(const j of PART_TIME){expect(partTimeRate(s,j)).toBeGreaterThanOrEqual(40);expect(partTimeRate(s,j)).toBeLessThanOrEqual(55);}const j=PART_TIME[0];expect(partTimeMonthly(s,j,{hoursPerDay:4,daysPerWeek:3})).toBe(Math.round(partTimeRate(s,j)*52)*100);expect(validPartTimeShift(17,4,4)).toBe(false);expect(validPartTimeShift(22,8,6)).toBe(false);const r=executeCommand(s,{type:'CAREER_ACTION',actorId:s.playerId,expectedRevision:s.revision,commandId:'shift',action:'START_PARTTIME',targetId:j.id+'|4|3'});expect(r.ok).toBe(true);if(r.ok){expect(partTimeHours(r.state,j)).toBe(12);expect(scheduleLoad(r.state).part).toBe(12);}});
 it('offers more houses and records annual lifestyle consequences',()=>{const s=make();expect(RENT_TYPES.length).toBe(9);expect(assetOffers(s).some(a=>a.id.endsWith(':mansion'))).toBe(true);s.player.lifestyle='FRUGAL';s.player.stats.primary.happiness.base=60;settleLifestyle(s);expect(s.player.stats.primary.happiness.base).toBeLessThan(60);expect(s.timeline.some(t=>t.title.includes('ชีวิตความเป็นอยู่'))).toBe(true);});
 it('tracks actual stock cost and realized gains',()=>{const s=make();const r=executeCommand(s,{type:'MARKET_TRADE',actorId:s.playerId,expectedRevision:s.revision,commandId:'buy',targetId:'TTC',action:'BUY',units:2});expect(r.ok).toBe(true);if(!r.ok)return;const price=marketPrice(r.state,'TTC');expect(r.state.finance.stockCost?.TTC.costSatang).toBe(price*2);r.state.finance.market={...r.state.finance.market,TTC:{price:price+100,history:[price,price+100]}};const sold=executeCommand(r.state,{type:'MARKET_TRADE',actorId:s.playerId,expectedRevision:r.state.revision,commandId:'sell',targetId:'TTC',action:'SELL',units:1});expect(sold.ok).toBe(true);if(sold.ok){expect(sold.state.finance.stockCost?.TTC.costSatang).toBe(price);expect(sold.state.finance.stockCost?.TTC.realizedSatang).toBe(100);}});
});
