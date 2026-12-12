import { getProvinceById } from '../../content/provinces.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate, getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';
import { PixelSprite } from './PixelSprite.tsx';

interface HeaderBarProps {
  state: GameState;
  saveStatus: string;
  onOpenSettings: () => void;
}

export function HeaderBar({
  state,
  saveStatus,
  onOpenSettings,
}: HeaderBarProps) {
  const { player } = state;
  const age = getAgeInYears(state.simulationMonth, player.birthMonth);
  const prov = getProvinceById(player.identity.currentProvinceId);
  const health = getEffectiveStat(state, 'health');
  const happy = getEffectiveStat(state, 'happiness');
  const looks = getEffectiveStat(state, 'appearance');
  const intelligence = getEffectiveStat(state, 'intelligence');

  return (
    <header className="game-header">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="border border-[var(--border-soft)] rounded-md overflow-hidden shrink-0">
            <PixelSprite state={state} size={64} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold truncate">
                {player.identity.firstName} {player.identity.lastName}
              </h1>
              <span className="text-xs text-[var(--text-muted)] font-medium">
                {age} ปี
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] truncate">
              {formatThaiDate(state.simulationMonth)} · จ.{prov.nameTh}
            </p>
            <p className="text-xs sm:text-sm font-bold text-[var(--accent-green)] mt-0.5 truncate">
              {formatThb(state.finance.cashSatang)}
              {player.govService
                ? ` · ${player.govService.rankName}`
                : player.employment
                ? ` · ทำงานเอกชน`
                : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="pixel-btn px-3 py-1.5 text-xs bg-[var(--bg-surface-alt)] shrink-0"
          aria-label="ตั้งค่าและจัดการเซฟ" title={saveStatus}
        >
          ⚙ ตั้งค่า
        </button>
      </div>

      {/* Compact 4-stat bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 mt-3">
        <MiniMeter label="สุขภาพ" value={health} color="#52744D" />
        <MiniMeter label="ความสุข" value={happy} color="#52744D" />
        <MiniMeter label="รูปลักษณ์" value={looks} color="#52744D" />
        <MiniMeter label="ความฉลาด" value={intelligence} color="#52744D" />
      </div>
    </header>
  );
}

function MiniMeter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="py-0.5">
      <div className="flex justify-between items-center text-xs font-semibold mb-1">
        <span className="truncate">{label}</span>
        <span className="font-pixel ml-1">{value}%</span>
      </div>
      <div className="w-full h-1.5 bg-black/15 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
