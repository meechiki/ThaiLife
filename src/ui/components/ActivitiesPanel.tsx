import { useState } from 'react';
import { ACTIVITIES } from '../../content/activities.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { getAgeInYears } from '../../domain/time.ts';
import type { ActivityDefinition, GameState } from '../../domain/types.ts';

interface ActivitiesPanelProps {
  state: GameState;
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

export function ActivitiesPanel({ state, onApplyActivity }: ActivitiesPanelProps) {
  const [filter, setFilter] = useState<CategoryFilter>('ALL');
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);
  const energy = getEffectiveStat(state, 'energy');
  const injured = state.player.health.conditions.some((c) => c.blocksPhysicalActivities);

  const filtered = ACTIVITIES.filter((act) => {
    if (filter === 'ALL') return true;
    if (filter === 'LEARN') return act.category === 'EDUCATION' || act.category === 'SKILL';
    return act.category === filter;
  });

  return (
    <section className="pixel-card p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h2 className="text-base font-bold">กิจกรรมประจำเดือน</h2>
        <span className="text-xs text-[var(--text-muted)]">
          พลังงานคงเหลือ: <strong>{energy}/100</strong>
        </span>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="หมวดหมู่กิจกรรม">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={filter === tab.key}
            onClick={() => setFilter(tab.key)}
            className={`pixel-btn px-2.5 py-1.5 text-xs ${
              filter === tab.key
                ? 'bg-[var(--accent-green)] text-white'
                : 'bg-[var(--bg-surface-alt)] text-[var(--text-main)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {filtered.map((act) => {
          const used = state.player.activityCountsThisMonth[act.id] ?? 0;
          const ageOut = ageYears < act.minAgeYears || ageYears > act.maxAgeYears;
          const limitHit = used >= act.maxPerMonth;
          const noEnergy = energy < act.energyCost;
          const noCash = state.finance.cashSatang < act.costSatang;
          const injuryBlocked = Boolean(act.blocksWhenInjured && injured);
          const disabled =
            state.phase !== 'ACTIVE' || ageOut || limitHit || noEnergy || noCash || injuryBlocked;

          let reason = '';
          if (ageOut) reason = `สำหรับอายุ ${act.minAgeYears}–${act.maxAgeYears} ปี`;
          else if (injuryBlocked) reason = 'งดชั่วคราวขณะบาดเจ็บ';
          else if (limitHit) reason = `ครบโควตา ${act.maxPerMonth} ครั้ง/เดือน`;
          else if (noEnergy) reason = 'พลังงานไม่พอ';
          else if (noCash) reason = 'เงินสดไม่พอ';

          return (
            <button
              key={act.id}
              type="button"
              disabled={disabled}
              onClick={() => onApplyActivity(act.id)}
              className="pixel-btn p-3 text-left bg-[var(--bg-surface-alt)] flex flex-col justify-between gap-1.5"
            >
              <div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-sm font-bold">{act.nameTh}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-pixel)] shrink-0">
                    {used}/{act.maxPerMonth}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-[var(--accent-green)] mt-0.5">
                  {getCategoryLabel(act.category)}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{act.description}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-black/10">
                <span>
                  ⚡ -{act.energyCost} · 💰{' '}
                  {act.costSatang > 0 ? `-${formatThb(act.costSatang)}` : 'ฟรี'}
                  {act.cashRewardSatang ? ` (+${formatThb(act.cashRewardSatang)})` : ''}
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
