import { canTransferPrep } from '../../simulation/educationStage.ts';
import { householdCanFund } from '../../domain/family.ts';
import { useState } from 'react';
import { EDUCATION_PROGRAMS, SKILL_DEFINITIONS, hasEquivalentDegree } from '../../content/education.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

interface EducationPanelProps {
  state: GameState;
  onEnroll: (programId: string, useStudentLoan: boolean, fundingSource?: 'FAMILY'|'SELF'|'SCHOLARSHIP') => void;
}

export function EducationPanel({ state, onEnroll }: EducationPanelProps) {
  const [useLoan, setUseLoan] = useState(false);
  const [funding,setFunding]=useState<'FAMILY'|'SELF'|'SCHOLARSHIP'>('FAMILY');
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const intel = getEffectiveStat(state, 'intelligence');
  const current = state.player.education.currentEnrollment;
  const currentProg = current ? EDUCATION_PROGRAMS.find((p) => p.id === current.programId) : undefined;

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
      <section className="pixel-card p-3 sm:p-4">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
          <h2 className="text-base font-bold">สมัครเรียนต่อ (ความฉลาดปัจจุบัน: {intel})</h2>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={useLoan}
              onChange={(e) => setUseLoan(e.target.checked)}
              className="w-4 h-4"
            />
            ใช้สิทธิ์กู้ยืม กยศ. (ถ้าหลักสูตรรองรับ)
          </label>
        </div>

        <div className="space-y-2">
          <label className="block text-sm">ผู้รับผิดชอบค่าเรียน <select className="pixel-btn px-2" value={funding} onChange={e=>setFunding(e.target.value as typeof funding)}><option value="FAMILY">ขอผู้ปกครอง</option><option value="SELF">จ่ายเอง</option><option value="SCHOLARSHIP">ทุนเรียนดี</option></select></label>
          {EDUCATION_PROGRAMS.filter(p=>ageYears>=p.minAgeYears&&ageYears<=p.maxAgeYears&&p.requiredDegreeIds.every(r=>hasEquivalentDegree(state.player.education.completedDegreeIds,r))).map((prog) => {
            const done = hasEquivalentDegree(state.player.education.completedDegreeIds,prog.qualificationId??prog.id);
            const ageOk = ageYears >= prog.minAgeYears && ageYears <= prog.maxAgeYears;
            const reqOk = prog.requiredDegreeIds.every((r) =>
              hasEquivalentDegree(state.player.education.completedDegreeIds, r)
            );
            const intelOk = intel >= prog.minIntelligence;
            const loanAllowed = !useLoan || prog.allowsStudentLoan;
            const funded=useLoan || (funding==='FAMILY'?householdCanFund(state,prog.monthlyTuitionSatang):funding==='SCHOLARSHIP'?intel>=65:state.finance.cashSatang>=prog.monthlyTuitionSatang);
            const disabled = !funded || state.phase !== 'ACTIVE' || (Boolean(current)&&!canTransferPrep(state,prog)) || (prog.id==='edu.pre_military'&&!canTransferPrep(state,prog)) || done || !ageOk || !reqOk || !intelOk || !loanAllowed;

            return (
              <div
                key={prog.id}
                className="p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold">{prog.nameTh}</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    ระยะเวลา {prog.durationMonths} เดือน · ค่าเทอม {formatThb(prog.monthlyTuitionSatang)}/ด. ·
                    อายุ {prog.minAgeYears}–{prog.maxAgeYears} ปี · ฉลาดขั้นต่ำ {prog.minIntelligence}
                    {prog.allowsStudentLoan ? ' · กู้ กยศ. ได้' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onEnroll(prog.id, useLoan && prog.allowsStudentLoan,funding)}
                  className="pixel-btn px-3 py-1.5 text-xs bg-[var(--accent-green)] text-white"
                >
                  {done ? 'จบแล้ว' : !funded ? 'ทุน/เงินไม่พอ' : canTransferPrep(state,prog) ? 'สมัครเปลี่ยนสาย' : 'สมัครเรียน'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Skills 0-100 */}
      <section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-2">ทักษะเฉพาะทาง (แยกจากวุฒิ · 0–100)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SKILL_DEFINITIONS.map((sk) => {
            const prog = state.player.skills[sk.id] ?? { xp: 0, level: 0 };
            return (
              <div
                key={sk.id}
                className="p-2 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] flex justify-between items-center text-xs"
              >
                <span>
                  <strong>{sk.nameTh}</strong> ({sk.category})
                </span>
                <span className="font-pixel font-bold">Lv.{prog.level} ({prog.xp} XP)</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
