import {ROUTES,requiresAdmission,validOffer,routeOpen,canTransferSchool,universityPortfolio} from '../../domain/academic.ts';
import { canTransferPrep } from '../../simulation/educationStage.ts';
import { householdCanFund } from '../../domain/family.ts';
import { useState } from 'react';
import { EDUCATION_PROGRAMS, hasEquivalentDegree, alreadyCompletedProgram,universityType, isUniversityLevel, selectableUniversity, educationTermTuition, usesTermTuition, type UniversityType } from '../../content/education.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

const levels=[{id:'BACHELOR',label:'ปริญญาตรี'},{id:'MASTER',label:'ปริญญาโท'},{id:'DOCTORATE',label:'ปริญญาเอก'}] as const;
const types=[{id:'PUBLIC',label:'มหาวิทยาลัยรัฐ',detail:'ประมาณ 19,xxx บาท/เทอม · คัดเลือกจากความฉลาด ผลการเรียน และ Portfolio'},{id:'PRIVATE',label:'มหาวิทยาลัยเอกชน',detail:'30,000–40,000 บาท/เทอม · มีวุฒิและเงินค่าเรียนก็สมัครได้ ไม่ต้องยื่นพอร์ต'},{id:'INTERNATIONAL',label:'มหาวิทยาลัยนานาชาติ',detail:'เริ่ม 300,000 บาท/เทอม · ฝึกภาษาอังกฤษระหว่างเรียนและได้โบนัสสมัครงานหลังจบ'}] as const;
interface EducationPanelProps {
  state: GameState;
  onLife?:(action:string,id?:string)=>void;
  onEnroll: (programId: string, useStudentLoan: boolean, fundingSource?: 'FAMILY'|'SELF'|'SCHOLARSHIP') => void;
}

