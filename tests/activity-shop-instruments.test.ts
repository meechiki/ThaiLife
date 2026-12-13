import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {ACTIVITIES} from '../src/content/activities.ts';
import {assetOffers} from '../src/domain/assetInventory.ts';
import {activitySessionCost,ownsInstrumentFor} from '../src/domain/instrumentPractice.ts';
import {HOME_PRACTICE_ANNUAL_XP,homePracticeRemaining} from '../src/domain/instrumentPractice.ts';
import {routineMonthlyCost} from '../src/domain/economyBalance.ts';
import {advanceSingleMonth} from '../src/simulation/monthlyPipeline.ts';

const life=()=>{const s=createNewHardcoreLife({seed:'shop-music',provinces:THAI_PROVINCES,startingAgeYears:25});s.finance.cashSatang=100000000;return s;};
const cmd=(s:ReturnType<typeof life>,commandId:string)=>({actorId:s.playerId,expectedRevision:s.revision,commandId});

describe('activity shop and home practice',()=>{
 it('sells the same house and vehicle offers as the asset menu',()=>{
  const offers=assetOffers(life());
  expect(offers.some(a=>a.kind==='CAR'&&a.name==='Honda City S')).toBe(true);
  expect(offers.some(a=>a.kind==='HOUSE'&&a.sourceUrl?.includes('apthai.com'))).toBe(true);
  expect(offers.filter(a=>a.id.startsWith('instrument-'))).toHaveLength(6);
 });
 it('buying a guitar charges once, logs ownership, and makes manual and recurring practice free',()=>{
  let s=life();const guitar=ACTIVITIES.find(a=>a.id==='act.play_music')!;
  const purchase=executeCommand(s,{type:'ASSET_TRADE',action:'BUY',targetId:'instrument-guitar-f310',...cmd(s,'buy-guitar')});
  expect(purchase.ok).toBe(true);if(!purchase.ok)return;s=purchase.state;
  expect(s.finance.cashSatang).toBe(99515000);
  expect(s.timeline[0].title).toContain('Yamaha F310');
  expect(ownsInstrumentFor(s,guitar.id)).toBe(true);
  expect(activitySessionCost(s,guitar)).toBe(0);
  expect(routineMonthlyCost(s,guitar,3)).toBe(0);
  const before=s.finance.cashSatang;
  const practice=executeCommand(s,{type:'APPLY_ACTIVITY',activityId:guitar.id,...cmd(s,'practice-guitar')});
  expect(practice.ok).toBe(true);if(!practice.ok)return;s=practice.state;
  expect(s.finance.cashSatang).toBe(before);
  expect(s.timeline[0].detail).toContain('ไม่เสียค่าเรียน');
  const routine=executeCommand(s,{type:'SET_ROUTINE',activityId:guitar.id,days:3,minutes:60,...cmd(s,'routine-guitar')});
  expect(routine.ok).toBe(true);
  if(!routine.ok)return;s=routine.state;
  expect(routineMonthlyCost(s,guitar,3)).toBe(0);
  const ownedId=s.finance.assets?.find(a=>a.offerId==='instrument-guitar-f310')?.id;
  const sold=executeCommand(s,{type:'ASSET_TRADE',action:'SELL',targetId:ownedId!,...cmd(s,'sell-guitar')});
  expect(sold.ok).toBe(true);if(!sold.ok)return;
  expect(activitySessionCost(sold.state,guitar)).toBe(guitar.costSatang);
  expect(routineMonthlyCost(sold.state,guitar,3)).toBeGreaterThan(0);
 });
 it('a keyboard allows piano practice, but not drums or guitar',()=>{
  const s=life(),offer=assetOffers(s).find(a=>a.id==='instrument-keyboard-psr-e383')!;
  (s.finance.assets??=[]).push({id:'keyboard',offerId:offer.id,kind:offer.kind,name:offer.name,detail:offer.detail,icon:offer.icon,valueSatang:offer.priceSatang,acquiredMonth:s.simulationMonth,source:'GIFT'});
  expect(ownsInstrumentFor(s,'act.piano')).toBe(true);
  expect(ownsInstrumentFor(s,'act.drums')).toBe(false);
  expect(ownsInstrumentFor(s,'act.play_music')).toBe(false);
 });
 it('shares a yearly benefit cap across free sessions and a free routine, then resets next year',()=>{
  let s=life();
  const purchase=executeCommand(s,{type:'ASSET_TRADE',action:'BUY',targetId:'instrument-guitar-f310',...cmd(s,'cap-buy')});
  expect(purchase.ok).toBe(true);if(!purchase.ok)return;s=purchase.state;
  const manual=executeCommand(s,{type:'APPLY_ACTIVITY',activityId:'act.play_music',...cmd(s,'cap-manual')});
  expect(manual.ok).toBe(true);if(!manual.ok)return;s=manual.state;
  const routine=executeCommand(s,{type:'SET_ROUTINE',activityId:'act.play_music',days:7,minutes:120,...cmd(s,'cap-routine')});
  expect(routine.ok).toBe(true);if(!routine.ok)return;s=routine.state;
  for(let i=0;i<11;i++){
   s.phase='ACTIVE';s.pendingEvents=[];
   const result=advanceSingleMonth(s);s=result.state;
   expect(homePracticeRemaining(s,'act.play_music')).toBeGreaterThanOrEqual(0);
   expect(s.player.annualHomePractice?.usedXp['act.play_music']).toBeLessThanOrEqual(HOME_PRACTICE_ANNUAL_XP);
   expect(s.finance.ledger.filter(e=>e.sourceId==='act.play_music'&&e.category==='ACTIVITY')).toHaveLength(0);
  }
  expect(homePracticeRemaining(s,'act.play_music')).toBe(0);
  const beforeXp=s.player.skills['skill.guitar'].xp;
  const extra=executeCommand(s,{type:'APPLY_ACTIVITY',activityId:'act.play_music',...cmd(s,'cap-extra')});
  expect(extra.ok).toBe(true);if(!extra.ok)return;s=extra.state;
  expect(s.player.skills['skill.guitar'].xp).toBe(beforeXp);
  s.phase='ACTIVE';s.pendingEvents=[];s=advanceSingleMonth(s).state;
  expect(homePracticeRemaining(s,'act.play_music')).toBeGreaterThan(0);
 });
});
