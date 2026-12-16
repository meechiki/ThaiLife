import {workplaceReview} from '../../domain/lifeContext.ts';
import {canRequestRaise} from '../../domain/jobMarket.ts';
import {isAcquaintance} from '../../domain/friendship.ts';
import {RelationshipsPanel} from './RelationshipsPanel.tsx';
import {formatThb} from '../../domain/money.ts';
import {PRIVATE_CAREERS} from '../../content/careers.ts';
import {careerVisible,jobVisible,lifeAge} from '../ageUnlocks.ts';
import {PixelIcon} from './PixelIcon.tsx';
import {ContextPanel} from './ContextPanel.tsx';
import type {RelationshipAction} from '../../domain/types.ts';
import { useState,useEffect,useRef } from 'react';
import {paidLeave} from '../../domain/careerLoad.ts';
import {workPractice} from '../../domain/profession.ts';
import {openIssues} from '../../domain/academic.ts';
import {EDUCATION_PROGRAMS} from '../../content/education.ts';
import type { GameState,CareerAction,GameCommand } from '../../domain/types.ts';
import { CategoryPage,PageHeading } from './CategoryGrid.tsx';
import { CareerPanel } from './CareerPanel.tsx';
import {SpecialCareerPanel,SpecialCurrentCareer} from './SpecialCareerPanel.tsx';
import { EducationPanel } from './EducationPanel.tsx';
import { ScheduleMeter,CareerExtrasPanel } from './CareerExtrasPanel.tsx';
interface Props {onSocial?:(action:Extract<GameCommand,{type:'SOCIAL_ACTION'}>['action'],targetId?:string)=>void;onJournal?:()=>void;onLife:(action:string,id?:string)=>void;onRelation:(id:string,action:RelationshipAction,amount?:number)=>void;state:GameState;busy:boolean;initialSection?:string;onEnroll:(id:string,loan:boolean,funding?:'FAMILY'|'SELF'|'SCHOLARSHIP')=>void;onApplyJob:(id:string)=>void;onTakeGovExam:(id:string)=>void;onResign:()=>void;onCareerAction:(action:CareerAction,id?:string)=>void;}
const categories=[{id:'education',label:'การศึกษา',icon:'🎓'},{id:'occupation',label:'ค้นหาอาชีพ',icon:'💼'},{id:'freelance',label:'งานฟรีแลนซ์',icon:'💻'},{id:'history',label:'ประวัติการทำงาน',icon:'📄'}] as const;
const jobCategories=[{id:'current',label:'งานปัจจุบัน',icon:'💼'},{id:'private',label:'อาชีพทั่วไป',icon:'🏢'},{id:'government',label:'สอบข้าราชการ',icon:'🏛️'},{id:'state',label:'รัฐวิสาหกิจ',icon:'⚡'},{id:'parttime',label:'อาชีพเสริม',icon:'🧰'},{id:'special',label:'อาชีพพิเศษ',icon:'⭐'}];