export function EducationPanel({ state, onEnroll,onLife }: EducationPanelProps) {
  const [useLoan, setUseLoan] = useState(false);
  const [level,setLevel]=useState<typeof levels[number]['id']|null>(null);
  const [kind,setKind]=useState<UniversityType|null>(null);
  const [funding,setFunding]=useState<'FAMILY'|'SELF'|'SCHOLARSHIP'>(getAgeInYears(state.simulationMonth,state.player.birthMonth)>=18?'SELF':'FAMILY');
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const intel = getEffectiveStat(state, 'intelligence');
  const current = state.player.education.currentEnrollment;

  const availablePrograms=EDUCATION_PROGRAMS.filter(p=>ageYears>=p.minAgeYears&&ageYears<=p.maxAgeYears&&p.requiredDegreeIds.every(r=>hasEquivalentDegree(state.player.education.completedDegreeIds,r))&&!alreadyCompletedProgram(state.player.education.completedDegreeIds,p)&&p.id!==current?.programId&&(!current||canTransferPrep(state,p)||canTransferSchool(state,p)));
  const flexible=availablePrograms.filter(p=>['edu.bachelor_open','edu.bachelor_weekend'].includes(p.id));
  const universities=availablePrograms.filter(selectableUniversity);
  const shownPrograms=level?(kind?universities.filter(p=>p.level===level&&universityType(p)===kind):level==='BACHELOR'?flexible:[]):availablePrograms.filter(p=>!isUniversityLevel(p));
  const canLoan=availablePrograms.some(p=>p.allowsStudentLoan);
  const loan=canLoan&&useLoan;
  const payer=ageYears<15?'FAMILY':funding;
  return (
    <div className="space-y-3">
      {!current&&<section className="pixel-card p-3 space-y-1"><h2 className="font-bold">การศึกษา</h2><p className="text-sm">ไม่ได้กำลังศึกษา</p>{state.player.education.completedDegreeIds.length>0&&<details><summary>วุฒิและประวัติการศึกษา</summary>{state.player.education.completedDegreeIds.map(id=><p key={id} className="text-sm">{EDUCATION_PROGRAMS.find(p=>p.id===id)?.nameTh??id}</p>)}</details>}</section>}
      {/* Available Programs */}
      {!current&&availablePrograms.length>0&&<section className="pixel-card p-3 sm:p-4">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
          <h2 className="text-base font-bold">สมัครเรียนต่อ</h2>
          {canLoan&&<label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={useLoan}
              onChange={(e) => setUseLoan(e.target.checked)}
              className="w-4 h-4"
            />
            ใช้สิทธิ์กู้ยืม กยศ. (ถ้าหลักสูตรรองรับ)
          </label>}
        </div>

        <div className="space-y-2">
          {ageYears>=15&&<label className="block text-sm">ผู้รับผิดชอบค่าเรียน <select className="pixel-btn px-2" value={funding} onChange={e=>setFunding(e.target.value as typeof funding)}><option value="FAMILY">ขอผู้ปกครอง</option><option value="SELF">จ่ายเอง</option><option value="SCHOLARSHIP">ทุนเรียนดี</option></select></label>}
          {!level&&levels.filter(l=>(universities.some(p=>p.level===l.id)||l.id==='BACHELOR'&&flexible.length>0)).map(l=><button key={l.id} type="button" className="menu-row w-full text-left" onClick={()=>{setLevel(l.id);setKind(null);setUseLoan(false)}}><span className="menu-icon">🎓</span><strong className="flex-1">{l.id==='BACHELOR'&&hasEquivalentDegree(state.player.education.completedDegreeIds,'edu.bachelor_gov')?'ปริญญาตรีเพิ่มเติม':l.label}</strong>›</button>)}
          {level&&<><button type="button" className="pixel-btn w-full" onClick={()=>{if(kind){setKind(null);setUseLoan(false)}else setLevel(null)}}>‹ {kind?'กลับไปเลือกประเภทมหาวิทยาลัย':'กลับไปเลือกระดับการศึกษา'}</button><h3 className="font-bold">{levels.find(l=>l.id===level)?.label}{kind?' · '+types.find(t=>t.id===kind)?.label:''}</h3>{!kind?types.filter(t=>universities.some(p=>p.level===level&&universityType(p)===t.id)).map(t=><button key={t.id} type="button" className="menu-row w-full text-left" onClick={()=>{setKind(t.id);setUseLoan(false)}}><span className="flex-1"><strong>{t.label}</strong><span className="block text-xs">{t.detail}</span></span>›</button>):<><p className="text-xs">{types.find(t=>t.id===kind)?.detail}</p>{kind==='PUBLIC'&&<p className="text-sm">คะแนน Portfolio สะสม {universityPortfolio(state)}/30 · ผลงาน กิจกรรม ทักษะ และฝึกงาน</p>}<h3 className="font-bold">เลือกสาขาที่ต้องการเรียน</h3></>}</>}
          {shownPrograms.map((prog) => {
            const done = alreadyCompletedProgram(state.player.education.completedDegreeIds,prog);
            const ageOk = ageYears >= prog.minAgeYears && ageYears <= prog.maxAgeYears;
            const reqOk = prog.requiredDegreeIds.every((r) =>
              hasEquivalentDegree(state.player.education.completedDegreeIds, r)
            );
            const intelOk = intel >= prog.minIntelligence;
            const programLoan=loan&&prog.allowsStudentLoan;
            const funded=programLoan || (payer==='FAMILY'?householdCanFund(state,prog.monthlyTuitionSatang):payer==='SCHOLARSHIP'?intel>=65:state.finance.cashSatang>=prog.monthlyTuitionSatang);
            const transfer=canTransferSchool(state,prog),admission=requiresAdmission(prog)&&!validOffer(state,prog.id);
            const disabled = admission||!funded || state.phase !== 'ACTIVE' || (Boolean(current)&&!canTransferPrep(state,prog)&&!transfer) || (prog.id==='edu.pre_military'&&!canTransferPrep(state,prog)) || done || !ageOk || !reqOk || !intelOk;

            return (
              <div
                key={prog.id}
                className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold">{prog.nameTh}</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    ระยะเวลา {prog.durationMonths%12===0?prog.durationMonths/12+' ปี':prog.durationMonths+' เดือน'} · {usesTermTuition(prog)?'ค่าเทอม '+formatThb(educationTermTuition(prog))+' (ทยอยจ่าย '+formatThb(prog.monthlyTuitionSatang)+'/เดือน)':'ค่าเรียน '+formatThb(prog.monthlyTuitionSatang)+'/เดือน'} ·
                    อายุ {prog.minAgeYears}–{prog.maxAgeYears} ปี · {intelOk?'ผ่านเกณฑ์พื้นฐาน':'ยังไม่ผ่านเกณฑ์พื้นฐาน'}
                    {prog.allowsStudentLoan ? ' · กู้ กยศ. ได้' : ''}
                  </div>
                </div>
                {admission&&!current&&!done&&onLife&&<div className="w-full space-y-1"><p className="text-xs">รอบรับสมัครมหาวิทยาลัย (ปฏิทินจำลอง) · เลือกรอบที่เปิดรับ</p>{(prog.level==='BACHELOR'?ROUTES:[{id:'GRAD',name:'สมัครคัดเลือกบัณฑิตศึกษา'}]).map(r=><button type="button" key={r.id} className="pixel-btn text-xs mr-1" disabled={(r.id!=='GRAD'&&!routeOpen(state,r.id))||!intelOk||state.phase!=='ACTIVE'} onClick={()=>onLife('ADMISSION_'+r.id,prog.id)}>{r.name}{r.id==='GRAD'||routeOpen(state,r.id)?' · เปิด':' · ปิด'}</button>)}{state.player.education.admission?.[prog.id]&&<p className="text-xs">ผลล่าสุด: {state.player.education.admission[prog.id].accepted?'ผ่าน':'ไม่ผ่าน'}</p>}</div>}
                {transfer&&onLife?<button className="pixel-btn" disabled={state.phase!=='ACTIVE'} onClick={()=>onLife('TRANSFER',prog.id)}>ย้ายสถานศึกษา</button>:<button
                  type="button"
                  disabled={disabled}
                  onClick={() => onEnroll(prog.id, programLoan,payer)}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[var(--accent-green)] text-white"
                >
                  {done ? 'จบแล้ว' : admission?'ต้องผ่านการคัดเลือกก่อน':!funded ? 'ทุน/เงินไม่พอ' : canTransferPrep(state,prog) ? 'สมัครเปลี่ยนสาย' : isUniversityLevel(prog)&&universityType(prog)!=='PUBLIC'?'สมัครเข้าเรียนโดยตรง':'สมัครเรียน'}
                </button>}
              </div>
            );
          })}
        </div>
      </section>}

      {!current&&!availablePrograms.length&&<p className="text-sm">ยังไม่มีหลักสูตรที่สมัครได้ตามวุฒิและช่วงวัย</p>}
    </div>
  );
}
