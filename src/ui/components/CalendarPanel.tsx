import {useState} from 'react';
import type {GameState} from '../../domain/types.ts';
import {calendarEntries,firstWeekday,monthDays} from '../../domain/dailyCalendar.ts';
import {formatThaiDate} from '../../domain/time.ts';
export function CalendarPanel({state}:{state:GameState}){
 const [offset,setOffset]=useState(0),[selected,setSelected]=useState<number|null>(null);
 const month=state.simulationMonth+offset,events=calendarEntries(state,month),start=firstWeekday(month),days=monthDays(month);
 return <section className="space-y-3">
 <div className="flex items-center justify-between gap-2"><button className="pixel-btn" disabled={month<=0||offset<=-12} onClick={()=>{setOffset(v=>v-1);setSelected(null)}} aria-label="เดือนก่อน">‹</button><strong>{formatThaiDate(month)}</strong><button className="pixel-btn" disabled={offset>=12} onClick={()=>{setOffset(v=>v+1);setSelected(null)}} aria-label="เดือนถัดไป">›</button></div>
 <button className="pixel-btn w-full" onClick={()=>{setOffset(0);setSelected(null)}}>กลับเดือนปัจจุบัน</button>
 <div className="grid grid-cols-7 gap-1 text-center text-xs">{['อา','จ','อ','พ','พฤ','ศ','ส'].map(d=><span key={d} className="font-bold">{d}</span>)}{Array.from({length:start},(_,i)=><span key={'blank'+i}/>)}{Array.from({length:days},(_,i)=>i+1).map(d=><button key={d} type="button" aria-label={'วันที่ '+d+(events.some(e=>e.day===d)?' มีเหตุการณ์':'')} aria-pressed={selected===d} className="border rounded min-w-0 min-h-10 py-1" style={{background:selected===d?'var(--bg-surface-alt)':undefined}} onClick={()=>setSelected(d)}>{d}{events.some(e=>e.day===d)&&<span className="block text-[var(--accent-green)]">•</span>}</button>)}</div>
 <div className="pixel-card p-3 space-y-2"><h3 className="font-bold">{selected?'เหตุการณ์วันที่ '+selected:'เหตุการณ์เดือนนี้'}</h3>{events.filter(e=>!selected||e.day===selected).map(e=><p className="text-sm" key={e.id}>{e.day} · {e.label}</p>)}{!events.some(e=>!selected||e.day===selected)&&<p className="text-sm">ไม่มีกิจกรรมตามปฏิทิน</p>}</div>
 <p className="text-xs text-[var(--text-muted)]">ปฏิทินแสดงวันจริงตามเดือนและปีของเกม แต่ Engine ยังเดินเวลาเป็นเดือน วันเกิดและลอยกระทงที่มีป้ายจำลองไม่ใช่วันที่ทางการ</p>
 </section>;
}
