# ThaiLife — release checklist (ยังไม่ใช่ release)
## Definition of done
- ทุก requirement ที่ตกลงกันและไม่ถูกเลื่อนไว้ ต้องมี implementation จริงใน engine, UI, persistence, tests; ไม่ใช่ placeholder
- ตรวจ CI tests, typecheck, production build, deploy; ทดสอบ mobile UX และเส้นทางชีวิตระยะยาว; ตรวจ dependency audit; ไม่มีบั๊ก blocking ที่ทราบ
- เหตุการณ์: contextual trigger, meaningful consequence, frequency/repetition balance, one-choice logs ไม่ใช้ popup โดยไม่จำเป็น; ห้ามนับจำนวนอย่างเดียว
- กราฟิก: original cozy Thai pixel art ตาม reference (ครีม น้ำตาล เขียว ทอง ฟ้า), consistent icons, character/place/asset art, readable Thai, mobile tap targets, navigation/back/scroll, ไม่ลอก BitLife หรือเปลี่ยน layout ตาม reference โดยพลการ
- Preserve existing saves and public repo/Pages setting for current playtest. Do not change visibility.
## Current status
V13 verified deploy. V14 changes: regional property price, used car/motorcycle, housing rent/ownership/family and rental income, club-specific ongoing practice and recorded competition results, favorites. ต้องตรวจ CI และ UI จริง
## Outstanding (not complete)
- Education: TCAS, exams/retakes, program transfer, scholarships, portfolio UI, club and sport progression, independent student NPCs
- Career: occupation-specific loops, recruiting/interview, qualifications, pension, HR, more roles
- Family/NPC: relationships/preferences, dating app, pregnancy/birth/parenting, autonomous child choices, grandchildren, gift inventory, pet catalog/training
- Economy: realistic long-run simulations, housing expenses refinement, travel, insurance, market company fundamentals/news/bankruptcy, business pricing/competition and multiple firms, debt recovery
- Health: body development, nutrition, illnesses/treatment, detailed consequences, coherent stats
- Content: contextual event variety and cooldown/impact tests; age and situation appropriate
- World/legal: travel and abroad, civil and criminal consequences; future crime career and politics not included now
- UI/art: full pixel asset pack, original sprites and icons, all screens, mobile QA; improve readability and reduce clutter
- Quality: security audit, save migration, performance, long-run scenario tests, mobile accessibility. 
- Explicitly deferred: paid customization, achievements as optional objectives (competition records distinct), politics/crime career, dynamic body sprites, cloud save. Revisit only after main game.

## P0 body/finance regression — 13 ธ.ค. 2569
- แก้การเติบโตของน้ำหนักจากเด็กแรกเกิด: สูตรส่วนสูงกำลังสองอย่างเดียวทำให้ตัวละครสูง 166 ซม. โตไปเหลือประมาณ 36 กก.; เพิ่มเป้าหมายตามวัยแบบค่อยเป็นค่อยไป และให้เซฟผู้ใหญ่ที่น้ำหนักต่ำมากค่อย ๆ ฟื้นเมื่อเดินเวลา โดยไม่เขียนทับค่าตอนโหลดเซฟ.
- รวมสูตรค่าครองชีพที่หักจริงกับยอดที่หน้าการเงินแสดง และแจกแจงส่วนค่าใช้จ่ายพื้นฐาน/ที่พักกับค่าเดินทาง; ค่าเลี้ยงดู/ค่าเรียน/กิจวัตรยังอยู่คนละรายการใน ledger.
- Regression: 166 ซม. 0–19 ปี, เซฟเดิม 19 ปี 36.9 กก., ค่าครองชีพและกิจวัตรหนึ่งครั้งต่อเดือน พร้อมตรวจหน้าต่างย้อนหลัง 1/3/6/12 เดือน. Local `npm test`: 78/78; `npm run build` และ `npm audit --audit-level=moderate` ผ่าน. ยังต้องรอ CI/Deploy ของ PR และตรวจเว็บบนมือถือจริง; ยังไม่ใช่ release.

## P0 วิกฤตสุขภาพ/เงินสด — 13 ธ.ค. 2569
- สุขภาพเหลือ 0 ในเดือนแรกไม่ตายทันที มีโอกาสรักษา/พัก และเริ่มสะสมช่วงวิกฤตแบบ optional เพื่อรองรับเซฟเดิม; ความเสี่ยงเพิ่มหากสุขภาพยัง 0 ต่อเนื่อง. หน้าบันทึกชีวิตเตือนและพาไปหมวดกิจกรรมเมื่อสุขภาพต่ำมาก.
- แยกคำว่าเงินสดติดลบจากยอดสินเชื่อให้ชัดในหน้าการเงิน และให้ตัวเลือกระดับการใช้ชีวิตแสดงค่าครองชีพรวมที่พัก/เดินทางจากสูตร engine เดียวกัน; มีทางลดค่าใช้จ่ายและขอที่พักชั่วคราวอยู่ในหมวดการเงิน.
- เพิ่ม regression เซฟเก่าไม่มีฟิลด์สุขภาพใหม่, ฟื้นจาก 0, ledger เงินสดติดลบและทางลดภาระ. รอ CI/Deploy และทดสอบอุปกรณ์จริงก่อนสรุป release.

