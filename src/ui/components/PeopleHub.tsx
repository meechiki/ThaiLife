import { useState } from 'react';
import type { GameState, RelationshipEdge, RelationshipAction } from '../../domain/types.ts';
import { CategoryGrid, CategoryPage, FeaturePending } from './CategoryGrid.tsx';
import { RelationshipsPanel } from './RelationshipsPanel.tsx';
const categories=[{id:'partner',label:'แฟน / คู่แต่งงาน',icon:'💑',relations:['PARTNER','SPOUSE']},{id:'child',label:'ลูก',icon:'👶',relations:['CHILD']},{id:'father',label:'พ่อ',icon:'👨',relations:['FATHER']},{id:'mother',label:'แม่',icon:'👩',relations:['MOTHER']},{id:'sibling',label:'พี่น้อง',icon:'👫',relations:['SIBLING']},{id:'grandchild',label:'หลาน',icon:'🧒',relations:['GRANDCHILD']},{id:'pet',label:'สัตว์เลี้ยง',icon:'🐾',relations:['PET']},{id:'friend',label:'เพื่อน',icon:'🤝',relations:['FRIEND']},{id:'ex',label:'แฟนเก่า / คนรักเก่า',icon:'💔',relations:['EX_PARTNER']},{id:'colleague',label:'เพื่อนร่วมงาน',icon:'💼',relations:['COLLEAGUE']},{id:'dead',label:'ผู้เสียชีวิต',icon:'🕯️',relations:[]}] as const;
const platforms=[{id:'tiktok',label:'TikTok',icon:'♪'},{id:'facebook',label:'Facebook',icon:'f'},{id:'instagram',label:'Instagram',icon:'📷'}];
export function belongsTo(r:RelationshipEdge,group:string):boolean{
 const category=categories.find(c=>c.id===group);
 return group==='dead'?!r.alive:!!category&&r.alive&&(category.relations as readonly string[]).includes(r.relation);
}
export function PeopleHub({state,busy,onAction}:{state:GameState;busy:boolean;onAction:(id:string,action:RelationshipAction,amountSatang?:number)=>void}){
 const [section,setSection]=useState<string|null>(null);
 const [detail,setDetail]=useState<string|null>(null);
 if(section==='social'){
   const platform=platforms.find(p=>p.id===detail);
   return <CategoryPage title={platform?.label??'โซเชียลมีเดีย'} onBack={()=>detail?setDetail(null):setSection(null)}>{platform?<FeaturePending>การสร้างบัญชี โพสต์ ผู้ติดตาม และรายได้ยังไม่เปิดใช้งาน</FeaturePending>:<CategoryGrid items={platforms} onSelect={setDetail}/>}</CategoryPage>;
 }
 if(section==='relationships'){
   const c=categories.find(c=>c.id===detail);
   if(c){
     const ids=state.social.relationships.filter(r=>belongsTo(r,c.id)).map(r=>r.personId);
     return <div className="space-y-3"><button type="button" className="pixel-btn px-3" onClick={()=>setDetail(null)}>‹ ความสัมพันธ์</button><RelationshipsPanel key={c.id} state={state} busy={busy} onAction={onAction} personIds={ids} title={c.label}/></div>;
   }
   return <CategoryPage title="ความสัมพันธ์" onBack={()=>setSection(null)}><CategoryGrid items={categories.map(c=>({...c,count:state.social.relationships.filter(r=>belongsTo(r,c.id)).length}))} onSelect={setDetail}/></CategoryPage>;
 }
 return <CategoryPage title="ผู้คน"><CategoryGrid items={[{id:'social',label:'โซเชียลมีเดีย',icon:'📱'},{id:'relationships',label:'ความสัมพันธ์',icon:'👥'}]} onSelect={setSection}/></CategoryPage>;
}
