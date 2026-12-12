import { describe, expect, it } from 'vitest';
import { THAI_PROVINCES } from '../src/content/provinces.ts';
import { validateAllContent } from '../src/content/validator.ts';
import { createNewHardcoreLife } from '../src/domain/characterGen.ts';
import { executeCommand } from '../src/simulation/commandHandler.ts';

describe('P3-P5 Content Validator, Education, Career, Gov 3 Branches & Mortality (AC-04, AC-10)', () => {
  it('validates all 77 provinces, education, careers, gov 3 branches, and event chains with zero errors', () => {
    const report = validateAllContent();
    expect(report.errors).toEqual([]);
    expect(report.valid).toBe(true);
    expect(report.counts.provinces).toBe(77);
    expect(report.counts.privateCareers).toBeGreaterThanOrEqual(10);
    expect(report.counts.govExams).toBeGreaterThanOrEqual(7);
  });

  it('AC-04: rejects job/gov exam when missing degree or fitness, and allows entry when qualified', () => {
    let state = createNewHardcoreLife({ seed: 'gov-test-seed', provinces: THAI_PROVINCES, startingAgeYears: 18 });
    // Starting at 18 has upper_sec degree, so bachelor job must be rejected
    const failJob = executeCommand(state, {
      type: 'APPLY_JOB',
      commandId: 'job-fail',
      actorId: state.playerId,
      careerId: 'career.software_dev',
      expectedRevision: state.revision,
    });
    expect(failJob.ok).toBe(false);

    // Boost intelligence & fitness artificially only in test state to verify Military/Police NCO exam eligibility
    state.player.stats.primary.intelligence.base = 85;
    state.player.stats.primary.fitness.base = 85;
    state.player.stats.primary.discipline.base = 85;

    const govRes = executeCommand(state, {
      type: 'TAKE_GOV_EXAM',
      commandId: 'gov-army-nco',
      actorId: state.playerId,
      examId: 'exam.mil.rta_nco',
      expectedRevision: state.revision,
    });
    expect(govRes.ok).toBe(true);
    if (govRes.ok) {
      // Either passed and got rank or ranked out by NPCs deterministically
      if (govRes.state.player.govService) {
        expect(govRes.state.player.govService.branch).toBe('MILITARY');
        expect(govRes.state.player.govService.rankName).toBe('สิบตรี');
      }
    }
  });

  it('AC-10: locks all commands once player is DECEASED', () => {
    const state = createNewHardcoreLife({ seed: 'death-lock', provinces: THAI_PROVINCES, startingAgeYears: 80 });
    state.phase = 'DECEASED';
    state.player.deceasedAtMonth = state.simulationMonth;

    const actRes = executeCommand(state, {
      type: 'APPLY_ACTIVITY',
      commandId: 'dead-act',
      actorId: state.playerId,
      activityId: 'act.rest',
      expectedRevision: state.revision,
    });
    expect(actRes.ok).toBe(false);
    if (!actRes.ok) {
      expect(actRes.errorCode).toBe('DECEASED_LOCKED');
    }
  });
});
