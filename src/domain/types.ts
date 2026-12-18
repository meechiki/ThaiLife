export const CURRENT_SCHEMA_VERSION = 2;
export const CURRENT_ENGINE_VERSION = '0.17.0';
export const CURRENT_CONTENT_VERSION = '2569.17.0';

export type GamePhase = 'ACTIVE' | 'AWAITING_EVENT' | 'DECEASED';

export type PrimaryStatKey =
  | 'health'
  | 'happiness'
  | 'intelligence'
  | 'appearance'
  | 'fitness'
  | 'discipline'
  | 'charisma'
  | 'reputation'
  | 'stress'
  | 'energy';

export type SecondaryStatKey =
  | 'strength'
  | 'endurance'
  | 'agility'
  | 'leadership'
  | 'creativity'
  | 'communication'
  | 'financialLiteracy'
  | 'technicalSkill'
  | 'integrity'
  | 'resilience';

export type HiddenStatKey = 'luck' | 'genetics' | 'diseaseRisk' | 'naturalTalent';

export type WealthTier = 'VERY_POOR' | 'POOR' | 'LOW_INCOME' | 'MIDDLE' | 'WEALTHY' | 'TYCOON';
export type Gender = 'MALE' | 'FEMALE' | 'NON_BINARY';
export type RegionId = 'NORTH' | 'NORTHEAST' | 'CENTRAL' | 'EAST' | 'WEST' | 'SOUTH' | 'BANGKOK';

export interface StatValue {
  base: number;
  modifier: number; // Temporary or equipment/condition modifier
}

export interface RngStreams {
  world: number;
  event: number;
  npc: number;
}

export interface SaveEnvelope {
  schemaVersion: number;
  contentVersion: string;
  engineVersion: string;
  saveId: string;
  revision: number;
  checksum: string;
  updatedAtIso: string;
  snapshot: GameState;
}

export interface GameState {
  worldId: string;
  seed: string;
  playerId: string;
  simulationMonth: number; // Integer months since world epoch (0 = Jan 2569 / 2026)
  revision: number;
  phase: GamePhase;
  rngStates: RngStreams;
  pendingEvents: PendingEventInstance[];
  eventCooldowns: Record<string, number>; // eventId -> lastTriggeredMonth
  triggeredUniqueEvents: string[];
  processedCommandIds: Record<string, CommandReceipt>;
  player: Person;
  world: WorldState;
  finance: FinanceState;
  social: SocialState;
  timeline: TimelineEntry[];
  ancestors?: {name:string;age:number;timeline:TimelineEntry[]}[];
}

