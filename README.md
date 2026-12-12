# ThaiLife — ชีวิตนี้เลือกเอง (Web Edition)

เกมจำลองชีวิตคนไทยแบบ Single Player แนว **16-bit Pixel Art RPG + Life Simulation** (Website-first, ภาษาไทย, เงินบาท THB, ปี พ.ศ.)

> **สถานะปัจจุบัน:** ระยะ **P0 · สเปกและสถาปัตยกรรม (Specification & Architecture)** — เอกสารแบบแปลนรอทบทวนก่อนลงมือพัฒนา P1 (Headless Simulation & Save)

---

## โครงสร้างเอกสาร P0

| เอกสาร | วัตถุประสงค์ |
| --- | --- |
| [docs/DECISION_LOG.md](docs/DECISION_LOG.md) | บันทึกการตัดสินใจที่ยืนยันแล้ว (A1–A7), หลักการลำดับอำนาจข้อกำหนด และประเด็นที่ต้องติดตาม |
| [docs/REQUIREMENT_MATRIX.md](docs/REQUIREMENT_MATRIX.md) | ตารางแยกสถานะข้อกำหนด (`Confirmed`, `Original GDD`, `Proposed`, `Unresolved`) ผูกกับโมดูลและระยะส่งมอบ P0–P6 |
| [docs/ADR-001-tech-stack-and-architecture.md](docs/ADR-001-tech-stack-and-architecture.md) | การตัดสินใจเลือก Tech Stack (React + TypeScript + Vite + Tailwind + IndexedDB) และขอบเขตโมดูล 6 ชั้น |
| [docs/DATA_AND_CONTENT_SCHEMA.md](docs/DATA_AND_CONTENT_SCHEMA.md) | โครงสร้างข้อมูลหลัก (`SaveEnvelope`, `GameState`, `Person`, `Finance`, `ContentDefinitions`, `CommandContract`) |
| [docs/MONTHLY_PIPELINE_SPEC.md](docs/MONTHLY_PIPELINE_SPEC.md) | ลำดับประมวลผลรายเดือนแบบ Deterministic (8 ขั้นตอน), กฎ Hardcore Save, รายการความเสี่ยง และเกณฑ์ตรวจรับ AC-01–AC-10 |

---

## แผนระยะส่งมอบ (Roadmap Summary)

* **P0:** สเปกและสถาปัตยกรรม *(กำลังดำเนินการ)*
* **P1:** Headless Simulation Core + Ledger + IndexedDB Atomic Save + Migration Fixture
* **P2:** Pixel UI Design System + Vertical Slice (อายุ 18 ปี, เล่น 24 เดือน)
* **P3:** Education + Career + ทักษะแยกจากวุฒิ + การแข่งขันกับ NPC
* **P4:** Government (พลเรือน + ทหาร + ตำรวจ) + Economy จริง (ภาษี/ประกันสังคม พ.ศ. 2569)
* **P5:** Web MVP Hardening (สุขภาพ, ครอบครัวพื้นฐาน, จบชีวิต, Offline PWA, Accessibility, Performance)
* **P6:** Expansion (รุ่นลูก/มรดก, ธุรกิจ, การลงทุน, การเมือง, Achievements หลังได้ต้นฉบับครบ)

## Development status — V16 (alpha)
ThaiLife is under development. See [release checklist](docs/RELEASE_CHECKLIST_TH.md) for the outstanding requirements. A successful build alone does not mean the game is release-ready.
