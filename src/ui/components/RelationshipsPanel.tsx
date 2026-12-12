import { useState } from 'react';
import { formatThb, thbToSatang } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { GameState, RelationshipAction, RelationshipEdge } from '../../domain/types.ts';
interface Props {state:GameState;busy:boolean;personIds?:readonly string[];title?:string;onAction:(personId:string,action:RelationshipAction,amountSatang?:number)=>void}
const labels:Record<RelationshipAction,string>={TALK:'พูดคุย',ADVICE:'ปรึกษา',OUTING:'ชวนไปเที่ยว',ASK_MONEY:'ขอเงิน',HELP:'ช่วยเหลือ',PLAY:'เล่นด้วย',FEED:'ให้อาหาร',VET:'พาไปหาสัตวแพทย์',APOLOGIZE:'ขอโทษ'};
export function RelationshipsPanel({state,busy,onAction,personIds,title='ความสัมพันธ์'}:Props){
 const [selected,setSelected]=useState<string|null>(null);
 const [amount,setAmount]=useState('100');
 const age=getAgeInYears(state.simulationMonth,state.player.birthMonth);
 const people=state.social.relationships.filter(r=>!personIds||personIds.includes(r.personId));
 const label=(r:RelationshipEdge)=>r.relation==='FATHER'?'พ่อ':r.relation==='MOTHER'?'แม่':r.relation==='PET'?r.species==='DOG'?'สุนัข':'แมว':r.relation==='SIBLING'?(Math.floor(r.ageMonths/12)>age?'พี่':'น้อง')+(r.gender==='MALE'?'ชาย':'สาว'):r.relation==='FRIEND'?'เพื่อน':r.relation==='PARTNER'?'คนรัก':r.relation==='SPOUSE'?'คู่สมรส':r.relation==='CHILD'?'ลูก':r.relation==='GRANDCHILD'?'หลาน':r.relation==='EX_PARTNER'?'คนรักเก่า':r.relation==='COLLEAGUE'?'เพื่อนร่วมงาน':'คนรู้จัก';
 const person=people.find(r=>r.personId===selected);
 const parent=person?.relation==='FATHER'||person?.relation==='MOTHER';
 const actions:RelationshipAction[]=person?.relation==='PET'?['PLAY','FEED','VET']:['TALK','ADVICE','OUTING','HELP','APOLOGIZE',...(parent&&age>=6?['ASK_MONEY' as const]:[])];
 const blocked=busy||state.phase!=='ACTIVE'||!person?.alive;
 return <section className="pixel-card p-4 space-y-3">
 {person?<><button className="pixel-btn px-3" onClick={()=>setSelected(null)}>‹ กลับ</button><h2 className="text-lg font-bold">{person.name}</h2><p className="text-sm">{label(person)} · {Math.floor(person.ageMonths/12)} ปี · {person.alive?'ความสัมพันธ์ '+person.affinity+'%':'เสียชีวิตแล้ว'}</p>{person.occupation&&<p className="text-sm">{person.occupation} · รายได้ {formatThb(person.monthlyIncomeSatang??0)}/เดือน</p>}{person.health!==undefined&&<p className="text-sm">สุขภาพ {person.health}%</p>}
 {person.alive&&<div className="space-y-2">{actions.map(a=><div key={a} className="flex gap-2">{a==='ASK_MONEY'&&<input type="number" min="1" max="10000" value={amount} onChange={e=>setAmount(e.target.value)} className="border p-2 w-24" aria-label="จำนวนเงินที่ขอ"/>}<button disabled={blocked||(a==='ASK_MONEY'&&(!Number.isFinite(Number(amount))||Number(amount)<1||Number(amount)>10000))} className="pixel-btn flex-1 text-left px-3" onClick={()=>onAction(person.personId,a,a==='ASK_MONEY'?thbToSatang(Number(amount)):undefined)}>{labels[a]}</button></div>)}</div>}<h3 className="font-bold">ความทรงจำ</h3><p className="text-sm">{person.memories.slice(0,5).join(' · ')||'ยังไม่มีความทรงจำ'}</p></>:<><h2 className="text-lg font-bold">{title}</h2>{!personIds&&state.social.household&&<p className="text-sm">เงินครอบครัว {formatThb(state.social.household.cashSatang)} · รายได้ {formatThb(state.social.household.monthlyIncomeSatang)}/เดือน</p>}{people.length===0&&<p className="text-sm text-[var(--text-muted)]">ยังไม่มีรายชื่อในหมวดนี้</p>}{people.map(r=><button key={r.personId} type="button" className="menu-row border-b border-[var(--border-soft)]" onClick={()=>setSelected(r.personId)}><span className="menu-icon">{r.relation==='PET'?r.species==='DOG'?'🐕':'🐈':'▣'}</span><span className="flex-1"><strong>{r.name}</strong><span className="block text-sm">{label(r)} · {Math.floor(r.ageMonths/12)} ปี</span></span><span>{r.alive?r.affinity+'%':'เสียชีวิต'}</span><span>›</span></button>)}</>}
 </section>;
}
