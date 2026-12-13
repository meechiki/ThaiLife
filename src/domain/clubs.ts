import {npcFullName} from './thaiNames.ts';
import type {GameState,PendingEventInstance,SchoolClubMembership} from './types.ts';
import {hashSeed,nextRng} from './rng.ts';
import {getAgeInYears} from './time.ts';
import {thbToSatang,formatThb,recordLedgerTransaction} from './money.ts';
import {householdCanFund,householdSpend} from './family.ts';
import {randomEventAllowed} from './eventPacing.ts';
import {scheduleLoad} from './careerLoad.ts';
import {EDUCATION_PROGRAMS} from '../content/education.ts';
type Club={name:string;skill:string;category:string;minAge:number;hours:number;fee:number;equipment:number;rarity:number};
const c=(name:string,skill:string,category:string,minAge=6,hours=3,fee=0,equipment=0,rarity=.65):Club=>({name,skill:'skill.'+skill,category,minAge,hours,fee,equipment,rarity});
export const CLUBS:readonly Club[]=[
 c('กีฬา','running','กีฬา'),c('ฟุตบอล','football','กีฬา',6,4,100,400,.9),c('ยูโด','judo','กีฬา',7,4,150,900,.28),c('มวยไทย','muaythai','กีฬา',8,4,150,500,.35),c('ว่ายน้ำ','swimming','กีฬา',7,4,300,600,.35),
 c('บาสเกตบอล','basketball','กีฬา',8,3,50,350),c('วอลเลย์บอล','volleyball','กีฬา',8,3,50,300),c('แบดมินตัน','badminton','กีฬา',7,3,100,400),c('เทควันโด','taekwondo','กีฬา',7,4,150,900,.3),
 c('ดนตรี','guitar','ดนตรี'),c('กีตาร์','guitar','ดนตรี',8,3,50,400),c('กลอง','drums','ดนตรี',9,3,100,400,.45),c('เบส','bass','ดนตรี',12,3,100,400,.4),c('เปียโน','piano','ดนตรี',8,3,100,500,.4),c('ร้องเพลง','singing','ดนตรี'),c('วงดนตรี','guitar','ดนตรี',12,5,150,500,.4),
 c('วิทยาศาสตร์','science','วิชาการ',6,3,50,100,.85),c('คณิตศาสตร์','study','วิชาการ'),c('ภาษาอังกฤษ','english','วิชาการ'),
 c('เขียนโปรแกรม','programming','เทคโนโลยี',10,3,100,200,.65),c('หุ่นยนต์','programming','เทคโนโลยี',12,4,150,500,.35),c('AI','ai','เทคโนโลยี',13,3,100,200,.3),c('อีสปอร์ต','esports','เทคโนโลยี',12,4,50,100,.5),
 c('วาดภาพ','art','ศิลปะ',6,3,50,200),c('ถ่ายภาพ','art','ศิลปะ',10,3,100,300,.45),c('การแสดง','communication','ศิลปะ',8,3,50,150),c('เต้น','art','ศิลปะ',8,3,50,200),
 c('จิตอาสา','communication','สังคม',8,2),c('สภานักเรียน','communication','สังคม',12,3,0,0,.55),c('โต้วาที','communication','สังคม',12,3),
 c('บอร์ดเกม','study','งานอดิเรก',7,2,50,100),c('หมากรุก','study','งานอดิเรก',7,2),c('ทำอาหาร','cooking','งานอดิเรก',10,3,150,300,.45)
];
export const clubSkill=(name:string|undefined)=>CLUBS.find(c=>c.name===name)?.skill;
const draw=(s:GameState,k:string)=>nextRng(hashSeed(s.seed+':club:'+k)).value;
const age=(s:GameState)=>getAgeInYears(s.simulationMonth,s.player.birthMonth);
const school=(s:GameState)=>s.player.education.currentEnrollment;
export function academicClubYear(s:GameState){return Math.floor((s.simulationMonth-4)/12);}
export function schoolClubKey(s:GameState){const e=school(s);return e?'school:'+e.programId+':'+e.enrolledMonth:undefined;}
export function memberships(s:GameState):SchoolClubMembership[]{const e=school(s);return e?.clubs??(e?.club?[{name:e.club,joinedMonth:e.enrolledMonth,role:'MEMBER',level:0}]:[]);}
export function offeredClubs(s:GameState){
 const key=schoolClubKey(s);if(!key||age(s)<6)return [];
 const year=academicClubYear(s),start=Math.max(year*12+4,school(s)!.enrolledMonth),eligible=CLUBS.filter(x=>Math.floor((start-s.player.birthMonth)/12)>=x.minAge);
 const sorted=eligible.map(x=>({x,score:draw(s,key+':'+year+':'+x.name)/x.rarity})).sort((a,b)=>a.score-b.score||a.x.name.localeCompare(b.x.name));
 return sorted.slice(0,Math.min(sorted.length,6+Math.floor(draw(s,key+':size:'+year)*7))).map(v=>v.x).sort((a,b)=>a.category.localeCompare(b.category,'th')||a.name.localeCompare(b.name,'th'));
}
export function clubPeople(s:GameState,name:string){const key='club:'+schoolClubKey(s)+':'+name;return s.social.relationships.filter(r=>r.contextId===key&&r.alive);}
function ensureClubPeople(s:GameState,name:string){
 const key='club:'+schoolClubKey(s)+':'+name,months=s.simulationMonth-s.player.birthMonth;
 for(let i=0;i<3;i++){const personId=key+':'+i;if(s.social.relationships.some(r=>r.personId===personId))continue;
 const teacher=i===2,senior=i===1;
 s.social.relationships.push({personId,name:npcFullName(s,personId,draw(s,personId+':gender')<.5?'MALE':'FEMALE'),relation:teacher?'COLLEAGUE':'FRIEND',ageMonths:teacher?Math.max(300,months+120):months+(senior?12:0),alive:true,affinity:teacher?45:55,memories:['รู้จักกันในชมรม'+name],health:80,contextId:key,contextRole:teacher?'TEACHER':'CLASSMATE',gender:draw(s,personId+':gender')<.5?'MALE':'FEMALE',occupation:teacher?'อาจารย์ที่ปรึกษาชมรม':senior?'รุ่นพี่ชมรม':'สมาชิกชมรม'});
 }
}
export function clubHours(s:GameState){return memberships(s).reduce((n,m)=>n+(CLUBS.find(c=>c.name===m.name)?.hours??3),0);}
export function clubFee(s:GameState,c:Club,initial=false){return Math.round(thbToSatang(initial?c.equipment:c.fee)*s.world.costOfLivingIndex/100);}
function pay(s:GameState,n:number,name:string){if(!n)return true;if(age(s)<18)return householdCanFund(s,n)&&householdSpend(s,n);if(s.finance.cashSatang<n)return false;s.finance=recordLedgerTransaction(s.finance,{month:s.simulationMonth,category:'ACTIVITY',amountSatang:-n,sourceId:name,description:'ค่าใช้จ่ายชมรม '+name,txSeq:117000+s.revision});return true;}
export function joinSchoolClub(s:GameState,name:string,totalLoad:number,trial=false){
 const e=school(s),c=offeredClubs(s).find(x=>x.name===name),old=memberships(s);
 if(!e||!c||old.some(m=>m.name===name))return {ok:false,message:'ชมรมไม่เปิดรับหรือเป็นสมาชิกอยู่แล้ว'};
 if(totalLoad+c.hours>70)return {ok:false,message:'ตารางชีวิตแน่นเกินไปสำหรับชมรมนี้'};
 if(trial){const mark='club-trial:'+schoolClubKey(s)+':'+academicClubYear(s)+':'+name;if(s.triggeredUniqueEvents.includes(mark))return {ok:false,message:'เคยทดลองชมรมนี้แล้วในปีการศึกษานี้'};s.triggeredUniqueEvents.push(mark);return {ok:true,message:'ทดลองกิจกรรมชมรม '+name+' (ยังไม่สมัครสมาชิก)'};}
 if(!pay(s,clubFee(s,c,true),name))return {ok:false,message:'เงินค่าอุปกรณ์ไม่พอหรือผู้ปกครองไม่สามารถสนับสนุนได้'};
 e.clubs=[...old,{name,joinedMonth:s.simulationMonth,role:'MEMBER',level:0}];e.club=e.clubs[0]?.name;ensureClubPeople(s,name);return {ok:true,message:'เข้าชมรม'+name};
}
export function leaveSchoolClub(s:GameState,name?:string){const e=school(s),old=memberships(s),target=name??old[0]?.name;if(!e||!old.some(m=>m.name===target))return false;e.clubs=old.filter(m=>m.name!==target);e.club=e.clubs[0]?.name;return true;}
export function settleSchoolClubs(s:GameState){
 const e=school(s);if(!e)return [];
 const active:SchoolClubMembership[]=[];const xp:{skill:string;xp:number}[]=[];
 for(const m of memberships(s)){const c=CLUBS.find(c=>c.name===m.name);if(!c)continue;if(m.lastSettledMonth===s.simulationMonth){active.push(m);continue;}m.lastSettledMonth=s.simulationMonth;ensureClubPeople(s,m.name);if(!pay(s,clubFee(s,c),c.name)){s.timeline.unshift({id:'club-pause-'+s.simulationMonth+'-'+c.name,month:s.simulationMonth,ageYears:age(s),type:'LIFE',title:'พักชมรม'+c.name,detail:'ค่าใช้จ่ายไม่พอ'});continue;}
 const duration=s.simulationMonth-m.joinedMonth,skill=s.player.skills[c.skill]?.level??0;
 if(m.role!=='PRESIDENT'){if(duration>=12&&skill>=25)m.role='VICE';else m.role='MEMBER';
 const mark='captain:'+schoolClubKey(s)+':'+c.name;
 if(duration>=24&&skill>=45&&s.player.stats.primary.discipline.base>=60&&!s.triggeredUniqueEvents.includes(mark)){
 s.triggeredUniqueEvents.push(mark);const title=c.category==='กีฬา'?'กัปตันทีม':'ประธานชมรม';
 (s.player.careerMilestones??=[]).push({eventId:'evt.career-milestone-captain',eventInstanceId:mark,triggeredMonth:s.simulationMonth,title:'ได้รับเลือกให้เป็น'+title+'!',description:'อาจารย์ที่ปรึกษาชมรม'+c.name+' เห็นความตั้งใจของคุณและอยากให้รับหน้าที่'+title+' คุณจะรับหรือไม่?',milestonePreview:{kind:'award',rows:[{label:'ชมรม',value:c.name},{label:'ทักษะ',value:String(skill)+'/100'}]},choices:[{id:'accept',label:'ตกลงรับหน้าที่'+title,effects:{captainClub:c.name,statDeltas:{happiness:4},logText:'รับหน้าที่'+title+' '+c.name}},{id:'decline',label:'ขอเป็นสมาชิกต่อไป',effects:{logText:'ปฏิเสธตำแหน่ง'+title}}]});}}
 active.push(m);const experience=s.player.clubExperience??(s.player.clubExperience={});experience[c.skill]=(experience[c.skill]??0)+1;if(EDUCATION_PROGRAMS.find(p=>p.id===e.programId)?.level==='BACHELOR'){const college=s.player.universityClubExperience??(s.player.universityClubExperience={});college[c.skill]=(college[c.skill]??0)+1;}xp.push({skill:c.skill,xp:Math.round(20+c.hours*5)});
 }
 e.clubs=active;e.club=active[0]?.name;return xp;
}
export function clubInvitation(s:GameState,remainingYearTicksAfter?:number):PendingEventInstance|undefined{
 const key=schoolClubKey(s),e=school(s);if(!key||!e||age(s)<6||!randomEventAllowed(s)||![4,5,6,10].includes(s.simulationMonth%12))return;
 const year=academicClubYear(s),mark='club-invite:'+key+':'+year;
 if(s.triggeredUniqueEvents.includes(mark)||draw(s,mark+':chance')>.6)return;
 const total=scheduleLoad(s).total;
 const candidates=offeredClubs(s).filter(c=>total+c.hours<=70&&!memberships(s).some(m=>m.name===c.name));
 const peers=s.social.relationships.filter(r=>r.alive&&r.contextRole==='CLASSMATE'&&r.contextId===key).sort((a,b)=>b.affinity-a.affinity||a.personId.localeCompare(b.personId));
 if(!candidates.length||!peers.length)return;
 const peer=peers[Math.floor(draw(s,mark+':peer')*peers.length)];
 const ranked=candidates.map(c=>({c,score:(s.player.skills[c.skill]?.level??0)*.6+draw(s,mark+':'+peer.personId+':'+c.name)*45})).sort((a,b)=>b.score-a.score);
 const c=ranked[0].c,fee=clubFee(s,c,true),monthly=clubFee(s,c);
 s.triggeredUniqueEvents.push(mark);s.eventCooldowns['evt.dynamic.school-club']=s.simulationMonth;
 const choices:PendingEventInstance['choices']=[{id:'decline',label:'ยังไม่สนใจ',effects:{logText:'ปฏิเสธคำชวนเข้าชมรม'}}];
 if(!s.triggeredUniqueEvents.includes('club-trial:'+key+':'+year+':'+c.name))choices.unshift({id:'trial',label:'ทดลองเข้าชมรม (ฟรี)',effects:{clubAction:{name:c.name,trial:true},logText:'ทดลองชมรม'+c.name}});
 if(age(s)<18?householdCanFund(s,fee):s.finance.cashSatang>=fee)choices.unshift({id:'join',label:(age(s)<18&&fee?'ขอผู้ปกครองสนับสนุนและสมัคร':'สมัครเข้าชมรม')+(fee?' '+formatThb(fee):' (ฟรี)'),...(age(s)>=18&&fee?{minCashSatang:fee}:{}),effects:{clubAction:{name:c.name},relationshipChange:{personId:peer.personId,delta:3},statDeltas:{happiness:2},logText:'สมัครชมรม'+c.name}});
 return {eventId:'evt.dynamic.school-club',eventInstanceId:'club-invite-'+s.simulationMonth,triggeredMonth:s.simulationMonth,title:'เพื่อนชวนเข้าชมรม'+c.name,description:peer.name+' ชวนสมัครชมรมที่เปิดในปีการศึกษานี้ · '+c.hours+' ชม./สัปดาห์ · ค่าอุปกรณ์ '+formatThb(fee)+' · ค่าสมาชิก '+formatThb(monthly)+'/เดือน',personPreview:peer,remainingYearTicksAfter,choices};
}
