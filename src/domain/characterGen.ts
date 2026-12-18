import {givenNames,MALE_NAMES,FEMALE_NAMES,SURNAMES,NICKNAMES,npcFullName} from './thaiNames.ts';
import {ensureFamilyTree} from './familyTree.ts';
import {ensureCore,appearanceScore} from './coreStats.ts';
import { ensureHousehold } from './family.ts';
import { thbToSatang } from './money.ts';
import { hashSeed, pickOne, pickWeighted, rngInt } from './rng.ts';
import type {
  GameState,
  Gender,
  PrimaryStatKey,
  ProvinceDefinition,
  SecondaryStatKey,
  StatValue,
  WealthTier,
} from './types.ts';

const TRAITS = ['ขยันอดทน', 'หัวไว', 'รักสงบ', 'กล้าได้กล้าเสีย', 'มีน้ำใจ', 'ช่างสังเกต', 'รักครอบครัว', 'มุ่งมั่น'];
export const SKIN_TONES = ['#F5D0B5', '#E8B896', '#D49E7A', '#B87D58'];
export const HAIR_STYLES = ['short_neat', 'side_part', 'bob_cut', 'long_straight', 'curly', 'middle_part', 'undercut', 'wolf_cut', 'man_bun', 'wavy', 'ponytail', 'bun'];
export const HAIR_COLORS = ['#1F1B18', '#3B2820', '#4A3525'];

const WEALTH_WEIGHTS: Array<{ tier: WealthTier; weight: number; initialCashThb: number; parentJob: string }> = [
  { tier:'VERY_POOR', weight:10, initialCashThb:200, parentJob:'รับจ้างไม่ประจำ' },
  { tier: 'POOR', weight: 30, initialCashThb: 3_000, parentJob: 'รับจ้างทั่วไป' },
  { tier: 'LOW_INCOME', weight: 35, initialCashThb: 25_000, parentJob: 'พนักงานโรงงาน / ค้าขายย่อย' },
  { tier: 'MIDDLE', weight: 18, initialCashThb: 100_000, parentJob: 'พนักงานบริษัท / ข้าราชการ' },
  { tier: 'WEALTHY', weight: 6, initialCashThb: 500_000, parentJob: 'เจ้าของกิจการ' },
  { tier: 'TYCOON', weight: 1, initialCashThb: 1_500_000, parentJob: 'ผู้บริหารระดับสูง / นักลงทุน' },
];