export interface Person {
  id: string;
  birthMonth: number;
  identity: {
    firstName: string;
    lastName: string;
    nickname: string;
    gender: Gender;
    birthProvinceId: string;
    currentProvinceId: string;
    wealthTier: WealthTier;
  };
  appearance: {
    skinTone: string;
    hairStyle: string;
    hairColor: string;
    eyeStyle: string;
    outfitId: string;
  };
  stats: {
    primary: Record<PrimaryStatKey, StatValue>;
    secondary: Record<SecondaryStatKey, StatValue>;
    hidden: Record<HiddenStatKey, number>;
  };
  traits: string[];
  education: {
    currentEnrollment?: EnrollmentRecord;
    transcripts: TranscriptRecord[];
    completedDegreeIds: string[];
    admission?:Record<string,{route:string;month:number;score:number;accepted:boolean}>;
  };
  skills: Record<string, { xp: number; level: number; peakXp?:number; lastPracticeMonth?:number }>;
  core?: CoreStats;
  annualActivityCounts?: {year:number;counts:Record<string,number>};
  annualHomePractice?: {year:number;usedXp:Record<string,number>};
  routines?: Record<string,TrainingRoutine>;
  favoriteActivities?:string[];
  sportsRecord?:Record<string,{rank:number;medals:number[];matches:number}>;
  datingPreference?:'MALE'|'FEMALE'|'ANY';
  pregnancy?:{partnerId:string;dueMonth:number;carrier:'PLAYER'|'PARTNER'};
  achievements?:{month:number;name:string;skillId:string;result:string}[];
  lifestyle?: Lifestyle;
  lifestyleEffects?:{health:number;happiness:number;appearance:number};
  employment?: EmploymentContract;
  specialSkills?:Record<string,number>;
  specialFame?:Record<string,number>;
  entertainment?:EntertainmentRecord;
  leagueImpact?:Record<string,number>;
  leaguePersonalMatches?:Record<string,{careerId:string;clubId:string;year:number;role:'starter'|'reserve'|'injured';position?:string}>;
  leagueMoves?:{clubId:string;leagueId:string;effectiveYear:number}[];
  leagueHistory?:{leagueId:string;clubId:string;year:number;rank:number;points:number}[];
  careerMilestones?:PendingEventInstance[];
  govGeneralPassed?:boolean;
  govExamStage?:Record<string,{cycle:number;passed:boolean;score:number}>;
  nationalTeam?:Record<string,{selectedMonth:number;endMonth:number;appearances:number;medals:number}>;
  specialOffers?:SpecialCareerOffer[];
  clubExperience?:Record<string,number>;
  universityClubExperience?:Record<string,number>;
  specialNextSigningMonth?:number;
  careerExtras?: CareerExtras;
  licenses?:string[];
  pensionSatang?:number;
  interviewPrep?:{careerId:string;month:number;bonus:number};
  legalHistory?: {month:number;title:string;fineSatang:number}[];
  legalCase?:{kind:'CIVIL'|'CRIMINAL';dueMonth:number;lawyer:boolean;claimSatang:number};
  custodyUntil?:number;
  transport?:{mode:'PUBLIC'|'WALK'|'OWN';assetId?:string};
  creator?: Record<string,{followers:number;posts:number;lastPostYear:number;incomeSatang:number;lastPostMonth?:number;topic?:string;sponsorUntil?:number;reputation?:number;verified?:boolean;lastReplyMonth?:number;lastEngageMonth?:number;lastInboxMonth?:number;engagement?:number;following?:string[];unreadMessages?:number;inactive?:boolean;lastStatusMonth?:number;lastResult?:string}>;
  celebrity?:CelebrityState;
  workHistory: WorkHistoryRecord[];
  govService?: GovernmentServiceRecord;
  health: {
    conditions: HealthConditionInstance[];
    fatigue: number; // 0-100 short-term fatigue
    fitness: number; // 0-100 long-term physical fitness
    criticalMonths?: number; // consecutive monthly ticks at zero effective health; optional for older saves
  };
  activityCountsThisMonth: Record<string, number>;
  deceasedAtMonth?: number;
  causeOfDeathKey?: string;
}

export type CelebrityContactRole='MANAGER'|'INDUSTRY_PEER'|'FAN'|'JOURNALIST'|'SPONSOR'|'RIVAL';
export interface CelebrityManager {
  id:string;
  name:string;
  negotiation:number;
  publicity:number;
  monthlyFeeSatang:number;
  revenueSharePercent:number;
  affinity:number;
  hiredMonth:number;
}
export interface CelebritySponsorOffer {
  id:string;
  brand:string;
  category:string;
  monthlyPaySatang:number;
  durationMonths:number;
  minPublicImage:number;
  exclusivity:string;
  expiresMonth:number;
  negotiated?:boolean;
}
export interface CelebritySponsorContract extends CelebritySponsorOffer {
  startedMonth:number;
  endMonth:number;
  active:boolean;
  cancelledReason?:string;
}
export interface CelebrityState {
  fame:number;
  publicImage:number;
  credibility:number;
  notoriety:number;
  engagement:number;
  lastPublicActivityMonth:number;
  lastCrisisActionMonth?:number;
  manager?:CelebrityManager;
  sponsorOffers:CelebritySponsorOffer[];
  sponsors:CelebritySponsorContract[];
  contactIds:string[];
  eventHistory:string[];
}

