import type { FinanceState, LedgerCategory, LedgerEntry } from './types.ts';

/**
 * All currency values are stored as integer satang (100 satang = 1 THB).
 */
export function thbToSatang(thb: number): number {
  return Math.round(thb * 100);
}

export function formatThb(satang: number): string {
  const baht = satang / 100;
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: satang % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(baht) + ' บาท';
}

export function recordLedgerTransaction(
  finance: FinanceState,
  params: {
    month: number;
    category: LedgerCategory;
    amountSatang: number;
    sourceId: string;
    description: string;
    txSeq: number;
  }
): FinanceState {
  const delta = Math.trunc(params.amountSatang)||0;
  const newCash = finance.cashSatang + delta;
  if(!Number.isFinite(params.amountSatang)||!Number.isSafeInteger(delta)||!Number.isSafeInteger(newCash))throw Error('Invalid currency transaction');
  const baseId=`tx-${params.month}-${params.txSeq}`;let transactionId=baseId,suffix=1;
  while(finance.ledger.some(e=>e.transactionId===transactionId))transactionId=baseId+'-'+suffix++;
  const entry: LedgerEntry = {
    transactionId,
    month: params.month,
    category: params.category,
    amountSatang: delta,
    balanceAfterSatang: newCash,
    sourceId: params.sourceId,
    description: params.description,
  };

  return {
    ...finance,
    cashSatang: newCash,
    ledger: [...finance.ledger.slice(-299), entry],
  };
}

/**
 * Thai 2569 Personal Income Tax (ภ.ง.ด.90/91) progressive brackets.
 * Monthly withholding estimates annualized income minus standard 50% expense deduction (max 100,000 THB)
 * and personal allowance (60,000 THB) + SSO paid.
 */
export function calculateMonthlyThaiIncomeTaxSatang(
  monthlyGrossSatang: number,
  monthlySsoSatang: number
): number {
  if (monthlyGrossSatang <= 0) return 0;

  const annualGrossThb = (monthlyGrossSatang * 12) / 100;
  const expenseDeductionThb = Math.min(100_000, annualGrossThb * 0.5);
  const personalAllowanceThb = 60_000;
  const annualSsoThb = (monthlySsoSatang * 12) / 100;

  const netTaxableThb = Math.max(0, annualGrossThb - expenseDeductionThb - personalAllowanceThb - annualSsoThb);

  const brackets: Array<{ limit: number; rate: number }> = [
    { limit: 150_000, rate: 0 },
    { limit: 300_000, rate: 0.05 },
    { limit: 500_000, rate: 0.1 },
    { limit: 750_000, rate: 0.15 },
    { limit: 1_000_000, rate: 0.2 },
    { limit: 2_000_000, rate: 0.25 },
    { limit: 5_000_000, rate: 0.3 },
    { limit: Infinity, rate: 0.35 },
  ];

  let prevLimit = 0;
  let annualTaxThb = 0;
  for (const b of brackets) {
    if (netTaxableThb <= prevLimit) break;
    const taxableInBracket = Math.min(netTaxableThb, b.limit) - prevLimit;
    annualTaxThb += taxableInBracket * b.rate;
    prevLimit = b.limit;
  }

  return Math.floor((annualTaxThb / 12) * 100);
}

/**
 * Thai Social Security (ประกันสังคม มาตรา 33): 5% of salary, capped at 15,000 THB base (750 THB/month)
 * or GPF (กบข.) 3% for government officials.
 */
export function calculateMonthlySsoOrGpfSatang(
  monthlySalarySatang: number,
  isGovernmentOfficial: boolean
): number {
  if (monthlySalarySatang <= 0) return 0;
  if (isGovernmentOfficial) {
    return Math.floor(monthlySalarySatang * 0.03); // กบข. 3%
  }
  const cappedBaseSatang = Math.min(monthlySalarySatang, thbToSatang(15_000));
  return Math.floor(cappedBaseSatang * 0.05); // ประกันสังคม 5% สูงสุด 750 บาท
}

/** Ledger window is retained for 300 transactions; verify only the available consecutive records. */
export function auditLedger(finance:FinanceState):string[]{
 const errors:string[]=[],seen=new Set<string>();let previous:number|undefined;
 for(const entry of finance.ledger){if(seen.has(entry.transactionId))errors.push('duplicate ledger id '+entry.transactionId);seen.add(entry.transactionId);
 if(!Number.isSafeInteger(entry.amountSatang)||!Number.isSafeInteger(entry.balanceAfterSatang))errors.push('invalid ledger currency');
 if(previous!==undefined&&previous+entry.amountSatang!==entry.balanceAfterSatang)errors.push('ledger continuity '+entry.transactionId);
 previous=entry.balanceAfterSatang;}
 if(previous!==undefined&&previous!==finance.cashSatang)errors.push('ledger closing balance');return errors;
}
