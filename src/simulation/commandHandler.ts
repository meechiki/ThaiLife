import { ACTIVITIES, activityEffectMultiplier, isActivityHardLimited, scaleActivityDelta } from '../content/activities.ts';
import { PRIVATE_CAREERS } from '../content/careers.ts';
import { EDUCATION_PROGRAMS, hasEquivalentDegree } from '../content/education.ts';
import { LIFE_EVENTS } from '../content/events.ts';
import { GOV_EXAMS, GOV_RANK_TREES } from '../content/government.ts';
import { getEffectiveStat } from '../domain/invariants.ts';
import { formatThb, recordLedgerTransaction, thbToSatang } from '../domain/money.ts';
import { nextRng } from '../domain/rng.ts';
import { getAgeInYears } from '../domain/time.ts';
import type {
  CommandReceipt,
  CommandResult,
  DomainEvent,
  ErrorCode,
  GameCommand,
  GameState,
  PrimaryStatKey,
  SecondaryStatKey,
  TimelineEntry,
} from '../domain/types.ts';
import { addSkillXp, advanceSingleMonth, applyStatDelta } from './monthlyPipeline.ts';

function fail(errorCode: ErrorCode, messageTh: string): CommandResult {
  return { ok: false, errorCode, messageTh };
}

function prependTimeline(timeline: readonly TimelineEntry[], entry: TimelineEntry): TimelineEntry[] {
  return [entry, ...timeline].slice(0, 120);
}

function succeed(state: GameState, commandId: string, summary: string, domainEvents: DomainEvent[]): CommandResult {
  const receipt: CommandReceipt = {
    commandId,
    revisionAfter: state.revision,
    summary,
    domainEvents,
  };
  const trimmedCommands = Object.entries(state.processedCommandIds).slice(-50);
  const nextState: GameState = {
    ...state,
    processedCommandIds: {
      ...Object.fromEntries(trimmedCommands),
      [commandId]: receipt,
    },
  };
  return { ok: true, state: nextState, domainEvents, receipt };
}

export function executeCommand(currentState: GameState, command: GameCommand): CommandResult {
  // Idempotency check
  const existingReceipt = currentState.processedCommandIds[command.commandId];
  if (existingReceipt) {
    return {
      ok: true,
      state: currentState,
      domainEvents: existingReceipt.domainEvents,
      receipt: existingReceipt,
    };
  }

  if (command.expectedRevision !== currentState.revision) {
    return fail('REVISION_CONFLICT', 'ข้อมูลเกมถูกอัปเดตไปแล้ว กรุณาลองใหม่อีกครั้ง');
  }

  if (currentState.phase === 'DECEASED') {
    return fail('DECEASED_LOCKED', 'ตัวละครเสียชีวิตแล้ว ไม่สามารถทำรายการต่อได้');
  }

  if (command.type === 'RESOLVE_EVENT_CHOICE') {
    return handleResolveEventChoice(currentState, command);
  }

  if (currentState.phase === 'AWAITING_EVENT' || currentState.pendingEvents.length > 0) {
    return fail('PENDING_EVENT_REQUIRED', 'กรุณาตัดสินใจเหตุการณ์ที่รออยู่ก่อนดำเนินการต่อ');
  }

  switch (command.type) {
    case 'APPLY_ACTIVITY':
      return handleApplyActivity(currentState, command);
    case 'ADVANCE_MONTH': {
      const res = advanceSingleMonth(currentState, 0);
      return succeed(res.state, command.commandId, 'ดำเนินเวลาไป 1 เดือน', res.domainEvents);
    }
    case 'ADVANCE_YEAR':
      return handleAdvanceYear(currentState, command.commandId, 12);
    case 'ENROLL_EDUCATION':
      return handleEnrollEducation(currentState, command);
    case 'APPLY_JOB':
      return handleApplyJob(currentState, command);
    case 'RESIGN_JOB':
      return handleResignJob(currentState, command.commandId);
    case 'TAKE_GOV_EXAM':
      return handleTakeGovExam(currentState, command);
  }
}

function handleAdvanceYear(state: GameState, commandId: string, maxMonths: number): CommandResult {
  let working = state;
  const allEvents: DomainEvent[] = [];

  for (let i = 0; i < maxMonths; i++) {
    const remaining = maxMonths - i - 1;
    const res = advanceSingleMonth(working, remaining);
    working = res.state;
    allEvents.push(...res.domainEvents);

    if (working.phase === 'AWAITING_EVENT' || working.phase === 'DECEASED') {
      break;
    }
  }

  return succeed(working, commandId, 'ดำเนินเวลาแบบรายปี', allEvents);
}

