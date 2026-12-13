import {openIssues,academicIssueSummary} from '../../domain/academic.ts';
import {EDUCATION_PROGRAMS} from '../../content/education.ts';
import {localizeJournalDetail} from '../journalText.ts';
import {useState} from 'react';
import { getEffectiveStat } from '../../domain/invariants.ts';
import {scheduleLoad} from '../../domain/careerLoad.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';
import {journalYears,exactAge,monthLabel} from '../journalMonths.ts';

interface TimelineViewProps {
  state: GameState;
  onNavigateTab: (tab: 'ACTIVITIES' | 'EDUCATION' | 'CAREER') => void;
}

function getNextStepAdvice(state: GameState): {
  text: string;
  ctaLabel?: string;
  targetTab?: 'ACTIVITIES' | 'EDUCATION' | 'CAREER';
} {
  const age = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const enrolled = Boolean(state.player.education.currentEnrollment);
  const working = Boolean(state.player.employment || state.player.govService);
  const stress = getEffectiveStat(state, 'stress');

  if (state.phase === 'AWAITING_EVENT') {
    return { text: 'มีเหตุการณ์สำคัญรออยู่ เลือกคำตอบด้านล่างเพื่อเดินเกมต่อ' };
  }
  if (getEffectiveStat(state, 'health') <= 10) {
    return {
      text: 'สุขภาพอยู่ในระดับอันตราย แวะพักผ่อนหรือพบแพทย์ก่อนเดินเวลาต่อ',
      ctaLabel: 'ไปดูแลสุขภาพ',
      targetTab: 'ACTIVITIES',
    };
  }
  if (stress >= 75) {
    return {
      text: 'ความเครียดสูงมาก แนะนำให้แวะพักผ่อนหรือเล่นกีฬา/ดนตรี',
      ctaLabel: 'ไปทำกิจกรรม',
      targetTab: 'ACTIVITIES',
    };
  }
  if (age < 3) {
    return { text: 'ยังเป็นวัยทารก กดเพิ่มอายุเพื่อเติบโตจนถึงวัยเข้าอนุบาล (3 ปี)' };
  }
  if (age >= 12 && age < 18 && !enrolled) {
    return {
      text: `อายุ ${age} ปีแล้ว! เข้าไปสมัครเรียนตามระดับชั้นได้เลย`,
      ctaLabel: 'สมัครเรียน',
      targetTab: 'EDUCATION',
    };
  }
  if (age >= 18 && !working) {
    return {
      text: 'อายุ 18+ แล้ว เลือกเรียนต่อ ป.ตรี หรือไปสมัครงาน/สอบราชการได้เลย',
      ctaLabel: 'หางาน / สอบราชการ',
      targetTab: 'CAREER',
    };
  }
  return { text: '' };
}

export function TimelineView({
  state,
  onNavigateTab,
}: TimelineViewProps) {
  const [visibleYears,setVisibleYears]=useState(8);
  const pending = state.pendingEvents[0];
  const advice = getNextStepAdvice(state);
  const years=journalYears(state);const load=scheduleLoad(state);
  const enrollment=state.player.education.currentEnrollment,issues=enrollment?openIssues(enrollment):[],program=EDUCATION_PROGRAMS.find(p=>p.id===enrollment?.programId);

  return (
    <div className="space-y-3">
      {/* Clean Next Step Banner */}
      {!pending && advice.text && <div className="px-1 py-1 flex flex-wrap items-center justify-between gap-2 text-[var(--text-muted)]">
        <div className="text-xs sm:text-sm">
          <span>{advice.text}</span>
        </div>
        {advice.ctaLabel && advice.targetTab && (
          <button
            type="button"
            onClick={() => onNavigateTab(advice.targetTab!)}
            className="pixel-btn px-3 py-1.5 text-xs bg-[var(--bg-surface-alt)] shrink-0"
          >
            {advice.ctaLabel} →
          </button>
        )}
      </div>}

      <section className="life-journal" aria-label="บันทึกชีวิต"><h2 className="text-lg font-bold">บันทึกชีวิต</h2>
        {years.length>visibleYears&&<button className="pixel-btn w-full" onClick={()=>setVisibleYears(v=>v+10)}>แสดงบันทึกก่อนหน้า ({years.length-visibleYears} ปี)</button>}
        {years.slice(-visibleYears).map(({age,months}) => <article className="journal-year" key={age}>
          <h2>อายุ {age} ปี</h2>
          {months.map(m=><div key={m.from} className={'journal-month'+(m.current?' journal-month-current':'')} data-current-month={m.current?'true':undefined}>
            <h3 className="journal-month-label">{monthLabel(m,state.player.birthMonth)}{m.current&&<span className="journal-now">ปัจจุบัน</span>}</h3>
            {m.entries.length===0?<p className="journal-quiet">{m.current&&pending?'มีเหตุการณ์รอการตัดสินใจ':m.from===m.to?'ไม่มีเหตุการณ์สำคัญในเดือนนี้':'ไม่มีเหตุการณ์สำคัญในช่วงนี้'}</p>:<>
              {m.entries.length>15&&<details className="journal-older"><summary>ดู {m.entries.length-15} รายการก่อนหน้า</summary>{m.entries.slice(0,-15).map((item,i)=><div className="journal-entry" key={item.id+'-older-'+i}><p className="journal-title">{item.title}</p>{item.detail&&<p>{localizeJournalDetail(item.detail)}</p>}</div>)}</details>}
              {m.entries.slice(-15).map((item,i)=><div className="journal-entry" key={item.id+'-'+i}><p className="journal-title">{item.title}</p>{item.detail&&<p>{localizeJournalDetail(item.detail)}</p>}</div>)}
            </>}
            {m.current&&enrollment&&issues.length>0&&state.phase!=='DECEASED'&&<section className="pixel-card p-3 mt-2 space-y-2" role="status" aria-label="แจ้งเตือนผลการเรียนค้าง" style={{border:'2px solid #b87527'}}><strong>⚠️ มีผลการเรียนค้าง {issues.length} รายการ</strong><p className="text-sm">{academicIssueSummary(enrollment)}</p><p className="text-xs">{program&&enrollment.monthsCompleted>=program.durationMonths?'เรียนครบแล้ว แต่ยังสำเร็จการศึกษาไม่ได้':'ต้องแก้ผลการเรียนก่อนจบหลักสูตร'} · การศึกษา › ผลการเรียนและทุน</p><button type="button" className="pixel-btn w-full" disabled={!!pending} onClick={()=>onNavigateTab('EDUCATION')}>ไปแก้ผลการเรียน ›</button></section>}
          </div>)}
        </article>)}
        <details className="pixel-card p-2"><summary className="font-bold">ตารางชีวิตและเวลาว่าง</summary><p className="text-sm">ภาระประจำ {load.total} ชม./สัปดาห์ · เวลาว่างประมาณ {load.freeHours.toFixed(1)} ชม./สัปดาห์</p><p className="text-xs">หักเวลานอน {load.sleep} และกิจวัตรส่วนตัว {load.personal} ชม./สัปดาห์แล้ว (ประมาณการ)</p></details><p className="journal-quiet journal-current-age">อายุปัจจุบัน {exactAge(state.simulationMonth,state.player.birthMonth)}</p>
      </section>
    </div>
  );
}