## V15 — education
เพิ่มรอบรับสมัครมหาวิทยาลัย 4 รอบ (ปฏิทินและคะแนนจำลอง ไม่ใช่เกณฑ์ TCAS จริง), ผลเรียนค้าง 0/ร/มส. แบบรายภาคเรียนและแก้ผลก่อนจบ, สมัครทุนหลักสูตรปัจจุบัน, ย้ายหลักสูตรระดับพื้นฐานที่เทียบกันได้, Portfolio จากการแข่งขัน. ยังไม่ใช่ระบบรายวิชา/หน่วยกิตเต็ม, ไม่ใช่ปฏิทิน TCAS จริง, ไม่รองรับโอนหน่วยกิตอุดมศึกษาโดยละเอียด. ต้องตรวจ CI และ UX จริง.

V15 pacing/art: เพิ่มเพดานเหตุการณ์สุ่มทั่วไป 1–3 ต่อปีชีวิตและเว้นอย่างน้อย 2 เดือน, ให้น้ำหนักเหตุการณ์ไม่เคยเกิด, งดหวยที่ไม่มีการซื้อและตรวจบริบทเงินคืนภาษี/ฤดูฝน, เพิ่ม PixelIcon ต้นฉบับแบบ SVG ให้เมนูและทรัพย์สินบางส่วน. ยังมี fallback emoji และยังไม่ได้สร้างภาพสถานที่/ตัวละคร NPC ครบ; ไม่ใช่งานกราฟิกเสร็จสมบูรณ์.

V15 social: ร้าน/ศูนย์รับเลี้ยงจำลอง 9 รายการ 6 ชนิดสัตว์ พร้อมสายพันธุ์ ค่าดูแลตามชนิด อายุขัย ฝึก/แข่ง ขอผู้ปกครอง และโอนของขวัญจาก inventory ไป NPC; portrait NPC แบบ deterministic Pixel SVG. ยังไม่ใช่ระบบสุขภาพสัตว์/สายพันธุ์ลึก และกราฟิกบางส่วนยังเป็น Emoji. ตรวจ CI ก่อนสรุป.

## V16 — market/business
เพิ่มหุ้นจำลองอีก 5 บริษัท งบรายไตรมาส รายได้ กำไร หนี้ ส่วนทุน ข่าว ปันผลหยุดเมื่อขาดทุน ล้มละลาย/เพิกถอน กราฟราคา; ธุรกิจมีระดับราคาขาย ความยืดหยุ่นของอุปสงค์ การแข่งขันและขายตามสต็อก; พาร์ทไทม์เรียงรายได้ ฟรีแลนซ์เลือกรายครั้ง/รายเดือน. ยังไม่มีการควบรวม ตลาด IPO หลายกิจการและ SKU รายตัว; ตัวเลขเป็นเกมสมมุติ. ตรวจ CI.

V16 family: ความสนใจในการหาคู่ แอปหาคู่จำลองสำหรับผู้ใหญ่ การอยู่ร่วมและเงินสมทบคู่รัก ตั้งครรภ์/คลอด 9 เดือนแบบจำลอง รับเลี้ยงลูกเดิมยังใช้ได้ ลูกเลือกเรียนหรือทำงานจากความถนัดและการสนับสนุน เกิดหลาน และแบ่งภาระดูแลหลังแยกทาง. ไม่ใช่แบบจำลองการแพทย์/กฎหมายครอบครัวจริง; ยังขาดเหตุการณ์ความสัมพันธ์ละเอียดและ NPC ตัดสินใจรายบุคคลมากขึ้น.

V16 career: อาชีพเพิ่ม 6 รายการ ใบอนุญาตสอบจริงใน engine (ครู พยาบาล วิศวกร ใบขับขี่) เงื่อนไขสมัครอาชีพเฉพาะ, เตรียมสัมภาษณ์, ฝึกงานเพิ่ม XP ตามอาชีพ, บำนาญราชการสูตรเกม. ยังไม่มีขั้นตอนสัมภาษณ์หลายคำถาม บริษัทจัดหางาน ระบบแข่งขันนักกีฬา/วงดนตรีเต็มรูปแบบ และกฎหมายใบอนุญาตจริง.

