import type {GameState,EducationProgram,EnrollmentRecord} from './types.ts';
import {EDUCATION_PROGRAMS,hasEquivalentDegree,alreadyCompletedProgram,universityType,isUniversityLevel,selectableUniversity} from '../content/education.ts';
import {getEffectiveStat,clampStat} from './invariants.ts';
import {getAgeInYears} from './time.ts';
import {nextRng,hashSeed} from './rng.ts';
import {householdCanFund} from './family.ts';
import {queueCareerMilestone} from './achievementEvents.ts';
import {formatThb} from './money.ts';
export const ROUTES=[{id:'PORTFOLIO',name:'Portfolio',start:10,end:2},{id:'QUOTA',name:'Quota',start:2,end:4},{id:'EXAM',name:'Admission',start:5,end:5},{id:'DIRECT',name:'Direct Admission',start:6,end:9}] as const;
export function requiresAdmission(p:EducationProgram){return universityType(p)==='PUBLIC'&&(p.level==='BACHELOR'&&!['edu.bachelor_open','edu.bachelor_weekend'].includes(p.id)||isUniversityLevel(p)&&selectableUniversity(p));}
export function universityPortfolio(s:GameState){
 const achievements=s.player.achievements??[];
 const awards=achievements.filter(a=>a.result!=='เข้าร่วม').length;
 const participation=achievements.length-awards;
 const practiced=Object.values(s.player.skills).filter(k=>k.level>=20).length;
 return Math.min(30,awards*5+Math.min(8,participation*2)+Math.min(8,practiced*2)+(s.player.careerExtras?.internshipCompleted??0)*5);
}
export function routeOpen(s:GameState,id:string){const r=ROUTES.find(x=>x.id===id);if(!r)return false;const m=s.simulationMonth%12+1;return r.start<=r.end?m>=r.start&&m<=r.end:m>=r.start||m<=r.end;}
export function validOffer(s:GameState,id:string){const a=s.player.education.admission?.[id];return !!a?.accepted&&s.simulationMonth-a.month<=12;}
export function admissionAction(s:GameState,route:string,id:string|undefined){
 const fail=(message:string)=>({ok:false,message});const p=EDUCATION_PROGRAMS.find(x=>x.id===id),age=getAgeInYears(s.simulationMonth,s.player.birthMonth);
 if(!p||!requiresAdmission(p)||age<p.minAgeYears||age>p.maxAgeYears||s.player.education.currentEnrollment||!p.requiredDegreeIds.every(x=>hasEquivalentDegree(s.player.education.completedDegreeIds,x))||alreadyCompletedProgram(s.player.education.completedDegreeIds,p))return fail('ยังไม่ผ่านคุณสมบัติสมัครหลักสูตร');
 if(p.level==='BACHELOR'?(!routeOpen(s,route)||route==='GRAD'):route!=='GRAD')return fail('รอบนี้ยังไม่เปิดรับ');if(validOffer(s,p.id))return fail('มีสิทธิ์เข้าเรียนแล้ว');
 const cycle=Math.floor((s.simulationMonth+3)/12),mark='admission:'+p.id+':'+route+':'+cycle;if(s.triggeredUniqueEvents.includes(mark))return fail('สมัครรอบนี้ไปแล้ว');
 const last=s.player.education.transcripts.filter(t=>t.graduated).slice(-1)[0],gpa=last?.finalGpa??2.5;
 const portfolio=universityPortfolio(s);
 const intel=getEffectiveStat(s,'intelligence'),discipline=getEffectiveStat(s,'discipline'),roll=nextRng(hashSeed(s.seed+':'+mark)).value;
 const score=Math.round(intel*.45+discipline*.15+gpa*5+roll*15+(route==='PORTFOLIO'?portfolio:route==='QUOTA'?5:route==='DIRECT'?3:route==='GRAD'?Math.min(12,portfolio):0));
 const threshold=Math.max(42,p.minIntelligence*.65+15)+(route==='PORTFOLIO'?4:route==='EXAM'?2:0);
 const accepted=score>=threshold&&intel>=p.minIntelligence&&(route!=='PORTFOLIO'||portfolio>=5);
 (s.player.education.admission??={})[p.id]={route,month:s.simulationMonth,score,accepted};s.triggeredUniqueEvents.push(mark);
 const message=(accepted?'ผ่าน':'ไม่ผ่าน')+'รอบ '+(route==='GRAD'?'คัดเลือกบัณฑิตศึกษา':ROUTES.find(r=>r.id===route)?.name??route)+' · '+p.nameTh;
 s.timeline.unshift({id:mark,month:s.simulationMonth,ageYears:age,type:'EDUCATION',title:message,detail:'คะแนนคัดเลือกจำลอง '+score});
 return {ok:true,message};
}
export function openIssues(e:EnrollmentRecord){return (e.academicIssues??[]).filter(i=>!i.resolved);}
export function academicReminderKey(e:EnrollmentRecord,month:number){return 'academic-reminder:'+e.programId+':'+e.enrolledMonth+':'+Math.floor(month/6);}
export function academicIssueSummary(e:EnrollmentRecord){return openIssues(e).map(i=>'เทอม '+i.term+' ('+i.kind+')').join(' · ');}
export function academicIssueReason(kind:'0'|'ร'|'มส.'){return kind==='0'?'GPA ต่ำกว่า 2.00':kind==='มส.'?'เข้าเรียนต่ำกว่า 70%':'เข้าเรียนต่ำกว่า 80%';}
export function assessTerm(e:EnrollmentRecord){
 if(e.monthsCompleted<6||e.monthsCompleted%6!==0)return undefined;
 const term=e.monthsCompleted/6;if(e.termResults?.some(t=>t.term===term))return undefined;
 (e.termResults??=[]).push({term,gpa:e.gpa,attendance:e.attendance});
 const kind=e.attendance<70?'มส.':e.gpa<2?'0':e.attendance<80?'ร':undefined;
 if(kind){(e.academicIssues??=[]).push({id:'issue-'+term,term,kind,resolved:false});return kind;}
 return undefined;
}
export function academicAction(s:GameState,action:string,targetId?:string){
 const fail=(message:string)=>({ok:false,message}),e=s.player.education.currentEnrollment,age=getAgeInYears(s.simulationMonth,s.player.birthMonth);
 if(action.startsWith('ADMISSION_'))return admissionAction(s,action.slice(10),targetId);
 if(!e)return fail('ไม่ได้กำลังศึกษา');const p=EDUCATION_PROGRAMS.find(x=>x.id===e.programId);if(!p)return fail('ไม่พบหลักสูตร');let message='';
 if(action==='RETAKE'){
 const i=openIssues(e).find(x=>x.id===targetId);if(!i)return fail('ไม่มีผลการเรียนค้างรายการนี้');
 const mark='retake:'+e.enrolledMonth+':'+e.programId+':'+i.id+':'+s.simulationMonth;if(s.triggeredUniqueEvents.includes(mark))return fail('เดือนนี้แก้ผลการเรียนแล้ว');
 s.triggeredUniqueEvents.push(mark);e.attendance=clampStat(e.attendance+8);
 const chance=nextRng(hashSeed(s.seed+':'+mark)).value;
 const score=getEffectiveStat(s,'intelligence')*.45+getEffectiveStat(s,'discipline')*.25+e.attendance*.2+chance*10;
 if(score>=43){i.resolved=true;e.gpa=Math.min(4,Math.max(2,e.gpa+.08));message='แก้ผลการเรียน '+i.kind+' เทอม '+i.term+' สำเร็จ · '+(openIssues(e).length?'เหลือ '+openIssues(e).length+' รายการ':'แก้ครบแล้ว');}else{message='ยังแก้ผลการเรียนไม่ผ่าน';}
 s.player.stats.primary.stress.base=clampStat(s.player.stats.primary.stress.base+3);
 }else if(action==='TUITION_SELF'){
 if(age<18||e.fundingSource!=='FAMILY'||e.monthsCompleted>=p.durationMonths)return fail('ไม่สามารถเปลี่ยนแหล่งชำระค่าเทอมได้');e.fundingSource='SELF';e.usesStudentLoan=false;message='เปลี่ยนเป็นจ่ายค่าเล่าเรียนด้วยตนเองตั้งแต่เดือนถัดไป';
 }else if(action==='SCHOLARSHIP'){
 if(e.fundingSource==='SCHOLARSHIP')return fail('มีทุนแล้ว');if(e.gpa<3.25||getEffectiveStat(s,'intelligence')<55||e.attendance<85)return fail('ต้องมี GPA 3.25 ขึ้นไปและเข้าเรียนสม่ำเสมอ');
 const mark='scholarship:'+e.programId+':'+Math.floor(s.simulationMonth/12);if(s.triggeredUniqueEvents.includes(mark))return fail('ปีนี้สมัครทุนแล้ว');
 s.triggeredUniqueEvents.push(mark);const roll=nextRng(hashSeed(s.seed+':'+mark)).value;if(roll<.4+Math.min(.45,(e.gpa-3.25)*.5)){e.fundingSource='SCHOLARSHIP';e.usesStudentLoan=false;message='ได้รับทุนค่าเล่าเรียนสำหรับหลักสูตรปัจจุบัน';s.player.stats.primary.happiness.base=clampStat(s.player.stats.primary.happiness.base+5);queueCareerMilestone(s,'scholarship:'+e.programId,'ได้รับทุนการศึกษา!','ผลการเรียนและความตั้งใจของคุณทำให้ได้รับทุนค่าเล่าเรียนในหลักสูตรปัจจุบัน','scholarship',[{label:'หลักสูตร',value:p.nameTh},{label:'GPA',value:e.gpa.toFixed(2)},{label:'ค่าเล่าเรียนที่ทุนรับผิดชอบ/เดือน',value:formatThb(p.monthlyTuitionSatang)}]);}else message='ไม่ผ่านการคัดเลือกทุนรอบนี้';
 }else if(action==='TRANSFER'){
 const next=EDUCATION_PROGRAMS.find(x=>x.id===targetId);if(!next||!canTransferSchool(s,next))return fail('ไม่ผ่านเกณฑ์ย้ายสถานศึกษา');
 s.player.education.transcripts.push({programId:p.id,completedMonth:s.simulationMonth,finalGpa:e.gpa,graduated:false});
 const progress=Math.min(e.monthsCompleted,next.durationMonths-1);
 s.player.education.currentEnrollment={...e,programId:next.id,enrolledMonth:s.simulationMonth,monthsCompleted:progress,club:undefined,fundingSource:'FAMILY',usesStudentLoan:false};message='ย้ายสถานศึกษาเป็น '+next.nameTh;
 }else return fail('ไม่พบกิจกรรมการศึกษา');
 s.timeline.unshift({id:'academic-'+s.revision,month:s.simulationMonth,ageYears:age,type:'EDUCATION',title:message,detail:''});return {ok:true,message};
}
export function canTransferSchool(s:GameState,p:EducationProgram){
 const e=s.player.education.currentEnrollment,old=EDUCATION_PROGRAMS.find(x=>x.id===e?.programId),age=getAgeInYears(s.simulationMonth,s.player.birthMonth);
 return !!e&&!!old&&old.id!==p.id&&old.level===p.level&&['KINDERGARTEN','PRIMARY','LOWER_SEC','UPPER_SEC','VOCATIONAL'].includes(p.level)&&age<=p.maxAgeYears&&age>=p.minAgeYears&&p.requiredDegreeIds.every(x=>hasEquivalentDegree(s.player.education.completedDegreeIds,x))&&getEffectiveStat(s,'intelligence')>=p.minIntelligence&&householdCanFund(s,p.monthlyTuitionSatang)&&s.simulationMonth-e.enrolledMonth>=6;
}
