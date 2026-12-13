import type {GameState,RelationshipEdge,NpcDimensions,NpcHistoryEntry,IndependentHousehold,NpcSocialBond} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {macroIndex} from './macroEconomy.ts';
import {formatThb,thbToSatang} from './money.ts';
const draw=(s:GameState,k:string)=>nextRng(hashSeed(s.seed+':society:'+k)).value;
const clamp=(n:number,min=0,max=100)=>Math.min(max,Math.max(min,Math.round(n)));
const cash=(r:RelationshipEdge)=>Math.max(0,r.savingsSatang??0);
const isIndependent=(r:RelationshipEdge)=>r.alive&&r.ageMonths>=216&&!r.caregiver&&!['FATHER','MOTHER','PARTNER','SPOUSE','PET'].includes(r.relation);
export const dimensionLabels:Record<keyof NpcDimensions,string>={diligence:'ความขยัน',frugality:'ความประหยัด',ambition:'ความทะเยอทะยาน',risk:'ความกล้าเสี่ยง',honesty:'ความซื่อสัตย์',sociability:'ความเป็นมิตร',responsibility:'ความรับผิดชอบ'};
export function ensureNpcDimensions(s:GameState,r:RelationshipEdge):NpcDimensions{
 if(r.dimensions)return r.dimensions;
 const n=(k:string)=>Math.round(20+draw(s,r.personId+':dimension:'+k)*60);
 const d={diligence:n('diligence'),frugality:n('frugality'),ambition:n('ambition'),risk:n('risk'),honesty:n('honesty'),sociability:n('sociability'),responsibility:n('responsibility')};
 if(r.lifeTrait==='SAVER'||r.personality==='FRUGAL')d.frugality=clamp(d.frugality+25);
 if(r.lifeTrait==='SPENDER')d.frugality=clamp(d.frugality-25);
 if(r.lifeTrait==='AMBITIOUS')d.ambition=clamp(d.ambition+25);
 if(r.lifeTrait==='CAUTIOUS'){d.risk=clamp(d.risk-20);d.responsibility=clamp(d.responsibility+15);}
 if(r.lifeTrait==='SOCIABLE'||r.personality==='SUPPORTIVE')d.sociability=clamp(d.sociability+25);
 return r.dimensions=d;
}
export function addNpcHistory(s:GameState,r:RelationshipEdge,kind:NpcHistoryEntry['kind'],text:string){
 const prev=r.lifeHistory??[];if(prev.some(e=>e.month===s.simulationMonth&&e.kind===kind&&e.text===text))return;
 r.lifeHistory=[{month:s.simulationMonth,ageMonths:r.ageMonths,kind,text},...prev].slice(0,96);
}
export function recordNpcTransitions(s:GameState,previous:GameState){
 const old=new Map(previous.social.relationships.map(r=>[r.personId,r]));
 for(const r of s.social.relationships){
  const p=old.get(r.personId);if(!p){addNpcHistory(s,r,'LIFE',r.ageMonths===0?'เกิด':'เริ่มมีข้อมูลในชีวิตของคุณ');continue;}
  if(!p.lifeHistory?.length&&!r.lifeHistory?.length)addNpcHistory(s,r,'LIFE','เริ่มบันทึกประวัติ (ไม่สร้างอดีตสมมุติ)');
  if(p.alive&&!r.alive){addNpcHistory(s,r,'LIFE','เสียชีวิต');continue;}if(!r.alive||r.relation==='PET')continue;
  if(p.autonomousLife?.employment!==r.autonomousLife?.employment&&r.autonomousLife?.employment)addNpcHistory(s,r,'CAREER',r.autonomousLife.employment==='EMPLOYED'?'เริ่มงาน '+(r.occupation??'')+' · '+formatThb(r.monthlyIncomeSatang??0)+'/เดือน':r.autonomousLife.employment==='UNEMPLOYED'?'ตกงาน':'เกษียณ');
  else if((p.monthlyIncomeSatang??0)>0&&(r.monthlyIncomeSatang??0)>(p.monthlyIncomeSatang??0)*1.08)addNpcHistory(s,r,'CAREER','รายได้เพิ่มเป็น '+formatThb(r.monthlyIncomeSatang??0)+'/เดือน');
  if(p.educationStage!==r.educationStage&&r.educationStage)addNpcHistory(s,r,'LIFE','เข้าสู่ '+r.educationStage);
  if(p.autonomousLife?.educationPath!==r.autonomousLife?.educationPath&&r.autonomousLife?.educationPath)addNpcHistory(s,r,'LIFE','เลือกเส้นทาง '+(r.occupation??r.autonomousLife.educationPath));
  if(p.familyPartnerId!==r.familyPartnerId)addNpcHistory(s,r,'FAMILY',r.familyPartnerId?'เริ่มชีวิตคู่กับ '+(s.social.relationships.find(x=>x.personId===r.familyPartnerId)?.name??'คู่สมรส'):'สิ้นสุดชีวิตคู่');
  const priorAssets=new Set(p.personalFinance?.assets.map(a=>a.id)??[]),newAssets=new Set(r.personalFinance?.assets.map(a=>a.id)??[]);
  for(const a of r.personalFinance?.assets??[])if(!priorAssets.has(a.id))addNpcHistory(s,r,'FINANCE','ได้ทรัพย์สิน '+a.name+' · '+formatThb(a.valueSatang));
  for(const a of p.personalFinance?.assets??[])if(!newAssets.has(a.id))addNpcHistory(s,r,'FINANCE','ไม่ได้ครอบครอง '+a.name+' แล้ว');
  if(!p.personalFinance?.illness&&r.personalFinance?.illness)addNpcHistory(s,r,'HEALTH',r.personalFinance.illness.name);
  if(p.personalFinance?.illness&&!r.personalFinance?.illness)addNpcHistory(s,r,'HEALTH','ฟื้นตัวจากอาการเจ็บป่วย');
  if(p.independentHouseholdId!==r.independentHouseholdId)addNpcHistory(s,r,'FAMILY',r.independentHouseholdId?'เริ่มใช้บัญชีครัวเรือนร่วม':'แยกบัญชีครัวเรือน');
 }
 for(const child of s.social.relationships.filter(r=>!old.has(r.personId)&&r.ageMonths===0))for(const id of child.familyParentIds??[]){const parent=s.social.relationships.find(r=>r.personId===id);if(parent)addNpcHistory(s,parent,'FAMILY','มีลูก '+child.name);}
}
function settleClosed(s:GameState,h:IndependentHousehold,people:Map<string,RelationshipEdge>){
 const adults=h.adultIds.map(id=>people.get(id)).filter((r):r is RelationshipEdge=>!!r&&r.alive);
 const heirs=adults.length?adults:h.childIds.map(id=>people.get(id)).filter((r):r is RelationshipEdge=>!!r&&r.alive);
 // Household funds are split exactly once. Uncovered debt stays with surviving adults only.
 for(const [i,r] of heirs.entries()){const share=Math.floor(h.cashSatang/heirs.length)+(i<h.cashSatang%heirs.length?1:0);r.savingsSatang=cash(r)+share;if(adults.length&&r.personalFinance)r.personalFinance.debtSatang+=Math.floor(h.debtSatang/adults.length)+(i<h.debtSatang%adults.length?1:0);}
 h.cashSatang=0;h.debtSatang=0;h.active=false;h.incomeSatang=0;h.expenseSatang=0;
}
export function prepareIndependentHouseholds(s:GameState){
 const households=s.social.independentHouseholds??={},people=new Map(s.social.relationships.map(r=>[r.personId,r])),active=new Set<string>();
 for(const r of s.social.relationships)if(r.independentHouseholdId)delete r.independentHouseholdId;
 for(const a of s.social.relationships){if(!isIndependent(a)||!a.familyPartnerId||a.personId>=a.familyPartnerId)continue;
  const b=people.get(a.familyPartnerId);if(!b||!isIndependent(b)||b.familyPartnerId!==a.personId)continue;
  const adultIds=[a.personId,b.personId],id='household:'+JSON.stringify(adultIds),childIds=s.social.relationships.filter(r=>r.alive&&r.ageMonths<216&&r.familyParentIds?.some(p=>adultIds.includes(p))).map(r=>r.personId).sort();
  const h=households[id]??={id,adultIds,childIds,cashSatang:0,debtSatang:0,incomeSatang:0,expenseSatang:0,active:true};h.active=true;h.childIds=childIds;active.add(id);a.independentHouseholdId=id;b.independentHouseholdId=id;
 }
 for(const h of Object.values(households))if(h.active&&!active.has(h.id))settleClosed(s,h,people);
}
export function settleIndependentHouseholds(s:GameState){
 const people=new Map(s.social.relationships.map(r=>[r.personId,r]));
 for(const h of Object.values(s.social.independentHouseholds??{})){if(!h.active||h.lastSettledMonth===s.simulationMonth)continue;h.lastSettledMonth=s.simulationMonth;h.incomeSatang=0;
  const adults=h.adultIds.map(id=>people.get(id)).filter((r):r is RelationshipEdge=>!!r&&r.alive);
  const cost=Math.round(thbToSatang(6000+h.childIds.length*1800)*(s.world.costOfLivingIndex*.8+macroIndex(s,'utility')*.2)/100);
  for(const r of adults){const f=r.personalFinance;if(!f)continue;const reserve=Math.max(thbToSatang(1000),f.monthlyExpensesSatang),share=Math.min(Math.max(0,cash(r)-reserve),Math.round((r.monthlyIncomeSatang??0)*.25));r.savingsSatang=cash(r)-share;h.cashSatang+=share;h.incomeSatang+=share;f.monthlyExpensesSatang+=share;}
  const paid=Math.min(h.cashSatang,cost);h.cashSatang-=paid;h.debtSatang+=cost-paid;h.expenseSatang=cost;
  const repayment=Math.min(h.debtSatang,Math.max(0,h.cashSatang-cost*2));h.cashSatang-=repayment;h.debtSatang-=repayment;
 }
}
export function npcHousehold(s:GameState,r:RelationshipEdge){return r.independentHouseholdId?s.social.independentHouseholds?.[r.independentHouseholdId]:undefined;}
const bondKey=(a:string,b:string)=>JSON.stringify([a,b].sort());
export function npcConnections(s:GameState,id:string){return Object.values(s.social.npcSocialBonds??{}).filter(b=>b.a===id||b.b===id);}
export function advanceNpcSocialNetwork(s:GameState){
 if(s.simulationMonth%3!==0)return;
 const people=s.social.relationships.filter(r=>r.alive&&r.relation!=='PET'&&r.ageMonths>=72),byId=new Map(people.map(r=>[r.personId,r])),bonds=s.social.npcSocialBonds??={},degree=new Map<string,number>();
 for(const [id,b] of Object.entries(bonds)){const a=byId.get(b.a),c=byId.get(b.b);if(!a||!c){delete bonds[id];continue;}degree.set(b.a,(degree.get(b.a)??0)+1);degree.set(b.b,(degree.get(b.b)??0)+1);const roll=draw(s,id+':'+s.simulationMonth);b.affinity=clamp(b.affinity+(roll<.08?-12:roll>.6?4:-1),-100,100);b.lastChangedMonth=s.simulationMonth;if(b.affinity<=-50){delete bonds[id];degree.set(b.a,(degree.get(b.a)??1)-1);degree.set(b.b,(degree.get(b.b)??1)-1);}else if(roll<.08){addNpcHistory(s,a,'SOCIAL','มีเรื่องไม่เข้าใจกับ '+c.name);addNpcHistory(s,c,'SOCIAL','มีเรื่องไม่เข้าใจกับ '+a.name);}}
 for(const a of people){if((degree.get(a.personId)??0)>=4||draw(s,a.personId+':social:'+s.simulationMonth)>ensureNpcDimensions(s,a).sociability/250)continue;
  const c=people.find(b=>a.personId<b.personId&&(degree.get(b.personId)??0)<4&&!bonds[bondKey(a.personId,b.personId)]&&a.familyPartnerId!==b.personId&&!a.familyParentIds?.includes(b.personId)&&!b.familyParentIds?.includes(a.personId)&&((a.contextId&&a.contextId===b.contextId)||Math.abs(a.ageMonths-b.ageMonths)<60));if(!c)continue;
  const bond:NpcSocialBond={a:a.personId,b:c.personId,affinity:50,sinceMonth:s.simulationMonth,lastChangedMonth:s.simulationMonth};bonds[bondKey(bond.a,bond.b)]=bond;degree.set(bond.a,(degree.get(bond.a)??0)+1);degree.set(bond.b,(degree.get(bond.b)??0)+1);addNpcHistory(s,a,'SOCIAL','รู้จัก '+c.name);addNpcHistory(s,c,'SOCIAL','รู้จัก '+a.name);
 }
}
