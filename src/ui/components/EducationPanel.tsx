import {ROUTES,requiresAdmission,validOffer,routeOpen,openIssues,canTransferSchool} from '../../domain/academic.ts';
import { canTransferPrep } from '../../simulation/educationStage.ts';
import { householdCanFund } from '../../domain/family.ts';
import { useState } from 'react';
import { EDUCATION_PROGRAMS, hasEquivalentDegree } from '../../content/education.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

interface EducationPanelProps {
  state: GameState;
  onLife?:(action:string,id?:string)=>void;
  onEnroll: (programId: string, useStudentLoan: boolean, fundingSource?: 'FAMILY'|'SELF'|'SCHOLARSHIP') => void;
}

export function EducationPanel({ state, onEnroll,onLife }: EducationPanelProps) {
  const [useLoan, setUseLoan] = useState(false);
  const [bachelorOpen,setBachelorOpen]=useState(false);
  const [funding,setFunding]=useState<'FAMILY'|'SELF'|'SCHOLARSHIP'>('FAMILY');
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const intel = getEffectiveStat(state, 'intelligence');
  const current = state.player.education.currentEnrollment;
  const currentProg = current ? EDUCATION_PROGRAMS.find((p) => p.id === current.programId) : undefined;

  const availablePrograms=EDUCATION_PROGRAMS.filter(p=>ageYears>=p.minAgeYears&&ageYears<=p.maxAgeYears&&p.requiredDegreeIds.every(r=>hasEquivalentDegree(state.player.education.completedDegreeIds,r))&&!hasEquivalentDegree(state.player.education.completedDegreeIds,p.qualificationId??p.id)&&p.id!==current?.programId&&(!current||canTransferPrep(state,p)||canTransferSchool(state,p)));
  const bachelorPrograms=availablePrograms.filter(p=>p.level==='BACHELOR');
  const shownPrograms=availablePrograms.filter(p=>bachelorOpen?p.level==='BACHELOR':p.level!=='BACHELOR');
  const canLoan=availablePrograms.some(p=>p.allowsStudentLoan);
  const loan=canLoan&&useLoan;
  const payer=ageYears<15?'FAMILY':funding;
  return (
    <div className="space-y-3">
      {/* Current Study Quest */}
      <section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-2">สถานะการศึกษาปัจจุบัน</h2>
        {current && currentProg ? (
          <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="font-bold text-sm">{currentProg.nameTh}</div>
            <div className="text-xs text-[var(--text-muted)] mt-1">
              ชั้นปี {Math.min(Math.ceil(currentProg.durationMonths/12),Math.floor(current.monthsCompleted/12)+1)} · ภาคเรียน {Math.floor(current.monthsCompleted/6)%2+1} · {current.monthsCompleted}/{currentProg.durationMonths} เดือน · GPA ปัจจุบัน:{' '}
              <strong>{current.gpa.toFixed(2)}</strong> ·{' '}
              {current.usesStudentLoan ? 'ใช้สิทธิ์ กยศ.' : current.fundingSource === 'FAMILY' ? 'ครอบครัวจ่าย' : current.fundingSource==='SCHOLARSHIP' ? 'ทุนการศึกษา' : `ค่าเทอม ${formatThb(currentProg.monthlyTuitionSatang)}/เดือน`}
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">ไม่ได้ลงทะเบียนเรียนในขณะนี้</p>
        )}

        {current&&onLife&&ageYears>=12&&<div className="space-y-2 mt-3"><h3 className="font-bold">ผลการเรียนและทุน</h3>{openIssues(current).length?openIssues(current).map(i=><div key={i.id} className="menu-row"><span className="flex-1 text-sm">ภาคเรียน {i.term} · {i.kind}</span><button className="pixel-btn" disabled={state.phase!=='ACTIVE'} onClick={()=>onLife('RETAKE',i.id)}>แก้ผลการเรียน</button></div>):<p className="text-sm">ไม่มีผลการเรียนค้าง</p>}{current.fundingSource!=='SCHOLARSHIP'&&<button className="pixel-btn" disabled={state.phase!=='ACTIVE'||current.gpa<3.25||current.attendance<85||intel<55} onClick={()=>onLife('SCHOLARSHIP')}>สมัครทุนค่าเล่าเรียน</button>}{current.termResults?.length? <details><summary>ผลรายภาคเรียน</summary>{current.termResults.map(t=><p key={t.term} className="text-xs">ภาคเรียน {t.term} · GPA {t.gpa.toFixed(2)} · เข้าเรียน {Math.round(t.attendance)}%</p>)}</details>:null}</div>}
        {state.player.education.completedDegreeIds.length > 0 && (
          <div className="mt-3">
            <div className="text-xs font-semibold text-[var(--text-muted)] mb-1">วุฒิการศึกษาที่ได้รับแล้ว:</div>
            <div className="flex flex-wrap gap-1.5">
              {state.player.education.completedDegreeIds.map((id) => {
                const p = EDUCATION_PROGRAMS.find((e) => e.id === id);
                return (
                  <span
                    key={id}
                    className="text-xs px-2 py-0.5 rounded bg-[var(--accent-green)] text-white font-semibold"
                  >
                    ✓ {p?.nameTh ?? id}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Available Programs */}
      {availablePrograms.length>0&&<section className="pixel-card p-3 sm:p-4">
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
          {bachelorPrograms.length>0&&<button type="button" className="menu-row w-full border-b text-left" onClick={()=>setBachelorOpen(v=>!v)}><span className="menu-icon">🎓</span><span className="flex-1"><strong>{bachelorOpen?'‹ กลับไปเลือกระดับการศึกษา':'ปริญญาตรี'}</strong>{!bachelorOpen&&<span className="block text-xs">เลือกสาขาและหลักสูตร · {bachelorPrograms.length} ตัวเลือก</span>}</span><span>{bachelorOpen?'':'›'}</span></button>}
          {bachelorOpen&&<h3 className="font-bold">เลือกสาขาและหลักสูตรปริญญาตรี</h3>}
          {shownPrograms.map((prog) => {
            const done = hasEquivalentDegree(state.player.education.completedDegreeIds,prog.qualificationId??prog.id);
            const ageOk = ageYears >= prog.minAgeYears && ageYears <= prog.maxAgeYears;
            const reqOk = prog.requiredDegreeIds.every((r) =>
              hasEquivalentDegree(state.player.education.completedDegreeIds, r)
            );
            const intelOk = intel >= prog.minIntelligence;
            const loanAllowed = !loan || prog.allowsStudentLoan;
            const funded=loan || (payer==='FAMILY'?householdCanFund(state,prog.monthlyTuitionSatang):payer==='SCHOLARSHIP'?intel>=65:state.finance.cashSatang>=prog.monthlyTuitionSatang);
            const transfer=canTransferSchool(state,prog),admission=requiresAdmission(prog)&&!validOffer(state,prog.id);
            const disabled = admission||!funded || state.phase !== 'ACTIVE' || (Boolean(current)&&!canTransferPrep(state,prog)&&!transfer) || (prog.id==='edu.pre_military'&&!canTransferPrep(state,prog)) || done || !ageOk || !reqOk || !intelOk || !loanAllowed;

            return (
              <div
                key={prog.id}
                className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold">{prog.nameTh}</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    ระยะเวลา {prog.durationMonths} เดือน · ค่าเทอม {formatThb(prog.monthlyTuitionSatang)}/ด. ·
                    อายุ {prog.minAgeYears}–{prog.maxAgeYears} ปี · {intelOk?'ผ่านเกณฑ์พื้นฐาน':'ยังไม่ผ่านเกณฑ์พื้นฐาน'}
                    {prog.allowsStudentLoan ? ' · กู้ กยศ. ได้' : ''}
                  </div>
                </div>
                {admission&&!current&&!done&&onLife&&<div className="w-full space-y-1"><p className="text-xs">รอบรับสมัครมหาวิทยาลัย (ปฏิทินจำลอง)</p>{ROUTES.map(r=><button type="button" key={r.id} className="pixel-btn text-xs mr-1" disabled={!routeOpen(state,r.id)||!intelOk||state.phase!=='ACTIVE'} onClick={()=>onLife('ADMISSION_'+r.id,prog.id)}>{r.name}</button>)}{state.player.education.admission?.[prog.id]&&<p className="text-xs">ผลล่าสุด: {state.player.education.admission[prog.id].accepted?'ผ่าน':'ไม่ผ่าน'}</p>}</div>}
                {transfer&&onLife?<button className="pixel-btn" disabled={state.phase!=='ACTIVE'} onClick={()=>onLife('TRANSFER',prog.id)}>ย้ายสถานศึกษา</button>:<button
                  type="button"
                  disabled={disabled}
                  onClick={() => onEnroll(prog.id, loan && prog.allowsStudentLoan,payer)}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[var(--accent-green)] text-white"
                >
                  {done ? 'จบแล้ว' : admission?'รอผลการคัดเลือก':!funded ? 'ทุน/เงินไม่พอ' : canTransferPrep(state,prog) ? 'สมัครเปลี่ยนสาย' : 'สมัครเรียน'}
                </button>}
              </div>
            );
          })}
        </div>
      </section>}

    </div>
  );
}