export type Lifestyle='FRUGAL'|'BASIC'|'NORMAL'|'COMFORTABLE'|'LUXURY'|'ELITE';
export type Diet='BALANCED'|'PROTEIN'|'GAIN'|'MAINTAIN'|'UNSTRUCTURED';
export type CoreStatKey='appearance'|'health'|'intelligence'|'happiness';
export interface TrainingRoutine {activityId:string;days:number;minutes:number;familyPaid:boolean;startedMonth:number}
export interface CoreStats {
 naturalAppearance:number; cosmeticAdjustment:number; skin:number; clothing:number; hair:number;
 heightCm:number; adultHeightCm:number; weightKg:number; fatPercent:number; muscleKg?:number; flexibility:number; diet:Diet;
 learning:number; knowledge:number; analysis:number; memory:number; focus:number;
}
export interface CareerExtras {
  partTime?: { jobId:string; startedMonth:number; hoursPerDay?:number; daysPerWeek?:number };
  freelance?: { jobId:string; acceptedMonth:number; recurring?:boolean };
  business?: { businessId:string; startedMonth:number; manager:boolean; balanceSatang?:number; employees?:number; branches?:number; stock?:number; marketing?:number; revenueSatang?:number; costSatang?:number;priceFactor?:number;competition?:number;unitsSold?:number };
  internship?:{startedMonth:number;remainingMonths:number;programId:string};
  internshipCompleted?:number;
  freelanceCompleted:number;
  freelanceReputation:number;
  paidLeave?:{year:number;daysUsed:number};
  workActionsMonth?:number;
  workActions?:string[];
}
export type CareerAction = 'START_PARTTIME'|'QUIT_PARTTIME'|'ACCEPT_FREELANCE'|'ACCEPT_RECURRING'|'CANCEL_FREELANCE'|'OPEN_BUSINESS'|'CLOSE_BUSINESS'|'HIRE_MANAGER'|'FIRE_MANAGER'|'HIRE_STAFF'|'FIRE_STAFF'|'EXPAND_BRANCH'|'BUY_STOCK'|'MARKET_BUSINESS'|'WITHDRAW_PROFIT'|'FUND_BUSINESS'|'START_INTERNSHIP'|'QUIT_INTERNSHIP'|'WORK_HARD'|'REST'|'ASK_RAISE';
export interface SchoolClubMembership {name:string;joinedMonth:number;role:'MEMBER'|'VICE'|'PRESIDENT';level:number;lastSettledMonth?:number}
export interface EnrollmentRecord {
  programId: string;
  enrolledMonth: number;
  monthsCompleted: number;
  gpa: number;
  attendance: number; // 0-100
  popularityBonus?:number;
  club?:string;
  clubs?:SchoolClubMembership[];
  academicIssues?:{id:string;term:number;kind:'0'|'ร'|'มส.';resolved:boolean}[];
  termResults?:{term:number;gpa:number;attendance:number}[];
  usesStudentLoan: boolean; // กยศ.
  fundingSource?: 'FAMILY' | 'SELF' | 'SCHOLARSHIP' | 'LOAN';
}

export interface TranscriptRecord {
  programId: string;
  completedMonth: number;
  finalGpa: number;
  graduated: boolean;
}

export interface EntertainmentRecord {headshotMonth?:number;agentId?:string;fans:number;works:{id:string;careerId:string;name:string;kind:string;month:number;quality:number;streams:number;royaltiesSatang:number;chartRank?:number;paySatang:number}[];band?:{name:string;contractId:string;members:{name:string;role:string;bond:number}[]};awards:number;}
export interface SpecialCareerOffer {replacesContractId?:string;transferFeeSatang?:number;agencyId?:string;clubId?:string;leagueId?:string;id:string;careerId:string;organization:string;mode:'SPORT'|'SOLO'|'GROUP'|'ARTIST';years:number;annualFeeSatang:number;monthlySalarySatang:number;expiresMonth:number;source:'AUDITION'|'SCOUT';score:number;}
export interface SpecialCareerContract extends SpecialCareerOffer {signedMonth:number;endMonth:number;yearsPaid:number;}
export interface EmploymentContract {
  priorExperienceMonths?:number;
  specialContract?:SpecialCareerContract;
  employerId?:string;
  lastBonusYear?:number;
  lastRaiseMonth?:number;
  careerId: string;
  levelIndex: number;
  companyName: string;
  hoursPerWeek?:number;
  monthlySalarySatang: number;
  startedMonth: number;
  performanceScore: number; // 0-100
}

export interface WorkHistoryRecord {
  careerId?:string;
  title: string;
  organization: string;
  startedMonth: number;
  endedMonth: number;
  endReason: 'RESIGNED' | 'LAID_OFF' | 'PROMOTED' | 'RETIRED' | 'DECEASED' | 'SWITCHED' | 'CONTRACT_ENDED';
}

export type GovBranch = 'CIVIL' | 'MILITARY' | 'POLICE';
export type GovTrack = 'CIVIL_GENERAL' | 'NON_COMMISSIONED' | 'COMMISSIONED';

