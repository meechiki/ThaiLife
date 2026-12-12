import {careerVisible,jobVisible,lifeAge} from '../ageUnlocks.ts';
import {LICENSES,licenseEligible} from '../../domain/profession.ts';
import {formatThb,thbToSatang} from '../../domain/money.ts';
import {PixelIcon} from './PixelIcon.tsx';
import {ContextPanel} from './ContextPanel.tsx';
import type {RelationshipAction} from '../../domain/types.ts';
import { useState } from 'react';
import type { GameState,CareerAction } from '../../domain/types.ts';
import { CategoryGrid,CategoryPage } from './CategoryGrid.tsx';
import { CareerPanel } from './CareerPanel.tsx';
import { EducationPanel } from './EducationPanel.tsx';
import { ScheduleMeter,CareerExtrasPanel } from './CareerExtrasPanel.tsx';
interface Props {onLife:(action:string,id?:string)=>void;onRelation:(id:string,action:RelationshipAction,amount?:number)=>void;state:GameState;busy:boolean;initialSection?:string;onEnroll:(id:string,loan:boolean,funding?:'FAMILY'|'SELF'|'SCHOLARSHIP')=>void;onApplyJob:(id:string)=>void;onTakeGovExam:(id:string)=>void;onResign:()=>void;onCareerAction:(action:CareerAction,id?:string)=>void;}
const categories=[{id:'education',label:'การศึกษา',icon:'🎓'},{id:'freelance',label:'งานฟรีแลนซ์',icon:'💻'},{id:'occupation',label:'อาชีพ',icon:'💼'},{id:'parttime',label:'อาชีพเสริม',icon:'🧰'},{id:'business',label:'ธุรกิจส่วนตัว',icon:'🏪'},{id:'internship',label:'ฝึกงาน',icon:'📝'},{id:'licenses',label:'ใบอนุญาตและการสอบ',icon:'📜'},{id:'history',label:'ประวัติการทำงาน',icon:'📄'}] as const;
const jobCategories=[{id:'current',label:'งานปัจจุบัน',icon:'💼'},{id:'private',label:'สมัครงาน',icon:'🏢'},{id:'government',label:'สอบราชการ',icon:'🏛️'}];
export function CareerHub(props:Props){
 const [section,setSection]=useState<string|null>(props.initialSection??null);
 const [jobSection,setJobSection]=useState<string|null>(null);
 const visible=categories.filter(c=>careerVisible(props.state,c.id));
 const c=visible.find(c=>c.id===section);
 const back=()=>{if(jobSection)setJobSection(null);else setSection(null)};
 return <div className="space-y-3"><ScheduleMeter state={props.state}/>{!c?<CategoryPage title={lifeAge(props.state)<15?"การศึกษา":"อาชีพ"}>{!visible.length&&<p className="text-sm">ยังไม่ถึงวัยเข้าเรียน</p>}{props.state.player.education.currentEnrollment&&<button className="menu-row w-full" onClick={()=>setSection('education')}>🎓 สถานศึกษาปัจจุบัน ›</button>}{(props.state.player.employment||props.state.player.govService)&&<button className="menu-row w-full" onClick={()=>{setSection('occupation');setJobSection('current')}}>💼 งานปัจจุบัน ›</button>}{visible.filter(x=>x.id!=='education'||!props.state.player.education.currentEnrollment).map(x=><button key={x.id} className="menu-row w-full border-b" onClick={()=>setSection(x.id)}><span className="menu-icon"><PixelIcon icon={x.icon} size={36}/></span><strong className="flex-1 text-left">{x.label}</strong>›</button>)}</CategoryPage>:<><button type="button" className="pixel-btn px-3" onClick={back}>‹ {jobSection?'อาชีพ':'กลับ'}</button>{section==='licenses'?<CategoryPage title="ใบอนุญาต (เกณฑ์จำลอง)">{LICENSES.map(x=><div className="menu-row" key={x.id}><div className="flex-1"><strong>{x.name}</strong><p className="text-xs">ค่าสอบ {formatThb(thbToSatang(x.cost))}</p></div><button className="pixel-btn" disabled={props.busy||!licenseEligible(props.state,x.id)||props.state.player.licenses?.includes(x.id)} onClick={()=>props.onLife('LICENSE',x.id)}>{props.state.player.licenses?.includes(x.id)?'สอบผ่านแล้ว':'สมัครสอบ'}</button></div>)}</CategoryPage>:section==='education'?<><ContextPanel {...props} school={true}/><EducationPanel state={props.state} onEnroll={props.onEnroll} onLife={props.onLife}/></>:section==='occupation'?(!jobSection||!jobVisible(props.state,jobSection))?<CategoryPage title="อาชีพ"><CategoryGrid items={jobCategories.filter(x=>jobVisible(props.state,x.id))} onSelect={setJobSection}/></CategoryPage>:<><CareerPanel onLife={props.onLife} state={props.state} section={jobSection==='government'?'government':jobSection==='private'?'private':'current'} busy={props.busy} onApplyJob={props.onApplyJob} onTakeGovExam={props.onTakeGovExam} onResign={props.onResign}/>{jobSection==='current'&&<ContextPanel {...props} school={false}/ >}{jobSection==='current'&&<CareerExtrasPanel onLife={props.onLife} state={props.state} busy={props.busy} onAction={props.onCareerAction} section="manage"/>}</>:<CareerExtrasPanel onLife={props.onLife} state={props.state} busy={props.busy} onAction={props.onCareerAction} section={c.id}/>}</>}</div>;
}
