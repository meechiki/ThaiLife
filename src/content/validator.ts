import { ACTIVITIES } from './activities.ts';
import { PRIVATE_CAREERS } from './careers.ts';
import { EDUCATION_PROGRAMS, SKILL_DEFINITIONS } from './education.ts';
import { LIFE_EVENTS } from './events.ts';
import { GOV_EXAMS, GOV_RANK_TREES } from './government.ts';
import { THAI_PROVINCES } from './provinces.ts';

export interface ContentValidationReport {
  valid: boolean;
  errors: string[];
  counts: {
    provinces: number;
    educationPrograms: number;
    skills: number;
    privateCareers: number;
    govExams: number;
    activities: number;
    events: number;
  };
}

export function validateAllContent(): ContentValidationReport {
  const errors: string[] = [];

  if (THAI_PROVINCES.length !== 77) {
    errors.push(`Expected 77 Thai provinces, found ${THAI_PROVINCES.length}`);
  }

  const degreeIds = new Set(EDUCATION_PROGRAMS.map((e) => e.id));
  const skillIds = new Set(SKILL_DEFINITIONS.map((s) => s.id));
  const eventIds = new Set(LIFE_EVENTS.map((e) => e.id));

  for (const edu of EDUCATION_PROGRAMS) {
    if (!Number.isInteger(edu.monthlyTuitionSatang) || edu.monthlyTuitionSatang < 0) {
      errors.push(`Education ${edu.id}: invalid monthlyTuitionSatang`);
    }
    if (edu.minAgeYears > edu.maxAgeYears) {
      errors.push(`Education ${edu.id}: minAgeYears > maxAgeYears`);
    }
    for (const reqId of edu.requiredDegreeIds) {
      if (!degreeIds.has(reqId)) {
        errors.push(`Education ${edu.id}: missing requiredDegreeId ${reqId}`);
      }
    }
  }

  for (const career of PRIVATE_CAREERS) {
    if (!skillIds.has(career.primarySkillId)) {
      errors.push(`Career ${career.id}: missing skill ${career.primarySkillId}`);
    }
    for (const reqId of career.requiredDegreeIds) {
      if (!degreeIds.has(reqId)) {
        errors.push(`Career ${career.id}: missing requiredDegreeId ${reqId}`);
      }
    }
    for (const lvl of career.levels) {
      if (!Number.isInteger(lvl.monthlySalarySatang) || lvl.monthlySalarySatang <= 0) {
        errors.push(`Career ${career.id} level ${lvl.title}: invalid salary`);
      }
    }
  }

  for (const exam of GOV_EXAMS) {
    if (!GOV_RANK_TREES[exam.rankTreeId]) {
      errors.push(`GovExam ${exam.id}: missing rankTree ${exam.rankTreeId}`);
    }
    for (const reqId of exam.requiredDegreeIds) {
      if (!degreeIds.has(reqId)) {
        errors.push(`GovExam ${exam.id}: missing requiredDegreeId ${reqId}`);
      }
    }
  }

  for (const act of ACTIVITIES) {
    if (!Number.isInteger(act.costSatang) || act.costSatang < 0) {
      errors.push(`Activity ${act.id}: invalid costSatang`);
    }
    if (act.skillXp && !skillIds.has(act.skillXp.skillId)) {
      errors.push(`Activity ${act.id}: missing skill ${act.skillXp.skillId}`);
    }
  }

  // Event validation & followUp cycle detection
  const followUpMap = new Map<string, string[]>();
  for (const evt of LIFE_EVENTS) {
    if (evt.weight < 0) {
      errors.push(`Event ${evt.id}: negative weight`);
    }
    if (evt.minAgeYears > evt.maxAgeYears) {
      errors.push(`Event ${evt.id}: minAgeYears > maxAgeYears`);
    }
    if (evt.choices.length === 0) {
      errors.push(`Event ${evt.id}: must have at least 1 choice`);
    }
    if (!evt.choices.some((c) => c.minCashSatang === undefined && !c.minStats)) {
      errors.push(`Event ${evt.id}: must have at least 1 free fallback choice (no minCashSatang)`);
    }
    const targets: string[] = [];
    for (const ch of evt.choices) {
      if (ch.effects.followUpEventId) {
        if (!eventIds.has(ch.effects.followUpEventId)) {
          errors.push(`Event ${evt.id} choice ${ch.id}: missing followUp ${ch.effects.followUpEventId}`);
        } else {
          targets.push(ch.effects.followUpEventId);
        }
      }
    }
    followUpMap.set(evt.id, targets);
  }

  // DFS cycle detection
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const hasCycle = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const nextId of followUpMap.get(id) ?? []) {
      if (hasCycle(nextId)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  };
  for (const id of eventIds) {
    if (hasCycle(id)) {
      errors.push(`Event chain cycle detected involving ${id}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      provinces: THAI_PROVINCES.length,
      educationPrograms: EDUCATION_PROGRAMS.length,
      skills: SKILL_DEFINITIONS.length,
      privateCareers: PRIVATE_CAREERS.length,
      govExams: GOV_EXAMS.length,
      activities: ACTIVITIES.length,
      events: LIFE_EVENTS.length,
    },
  };
}