export interface GovernmentServiceRecord {
  rankTreeId?:string;
  branch: GovBranch;
  subBranch?: 'ARMY' | 'NAVY' | 'AIR_FORCE' | 'POLICE' | 'CIVIL';
  agencyId: string;
  agencyName: string;
  track: GovTrack;
  rankIndex: number;
  rankId: string;
  rankName: string;
  positionTitle: string;
  joinedMonth: number;
  monthsInRank: number;
  totalServiceMonths: number;
  baseSalarySatang: number;
  positionAllowanceSatang: number;
  performanceScore: number; // 0-100
  disciplinaryPoints: number;
}

export interface HealthConditionInstance {
  id: string;
  name: string;
  severity: 'MILD' | 'MODERATE' | 'SEVERE';
  startedMonth: number;
  remainingMonths: number;
  chronic?:boolean;
  blocksPhysicalActivities: boolean;
  monthlyTreatmentCostSatang: number;
}

export interface WorldState {
  economyIndex: number;       // 100 = baseline
  costOfLivingIndex: number;  // 100 = baseline
  unemploymentRate: number;   // e.g. 0.015 = 1.5%
  depositInterestRate: number;// annual rate e.g. 0.015
  loanInterestRate: number;   // annual rate e.g. 0.06
  npcCohortSize: number;
  macroEconomy?: {year:number;fuelIndex:number;utilityIndex:number;goodsIndex:number;serviceIndex:number;demandIndex:number;history:{year:number;inflation:number;fuelIndex:number;utilityIndex:number;goodsIndex:number;demandIndex:number}[];employers:Record<string,{active:boolean;year:number;profitMargin:number}>;regionalShock:{provinceId:string;kind:'FLOOD'|'SLOWDOWN';year:number}|null};
  annualEconomy?: {year:number; regime:'NORMAL'|'BOOM'|'RECESSION'|'RECOVERY'; inflation:number; wageIndex:number; vehicleIndex:number; propertyIndex:number};
}

export type LedgerCategory =
  | 'INITIAL'
  | 'SALARY'
  | 'FREELANCE'
  | 'BUSINESS'
  | 'ALLOWANCE'
  | 'TAX'
  | 'SSO'
  | 'EDUCATION'
  | 'LIVING'
  | 'LOAN_DISBURSE'
  | 'LOAN_REPAY'
  | 'INTEREST'
  | 'HEALTH'
  | 'ACTIVITY'
  | 'ASSET'
  | 'EVENT';

export interface LedgerEntry {
  transactionId: string;
  month: number;
  category: LedgerCategory;
  amountSatang: number; // positive = inflow, negative = outflow
  balanceAfterSatang: number;
  sourceId: string;
  description: string;
}

export interface LoanContract {
  id: string;
  type: 'STUDENT_LOAN' | 'PERSONAL_LOAN';
  principalRemainingSatang: number;
  annualInterestRate: number;
  monthlyPaymentSatang: number;
  inGracePeriod: boolean;
  missedPayments: number;
  collateralAssetId?:string;
  consecutiveMissed?:number;
}

export type AssetKind='VALUABLE'|'HOUSE'|'CONDO'|'LAND'|'CAR'|'MOTORCYCLE'|'BICYCLE'|'BOAT'|'PLANE'|'HELICOPTER';
export interface OwnedAsset {id:string;offerId:string;kind:AssetKind;name:string;detail:string;icon:string;valueSatang:number;acquiredMonth:number;provinceId?:string;rentedOut?:boolean;condition?:number;mileage?:number;modelYear?:number;source:'PURCHASE'|'GIFT'}
export interface FinanceState {
  housing?:{mode:'FAMILY'|'RENT'|'OWN'|'SHELTER';assetId?:string;rentType?:'ROOM'|'CONDO'|'HOUSE'|'DORM'|'STUDIO'|'TOWNHOME'|'DETACHED'|'PENTHOUSE'|'MANSION'};
  insurance?:{health?:boolean;vehicleIds?:string[];propertyIds?:string[]};
  assets?: OwnedAsset[];
  holdings?: Record<string,number>;
  stockCost?:Record<string,{costSatang:number;realizedSatang:number;estimated?:boolean}>;
  market?: Record<string,{price:number;history:number[];revenueSatang?:number;profitSatang?:number;debtSatang?:number;equitySatang?:number;news?:string;bankrupt?:boolean;distressMonths?:number}>;
  cashSatang: number;
  bankDepositSatang: number;
  loans: LoanContract[];
  ledger: LedgerEntry[];
  taxYearSummary: {
    buddhistYear: number;
    grossIncomeSatang: number;
    ssoPaidSatang: number;
    withheldTaxSatang: number;
  };
}

