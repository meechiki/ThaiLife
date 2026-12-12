import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate, getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

interface TimelineViewProps {
  state: GameState;
  onAdvanceMonth: () => void;
  onAdvanceYear: () => void;
  onResolveChoice: (eventInstanceId: string, choiceId: string) => void;
  onNavigateTab: (tab: 'ACTIONS' | 'CAREER_MONEY', subTab?: string) => void;
}

function getNextStepAdvice(state: GameState): {
  text: string;
  ctaLabel?: string;
  targetTab?: 'ACTIONS' | 'CAREER_MONEY';
  subTab?: string;
} {
  const age = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const enrolled = Boolean(state.player.education.currentEnrollment);
  const working = Boolean(state.player.employment || state.player.govService);
  const stress = getEffectiveStat(state, 'stress');

  if (state.phase === 'AWAITING_EVENT') {
    return { text: 'มีเหตุการณ์สำคัญรออยู่ เลือกคำตอบด้านล่างเพื่อเดินเกมต่อ' };
  }
  if (stress >= 75) {
    return {
      text: 'ความเครียดสูงมาก แนะนำให้แวะพักผ่อนหรือเล่นกีฬา/ดนตรี',
      ctaLabel: 'ไปทำกิจกรรม',
      targetTab: 'ACTIONS',
      subTab: 'ACTIVITIES',
    };
  }
  if (age < 3) {
    return { text: 'ยังเป็นวัยทารก กดปุ่ม "+1 ปี" เพื่อเติบโตจนถึงวัยเข้าอนุบาล (3 ปี)' };
  }
  if (age >= 3 && age < 18 && !enrolled) {
    return {
      text: `อายุ ${age} ปีแล้ว! เข้าไปสมัครเรียนตามระดับชั้นได้เลย`,
      ctaLabel: 'สมัครเรียน',
      targetTab: 'ACTIONS',
      subTab: 'EDUCATION',
    };
  }
  if (age >= 18 && !working) {
    return {
      text: 'อายุ 18+ แล้ว เลือกเรียนต่อ ป.ตรี หรือไปสมัครงาน/สอบราชการได้เลย',
      ctaLabel: 'หางาน / สอบราชการ',
      targetTab: 'CAREER_MONEY',
      subTab: 'CAREER',
    };
  }
  return {
    text: 'ใช้พลังทำกิจกรรมพัฒนาตัวเอง หรือกด "+1 เดือน / +1 ปี" เพื่อเดินหน้าต่อ',
    ctaLabel: 'เลือกกิจกรรม',
    targetTab: 'ACTIONS',
    subTab: 'ACTIVITIES',
  };
}

export function TimelineView({
  state,
  onAdvanceMonth,
  onAdvanceYear,
  onResolveChoice,
  onNavigateTab,
}: TimelineViewProps) {
  const pending = state.pendingEvents[0];
  const isBlocked = state.phase !== 'ACTIVE';
  const advice = getNextStepAdvice(state);

  return (
    <div className="space-y-3">
      {/* Clean Next Step Banner */}
      <div className="pixel-card px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="text-xs sm:text-sm">
          <span className="font-bold text-[var(--accent-green)]">💡 แนะนำ: </span>
          <span>{advice.text}</span>
        </div>
        {advice.ctaLabel && advice.targetTab && (
          <button
            type="button"
            onClick={() => onNavigateTab(advice.targetTab!, advice.subTab)}
            className="pixel-btn px-3 py-1.5 text-xs bg-[var(--bg-surface-alt)] shrink-0"
          >
            {advice.ctaLabel} →
          </button>
        )}
      </div>

      {/* Prominent Pending Event Dialogue */}
      {pending && (
        <section
          className="pixel-highlight p-4 border-[var(--accent-gold)]"
          role="dialog"
          aria-label={pending.title}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--accent-gold)] text-[#2E2118]">
              ⚡ เหตุการณ์สำคัญ
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {formatThaiDate(pending.triggeredMonth)}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold mb-1">{pending.title}</h2>
          <p className="text-sm text-[var(--text-muted)] mb-3">{pending.description}</p>
          <div className="flex flex-col gap-2">
            {pending.choices.map((ch) => {
              const notEnoughCash =
                ch.minCashSatang !== undefined && state.finance.cashSatang < ch.minCashSatang;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={notEnoughCash}
                  onClick={() => onResolveChoice(pending.eventInstanceId, ch.id)}
                  className="pixel-btn px-3.5 py-2.5 text-left text-sm bg-[var(--bg-surface-alt)] hover:brightness-95"
                >
                  <div>{ch.label}</div>
                  {notEnoughCash && ch.minCashSatang !== undefined && (
                    <div className="text-xs text-[var(--danger)] mt-0.5">
                      เงินสดไม่พอ (ต้องการ {formatThb(ch.minCashSatang)})
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Primary Time Controls */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          disabled={isBlocked}
          onClick={onAdvanceMonth}
          className="pixel-btn-primary flex-1 py-3 text-sm bg-[var(--accent-green)] text-white"
        >
          +1 เดือน
        </button>
        <button
          type="button"
          disabled={isBlocked}
          onClick={onAdvanceYear}
          className="pixel-btn-primary flex-1 py-3 text-sm bg-[var(--accent-gold)] text-[#2E2118]"
        >
          +1 ปี (หยุดเมื่อมีเหตุการณ์)
        </button>
      </div>

      {/* Clean Life Timeline Log */}
      <section className="pixel-card p-3.5 sm:p-4">
        <div className="flex justify-between items-center mb-2.5">
          <h2 className="text-sm font-bold text-[var(--text-muted)]">บันทึกชีวิต</h2>
          <span className="text-xs text-[var(--text-muted)]">เศรษฐกิจ {state.world.economyIndex}</span>
        </div>
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {state.timeline.map((item) => (
            <div
              key={item.id}
              className="px-3 py-2.5 rounded-lg bg-[var(--bg-surface-alt)]"
            >
              <div className="flex justify-between items-center text-[11px] text-[var(--text-muted)] mb-0.5">
                <span>
                  อายุ {item.ageYears} ปี · {formatThaiDate(item.month)}
                </span>
              </div>
              <div className="text-sm font-bold">{item.title}</div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">{item.detail}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
