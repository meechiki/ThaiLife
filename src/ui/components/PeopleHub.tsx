import {datingProfile,datingPlaces} from '../../domain/familyLife.ts';
import {NpcPortrait} from './NpcPortrait.tsx';
import {SocialMediaPanel,type CreatorAction} from './SocialMediaPanel.tsx';
import {peopleVisible} from '../ageUnlocks.ts';
import { useState,useRef } from 'react';
import type { GameState, RelationshipEdge, RelationshipAction,GameCommand } from '../../domain/types.ts';
import { CategoryGrid, CategoryPage } from './CategoryGrid.tsx';
import { RelationshipsPanel } from './RelationshipsPanel.tsx';
const categories=[{id:'partner',label:'แฟน / คู่แต่งงาน',icon:'💑',relations:['PARTNER','SPOUSE']},{id:'child',label:'ลูก',icon:'👶',relations:['CHILD']},{id:'father',label:'พ่อ',icon:'👨',relations:['FATHER']},{id:'mother',label:'แม่',icon:'👩',relations:['MOTHER']},{id:'sibling',label:'พี่น้อง',icon:'👫',relations:['SIBLING']},{id:'grandchild',label:'หลาน',icon:'🧒',relations:['GRANDCHILD']},{id:'relatives',label:'เครือญาติ',icon:'👪',relations:['RELATIVE']},{id:'pet',label:'สัตว์เลี้ยง',icon:'🐾',relations:['PET']},{id:'friend',label:'เพื่อน',icon:'🤝',relations:['FRIEND']},{id:'ex',label:'แฟนเก่า / คนรักเก่า',icon:'💔',relations:['EX_PARTNER']},{id:'colleague',label:'เพื่อนร่วมงาน',icon:'💼',relations:['COLLEAGUE']},{id:'dead',label:'ผู้เสียชีวิต',icon:'🕯️',relations:[]}] as const;
export function belongsTo(r:RelationshipEdge,group:string):boolean{
 const category=categories.find(c=>c.id===group);
 return group==='dead'?!r.alive:!!category&&r.alive&&(category.relations as readonly string[]).includes(r.relation);
}
function fameSummary(state:GameState){
 const careerFame=Math.max(0,...Object.values(state.player.specialFame??{}));
 const followers=Math.max(0,...Object.values(state.player.creator??{}).filter(a=>!a.inactive).map(a=>a.followers));
 const creatorFame=100*Math.min(1,Math.pow(followers/5000000,.25));
 const fame=Math.min(100,Math.max(0,careerFame,creatorFame,state.player.employment?.specialContract?10:0));
 const tier=fame<10?'บุคคลทั่วไป':fame<25?'เริ่มเป็นที่รู้จัก':fame<45?'คนดังเฉพาะกลุ่ม':fame<65?'คนดังระดับประเทศ':fame<85?'ซูเปอร์สตาร์':'คนดังระดับสูงสุด';
 return {fame,followers,tier};
}
function CelebrityPanel({state,onJournal,onBack}:{state:GameState;onJournal?:()=>void;onBack:()=>void}){
 const {fame,followers,tier}=fameSummary(state);
 return <CategoryPage onJournal={onJournal} title="ชีวิตคนดัง" onBack={onBack}><section className="pixel-card p-4 space-y-3"><div className="flex items-center justify-between gap-2"><h2 className="font-bold" style={{color:'#b8860b'}}>★ {tier}</h2><strong>{Math.floor(fame)}%</strong></div><div role="progressbar" aria-label="ชื่อเสียง" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(fame)} className="skill-bar"><div className="skill-bar-fill" style={{width:fame+'%',background:'#eab308'}}/></div><p className="text-sm">ผู้ติดตามบัญชีที่ใหญ่ที่สุด {followers.toLocaleString('th-TH')} คน</p><p className="text-xs text-[var(--text-muted)]">ชื่อเสียงคำนวณจากผลงานอาชีพพิเศษและโซเชียลที่มีอยู่ โดยไม่สร้างบัญชีให้อัตโนมัติ</p></section></CategoryPage>;
}
export function PeopleHub({state,busy,onAction,onSocial,onCreator,onLife,onJournal}:{onJournal?:()=>void;state:GameState;busy:boolean;onLife?:(action:string,id?:string)=>void;onCreator?:(platform:string,action:CreatorAction,topic?:string)=>void;onSocial?:(action:Extract<GameCommand,{type:'SOCIAL_ACTION'}>['action'],targetId?:string)=>void;onAction:(id:string,action:RelationshipAction,amountSatang?:number)=>void}){
 const [section,setSection]=useState<string|null>(null);
 const fame=fameSummary(state).fame;
 if(section==='celebrity'&&fame>=10)return <CelebrityPanel state={state} onJournal={onJournal} onBack={()=>setSection(null)}/>;
 if(section==='social'&&peopleVisible(state,'social'))return <SocialMediaPanel onJournal={onJournal} state={state} busy={busy} onAction={onCreator} onBack={()=>setSection(null)}/>;
 if(section==='tinder'&&peopleVisible(state,'tinder'))return <DatingDeck state={state} busy={busy} onLife={onLife} onJournal={onJournal} onBack={()=>setSection('dating')} onMatches={()=>setSection('dating-matches')}/>;
 if(section==='dating-matches')return <RelationshipsPanel state={state} busy={busy} onAction={onAction} onSocial={onSocial} onLife={onLife} onJournal={onJournal} onBack={()=>setSection('tinder')} title="แมตช์ของคุณ" personIds={state.social.relationships.filter(r=>r.personId.startsWith('dating-')&&!r.personId.startsWith('dating-meet-')&&r.alive).map(r=>r.personId)}/>;
 if(section==='dating'&&peopleVisible(state,'dating'))return <CategoryPage onJournal={onJournal} title="หาคู่" onBack={()=>setSection(null)}><CategoryGrid items={[{id:'dating-places',label:'พบเจอตามสถานที่',icon:'❤️'},{id:'tinder',label:'Tinder',icon:'🔥'}].filter(x=>x.id!=='tinder'||peopleVisible(state,'tinder'))} onSelect={setSection}/></CategoryPage>;
 if(section==='dating-places'&&peopleVisible(state,'dating'))return <CategoryPage onJournal={onJournal} title="หาคู่ตามสถานที่" onBack={()=>setSection('dating')}><label>สนใจ<select value={state.player.datingPreference??'ANY'} disabled={busy} onChange={e=>onLife?.('DATING_PREF',e.target.value)}><option value="ANY">ทุกเพศ</option><option value="MALE">ผู้ชาย</option><option value="FEMALE">ผู้หญิง</option></select></label><p>เลือกสถานที่เพื่อพบคนใหม่ มีโอกาสพบหรือไม่พบคนที่สนใจ</p>{datingPlaces(state).map(p=><button key={p.id} className="pixel-btn w-full" disabled={busy||state.triggeredUniqueEvents.includes('dating-meet:'+state.simulationMonth)||state.social.relationships.some(r=>r.alive&&['PARTNER','SPOUSE'].includes(r.relation))} onClick={()=>onLife?.('DATING_MEET',p.id)}>{p.label}</button>)}<button className="pixel-btn w-full" onClick={()=>setSection('dating-contacts')}>คนที่พบ</button></CategoryPage>;
 if(section==='dating-contacts')return <RelationshipsPanel state={state} busy={busy} onAction={onAction} onSocial={onSocial} onLife={onLife} onJournal={onJournal} onBack={()=>setSection('dating-places')} title="คนที่พบ" personIds={state.social.relationships.filter(r=>r.personId.startsWith('dating-meet-')&&r.alive).map(r=>r.personId)}/>;
 if(section==='relationships')return <RelationshipsPanel onJournal={onJournal} onBack={()=>setSection(null)} state={state} busy={busy} onAction={onAction} onSocial={onSocial} onLife={onLife}/>;
 return <CategoryPage onJournal={onJournal} title="ผู้คน"><CategoryGrid items={[{id:'social',label:'โซเชียลมีเดีย',icon:'📱'},{id:'relationships',label:'ความสัมพันธ์',icon:'👥'},{id:'dating',label:'หาคู่',icon:'❤️'},...(fame>=10?[{id:'celebrity',label:'ชีวิตคนดัง',icon:'⭐'}]:[])].filter(x=>x.id==='celebrity'||peopleVisible(state,x.id))} onSelect={setSection}/></CategoryPage>;
}

