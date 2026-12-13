import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {ensureNpcDimensions,prepareIndependentHouseholds,settleIndependentHouseholds,advanceNpcSocialNetwork,npcConnections,recordNpcTransitions,npcHousehold} from '../src/domain/npcSociety.ts';
import {ensureNpcFinance} from '../src/domain/npcFinance.ts';
import {commandAgeAllowed} from '../src/domain/ageGates.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {eventPriority} from '../src/domain/eventPacing.ts';
import {monthDays,monthOccasions,calendarEntries} from '../src/domain/dailyCalendar.ts';
import {auditLedger,recordLedgerTransaction} from '../src/domain/money.ts';
import {continueChild} from '../src/domain/legacy.ts';
import {settleRelativeInheritance} from '../src/domain/familyTree.ts';
import {verifyStateInvariants} from '../src/domain/invariants.ts';
import type {GameState,RelationshipEdge,GameCommand} from '../src/domain/types.ts';
const life=(age=30)=>createNewHardcoreLife({seed:'phase1-depth',provinces:THAI_PROVINCES,startingAgeYears:age});
const npc=(id:string,over:Partial<RelationshipEdge>={}):RelationshipEdge=>({personId:id,name:id,relation:'RELATIVE',ageMonths:360,alive:true,affinity:80,memories:[],savingsSatang:5000000,monthlyIncomeSatang:3000000,health:90,...over});
const base=(s:GameState)=>({actorId:s.playerId,expectedRevision:s.revision,commandId:'qa-'+s.revision});
describe('Phase 1 final society and integrity',()=>{
 it('central age policy blocks underage commands while allowing normal childhood',()=>{
  const s=life(5),b=base(s);
  const cmds:GameCommand[]=[{...b,type:'FINANCE_ASSET',targetId:'car'},{...b,type:'MARKET_TRADE',action:'BUY',targetId:'stock',units:1},{...b,type:'BANK_TRANSFER',direction:'DEPOSIT',amountSatang:100},{...b,type:'CAREER_ACTION',action:'START_PARTTIME',targetId:'admin'},{...b,type:'LIFE_ACTION',action:'HOME_RENT',targetId:'ROOM'},{...b,type:'CREATOR_ACTION',action:'CREATE',platform:'facebook'},{...b,type:'SOCIAL_ACTION',action:'MARRY'},{...b,type:'LIFE_ACTION',action:'GIVE_MONEY',targetId:'npc-father'}];
  for(const cmd of cmds){expect(commandAgeAllowed(s,cmd)).toBe(false);const result=executeCommand(s,cmd);expect(result.ok).toBe(false);if(!result.ok)expect(result.errorCode).toBe('AGE_REQUIREMENT_NOT_MET');}
  expect(commandAgeAllowed(s,{...b,type:'APPLY_ACTIVITY',activityId:'act.rest'})).toBe(true);
  expect(commandAgeAllowed(life(20),{...b,type:'FINANCE_ASSET',targetId:'car'})).toBe(true);
 });
 it('has stable, bounded, independent seven-dimensional NPC profiles',()=>{const s=life(),a=npc('a',{lifeTrait:'SAVER'}),b=npc('b',{lifeTrait:'SPENDER'});const da=ensureNpcDimensions(s,a);expect(Object.keys(da)).toHaveLength(7);expect(Object.values(da).every(x=>x>=0&&x<=100)).toBe(true);expect(da).not.toEqual(ensureNpcDimensions(s,b));const saved=JSON.parse(JSON.stringify(a)) as RelationshipEdge;s.simulationMonth+=12;expect(ensureNpcDimensions(s,saved)).toEqual(da);});
 it('funds independent household only from member cash, and charges a child once',()=>{
  const s=life(),a=npc('a',{familyPartnerId:'b'}),b=npc('b',{familyPartnerId:'a'}),c=npc('child',{ageMonths:24,familyParentIds:['a','b'],savingsSatang:0,monthlyIncomeSatang:0});s.social.relationships=[a,b,c];ensureNpcFinance(s,a);ensureNpcFinance(s,b);prepareIndependentHouseholds(s);
  const h=npcHousehold(s,a)!;expect(h).toBe(npcHousehold(s,b));expect(h.childIds).toEqual(['child']);const before=(a.savingsSatang??0)+(b.savingsSatang??0)+h.cashSatang;
  settleIndependentHouseholds(s);expect(h.expenseSatang).toBe(780000);expect((a.savingsSatang??0)+(b.savingsSatang??0)+h.cashSatang-h.debtSatang).toBe(before-h.expenseSatang);const settled=structuredClone(h);settleIndependentHouseholds(s);expect(h).toEqual(settled);expect(verifyStateInvariants(s)).toEqual([]);
 });
 it('dissolves shared cash and debt once when NPC spouses separate',()=>{const s=life(),a=npc('a',{familyPartnerId:'b'}),b=npc('b',{familyPartnerId:'a'});s.social.relationships=[a,b];ensureNpcFinance(s,a);ensureNpcFinance(s,b);prepareIndependentHouseholds(s);const h=npcHousehold(s,a)!;h.cashSatang=101;h.debtSatang=53;const before=a.savingsSatang!+b.savingsSatang!;delete a.familyPartnerId;delete b.familyPartnerId;prepareIndependentHouseholds(s);expect(h.active).toBe(false);expect(a.savingsSatang!+b.savingsSatang!).toBe(before+101);expect(a.personalFinance!.debtSatang+b.personalFinance!.debtSatang).toBe(53);prepareIndependentHouseholds(s);expect(a.savingsSatang!+b.savingsSatang!).toBe(before+101);});
 it('records observed life transitions and not fabricated childhood histories',()=>{const s=life(),a=npc('a');s.social.relationships=[a];const previous=structuredClone(s);s.simulationMonth++;a.autonomousLife={employment:'EMPLOYED'};a.occupation='ช่าง';recordNpcTransitions(s,previous);expect(a.lifeHistory?.some(h=>h.kind==='CAREER'&&h.ageMonths===360)).toBe(true);recordNpcTransitions(s,previous);expect(a.lifeHistory?.filter(h=>h.kind==='CAREER')).toHaveLength(1);});
 it('creates bounded autonomous social connections, without self-edges',()=>{const s=life();s.social.relationships=Array.from({length:8},(_,i)=>npc('p'+i,{contextId:'shared'}));for(let i=0;i<100;i++){s.simulationMonth+=3;advanceNpcSocialNetwork(s);}const bonds=Object.values(s.social.npcSocialBonds??{});expect(bonds.length).toBeGreaterThan(0);expect(bonds.every(b=>b.a!==b.b)).toBe(true);for(const p of s.social.relationships)expect(npcConnections(s,p.personId).length).toBeLessThanOrEqual(4);});
 it('shows fixed festivals on correct dates and labels the simulated lunar dates',()=>{expect(monthDays(25)).toBe(29);expect(monthOccasions(3).map(x=>x.day)).toEqual([13,14,15]);expect(monthOccasions(7)[0].day).toBe(12);expect(monthOccasions(10)[0].simulated).toBe(true);const s=life(0);expect(calendarEntries(s,0).some(e=>e.id==='player-birthday')).toBe(true);});
 it('keeps financial decision popups and logs lower priority social events',()=>{expect(eventPriority('evt.dynamic.loan')).toBe('DECISION');expect(eventPriority('evt.dynamic.funeral')).toBe('IMPORTANT');expect(eventPriority('evt.dynamic.npc-birthday')).toBe('JOURNAL');});
 it('assigns unique ledger IDs, checks continuity and does not hide actual mismatches',()=>{const s=life();for(let i=0;i<2;i++)s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'EVENT',amountSatang:100,sourceId:'fixture',description:'test',txSeq:99});expect(auditLedger(s.finance)).toEqual([]);s.finance.ledger.at(-1)!.balanceAfterSatang++;expect(auditLedger(s.finance).length).toBeGreaterThan(0);});
 it('settles an NPC estate only once and divides net property between heirs',()=>{const s=life(),r=npc('r',{relation:'FATHER',alive:false,savingsSatang:1001}),h=npc('heir',{relation:'SIBLING',familyParentIds:['r'],savingsSatang:0});s.social.relationships=[r,h];ensureNpcFinance(s,r).debtSatang=100;const before=s.finance.cashSatang;settleRelativeInheritance(s,r);expect(s.finance.cashSatang-before+h.savingsSatang!).toBe(901);expect(r.savingsSatang).toBe(0);settleRelativeInheritance(s,r);expect(s.finance.cashSatang-before+h.savingsSatang!).toBe(901);});
 it('distributes all player estate shares, keeps existing child cash and does not create household seed money on succession',()=>{const s=life(50),a=npc('a',{relation:'CHILD',savingsSatang:100}),b=npc('b',{relation:'CHILD',savingsSatang:200});s.social.relationships=[a,b];s.finance.cashSatang=1001;s.finance.bankDepositSatang=0;s.finance.assets=[];s.finance.loans=[];s.phase='DECEASED';const n=continueChild(s,'a')!;const sibling=n.social.relationships.find(r=>r.personId==='b')!;expect(n.finance.cashSatang+sibling.savingsSatang!).toBe(1301);expect(n.social.household?.cashSatang).toBe(0);expect(a.savingsSatang).toBe(100);expect(b.savingsSatang).toBe(200);});
});
