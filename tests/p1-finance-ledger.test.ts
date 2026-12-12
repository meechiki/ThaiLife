import { describe, expect, it } from 'vitest';
import {
  calculateMonthlySsoOrGpfSatang,
  calculateMonthlyThaiIncomeTaxSatang,
  thbToSatang,
} from '../src/domain/money.ts';
import { THAI_PROVINCES } from '../src/content/provinces.ts';
import { createNewHardcoreLife } from '../src/domain/characterGen.ts';
import { verifyStateInvariants } from '../src/domain/invariants.ts';
import { executeCommand } from '../src/simulation/commandHandler.ts';

describe('P1 Finance, Ledger & Thai 2569 Tax/SSO (AC-05)', () => {
  it('calculates Thai 2569 SSO (capped at 750 THB) and GPF (3%) accurately in integer satang', () => {
    const privateLow = calculateMonthlySsoOrGpfSatang(thbToSatang(12_000), false);
    expect(privateLow).toBe(thbToSatang(600)); // 5% of 12,000

    const privateHigh = calculateMonthlySsoOrGpfSatang(thbToSatang(50_000), false);
    expect(privateHigh).toBe(thbToSatang(750)); // capped at 5% of 15,000

    const govGpf = calculateMonthlySsoOrGpfSatang(thbToSatang(30_000), true);
    expect(govGpf).toBe(thbToSatang(900)); // 3% of 30,000
  });

  it('calculates progressive Thai PIT withholding accurately', () => {
    // Low income (15,000/mo = 180,000/yr): after 90k expense + 60k allowance = 30k taxable -> 0% bracket
    const taxLow = calculateMonthlyThaiIncomeTaxSatang(thbToSatang(15_000), thbToSatang(750));
    expect(taxLow).toBe(0);

    // Higher income (50,000/mo = 600,000/yr): should withhold positive tax
    const taxHigh = calculateMonthlyThaiIncomeTaxSatang(thbToSatang(50_000), thbToSatang(750));
    expect(taxHigh).toBeGreaterThan(0);
    expect(Number.isInteger(taxHigh)).toBe(true);
  });

  it('reconciles ledger balanceAfterSatang with cashSatang after multiple months', () => {
    let state = createNewHardcoreLife({ seed: 'ledger-check', provinces: THAI_PROVINCES, startingAgeYears: 20 });
    for (let i = 0; i < 6; i++) {
      if (state.phase === 'AWAITING_EVENT') {
        const res = executeCommand(state, {
          type: 'RESOLVE_EVENT_CHOICE',
          commandId: `le-evt-${i}`,
          actorId: state.playerId,
          eventInstanceId: state.pendingEvents[0].eventInstanceId,
          choiceId: state.pendingEvents[0].choices[0].id,
          expectedRevision: state.revision,
        });
        if (res.ok) state = res.state;
      }
      const adv = executeCommand(state, {
        type: 'ADVANCE_MONTH',
        commandId: `le-m-${i}`,
        actorId: state.playerId,
        expectedRevision: state.revision,
      });
      if (adv.ok) state = adv.state;
      expect(verifyStateInvariants(state)).toEqual([]);
    }
  });
});
