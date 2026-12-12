import { useState } from 'react';
import type { GameState, RelationshipEdge, RelationshipAction,GameCommand } from '../../domain/types.ts';
import { CategoryGrid, CategoryPage } from './CategoryGrid.tsx';
import { RelationshipsPanel } from './RelationshipsPanel.tsx';
const categories=[{id:'partner',label:'แฟน / คู่แต่งงาน',icon:'💑',relations:['PARTNER','SPOUSE']},{id:'child',label:'ลูก',icon:'👶',relations:['CHILD']},{id:'father',label:'พ่อ',icon:'👨',relations:['FATHER']},{id:'mother',label:'แม่',icon:'👩',relations:['MOTHER']},{id:'sibling',label:'พี่น้อง',icon:'👫',relations:['SIBLING']},{id:'grandchild',label:'หลาน',icon:'🧒',relations:['GRANDCHILD']},{id:'pet',label:'สัตว์เลี้ยง',icon:'🐾',relations:['PET']},{id:'friend',label:'เพื่อน',icon:'🤝',relations:['FRIEND']},{id:'ex',label:'แฟนเก่า / คนรักเก่า',icon:'💔',relations:['EX_PARTNER']},{id:'colleague',label:'เพื่อนร่วมงาน',icon:'💼',relations:['COLLEAGUE']},{id:'dead',label:'ผู้เสียชีวิต',icon:'🕯️',relations:[]}] as const;
const platforms=[{id:'tiktok',label:'TikTok',icon:'♪'},{id:'facebook',label:'Facebook',icon:'f'},{id:'instagram',label:'Instagram',icon:'📷'}];
export function belongsTo(r:RelationshipEdge,group:string):boolean{
 const category=categories.find(c=>c.id===group);
 return group==='dead'?!r.alive:!!category&&r.alive&&(category.relations as readonly string[]).includes(r.relation);
}
export function PeopleHub({state,busy,onAction,onSocial,onCreator,onLife}:{state:GameState;busy:boolean;onLife?:(action:string,id?:string)=>void;onCreator?:(platform:string,action:'CREATE'|'POST')=>void;onSocial?:(action:Extract<GameCommand,{type:'SOCIAL_ACTION'}>['action'],targetId?:string)=>void;onAction:(id:string,action:RelationshipAction,amountSatang?:number)=>void}){
 const [section,setSection]=useState<string|null>(null);
 const [detail,setDetail]=useState<string|null>(null);
 if(section==='social'){
   const platform=platforms.find(p=>p.id===detail);
   return <CategoryPage title={platform?.label??'โซเชียลมีเดีย'} onBack={()=>detail?setDetail(null):setSection(null)}>{platform?<><p>ผู้ติดตาม {state.player.creator?.[platform.id]?.followers??0} คน</p><p>โพสต์ {state.player.creator?.[platform.id]?.posts??0} ครั้ง</p><button className="pixel-btn" disabled={busy||state.simulationMonth-state.player.birthMonth<156} onClick={()=>onCreator?.(platform.id,state.player.creator?.[platform.id]?'POST':'CREATE')}>{state.player.creator?.[platform.id]?'โพสต์คอนเทนต์':'สร้างบัญชี'}</button><p className="text-xs">โซเชียลจำลองในเกม ไม่เชื่อมบัญชีจริง</p></>:<CategoryGrid items={platforms} onSelect={setDetail}/>}</CategoryPage>;
 }
 if(section==='dating')return <CategoryPage title="ทำความรู้จักคนใหม่" onBack={()=>setSection(null)}><p className="text-sm">ตั้งความสนใจเพื่อค้นหาคู่ที่เหมาะสมในเกม</p><select disabled={busy} value={state.player.datingPreference??'ANY'} onChange={e=>onLife?.('DATING_PREF',e.target.value)}><option value="ANY">ทุกเพศ</option><option value="MALE">ผู้ชาย</option><option value="FEMALE">ผู้หญิง</option></select><button className="pixel-btn w-full" disabled={busy||state.simulationMonth-state.player.birthMonth<216||state.social.relationships.some(r=>r.alive&&['PARTNER','SPOUSE'].includes(r.relation))} onClick={()=>onLife?.('DATING_APP')}>ค้นหาแมตช์</button><p className="text-xs">แมตช์แล้วไปที่ความสัมพันธ์เพื่อทำความรู้จัก ไม่เชื่อมแอปจริง</p></CategoryPage>;
 if(section==='relationships')return <div className="space-y-3"><button type="button" className="pixel-btn px-3" onClick={()=>setSection(null)}>‹ ผู้คน</button><RelationshipsPanel state={state} busy={busy} onAction={onAction} onSocial={onSocial} onLife={onLife}/></div>;
 return <CategoryPage title="ผู้คน"><CategoryGrid items={[{id:'social',label:'โซเชียลมีเดีย',icon:'📱'},{id:'relationships',label:'ความสัมพันธ์',icon:'👥'},...(state.simulationMonth-state.player.birthMonth>=180?[{id:'dating',label:'หาคู่',icon:'❤️'}]:[])]} onSelect={setSection}/></CategoryPage>;
}