function handleResolveEventChoice(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'RESOLVE_EVENT_CHOICE' }>
): CommandResult {
  const pending = currentState.pendingEvents.find((e) => e.eventInstanceId === command.eventInstanceId);
  if (!pending) {
    return fail('NO_PENDING_EVENT', 'ไม่พบเหตุการณ์ที่รอการตัดสินใจ');
  }

  const choice = pending.choices.find((c) => c.id === command.choiceId);
  if (!choice) {
    return fail('NOT_FOUND', 'ไม่พบตัวเลือกที่ระบุ');
  }

  if (choice.minCashSatang !== undefined && currentState.finance.cashSatang < choice.minCashSatang) {
    return fail('INSUFFICIENT_FUNDS', `เงินสดไม่พอ (ต้องการ ${formatThb(choice.minCashSatang)})`);
  }

  let state = structuredClone(currentState);
  const eff = choice.effects;
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);

  if (eff.cashDeltaSatang) {
    state.finance = recordLedgerTransaction(state.finance, {
      month: state.simulationMonth,
      category: 'EVENT',
      amountSatang: eff.cashDeltaSatang,
      sourceId: pending.eventId,
      description: `${pending.title}: ${choice.label}`,
      txSeq: 90,
    });
  }

  if (eff.statDeltas) {
    for (const [k, delta] of Object.entries(eff.statDeltas)) {
      if (delta !== undefined) {
        state = applyStatDelta(state, k as PrimaryStatKey | SecondaryStatKey, delta);
      }
    }
  }

  if (eff.skillXpDeltas) {
    for (const [skillId, xp] of Object.entries(eff.skillXpDeltas)) {
      state = addSkillXp(state, skillId, xp);
    }
  }

  if (eff.addConditionId === 'cond.sprained_ankle') {
    state.player.health.conditions.push({
      id: 'cond.sprained_ankle',
      name: 'ข้อเท้าแพลง',
      severity: 'MILD',
      startedMonth: state.simulationMonth,
      remainingMonths: 2,
      blocksPhysicalActivities: true,
      monthlyTreatmentCostSatang: thbToSatang(300),
    });
  }

  state.timeline = prependTimeline(state.timeline, {
    id: `tl-evt-${state.simulationMonth}-${state.timeline.length}`,
    month: state.simulationMonth,
    ageYears,
    type: 'EVENT',
    title: pending.title,
    detail: eff.logText,
  });

  // Check follow-up event chain
  const remainingTicks = pending.remainingYearTicksAfter ?? 0;
  if (eff.followUpEventId) {
    const followDef = LIFE_EVENTS.find((e) => e.id === eff.followUpEventId);
    if (followDef) {
      state.pendingEvents = [
        {
          eventInstanceId: `evti-${state.simulationMonth}-${followDef.id}`,
          eventId: followDef.id,
          triggeredMonth: state.simulationMonth,
          title: followDef.title,
          description: followDef.description,
          choices: followDef.choices,
          remainingYearTicksAfter: remainingTicks,
        },
      ];
      state.phase = 'AWAITING_EVENT';
      state.revision += 1;
      return succeed(state, command.commandId, eff.logText, [{ type: 'EVENT', message: eff.logText }]);
    }
  }

  state.pendingEvents = [];
  state.phase = 'ACTIVE';
  state.revision += 1;

  // Resume remaining year ticks if interrupted during ADVANCE_YEAR
  if (remainingTicks > 0) {
    for (let i = 0; i < remainingTicks; i++) {
      const rem = remainingTicks - i - 1;
      const res = advanceSingleMonth(state, rem);
      state = res.state;
      if (state.phase === 'AWAITING_EVENT' || state.phase === 'DECEASED') {
        break;
      }
    }
  }

  return succeed(state, command.commandId, eff.logText, [{ type: 'EVENT', message: eff.logText }]);
}

