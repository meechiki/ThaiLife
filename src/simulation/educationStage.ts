import { EDUCATION_PROGRAMS, hasEquivalentDegree, educationTermTuition, usesTermTuition } from '../content/education.ts';
import { ensureHousehold, householdCanFund } from '../domain/family.ts';
import { getEffectiveStat } from '../domain/invariants.ts';
import { nextRng, pickWeighted } from '../domain/rng.ts';
import { formatThb } from '../domain/money.ts';
import { getAgeInYears } from '../domain/time.ts';
import type { EducationProgram, EventChoice, GameState, PendingEventInstance } from '../domain/types.ts';

const find=(id:string)=>EDUCATION_PROGRAMS.find(p=>p.id===id);
const age=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
const done=(s:GameState,id:string)=>hasEquivalentDegree(s.player.education.completedDegreeIds,id);
export function canTransferPrep(s:GameState,p:EducationProgram):boolean {
 const e=s.player.education.currentEnrollment;
 return p.id==='edu.pre_military' && !!e && find(e.programId)?.level==='UPPER_SEC' && e.monthsCompleted>=12 && age(s)>=16 && age(s)<=18 && s.player.identity.gender==='MALE' && getEffectiveStat(s,'intelligence')>=65 && getEffectiveStat(s,'fitness')>=65;
}
export function canApplyProgram(s:GameState,p:EducationProgram):boolean {
 if(p.id==='edu.pre_military')return canTransferPrep(s,p);
 return age(s)>=p.minAgeYears&&age(s)<=p.maxAgeYears&&!done(s,p.qualificationId??p.id)&&p.requiredDegreeIds.every(id=>done(s,id))&&getEffectiveStat(s,'intelligence')>=p.minIntelligence;
}
export function beginEducation(s:GameState,p:EducationProgram,funding:'FAMILY'|'SELF'|'SCHOLARSHIP'|'LOAN'):void {
 s.player.education.currentEnrollment={programId:p.id,enrolledMonth:s.simulationMonth,monthsCompleted:0,gpa:3,attendance:95,usesStudentLoan:funding==='LOAN',fundingSource:funding};
 s.timeline=[{id:'edu-'+s.simulationMonth+'-'+p.id,month:s.simulationMonth,ageYears:age(s),type:'EDUCATION' as const,title:'เข้าเรียน '+p.nameTh,detail:funding==='FAMILY'?'ครอบครัวดูแลค่าเรียน':funding==='SCHOLARSHIP'?'ได้รับทุนการศึกษา':funding==='LOAN'?'ใช้ กยศ.':'ชำระด้วยตนเอง'},...s.timeline];
}
function autoEnroll(s:GameState,ids:string[],allowHome:boolean):void {
 ensureHousehold(s);
 const eligible=ids.map(find).filter((p):p is EducationProgram=>Boolean(p)).filter(p=>householdCanFund(s,p.monthlyTuitionSatang));
 const draw=pickWeighted(s.rngStates.npc,[...eligible.map(p=>({p,weight:p.monthlyTuitionSatang>0?18:60})),...(allowHome?[{p:undefined,weight:18}]:[])],x=>x.weight);
 s.rngStates.npc=draw.nextState;
 if(draw.item?.p)beginEducation(s,draw.item.p,'FAMILY');
 else s.timeline=[{id:'edu-home-'+s.simulationMonth,month:s.simulationMonth,ageYears:age(s),type:'EDUCATION' as const,title:'เรียนรู้ที่บ้าน',detail:'ผู้ปกครองเลือกดูแลก่อนวัยเรียนที่บ้าน'},...s.timeline];
}
export function schoolMilestone(s:GameState,remainingYearTicksAfter:number):PendingEventInstance|undefined {
 const a=age(s); const current=s.player.education.currentEnrollment;
 if(current)return;
 const marks=s.triggeredUniqueEvents;
 if(a>=3&&a<6&&!marks.includes('school.kinder')&&!done(s,'edu.kindergarten')){marks.push('school.kinder');autoEnroll(s,['edu.kindergarten','edu.kinder_private','edu.kinder_international'],true);return;}
 if(a>=6&&a<12&&!marks.includes('school.primary')&&!done(s,'edu.primary')){marks.push('school.primary');autoEnroll(s,['edu.primary','edu.primary_private','edu.primary_iep','edu.primary_intl'],false);return;}
 const lower=a>=12&&done(s,'edu.primary')&&!done(s,'edu.lower_sec')&&!marks.includes('school.lower');
 const upper=a>=15&&done(s,'edu.lower_sec')&&!done(s,'edu.upper_sec')&&!marks.includes('school.upper');
 if(!lower&&!upper)return;
 const id=lower?'school.lower':'school.upper';marks.push(id);
 const ids=lower?['edu.lower_sec','edu.lower_private','edu.lower_ep','edu.lower_gifted','edu.lower_intl','edu.lower_alt']:['edu.upper_sec','edu.upper_iep','edu.upper_gifted','edu.upper_private','edu.upper_intl','edu.vocational','edu.dual_voc','edu.dual_study','edu.military_tech','edu.pre_engineer','edu.sport_school','edu.arts_school','edu.military_music','edu.upper_alt'];
 const choices:EventChoice[]=ids.map(find).filter((p):p is EducationProgram=>Boolean(p)).map(p=>({id:p.id,label:(p.monthlyTuitionSatang?'ขอผู้ปกครอง: ':'')+p.nameTh+(usesTermTuition(p)?' · '+formatThb(educationTermTuition(p))+'/เทอม':''),effects:{educationChoice:p.id,logText:'เลือก '+p.nameTh}}));
 choices.push({id:'scholarship',label:'ขอทุนการศึกษา',effects:{educationChoice:'scholarship',logText:'สมัครทุนการศึกษา'}},{id:'decline',label:'ไม่อยากเรียนต่อ',effects:{educationChoice:'decline',logText:'ตัดสินใจไม่เรียนต่อ'}});
 return {eventInstanceId:id+'-'+s.simulationMonth,eventId:id,triggeredMonth:s.simulationMonth,title:lower?'ถึงเวลาเรียนต่อมัธยมต้น':'ทางเลือกหลังจบ ม.3',description:'เลือกเส้นทางการเรียน ผู้ปกครองจะพิจารณาค่าใช้จ่ายและคุณสมบัติ หากไม่ผ่านยังมีทางเลือกสำรอง',choices,remainingYearTicksAfter};
}
export function resolveSchoolChoice(s:GameState,eventId:string,selection:string):string {
 const lower=eventId==='school.lower'; const fallback=find(lower?'edu.lower_sec':'edu.upper_sec')!;
 if(selection==='decline'&&!lower)return 'เลือกพักการเรียน สามารถกลับมาสมัครเรียนต่อภายหลังได้';
 if(selection==='decline'&&lower){const alt=find('edu.lower_alt')!;beginEducation(s,alt,'FAMILY');return 'ผู้ปกครองเลือกการศึกษาทางเลือกให้เพื่อเรียนให้ครบภาคบังคับ';}
 if(selection==='scholarship'){
   const preferred=find(lower?'edu.lower_gifted':'edu.upper_gifted')!;
   if(canApplyProgram(s,preferred)){beginEducation(s,preferred,'SCHOLARSHIP');return 'ได้รับทุนเรียนดี: '+preferred.nameTh;}
   const affordable=householdCanFund(s,fallback.monthlyTuitionSatang);beginEducation(s,affordable?fallback:find(lower?'edu.lower_alt':'edu.upper_alt')!,'FAMILY');return affordable?'ไม่ผ่านเกณฑ์ทุนเรียนดี จึงเรียนโรงเรียนรัฐบาล':'ไม่ผ่านทุนและเงินไม่พอ จึงเลือกการศึกษาทางเลือกฟรี';
 }
 const p=find(selection);
 if(p&&canApplyProgram(s,p)&&householdCanFund(s,p.monthlyTuitionSatang)){
   // Parent approval depends on affordability and relationship. Free basic schooling is guaranteed.
   const parents=s.social.relationships.filter(r=>r.alive&&(r.relation==='FATHER'||r.relation==='MOTHER'));
   const approval=parents.reduce((n,r)=>Math.max(n,r.affinity+(r.personality==='SUPPORTIVE'?15:r.personality==='FRUGAL'?-10:0)),0);
   const roll=nextRng(s.rngStates.npc);s.rngStates.npc=roll.nextState;
   if(p.id===fallback.id||p.monthlyTuitionSatang===0||roll.value*100<Math.max(35,approval)){beginEducation(s,p,'FAMILY');return 'ได้เข้าเรียน '+p.nameTh;}
 }
 const affordable=householdCanFund(s,fallback.monthlyTuitionSatang);beginEducation(s,affordable?fallback:find(lower?'edu.lower_alt':'edu.upper_alt')!,'FAMILY');return affordable?'คุณสมบัติหรือเงินสนับสนุนไม่เพียงพอ จึงเลือกโรงเรียนรัฐบาลเป็นทางสำรอง':'ครอบครัวจ่ายค่าเรียนไม่ไหว จึงเลือกการศึกษาทางเลือกฟรี';
}
