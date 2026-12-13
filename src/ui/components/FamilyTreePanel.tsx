import {useState} from 'react';
import type {GameState,RelationshipEdge} from '../../domain/types.ts';
import {familyLabel} from '../../domain/familyTree.ts';
import {NpcPortrait} from './NpcPortrait.tsx';
import {getAgeInYears} from '../../domain/time.ts';
const family=(r:RelationshipEdge)=>['FATHER','MOTHER','SIBLING','RELATIVE','PARTNER','SPOUSE','CHILD','GRANDCHILD'].includes(r.relation);
const role=(s:GameState,r:RelationshipEdge)=>familyLabel(s,r)??({FATHER:'พ่อ',MOTHER:'แม่',SIBLING:'พี่น้อง',RELATIVE:'ญาติ',PARTNER:'คนรัก',SPOUSE:'คู่สมรส',CHILD:'ลูก',GRANDCHILD:'หลาน'} as Record<string,string>)[r.relation]??'ญาติ';
export function FamilyTreePanel({state,onProfile}:{state:GameState;onProfile:(id:string)=>void}){
 const [focus,setFocus]=useState(state.playerId),people=state.social.relationships.filter(family);
 const r=people.find(p=>p.personId===focus),isPlayer=!r;
 const parentIds=isPlayer?people.filter(p=>p.relation==='FATHER'||p.relation==='MOTHER').map(p=>p.personId):r.familyParentIds??[];
 const parents=people.filter(p=>parentIds.includes(p.personId));
 const partner=isPlayer?people.find(p=>p.alive&&p.relation==='SPOUSE'):people.find(p=>p.personId===r.familyPartnerId);
 const siblings=people.filter(p=>p.personId!==focus&&(isPlayer?p.relation==='SIBLING':p.familyParentIds?.some(id=>parentIds.includes(id))));
 const children=people.filter(p=>isPlayer?p.relation==='CHILD':p.familyParentIds?.includes(focus)||p.parentId===focus);
 const playerChild=!isPlayer&&(r.relation==='FATHER'||r.relation==='MOTHER');
 const card=(p:RelationshipEdge)=><button type="button" key={p.personId} className="pixel-card p-2 flex-1 min-w-[7rem] max-w-full text-center" onClick={()=>setFocus(p.personId)}><NpcPortrait person={p}/><strong className="block text-sm break-words">{p.name}</strong><span className="block text-xs">{role(state,p)} · {Math.floor(p.ageMonths/12)} ปี{!p.alive?' · เสียชีวิต':''}</span></button>;
 const row=(label:string,items:RelationshipEdge[])=>items.length>0?<div className="space-y-1"><p className="text-center text-xs font-bold">{label}</p><div className="flex flex-wrap justify-center gap-2">{items.map(card)}</div></div>:null;
 return <details className="pixel-card p-3 space-y-3"><summary className="font-bold cursor-pointer">แผนผังครอบครัว</summary>
 <div className="flex gap-2"><button className="pixel-btn" onClick={()=>setFocus(state.playerId)}>กลับมาที่ตัวคุณ</button><select className="min-w-0 flex-1" aria-label="เลือกสมาชิกในแผนผัง" value={r?.personId??state.playerId} onChange={e=>setFocus(e.target.value)}><option value={state.playerId}>ตัวคุณ</option>{people.map(p=><option key={p.personId} value={p.personId}>{role(state,p)} · {p.name}</option>)}</select></div>
 {row('พ่อแม่ / ผู้ให้กำเนิดตามข้อมูลในเซฟ',parents)}{parents.length>0&&<div className="text-center">↓</div>}
 <div className="flex items-stretch justify-center gap-2"><div className="pixel-card border-2 p-3 text-center flex-1"><strong>{r?.name??state.player.identity.firstName+' '+state.player.identity.lastName}</strong><p className="text-xs">{r?role(state,r):'ตัวคุณ'} · {r?Math.floor(r.ageMonths/12):getAgeInYears(state.simulationMonth,state.player.birthMonth)} ปี</p>{r&&<button className="pixel-btn mt-1" onClick={()=>onProfile(r.personId)}>เปิดประวัติ</button>}</div>{partner&&<><span className="self-center">↔</span>{card(partner)}</>}</div>
 {row('พี่น้องที่เชื่อมโยง',siblings)}
 {(children.length>0||playerChild)&&<div className="text-center">↓</div>}{row('ลูก',children)}{playerChild&&<button className="pixel-btn w-full" onClick={()=>setFocus(state.playerId)}>ลูก: ตัวคุณ</button>}
 <p className="text-xs text-[var(--text-muted)]">กดชื่อเพื่อเลื่อนจุดศูนย์กลางไปที่สมาชิกคนนั้น ข้อมูลมาจากสายสัมพันธ์จริงในเซฟ</p></details>;
}
