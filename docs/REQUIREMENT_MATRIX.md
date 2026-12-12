# Requirement Matrix — ThaiLife (Web Edition)

ตารางนี้แยกสถานะข้อกำหนดตามหลักฐานในเอกสารส่งต่อและคำตอบที่ยืนยันแล้ว:
* `Confirmed` = ยืนยันโดยผู้ใช้แล้ว (ห้ามเปลี่ยนโดยไม่บันทึก Decision Log)
* `Original GDD` = วิสัยทัศน์จาก GDD เดิม (หัวข้อ 01–31)
* `Proposed` = ข้อเสนอทางวิศวกรรม/ขอบเขตจากเอกสาร 1.0-W (ปรับขนาดได้ตาม Milestone)
* `Unresolved` = ส่วนที่ขาดหายจากต้นฉบับหรือยังไม่ตัดสินใจ

---

## ตารางสรุประบบหลัก

| ID | ระบบ / ความสามารถ | สถานะ | โมดูลหลัก | ข้อมูลหลัก | เกณฑ์ตรวจรับ / เทสต์ | ระยะ (Phase) |
| --- | --- | --- | --- | --- | --- | --- |
| **REQ-01** | เว็บไซต์ Mobile-first, ภาษาไทย, THB, พ.ศ., Single Player | `Confirmed` | `ui`, `application` | `GameState`, `localizationKey` | AC-09 (360/390/768/1280px, ขยายอักษร 200%) | **P2, P5** |
| **REQ-02** | ภาพ 16-bit Pixel Art RPG (64×64, Portrait 128×128, Icon 32×32, Layered Sprite) | `Confirmed` | `ui`, `content` | `SpriteLayerConfig`, `Appearance` | ภาพคมชัดไม่ยืดผิดสัดส่วน, ลด/ปิด Animation ได้ | **P2, P5** |
| **REQ-03** | Deterministic Headless Simulation + Seeded RNG (แยก Stream โลก/เหตุการณ์/NPC) | `Confirmed` / `Proposed` | `domain`, `simulation` | `rngStates`, `simulationMonth` | AC-01 (Replay 120 เดือน State Hash ตรงกัน) | **P1** |
| **REQ-04** | Monthly Tick + ปุ่มเพิ่มอายุ 1 ปี (หยุดเมื่อเจอ Event สำคัญ) | `Confirmed` | `simulation`, `application` | `phase`, `pendingEventIds` | AC-02 (Event เดือน 4 หยุดรอเลือก ไม่มีรายรับซ้ำ) | **P1, P2** |
| **REQ-05** | การสร้างตัวละครแบบสุ่มแท้ (Hardcore) ห้ามเลือกเอง | `Confirmed` | `domain`, `simulation` | `Person`, `identity`, `stats`, `traits` | สุ่มจาก Seed เดิมได้ข้อมูลเดิม, ใช้น้ำหนักฐานะ | **P1, P2** |
| **REQ-06** | Action Point / Energy / Resource Transaction (ไม่ผ่านไม่หักเงิน/ไม่เดิน RNG) | `Proposed` | `domain`, `application` | `CommandContract`, `ActivityDefinition` | AC-03 (เงิน/พลังงานเกิน → ปฏิเสธพร้อมเหตุผลไทย) | **P1, P2** |
| **REQ-07** | บัญชีการเงินหน่วยสตางค์ + Ledger + กฎภาษี/ประกันสังคมไทย (ฐานปี 2569) | `Confirmed` / `Proposed` | `domain`, `simulation` | `Account`, `LedgerEntry`, `TaxRule` | AC-05 (Ledger กระทบยอดได้, เงินต้นไม่นับเป็นกำไร) | **P1, P4** |
| **REQ-08** | IndexedDB Atomic Save + Checksum + Export/Import JSON + Ironman Lock | `Confirmed` | `infrastructure`, `application` | `SaveEnvelope`, `checksum` | AC-06, AC-07 (แท็บชนกัน/ไฟล์เสียไม่ทับเซฟเดิม) | **P1, P5** |
| **REQ-09** | Offline PWA (App Shell + Content + Font) | `Confirmed` / `Proposed` | `infrastructure` | Service Worker Cache Manifest | AC-08 (ตัดเน็ตหลังโหลดครบ เล่น/เซฟ/Export ได้) | **P5** |
| **REQ-10** | การศึกษาไทย (อนุบาล–ป.เอก, TCAS, กยศ.) และทักษะแยกจากวุฒิ | `Original GDD` / `Proposed` | `simulation`, `content` | `EducationProgram`, `SkillProgress` | AC-04 (จบตามเงื่อนไขได้วุฒิ, ค่าเรียน/หนี้เข้า Ledger) | **P3** |
| **REQ-11** | อาชีพเอกชน (10+ อาชีพใน MVP) + สมัครงาน/แข่งขัน NPC/เลื่อนตำแหน่ง/ตกงาน | `Original GDD` / `Proposed` | `simulation`, `content` | `CareerDefinition`, `JobOpening`, `Contract` | AC-04 (ผ่านเกณฑ์ไม่ได้แปลว่าชนะแข่งเสมอ) | **P3** |
| **REQ-12** | ราชการ MVP: **พลเรือน + ทหาร + ตำรวจ** (หน่วยงานจริง, ยศประทวน/สัญญาบัตร, สอบแข่งขัน) | `Confirmed` | `simulation`, `content` | `RankTree`, `GovExamOpening`, `GovService` | AC-04 (สอบคัดเลือกตามอันดับ, ไม่เลื่อนยศอัตโนมัติ) | **P4** |
| **REQ-13** | เศรษฐกิจระดับประเทศ/จังหวัด (77 จังหวัด, กลุ่มค่าภูมิภาค, เงินเฟ้อ, ดอกเบี้ย, อัตราว่างงาน) | `Original GDD` / `Proposed` | `simulation`, `content` | `WorldEconomy`, `Province` | ภาวะถดถอยกระทบอัตราว่างงาน/ค่าครองชีพจริง | **P4** |
| **REQ-14** | สุขภาพ โรค อาการบาดเจ็บ และกิจกรรมทั่วไป (แยก Fatigue กับ Fitness) | `Original GDD` / `Proposed` | `simulation`, `content` | `HealthCondition`, `ActivityDefinition` | บาดเจ็บจำกัดกิจกรรม, ค่ารักษาหักบัญชีจริง | **P5** |
| **REQ-15** | ครอบครัวพื้นฐาน + NPC พื้นฐาน + จบชีวิตพร้อม Life Summary | `Confirmed` / `Proposed` | `simulation`, `ui` | `RelationshipEdge`, `deceasedAt` | AC-10 (ตายแล้วหยุดทุกการกระทำ แสดงสรุปชีวิต) | **P5** |
| **REQ-16** | Contextual Random Events (ไม่มี scripted chain; ลดซ้ำและ popup) | `Confirmed` | `simulation`, `content` | `EventDefinition`, `EventInstance` | AC-06 (เลือกซ้ำ/โหลดซ้ำไม่เกิดผลซ้ำ) | **P2–P5** |
| **REQ-17** | ระบบรุ่นลูก/มรดก (Estate Settlement & Legacy Play) | `Confirmed (Deferred)` | `simulation`, `domain` | `EstateRecord`, `Ownership` | เล่นต่อรุ่นลูกโดยคง `worldId` และประวัติโลก | **P6** |
| **REQ-18** | ลงทุน/อสังหาฯ, ธุรกิจ (Micro–Conglomerate), กีฬาอาชีพ, การเมือง/กฎหมาย | `Original GDD` | `simulation`, `content` | `AssetInstance`, `BusinessInstance` | ทดสอบเฉพาะกลุ่มเมื่อเปิดระยะขยาย | **P6** |
| **REQ-19** | Cloud Save & Authentication | `Confirmed (Deferred)` | `infrastructure` | `CloudAdapter`, `AuthSession` | Conflict resolution ไม่ merge เงิน/เวลาอัตโนมัติ | **P6** |
| **REQ-20** | Achievement System (Trophy Collection) | `Unresolved` | `simulation`, `ui` | `AchievementRule` | Derived unlock จากประวัติชีวิตจริง (รอกำหนดหลัง P5) | **P6** |