function handleApplyActivity(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'APPLY_ACTIVITY' }>
): CommandResult {
  const act = ACTIVITIES.find((a) => a.id === command.activityId);
  if (!act) return fail('NOT_FOUND', 'ไม่พบกิจกรรมที่เลือก');

  const ageYears = getAgeInYears(currentState.simulationMonth, currentState.player.birthMonth);
  if (ageYears < act.minAgeYears || ageYears > act.maxAgeYears) {
    return fail('AGE_REQUIREMENT_NOT_MET', `กิจกรรมนี้สำหรับอายุ ${act.minAgeYears}–${act.maxAgeYears} ปี`);
  }

  const usedCount = currentState.player.activityCountsThisMonth[act.id] ?? 0;
  const multiplier = activityEffectMultiplier(act, usedCount);
  if (multiplier === 0 && isActivityHardLimited(act)) {
    return fail('MONTHLY_LIMIT_REACHED', `ทำกิจกรรม "${act.nameTh}" ครบโควตา ${act.maxPerMonth} ครั้ง/เดือนแล้ว`);
  }

  if (act.blocksWhenInjured && currentState.player.health.conditions.some((c) => c.blocksPhysicalActivities)) {
    return fail('BLOCKED_BY_HEALTH', 'มีอาการบาดเจ็บอยู่ ไม่สามารถทำกิจกรรมใช้แรงกายนี้ได้');
  }

  // Repeat sessions after the monthly benefit cap are free and have no side effects.
  if (multiplier === 0) {
    const message = 'ทำกิจกรรมนี้แล้ว แต่เดือนนี้ได้รับผลเต็มที่แล้ว (ไม่เสียเงิน)';
    return succeed(currentState, command.commandId, message, [{type:'ACTIVITY', message}]);
  }

  if (currentState.finance.cashSatang < act.costSatang) {
    return fail('INSUFFICIENT_FUNDS', `เงินสดไม่พอ (ต้องการ ${formatThb(act.costSatang)})`);
  }

  // Atomic execution
  let state = structuredClone(currentState);
  state.player.activityCountsThisMonth[act.id] = usedCount + 1;

  if (act.costSatang > 0) {
    state.finance = recordLedgerTransaction(state.finance, {
      month: state.simulationMonth,
      category: 'ACTIVITY',
      amountSatang: -act.costSatang,
      sourceId: act.id,
      description: `ค่ากิจกรรม: ${act.nameTh}`,
      txSeq: usedCount + 10,
    });
  }

  if (act.cashRewardSatang && act.cashRewardSatang > 0) {
    state.finance = recordLedgerTransaction(state.finance, {
      month: state.simulationMonth,
      category: 'ACTIVITY',
      amountSatang: act.cashRewardSatang,
      sourceId: act.id,
      description: `รายได้เสริม: ${act.nameTh}`,
      txSeq: usedCount + 20,
    });
  }

  for (const [k, d] of Object.entries(act.statDeltas)) {
    if (d !== undefined) {
      state = applyStatDelta(state, k as PrimaryStatKey | SecondaryStatKey, scaleActivityDelta(d, multiplier));
    }
  }

  if (act.skillXp) {
    state = addSkillXp(state, act.skillXp.skillId, scaleActivityDelta(act.skillXp.xp, multiplier));
  }
  if (act.fatigueDelta) {
    state.player.health.fatigue = Math.max(0, Math.min(100, state.player.health.fatigue + scaleActivityDelta(act.fatigueDelta, multiplier)));
  }
  if (act.fitnessDelta) {
    state.player.health.fitness = Math.max(0, Math.min(100, state.player.health.fitness + scaleActivityDelta(act.fitnessDelta, multiplier)));
  }

  state.revision += 1;
  const visibleStats = [['health','สุขภาพ'], ['happiness','ความสุข'], ['appearance','รูปลักษณ์'], ['intelligence','ความฉลาด']] as const;
  const changes = visibleStats.flatMap(([key,label]) => {
    const delta = getEffectiveStat(state,key) - getEffectiveStat(currentState,key);
    return delta === 0 ? [] : [label + ' ' + (delta > 0 ? '+' : '') + delta];
  });
  const message = act.nameTh + ' สำเร็จ' + (changes.length ? ' · ' + changes.join(' · ') : ' · ค่าสถานะหลักไม่เปลี่ยน') + (multiplier < 1 ? ' (ผลลดลงจากการทำซ้ำ)' : '');
  return succeed(state, command.commandId, message, [{type:'ACTIVITY', message}]);
}

