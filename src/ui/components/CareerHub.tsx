import { useState } from 'react';
import type { GameState,CareerAction } from '../../domain/types.ts';
import { CategoryGrid,CategoryPage } from './CategoryGrid.tsx';
import { CareerPanel } from './CareerPanel.tsx';
import { EducationPanel } from './EducationPanel.tsx';
import { ScheduleMeter,CareerExtrasPanel } from './CareerExtrasPanel.tsx';
interface Props {state:GameState;busy:boolean;initialSection?:string;onEnroll:(id:string,loan:boolean,funding?:'FAMILY'|'SELF'|'SCHOLARSHIP')=>void;onApplyJob:(id:string)=>void;onTakeGovExam:(id:string)=>void;onResign:()=>void;onCareerAction:(action:CareerAction,id?:string)=>void;}
const categories=[{id:'education',label:'การศึกษา',icon:'🎓'},{id:'freelance',label:'งานฟรีแลนซ์',icon:'💻'},{id:'occupation',label:'อาชีพ',icon:'💼'},{id:'parttime',label:'อาชีพเสริม',icon:'🧰'},{id:'business',label:'ธุรกิจส่วนตัว',icon:'🏪'},{id:'internship',label:'ฝึกงาน',icon:'📝'},{id:'history',label:'ประวัติการทำงาน',icon:'📄'}] as const;
const jobCategories=[{id:'current',label:'งานปัจจุบัน',icon:'💼'},{id:'private',label:'สมัครงาน',icon:'🏢'},{id:'government',label:'สอบราชการ',icon:'🏛️'}];
export function CareerHub(props:Props){
 const [section,setSection]=useState<string|null>(props.initialSection??null);
 const [jobSection,setJobSection]=useState<string|null>(null);
 const c=categories.find(c=>c.id===section);
 const back=()=>{if(jobSection)setJobSection(null);else setSection(null)};
 return <div className="space-y-3"><ScheduleMeter state={props.state}/>{!c?<CategoryPage title="อาชีพ"><CategoryGrid items={categories} onSelect={setSection}/></CategoryPage>:<><button type="button" className="pixel-btn px-3" onClick={back}>‹ {jobSection?'อาชีพ':'กลับ'}</button>{section==='education'?<EducationPanel state={props.state} onEnroll={props.onEnroll}/>:section==='occupation'?!jobSection?<CategoryPage title="อาชีพ"><CategoryGrid items={jobCategories} onSelect={setJobSection}/></CategoryPage>:<><CareerPanel state={props.state} section={jobSection==='government'?'government':jobSection==='private'?'private':'current'} busy={props.busy} onApplyJob={props.onApplyJob} onTakeGovExam={props.onTakeGovExam} onResign={props.onResign}/>{jobSection==='current'&&<CareerExtrasPanel state={props.state} busy={props.busy} onAction={props.onCareerAction} section="manage"/>}</>:<CareerExtrasPanel state={props.state} busy={props.busy} onAction={props.onCareerAction} section={c.id}/>}</>}</div>;
}
