import {npcSupportBonus} from './npcUtility.ts';
import {routineMinutes} from './economyBalance.ts';
import type {GameState,CoreStats,CoreStatKey,ActivityDefinition,Lifestyle} from './types.ts';
import {clampStat,getEffectiveStat} from './invariants.ts';
import {hashSeed,nextRng} from './rng.ts';
import {recordLedgerTransaction} from './money.ts';
import {householdSpend,householdCanFund,isGuardian} from './family.ts';
export const LIFESTYLES:Record<Lifestyle,{name:string;cost:number}>={FRUGAL:{name:'ประหยัดมาก',cost:3000},BASIC:{name:'ประหยัด',cost:6500},NORMAL:{name:'ปานกลาง',cost:12000},COMFORTABLE:{name:'สบาย',cost:25000},LUXURY:{name:'หรูหรา',cost:60000},ELITE:{name:'มหาเศรษฐี',cost:150000}};
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export const ageMonths=(s:GameState)=>Math.max(0,s.simulationMonth-s.player.birthMonth);
export function growthHeight(adult:number,months:number){
 const anchors=[[0,50],[24,87],[60,110],[120,138],[156,155],[180,166],[216,173]];
 let h=adult;if(months<216){for(let i=1;i<anchors.length;i++){const [a,x]=anchors[i-1],[b,y]=anchors[i];if(months<=b){const t=(months-a)/(b-a);h=(x+(y-x)*t)*(1+(adult/173-1)*Math.min(1,months/216));break;}}}
 return Math.round((h-Math.max(0,months/12-55)*.15)*10)/10;
}
export function coreStats(s:GameState):CoreStats{
 if(s.player.core)return s.player.core;
 const p=s.player,age=ageMonths(s),random=nextRng(hashSeed(s.seed+':body')).value;
 const adult= Math.round((p.identity.gender==='FEMALE'?160:p.identity.gender==='MALE'?172:166)+(random-.5)*18);
 const height=growthHeight(adult,age);
 const bmi=age<24?15:age<72?16:age<144?17:age<216?20:21.5;
 const intel=p.stats.primary.intelligence.base,look=p.stats.primary.appearance.base;
 const varied=(base:number,key:string,spread:number)=>clampStat(base+Math.round((nextRng(hashSeed(s.seed+':core:'+key)).value*2-1)*spread));
 return {naturalAppearance:look,cosmeticAdjustment:0,skin:varied(look,'skin',12),clothing:varied(look,'clothing',15),hair:varied(look,'hair',15),heightCm:height,adultHeightCm:adult,weightKg:age===0?3.3:Math.round(bmi*(height/100)**2*10)/10,fatPercent:p.identity.gender==='FEMALE'?25:20,muscleKg:Math.round((age===0?3.3:bmi*(height/100)**2)*.32*10)/10,flexibility:p.stats.secondary.agility.base,diet:'BALANCED',learning:varied(intel,'learning',18),knowledge:varied(intel,'knowledge',18),analysis:varied(intel,'analysis',18),memory:varied(intel,'memory',18),focus:varied(intel,'focus',18)};
}
export function ensureCore(s:GameState){const c=s.player.core??(s.player.core=coreStats(s));c.muscleKg??=Math.round(c.weightKg*.32*10)/10;return c;}
export function appearanceScore(c:CoreStats){
 return clampStat(clamp(c.naturalAppearance+c.cosmeticAdjustment,0,100)*.4+c.skin*.2+bodyPresentation(c)*.2+c.clothing*.1+c.hair*.1);
}
// Presentation is a broad fitness-related proxy, not a BMI or skin-tone penalty.
export function bodyPresentation(c:CoreStats){return clampStat(55+c.flexibility*.35);}
export function bmi(c:CoreStats){return c.weightKg/(c.heightCm/100)**2;}
export function bmiLabel(s:GameState){const age=ageMonths(s);if(age<24)return 'ทารก: ใช้การเติบโตตามวัย';if(age<240)return 'วัยเจริญเติบโต: ต้องประเมินตามอายุ';const b=bmi(coreStats(s));return b<18.5?'ต่ำกว่าเกณฑ์':b<23?'เกณฑ์ปกติ':b<25?'น้ำหนักเกิน':b<30?'ภาวะอ้วนระดับ 1':'ภาวะอ้วนระดับ 2';}
export function activityCount(s:GameState,a:ActivityDefinition){
 if(a.category==='WORK'||a.id==='act.clinic')return s.player.activityCountsThisMonth[a.id]??0;
 const year=Math.floor(ageMonths(s)/12),r=s.player.annualActivityCounts;
 return r?.year===year?r.counts[a.id]??0:0;
}
export function countActivity(s:GameState,a:ActivityDefinition){
 if(a.category==='WORK'||a.id==='act.clinic'){s.player.activityCountsThisMonth[a.id]=activityCount(s,a)+1;return;}
 const year=Math.floor(ageMonths(s)/12);if(s.player.annualActivityCounts?.year!==year)s.player.annualActivityCounts={year,counts:{}};
 const r=s.player.annualActivityCounts!;r.counts[a.id]=(r.counts[a.id]??0)+1;
}
export function annualSkillGain(a:ActivityDefinition){const id=a.skillXp?.skillId??'';return Math.round((a.skillXp?.xp??0)*(id==='skill.cooking'?12:id==='skill.programming'||id==='skill.science'?7:9));}
export function routineHours(s:GameState){return Object.values(s.player.routines??{}).reduce((n,r)=>n+r.days*routineMinutes(r.activityId,r.minutes)/60,0);}
export function parentSupports(s:GameState,cost:number,recurring=false){
 if(cost<=0)return true;
 const parents=s.social.relationships.filter(isGuardian);
 if(!parents.length||!householdCanFund(s,cost))return false;
 const best=Math.max(...parents.map(p=>p.affinity+(p.personality==='SUPPORTIVE'?15:p.personality==='FRUGAL'?-12:0)+npcSupportBonus(p)));
 const r=nextRng(s.rngStates.npc);s.rngStates.npc=r.nextState;
 return r.value<Math.max(.15,Math.min(.95,(best+(recurring?-5:5))/100));
}
export function payRoutine(s:GameState,cost:number,id:string,familyPaid:boolean){
 if(cost<=0)return true;
 if(familyPaid)return householdSpend(s,cost);
 if(s.finance.cashSatang<cost)return false;
 s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ACTIVITY',amountSatang:-cost,sourceId:id,description:'ค่าใช้จ่ายกิจกรรมประจำ',txSeq:7000+s.finance.ledger.length});
 return true;
}
export function applyCoreActivity(s:GameState,a:ActivityDefinition,multiplier:number){
 const c=ensureCore(s),id=a.id,delta=(n:number)=>n*multiplier;
 if(id==='act.skincare'||id==='act.sunscreen'||id==='act.acne')c.skin=clampStat(c.skin+delta(id==='act.acne'?9:5));
 if(id==='act.haircut'||id==='act.hairstyle')c.hair=clampStat(c.hair+delta(8));
 if(id==='act.clothing')c.clothing=clampStat(c.clothing+delta(8));
 if(id==='act.cosmetic')c.cosmeticAdjustment=clamp(c.cosmeticAdjustment+delta(8),-20,25);
 if(id==='act.braces')c.cosmeticAdjustment=clamp(c.cosmeticAdjustment+delta(3),-20,25);
 if(a.category==='SPORTS'){
  c.flexibility=clampStat(c.flexibility+delta(id==='act.stretch'||id==='act.yoga'?7:2));
  if(ageMonths(s)>=216){c.fatPercent=clamp(c.fatPercent-delta(id==='act.weights'?0.2:0.35),12,45);if(id==='act.weights'||id==='act.calisthenics'){const gain=delta(c.diet==='PROTEIN'?.22:.15);c.weightKg=clamp(c.weightKg+gain,30,220);c.muscleKg=clamp((c.muscleKg??c.weightKg*.32)+gain,5,c.weightKg*.6);}}
 }
 if((a.category==='EDUCATION'||a.category==='SKILL')&&multiplier>0){c.lastLearningMonth=s.simulationMonth;c.knowledge=clampStat(c.knowledge+delta(3));c.analysis=clampStat(c.analysis+delta(2));c.memory=clampStat(c.memory+delta(1));}
 if(id==='act.meditation'||id==='act.rest')c.focus=clampStat(c.focus+delta(6));
 s.player.stats.primary.appearance.base=appearanceScore(c);
}
export function advanceCore(s:GameState){
 const c=ensureCore(s),age=ageMonths(s),p=s.player,oldHeight=c.heightCm;
 c.heightCm=growthHeight(c.adultHeightCm,age);
 if(age<216){
  const factor=(c.heightCm/Math.max(20,oldHeight))**2;
  c.weightKg=clamp(c.weightKg*factor,2,130);
  c.muscleKg=clamp((c.muscleKg??c.weightKg*.32)*factor,.5,c.weightKg*.6);
  // Height scaling alone leaves a 3.3 kg newborn at about 36 kg by 166 cm.
  // Approach an age-specific growth target over time; never rewrite an existing save on load.
  const anchors=[[0,3.3],[24,15],[72,16],[144,17],[216,20]];
  let target=3.3;
  for(let i=1;i<anchors.length;i++)if(age<=anchors[i][0]){
   const [fromMonth,fromBmi]=anchors[i-1], [toMonth,toBmi]=anchors[i];
   const bmiTarget=fromMonth===0?15:fromBmi+(toBmi-fromBmi)*(age-fromMonth)/(toMonth-fromMonth);
   target=bmiTarget*(c.heightCm/100)**2;break;
  }
  c.weightKg=clamp(c.weightKg+Math.min(.45,Math.max(0,target-c.weightKg)),2,130);
 }
 else{
  const drift=c.diet==='GAIN'?.13:c.diet==='UNSTRUCTURED'?.08:c.diet==='PROTEIN'?.02:0;
  const recovery=Math.min(.45,Math.max(0,18.5*(c.heightCm/100)**2-c.weightKg));
  c.weightKg=clamp(c.weightKg+Math.max(drift,recovery),30,220);
 }
 if(age>=216&&!Object.values(p.routines??{}).some(r=>['act.weights','act.calisthenics'].includes(r.activityId))&&age%3===0)c.muscleKg=Math.max(c.weightKg*.2,(c.muscleKg??c.weightKg*.32)-.08);
 c.skin=clampStat(c.skin-(age>=480&&age%12===0?1:0));
 c.focus=clampStat(c.focus+(p.stats.primary.stress.base>=65?-2:1));
 c.lastLearningMonth??=s.simulationMonth;
 if(p.education.currentEnrollment){c.lastLearningMonth=s.simulationMonth;c.knowledge=clampStat(c.knowledge+1);if(age%3===0)c.analysis=clampStat(c.analysis+1);}
 const idle=s.simulationMonth-c.lastLearningMonth;
 if(age>=216&&idle>=12&&age%3===0){c.knowledge=clampStat(c.knowledge-1);c.analysis=clampStat(c.analysis-1);c.memory=clampStat(c.memory-1);if(idle>=36)c.learning=clampStat(c.learning-1);}
 if(age>=216&&age%3===0){const intel=c.learning*.2+c.knowledge*.25+c.analysis*.25+c.memory*.15+c.focus*.15;const diff=intel-p.stats.primary.intelligence.base;const change=Math.max(-2,Math.min(2,diff*.2));const decay=idle>=12?-1:0;p.stats.primary.intelligence.base=clampStat(p.stats.primary.intelligence.base+(idle>=12?Math.min(0,change)+decay:change));}
 else if(age<216&&age%12===0){const intel=c.learning*.2+c.knowledge*.25+c.analysis*.25+c.memory*.15+c.focus*.15;p.stats.primary.intelligence.base=clampStat(p.stats.primary.intelligence.base+Math.max(-2,Math.min(2,(intel-p.stats.primary.intelligence.base)*.1)));}
 const alive=s.social.relationships.filter(r=>r.alive&&r.relation!=='PET'&&(!['FRIEND','COLLEAGUE'].includes(r.relation)||r.friendshipConfirmed));const bonds=alive.length?alive.reduce((n,r)=>n+Math.max(0,r.affinity),0)/alive.length:50;
 const target=(bonds+(100-p.stats.primary.stress.base)+(s.finance.cashSatang<0?20:75))/3;
 const happiness=p.stats.primary.happiness;const diff=target-happiness.base;
 if(diff>0&&p.stats.primary.stress.base<65)happiness.base=clampStat(happiness.base+Math.min(2,Math.max(1,Math.round(diff*.08))));
 else if(diff< -15&&age%3===0)happiness.base=clampStat(happiness.base-1);
 p.stats.primary.appearance.base=appearanceScore(c);
 for(const v of Object.values(p.skills)){
  v.peakXp=Math.max(v.peakXp??v.xp,v.xp);
  v.lastPracticeMonth??=s.simulationMonth;
  if(s.simulationMonth-v.lastPracticeMonth>24&&age%3===0){v.xp=Math.min(v.xp,Math.max(Math.round(v.peakXp*.65),v.xp-Math.max(1,Math.round(v.peakXp*.005))));v.level=Math.floor(v.xp/50);}
 }
}
export function statDetails(s:GameState,key:CoreStatKey):Array<{label:string;value:number;hint:string}>{
 const c=coreStats(s),p=s.player,stat=(k:Parameters<typeof getEffectiveStat>[1])=>getEffectiveStat(s,k);
 const item=(label:string,value:number,hint:string)=>({label,value:clampStat(value),hint});
 if(key==='appearance')return [item('รูปลักษณ์ตามธรรมชาติ',c.naturalAppearance,'ค่าตั้งแต่เกิด ไม่เปลี่ยนด้วยการฝึก'),item('สุขภาพผิว',c.skin,'บำรุงผิวและกันแดด'),item('รูปร่าง',bodyPresentation(c),'กีฬาและการดูแลสุขภาพ'),item('การแต่งตัว',c.clothing,'หมวดรูปลักษณ์'),item('ทรงผม',c.hair,'ตัดผมหรือทำผม')];
 if(key==='health')return [item('สุขภาพร่างกาย',stat('health'),'พักผ่อนและรักษาโรค'),item('ความแข็งแรง',stat('strength'),'Weight Training'),item('ความทนทาน',stat('endurance'),'Cardio'),item('ความคล่องตัว',stat('agility'),'กีฬา'),item('ความยืดหยุ่น',c.flexibility,'ยืดเหยียด')];
 if(key==='intelligence')return [item('การเรียนรู้',c.learning,'ฝึกทักษะใหม่'),item('ความรู้ทั่วไป',c.knowledge,'อ่านหนังสือ'),item('การคิดวิเคราะห์',c.analysis,'แก้โจทย์'),item('ความจำ',c.memory,'ฝึกภาษา'),item('สมาธิ',c.focus,'พักผ่อนและนั่งสมาธิ')];
 const alive=s.social.relationships.filter(r=>r.alive&&r.relation!=='PET');
 return [item('ความพึงพอใจ',stat('happiness'),'ทำกิจกรรมที่ชอบ'),item('ความสัมพันธ์',alive.length?alive.reduce((n,r)=>n+Math.max(0,r.affinity),0)/alive.length:50,'ใช้เวลากับคนใกล้ชิด'),item('ความมั่นคงทางการเงิน',s.finance.cashSatang<0?20:Math.min(100,50+s.finance.cashSatang/100000),'จัดการรายได้และหนี้'),item('สมดุลชีวิต',100-p.stats.primary.stress.base,'ลดภาระงาน'),item('สุขภาวะทางใจ',100-p.stats.primary.stress.base*.75,'พักผ่อนและขอความช่วยเหลือ')];
}
