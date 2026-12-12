# Data & Content Schema — ThaiLife (Web Edition)

เอกสารนี้กำหนดโครงสร้างข้อมูลแกน (Entity Contracts), คำสั่ง (Command Contract) และกติกาตรวจสอบข้อมูล (Validation Rules) สำหรับ P1–P5

---

## 1. กติกาข้อมูลพื้นฐาน (Data Invariants)
1. **Stable IDs:** ทุก Entity ใช้ ID ถาวร (เช่น `career.dev.junior`, `gov.army.officer.r2`) **ห้ามใช้ข้อความภาษาไทยเป็น Primary Key**
2. **Integer Money (สตางค์):** เก็บเงินทุกยอดเป็นจำนวนเต็มหน่วย **สตางค์** (`100 สตางค์ = 1 บาท`) ห้ามใช้เลขทศนิยมสะสมยอดเงินโดยตรง
3. **แยก Definition กับ Instance:** ข้อมูลแม่แบบ (`CareerDefinition`, `RankDefinition`, `EducationProgram`) เป็น Read-only Content; สัญญาจ้างและประวัติจริงของผู้เล่นเก็บแยกใน `GameState`
4. **Hardcore / Ironman Lock:** `rngStates` และ `pendingEvents` ต้องบันทึกไว้ใน Snapshot เพื่อไม่ให้โหลดซ้ำแล้วสุ่มใหม่ได้

---

## 2. Save & Core GameState Entities

```ts
export interface SaveEnvelope {
  schemaVersion: number;      // เวอร์ชันโครงสร้าง Save (สำหรับ Migration)
  contentVersion: string;     // เวอร์ชัน Content Pack เช่น "2569.1.0"
  engineVersion: string;      // เวอร์ชัน Simulation Engine
  saveId: string;             // UUID ของไฟล์เซฟ
  revision: number;           // เพิ่มทีละ 1 ทุกครั้งที่ Commit สำเร็จ
  checksum: string;           // SHA-256 ของ snapshot เพื่อตรวจไฟล์เสีย
  updatedAtIso: string;       // Metadata สำหรับแสดงผลใน UI เท่านั้น (ห้ามใช้ใน Simulation)
  snapshot: GameState;
}

export type GamePhase = 'ACTIVE' | 'AWAITING_EVENT' | 'DECEASED';

export interface GameState {
  worldId: string;
  playerId: string;
  simulationMonth: number;    // จำนวนเต็มนับจากเริ่มโลก (ใช้คำนวณ พ.ศ. ใน UI)
  phase: GamePhase;
  rngStates: {
    world: string;            // PRNG state สำหรับเศรษฐกิจ/โลก
    event: string;            // PRNG state สำหรับสุ่มเหตุการณ์
    npc: string;              // PRNG state สำหรับ NPC และการแข่งขัน
  };
  pendingEvents: PendingEventInstance[];
  processedCommandIds: Record<string, CommandReceipt>; // Idempotency log (เก็บล่าสุดตามหน้าต่างที่กำหนด)
  player: Person;
  world: WorldState;
  finance: FinanceState;
  social: SocialState;
}
```

---

## 3. Person, Stats, Education, Career & Gov Rank

```ts
export interface Person {
  id: string;
  birthMonth: number;         // เดือนที่เกิด (เทียบกับ simulationMonth เพื่อหาอายุจริง)
  identity: {
    firstName: string;
    lastName: string;
    nickname: string;
    gender: 'MALE' | 'FEMALE' | 'NON_BINARY';
    birthProvinceId: string;
    wealthTier: 'POOR' | 'LOW_INCOME' | 'MIDDLE' | 'WEALTHY' | 'TYCOON';
  };
  appearance: {
    skinTone: string;
    hairStyle: string;
    faceShape: string;
    outfitId: string;
  };
  stats: {
    // เก็บ base แยกจาก modifiers (อายุ/การฝึก/บาดเจ็บ)
    primary: Record<PrimaryStatKey, StatValue>;
    secondary: Record<SecondaryStatKey, StatValue>;
    hidden: Record<HiddenStatKey, number>; // ห้ามเปิดเผยใน UI ปกติ (ดูได้เฉพาะ Debug Mode)
  };
  traits: string[];           // Trait IDs จากการสุ่มเกิด (Hardcore)
  education: {
    currentEnrollment?: EnrollmentRecord;
    transcripts: TranscriptRecord[];
    completedDegreeIds: string[];
  };
  skills: Record<string, { xp: number; level: number }>; // แยกจากวุฒิ (0-100)
  employment?: EmploymentContract;
  workHistory: WorkHistoryRecord[];
  govService?: GovernmentServiceRecord; // สำหรับข้าราชการพลเรือน / ทหาร / ตำรวจ
  health: {
    conditions: HealthConditionInstance[];
    fatigue: number;          // ระยะสั้น (0-100)
    fitness: number;          // ระยะยาว (0-100)
  };
  deceasedAtMonth?: number;
  causeOfDeathKey?: string;
}
```