export interface NpcLoan {assetId:string;principalSatang:number;annualRate:number;paymentSatang:number;missed:number}
export interface NpcPlayerLoan {principalSatang:number;originalSatang:number;issuedMonth:number;dueMonth:number;lastPaymentMonth?:number;status:'ACTIVE'|'OVERDUE'|'PAID'|'WRITTEN_OFF'}
export type NpcTrait='SAVER'|'SPENDER'|'AMBITIOUS'|'SOCIABLE'|'CAUTIOUS';
export interface NpcMemory {month:number;kind:'HELP'|'LOAN'|'REPAY'|'DEFAULT'|'CELEBRATION'|'VISIT'|'DECLINE'|'INTERACTION';text:string}
export interface NpcPersonalFinance {
  lastSettledMonth?:number;
  monthlyExpensesSatang:number;
  householdContributionSatang:number;
  playerContributionSatang:number;
  debtSatang:number;
  assets:OwnedAsset[];
  loans:NpcLoan[];
  housing:'FAMILY'|'RENT'|'OWN';
  happiness:number;
  illness?:{name:string;remainingMonths:number;monthlyCostSatang:number};
  lastHelpMonth?:number;
  playerLoan?:NpcPlayerLoan;
}
export interface NpcDimensions {diligence:number;frugality:number;ambition:number;risk:number;honesty:number;sociability:number;responsibility:number}
export interface NpcHistoryEntry {month:number;ageMonths:number;kind:'CAREER'|'FINANCE'|'FAMILY'|'HEALTH'|'SOCIAL'|'LIFE';text:string}
export interface IndependentHousehold {id:string;adultIds:string[];childIds:string[];cashSatang:number;debtSatang:number;incomeSatang:number;expenseSatang:number;lastSettledMonth?:number;active:boolean}
export interface NpcSocialBond {a:string;b:string;affinity:number;sinceMonth:number;lastChangedMonth:number}
export interface RelationshipEdge {
  personId: string;
  name: string;
  relation: 'FATHER' | 'MOTHER' | 'SIBLING' | 'FRIEND' | 'PARTNER' | 'COLLEAGUE' | 'PET' | 'SPOUSE' | 'CHILD' | 'GRANDCHILD' | 'EX_PARTNER' | 'RELATIVE';
  ageMonths: number;
  affinity: number; // -100 to 100
  memories: string[];
  alive: boolean;
  gender?: Gender;
  species?: 'DOG' | 'CAT' | 'RABBIT' | 'HAMSTER' | 'BIRD' | 'FISH';
  breed?:string;
  petTraining?:number;
  gifts?:OwnedAsset[];
  occupation?: string;
  contextId?:string;
  friendshipConfirmed?:boolean;
  contextRole?:'CLASSMATE'|'TEACHER'|'COWORKER'|'BOSS';
  celebrityRole?:CelebrityContactRole;
  looks?:number;
  smarts?:number;
  compatibility?:number;
  relationshipStartedMonth?:number;
  savingsSatang?:number;
  personalFinance?:NpcPersonalFinance;
  lifeTrait?:NpcTrait;
  dimensions?:NpcDimensions;
  lifeHistory?:NpcHistoryEntry[];
  independentHouseholdId?:string;
  estateSettledMonth?:number;
  lifeGoal?:'BUILD_SAVINGS'|'BUY_VEHICLE'|'BUY_HOME'|'RETIREMENT';
  trust?:number;
  lifeMemories?:NpcMemory[];
  monthlyIncomeSatang?: number;
  personality?: 'KIND' | 'STRICT' | 'FRUGAL' | 'SUPPORTIVE' | 'BUSY';
  health?: number;
  educationStage?:string;
  parentId?:string;
  kinship?:'PATERNAL_GRANDFATHER'|'PATERNAL_GRANDMOTHER'|'MATERNAL_GRANDFATHER'|'MATERNAL_GRANDMOTHER'|'AUNT_UNCLE'|'COUSIN'|'STEP_PARENT'|'SIBLING_SPOUSE'|'NIECE_NEPHEW';
  familyParentIds?:string[];
  familyPartnerId?:string;
  familyPartnerSince?:number;
  caregiver?:boolean;
  datingPreference?:'MALE'|'FEMALE'|'ANY';
  cohabiting?:boolean;
  childPath?:'UNIVERSITY'|'VOCATIONAL'|'WORK';
  childCareer?:string;
  childSupport?:boolean;
  custody?:'PLAYER'|'SHARED';
  autonomousLife?: {employment?:'EMPLOYED'|'UNEMPLOYED'|'RETIRED'; jobChangedMonth?:number; previousIncomeSatang?:number; educationPath?:'UNIVERSITY'|'VOCATIONAL'|'WORK'; married?:boolean; children?:number};
}
export interface HouseholdState {
  cashSatang: number;
  monthlyIncomeSatang: number;
  monthlyExpensesSatang: number;
  baseExpensesSatang?:number;
  debtSatang: number;
  requestCounts: Record<string, number>;
}
export type RelationshipAction = 'TALK' | 'ADVICE' | 'OUTING' | 'ASK_MONEY' | 'HELP' | 'PLAY' | 'FEED' | 'VET' | 'APOLOGIZE';
export interface SocialState {
  relationships: RelationshipEdge[];
  household?: HouseholdState;
  familyTreeVersion?:number;
  independentHouseholds?:Record<string,IndependentHousehold>;
  npcSocialBonds?:Record<string,NpcSocialBond>;
  familyBonds?:Record<string,number>;
  caregiverId?:string;
  parentRelationship?: {status:'TOGETHER'|'SEPARATED'; changedMonth:number};
}

