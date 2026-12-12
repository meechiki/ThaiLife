# ADR-001: Tech Stack and Modular Architecture

**สถานะ:** เสนอเพื่อทบทวนในระยะ P0 (อ้างอิงเอกสารส่งต่อหน้า 17)  
**วันที่:** 12 ธันวาคม 2569

---

## 1. บริบท (Context)
ThaiLife เป็นเกมจำลองชีวิตแบบ Text-heavy Life Simulation ผสม 16-bit Pixel Art RPG ที่ต้อง:
1. ทำงานแบบ **Website-first** (Mobile-first + Desktop Browser) และเล่นแบบ **Offline** ได้
2. มีความแม่นยำระดับบัญชีและ Deterministic Simulation (ห้ามโหลดเซฟแล้วผลเปลี่ยนหรือเงินเบิ้ล)
3. รัน Test แบบ Headless ได้รวดเร็วโดยไม่ต้องเปิดเบราว์เซอร์

## 2. การตัดสินใจ (Decision)

### 2.1 Tech Stack
* **Language:** TypeScript (Strict Mode)
* **UI Framework:** React 18+ + Vite + Tailwind CSS
* **Typography:** `Anuphan` (ข้อความภาษาไทย), `Pixelify Sans` (หัวข้อสั้นภาษาอังกฤษ/ตัวเลข)
* **Graphics:** CSS Sprite Animation / Canvas สำหรับ 2D Layered Pixel Sprite (64×64 / 128×128 / 32×32) ใช้ `image-rendering: pixelated`; พิจารณา PixiJS เฉพาะเมื่อมีฉากที่ซับซ้อนเกิน DOM/Canvas พื้นฐาน
* **Persistence:** IndexedDB (ผ่าน Wrapper ขนาดเบาที่คุม Transaction ได้ตรง) + File Export/Import (JSON) + PWA Service Worker (ระยะ P5)
* **Testing:** Vitest (Unit, Integration, Property-based / Multi-seed Invariant Tests) + Playwright (E2E ระยะ P2/P5)

### 2.2 ทางเลือกที่พิจารณาและเหตุผลที่ยังไม่เลือกใน MVP
* **ไม่ใช้ Unity / Godot WebGL:** เกมเน้น UI ข้อความ ตาราง และเมนูจำนวนมาก WebGL ทำให้ขนาดไฟล์ใหญ่ โหลดช้าบนมือถือ และเรนเดอร์วรรณยุกต์ภาษาไทยยุ่งยากกว่า HTML/CSS
* **ไม่ใช้ Backend / Cloud Database ใน MVP:** ผู้ใช้ยืนยัน Local Save + Export/Import ก่อน การไม่พึ่ง Backend ลดความซับซ้อนและรองรับ Offline ได้ทันที
* **ไม่ใช้ `localStorage` เป็นฐานข้อมูลหลัก:** พื้นที่จำกัด (~5MB) และไม่มี Transaction ที่ปลอดภัยเทียบเท่า IndexedDB
* **ไม่ใช้ Web Worker ตั้งแต่วันแรก:** เริ่มรัน Simulation บน Main Thread ก่อน และจะย้ายไป Worker ก็ต่อเมื่อผล Benchmark ชี้ว่า `tick p95 > 100 ms`

## 3. ขอบเขตโมดูล (6-Layer Architecture)

```text
Web UI / Input / Accessibility (ui)
  ↓ Command + Query
Application Layer / Validation / Transaction (application)
  ↓
Simulation Core (simulation) ← Versioned Game Content (content)
  ↓ State + Domain Events
Domain Rules & Pure Reducers (domain)
  ↓
Persistence Adapter (infrastructure) → IndexedDB / Export File / (Future Cloud)
```

### กฎการพึ่งพา (Dependency Rules)
1. **`domain/`**: เก็บ Types, Rules, Pure Reducers, Seeded PRNG, Integer Money/Ledger Math — **ห้าม** import React, DOM, `window`, `network`, หรือ `Date.now()`
2. **`simulation/`**: เก็บ Monthly Pipeline (8 ขั้นตอน), NPC Cohort/Simulation, Economy Update, Event Selection — เรียกใช้เฉพาะ `domain/` และ `content/`
3. **`content/`**: เก็บข้อมูลแบบ Data-driven (Careers, Gov Ranks, Education, Events, Provinces, Tax Rules, Strings) พร้อม Schema Validation และ Stable IDs
4. **`application/`**: Command Dispatcher, Idempotency (`processedCommandIds`), Query Selectors, Atomic Autosave Orchestration, Migration Coordinator
5. **`infrastructure/`**: IndexedDB Adapter, JSON Export/Import Validator, Tab Lock, PWA Service Worker
6. **`ui/`**: แสดงผล State และส่ง Command เท่านั้น — **ห้าม** มีสูตรคำนวณเกมหรือ Logic สำเนาใน UI และแยก `animationState` ออกจาก `gameState`
