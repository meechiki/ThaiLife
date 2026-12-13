import {auditLedger} from '../src/domain/money.ts';
import {describe,it,expect} from 'vitest';
import {createNewHardcoreLife} from '../src/domain/characterGen.ts';
import {THAI_PROVINCES} from '../src/content/provinces.ts';
import {advanceAnnualEconomy} from '../src/domain/annualEconomy.ts';
import {advanceMacroEconomy} from '../src/domain/macroEconomy.ts';
import {advanceSingleMonth} from '../src/simulation/monthlyPipeline.ts';
import {executeCommand} from '../src/simulation/commandHandler.ts';
import {verifyStateInvariants} from '../src/domain/invariants.ts';
import {continueChild} from '../src/domain/legacy.ts';
import {advanceFamilyTree} from '../src/domain/familyTree.ts';
import {advanceHousehold} from '../src/domain/family.ts';
import {totalNpcReceivables} from '../src/domain/dynamicLife.ts';
import type {GameState,RelationshipEdge} from '../src/domain/types.ts';

const env=(globalThis as unknown as {process?:{env:Record<string,string|undefined>}}).process?.env??{};
const fullCount=Number(env.TL_FULL_LIVES??48),offset=Number(env.TL_LIFE_OFFSET??0);
const make=(seed:string,startingAgeYears=0)=>createNewHardcoreLife({seed,provinces:THAI_PROVINCES,startingAgeYears});
const check=(s:GameState)=>{
 const errors=[...verifyStateInvariants(s),...auditLedger(s.finance)];
 const ids=s.social.relationships.map(r=>r.personId);
 if(new Set(ids).size!==ids.length)errors.push('duplicate NPC ID');
 if(s.social.relationships.some(r=>!Number.isInteger(r.ageMonths)||r.ageMonths<0))errors.push('invalid NPC age');
 if(s.social.relationships.some(r=>r.familyParentIds?.includes(r.personId)||r.familyPartnerId===r.personId))errors.push('self family link');
 if(s.social.relationships.some(r=>r.familyPartnerId&&!s.social.relationships.some(p=>p.personId===r.familyPartnerId&&p.familyPartnerId===r.personId)))errors.push('asymmetric family link');
 if(s.social.relationships.some(r=>!r.alive&&(r.personalFinance?.playerLoan?.principalSatang??0)>0))errors.push('deceased borrower retains loan');
 if(!Number.isSafeInteger(totalNpcReceivables(s)))errors.push('invalid receivables');
 if(s.world.macroEconomy){const m=s.world.macroEconomy;if([m.fuelIndex,m.utilityIndex,m.goodsIndex,m.serviceIndex,m.demandIndex].some(x=>!Number.isFinite(x)||x<=0||x>5000))errors.push('invalid macro index');if(m.history.length>40)errors.push('unbounded history');}
 if(errors.length)throw Error(s.seed+' month '+s.simulationMonth+': '+errors.join('; '));
};
function resolve(s:GameState):GameState{
 const e=s.pendingEvents[0];if(!e)throw Error('missing pending event '+s.seed);
 const choices=[...e.choices].sort((a,b)=>Number(!!a.minCashSatang)-Number(!!b.minCashSatang)||Number(!!a.minStats)-Number(!!b.minStats));
 for(const choice of choices){const result=executeCommand(s,{type:'RESOLVE_EVENT_CHOICE',eventInstanceId:e.eventInstanceId,choiceId:choice.id,actorId:s.playerId,expectedRevision:s.revision,commandId:'qa-'+s.revision+'-'+choice.id});if(result.ok)return result.state;}
 throw Error(s.seed+' month '+s.simulationMonth+': no available choice for '+e.eventId);
}
// JSON omits optional undefined fields by design; compare the canonical shape, not JS property presence.
function stripUndefined(value:unknown):unknown{
 if(typeof value==='number'&&Object.is(value,-0))return 0;
 if(Array.isArray(value))return value.map(stripUndefined);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).map(([k,v])=>[k,stripUndefined(v)]));
 return value;
}
function activePolicy(s:GameState,policy:number):GameState{
 if(policy===0)return s;
 const age=Math.floor((s.simulationMonth-s.player.birthMonth)/12);
 const base=()=>({actorId:s.playerId,expectedRevision:s.revision,commandId:'qa-policy-'+s.revision});
 if(age>=18&&s.player.lifestyle!=='FRUGAL'){
  const r=executeCommand(s,{...base(),type:'SET_LIFESTYLE',lifestyle:'FRUGAL'});if(r.ok)s=r.state;
 }
 if(age>=15&&!s.player.govService&&!s.player.careerExtras?.partTime){
  const r=executeCommand(s,{...base(),type:'CAREER_ACTION',action:'START_PARTTIME',targetId:'admin'});if(r.ok)s=r.state;
 }
 if(policy===2&&age>=15&&!s.player.govService&&!s.player.careerExtras?.freelance){
  const r=executeCommand(s,{...base(),type:'CAREER_ACTION',action:'ACCEPT_RECURRING',targetId:'petsit'});if(r.ok)s=r.state;
 }
 if(s.player.stats.primary.health.base<65||s.player.stats.primary.stress.base>70){
  const r=executeCommand(s,{...base(),type:'APPLY_ACTIVITY',activityId:'act.rest'});if(r.ok)s=r.state;
 }
 return s;
}
describe('Phase 1.6 QA and balancing',()=>{
 it('validates 10,000 independently seeded newborn profiles and initial family graphs',()=>{
  const tiers=new Set<string>(),provinces=new Set<string>(),worlds=new Set<string>();let relatives=0;
  for(let i=0;i<10000;i++){const s=make('qa-birth-'+i);check(s);tiers.add(s.player.identity.wealthTier);provinces.add(s.player.identity.birthProvinceId);worlds.add(s.worldId);relatives+=s.social.relationships.filter(r=>r.relation==='RELATIVE').length;}
  expect(tiers.size).toBeGreaterThanOrEqual(5);expect(provinces.size).toBeGreaterThanOrEqual(60);expect(worlds.size).toBeGreaterThanOrEqual(9990);expect(relatives).toBeGreaterThan(10000);
  console.log('QA_BIRTH '+JSON.stringify({profiles:10000,worlds:worlds.size,tiers:tiers.size,provinces:provinces.size,relatives}));
 },120000);
 it('runs 100 independent economies for 100 years with monthly inflation and annual shocks',()=>{
  let months=0,min=Infinity,max=0,capped=0;
  for(let i=0;i<100;i++){const s=make('qa-economy-'+i);for(let j=0;j<1200;j++){s.simulationMonth++;advanceAnnualEconomy(s);advanceMacroEconomy(s);months++;const idx=s.world.costOfLivingIndex;if(!Number.isFinite(idx)||idx<70||idx>5000)throw Error(s.seed+' cost index '+idx);min=Math.min(min,idx);max=Math.max(max,idx);if(idx>=5000)capped++;}check(s);}
  console.log('QA_ECONOMY '+JSON.stringify({worlds:100,months,min,max,cappedMonths:capped}));expect(months).toBe(120000);expect(capped/months).toBeLessThan(.01);
 },120000);
 it('plays actual monthly engine and resolves events until death or age 100',()=>{
  if(!Number.isSafeInteger(fullCount)||fullCount<1||fullCount>10000||!Number.isSafeInteger(offset)||offset<0)throw Error('Invalid QA shard configuration');
  let months=0,events=0,deaths=0,maxAge=0,maxPeople=0,completed=0;const ageBuckets:Record<string,number>={},policies:Record<string,{lives:number;months:number;deaths:number;ageTotal:number;events:number}>={};
  for(let i=0;i<fullCount;i++){
   let s=make('qa-life-'+(offset+i),0);const start=s.simulationMonth,policy=(offset+i)%3;let steps=0,lifeEvents=0;
   while(s.phase!=='DECEASED'&&s.simulationMonth-s.player.birthMonth<1200){
    const before=s.simulationMonth;
    if(s.phase==='AWAITING_EVENT'){s=resolve(s);events++;lifeEvents++;}else{s=activePolicy(s,policy);s=advanceSingleMonth(s,0).state;}
    check(s);if(++steps>2400)throw Error(s.seed+' event loop');
    maxPeople=Math.max(maxPeople,s.social.relationships.length);
    if(s.simulationMonth!==before&&s.simulationMonth%120===0){const restored=JSON.parse(JSON.stringify(s)) as GameState;check(restored);expect(restored,s.seed+' save at '+s.simulationMonth).toEqual(stripUndefined(s));if(s.phase==='ACTIVE'){const originalNext=advanceSingleMonth(s,0).state,reloadedNext=advanceSingleMonth(restored,0).state;expect(stripUndefined(reloadedNext),s.seed+' next tick at '+s.simulationMonth).toEqual(stripUndefined(originalNext));}s=restored;}
   }
   const age=Math.floor((s.simulationMonth-s.player.birthMonth)/12);months+=s.simulationMonth-start;maxAge=Math.max(maxAge,age);if(s.phase==='DECEASED')deaths++;else completed++;const stats=policies[policy]??={lives:0,months:0,deaths:0,ageTotal:0,events:0};stats.lives++;stats.months+=s.simulationMonth-start;stats.deaths+=Number(s.phase==='DECEASED');stats.ageTotal+=age;stats.events+=lifeEvents;const bucket=Math.floor(age/10)*10;ageBuckets[bucket]=(ageBuckets[bucket]??0)+1;
   if(fullCount>=100&&(i+1)%50===0)console.log('QA_PROGRESS '+JSON.stringify({offset,completed:i+1,planned:fullCount,months,events}));
  }
  console.log('QA_LIVES '+JSON.stringify({lives:fullCount,offset,months,events,deaths,reached100:completed,maxAge,maxPeople,ageBuckets,policies}));expect(deaths+completed).toBe(fullCount);
 },1800000);
 it('does not remarry a deceased sibling spouse, or create children with that spouse',()=>{
  const s=make('widow',30);const sibling:RelationshipEdge={personId:'qa-sibling',name:'พี่',relation:'SIBLING',ageMonths:360,affinity:80,alive:true,memories:[],autonomousLife:{married:true,children:0}};s.social.relationships.push(sibling);advanceFamilyTree(s);const spouse=s.social.relationships.find(x=>x.personId===sibling.familyPartnerId)!;spouse.alive=false;advanceFamilyTree(s);sibling.autonomousLife!.children=1;s.simulationMonth++;advanceFamilyTree(s);expect(sibling.familyPartnerId).toBeUndefined();expect(s.social.relationships.some(x=>x.kinship==='NIECE_NEPHEW'&&x.parentId===sibling.personId)).toBe(false);check(s);
 });
 it('stops fictitious household bills after the adult player has no living guardian',()=>{
  const s=make('closed-household',40);for(const r of s.social.relationships)if(r.relation==='FATHER'||r.relation==='MOTHER')r.alive=false;
  const h=s.social.household!,debt=h.debtSatang,cash=h.cashSatang;s.simulationMonth++;advanceHousehold(s);expect(h.monthlyExpensesSatang).toBe(0);expect(h.debtSatang).toBeLessThanOrEqual(debt);expect(h.cashSatang).toBeLessThanOrEqual(cash);
 });
 it('continues the next generation without mutating the previous economy or retaining fictitious housing',()=>{
  const s=make('qa-legacy',45);advanceAnnualEconomy(s);advanceMacroEconomy(s);s.social.relationships.push({personId:'qa-child',name:'ลูก',relation:'CHILD',ageMonths:240,alive:true,affinity:80,memories:[],savingsSatang:100000});s.phase='DECEASED';const next=continueChild(s,'qa-child')!;expect(next).toBeTruthy();expect(next.worldId).toBe(s.worldId);expect(next.world.macroEconomy).toEqual(s.world.macroEconomy);next.world.macroEconomy!.goodsIndex=321;expect(s.world.macroEconomy!.goodsIndex).not.toBe(321);check(next);
 });
});