### โครงสร้างราชการ (พลเรือน + ทหาร + ตำรวจ · ยืนยันใน MVP)
```ts
export type GovBranch = 'CIVIL' | 'MILITARY' | 'POLICE';

export interface GovernmentServiceRecord {
  branch: GovBranch;
  agencyId: string;           // เช่น "agency.moe", "agency.rta", "agency.rtp"
  track: 'NON_COMMISSIONED' | 'COMMISSIONED' | 'CIVIL_GENERAL'; // ประทวน / สัญญาบัตร / พลเรือน
  rankId: string;             // แยกจากตำแหน่ง
  positionTitleKey: string;
  joinedMonth: number;
  serviceMonths: number;
  baseSalarySatang: number;
  positionAllowanceSatang: number;
  disciplinaryPoints: number;
}
```
* **กติกาสำคัญ:** ยศแยกจากตำแหน่ง, ไม่เลื่อนยศอัตโนมัติตามอายุ, ประทวนไม่สามารถข้ามเป็นสัญญาบัตรได้โดยไร้เงื่อนไขสอบ/วุฒิ, และการสอบเข้ารับราชการต้องจัดอันดับแข่งขันกับ NPC ตามจำนวนรับจริงของหน่วยงาน

---

## 4. Finance & Thai Rules Baseline (พ.ศ. 2569)

```ts
export interface FinanceState {
  cashSatang: number;         // ยอดเงินสดปัจจุบัน (หน่วยสตางค์)
  bankDepositSatang: number;
  loans: LoanContract[];      // เช่น กยศ. / สินเชื่อบุคคล
  ledger: LedgerEntry[];      // บัญชีรับ-จ่ายทุกธุรกรรม
  taxYearSummary: {
    buddhistYear: number;
    grossIncomeSatang: number;
    ssoPaidSatang: number;
    withheldTaxSatang: number;
  };
}

export interface LedgerEntry {
  transactionId: string;
  month: number;
  category: 'SALARY' | 'ALLOWANCE' | 'TAX' | 'SSO' | 'EDUCATION' | 'LIVING' | 'LOAN_DISBURSE' | 'LOAN_REPAY' | 'INTEREST' | 'HEALTH' | 'ACTIVITY' | 'EVENT';
  amountSatang: number;       // บวก = เงินเข้า, ลบ = เงินออก
  balanceAfterSatang: number;
  sourceId: string;
  noteKey: string;
}
```

* **ฐานกติกาไทย (ปีอ้างอิง พ.ศ. 2569):**
  * **ภาษีเงินได้บุคคลธรรมดา:** หักค่าใช้จ่ายและค่าลดหย่อนพื้นฐานตาม `TaxRuleConfig` แบบขั้นบันได (0%–35%) พร้อมหัก ณ ที่จ่ายรายเดือนและสรุปยอดประจำปี
  * **ประกันสังคม / กบข. (ข้าราชการ):** คำนวณตามสถานะการจ้างงานจริงและบันทึกแยกบรรทัดใน `LedgerEntry`
  * **กยศ.:** เบิกจ่ายเข้าค่าเล่าเรียน/ค่าครองชีพตามสัญญา และเริ่มหักชำระคืนหลังจบการศึกษาตามเกณฑ์รายได้

---

## 5. Content Definitions & Command Contract

### ตัวอย่าง Content Definitions
* `ProvinceDefinition`: 77 จังหวัด แบ่งตาม `regionId` (ใช้ชุดค่าภูมิภาคและฉากต้นแบบร่วมกันใน MVP)
* `EducationProgram`: ระดับชั้น, ระยะเวลา (เดือน), ค่าเทอม (สตางค์), `prerequisites`, `graduationRules`
* `CareerDefinition` & `GovExamDefinition`: สายงาน/หน่วยงาน, คุณสมบัติขั้นต่ำ, ช่วงเงินเดือน, จำนวนรับต่อรอบ
* `EventDefinition`: `id`, `type`, `prerequisites`, `weight`, `cooldownMonths`, `priority`, `choices[]` (แต่ละ choice มี `requirements`, `effects`, `followUpEventId`), `localizationKey`

### Command Contract
```ts
export interface ApplyActivityCommand {
  type: 'APPLY_ACTIVITY';
  commandId: string;
  actorId: string;
  activityId: string;
  expectedRevision: number;
}

export type CommandResult =
  | { ok: true; state: GameState; domainEvents: DomainEvent[]; receipt: CommandReceipt }
  | { ok: false; errorCode: ErrorCode; messageKey: string };
```
* **Idempotency:** หากส่ง `commandId` เดิมซ้ำ ต้องคืน `receipt` เดิมโดยไม่หักเงิน/พลังงานหรือเดิน RNG ซ้ำ
* **Revision Guard:** หาก `expectedRevision !== currentRevision` ต้องปฏิเสธด้วย `REVISION_CONFLICT`

### กติกา Content Validator (รันใน CI ก่อน Build)
* ตรวจสอบว่า `weight >= 0` เสมอ
* ตรวจสอบ Reference Integrity ของทุก `targetId` (`provinceId`, `careerId`, `rankId`, `followUpEventId`)
* ตรวจสอบช่วงอายุ (`minAgeMonths <= maxAgeMonths`) และหน่วยเงินเป็นจำนวนเต็มสตางค์
* ตรวจสอบว่า `EventChain` ไม่มีวงวนไม่รู้จบ (Cycle Detection)
