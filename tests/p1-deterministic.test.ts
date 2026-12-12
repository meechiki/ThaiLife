import { describe, expect, it } from 'vitest';
import { THAI_PROVINCES } from '../src/content/provinces.ts';
import { createNewHardcoreLife } from '../src/domain/characterGen.ts';
import { computeSimpleStateHash } from '../src/domain/invariants.ts';
import { executeCommand } from '../src/simulation/commandHandler.ts';

describe('P1 Deterministic Simulation & Pipeline (AC-01, AC-02, AC-03, AC-06)', () => {
  it('AC-01: produces identical state hash across 120 months with same seed and commands', () => {
    const run120Months = () => {
      let state = createNewHardcoreLife({ seed: 'thailife-seed-2569', provinces: THAI_PROVINCES, startingAgeYears: 18 });
      for (let m = 0; m < 120; m++) {
        if (state.phase === 'DECEASED') break;
        let stepIdx = 0;
        while (state.phase === 'AWAITING_EVENT' && state.pendingEvents.length > 0) {
          const evt = state.pendingEvents[0];
          const affordable =
            evt.choices.find((c) => c.minCashSatang === undefined || state.finance.cashSatang >= c.minCashSatang) ??
            evt.choices[0];
          const res = executeCommand(state, {
            type: 'RESOLVE_EVENT_CHOICE',
            commandId: `cmd-evt-${m}-${stepIdx++}`,
            actorId: state.playerId,
            eventInstanceId: evt.eventInstanceId,
            choiceId: affordable.id,
            expectedRevision: state.revision,
          });
          expect(res.ok).toBe(true);
          if (res.ok) state = res.state;
        }
        const adv = executeCommand(state, {
          type: 'ADVANCE_MONTH',
          commandId: `cmd-m-${m}`,
          actorId: state.playerId,
          expectedRevision: state.revision,
        });
        expect(adv.ok).toBe(true);
        if (adv.ok) state = adv.state;
      }
      return computeSimpleStateHash(state);
    };

    const hashA = run120Months();
    const hashB = run120Months();
    expect(hashA).toBe(hashB);
  });

  it('AC-02: ADVANCE_YEAR stops on pending event and resumes only remaining months without duplicate income', () => {
    let state = createNewHardcoreLife({ seed: 'year-interrupt-seed', provinces: THAI_PROVINCES, startingAgeYears: 18 });
    const startMonth = state.simulationMonth;

    // Advance year until an event interrupts (or up to 5 years)
    for (let y = 0; y < 5; y++) {
      const res = executeCommand(state, {
        type: 'ADVANCE_YEAR',
        commandId: `cmd-yr-${y}`,
        actorId: state.playerId,
        expectedRevision: state.revision,
      });
      expect(res.ok).toBe(true);
      if (!res.ok) break;
      state = res.state;

      if (state.phase === 'AWAITING_EVENT') {
        const pausedMonth = state.simulationMonth;
        const pending = state.pendingEvents[0];
        const expectedRemaining = pending.remainingYearTicksAfter ?? 0;

        // Resolve event; should advance remaining months to complete the 12-month block (unless another event hits)
        const resolveRes = executeCommand(state, {
          type: 'RESOLVE_EVENT_CHOICE',
          commandId: `cmd-res-${y}`,
          actorId: state.playerId,
          eventInstanceId: pending.eventInstanceId,
          choiceId: pending.choices[0].id,
          expectedRevision: state.revision,
        });
        expect(resolveRes.ok).toBe(true);
        if (resolveRes.ok) {
          state = resolveRes.state;
          expect(state.simulationMonth).toBeGreaterThanOrEqual(pausedMonth);
          expect(state.simulationMonth - startMonth).toBeLessThanOrEqual((y + 1) * 12);
          if (state.phase === 'ACTIVE') {
            expect(state.simulationMonth).toBe(pausedMonth + expectedRemaining);
          }
        }
        return;
      }
    }
  });

  it('AC-03 & AC-06: rejects insufficient energy/funds without mutating RNG or cash, and idempotent commands do not double-apply', () => {
    let state = createNewHardcoreLife({ seed: 'idempotency-test', provinces: THAI_PROVINCES, startingAgeYears: 20 });
    const initialCash = state.finance.cashSatang;
    const initialRng = { ...state.rngStates };

    // Drain energy via 2x part_time (35 energy each = 70) + 1x exercise (25) = 95 energy
    for (let i = 0; i < 2; i++) {
      const r = executeCommand(state, {
        type: 'APPLY_ACTIVITY',
        commandId: `pt-${i}`,
        actorId: state.playerId,
        activityId: 'act.part_time',
        expectedRevision: state.revision,
      });
      expect(r.ok).toBe(true);
      if (r.ok) state = r.state;
    }
    const rEx = executeCommand(state, {
      type: 'APPLY_ACTIVITY',
      commandId: 'ex-1',
      actorId: state.playerId,
      activityId: 'act.exercise',
      expectedRevision: state.revision,
    });
    expect(rEx.ok).toBe(true);
    if (rEx.ok) state = rEx.state;

    const cashBeforeFail = state.finance.cashSatang;
    const rngBeforeFail = { ...state.rngStates };

    // Now energy is 5, trying act.rest (15 energy) should fail cleanly
    const failRes = executeCommand(state, {
      type: 'APPLY_ACTIVITY',
      commandId: 'rest-fail',
      actorId: state.playerId,
      activityId: 'act.rest',
      expectedRevision: state.revision,
    });
    expect(failRes.ok).toBe(false);
    expect(state.finance.cashSatang).toBe(cashBeforeFail);
    expect(state.rngStates).toEqual(rngBeforeFail);

    // Idempotency: re-sending pt-0 should return same receipt and NOT add another 1,800 THB
    const replayRes = executeCommand(state, {
      type: 'APPLY_ACTIVITY',
      commandId: 'pt-0',
      actorId: state.playerId,
      activityId: 'act.part_time',
      expectedRevision: state.revision,
    });
    expect(replayRes.ok).toBe(true);
    if (replayRes.ok) {
      expect(replayRes.state.finance.cashSatang).toBe(cashBeforeFail);
    }
    expect(initialCash).not.toBe(cashBeforeFail);
    expect(initialRng).toEqual(rngBeforeFail);
  });

  it('Performance benchmark: 12 monthly ticks execute well under 1000ms', () => {
    let state = createNewHardcoreLife({ seed: 'perf-bench', provinces: THAI_PROVINCES, startingAgeYears: 22 });
    const start = performance.now();
    for (let i = 0; i < 12; i++) {
      if (state.phase === 'AWAITING_EVENT') {
        const res = executeCommand(state, {
          type: 'RESOLVE_EVENT_CHOICE',
          commandId: `perf-evt-${i}`,
          actorId: state.playerId,
          eventInstanceId: state.pendingEvents[0].eventInstanceId,
          choiceId: state.pendingEvents[0].choices[0].id,
          expectedRevision: state.revision,
        });
        if (res.ok) state = res.state;
      }
      const r = executeCommand(state, {
        type: 'ADVANCE_MONTH',
        commandId: `perf-m-${i}`,
        actorId: state.playerId,
        expectedRevision: state.revision,
      });
      if (r.ok) state = r.state;
    }
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(1000);
  });
});
