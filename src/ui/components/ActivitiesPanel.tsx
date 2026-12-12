import { useState } from 'react';
import { ACTIVITIES, activityEffectMultiplier, isActivityHardLimited } from '../../content/activities.ts';
import { formatThb } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { ActivityDefinition, GameState } from '../../domain/types.ts';

interface ActivitiesPanelProps {
  state: GameState;
  busy?: boolean;
  onApplyActivity: (activityId: string) => void;
}

type CategoryFilter = 'ALL' | 'LEARN' | 'SPORTS' | 'MUSIC_ART' | 'WORK' | 'HEALTH' | 'SOCIAL';

const CATEGORY_TABS: Array<{ key: CategoryFilter; label: string }> = [
  { key: 'ALL', label: 'ทั้งหมด' },
  { key: 'LEARN', label: '📚 เรียน & ทักษะ' },
  { key: 'SPORTS', label: '⚽ กีฬา' },
  { key: 'MUSIC_ART', label: '🎵 ดนตรี & ศิลปะ' },
  { key: 'WORK', label: '💼 งานเสริม' },
  { key: 'HEALTH', label: '❤️ สุขภาพ' },
  { key: 'SOCIAL', label: '🤝 สังคม' },
];

function getCategoryLabel(cat: ActivityDefinition['category']): string {
  switch (cat) {
    case 'EDUCATION':
    case 'SKILL':
      return '📚 เรียน & ทักษะ';
    case 'SPORTS':
      return '⚽ กีฬา';
    case 'MUSIC_ART':
      return '🎵 ดนตรี & ศิลปะ';
    case 'WORK':
      return '💼 งานเสริม';
    case 'HEALTH':
      return '❤️ สุขภาพ';
    case 'SOCIAL':
    case 'LEISURE':
      return '🤝 สังคม';
  }
}

export function ActivitiesPanel({ state, onApplyActivity, busy = false }: ActivitiesPanelProps) {
  const [filter, setFilter] = useState<CategoryFilter>('ALL');
  const [showAllAges, setShowAllAges] = useState(false);
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const injured = state.player.health.conditions.some((c) => c.blocksPhysicalActivities);

  const filtered = ACTIVITIES.filter((act) => {
    if (!showAllAges && (ageYears < act.minAgeYears || ageYears > act.maxAgeYears)) return false;
    if (filter === 'ALL') return true;
    if (filter === 'SOCIAL') return act.category === 'SOCIAL' || act.category === 'LEISURE';
    if (filter === 'LEARN') return act.category === 'EDUCATION' || act.category === 'SKILL';
    return act.category === filter;
  });

  return (
    <section className="pixel-card p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h2 className="text-base font-bold">กิจกรรมประจำเดือน</h2>

      </div>

      <p className="text-sm text-[var(--text-muted)]">ครั้งแรกได้ผลเต็ม ครั้งที่สองได้ผลลดลง ทำซ้ำต่อได้ฟรีโดยไม่เพิ่มค่า ส่วนงานเสริมและคลินิกมีจำนวนครั้งจำกัด</p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm flex items-center gap-2">ประเภท <select className="pixel-btn px-3 bg-[var(--bg-surface)]" value={filter} onChange={e => setFilter(e.target.value as CategoryFilter)}>
          {CATEGORY_TABS.map(tab => <option key={tab.key} value={tab.key}>{tab.label}</option>)}
        </select></label>
        <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={showAllAges} onChange={e => setShowAllAges(e.target.checked)} /> แสดงทุกวัย</label>
      </div>
      {filtered.length === 0 && <p className="text-sm text-[var(--text-muted)]">ยังไม่มีกิจกรรมที่เหมาะกับช่วงวัยในหมวดนี้</p>}
      <div className="grid grid-cols-1 gap-2">
        {filtered.map((act) => {
          const used = state.player.activityCountsThisMonth[act.id] ?? 0;
          const ageOut = ageYears < act.minAgeYears || ageYears > act.maxAgeYears;
          const multiplier = activityEffectMultiplier(act, used);
          const limitHit = multiplier === 0 && isActivityHardLimited(act);
          const noCash = multiplier > 0 && state.finance.cashSatang < act.costSatang;
          const injuryBlocked = Boolean(act.blocksWhenInjured && injured);
          const disabled =
            busy || state.phase !== 'ACTIVE' || ageOut || limitHit || noCash || injuryBlocked;

          let reason = '';
          if (ageOut) reason = `สำหรับอายุ ${act.minAgeYears}–${act.maxAgeYears} ปี`;
          else if (injuryBlocked) reason = 'งดชั่วคราวขณะบาดเจ็บ';
          else if (limitHit) reason = `ครบโควตา ${act.maxPerMonth} ครั้ง/เดือน`;
          else if (noCash) reason = 'เงินสดไม่พอ';

          return (
            <button
              key={act.id}
              type="button"
              disabled={disabled}
              onClick={() => onApplyActivity(act.id)}
              className="pixel-btn p-3 text-left bg-[var(--bg-surface)] flex flex-col justify-between gap-1.5"
            >
              <div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-sm font-bold">{act.nameTh}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-pixel)] shrink-0">
                    {isActivityHardLimited(act) ? used + '/' + act.maxPerMonth : multiplier === 0 ? 'ครบผลเดือนนี้' : multiplier === 1 ? 'ผลเต็ม' : 'ผลลดลง'}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  {getCategoryLabel(act.category)}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{act.description}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-black/10">
                <span>
                  {multiplier > 0 && act.costSatang > 0 ? `ค่าใช้จ่าย ${formatThb(act.costSatang)}` : 'ฟรี'}
                  {act.cashRewardSatang && multiplier > 0 ? ` (+${formatThb(act.cashRewardSatang)})` : ''}
                </span>
                {reason && <span className="text-[var(--danger)] font-semibold">{reason}</span>}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