export interface TimelineEntry {
  id: string;
  month: number;
  ageYears: number;
  type: 'LIFE' | 'EDUCATION' | 'CAREER' | 'GOVERNMENT' | 'FINANCE' | 'HEALTH' | 'EVENT' | 'SYSTEM';
  title: string;
  detail: string;
}

export interface PendingEventInstance {
  eventInstanceId: string;
  personPreview?:RelationshipEdge;
  specialOfferPreview?:SpecialCareerOffer;
  milestonePreview?:{kind:'promotion'|'government'|'scholarship'|'national'|'award';rows:{label:string;value:string}[]};
  calendarDay?:number;
  eventId: string;
  triggeredMonth: number;
  title: string;
  description: string;
  choices: EventChoice[];
  remainingYearTicksAfter?: number; // Set when interrupted during ADVANCE_YEAR
}

export interface EventChoice {
  id: string;
  label: string;
  minCashSatang?: number;
  minStats?: Partial<Record<PrimaryStatKey, number>>;
  effects: EventEffect;
}

export interface EventEffect {
  statDeltas?: Partial<Record<PrimaryStatKey | SecondaryStatKey, number>>;
  skillXpDeltas?: Record<string, number>;
  cashDeltaSatang?: number;
  memoryNote?: string;
  addConditionId?: string;
  followUpEventId?: string;
  logText: string;
  educationChoice?: string;
  routineOffer?: string;
  clubAction?:{name:string;trial?:boolean};
  captainClub?:string;
  sportScholarship?:{programId:string;skillId:string};
  sportDraft?:string;
  specialOfferAction?:{action:'SIGN'|'DECLINE'|'LATER'|'REVIEW'|'NEGOTIATE';offerId:string};
  giftAssetId?: string;
  meetPerson?:RelationshipEdge;
  relationshipChange?: {personId:string;delta:number};
  targetAffinity?:number;
  targetHealth?:number;
  targetMemory?:string;
  npcAid?:{personId:string;amountSatang:number};
  npcLoan?:{personId:string;amountSatang:number};
  npcGift?:{personId:string;amountSatang:number;fromHousehold?:boolean};
  npcMemory?:{personId:string;kind:NpcMemory['kind'];text:string;trustDelta?:number};
  attendanceDelta?:number;
  assetChange?:{id:string;conditionDelta:number};
  businessChange?:{stockDelta?:number;marketingDelta?:number;balanceDelta?:number};
  celebrityDelta?:{fame?:number;publicImage?:number;credibility?:number;notoriety?:number;engagement?:number;followers?:number;managerAffinity?:number;cancelSponsor?:boolean};
  freelanceReputationDelta?:number;
  legalCaseStart?:{kind:'CIVIL'|'CRIMINAL';claimSatang:number};
  childSupportId?:string;
  performanceDelta?:number;
  condition?:{id:string;name:string;months:number;costSatang:number};
  financialRelief?: 'FAMILY'|'FRUGAL'|'BANK'|'ACCEPT';
}