V16 services/creator: ประกันสุขภาพ/ทรัพย์สิน เบี้ยและสินไหมแบบจำลอง รักษาอาการและโรคเรื้อรัง ท่องเที่ยวใน/ต่างประเทศ (ไม่ใช่ย้ายประเทศ), ปรับหนี้ติดลบเป็นสินเชื่อเมื่อผ่านเกณฑ์ ชำระเงินต้น และที่พักชั่วคราว, ครีเอเตอร์เลือกเนื้อหา โพสต์รายเดือน โอกาสไวรัล/เสียชื่อเสียง สปอนเซอร์. ยังไม่ใช่ระบบกฎหมาย/การแพทย์/ประกันจริง; ยังต้องตรวจผลกระทบระยะยาวและ QA.

V16 world/events: เพิ่มเหตุการณ์ตามบริบทจริง (ระบุ NPC และทรัพย์สิน), ผลต่อความสัมพันธ์ เวลาเรียน ผลงาน สต็อก ชื่อเสียงฟรีแลนซ์ และคดีสมมุติ; คดีแพ่ง/อาญา มีคำปรึกษาและผลพิจารณา จำกัดการกระทำขณะคุมขัง, เลือกการเดินทางและค่าใช้จ่าย/เวลา, บันทึกชีวิตทยอยแสดง, รักษา worldId เมื่อสานต่อชีวิต. ยังต้องทดสอบความสมดุลและ UI จริง; ไม่ใช่แบบจำลองกฎหมายไทยจริง.

V16 QA/art: เพิ่มภาพประกอบ Pixel Scene (โรงเรียน/ออฟฟิศ/ราชการ/เมือง), ไอคอนเพิ่มเติมและแถบเมนู, ปรับ tap targets, ป้องกันเซฟเสียหายถูกสร้างใหม่ทับโดยอัตโนมัติ, สำรองเซฟก่อนเขียนและตรวจ revision, เพิ่ม long-run tests และ browser smoke 360/390/768/1280. ต้องตรวจผล CI และภาพจริง; ไม่ได้หมายถึงงาน art ทั้งหมดเสร็จ.

QA: CI 48988166442 มี 58 tests ผ่าน แต่ Playwright 1.56.1 ไม่รองรับ ubuntu26.04; pin runner ubuntu-24.04 โดยคง URL preview เดิม (Vite ใช้ relative base). ไม่ปิด mobile test และยังต้องตรวจผลรอบใหม่. Audit รายงาน Vitest/Tinypool 2 critical + 1 moderate ใน dev dependencies; ต้อง upgrade และสร้าง lockfile ใหม่พร้อมทดสอบ.

V17: เพิ่มเหตุการณ์ 8 แบบที่ไม่ซ้ำกับ contextEvents เดิม ผูกตัวเลือกกับ NPC จริง ผลต่อสุขภาพและความทรงจำ NPC และสต็อกธุรกิจ; ตรวจทางเลือกฟรีที่ไม่ติดเงื่อนไข; ย่อบันทึกปีที่มีกิจกรรมจำนวนมาก. ยังต้องตรวจผลทดสอบ ไม่ใช่ release.

V17 performance: เพิ่มกีฬา 6 ชนิด, การสอบสายจำลอง, แข่งขัน 4 ระดับโดยอิงทักษะ/ความฟิต/ผลงาน, ค่าสมัครและเหรียญ/รางวัล, รุ่นน้ำหนักจำลอง, งานแสดง/ออดิชัน/บันทึกเพลง, อาชีพเพิ่ม 5 และ portfolio bonus งานตรงทักษะ. ไม่ใช่เกณฑ์กีฬาจริงและยังไม่ได้จำลองลีก/ทีมชาติเต็ม. ต้องตรวจ CI และสมดุล.

QA dependency candidate: workflow แยกทดสอบ Vitest 5.1.2 ตาม npm audit recommendation ก่อนนำ package manifest และ lockfile ที่สร้างด้วย npm จริงมาใช้; ไม่ถือว่าช่องโหว่แก้แล้วจน audit ผ่านบน main.

