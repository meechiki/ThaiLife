import { getProvinceById } from '../../content/provinces.ts';
import { getEffectiveStat } from '../../domain/invariants.ts';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate, getAgeInYears } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';
import { PixelSprite } from './PixelSprite.tsx';

interface HeaderBarProps {
  state: GameState;
  saveStatus: string;
  reduceMotion: boolean;
  onOpenSettings: () => void;
}

export function HeaderBar({
  state,
  saveStatus,
  reduceMotion,
  onOpenSettings,
}: HeaderBarProps) {
  const { player } = state;
  const age = getAgeInYears(state.simulationMonth, player.birthMonth);
  const prov = getProvinceById(player.identity.currentProvinceId);
  const health = getEffectiveStat(state, 'health');
  const happy = getEffectiveStat(state, 'happiness');
  const energy = getEffectiveStat(state, 'energy');
  const stress = getEffectiveStat(state, 'stress');

  return (
    <header className="pixel-card p-3 sm:p-4 mb-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="border-2 border-[var(--border-pixel)] rounded-lg overflow-hidden shrink-0">
            <PixelSprite state={state} size={64} reduceMotion={reduceMotion} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold truncate">
                {player.identity.firstName} {player.identity.lastName}
              </h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--accent-gold)] text-[#2E2118] font-bold">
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
          aria-label="ตั้งค่าและจัดการเซฟ"
        >
          ⚙️ {saveStatus === 'บันทึกแล้ว ✓' ? 'เซฟ ✓' : 'ตั้งค่า'}
        </button>
      </div>

      {/* Compact 4-stat bar */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mt-3">
        <MiniMeter label="❤️ สุขภาพ" value={health} color="#287D46" />
        <MiniMeter label="😊 ความสุข" value={happy} color="#E8B83E" />
        <MiniMeter label="⚡ พลัง" value={energy} color="#5FA8E6" />
        <MiniMeter label="😵 เครียด" value={stress} color="#C23B2B" />
      </div>
    </header>
  );
}

function MiniMeter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-[var(--bg-surface-alt)] rounded-lg px-2 py-1.5">
      <div className="flex justify-between items-center text-[11px] font-semibold mb-1">
        <span className="truncate">{label}</span>
        <span className="font-pixel ml-1">{value}</span>
      </div>
      <div className="w-full h-1.5 bg-black/15 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
