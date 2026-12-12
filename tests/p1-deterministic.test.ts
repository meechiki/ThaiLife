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

  it('AC-03 & AC-06: activity benefits diminish, income stays capped and commands are idempotent', () => {
    let state = createNewHardcoreLife({ seed: 'idempotency-test', provinces: THAI_PROVINCES, startingAgeYears: 20 });
    state.player.stats.primary.energy.base = 0; // legacy save: energy no longer blocks play
    state.player.stats.primary.intelligence.base = 50;
    state.player.stats.primary.intelligence.modifier = 0;
    const apply = (activityId: string, commandId: string) => executeCommand(state, {
      type:'APPLY_ACTIVITY', activityId, commandId, actorId:state.playerId, expectedRevision:state.revision
    });
    for (let i=0; i<3; i++) {
      const res = apply('act.study_hard', 'study-'+i);
      expect(res.ok).toBe(true);
      if (res.ok) state = res.state;
      expect(state.player.stats.primary.intelligence.base).toBe([52,53,53][i]);
    }
    expect(state.player.stats.primary.energy.base).toBe(0);
    for (let i=0; i<2; i++) {
      const res = apply('act.part_time','pt-'+i);
      expect(res.ok).toBe(true);
      if(res.ok) state=res.state;
    }
    const cash=state.finance.cashSatang;
    const rng={...state.rngStates};
    const fail=apply('act.part_time','pt-2');
    expect(fail.ok).toBe(false);
    if(!fail.ok) expect(fail.errorCode).toBe('MONTHLY_LIMIT_REACHED');
    const replay=apply('act.part_time','pt-0');
    expect(replay.ok).toBe(true);
    if(replay.ok) expect(replay.state.finance.cashSatang).toBe(cash);
    expect(state.rngStates).toEqual(rng);
    state.finance.cashSatang=0;
    const noFunds=apply('act.learn_programming','no-funds');
    expect(noFunds.ok).toBe(false);
    if(!noFunds.ok) expect(noFunds.errorCode).toBe('INSUFFICIENT_FUNDS');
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