function handleEnrollEducation(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'ENROLL_EDUCATION' }>
): CommandResult {
  if (currentState.player.education.currentEnrollment) {
    return fail('INVALID_STATE', 'กำลังศึกษาอยู่ในหลักสูตรอื่นแล้ว');
  }
  const prog = EDUCATION_PROGRAMS.find((p) => p.id === command.programId);
  if (!prog) return fail('NOT_FOUND', 'ไม่พบหลักสูตรที่เลือก');

  if (currentState.player.education.completedDegreeIds.includes(prog.id)) {
    return fail('INVALID_STATE', 'สำเร็จการศึกษาหลักสูตรนี้ไปแล้ว');
  }

  const ageYears = getAgeInYears(currentState.simulationMonth, currentState.player.birthMonth);
  if (ageYears < prog.minAgeYears || ageYears > prog.maxAgeYears) {
    return fail('AGE_REQUIREMENT_NOT_MET', `หลักสูตรนี้สำหรับอายุ ${prog.minAgeYears}–${prog.maxAgeYears} ปี`);
  }

  for (const req of prog.requiredDegreeIds) {
    if (!hasEquivalentDegree(currentState.player.education.completedDegreeIds, req)) {
      return fail('MISSING_PREREQUISITE', 'วุฒิการศึกษาพื้นฐานยังไม่ครบตามเกณฑ์');
    }
  }

  const intel = getEffectiveStat(currentState, 'intelligence');
  if (intel < prog.minIntelligence) {
    return fail('MISSING_PREREQUISITE', `ค่าความฉลาดไม่ถึงเกณฑ์รับเข้า (ต้องการ ${prog.minIntelligence})`);
  }

  if (command.useStudentLoan && !prog.allowsStudentLoan) {
    return fail('INVALID_STATE', 'หลักสูตรนี้ไม่รองรับการกู้ กยศ.');
  }

  if (!command.useStudentLoan && currentState.finance.cashSatang < prog.monthlyTuitionSatang) {
    return fail('INSUFFICIENT_FUNDS', `เงินสดไม่พอจ่ายค่าเทอมเดือนแรก (${formatThb(prog.monthlyTuitionSatang)})`);
  }

  const state = structuredClone(currentState);
  state.player.education.currentEnrollment = {
    programId: prog.id,
    enrolledMonth: state.simulationMonth,
    monthsCompleted: 0,
    gpa: 3.0,
    attendance: 95,
    usesStudentLoan: command.useStudentLoan,
  };
  state.timeline = prependTimeline(state.timeline, {
    id: `tl-edu-${state.simulationMonth}-${state.timeline.length}`,
    month: state.simulationMonth,
    ageYears,
    type: 'EDUCATION',
    title: `เข้าศึกษาต่อ: ${prog.nameTh}`,
    detail: command.useStudentLoan ? 'ใช้สิทธิ์กู้ยืม กยศ.' : 'ชำระค่าเล่าเรียนด้วยตนเอง',
  });
  state.revision += 1;
  return succeed(state, command.commandId, `เข้าศึกษา ${prog.nameTh}`, [
    { type: 'EDUCATION', message: `เข้าศึกษาต่อ "${prog.nameTh}" เรียบร้อย` },
  ]);
}