function Row({icon,title,detail,onClick,disabled=false,action=false}:{icon:string;title:string;detail?:string;onClick:()=>void;disabled?:boolean;action?:boolean}){return <button type="button" className="menu-row w-full text-left" onClick={onClick} disabled={disabled}><span className="menu-icon"><PixelIcon icon={icon} size={32}/></span><span className="flex-1 min-w-0"><strong className="block">{title}</strong>{detail&&<span className="block text-xs text-[var(--text-muted)]">{detail}</span>}</span>{!action&&<span aria-hidden="true">›</span>}</button>;}
function Education({props}:{props:Props}){return props.state.player.education.currentEnrollment?<ContextPanel {...props} school={true}/>:<EducationPanel state={props.state} onEnroll={props.onEnroll} onLife={props.onLife}/>;}
function EducationShortcut({props,onClick}:{props:Props;onClick:()=>void}){const e=props.state.player.education.currentEnrollment,issues=e?openIssues(e):[],p=EDUCATION_PROGRAMS.find(p=>p.id===e?.programId);return <Row icon="🎓" title="การศึกษา" detail={issues.length?'⚠ ผลการเรียนค้าง '+issues.length+' รายการ':e?(p?.nameTh??'กำลังศึกษา')+' · '+e.monthsCompleted+'/'+(p?.durationMonths??'?')+' เดือน':'เรียนต่อ ป.ตรี ป.โท ป.เอก ตามคุณสมบัติ'} onClick={onClick}/>;}
function ActiveCareer({props}:{props:Props}){
 const {state,busy,onLife,onCareerAction,onResign}=props,p=state.player,emp=p.employment,gov=p.govService,job=emp??gov,special=emp?.specialContract;
 const [view,setView]=useState<string|null>(null),[confirmAction,setConfirmAction]=useState<'REST'|'ASK_RAISE'|null>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(confirmAction)dialog.current?.showModal()},[confirmAction]);
 const locked=busy||state.phase!=='ACTIVE',leave=paidLeave(state),used=(a:string)=>p.careerExtras?.workActionsMonth===state.simulationMonth&&!!p.careerExtras?.workActions?.includes(a);
 const def=PRIVATE_CAREERS.find(c=>c.id===emp?.careerId),title=gov?gov.rankName+' · '+gov.positionTitle:def?.levels[emp?.levelIndex??0]?.title??'งานประจำ',organization=gov?.agencyName??emp?.companyName??'',salary=gov?gov.baseSalarySatang+gov.positionAllowanceSatang:emp?.monthlySalarySatang??0;
 const review=workplaceReview(state);
 const canStudy=careerVisible(state,'education'),studying=!!p.education.currentEnrollment,education=<EducationShortcut props={props} onClick={()=>setView('education')}/>;
 const open=(id:string)=>()=>setView(id);
 if(!job)return null;
 const heading=<PageHeading title={view?undefined:'อาชีพ'} onBack={view?()=>setView(null):undefined} backLabel="‹ งานปัจจุบัน" onJournal={props.onJournal}/>;
 const actionDialog=confirmAction&&<dialog className="decision-popup" ref={dialog} onCancel={e=>{e.preventDefault();setConfirmAction(null)}}><div className="decision-inner space-y-3"><h2 className="font-bold">{confirmAction==='REST'?'ลาพักผ่อน':'ขอขึ้นเงินเดือน'}</h2><p>{confirmAction==='REST'?'พัก 2 วัน · เหลือสิทธิ์ '+leave.remaining+' วัน':'ขอปรับเงินเดือนจาก '+formatThb(salary)+' ต่อเดือน · ผลขึ้นกับผลงานและเงื่อนไขเดิมของเกม'}</p><button className="decision-choice" disabled={locked} onClick={()=>{onCareerAction(confirmAction);setConfirmAction(null)}}>ยืนยัน</button><button className="pixel-btn w-full" onClick={()=>setConfirmAction(null)}>ยกเลิก</button></div></dialog>;
 if(view==='education')return <div className="space-y-3">{heading}<Education props={props}/></div>;
 if(view==='people'||view==='staff'||view==='hr'||view==='work'||view==='club-roster')return <div className="space-y-3">{heading}<ContextPanel key={view} {...props} school={false} initialView={view==='work'?'people':view} directWorkView/></div>;
 if(view==='schedule')return <div className="space-y-3">{heading}<ScheduleMeter state={state}/></div>;
 if(view==='history'||view==='business'||view==='freelance'||view==='parttime')return <div className="space-y-3">{heading}<CareerExtrasPanel state={state} busy={busy} onLife={onLife} onAction={onCareerAction} section={view}/></div>;
 if(view==='promotion')return <div className="space-y-3">{heading}<CareerPanel {...props} section="current" hideResign/></div>;
 if(view==='hours')return <div className="space-y-3">{heading}<section className="pixel-card p-3 space-y-2"><h2 className="font-bold">ชั่วโมงทำงาน</h2><p>ปัจจุบัน {emp?.hoursPerWeek??40} ชม./สัปดาห์</p>{[32,40,48].map(n=><Row key={n} icon="📅" title={n+' ชั่วโมง/สัปดาห์'} disabled={locked||!emp||emp.hoursPerWeek===n} onClick={()=>onLife('HOURS',String(n))} action/>)}</section></div>;
 const side=<>{p.careerExtras?.business&&<Row icon="🏪" title="กิจการที่มีอยู่" onClick={open('business')}/>}</>;
 if(special)return <div className="space-y-3">{heading}{actionDialog}{view==='manage'?<section className="pixel-card p-3"><Row icon="🛏️" title="พักฟื้น" detail={'เหลือวันพัก '+leave.remaining+' วัน'} disabled={locked||leave.remaining<2||used('REST')} onClick={()=>setConfirmAction('REST')}/></section>:<SpecialCurrentCareer key={special.id} state={state} busy={busy} onLife={onLife} view={view} onView={setView} onResign={onResign} studyShortcut={canStudy&&studying?education:undefined} developmentShortcut={canStudy&&!studying?education:undefined} onRest={()=>setConfirmAction('REST')} restDisabled={locked||leave.remaining<2||used('REST')} restDetail={'เหลือวันพัก '+leave.remaining+' วัน'}/>}{!view&&side}</div>;
 return <div className="space-y-3">{heading}{actionDialog}<section className="pixel-card p-3 space-y-2"><div className="flex gap-3 items-center"><PixelIcon icon={gov?'🏛️':'💼'} size={44}/><div className="min-w-0"><h2 className="font-bold">{title}</h2><p className="text-sm">{organization}</p><p className="text-xs">{formatThb(salary)}/เดือน · อายุงาน {gov?.totalServiceMonths??Math.max(0,state.simulationMonth-(emp?.startedMonth??state.simulationMonth))} เดือน</p></div></div><div className="flex justify-between text-sm"><span>ผลงาน</span><strong>{job.performanceScore}/100</strong></div><div className="skill-bar"><div className="skill-bar-fill" style={{width:job.performanceScore+'%'}}/></div></section>
 {canStudy&&studying&&education}
 <section className="pixel-card p-2 space-y-1"><h3 className="font-bold px-2 py-1">กิจกรรมอาชีพ</h3>
 <Row icon="💼" title={gov?'ตั้งใจปฏิบัติงาน':'ตั้งใจทำงาน'} detail={used('WORK_HARD')?'ทำแล้วเดือนนี้':'เพิ่มผลงาน · เดือนละครั้ง'} disabled={locked||used('WORK_HARD')} onClick={()=>onCareerAction('WORK_HARD')} action/>
 <Row icon="💪" title={workPractice(state)?.label??'พัฒนาทักษะ'} detail="เพิ่มทักษะและผลงาน" disabled={locked||state.triggeredUniqueEvents.includes('job-practice:'+state.simulationMonth)} onClick={()=>onLife('CAREER_PRACTICE')} action/>
 <Row icon="👥" title={gov?'เพื่อนร่วมหน่วย':'เพื่อนร่วมงาน'} detail={review.peerCount?'ความสัมพันธ์เฉลี่ย '+Math.round(review.peerAffinity)+'/100':'รายชื่อและความสัมพันธ์'} onClick={open('people')}/>
 <Row icon="👤" title={gov?'ผู้บังคับบัญชา':'หัวหน้างาน'} detail={review.bossCount?'ความสัมพันธ์ '+Math.round(review.bossAffinity)+'/100 · มีผลต่อการประเมิน':'รายชื่อและความสัมพันธ์'} onClick={open('staff')}/>
 <Row icon="🛏️" title="ลาพักผ่อน" detail={'เหลือ '+leave.remaining+' วัน'+(used('REST')?' · ใช้แล้วเดือนนี้':'')} disabled={locked||leave.remaining<2||used('REST')} onClick={()=>setConfirmAction('REST')}/>
 {emp&&<Row icon="💰" title="ขอขึ้นเงินเดือน" detail={canRequestRaise(state)?'เจรจาค่าตอบแทน · ปีละครั้ง':'ทำงานครบปีและเว้น 12 เดือนหลังประเมินครั้งก่อน'} disabled={locked||!canRequestRaise(state)} onClick={()=>setConfirmAction('ASK_RAISE')}/>}
 <Row icon="📈" title={gov?'เลื่อนยศ / เลื่อนระดับ':'ความก้าวหน้า'} detail="ดูเกณฑ์เลื่อนตำแหน่ง" onClick={open('promotion')}/>
 {emp&&<Row icon="📅" title="ชั่วโมงทำงาน" detail={(emp.hoursPerWeek??40)+' ชม./สัปดาห์'} onClick={open('hours')}/>}
 <Row icon="👥" title={gov?'ปรึกษาปัญหาในหน่วยงาน':'ฝ่ายบุคคล'} onClick={open('hr')}/>
 <Row icon="📄" title="ประวัติการทำงาน" onClick={open('history')}/>
 </section>
 {canStudy&&!studying&&education}{side}<Row icon="📅" title="ตารางชีวิต" onClick={open('schedule')}/>
 {emp&&lifeAge(state)>=55&&<Row icon="🏡" title="เกษียณ" disabled={locked} onClick={()=>{if(confirm('ยืนยันเกษียณจากงาน?'))onLife('RETIRE')}}/>}
 <Row icon="👋" title="ลาออก" detail="ยุติอาชีพปัจจุบัน" disabled={locked} onClick={()=>{if(confirm('ยืนยันลาออกจากงาน?'))onResign()}}/>
 </div>;
}
function CareerDiscovery({props}:{props:Props}){
 const [section,setSection]=useState<string|null>(null),[jobSection,setJobSection]=useState<string|null>(null);
 const {state}=props,visible=categories.filter(c=>careerVisible(state,c.id)),acquaintances=state.social.relationships.filter(isAcquaintance);
 const back=()=>jobSection?(jobSection==='special-careers'||jobSection==='business'?setJobSection('special'):setJobSection(null)):setSection(null);
 if(section==='education')return <div className="space-y-3"><PageHeading onBack={back} onJournal={props.onJournal}/><Education props={props}/></div>;
 if(section==='acquaintances')return <div className="space-y-3"><PageHeading title="คนรู้จัก" onBack={back} onJournal={props.onJournal}/><RelationshipsPanel title="รายชื่อคนรู้จัก" state={state} busy={props.busy} personIds={acquaintances.map(r=>r.personId)} onAction={props.onRelation} onLife={props.onLife} onSocial={props.onSocial}/></div>;
 if(section==='occupation')return <div className="space-y-3"><PageHeading title={jobSection==='special'||jobSection==='special-careers'||jobSection==='business'?'อาชีพพิเศษ':'ค้นหาอาชีพ'} onBack={back} onJournal={props.onJournal}/>{!jobSection?<section className="pixel-card p-2 space-y-1">{jobCategories.filter(x=>x.id!=='current'&&(x.id==='parttime'?careerVisible(state,'parttime'):jobVisible(state,x.id))).map(x=><Row key={x.id} icon={x.icon} title={x.label} detail={x.id==='parttime'?'งานรายชั่วโมงที่ทำควบคู่กับการเรียนหรืองานหลัก':undefined} onClick={()=>setJobSection(x.id)}/>)}</section>:jobSection==='special'?<section className="pixel-card p-2 space-y-1" aria-label="หมวดอาชีพพิเศษ"><Row icon="🏆" title="กีฬา บันเทิง และศิลปะ" detail="นักกีฬา นักร้อง นักแสดง ครีเอเตอร์ และสายความสามารถ" onClick={()=>setJobSection('special-careers')}/><Row icon="🏪" title="ธุรกิจส่วนตัว" detail="เปิดและบริหารกิจการของตัวเอง" onClick={()=>setJobSection('business')}/></section>:jobSection==='special-careers'?<SpecialCareerPanel state={state} busy={props.busy} onLife={props.onLife}/>:jobSection==='business'||jobSection==='parttime'?<CareerExtrasPanel state={state} busy={props.busy} onLife={props.onLife} onAction={props.onCareerAction} section={jobSection}/>:<CareerPanel {...props} section={jobSection==='government'?'government':jobSection==='state'?'state':'private'}/>}</div>;
 if(section)return <div className="space-y-3"><PageHeading onBack={back} onJournal={props.onJournal}/><CareerExtrasPanel state={state} busy={props.busy} onLife={props.onLife} onAction={props.onCareerAction} section={section}/></div>;
 return <CategoryPage title={lifeAge(state)<15?'การศึกษา':'อาชีพ'} onJournal={props.onJournal}>{visible.map(x=><Row key={x.id} icon={x.icon} title={x.label} detail={x.id==='education'&&state.player.education.currentEnrollment?'กำลังศึกษา':undefined} onClick={()=>setSection(x.id)}/>)}{lifeAge(state)>=6&&<Row icon="👥" title="คนรู้จัก" detail={acquaintances.length+' คน'} onClick={()=>setSection('acquaintances')}/>}</CategoryPage>;
}
export function CareerHub(props:Props){const p=props.state.player;if(props.initialSection==='education')return <div className="space-y-3"><PageHeading title="การศึกษา" onJournal={props.onJournal}/><Education props={props}/></div>;return p.employment||p.govService?<ActiveCareer key={p.employment?.specialContract?.id??p.employment?.careerId??p.govService?.positionTitle} props={props}/>:<CareerDiscovery props={props}/>;}
