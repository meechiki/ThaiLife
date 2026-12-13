import {describe,expect,it} from 'vitest';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {monthlyLivingCosts} from '../src/domain/livingCosts.ts';
import {verifyStateInvariants} from '../src/domain/invariants.ts';
import {advanceSingleMonth} from '../src/simulation/monthlyPipeline.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {buildSaveEnvelope} from '../src/infrastructure/indexedDbSave.ts';
import {parseAndValidateImportedSave,serializeSaveForExport} from '../src/infrastructure/exportImport.ts';

const make=(seed:string)=>createNewHardcoreLife({seed,provinces:THAI_PROVINCES,startingAgeYears:25});

describe('P0 critical health and negative cash recovery',()=>{
 it('allows care after the first zero-health month, then resets the critical streak',()=>{
  const old=make('critical-old-save');
  old.player.stats.primary.health={base:0,modifier:0};
  old.finance.cashSatang=1_000_000;
  old.finance.ledger[old.finance.ledger.length-1].balanceAfterSatang=old.finance.cashSatang;
  expect(old.player.health.criticalMonths).toBeUndefined();
  let s=advanceSingleMonth(old).state;
  expect(s.phase).not.toBe('DECEASED');
  expect(s.player.health.criticalMonths).toBe(1);
  s.phase='ACTIVE';s.pendingEvents=[];
  const rest=executeCommand(s,{type:'APPLY_ACTIVITY',activityId:'act.rest',actorId:s.playerId,expectedRevision:s.revision,commandId:'recover-health'});
  expect(rest.ok).toBe(true);if(!rest.ok)return;
  s=advanceSingleMonth({...rest.state,phase:'ACTIVE',pendingEvents:[]}).state;
  expect(s.phase).not.toBe('DECEASED');
  expect(s.player.health.criticalMonths).toBe(0);
  expect(verifyStateInvariants(s)).toEqual([]);
 });

 it('keeps a pre-change save without the optional health field importable',async()=>{
  const s=make('health-save-migration');
  delete s.player.health.criticalMonths;
  const envelope=await buildSaveEnvelope(s,'critical-legacy-save');
  const restored=await parseAndValidateImportedSave(serializeSaveForExport(envelope));
  expect(restored.ok).toBe(true);
 });

 it('explains negative cash through the ledger and offers lower recurring living cost',()=>{
  let s=make('cash-recovery');
  s.finance.cashSatang=0;
  s.finance.ledger[s.finance.ledger.length-1].balanceAfterSatang=0;
  s=advanceSingleMonth(s).state;
  expect(s.finance.cashSatang).toBeLessThan(0);
  expect(s.finance.loans).toHaveLength(0);
  const living=s.finance.ledger.filter(e=>e.month===s.simulationMonth&&e.category==='LIVING'&&e.sourceId===s.player.identity.currentProvinceId);
  expect(living).toHaveLength(1);
  expect(living[0].amountSatang).toBe(-monthlyLivingCosts(s).totalSatang);
  expect(verifyStateInvariants(s)).toEqual([]);
  s.phase='ACTIVE';s.pendingEvents=[];
  const frugal=executeCommand(s,{type:'SET_LIFESTYLE',lifestyle:'FRUGAL',actorId:s.playerId,expectedRevision:s.revision,commandId:'reduce-living'});
  expect(frugal.ok).toBe(true);if(!frugal.ok)return;
  expect(monthlyLivingCosts(frugal.state).totalSatang).toBeLessThan(monthlyLivingCosts(s).totalSatang);
  const shelter=executeCommand(frugal.state,{type:'LIFE_ACTION',action:'HOME_SHELTER',actorId:s.playerId,expectedRevision:frugal.state.revision,commandId:'seek-shelter'});
  expect(shelter.ok).toBe(true);if(!shelter.ok)return;
  expect(monthlyLivingCosts(shelter.state).housingAndDailySatang).toBeLessThanOrEqual(180000);
 });
});