function handleApplyJob(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'APPLY_JOB' }>
): CommandResult {
  const ageYears = getAgeInYears(currentState.simulationMonth, currentState.player.birthMonth);
  if (ageYears < 18) {
    return fail('AGE_REQUIREMENT_NOT_MET', 'ต้องมีอายุ 18 ปีขึ้นไปจึงจะสมัครงานเต็มเวลาได้');
  }

  const career = PRIVATE_CAREERS.find((c) => c.id === command.careerId);
  if (!career) return fail('NOT_FOUND', 'ไม่พบตำแหน่งงานที่เลือก');

  for (const req of career.requiredDegreeIds) {
    if (!hasEquivalentDegree(currentState.player.education.completedDegreeIds, req)) {
      return fail('MISSING_PREREQUISITE', 'ขาดวุฒิการศึกษาที่ตำแหน่งงานกำหนด');
    }
  }

  const skillLvl = currentState.player.skills[career.primarySkillId]?.level ?? 0;
  if (skillLvl < career.minSkillLevel) {
    return fail('MISSING_PREREQUISITE', `ทักษะสายงานยังไม่ถึงเกณฑ์ขั้นต่ำ (ต้องการระดับ ${career.minSkillLevel})`);
  }

  const state = structuredClone(currentState);
  // Seeded competition vs NPC applicants
  const roll = nextRng(state.rngStates.npc);
  state.rngStates.npc = roll.nextState;

  const comm = getEffectiveStat(state, 'communication');
  const intel = getEffectiveStat(state, 'intelligence');
  const playerScore = skillLvl * 0.6 + comm * 0.25 + intel * 0.15 + roll.value * 20;
  const marketDifficulty = 45 + state.world.unemploymentRate * 400;

  if (playerScore < marketDifficulty) {
    state.revision += 1;
    return succeed(state, command.commandId, `ไม่ผ่านการคัดเลือกงาน ${career.nameTh}`, [
      { type: 'CAREER', message: `ไม่ผ่านการสัมภาษณ์ "${career.nameTh}" (คะแนนแข่งขัน ${Math.round(playerScore)}/${Math.round(marketDifficulty)})` },
    ]);
  }

  // Record previous job if switching
  if (state.player.employment) {
    state.player.workHistory.push({
      title: state.player.employment.careerId,
      organization: state.player.employment.companyName,
      startedMonth: state.player.employment.startedMonth,
      endedMonth: state.simulationMonth,
      endReason: 'SWITCHED',
    });
  }
  state.player.govService = undefined;

  const entryLevel = career.levels[0];
  state.player.employment = {
    careerId: career.id,
    levelIndex: 0,
    companyName: `บริษัท ${career.sector} ไทย จำกัด`,
    monthlySalarySatang: entryLevel.monthlySalarySatang,
    startedMonth: state.simulationMonth,
    performanceScore: 75,
  };
  state.timeline = prependTimeline(state.timeline, {
    id: `tl-job-${state.simulationMonth}-${state.timeline.length}`,
    month: state.simulationMonth,
    ageYears,
    type: 'CAREER',
    title: `ได้งานใหม่: ${entryLevel.title}`,
    detail: `${career.nameTh} เงินเดือน ${formatThb(entryLevel.monthlySalarySatang)}`,
  });
  state.revision += 1;

  return succeed(state, command.commandId, `ได้งาน ${entryLevel.title}`, [
    { type: 'CAREER', message: `ยินดีด้วย! คุณผ่านการคัดเลือกเข้าทำงาน "${entryLevel.title}"` },
  ]);
}

function handleResignJob(currentState: GameState, commandId: string): CommandResult {
  if (!currentState.player.employment && !currentState.player.govService) {
    return fail('INVALID_STATE', 'ยังไม่มีงานประจำให้ลาออก');
  }
  const state = structuredClone(currentState);
  const ageYears = getAgeInYears(state.simulationMonth, state.player.birthMonth);

  if (state.player.govService) {
    const g = state.player.govService;
    state.player.workHistory.push({
      title: `${g.rankName} (${g.positionTitle})`,
      organization: g.agencyName,
      startedMonth: g.joinedMonth,
      endedMonth: state.simulationMonth,
      endReason: 'RESIGNED',
    });
    state.player.govService = undefined;
  } else if (state.player.employment) {
    const e = state.player.employment;
    state.player.workHistory.push({
      title: e.careerId,
      organization: e.companyName,
      startedMonth: e.startedMonth,
      endedMonth: state.simulationMonth,
      endReason: 'RESIGNED',
    });
    state.player.employment = undefined;
  }

  state.timeline = prependTimeline(state.timeline, {
    id: `tl-resign-${state.simulationMonth}-${state.timeline.length}`,
    month: state.simulationMonth,
    ageYears,
    type: 'CAREER',
    title: 'ลาออกจากงานประจำ',
    detail: 'ยุติสัญญาจ้างงานและเงินเดือนประจำ',
  });
  state.revision += 1;
  return succeed(state, commandId, 'ลาออกจากงานแล้ว', [{ type: 'CAREER', message: 'ลาออกจากงานประจำเรียบร้อยแล้ว' }]);
}

