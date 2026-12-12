import {careerVisible,jobVisible,lifeAge} from '../ageUnlocks.ts';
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
const categories=[{id:'education',label:'การศึกษา',icon:'🎓'},{id:'occupation',label:'อาชีพ',icon:'💼'},{id:'freelance',label:'งานฟรีแลนซ์',icon:'💻'},{id:'parttime',label:'อาชีพเสริม',icon:'🧰'},{id:'business',label:'ธุรกิจส่วนตัว',icon:'🏪'},{id:'history',label:'ประวัติการทำงาน',icon:'📄'}] as const;
const jobCategories=[{id:'current',label:'งานปัจจุบัน',icon:'💼'},{id:'private',label:'สมัครงาน',icon:'🏢'},{id:'government',label:'สอบราชการ',icon:'🏛️'}];
export function CareerHub(props:Props){
 const [section,setSection]=useState<string|null>(props.initialSection??null);
 const [jobSection,setJobSection]=useState<string|null>(null);
 const visible=categories.filter(c=>careerVisible(props.state,c.id));
 const c=visible.find(c=>c.id===section);
 const back=()=>{if(jobSection)setJobSection(null);else setSection(null)};
 return <div className="space-y-3">{c&&<ScheduleMeter state={props.state}/>} {!c?<CategoryPage title={lifeAge(props.state)<15?"การศึกษา":"อาชีพ"}>{!visible.length&&<p className="text-sm">ยังไม่ถึงวัยเข้าเรียน</p>}{visible.filter(x=>x.id!=='history').map(x=><button key={x.id} className="menu-row w-full border-b py-3" onClick={()=>{setJobSection(null);setSection(x.id)}}><span className="menu-icon"><PixelIcon icon={x.icon} size={36}/></span><span className="flex-1 text-left"><strong className="block">{x.label}</strong>{x.id==='education'&&props.state.player.education.currentEnrollment&&<span className="text-xs">กำลังศึกษา</span>}{x.id==='occupation'&&(props.state.player.employment||props.state.player.govService)&&<span className="text-xs">มีงานประจำ</span>}</span>›</button>)}{visible.some(x=>x.id==='history')&&<button className="pixel-btn w-full mt-3" onClick={()=>setSection('history')}>ประวัติการทำงาน ›</button>}</CategoryPage>:<><button type="button" className="pixel-btn px-3" onClick={back}>‹ {jobSection?'อาชีพ':'กลับ'}</button>{section==='education'?<><ContextPanel {...props} school={true}/><EducationPanel state={props.state} onEnroll={props.onEnroll} onLife={props.onLife}/></>:section==='occupation'?(!jobSection||!jobVisible(props.state,jobSection))?<CategoryPage title="อาชีพ"><CategoryGrid items={jobCategories.filter(x=>jobVisible(props.state,x.id))} onSelect={setJobSection}/></CategoryPage>:<><CareerPanel onLife={props.onLife} state={props.state} section={jobSection==='government'?'government':jobSection==='private'?'private':'current'} busy={props.busy} onApplyJob={props.onApplyJob} onTakeGovExam={props.onTakeGovExam} onResign={props.onResign}/>{jobSection==='current'&&<ContextPanel {...props} school={false}/ >}{jobSection==='current'&&<CareerExtrasPanel onLife={props.onLife} state={props.state} busy={props.busy} onAction={props.onCareerAction} section="manage"/>}</>:<CareerExtrasPanel onLife={props.onLife} state={props.state} busy={props.busy} onAction={props.onCareerAction} section={c.id}/>}</>}</div>;
}
