import type {GameState,RelationshipEdge} from '../../domain/types.ts';
import {familyLabel} from '../../domain/familyTree.ts';
import {NpcPortrait} from './NpcPortrait.tsx';
import {getAgeInYears} from '../../domain/time.ts';
const role=(s:GameState,r:RelationshipEdge)=>familyLabel(s,r)??({FATHER:'พ่อ',MOTHER:'แม่',SIBLING:'พี่น้อง',PARTNER:'คนรัก',SPOUSE:'คู่สมรส',CHILD:'ลูก',GRANDCHILD:'หลาน',RELATIVE:'ญาติ'} as Record<string,string>)[r.relation]??'ญาติ';
export function FamilyTreePanel({state,onProfile}:{state:GameState;onProfile:(id:string)=>void}){
 const people=state.social.relationships,parents=people.filter(p=>p.relation==='FATHER'||p.relation==='MOTHER'),partner=people.find(p=>p.alive&&['PARTNER','SPOUSE'].includes(p.relation)),siblings=people.filter(p=>p.relation==='SIBLING'),children=people.filter(p=>p.relation==='CHILD'),grandchildren=people.filter(p=>p.relation==='GRANDCHILD'),grandparents=people.filter(p=>p.relation==='RELATIVE'&&['PATERNAL_GRANDFATHER','PATERNAL_GRANDMOTHER','MATERNAL_GRANDFATHER','MATERNAL_GRANDMOTHER'].includes(p.kinship??''));
 const card=(p:RelationshipEdge)=><button type="button" key={p.personId} className="pixel-card p-2 flex-1 min-w-[7rem] max-w-full text-center" onClick={()=>onProfile(p.personId)}><NpcPortrait person={p}/><strong className="block text-sm break-words">{p.name}</strong><span className="block text-xs">{role(state,p)} · {Math.floor(p.ageMonths/12)} ปี{!p.alive?' · เสียชีวิต':''}</span></button>;
 const row=(label:string,items:RelationshipEdge[])=>items.length>0?<div className="space-y-1"><p className="text-center text-xs font-bold">{label}</p><div className="flex flex-wrap justify-center gap-2">{items.map(card)}</div></div>:null;
 return <section className="pixel-card p-3 space-y-3"><h2 className="font-bold">แผนผังครอบครัวของคุณ</h2>
 {row('ปู่ย่าตายาย',grandparents)}{grandparents.length>0&&<div className="text-center">↓</div>}
 {row('พ่อแม่',parents)}{parents.length>0&&<div className="text-center">↓</div>}
 <div className="flex items-stretch justify-center gap-2"><div className="pixel-card border-2 p-3 text-center flex-1"><strong>{state.player.identity.firstName+' '+state.player.identity.lastName}</strong><p className="text-xs">ตัวคุณ · {getAgeInYears(state.simulationMonth,state.player.birthMonth)} ปี</p></div>{partner&&<><span className="self-center">↔</span>{card(partner)}</>}</div>
 {row('พี่น้องของคุณ',siblings)}
 {children.length>0&&<div className="text-center">↓</div>}{row('ลูกของคุณ',children)}
 {grandchildren.length>0&&<div className="text-center">↓</div>}{row('หลานของคุณ',grandchildren)}
 <p className="text-xs text-[var(--text-muted)]">กดชื่อเพื่อเปิดข้อมูลของสมาชิก ไม่แสดงคะแนนความสัมพันธ์หรือแผนผังส่วนตัวของผู้อื่น</p></section>;
}
