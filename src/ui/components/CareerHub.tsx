import { useState } from 'react';
import type { GameState } from '../../domain/types.ts';
import { CategoryGrid, CategoryPage, FeaturePending } from './CategoryGrid.tsx';
import { CareerPanel } from './CareerPanel.tsx';
import { EducationPanel } from './EducationPanel.tsx';
import { ActivitiesPanel } from './ActivitiesPanel.tsx';
interface Props {state:GameState;busy:boolean;initialSection?:string;onEnroll:(id:string,loan:boolean,funding?:'FAMILY'|'SELF'|'SCHOLARSHIP')=>void;onApplyJob:(id:string)=>void;onTakeGovExam:(id:string)=>void;onResign:()=>void;onApplyActivity:(id:string)=>void;}
const categories=[{id:'education',label:'การศึกษา',icon:'🎓'},{id:'current',label:'งานปัจจุบัน',icon:'💼'},{id:'private',label:'สมัครงานเอกชน',icon:'🏢'},{id:'government',label:'สอบราชการ',icon:'🏛️'},{id:'work',label:'งานเสริม',icon:'🧰'},{id:'business',label:'ธุรกิจส่วนตัว',icon:'🏪'}] as const;
export function CareerHub(props:Props){
 const [section,setSection]=useState<string|null>(props.initialSection??null);
 const c=categories.find(c=>c.id===section);
 if(!c)return <CategoryPage title="อาชีพ"><CategoryGrid items={categories} onSelect={setSection}/></CategoryPage>;
 return <div className="space-y-3"><button type="button" className="pixel-btn px-3" onClick={()=>setSection(null)}>‹ อาชีพ</button>{section==='education'?<EducationPanel state={props.state} onEnroll={props.onEnroll}/>:section==='work'?<ActivitiesPanel state={props.state} busy={props.busy} initialGroup="WORK" onApplyActivity={props.onApplyActivity}/>:section==='business'?<CategoryPage title={c.label}><FeaturePending>การเปิดกิจการ บริหารร้าน และรายได้จากธุรกิจยังไม่เปิดใช้งาน</FeaturePending></CategoryPage>:<CareerPanel state={props.state} section={section==='government'?'government':section==='private'?'private':'current'} busy={props.busy} onApplyJob={props.onApplyJob} onTakeGovExam={props.onTakeGovExam} onResign={props.onResign}/>}</div>;
}