function handleTakeGovExam(
  currentState: GameState,
  command: Extract<GameCommand, { type: 'TAKE_GOV_EXAM' }>
): CommandResult {
  const exam = GOV_EXAMS.find((e) => e.id === command.examId);
  if (!exam) return fail('NOT_FOUND', 'ไม่พบประกาศสอบราชการที่เลือก');

  const ageYears = getAgeInYears(currentState.simulationMonth, currentState.player.birthMonth);
  if (ageYears < exam.minAgeYears || ageYears > exam.maxAgeYears) {
    return fail('AGE_REQUIREMENT_NOT_MET', `เกณฑ์อายุสำหรับสนามสอบนี้คือ ${exam.minAgeYears}–${exam.maxAgeYears} ปี`);
  }

  for (const req of exam.requiredDegreeIds) {
    if (!hasEquivalentDegree(currentState.player.education.completedDegreeIds, req)) {
      return fail('MISSING_PREREQUISITE', 'วุฒิการศึกษาไม่ตรงตามประกาศรับสมัคร');
    }
  }

  const intel = getEffectiveStat(currentState, 'intelligence');
  const fitness = getEffectiveStat(currentState, 'fitness');
  if (intel < exam.minIntelligence) {
    return fail('MISSING_PREREQUISITE', `คะแนนความรู้/ความฉลาดยังไม่ถึงเกณฑ์ขั้นต่ำ (${exam.minIntelligence})`);
  }
  if (fitness < exam.minFitness) {
    return fail('MISSING_PREREQUISITE', `สมรรถภาพร่างกายยังไม่ผ่านเกณฑ์สอบ (${exam.minFitness})`);
  }

  const state = structuredClone(currentState);
  const disc = getEffectiveStat(state, 'discipline');
  const lawSkill = state.player.skills['skill.law']?.level ?? 0;

  const roll = nextRng(state.rngStates.npc);
  state.rngStates.npc = roll.nextState;

  const playerScore = intel * 0.4 + disc * 0.2 + fitness * 0.25 + lawSkill * 0.15 + roll.value * 15;

  // Simulate NPC applicant pool deterministically
  let betterApplicants = 0;
  for (let i = 0; i < exam.applicantPoolSize; i++) {
    const npcRoll = nextRng(state.rngStates.npc);
    state.rngStates.npc = npcRoll.nextState;
    const npcScore = 45 + npcRoll.value * 45;
    if (npcScore > playerScore) {
      betterApplicants += 1;
    }
  }

  const playerRank = betterApplicants + 1;
  if (playerRank > exam.openSlots) {
    state.revision += 1;
    return succeed(state, command.commandId, `สอบไม่ติดอันดับที่รับ (${playerRank}/${exam.openSlots})`, [
      {
        type: 'GOVERNMENT',
        message: `สอบได้อันดับที่ ${playerRank} (รับเพียง ${exam.openSlots} อัตรา) — ไม่ผ่านการบรรจุในรอบนี้`,
      },
    ]);
  }

  const rankTree = GOV_RANK_TREES[exam.rankTreeId];
  const initialRank = rankTree[0];

  state.player.employment = undefined;
  state.player.govService = {
    branch: exam.branch,
    subBranch: exam.subBranch,
    agencyId: exam.agencyId,
    agencyName: exam.agencyName,
    track: exam.track,
    rankIndex: 0,
    rankId: initialRank.id,
    rankName: initialRank.nameTh,
    positionTitle: exam.positionTitle,
    joinedMonth: state.simulationMonth,
    monthsInRank: 0,
    totalServiceMonths: 0,
    baseSalarySatang: initialRank.baseSalarySatang,
    positionAllowanceSatang: initialRank.allowanceSatang,
    performanceScore: 78,
    disciplinaryPoints: 0,
  };

  state.timeline = prependTimeline(state.timeline, {
    id: `tl-gov-${state.simulationMonth}-${state.timeline.length}`,
    month: state.simulationMonth,
    ageYears,
    type: 'GOVERNMENT',
    title: `สอบบรรจุติดอันดับที่ ${playerRank}: ${exam.agencyName}`,
    detail: `บรรจุในยศ/ระดับ "${initialRank.nameTh}" ตำแหน่ง ${exam.positionTitle}`,
  });
  state.revision += 1;

  return succeed(state, command.commandId, `สอบติดอันดับที่ ${playerRank}`, [
    {
      type: 'GOVERNMENT',
      message: `ยินดีด้วย! สอบติดอันดับที่ ${playerRank}/${exam.openSlots} บรรจุเป็น ${initialRank.nameTh} (${exam.agencyName})`,
    },
  ]);
}
