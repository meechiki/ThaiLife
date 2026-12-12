import {assetTotal} from '../../domain/assetInventory.ts';
import { formatThb } from '../../domain/money.ts';
import { formatThaiDate } from '../../domain/time.ts';
import type { GameState } from '../../domain/types.ts';

interface FinancePanelProps {
  state: GameState;
}

export function FinancePanel({ state }: FinancePanelProps) {
  const { finance } = state;
  const totalDebt = finance.loans.reduce((sum, l) => sum + l.principalRemainingSatang, 0);

  return (
    <div className="space-y-3">
      <section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-3">การเงินส่วนบุคคลและภาษี (พ.ศ. {finance.taxYearSummary.buddhistYear})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="text-xs text-[var(--text-muted)]">เงินสดคงเหลือ</div>
            <div className="text-base font-bold text-[var(--accent-green)]">
              {formatThb(finance.cashSatang)}
            </div>
          </div>
          <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="text-xs text-[var(--text-muted)]">หนี้สินคงเหลือ (กยศ./สินเชื่อ)</div>
            <div className="text-base font-bold text-[var(--danger)]">{formatThb(totalDebt)}</div>
          </div>
          <div className="p-3 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)]">
            <div className="text-xs text-[var(--text-muted)]">รายได้สะสมปี พ.ศ. {finance.taxYearSummary.buddhistYear}</div>
            <div className="text-base font-bold">{formatThb(finance.taxYearSummary.grossIncomeSatang)}</div>
          </div>
        </div>

        <div className="mt-3 p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] text-sm space-y-1"><p>เงินฝากธนาคาร: <strong>{formatThb(finance.bankDepositSatang)}</strong></p><p>มูลค่าทรัพย์สินสุทธิ (รวมการลงทุน): <strong>{formatThb(finance.cashSatang+finance.bankDepositSatang+assetTotal(state)-totalDebt)}</strong></p></div>
        <div className="mt-3 p-2.5 rounded bg-[var(--bg-surface-alt)] border border-[var(--border-pixel)] text-xs flex flex-wrap gap-4">
          <span>
            ภาษีหัก ณ ที่จ่ายสะสม: <strong>{formatThb(finance.taxYearSummary.withheldTaxSatang)}</strong>
          </span>
          <span>
            ประกันสังคม / กบข. สะสม: <strong>{formatThb(finance.taxYearSummary.ssoPaidSatang)}</strong>
          </span>
        </div>
      </section>

      <section className="pixel-card p-3 sm:p-4">
        <h2 className="text-base font-bold mb-2">สมุดบัญชีรายรับ-รายจ่าย (Ledger ล่าสุด)</h2>
        <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
          {[...finance.ledger].reverse().slice(0, 60).map((entry) => (
            <div
              key={entry.transactionId}
              className="p-2 rounded bg-[var(--bg-surface-alt)] border border-black/15 flex justify-between items-center gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate">{entry.description}</div>
                <div className="text-[var(--text-muted)]">{formatThaiDate(entry.month)}</div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`font-bold ${
                    entry.amountSatang >= 0 ? 'text-[var(--accent-green)]' : 'text-[var(--danger)]'
                  }`}
                >
                  {entry.amountSatang >= 0 ? '+' : ''}
                  {formatThb(entry.amountSatang)}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  คงเหลือ {formatThb(entry.balanceAfterSatang)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
