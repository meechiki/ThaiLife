import {useEffect,useRef} from 'react';
import type {GameState,CoreStatKey} from '../../domain/types.ts';
import {coreStats,bmi,bmiLabel,statDetails,ageMonths} from '../../domain/coreStats.ts';
import {getEffectiveStat} from '../../domain/invariants.ts';
const labels={appearance:'รูปลักษณ์',health:'สุขภาพ',intelligence:'ความฉลาด',happiness:'ความสุข'};
export function CoreStatPopup({state,stat,onClose,onActivity}:{state:GameState;stat:CoreStatKey;onClose:()=>void;onActivity:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current;if(d&&!d.open)d.showModal();return()=>{if(d?.open)d.close()}},[]);
 const c=coreStats(state),age=ageMonths(state);
 return <dialog ref={ref} className="decision-popup" onCancel={e=>{e.preventDefault();onClose()}}><div className="decision-inner"><div className="flex justify-between"><h2>{labels[stat]}</h2><button type="button" className="pixel-btn px-3" onClick={onClose}>×</button></div>
 <div className="skill-bar"><div className="skill-bar-fill" style={{width:getEffectiveStat(state,stat)+'%'}}/></div>
 {stat==='health'&&<><div className="grid grid-cols-2 gap-2 text-sm"><p>ส่วนสูง {c.heightCm.toFixed(1)} ซม.</p><p>น้ำหนัก {c.weightKg.toFixed(1)} กก.</p>{age>=24&&<p>BMI {bmi(c).toFixed(1)}</p>}<p>{bmiLabel(state)}</p>{age>=240&&<><p>ไขมัน {c.fatPercent.toFixed(1)}%</p><p>กล้ามเนื้อ {(c.muscleKg??c.weightKg*.32).toFixed(1)} กก.</p></>}</div><h3 className="font-bold text-sm">โรคและอาการที่ตรวจพบ</h3>{state.player.health.conditions.length?state.player.health.conditions.map(x=><p key={x.id} className="text-sm">{x.name} · {x.chronic?'ดูแลต่อเนื่อง':x.remainingMonths+' เดือน'}</p>):<p className="text-sm">ไม่มีอาการที่บันทึกไว้</p>}</>}
 {statDetails(state,stat).map(d=><div key={d.label}><p className="text-sm font-semibold">{d.label}</p><div className="skill-bar"><div className="skill-bar-fill" style={{width:d.value+'%'}}/></div><p className="text-xs text-[var(--text-muted)]">{d.hint}</p></div>)}
 {stat==='appearance'&&c.cosmeticAdjustment!==0&&<p className="text-xs">มีการปรับลักษณะภายนอกโดยไม่เปลี่ยนค่าพันธุกรรม</p>}
 {stat==='health'&&<><h3 className="font-bold text-sm">กิจกรรมประจำ</h3>{Object.values(state.player.routines??{}).length?Object.values(state.player.routines??{}).map(r=><p key={r.activityId} className="text-xs">{r.activityId.replace('act.','')} · {r.days} วัน/สัปดาห์</p>):<p className="text-xs">ยังไม่มีกิจกรรมประจำ</p>}</>}
 <button className="pixel-btn" type="button" onClick={onActivity}>ไปหน้ากิจกรรม</button></div></dialog>;
}