// Content Definitions
export interface ProvinceDefinition {
  id: string;
  nameTh: string;
  regionId: RegionId;
  costMultiplier: number; // e.g., 1.25 for Bangkok, 0.85 for rural
}

export interface EducationProgram {
  id: string;
  nameTh: string;
  level: 'KINDERGARTEN' | 'PRIMARY' | 'LOWER_SEC' | 'UPPER_SEC' | 'VOCATIONAL' | 'HIGHER_VOCATIONAL' | 'SPECIALIZED' | 'BACHELOR' | 'MASTER' | 'DOCTORATE';
  durationMonths: number;
  monthlyTuitionSatang: number;
  minAgeYears: number;
  maxAgeYears: number;
  requiredDegreeIds: string[];
  minIntelligence: number;
  allowsStudentLoan: boolean; // กยศ.
  schoolType?: string;
  track?: string;
  qualificationId?: string;
  studyHoursPerWeek?:number;
  field?:string;
}

export interface CareerLevel {
  requiredDegreeId?:string;
  title: string;
  monthlySalarySatang: number;
  minExperienceMonths: number;
  minSkillLevel: number;
}

export interface CareerDefinition {
  id: string;
  nameTh: string;
  sector: 'TECH' | 'BUSINESS' | 'HEALTHCARE' | 'SERVICE' | 'CREATIVE' | 'GENERAL';
  requiredDegreeIds: string[];
  primarySkillId: string;
  minSkillLevel: number;
  requiredField?:string;
  appearanceWeight?:number;
  requiredLicense?:string;
  openingsPerYear: number;
  levels: CareerLevel[];
}

export interface GovRankDefinition {
  id: string;
  nameTh: string;
  baseSalarySatang: number;
  allowanceSatang: number;
  minMonthsInRank: number;
  minPerformance: number;
  minFitness?: number;
  requiresDegreeId?: string;
}

export interface GovExamDefinition {
  id: string;
  branch: GovBranch;
  subBranch: 'ARMY' | 'NAVY' | 'AIR_FORCE' | 'POLICE' | 'CIVIL';
  track: GovTrack;
  agencyId: string;
  agencyName: string;
  positionTitle: string;
  minAgeYears: number;
  maxAgeYears: number;
  requiredDegreeIds: string[];
  minIntelligence: number;
  minFitness: number;
  openSlots: number;
  applicantPoolSize: number;
  requiredField?:string;
  flexibleField?:string;
  requiredLicense?:string;
  rankTreeId: string;
}

export interface ActivityDefinition {
  id: string;
  nameTh: string;
  category: 'APPEARANCE' | 'EDUCATION' | 'SKILL' | 'SPORTS' | 'MUSIC_ART' | 'WORK' | 'HEALTH' | 'SOCIAL' | 'LEISURE';
  description: string;
  costSatang: number;
  minAgeYears: number;
  maxAgeYears: number;
  maxPerMonth: number; // Monthly effective sessions; hard limits only for income and clinic
  blocksWhenInjured?: boolean;
  statDeltas: Partial<Record<PrimaryStatKey | SecondaryStatKey, number>>;
  skillXp?: { skillId: string; xp: number };
  cashRewardSatang?: number;
  fatigueDelta?: number;
  fitnessDelta?: number;
}

export interface EventDefinition {
  id: string;
  type: 'RANDOM' | 'LIFE_STAGE' | 'CAREER' | 'ECONOMY' | 'HEALTH' | 'FAMILY' | 'CHAIN';
  title: string;
  description: string;
  priority: number; // Higher executes first
  weight: number;   // >= 0
  cooldownMonths: number;
  unique?: boolean;
  minAgeYears: number;
  maxAgeYears: number;
  requiresEmployed?: boolean;
  context?: 'SCHOOL'|'FAMILY'|'STRESS'|'VEHICLE'|'SAVINGS'|'PARTNER'|'CHILD'|'PET'|'ROUTINE'|'BUSINESS'|'FREELANCE'|'HEALTHY'|'DEBT';
  targetRole?:'PARENT'|'FRIEND'|'PARTNER'|'CHILD'|'PET'|'BOSS'|'TEACHER'|'COWORKER';
  requiresGovBranch?: GovBranch;
  requiresEconomyBelow?: number;
  choices: EventChoice[];
}

