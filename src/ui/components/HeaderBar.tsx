import {fameSummary} from '../../domain/fame.ts';
import { getProvinceById } from '../../content/provinces.ts';
import { EDUCATION_PROGRAMS } from '../../content/education.ts';
import { PRIVATE_CAREERS } from '../../content/careers.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { GameState,CoreStatKey } from '../../domain/types.ts';
import { PixelSprite } from './PixelSprite.tsx';

interface HeaderBarProps {state:GameState;saveStatus:string;onOpenSettings:()=>void;onStat?:(key:CoreStatKey)=>void;}
export function HeaderBar({state,saveStatus,onOpenSettings,onStat}:HeaderBarProps){
 const p=state.player;
 const {fame}=fameSummary(state);
 const age=getAgeInYears(state.simulationMonth,p.birthMonth);
 const province=getProvinceById(p.identity.currentProvinceId);
 const program=EDUCATION_PROGRAMS.find(e=>e.id===p.education.currentEnrollment?.programId);
 const job=PRIVATE_CAREERS.find(c=>c.id===p.employment?.careerId);
 const status=p.govService?p.govService.rankName+' · '+p.govService.positionTitle:p.employment?(job?.levels[p.employment.levelIndex]?.title??'พนักงาน')+(program?' / กำลังศึกษา':''):program?program.nameTh:age<3?'วัยทารก':age<18?'ยังไม่ได้เข้าเรียน':'ยังไม่ได้ทำงาน';
 const prefix=age<15?(p.identity.gender==='MALE'?'เด็กชาย':p.identity.gender==='FEMALE'?'เด็กหญิง':''):(p.identity.gender==='MALE'?'นาย':p.identity.gender==='FEMALE'?'นางสาว':'');
 const money=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(state.finance.cashSatang/100);
 return <header className="game-header life-header">
 <div className="life-identity" style={{display:'grid',gridTemplateColumns:'minmax(84px, 30%) minmax(0, 1fr) auto',alignItems:'center',gap:10}}>
  <div style={{width:'100%',aspectRatio:'1 / 1',overflow:'hidden',borderRadius:10,background:'#172039',display:'flex',alignItems:'center',justifyContent:'center'}}><PixelSprite state={state} size={128} full={false}/></div>
  <div className="life-person" style={{minWidth:0,display:'flex',flexDirection:'column',gap:3}}><h1 style={{whiteSpace:'normal',overflowWrap:'anywhere'}}>{prefix} {p.identity.firstName} {p.identity.lastName}</h1><p>{age} ปี{(state.simulationMonth-p.birthMonth)%12>0?' '+((state.simulationMonth-p.birthMonth)%12)+' เดือน':''}</p><p style={{whiteSpace:'normal'}}>อาศัยอยู่ที่ {province.nameTh}</p><p style={{whiteSpace:'normal'}}>อาชีพ : {status}</p><strong style={{color:'#ffda85',fontSize:'clamp(16px, 5vw, 25px)',overflowWrap:'anywhere'}}>฿{money}</strong></div>
  <button type="button" onClick={onOpenSettings} title={'ตั้งค่า · '+saveStatus} aria-label="ตั้งค่าและจัดการเซฟ" style={{background:'transparent',border:0,color:'#fff3df',fontSize:22,minWidth:32,minHeight:44}}>⚙</button>
 </div>
 <div className="life-stats">
  <Meter onClick={()=>onStat?.('happiness')} kind="happy" label="ความสุข" value={getEffectiveStat(state,'happiness')}/>
  <Meter onClick={()=>onStat?.('intelligence')} kind="brain" label="ความฉลาด" value={getEffectiveStat(state,'intelligence')}/>
  <Meter onClick={()=>onStat?.('health')} kind="health" label="สุขภาพ" value={getEffectiveStat(state,'health')}/>
  <Meter onClick={()=>onStat?.('appearance')} kind="looks" label="รูปลักษณ์" value={getEffectiveStat(state,'appearance')}/>
 {fame>=10&&<div style={{gridColumn:'1 / -1',minWidth:0,display:'flex',alignItems:'center',gap:8,borderTop:'1px solid #d9c9a8',paddingTop:8}}><span aria-hidden="true" style={{color:'#b8860b',fontSize:22}}>★</span><span style={{fontWeight:700,color:'#8a641c',fontSize:12}}>ชื่อเสียง</span><div role="progressbar" aria-label="ชื่อเสียง" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(fame)} style={{flex:1,minWidth:0,height:10,borderRadius:8,background:'#e5d8b6',overflow:'hidden'}}><div style={{height:'100%',width:fame+'%',background:'#eab308',borderRadius:8}}/></div><span className="cozy-stat-number">{Math.floor(fame)}%</span></div>}
 </div></header>;
}
function Meter({kind,label,value,onClick}:{kind:'happy'|'brain'|'health'|'looks';label:string;value:number;onClick:()=>void}){
 return <button type="button" className="life-stat stat-button" data-kind={kind} title={label} aria-label={"รายละเอียด"+label} onClick={onClick}>
 <svg viewBox="0 0 16 16" className="life-stat-icon" aria-hidden="true" shapeRendering="crispEdges">
 {kind==='happy'&&<><path fill="#f4cf72" d="M4 1h8v2h2v3h1v5h-2v3H3v-2H1V5h2V3h1Z"/><path fill="#514136" d="M4 5h2v2H4z M10 5h2v2h-2z M4 9h2v2h4V9h2v3H4z"/></>}
 {kind==='brain'&&<><path fill="#e99a91" d="M4 2h4v1h4v2h3v6h-3v2H9v2H6v-3H3v-2H1V5h3Z"/><path fill="#ac625e" d="M7 3h1v9H7z M3 6h3v1H3z M10 5h3v1h-3z M9 9h4v1H9z"/></>}
 {kind==='health'&&<><path fill="#ce6c64" d="M2 2h4v2h4V2h4v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2Z"/><path fill="#fff3df" d="M1 8h4V6h2v4h2V7h2v1h4v1h-5v3H8V8H6v1H1z"/></>}
 {kind==='looks'&&<><path fill="#e6bd94" d="M3 2h10v2h2v8h-3v3H4v-3H1V4h2Z"/><path fill="#514136" d="M3 1h10v2h2v4h-3V4H4v3H1V3h2z M4 8h2v2H4z M10 8h2v2h-2z M6 12h4v1H6z"/></>}
 </svg>
 <div className="life-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0,Math.min(100,value))}><div style={{width:Math.max(0,Math.min(100,value))+'%'}}/></div>
 <span className="cozy-stat-number">{Math.round(value)}%</span></button>;
}
