import {ensureNpcDimensions,prepareIndependentHouseholds,settleIndependentHouseholds} from './npcSociety.ts';
import {randomEventAllowed} from './eventPacing.ts';
import {macroIndex} from './macroEconomy.ts';
import {ensureNpcTrait,loanOutstanding} from './dynamicLife.ts';
import type {GameState,RelationshipEdge,NpcPersonalFinance,PendingEventInstance,OwnedAsset} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {getAgeInYears} from './time.ts';
import {thbToSatang,formatThb,recordLedgerTransaction} from './money.ts';
import {assetOffers,type AssetOffer} from './assetInventory.ts';
import {creditTerms} from './assetCredit.ts';
const draw=(s:GameState,key:string)=>nextRng(hashSeed(s.seed+':npc-budget:'+key)).value;
const round=(n:number)=>Math.max(0,Math.round(n));
const age=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
const parent=(r:RelationshipEdge)=>r.relation==='FATHER'||r.relation==='MOTHER';
const partner=(r:RelationshipEdge)=>r.relation==='PARTNER'||r.relation==='SPOUSE';
const property=(a:OwnedAsset|AssetOffer)=>a.kind==='HOUSE'||a.kind==='CONDO';
const vehicle=(a:OwnedAsset|AssetOffer)=>a.kind==='CAR'||a.kind==='MOTORCYCLE';
const clamp=(v:number)=>Math.max(0,Math.min(100,Math.round(v)));
const income=(r:RelationshipEdge)=>round(r.monthlyIncomeSatang??0);
const cash=(r:RelationshipEdge)=>round(r.savingsSatang??0);
function notice(s:GameState,r:RelationshipEdge,key:string,title:string,detail:string){
 r.memories=[title,...r.memories].slice(0,20);
 if(r.affinity>=50&&(parent(r)||partner(r)||['SIBLING','CHILD','FRIEND'].includes(r.relation)||r.caregiver))s.timeline.unshift({id:'npc-finance-'+r.personId+'-'+s.simulationMonth+'-'+key,month:s.simulationMonth,ageYears:age(s),type:'LIFE',title:r.name+' '+title,detail});
}
export function householdContributions(s:GameState):Record<string,number>{
 const out:Record<string,number>={},parents=s.social.relationships.filter(r=>r.alive&&parent(r));
 const ratio=parents.length>=2&&s.social.parentRelationship?.status==='SEPARATED'?.65:1;
 for(const p of parents){out[p.personId]=round(income(p)*ratio);const step=s.social.relationships.find(r=>r.alive&&r.personId===p.familyPartnerId&&r.kinship==='STEP_PARENT');if(step)out[step.personId]=round(income(step)*.25);}
 if(!parents.length){const c=s.social.relationships.find(r=>r.alive&&r.caregiver&&r.personId===s.social.caregiverId);if(c)out[c.personId]=round(income(c)*.45);}
 return out;
}
export function ensureNpcFinance(s:GameState,r:RelationshipEdge):NpcPersonalFinance{
 r.savingsSatang=cash(r);
 return r.personalFinance??={monthlyExpensesSatang:0,householdContributionSatang:0,playerContributionSatang:0,debtSatang:0,assets:[],loans:[],housing:parent(r)||r.ageMonths<264?'FAMILY':'RENT',happiness:round(55+draw(s,r.personId+':happiness')*30)};
}
export function npcDebt(r:RelationshipEdge){const f=r.personalFinance;return f?f.debtSatang+f.loans.reduce((n,l)=>n+l.principalSatang,0)+loanOutstanding(r):0;}
export function npcNetWorth(r:RelationshipEdge){return cash(r)+(r.personalFinance?.assets??[]).reduce((n,a)=>n+a.valueSatang,0)-npcDebt(r);}
function pay(r:RelationshipEdge,f:NpcPersonalFinance,amount:number){const covered=Math.min(cash(r),amount);r.savingsSatang=cash(r)-covered;f.debtSatang+=amount-covered;}
function settleLoans(s:GameState,r:RelationshipEdge,f:NpcPersonalFinance){
 for(const l of f.loans){
  const interest=round(l.principalSatang*l.annualRate/12),due=Math.min(l.paymentSatang,l.principalSatang+interest);
  const paid=Math.min(cash(r),due);r.savingsSatang=cash(r)-paid;l.principalSatang=Math.max(0,l.principalSatang+interest-paid);l.missed=paid<due?l.missed+1:0;f.monthlyExpensesSatang+=paid;
  if(l.missed>=3&&l.principalSatang>0){const a=f.assets.find(x=>x.id===l.assetId);if(a){const proceeds=round(a.valueSatang*.75);f.assets=f.assets.filter(x=>x.id!==a.id);if(property(a))f.housing='RENT';const net=proceeds-l.principalSatang;if(net>=0)r.savingsSatang=cash(r)+net;else f.debtSatang-=net;notice(s,r,'repo-'+a.id,'ถูกยึด '+a.name,'ค้างชำระ 3 งวด · หนี้ส่วนที่เหลือ '+formatThb(Math.max(0,-net)));}else f.debtSatang+=l.principalSatang;l.principalSatang=0;}
 }
 f.loans=f.loans.filter(l=>l.principalSatang>0);
}
export function npcPurchase(s:GameState,r:RelationshipEdge,a:AssetOffer):boolean{
 const f=ensureNpcFinance(s,r),salary=income(r),available=salary-f.householdContributionSatang-f.playerContributionSatang;
 if(loanOutstanding(r)>0||!r.alive||r.ageMonths<Math.max(a.minAge,18)*12||(!vehicle(a)&&!property(a))||f.debtSatang>0||f.loans.some(l=>l.missed>0)||f.assets.some(x=>vehicle(a)?vehicle(x):property(x)))return false;
 const reserve=Math.max(thbToSatang(10000),f.monthlyExpensesSatang*3),usable=Math.max(0,cash(r)-reserve);
 let down=a.priceSatang,loan:NpcPersonalFinance['loans'][number]|undefined;
 const id='npc-asset-'+r.personId+'-'+s.simulationMonth+'-'+a.id;
 if(usable<down){
  if(r.ageMonths<240||r.autonomousLife?.employment==='UNEMPLOYED'||r.autonomousLife?.employment==='RETIRED'||salary<=0)return false;
  down=Math.ceil(a.priceSatang*.25);const principal=a.priceSatang-down,terms=creditTerms(a.kind),annualRate=Math.max(.02,terms.rate+s.world.loanInterestRate-.06),rate=annualRate/12;
  const payment=Math.ceil(principal*rate/(1-(1+rate)**(-terms.defaultMonths))),existing=f.loans.reduce((n,l)=>n+l.paymentSatang,0);
  if(usable<down||existing+payment>salary*.35||payment>Math.max(0,available-f.monthlyExpensesSatang)*.8)return false;
  loan={assetId:id,principalSatang:principal,annualRate,paymentSatang:payment,missed:0};
 }
 r.savingsSatang=cash(r)-down;
 f.assets.push({id,offerId:a.id,kind:a.kind,name:a.name,detail:a.detail,icon:a.icon,valueSatang:a.priceSatang,acquiredMonth:s.simulationMonth,condition:a.condition??100,mileage:a.mileage??0,source:'PURCHASE'});
 if(loan)f.loans.push(loan);if(property(a))f.housing='OWN';
 notice(s,r,'purchase-'+a.id,(loan?'ผ่อนซื้อ ':'ซื้อ ')+a.name,formatThb(a.priceSatang)+(loan?' · ผ่อน '+formatThb(loan.paymentSatang)+'/เดือน':' · เงินสด'));
 return true;
}
function healthMonth(s:GameState,r:RelationshipEdge,f:NpcPersonalFinance,pooled=false){
 const key=r.personId+':'+s.simulationMonth,years=r.ageMonths/12;
 if(!f.illness&&draw(s,key+':illness')<.012+Math.max(0,years-45)*.0009){
  const accident=draw(s,key+':type')<.15;const chronic=!accident&&years>=45&&draw(s,key+':type')<.3;
  f.illness={name:accident?'บาดเจ็บจากอุบัติเหตุเล็กน้อย (จำลอง)':chronic?'อาการเรื้อรัง (จำลอง)':'เจ็บป่วยทั่วไป',remainingMonths:chronic?6:1+Math.floor(draw(s,key+':duration')*3),monthlyCostSatang:thbToSatang(chronic?1800:500)};
  notice(s,r,'illness','เจ็บป่วย',f.illness.name);
 }
 if(f.illness){const cost=round(f.illness.monthlyCostSatang*s.world.costOfLivingIndex/100),shared=pooled&&s.social.household&&s.social.household.cashSatang>=cost,canPay=!!shared||cash(r)>=cost;if(shared){s.social.household!.cashSatang-=cost;}else if(canPay){r.savingsSatang=cash(r)-cost;f.monthlyExpensesSatang+=cost;}
  r.health=clamp((r.health??80)+(canPay?2:-3));f.illness.remainingMonths--;if(f.illness.remainingMonths<=0){if(canPay||draw(s,key+':recovery')<.6){delete f.illness;notice(s,r,'recover','อาการดีขึ้น','สิ้นสุดช่วงเจ็บป่วยจำลอง');}else f.illness.remainingMonths=1;}
 }else r.health=clamp((r.health??80)+(years<60?.4:-.3)+(draw(s,key+':health')-.5)*2);
}
export function updateNpcGoal(s:GameState,r:RelationshipEdge){
 const f=ensureNpcFinance(s,r),trait=ensureNpcTrait(s,r),years=r.ageMonths/12;
 if(years>=55){r.lifeGoal='RETIREMENT';return r.lifeGoal;}
 if(f.debtSatang>0||loanOutstanding(r)>0||cash(r)<Math.max(thbToSatang(10000),f.monthlyExpensesSatang*3)){r.lifeGoal='BUILD_SAVINGS';return r.lifeGoal;}
 if(f.assets.some(vehicle)&&f.assets.some(property)){r.lifeGoal='BUILD_SAVINGS';return r.lifeGoal;}
 if(!f.assets.some(property)&&(f.assets.some(vehicle)||(years>=30&&(trait==='AMBITIOUS'||trait==='CAUTIOUS')))){r.lifeGoal='BUY_HOME';return r.lifeGoal;}
 if(!f.assets.some(vehicle)){r.lifeGoal='BUY_VEHICLE';return r.lifeGoal;}
 r.lifeGoal='BUILD_SAVINGS';return r.lifeGoal;
}
export function settleNpcMonth(s:GameState,r:RelationshipEdge,householdContribution=0,getOffers:()=>AssetOffer[]=()=>assetOffers(s)){
 if(!r.alive||r.relation==='PET'||r.ageMonths<216)return;
 const f=ensureNpcFinance(s,r);if(f.lastSettledMonth===s.simulationMonth)return;f.lastSettledMonth=s.simulationMonth;
 ensureNpcTrait(s,r);const dimensions=ensureNpcDimensions(s,r),salary=income(r);f.householdContributionSatang=Math.min(salary,round(householdContribution));f.playerContributionSatang=0;f.monthlyExpensesSatang=0;
 const available=salary-f.householdContributionSatang;r.savingsSatang=cash(r)+available;
 const pooled=parent(r)&&f.householdContributionSatang===salary;
 const student=!r.autonomousLife?.employment&&salary===0&&r.ageMonths<264;
 const children=s.social.relationships.filter(x=>x.alive&&x.ageMonths<216&&x.familyParentIds?.includes(r.personId)).length;
 const independent=!(pooled||student);
 if(independent){
  if(f.housing==='FAMILY'&&r.ageMonths>=264&&!parent(r)&&!r.caregiver)f.housing='RENT';
  const base=r.independentHouseholdId?3500:f.housing==='OWN'?6500:f.housing==='FAMILY'?4500:8500;
  const cost=round(thbToSatang(base+(r.independentHouseholdId?0:Math.min(3,children)*1500))*(s.world.costOfLivingIndex*.8+macroIndex(s,'utility')*.2)/100*(1.2-dimensions.frugality*.004));
  pay(r,f,cost);f.monthlyExpensesSatang+=cost;
 }
 for(const a of f.assets){const maintenance=round(a.valueSatang*(vehicle(a)?.0012:.00035));const paid=Math.min(cash(r),maintenance);r.savingsSatang=cash(r)-paid;f.monthlyExpensesSatang+=paid;a.condition=Math.max(0,(a.condition??100)-(paid===maintenance?.15:1));if(vehicle(a)){a.valueSatang=round(a.valueSatang*.994);a.mileage=(a.mileage??0)+(a.kind==='CAR'?600:300);}else a.valueSatang=round(a.valueSatang*Math.pow(1+(s.world.annualEconomy?.inflation??1.45)/100,1/12));}
 settleLoans(s,r,f);
 if(f.debtSatang>0){const debtPayment=Math.min(f.debtSatang,Math.max(0,cash(r)-f.monthlyExpensesSatang),round(available*.15));f.debtSatang-=debtPayment;r.savingsSatang=cash(r)-debtPayment;f.monthlyExpensesSatang+=debtPayment;}
 healthMonth(s,r,f,pooled);
 if(partner(r)&&r.cohabiting&&age(s)>=18){const contribution=Math.min(cash(r),round(salary*.2),Math.max(0,available-f.monthlyExpensesSatang));if(contribution>0){r.savingsSatang=cash(r)-contribution;f.playerContributionSatang=contribution;s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'LIVING',amountSatang:contribution,sourceId:r.personId,description:'เงินสมทบค่าใช้จ่ายจากคู่รัก',txSeq:98050+s.social.relationships.indexOf(r)});}}
 f.happiness=clamp(f.happiness+(f.debtSatang>0?-2:available>f.monthlyExpensesSatang?1:0)+(f.illness?-1:0));
 const goal=updateNpcGoal(s,r);
 if(!independent||r.ageMonths<240||r.ageMonths>=780||r.ageMonths%12!==0||draw(s,r.personId+':buy:'+s.simulationMonth)>(.12+dimensions.ambition*.003+dimensions.risk*.001)||f.debtSatang>0)return;
 const target=goal==='BUY_HOME'?'property':goal==='BUY_VEHICLE'?'vehicle':undefined;if(!target)return;
 const candidates=getOffers().filter(a=>target==='property'?property(a):vehicle(a)).sort((a,b)=>a.priceSatang-b.priceSatang||a.id.localeCompare(b.id));
 const affordable=candidates.filter(a=>a.priceSatang<=Math.max(cash(r),salary*(target==='property'?45:10))).slice(0,8);
 if(affordable.length){const index=Math.floor(draw(s,r.personId+':model:'+s.simulationMonth)*affordable.length);for(const a of [...affordable.slice(index),...affordable.slice(0,index)])if(npcPurchase(s,r,a))break;}
}
export function advanceNpcFinances(s:GameState){
 prepareIndependentHouseholds(s);
 const shares=householdContributions(s);let catalog:AssetOffer[]|undefined;const getOffers=()=>catalog??=assetOffers(s);
 for(const r of s.social.relationships)settleNpcMonth(s,r,shares[r.personId]??0,getOffers);
 settleIndependentHouseholds(s);
}
export function npcFinancialRequest(s:GameState,remainingYearTicksAfter?:number):PendingEventInstance|undefined{
 if(age(s)<18||s.simulationMonth%3!==0||!randomEventAllowed(s)||s.simulationMonth-(s.eventCooldowns['npc-financial-request']??-100)<12||draw(s,'help:'+s.simulationMonth)>.22)return;
 const people=s.social.relationships.filter(r=>r.alive&&r.ageMonths>=216&&r.affinity>=65&&!parent(r)&&!r.caregiver&&r.personalFinance&&r.personalFinance.debtSatang>=thbToSatang(1500)&&s.simulationMonth-(r.personalFinance.lastHelpMonth??-100)>=24).sort((a,b)=>a.personId.localeCompare(b.personId));
 if(!people.length)return;const r=people[Math.floor(draw(s,'help-person:'+s.simulationMonth)*people.length)],f=r.personalFinance!;
 const amount=Math.min(thbToSatang(1500),f.debtSatang);if(s.finance.cashSatang<amount)return;
 f.lastHelpMonth=s.simulationMonth;s.eventCooldowns['npc-financial-request']=s.simulationMonth;s.eventCooldowns['evt.npc.financial_request']=s.simulationMonth;
 return {eventId:'npc-finance.help',eventInstanceId:'npc-help-'+s.simulationMonth,triggeredMonth:s.simulationMonth,title:r.name+' ขอความช่วยเหลือ',description:'กำลังมีภาระค่าใช้จ่ายค้างชำระ ขอความช่วยเหลือ '+formatThb(amount)+' (ให้โดยไม่ต้องคืน)',remainingYearTicksAfter,choices:[{id:'help',label:'ช่วย '+formatThb(amount),minCashSatang:amount,effects:{cashDeltaSatang:-amount,npcAid:{personId:r.personId,amountSatang:amount},relationshipChange:{personId:r.personId,delta:5},logText:'ช่วยค่าใช้จ่ายของ '+r.name}},{id:'decline',label:'ยังไม่สะดวกช่วย',effects:{logText:'ปฏิเสธคำขอของ '+r.name+' อย่างสุภาพ'}}]};
}
export function receiveNpcAid(s:GameState,personId:string,amountSatang:number){const r=s.social.relationships.find(x=>x.alive&&x.personId===personId);if(!r||!Number.isSafeInteger(amountSatang)||amountSatang<=0)return false;const f=ensureNpcFinance(s,r),paid=Math.min(f.debtSatang,amountSatang);f.debtSatang-=paid;r.savingsSatang=cash(r)+amountSatang-paid;return true;}
export function liquidateNpcEstate(r:RelationshipEdge){const net=Math.max(0,npcNetWorth(r));r.savingsSatang=net;if(r.personalFinance){r.personalFinance.assets=[];r.personalFinance.loans=[];r.personalFinance.debtSatang=0;}return net;}