// Commands
export type GameCommand =
  | { type: 'APPLY_ACTIVITY'; commandId: string; actorId: string; activityId: string; expectedRevision: number }
  | { type:'ADVANCE_TIME'; commandId:string; actorId:string; expectedRevision:number; months:1|3|6|12 }
  | { type:'SET_ROUTINE'; commandId:string; actorId:string; expectedRevision:number; activityId:string; days:number; minutes:number }
  | { type:'SET_LIFESTYLE'; commandId:string; actorId:string; expectedRevision:number; lifestyle:Lifestyle }
  | { type:'SET_DIET'; commandId:string; actorId:string; expectedRevision:number; diet:Diet }
  | { type:'CONTINUE_CHILD'; commandId:string; actorId:string; expectedRevision:number; targetId:string }
  | { type:'FINANCE_ASSET'; commandId:string; actorId:string; expectedRevision:number; targetId:string }
  | { type:'MOVE_PROVINCE'; commandId:string; actorId:string; expectedRevision:number; provinceId:string }
  | { type:'ASSET_TRADE'; commandId:string; actorId:string; expectedRevision:number; action:'BUY'|'SELL'; targetId:string }
  | { type:'MARKET_TRADE'; commandId:string; actorId:string; expectedRevision:number; action:'BUY'|'SELL'; targetId:string;units:number }
  | { type:'CREATOR_ACTION'; commandId:string; actorId:string; expectedRevision:number; platform:string; action:'CREATE'|'POST'|'SPONSOR'|'REPLY'|'VERIFY'|'DEACTIVATE'|'ENGAGE'|'FOLLOW'|'INBOX';topic?:string }
  | { type:'LIFE_ACTION'; commandId:string;actorId:string;expectedRevision:number;action:string;targetId?:string }
  | { type:'SOCIAL_ACTION'; commandId:string; actorId:string; expectedRevision:number; action:'MEET'|'BEFRIEND'|'ADOPT'|'DATE'|'MARRY'|'BREAKUP'|'CHILD';targetId?:string }
  | { type:'BANK_TRANSFER'; commandId:string; actorId:string; expectedRevision:number; direction:'DEPOSIT'|'WITHDRAW'; amountSatang:number }
  | { type: 'ADVANCE_MONTH'; commandId: string; actorId: string; expectedRevision: number }
  | { type: 'ADVANCE_YEAR'; commandId: string; actorId: string; expectedRevision: number }
  | { type: 'RESOLVE_EVENT_CHOICE'; commandId: string; actorId: string; eventInstanceId: string; choiceId: string; expectedRevision: number }
  | { type: 'ENROLL_EDUCATION'; commandId: string; actorId: string; programId: string; useStudentLoan: boolean; fundingSource?: 'FAMILY' | 'SELF' | 'SCHOLARSHIP'; expectedRevision: number }
  | { type: 'INTERACT_RELATIONSHIP'; commandId: string; actorId: string; personId: string; action: RelationshipAction; amountSatang?: number; expectedRevision: number }
  | { type:'CAREER_ACTION'; commandId:string; actorId:string; expectedRevision:number; action:CareerAction; targetId?:string }
  | { type: 'APPLY_JOB'; commandId: string; actorId: string; careerId: string; expectedRevision: number }
  | { type: 'RESIGN_JOB'; commandId: string; actorId: string; expectedRevision: number }
  | { type: 'TAKE_GOV_EXAM'; commandId: string; actorId: string; examId: string; expectedRevision: number };

export interface DomainEvent {
  type: string;
  message: string;
}

export interface CommandReceipt {
  commandId: string;
  revisionAfter: number;
  summary: string;
  domainEvents: DomainEvent[];
}

export type ErrorCode =
  | 'REVISION_CONFLICT'
  | 'DECEASED_LOCKED'
  | 'PENDING_EVENT_REQUIRED'
  | 'NO_PENDING_EVENT'
  | 'INSUFFICIENT_FUNDS'
  | 'INSUFFICIENT_ENERGY'
  | 'AGE_REQUIREMENT_NOT_MET'
  | 'MISSING_PREREQUISITE'
  | 'MONTHLY_LIMIT_REACHED'
  | 'BLOCKED_BY_HEALTH'
  | 'NOT_FOUND'
  | 'INVALID_STATE';

export type CommandResult =
  | { ok: true; state: GameState; domainEvents: DomainEvent[]; receipt: CommandReceipt }
  | { ok: false; errorCode: ErrorCode; messageTh: string };