export interface LifeCustomization {
 firstName?:string;lastName?:string;nickname?:string;gender?:Gender;provinceId?:string;skinTone?:string;hairStyle?:string;hairColor?:string;
}
export function validateLifeCustomization(input:LifeCustomization,provinces:readonly ProvinceDefinition[]):LifeCustomization{
 const out:LifeCustomization={};
 for(const key of ['firstName','lastName','nickname'] as const){
  const value=input[key];if(value===undefined||value.trim()==='')continue;
  const trimmed=value.trim().normalize('NFC');if(trimmed.length>(key==='nickname'?24:60)||! /^[\p{L}\p{M}][\p{L}\p{M}\s'-]*$/u.test(trimmed)||/[\r\n\t]/.test(trimmed))throw Error('ชื่อไม่ถูกต้อง กรุณาใช้ตัวอักษรและเว้นวรรคตามปกติ');out[key]=trimmed.replace(/ +/g,' ');
 }
 if(input.gender!==undefined){if(!['MALE','FEMALE','NON_BINARY'].includes(input.gender))throw Error('เพศไม่ถูกต้อง');out.gender=input.gender;}
 if(input.provinceId!==undefined){if(!provinces.some(p=>p.id===input.provinceId))throw Error('จังหวัดไม่ถูกต้อง');out.provinceId=input.provinceId;}
 for(const [key,values] of [['skinTone',SKIN_TONES],['hairStyle',HAIR_STYLES],['hairColor',HAIR_COLORS]] as const){const v=input[key];if(v!==undefined){if(!values.includes(v))throw Error('รูปลักษณ์ไม่ถูกต้อง');out[key]=v;}}
 return out;
}
export interface CreateLifeOptions {
  seed: string;
  provinces: readonly ProvinceDefinition[];
  customization?: LifeCustomization;
  startingAgeYears?: number; // Default 0 (birth), or 18 for Vertical Slice
}

export function createNewHardcoreLife(options: CreateLifeOptions): GameState {
  const startAge = options.startingAgeYears ?? 0;
  const custom=validateLifeCustomization(options.customization??{},options.provinces);
  let rngWorld = hashSeed(`${options.seed}:world`);
  let rngEvent = hashSeed(`${options.seed}:event`);
  let rngNpc = hashSeed(`${options.seed}:npc`);

  const genderPick = pickOne(rngNpc, ['MALE', 'FEMALE', 'NON_BINARY'] as const);
  rngNpc = genderPick.nextState;
  const gender: Gender = custom.gender??genderPick.item;

  const firstPool = givenNames(gender);
  const fnPick = pickOne(rngNpc, firstPool);
  rngNpc = fnPick.nextState;
  const lnPick = pickOne(rngNpc, SURNAMES);
  rngNpc = lnPick.nextState;
  const nnPick = pickOne(rngNpc, NICKNAMES);
  rngNpc = nnPick.nextState;

  const provPick = pickOne(rngWorld, options.provinces);
  rngWorld = provPick.nextState;

  const province=options.provinces.find(p=>p.id===custom.provinceId)??provPick.item;
  const firstName=custom.firstName??fnPick.item,lastName=custom.lastName??lnPick.item,nickname=custom.nickname??nnPick.item;
  const wealthPick = pickWeighted(rngWorld, WEALTH_WEIGHTS, (w) => w.weight);
  rngWorld = wealthPick.nextState;
  const wealth = wealthPick.item ?? WEALTH_WEIGHTS[2];

  const skinPick = pickOne(rngNpc, SKIN_TONES);
  rngNpc = skinPick.nextState;
  const hairPick = pickOne(rngNpc, HAIR_STYLES);
  rngNpc = hairPick.nextState;
  const hairColorPick = pickOne(rngNpc, HAIR_COLORS);
  rngNpc = hairColorPick.nextState;
  const traitPick = pickOne(rngNpc, TRAITS);
  rngNpc = traitPick.nextState;

  const rollStat = (min: number, max: number): StatValue => {
    const r = rngInt(rngNpc, min, max);
    rngNpc = r.nextState;
    return { base: r.value, modifier: 0 };
  };

  const primary: Record<PrimaryStatKey, StatValue> = {
    health: rollStat(65, 95),
    happiness: rollStat(55, 85),
    intelligence: rollStat(35, 85),
    appearance: rollStat(35, 85),
    fitness: rollStat(40, 80),
    discipline: rollStat(35, 80),
    charisma: rollStat(35, 80),
    reputation: { base: 50, modifier: 0 },
    stress: { base: 10, modifier: 0 },
    energy: { base: 100, modifier: 0 },
  };

  const secondary: Record<SecondaryStatKey, StatValue> = {
    strength: rollStat(30, 75),
    endurance: rollStat(30, 75),
    agility: rollStat(30, 75),
    leadership: rollStat(25, 75),
    creativity: rollStat(25, 75),
    communication: rollStat(30, 75),
    financialLiteracy: rollStat(20, 65),
    technicalSkill: rollStat(20, 65),
    integrity: rollStat(50, 90),
    resilience: rollStat(35, 80),
  };

  const rollHidden = (): number => {
    const r = rngInt(rngNpc, 1, 100);
    rngNpc = r.nextState;
    return r.value;
  };

  const initialCashSatang = startAge < 18 ? 0 : thbToSatang(wealth.initialCashThb);
  const simulationMonth = startAge * 12;

  const fatherNamePick = pickOne(rngNpc, MALE_NAMES);
  rngNpc = fatherNamePick.nextState;
  const motherNamePick = pickOne(rngNpc, FEMALE_NAMES);
  rngNpc = motherNamePick.nextState;

  const state: GameState = {
    worldId: `world-${hashSeed(options.seed).toString(16)}`,
    seed: options.seed,
    playerId: 'player-1',
    simulationMonth,
    revision: 1,
    phase: 'ACTIVE',
    rngStates: {
      world: rngWorld,
      event: rngEvent,
      npc: rngNpc,
    },
    pendingEvents: [],
    eventCooldowns: {},
    triggeredUniqueEvents: [],
    processedCommandIds: {},
    player: {
      id: 'player-1',
      birthMonth: 0,
      identity: {
        firstName,
        lastName,
        nickname,
        gender,
        birthProvinceId: province.id,
        currentProvinceId: province.id,
        wealthTier: wealth.tier,
      },
      appearance: {
        skinTone: custom.skinTone??skinPick.item,
        hairStyle: custom.hairStyle??hairPick.item,
        hairColor: custom.hairColor??hairColorPick.item,
        eyeStyle: 'normal',
        outfitId: startAge >= 18 ? 'casual_adult' : 'casual_kid',
      },
      stats: {
        primary,
        secondary,
        hidden: {
          luck: rollHidden(),
          genetics: rollHidden(),
          diseaseRisk: rollHidden(),
          naturalTalent: rollHidden(),
        },
      },
      traits: [traitPick.item],
      education: {
        transcripts: [],
        completedDegreeIds: startAge >= 18 ? ['edu.kindergarten', 'edu.primary', 'edu.lower_sec', 'edu.upper_sec'] : [],
      },
      skills: {},
      workHistory: [],
      health: {
        conditions: [],
        fatigue: 0,
        fitness: primary.fitness.base,
      },
      activityCountsThisMonth: {},
    },
    world: {
      economyIndex: 100,
      costOfLivingIndex: 100,
      unemploymentRate: 0.015,
      depositInterestRate: 0.015,
      loanInterestRate: 0.06,
      npcCohortSize: 100,
    },
    finance: {
      cashSatang: initialCashSatang,
      bankDepositSatang: 0,
      loans: [],
      ledger: [
        {
          transactionId: `tx-${simulationMonth}-0`,
          month: simulationMonth,
          category: 'INITIAL',
          amountSatang: initialCashSatang,
          balanceAfterSatang: initialCashSatang,
          sourceId: 'birth.wealth',
          description: 'เงินส่วนตัวเมื่อเริ่มชีวิต',
        },
      ],
      taxYearSummary: {
        buddhistYear: 2569 + Math.floor(simulationMonth / 12),
        grossIncomeSatang: 0,
        ssoPaidSatang: 0,
        withheldTaxSatang: 0,
      },
    },
    social: {
      relationships: [
        {
          personId: 'npc-father',
          name: `${fatherNamePick.item} ${lastName}`,
          relation: 'FATHER',
          ageMonths: (startAge + 28) * 12,
          affinity: 75,
          memories: [`ประกอบอาชีพ${wealth.parentJob}`],
          alive: true,
        },
        {
          personId: 'npc-mother',
          name: `${motherNamePick.item} ${lastName}`,
          relation: 'MOTHER',
          ageMonths: (startAge + 26) * 12,
          affinity: 80,
          memories: ['ดูแลครอบครัวตั้งแต่เกิด'],
          alive: true,
        },
      ],
    },
    timeline: [
      {
        id: `tl-init-${simulationMonth}`,
        month: simulationMonth,
        ageYears: startAge,
        type: 'LIFE',
        title: startAge === 0 ? 'ลืมตาดูโลก!' : 'เริ่มต้นชีวิตวัยผู้ใหญ่',
        detail: `${firstName} ${lastName} (${nickname}) เกิดที่จังหวัด${province.nameTh} ฐานะครอบครัวระดับ ${wealth.tier} (Realistic)`,
      },
    ],
  };
  for(const p of state.social.relationships){p.gender=p.relation==='FATHER'?'MALE':'FEMALE';p.name=npcFullName(state,p.personId,p.gender,state.player.identity.lastName);}
  if(startAge===0){const variant=rngInt(rngNpc,1,100);if(variant.value<=10){state.social.relationships=state.social.relationships.filter(r=>r.relation!=='FATHER');state.timeline[0].detail+=' · ครอบครัวแม่เลี้ยงเดี่ยว';}else if(variant.value<=15){state.social.relationships=state.social.relationships.filter(r=>r.relation!=='MOTHER');state.timeline[0].detail+=' · ครอบครัวพ่อเลี้ยงเดี่ยว';}}
  ensureHousehold(state);
  ensureFamilyTree(state);
  const core=ensureCore(state);state.player.stats.primary.appearance.base=appearanceScore(core);
  return state;
}