V17 UX: เพิ่มปุ่มกลับหน้าล่าสุดมุมล่างขวาของบันทึกชีวิต (ไม่ทับข้อความ) เก็บหมวดย่อยและ scroll ของกิจกรรม อาชีพ ผู้คน สินทรัพย์เมื่อกลับมาจากคำสั่ง/เพิ่มอายุ; ล้างเมื่อเริ่มชีวิตใหม่หรือสานต่อรุ่นลูก/นำเข้าเซฟ. เพิ่ม browser regression สำหรับกดพักผ่อนซ้ำและกลับความสัมพันธ์. ค่าสถานะเริ่มต้นสุ่มจริงตาม seed เดิม; เพิ่มการกระจายองค์ประกอบย่อยของรูปลักษณ์/ความฉลาดและบันทึกค่าธรรมชาติตั้งแต่เกิด; ไม่เปลี่ยนช่วงสุ่มหลักและไม่ทับค่า core ของเซฟเดิมที่มีอยู่. เพิ่มทดสอบ 128 seeds.

V17 UX progressive unlock: ค่อยเปิดเมนูตามอายุและสถานะจริงตามเกณฑ์ Engine เดิม (การศึกษา 3+, พาร์ทไทม์/ฟรีแลนซ์/เงินฝาก 15+, social 13+, หาคู่/ธุรกิจ/ลงทุน 18+, ซื้ออสังหาฯ 20+); ซ่อนงานปัจจุบันเมื่อไม่มีงาน, ฝึกงานเมื่อไม่ได้เรียน, ประวัติงานเมื่อว่าง, แข่งขัน/งานแสดงจนเริ่มฝึกทักษะ, ร้านค้ากรองอายุ, ข้อมูลการเงินเด็กและคำสั่ง NPC ลดความซับซ้อน. ทรัพย์สินที่มีจริงยังเข้าถึงได้. ไม่เปลี่ยนกฎ Engine หรือเซฟเดิม. เพิ่ม unit/browser tests.

UX journal/licenses: แสดงอายุปี+เดือนและเดือนปัจจุบันแม้ไม่มีเหตุการณ์, รวมเดือนเงียบติดกัน; บันทึกทุก manual activity รวมทำซ้ำหลังหมดผล, บันทึก NPC และคำขอที่ถูกปฏิเสธ, กลับ journal อัตโนมัติพร้อม recent-page shortcut (ค้นพบความถนัดครั้งแรกยัง popup). ย้ายการสอบใบอนุญาตทั้งหมดจากอาชีพไปกิจกรรม; เพิ่มรถยนต์ จักรยานยนต์ เรือ เครื่องบิน เฮลิคอปเตอร์ตามอายุ/ค่าฝึกจำลอง, ใบเดิม driver ยังคงใช้รถได้, ใช้เรือ/บินได้เมื่อมีทรัพย์สินและใบอนุญาตตรงประเภท. เกณฑ์และค่าฝึกเป็นตัวเลขเกม ไม่ใช่ใบอนุญาตจริง. ต้องตรวจ CI.

## Phase 1–3 — 13 ธ.ค. 2569
- Main 81b9aab: CI 49002324489 ผ่าน; Work Harder ไม่เพิ่มความเครียด. PR #3 CI 49002505065 ผ่านและ merge b944c9e; main deploy รอบใหม่ยังต้องตรวจ.
- PR #4: ปฏิทินเดือน/ฤดู/เทศกาล/เดือนเกิดผู้เล่น และประมาณเวลาว่างรายสัปดาห์จากตารางเดิม ไม่เปลี่ยน schema. รอ CI; ยังขาดวันเกิด NPC วันลา นัดหมาย และผลตามบริบท.
- เหตุการณ์สุ่มตามบริบท ไม่มี scripted chain; ยังไม่ใช่ release. เป้าหมาย Monte Carlo 10,000 ชีวิตยังไม่ผ่านการยืนยัน.

- PR #4 CI 49010480237 ผ่านและ merge 7e8b18f; main CI 49016617842 ยังรอตรวจผล. ชุดถัดไปแสดงเดือนเกิด NPC ที่ยังมีชีวิตจาก ageMonths เดิม (ไม่สร้างวันเกิดสมมุติ ไม่รวมสัตว์หรือทารกแรกเกิด), เพิ่ม regression test; ยังรอ CI และยังไม่มีวันลา/นัดหมาย.

- Main dfc9bc4 CI 49022741274 ผ่าน. ชุดวันลาพักผ่อน: สิทธิจำลอง 12 วัน/ปีปฏิทิน ใช้ครั้งละ 2 วัน เดือนละครั้ง เก็บ optional field รองรับเซฟเดิม; ไม่ใช่กฎหมายแรงงานจริง. ยังรอ CI และยังขาดนัดหมาย/วันลาประเภทอื่น.

- PR #6 merged 7c7bc9d; main deploy CI 49034777329 passed. เพิ่ม regression ระดับ command สำหรับวันลา การเล่นคำสั่งซ้ำ และ Work Harder ไม่เพิ่มความเครียด; รอ CI ของชุดทดสอบใหม่. ยังไม่ปิด Phase 3.
