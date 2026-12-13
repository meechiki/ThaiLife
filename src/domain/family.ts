import {npcFullName} from './thaiNames.ts';
import {householdExpenseQuote} from './macroEconomy.ts';
import {closeDeceasedNpcLoan} from './dynamicLife.ts';
import {ensureFamilyTree,advanceFamilyTree,settleRelativeInheritance} from './familyTree.ts';
import {advanceAutonomousNpc,advanceParentRelationship,familyIncome,repayHouseholdDebt,annualFamilyGift} from './autonomousNpc.ts';
import {petSpec} from './pets.ts';
import {childPocket,provinceEconomy} from './economyBalance.ts';
import { thbToSatang, recordLedgerTransaction } from './money.ts';
import { hashSeed, nextRng, rngInt } from './rng.ts';
import { getAgeInYears } from './time.ts';
import type { GameState, HouseholdState, RelationshipEdge, WealthTier } from './types.ts';

const BASE: Record<WealthTier, {cash:number; income:number; expenses:number; debt:number; job:string}> = {
 VERY_POOR:{cash:200,income:8000,expenses:7600,debt:8000,job:'รับจ้างไม่ประจำ'},
 POOR:{cash:3000,income:18000,expenses:15500,debt:15000,job:'รับจ้างทั่วไป'},
 LOW_INCOME:{cash:25000,income:42000,expenses:29000,debt:35000,job:'พนักงาน / ค้าขาย'},
 MIDDLE:{cash:100000,income:100000,expenses:58000,debt:80000,job:'พนักงานบริษัท / ข้าราชการ'},
 WEALTHY:{cash:500000,income:240000,expenses:125000,debt:100000,job:'เจ้าของกิจการ'},
 TYCOON:{cash:1500000,income:550000,expenses:220000,debt:0,job:'ผู้บริหาร / นักลงทุน'},
};
const PERSONALITIES = ['KIND','STRICT','FRUGAL','SUPPORTIVE','BUSY'] as const;
export const isGuardian = (r: RelationshipEdge) => r.alive && (r.relation==='FATHER'||r.relation==='MOTHER'||r.caregiver===true);
export function ensureHousehold(state: GameState): HouseholdState {
 if (state.social.household) return state.social.household;
 const base = BASE[state.player.identity.wealthTier];
 let rng = hashSeed(state.seed+':household-v2');
 const roll=(min:number,max:number)=>{const r=rngInt(rng,min,max);rng=r.nextState;return r.value;};
 const age = getAgeInYears(state.simulationMonth,state.player.birthMonth);
 const parents=state.social.relationships.filter(isGuardian);
 for (const p of parents) {
   p.occupation ??= base.job;
   p.monthlyIncomeSatang ??= thbToSatang(Math.round(base.income*provinceEconomy(state.player.identity.birthProvinceId).wage/Math.max(1,parents.length)));
   p.personality ??= PERSONALITIES[roll(0,4)];
   p.health ??= roll(65,95);
   p.gender ??= p.relation==='FATHER'?'MALE':'FEMALE';
 }
 if(!state.social.relationships.some(r=>r.relation==='SIBLING')) {
   const count=roll(0,2);
   for(let i=0;i<count;i++){
     const male=roll(0,1)===1;
     const older=age<3||roll(0,1)===1;
     const siblingAge=older?age+roll(1,7):Math.max(0,age-roll(1,5));
     state.social.relationships.push({personId:'npc-sibling-'+i,name:npcFullName(state,'npc-sibling-'+i,male?'MALE':'FEMALE',state.player.identity.lastName),relation:'SIBLING',gender:male?'MALE':'FEMALE',ageMonths:siblingAge*12,affinity:roll(55,95),memories:[],alive:true,health:roll(70,100)});
   }
 }
 if(!state.social.relationships.some(r=>r.relation==='PET') && roll(1,100)<=55){
   const dog=roll(0,1)===1;
   state.social.relationships.push({personId:'npc-pet-0',name:dog?'เจ้าดำ':'ส้มจี๊ด',relation:'PET',species:dog?'DOG':'CAT',ageMonths:roll(6,48),affinity:80,memories:[],alive:true,health:90});
 }
 const household: HouseholdState = {cashSatang:thbToSatang(base.cash),monthlyIncomeSatang:parents.reduce((sum,p)=>sum+(p.monthlyIncomeSatang??0),0),monthlyExpensesSatang:thbToSatang(Math.round(base.expenses*(.5+.5*provinceEconomy(state.player.identity.birthProvinceId).cost))),debtSatang:thbToSatang(base.debt),requestCounts:{}};
 state.social.household=household;
 return household;
}
export function householdSpend(state:GameState, amount:number):boolean {
 const household=ensureHousehold(state);
 if(!Number.isSafeInteger(amount)||amount<0||household.cashSatang<amount)return false;
 household.cashSatang-=amount;return true;
}
export function householdCanFund(state:GameState, tuition:number):boolean {
 const h=state.social.household;
 if(tuition===0)return true;
 if(!h||!state.social.relationships.some(isGuardian))return false;
 const surplus=Math.max(0,h.monthlyIncomeSatang-h.monthlyExpensesSatang);
 return h.cashSatang>=tuition && surplus+Math.floor(h.cashSatang/24)>=tuition;
}
export function advanceHousehold(state:GameState):void {
 const h=ensureHousehold(state);h.requestCounts={};ensureFamilyTree(state);
 const age=getAgeInYears(state.simulationMonth,state.player.birthMonth);
 for(const r of state.social.relationships){
   if(!r.alive)continue;r.ageMonths++;
   const years=Math.floor(r.ageMonths/12);
   const pet=r.relation==='PET';
   const risk=pet?Math.min(.5,Math.max(0,r.ageMonths/12-petSpec(r).senior)*.012):Math.min(.5,Math.max(0,years-60)*.0008);
   const mortality=nextRng(hashSeed(state.seed+':mortality:'+r.personId+':'+state.simulationMonth)).value;
   if(mortality<risk*(1+(100-(r.health??80))/100)||years>=(pet?petSpec(r).max:115)){r.alive=false;r.monthlyIncomeSatang=0;closeDeceasedNpcLoan(state,r);settleRelativeInheritance(state,r);state.timeline=[{id:'npc-death-'+r.personId,month:state.simulationMonth,ageYears:age,type:'LIFE',title:r.name+' เสียชีวิต',detail:'อายุ '+years+' ปี'},...state.timeline];continue;}
   if(r.relation==='CHILD'&&!r.childPath){r.educationStage=years<3?'วัยเด็ก':years<6?'อนุบาล':years<12?'ประถมศึกษา':years<15?'มัธยมต้น':years<18?'มัธยมปลาย / ปวช.':years<22?'เรียนต่อ / ทำงาน':'วัยทำงาน';r.occupation=r.educationStage;if(years>=22)r.monthlyIncomeSatang??=1500000;}
   if(r.relation!=='CHILD')advanceAutonomousNpc(state,r);
 }
 advanceParentRelationship(state);
 advanceFamilyTree(state);
 h.monthlyIncomeSatang=familyIncome(state);
 h.cashSatang+=h.monthlyIncomeSatang;
 // Essential costs never generate negative child cash. Household shortfalls accrue as household debt.
 h.baseExpensesSatang??=Math.round(h.monthlyExpensesSatang/Math.max(.01,(state.world.costOfLivingIndex*.75+(state.world.macroEconomy?.utilityIndex??100)*.15+(state.world.macroEconomy?.fuelIndex??100)*.1)/100));
 h.monthlyExpensesSatang=householdExpenseQuote(state);
 if(age>=18&&!state.social.relationships.some(isGuardian))h.monthlyExpensesSatang=0;
 const expense=h.monthlyExpensesSatang;
 if(!householdSpend(state,expense)){h.debtSatang+=expense-h.cashSatang;h.cashSatang=0;}
 const livingPets=state.social.relationships.filter(r=>r.alive&&r.relation==='PET');const petCost=livingPets.reduce((sum,r)=>sum+petSpec(r).monthly,0);
 if(age<18&&petCost>0&&!householdSpend(state,thbToSatang(petCost))){h.debtSatang+=thbToSatang(petCost)-h.cashSatang;h.cashSatang=0;}
 if(age>=18){const children=state.social.relationships.filter(r=>r.alive&&r.relation==='CHILD'&&r.ageMonths<216).reduce((n,r)=>n+(r.custody==='SHARED'?.5:1),0);const cost=thbToSatang(children*3500+petCost);if(cost>0)state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'LIVING',amountSatang:-cost,sourceId:'dependents',description:'ค่าเลี้ยงดูครอบครัวและสัตว์เลี้ยง',txSeq:9001});}
 repayHouseholdDebt(state);
 annualFamilyGift(state);
 const pocket=childPocket(state);
 if(pocket>0&&householdSpend(state,pocket)){
   state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'ALLOWANCE',amountSatang:pocket,sourceId:'household',description:'ค่าขนมจากผู้ปกครอง',txSeq:9000});
   const spent=Math.round(pocket*.9);
   if(spent>0)state.finance=recordLedgerTransaction(state.finance,{month:state.simulationMonth,category:'LIVING',amountSatang:-spent,sourceId:'child-pocket',description:'ค่าขนม อาหารว่าง และของใช้ส่วนตัว',txSeq:9002});
 }
}
