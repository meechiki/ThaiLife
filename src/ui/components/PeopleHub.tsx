import {SocialMediaPanel,type CreatorAction} from './SocialMediaPanel.tsx';
import {peopleVisible} from '../ageUnlocks.ts';
import { useState } from 'react';
import type { GameState, RelationshipEdge, RelationshipAction,GameCommand } from '../../domain/types.ts';
import { CategoryGrid, CategoryPage } from './CategoryGrid.tsx';
import { RelationshipsPanel } from './RelationshipsPanel.tsx';
const categories=[{id:'partner',label:'แฟน / คู่แต่งงาน',icon:'💑',relations:['PARTNER','SPOUSE']},{id:'child',label:'ลูก',icon:'👶',relations:['CHILD']},{id:'father',label:'พ่อ',icon:'👨',relations:['FATHER']},{id:'mother',label:'แม่',icon:'👩',relations:['MOTHER']},{id:'sibling',label:'พี่น้อง',icon:'👫',relations:['SIBLING']},{id:'grandchild',label:'หลาน',icon:'🧒',relations:['GRANDCHILD']},{id:'relatives',label:'เครือญาติ',icon:'👪',relations:['RELATIVE']},{id:'pet',label:'สัตว์เลี้ยง',icon:'🐾',relations:['PET']},{id:'friend',label:'เพื่อน',icon:'🤝',relations:['FRIEND']},{id:'ex',label:'แฟนเก่า / คนรักเก่า',icon:'💔',relations:['EX_PARTNER']},{id:'colleague',label:'เพื่อนร่วมงาน',icon:'💼',relations:['COLLEAGUE']},{id:'dead',label:'ผู้เสียชีวิต',icon:'🕯️',relations:[]}] as const;
export function belongsTo(r:RelationshipEdge,group:string):boolean{
 const category=categories.find(c=>c.id===group);
 return group==='dead'?!r.alive:!!category&&r.alive&&(category.relations as readonly string[]).includes(r.relation);
}
export function PeopleHub({state,busy,onAction,onSocial,onCreator,onLife,onJournal}:{onJournal?:()=>void;state:GameState;busy:boolean;onLife?:(action:string,id?:string)=>void;onCreator?:(platform:string,action:CreatorAction,topic?:string)=>void;onSocial?:(action:Extract<GameCommand,{type:'SOCIAL_ACTION'}>['action'],targetId?:string)=>void;onAction:(id:string,action:RelationshipAction,amountSatang?:number)=>void}){
 const [section,setSection]=useState<string|null>(null);
 if(section==='social'&&peopleVisible(state,'social'))return <SocialMediaPanel onJournal={onJournal} state={state} busy={busy} onAction={onCreator} onBack={()=>setSection(null)}/>;
 if(section==='dating'&&peopleVisible(state,'dating'))return <CategoryPage onJournal={onJournal} title="ทำความรู้จักคนใหม่" onBack={()=>setSection(null)}><p className="text-sm">ตั้งความสนใจเพื่อค้นหาคู่ที่เหมาะสมในเกม</p><select disabled={busy} value={state.player.datingPreference??'ANY'} onChange={e=>onLife?.('DATING_PREF',e.target.value)}><option value="ANY">ทุกเพศ</option><option value="MALE">ผู้ชาย</option><option value="FEMALE">ผู้หญิง</option></select><button className="pixel-btn w-full" disabled={busy||state.simulationMonth-state.player.birthMonth<216||state.social.relationships.some(r=>r.alive&&['PARTNER','SPOUSE'].includes(r.relation))} onClick={()=>onLife?.('DATING_APP')}>ค้นหาแมตช์</button><p className="text-xs">แมตช์แล้วไปที่การศึกษา / อาชีพ › คนรู้จัก เพื่อทำความรู้จักและชวนคบ ไม่เชื่อมแอปจริง</p></CategoryPage>;
 if(section==='relationships')return <RelationshipsPanel onJournal={onJournal} onBack={()=>setSection(null)} state={state} busy={busy} onAction={onAction} onSocial={onSocial} onLife={onLife}/>;
 return <CategoryPage onJournal={onJournal} title="ผู้คน"><CategoryGrid items={[{id:'social',label:'โซเชียลมีเดีย',icon:'📱'},{id:'relationships',label:'ความสัมพันธ์',icon:'👥'},{id:'dating',label:'หาคู่',icon:'❤️'}].filter(x=>peopleVisible(state,x.id))} onSelect={setSection}/></CategoryPage>;
}