function DatingDeck({state,busy,onLife,onJournal,onBack,onMatches}:{state:GameState;busy:boolean;onLife?:(action:string,id?:string)=>void;onJournal?:()=>void;onBack:()=>void;onMatches:()=>void}){
 const start=useRef<number|null>(null),[dx,setDx]=useState(0);
 const key='dating-app:'+state.simulationMonth;
 const index=state.triggeredUniqueEvents.includes(key)?-1:Array.from({length:5},(_,i)=>i).find(i=>!state.triggeredUniqueEvents.includes(key+':'+i))??-1;
 const blocked=busy||!onLife||state.simulationMonth-state.player.birthMonth<216||state.social.relationships.some(r=>r.alive&&['PARTNER','SPOUSE'].includes(r.relation));
 const profile=index<0?null:datingProfile(state,index);
 const choose=(like:boolean)=>{setDx(0);if(!blocked&&profile)onLife?.('DATING_APP',(like?'LIKE':'PASS')+'|'+index)};
 return <CategoryPage onJournal={onJournal} title="Tinder" onBack={onBack}>
 <label>สนใจ<select className="w-full" disabled={busy} value={state.player.datingPreference??'ANY'} onChange={e=>onLife?.('DATING_PREF',e.target.value)}><option value="ANY">ทุกเพศ</option><option value="MALE">ผู้ชาย</option><option value="FEMALE">ผู้หญิง</option></select></label>
 <button className="pixel-btn w-full" onClick={onMatches}>แมตช์ของคุณ</button>
 {blocked?<p>แอปหาคู่สำหรับผู้ใหญ่ที่ยังไม่มีคู่</p>:profile?<><p className="text-xs">โปรไฟล์ {index+1}/5 · ปัดซ้ายเพื่อข้าม ขวาเพื่อถูกใจ</p><section className="pixel-card p-4 space-y-3" style={{touchAction:'pan-y',transform:'translateX('+dx+'px) rotate('+dx/18+'deg)'}} onPointerDown={e=>{start.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(start.current!==null)setDx(Math.max(-90,Math.min(90,e.clientX-start.current)))}} onPointerUp={e=>{const delta=start.current===null?0:e.clientX-start.current;start.current=null;setDx(0);if(Math.abs(delta)>60)choose(delta>0)}} onPointerCancel={()=>{start.current=null;setDx(0)}}><div className="flex justify-center"><NpcPortrait person={profile} size={120}/></div><h2 className="font-bold text-lg">{profile.name} · {Math.floor(profile.ageMonths/12)} ปี</h2><p>{profile.occupation}</p><p>รูปลักษณ์ {profile.looks}%</p><progress className="w-full" max={100} value={profile.looks}/></section><div className="grid grid-cols-2 gap-3"><button className="pixel-btn" disabled={busy} onClick={()=>choose(false)}>✕ ข้าม</button><button className="pixel-btn" disabled={busy} onClick={()=>choose(true)}>♥ ถูกใจ</button></div></>:<p>ดูครบแล้ว กลับมาใหม่เดือนหน้า</p>}
 </CategoryPage>;
}
