# ThaiLife — release checklist (ยังไม่ใช่ release)
## Definition of done
- ทุก requirement ที่ตกลงกันและไม่ถูกเลื่อนไว้ ต้องมี implementation จริงใน engine, UI, persistence, tests; ไม่ใช่ placeholder
- ตรวจ CI tests, typecheck, production build, deploy; ทดสอบ mobile UX และเส้นทางชีวิตระยะยาว; ตรวจ dependency audit; ไม่มีบั๊ก blocking ที่ทราบ
- เหตุการณ์: contextual trigger, meaningful consequence, frequency/repetition balance, one-choice logs ไม่ใช้ popup โดยไม่จำเป็น; ห้ามนับจำนวนอย่างเดียว
- กราฟิก: original cozy Thai pixel art ตาม reference (ครีม น้ำตาล เขียว ทอง ฟ้า), consistent icons, character/place/asset art, readable Thai, mobile tap targets, navigation/back/scroll, ไม่ลอก BitLife หรือเปลี่ยน layout ตาม reference โดยพลการ
- Preserve existing saves and public repo/Pages setting for current playtest. Do not change visibility.
## Current status
V13 verified deploy. V14 changes: regional property price, used car/motorcycle, housing rent/ownership/family and rental income, club-specific ongoing practice and recorded competition results, favorites. ต้องตรวจ CI และ UI จริง

## V17 Feature Batch A — คนดังและชื่อเสียง (15 ธ.ค. 2569)
- เพิ่ม Celebrity State แบบ optional เพื่อรองรับเซฟเดิม: ชื่อเสียง ภาพลักษณ์ ความน่าเชื่อถือ กระแสลบ Engagement การหายจากวงการ ผู้จัดการ ข้อเสนอสปอนเซอร์ สัญญา และประวัติเหตุการณ์. Fame เชื่อมอาชีพพิเศษ โซเชียล และธุรกิจโดยไม่วนเพิ่มตัวเองอัตโนมัติ.
- เมนูชีวิตคนดังใช้งานจริง: ภาพรวม สปอนเซอร์ ต่อรองสัญญา ผู้จัดการ 4 ระดับ กิจกรรมสัมภาษณ์/ชี้แจง/ขอโทษ/การกุศล/พบแฟน และคนในวงการเป็น NPC จริง (แฟนคลับ นักข่าว สปอนเซอร์ เพื่อนร่วมวงการ คู่แข่ง ผู้จัดการ).
- Social Media เพิ่ม Engagement, ข้อความเข้า, ตอบความคิดเห็น และติดตามบุคคล; โพสต์ไวรัล/กระแสลบส่งผลต่อ Fame และภาพลักษณ์สองทาง. จำกัดสปอนเซอร์ระดับบัญชีไม่ให้รับซ้อนหลายแพลตฟอร์ม.
- เพิ่มเหตุการณ์คนดัง 100 แบบ 10 หมวด หมวดละ 10 พร้อมเงื่อนไข ทางเลือก ผลลัพธ์ และ cooldown 12–36 เดือน. ใช้ Popup ส่วนกลางและความถี่ 5/10/15/20/25% ตามระดับ Fame.
- รวม UX ครอบครัวตามลำดับ คู่รัก/คู่สมรส → ลูก → พ่อแม่ → พี่น้อง → สมาชิกอื่น และลบหัวข้อคนรักที่แยกซ้ำ.
- ผลตรวจ Local จริง: 74 test files / 274 tests ผ่าน, TypeScript typecheck ผ่าน, production build ผ่าน, dependency audit 0 ช่องโหว่, Mobile Browser Smoke ผ่าน Chromium ที่ viewport 360/390/768/1280. ไม่ได้ทดสอบบนโทรศัพท์จริง. JavaScript bundle ยังมีคำเตือนขนาดประมาณ 1.23 MB (gzip 312 KB) และต้องทำ code splitting ใน Batch H.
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

## Living World Phase 1 — รอบแรก
- เก็บเศรษฐกิจรายปีแบบ seeded: สภาวะเศรษฐกิจ เงินเฟ้อ ดัชนีค่าจ้างใหม่ ราคายานพาหนะ/บ้าน ดอกเบี้ยฝากและฐานกู้; ใช้ราคาจากร้านและคำขอกู้เดียวกัน ไม่แก้ดอกเบี้ยสัญญาเก่า ค่าใช้จ่ายพื้นฐานใช้ดัชนีค่าครองชีพรายเดือนเดิมที่ปรับตามเงินเฟ้อ. เซฟเก่าเริ่มดัชนีใหม่ที่ 100 โดยคงค่าครองชีพเดิม.
- NPC พ่อแม่มีสถานะงาน ตกงาน หางานใหม่ ขึ้นเงินเดือน เกษียณครั้งเดียว; พี่น้อง/เพื่อนเลือกเรียนหรือทำงานเอง พี่น้องแต่งงานและมีจำนวนลูก, พ่อแม่อาจแยกทางหรือคืนดีและมีผลต่อรายได้ครัวเรือน; ครอบครัวชำระหนี้จากเงินสำรองและอาจให้ของขวัญปีใหม่ตามกำลัง; เพื่อนอาจชวนไปเที่ยวแบบเลือกได้ปีละครั้ง. ฐานะปัจจุบันคำนวณจากรายรับ รายจ่าย และเงินสุทธิ ไม่เปลี่ยนฐานะตอนเกิด.
- UI แสดงเศรษฐกิจปีปัจจุบัน ฐานะครอบครัว และสถานะ NPC. ตัวเลขทั้งหมดเป็นเกมสมมุติ ไม่ใช่พยากรณ์จริง.
- ยังขาด NPC คู่สมรสใหม่/ญาติที่เป็นบุคคลเต็มรูปแบบ เศรษฐกิจธุรกิจและราคาทุกสินค้า การทดสอบ 10,000 ชีวิตจริง การตรวจมือถือและ deploy. ตรวจ CI ก่อน merge.

## Living World Phase 1.2 — Family tree
- เครือญาติแบบ seeded: ปู่ย่าตายาย ลุงป้าน้าอา ลูกพี่ลูกน้อง, อายุและการมีชีวิตตามวัย, ไม่สร้างญาติสายของพ่อแม่ที่ไม่ปรากฏในเซฟ; ความสัมพันธ์พ่อแม่/คู่สมรส/ลูกเป็น ID จริงและมีคะแนนความสัมพันธ์ระหว่าง NPC.
- พ่อแม่อาจแต่งงานใหม่ มีพ่อเลี้ยงแม่เลี้ยง และน้องต่างพ่อแม่; คู่สมรสใหม่สมทบรายได้จำลอง 25%; พี่น้องที่แต่งงานมี NPC คู่สมรสและลูกตามจำนวนจริงของเกม. ญาติผู้ใหญ่ที่ยังมีชีวิตอาจรับหน้าที่ดูแลเด็กกำพร้า (ไม่ใช่กระบวนการทางกฎหมาย) และสมทบรายได้จำลอง 45% จนผู้เล่นอายุ 18.
- แบ่งเงินออมส่วนบุคคลของปู่ย่าตายายเมื่อเสียชีวิตตามสายลูก/หลาน; ไม่ใช้บัญชีครอบครัวซ้ำ ไม่ใช่กฎหมายมรดกจริง. NPC สายญาติเรียน/ทำงาน/เกษียณได้จากระบบเดิม. มีหน้ารายชื่อและรายละเอียดสายสัมพันธ์; เซฟเดิมสร้างญาติเพิ่มครั้งเดียว; การสานต่อรุ่นลูกรักษาญาติที่รู้จักในขอบเขตที่รองรับ.
- ข้อจำกัด: ข้อมูลลูกพี่น้องจากเซฟเก่าที่มีเพียงจำนวนยังไม่มีวันเกิดเดิม จึงสร้างเป็น NPC ใหม่โดยไม่อ้างว่าเป็นอายุจริง; ยังไม่ได้ทำพินัยกรรม/ทรัพย์สิน NPC เต็มระบบ การแยกบัญชีแต่ละครัวเรือนครบทุกสาย การขยายเครือญาติไม่จำกัดชั้น และแผนภาพกราฟิกต้นไม้แบบลากซูม; รอ CI และทดสอบระยะยาว.

## Living World Phase 1.3 — NPC independent life
- บัญชี NPC แยกจากผู้เล่นและครอบครัว โดยใช้เงินออมเดิม ไม่สร้างซ้ำ; หักเงินสมทบครอบครัวตามกฎเดิมและเงินสมทบคู่รักจากบัญชี NPC เพียงครั้งต่อเดือน; พ่อแม่ที่รวมรายได้ทั้งหมดใช้บัญชีครัวเรือนเป็นหลัก. ค่าใช้จ่ายตามที่พัก ลูก และเงินเฟ้อ; ค้างชำระเป็นหนี้ส่วนตัว ชำระเมื่อมีเงินเหลือ.
- NPC ผู้ใหญ่ตัดสินใจซื้อรถ/มอเตอร์ไซค์และบ้าน/คอนโดจากสต็อกปีปัจจุบัน ใช้เงินสดหรือสินเชื่อจำลองที่มีเงินดาวน์ 25% และเกณฑ์ภาระผ่อน ไม่ใช้เงินผู้เล่น; สภาพรถ/ค่าเสื่อม/ค่าบำรุงและค้างชำระ 3 งวดอาจถูกยึด เหลือหนี้ส่วนต่าง. จำกัดหนึ่งยานพาหนะและหนึ่งบ้านต่อคนเพื่อบาลานซ์.
- สุขภาพและความสุขเปลี่ยนตามอายุ การเจ็บป่วย การรักษาและภาระหนี้. คำขอช่วยเหลือเป็นของให้โดยสมัครใจ (ไม่ใช่เงินยืม), หักเงินผู้เล่นและลดหนี้ NPC จริง; การให้เงินเดิมเชื่อมบัญชีเดียวกัน. มรดกปู่ย่าตายายคำนวณจากทรัพย์สินสุทธิ และการสานต่อรุ่นลูกเก็บเงินออม ทรัพย์สินและหนี้ส่วนตัวเดิม.
- หน้าโปรไฟล์ NPC มีรายละเอียดเงินออม หนี้ ทรัพย์สินสุทธิ รายจ่าย ที่พัก ความสุข สุขภาพและรายการผ่อน. เพิ่ม invariant และ 11 regression cases. ยังขาดระบบยืมคืนเงิน (Phase 1.4), ธุรกิจ/ลงทุน NPC, การซื้อขายทรัพย์สินอิสระครบทุกหมวด, การแพทย์และกฎหมายจริง, การทดสอบ 10,000 ชีวิตและ mobile QA. รอ CI ก่อน merge.

## Living World Phase 1.4 — Dynamic events and festivals
- เพิ่มเหตุการณ์ตามเดือนเกิดผู้เล่น/NPC, ปีใหม่ วาเลนไทน์ สงกรานต์ วันแม่ ลอยกระทง (จำลองเดือนพฤศจิกายน) วันพ่อ, งานแต่ง/งานศพจากเหตุการณ์จริงในเซฟ, รวมญาติ งานบวชโดย NPC ตัดสินใจเอง, ชวนออกกำลังกาย และเยี่ยมผู้เจ็บป่วย. ใช้ตัวเลือกฟรีหรือปฏิเสธได้; จำกัดจังหวะเหตุการณ์ใหม่ร่วมกับ randomEventAllowed; เหตุการณ์สำคัญอื่นยังใช้กฎเดิม. ของขวัญวันเกิดหักเงินจริงจาก NPC/บัญชีครัวเรือน.
- เงินยืม NPC: ผู้ใหญ่เท่านั้น ขอยืมเมื่อมีหนี้และเงินสดต่ำ ความสัมพันธ์และความไว้วางใจถึงเกณฑ์ ไม่เกิน 5,000 บาทต่อสัญญา ไม่มีดอกเบี้ย ครบกำหนด 3 เดือน คืนบางส่วนได้ เกินกำหนดมีความทรงจำและความสัมพันธ์ลดลง ทยอยคืนเมื่อมีเงินสำรองพอ; เงินผู้เล่นและหนี้ NPC เปลี่ยนจริง แสดงลูกหนี้แยกจากเงินสด. ผู้กู้เสียชีวิตคืนจากเงินสดที่มีแล้วตัดยอดค้าง; เมื่อสานต่อรุ่นลูกตัดยอดลูกหนี้ส่วนตัวของตัวละครเดิมเป็นกติกาจำลอง ไม่ใช่กฎหมายมรดก.
- บุคลิก 5 แบบกำหนดจาก seed และบุคลิกเดิม ปรับค่าใช้จ่าย โอกาสซื้อทรัพย์สิน คำชวน/ของขวัญ/เงินยืม; ความไว้วางใจและความทรงจำลงเดือน เก็บ 24 รายการ. เพิ่ม UI รายละเอียด NPC และยอดเงินยืมค้างในหน้าการเงิน. เพิ่ม 11 regression tests.
- ข้อจำกัด: ไม่มีปฏิทินวันจริงแบบรายวัน วันลอยกระทงใช้เดือนจำลอง; งานบวชเป็นเหตุการณ์สุ่มเฉพาะ NPC ที่มีแนวโน้ม ไม่จำลองศาสนาเต็มระบบ; ยังไม่มีนัดหมาย/เชิญล่วงหน้า งานแต่ง/งานศพอาจถูกข้ามหากเหตุการณ์สำคัญหรือเพดาน popup; ยังไม่มีการทวงหนี้ด้วยตนเอง ดอกเบี้ยระหว่างบุคคล ระบบกู้จาก NPC ระบบเป้าหมายชีวิตเต็มรูปแบบ หรือมรดกลูกหนี้ข้ามรุ่น. รอ CI และ QA ระยะยาว.

## Living World Phase 1.5 — Advanced Economy
- ดัชนีเชื้อเพลิง สาธารณูปโภค สินค้า บริการ และอุปสงค์รายปีแบบ seeded, ประวัติสูงสุด 40 ปี, ภาวะชะลอตัว/น้ำท่วมจำลองระดับจังหวัด กระทบงาน ค่าครองชีพ การเดินทาง และอุปสงค์ธุรกิจ. ค่าใช้จ่ายครัวเรือนใช้ฐานเดิมแยกจากดัชนีเพื่อไม่คูณเงินเฟ้อสะสมซ้ำทุกเดือน; ราคากิจกรรม/กิจวัตร/ของมีค่าและต้นทุนธุรกิจเชื่อมดัชนี; ไม่เปลี่ยนดอกเบี้ยสัญญาเดิม.
- กลุ่มบริษัทจำลอง 4 แห่งต่อจังหวัด/ภาคธุรกิจ มีสถานะเปิด/ปิดและกำไร; งานใหม่เชื่อม employer ID, จำนวนตำแหน่งงานขึ้นกับจำนวนบริษัทที่เปิดจริง, บริษัทปิดยุติสัญญางาน, โบนัสปลายปีตามกำไร/ผลงาน/อายุงาน (ไม่จ่ายซ้ำ). เซฟงานเดิมที่ไม่มี employer ID ไม่บังคับเปลี่ยนบริษัท. หุ้นและธุรกิจใช้ดัชนีอุปสงค์/ต้นทุนใหม่.
- UI เศรษฐกิจแสดงดัชนีและประวัติย้อนหลัง 10 ปี. เพิ่ม 10 regression tests.
- ข้อจำกัด: บริษัทเป็นกลุ่มนายจ้างสมมุติ ไม่ใช่บริษัทจริงหรือระบบบัญชีรายบริษัทเต็มรูปแบบ; นายจ้าง NPC ยังใช้เศรษฐกิจทั่วไป; สินค้า/ค่าเรียน/บริการบางหมวดและราคาเดิมใน UI ยังไม่เชื่อมครบ, ไม่มีราคาน้ำมันต่อลิตร/ค่าไฟต่อหน่วยจริง, ยังไม่มี supply chain, การเปิดบริษัทใหม่เป็นกลุ่มที่กลับมาเปิดและตำแหน่งว่าง ไม่ใช่ตลาด IPO; ยังไม่ได้ทำโปรโมชันรายสินค้าและเปลี่ยนสต็อกพื้นฐานทุกปี; ตัวเลขเป็นบาลานซ์เกม. รอ CI และ long-run Phase 1.6.

## Living World Phase 1.6 — QA รอบแรก
- Regression: ไม่จับคู่คู่สมรสพี่น้องที่เสียชีวิตซ้ำหรือสร้างลูกกับผู้เสียชีวิต; หยุดค่าใช้จ่ายครัวเรือนสมมุติเมื่อผู้เล่นเป็นผู้ใหญ่และไม่มีผู้ดูแล; deep-clone เศรษฐกิจข้ามรุ่น; ล้างสถานะที่พักสมมุติจากชีวิตใหม่เมื่อไม่มีบ้านเดิม; ระบุการคืนเงินล่าช้าตามจริง.
- QA แบบ reproducible: 10,000 โปรไฟล์แรกเกิดและ family graph (ไม่ใช่ 10,000 ชีวิตเต็ม), 100 เศรษฐกิจ x 1,200 เดือน, 16 ชีวิตผ่าน monthly engine ถึงเสียชีวิตหรืออายุ 100 พร้อมแก้เหตุการณ์ด้วย command จริงและตรวจ JSON save; พิมพ์ QA_BIRTH/QA_ECONOMY/QA_LIVES เพื่อเก็บผลจริง. การเดินเกมใช้ตัวเลือกแรกที่ทำได้และไม่เน้นรายได้ จึงไม่ใช่กลุ่มผู้เล่นที่เล่นเพื่อเอาชีวิตรอด.
- การจำลองชีวิตเต็ม 10,000 ชีวิตรองรับการแบ่งชุด seed ด้วย TL_FULL_LIVES และ TL_LIFE_OFFSET (เช่น 20 ชุด ชุดละ 500 ไม่ซ้ำกัน) โดยรัน npx vitest run tests/living-world-phase16.test.ts; ยังไม่ถือว่าผ่านจนมีผลครบทุกชุด. ไม่ใช้การนับโปรไฟล์แรกเกิดแทนจำนวนชีวิตเต็ม.
- ยังต้องตรวจรายงานอายุเสียชีวิต ค่าเงินที่ชนเพดาน ความถี่ popup และความแตกต่างจากนโยบายการเล่นหลายแบบ; ตรวจ CI/mobile และ UX จริงก่อนปิด phase. ข้อจำกัดฟีเจอร์ที่บันทึกไว้ใน Phase 1.1–1.5 ยังไม่ถือว่าแก้ครบ.

## Phase 1 — Final balance and acceptance campaign
- ผลจริง PR #32: 151 tests ผ่าน, build/typecheck/mobile smoke ผ่าน; โปรไฟล์แรกเกิด 10,000 จาก 77 จังหวัดและ 6 ฐานะ, ญาติ 66,055; 120,000 เดือนเศรษฐกิจชนเพดาน 500 จำนวน 37,280 เดือน (31.07%); 16 ชีวิตแบบไม่จัดการรายได้/สุขภาพ เสียชีวิตทั้งหมด อายุสูงสุด 32 ปี. ตัวเลขเหล่านี้เป็นผลของเวอร์ชันก่อนการปรับบาลานซ์รอบนี้.
- เพิ่มเพดานดัชนีราคา/ค่าจ้างเป็น 5,000 (ฐาน 100) และปรับการเติบโตค่าจ้าง NPC ตามเงินเฟ้อ; ลดการทรุดจากภาระหนี้/ที่พักชั่วคราวโดยตรงเป็นรายไตรมาสและมีขอบเขตขั้นต่ำสำหรับผลเสียประเภทนี้เท่านั้น โรค/อายุ/ปัจจัยสุขภาพอื่นยังทำให้เสียชีวิตได้. ค่าพารามิเตอร์เป็นการปรับบาลานซ์เกม ไม่ใช่สถิติหรือข้อกฎหมายจริง.
- คำชวนและคำขอเงิน NPC รุ่นเดิมเข้าตัวควบคุม popup เดียวกัน; เป้าหมายชีวิต NPC แบบเก็บเงิน ลดหนี้ ซื้อรถ ซื้อบ้าน เตรียมเกษียณ มีผลต่อการเลือกซื้อและแสดงใน UI; hash ครอบคลุม world/social; ตรวจ ID/อายุ NPC ใน invariant จริง.
- เพิ่มการทดสอบ 48 ชีวิตใน CI ปกติ แบ่งนโยบาย passive, ประหยัด+พาร์ทไทม์, ประหยัด+พาร์ทไทม์+ฟรีแลนซ์ และพักเมื่อสุขภาพต่ำ; ใช้ command จริงและ rehydrate เซฟทุกสิบปี. เก็บสถิติแยกนโยบาย.
- Workflow Living World 10000-life campaign แบ่ง 20 shard x 500 seed ไม่ซ้ำ (0–9,999), รันเฉพาะการทดสอบ full-life, เก็บ QA_LIVES ใน summary และ log artifact; จำกัด 10 งานขนานและยกเลิกงานที่ถูกแทนที่. เปิดเมื่อ PR เปลี่ยน workflow หรือกดรันเองหลัง merge. เป้าหมาย 10,000 ชีวิตเต็มต้องยืนยันว่าทุก shard ผ่าน ไม่ใช่ 10,000 โปรไฟล์แรกเกิด.
- เกณฑ์ปิด: CI ปกติและ mobile ผ่าน, campaign ครบ 20 ชุด, ไม่มี invariant failure, วิเคราะห์อัตรารอด/เศรษฐกิจและความถี่เหตุการณ์จริง. ยังไม่ถือว่า Phase 1 ผ่านทุกเกณฑ์จนมีหลักฐานครบ. ฟีเจอร์เชิงลึกที่เลื่อนไป Phase 2–5 (ตลาดสินค้าครบทุกยี่ห้อ, ครัวเรือน/บริษัท NPC เต็มรูปแบบ, ผังครอบครัวกราฟิก, ปฏิทินรายวัน, กฎหมายมรดกจริง ฯลฯ) ยังไม่ได้ทำในรอบนี้.

## Phase 1 Final Expansion — 11 requested tasks
- Canonical JSON equivalence normalizes omitted undefined and signed zero; compares the next tick after reload. Normalize negative zero at inflation and free NPC invitations. Ledger validates finite safe integer values, generates distinct IDs and audits continuity within retained 300 records. Full-life campaign must pass 20 shards before acceptance.
- Central command age ranges reference content-specific activity, education, exam, asset and job definitions. Additional life-action gates cover housing, loans, business, personal activities and relationships. Existing domain-specific requirements remain authoritative; menu discovery shares base AGE constants. Age thresholds are gameplay rules, not legal advice. No claim of exhaustive UI testing yet.
- Manageable workload and nonnegative balance recover stress; severe sustained overload adds stress and limited health damage. Three policy cohorts remain diagnostic, not population forecasts. General reunions, NPC birthday notices and sport invitations become journal-only without auto-spending or auto-acceptance.
- NPC couples outside the player's parental/partner household get real separate cash/debt ledgers with contributions deducted from members' actual savings, child counted once, one monthly settlement, closure distributes remaining cash and debt to surviving adults (cash to children if no adult). Properties remain individually owned; single-parent and non-couple household variants, old household transfer on generation change and full accounting are still simplified.
- Seven seeded dimensions control spending, career risk and promotion, purchase and social behavior; existing one-label trait retained. Observed NPC life history records up to 96 dated entries (no fabricated past); sparse social graph has up to 4 links per NPC and updates quarterly. Relationship profiles show history, dimensions, household and links; family tree uses real stored family links with navigable focus.
- People > Calendar has day grid and monthly navigation. Fixed-date festivals use their calendar days; birthdays use seeded simulated days and Loy Krathong a labeled full-moon approximation, not Thai lunar calendar authority. Monthly engine remains monthly; no daily progression or daily event scheduler yet.
- Estate settlement prevents duplicate payout and distributes personal estates to identified heirs; player legacy distributes all children's shares including satang remainder and avoids re-seeding household money. Player social receivables still written off on succession per previous game rule; not a full Thai probate model. Additional tests cover conservation, graph bounds, gates and calendar. PR #33 must pass new CI, mobile and long-run tests before release.

## Dynamic School Clubs & birthday variation
- 33 clubs in 7 categories, 6–12 seeded offerings per school and academic year (May), restricted by age at academic year/enrollment start. Existing single-club saves migrate lazily; multi-membership limited by weekly schedule, actual equipment/monthly fees, guardian funding for minors, free trial, one settlement per month. Three club contacts (peer, senior, advisor), roles based on skill/tenure, competitions progress school/province/national/international. Certain club skills use existing broader skill categories. Invitation from current classmate, once per school year at most, weighted by skills; previous hardcoded science invitation disabled; separate science project chain remains for science-oriented players.
- Birthday celebration invitations now at least 24 months apart, stronger chance on milestone ages, variable donor/celebration, optional money only when donor has reserves. Under-18 gift cap 1000 THB; adult cap 1500 THB; not guaranteed, randomized amounts. New Year family gifts also variable and at least 24 months apart. The calendar and age progression do not skip birthdays; these rules govern optional celebrations/cash only.
- Added 6 regression tests. Club officers are simulated promotion roles, not elections; school club offering model is fictional, fees are estimated game values. Separate branch from PR #33 to avoid invalidating its running 10000-life campaign; CI and release verification outstanding.

## P0 legacy cost index regression — 14 ธ.ค. 2569
- Main e487feec: CI 49139439585 failed (225/226); contemporary cost cap reset legacy 143 to 124.75. Proposed fix preserves out-of-band legacy index at initialization and clamps to the supported 85–125 range on the next monthly update, retains 85–125 for in-band worlds, no cash or schema changes. Added regression; PR #51 merged into main bc3756c. GitHub Actions run 49169717887 succeeded on retry: tests/typecheck, build, mobile browser smoke and GitHub Pages deployment all passed. https://github.com/meechiki/ThaiLife/actions/runs/49169717887 . Physical-device QA and broader backlog 2/22 remain open.


## Backlog 1 — mortality tuning candidate (14 ธ.ค. 2569)
- ลดความเสี่ยงเสียชีวิตจากสุขภาพ 0 ต่อเนื่องตามช่วงวัย โดยคงเดือนแรกให้มีโอกาสรักษาและเพิ่มความเสี่ยงเมื่อวิกฤตยืดเยื้อ; ไม่เปลี่ยน schema หรือค่าเซฟตอนโหลด. ค่าปรับเป็นสมมติฐานเกม ยังต้องตรวจ long-run simulation และ CI/mobile smoke; ยังไม่ปิดข้อ 1/23.

## P0 integration candidate — 14 ธ.ค. 2569
- รวมงานจาก PR #54–#57 บน branch ทดสอบเดียวและแก้ conflict ใน `App.tsx`, `familyLife.ts` และ `RelationshipsPanel.tsx`: ฝึกซ้อมอาชีพพิเศษและ Tinder อยู่หน้าเดิม, ระบบพบคู่ตามสถานที่/Tinder ยังทำงานร่วมกัน, เพศสัมพันธ์ทำซ้ำได้โดยไม่ฟาร์มรางวัล, โอกาสตั้งครรภ์อิงอายุผู้ตั้งครรภ์, ตั้งชื่อลูก/เลือกโรงเรียน/ค่าเลี้ยงดูยังคงอยู่หลังรวมโค้ด.
- ปรับโครงเมนูอาชีพ: ย้ายอาชีพเสริมเข้า “ค้นหาอาชีพ”, ย้ายธุรกิจส่วนตัวเข้า “อาชีพพิเศษ”, และแยกหน้ากีฬา/บันเทิง/ศิลปะ ลีก ทีมชาติ และออดิชันเป็นระดับรายละเอียดเพื่อลดความรก.
- ย้าย “ชีวิตคนดัง” เป็นเมนูในหมวดผู้คนและซ่อนเมื่อชื่อเสียงต่ำกว่า 10%; รอบนี้ยังเป็น Phase 1 แบบอ่านค่าชื่อเสียงเดิม ยังไม่ใช่ Fame Engine เต็มหรือเหตุการณ์คนดัง 100 แบบ.
- แก้ Vitest ให้รันทั้ง `.test.ts` และ `.test.tsx`; ก่อนหน้านี้ UI tests แบบ TSX ไม่ถูกนับในคำสั่ง test หลัก. ผล local หลังแก้: 72 test files, 259 tests ผ่าน; TypeScript typecheck ผ่าน; production build ผ่าน; dependency audit พบ 0 vulnerabilities.
- QA local: 10,000 โปรไฟล์แรกเกิดผ่าน, 100 เศรษฐกิจ x 1,200 เดือนผ่าน, 48 ชีวิตผ่าน monthly engine (อายุสูงสุด 83 ปี). ยังไม่ใช่แคมเปญ 10,000 ชีวิตเต็ม 20 shard.
- ส่งมอบผ่าน PR #58 และ squash merge เข้า `main` ที่ commit `5b2cf096c5d73fb9f179d27d9222bb0a3518f0bf`; ปิด PR #54–#57 ที่ถูกแทนด้วยชุดรวมเพื่อป้องกัน merge ซ้ำ.
- GitHub Actions run #241 (`49213657753`) ผ่านครบ: dependency audit, 72 test files / 259 tests, typecheck, production build, mobile browser smoke, screenshots, artifact และ GitHub Pages deploy. ยังเหลือการทดสอบบนอุปกรณ์มือถือจริงและแคมเปญ 10,000 ชีวิตเต็ม 20 shard จึงยังไม่ถือว่า Master Handoff ทั้งหมดเสร็จ.

## Fame header — 14 ธ.ค. 2569
- PR #59 merged at bae8499d45a27bdbf3d52a2978139ee9a249500f: แถบทองเต็มแถวใต้ 4 stat เมื่อ fame >=10, ใช้สูตรเดียวกับ PeopleHub ณ เวอร์ชันนี้ ไม่เปลี่ยนเซฟ. PR CI ผ่าน https://github.com/meechiki/ThaiLife/actions/runs/49216312180 ; รอตรวจ main deploy และมือถือจริง. ยังต้องรวมสูตรเป็น selector กลางและพัฒนา Fame Engine เต็ม.

## Fame shared selector and social feedback — candidate 14 ธ.ค.
- ยืนยัน main deploy แถบทองผ่าน https://github.com/meechiki/ThaiLife/actions/runs/49223614311 (build, tests/typecheck, mobile browser smoke, deploy). รอบใหม่รวมสูตรชื่อเสียงเป็น selector เดียว และให้ชื่อเสียงเพิ่มยอดผู้ติดตามจากการโพสต์สูงสุด 2 เท่า ไม่เพิ่มบัญชีหรือยอดอัตโนมัติจากการคำนวณ selector; ยังไม่ใช่ระบบคนดังเต็ม. รอ CI และมือถือจริง.

## Creator inactivity candidate — 14 ธ.ค. 2569
- PR #60 main deploy verified: https://github.com/meechiki/ThaiLife/actions/runs/49249845449 (build, tests/typecheck, mobile browser smoke, deploy).
- Candidate: six-month activity window for new posts, legacy annual fallback until next post; inactive posting cadence loses 0.5–2.5% followers per month (minimum one for positive counts), affecting shared social fame. No schema changes. Four regression tests added; pending CI. Career fame decay and full celebrity systems remain open; physical-device QA pending.

## Tinder access candidate — 15 ธ.ค. 2569
- Main eca8f0a5: Actions 49290927425 ผ่าน build, tests/typecheck, mobile browser smoke และ Pages deploy. แก้เงื่อนไขปิด Tinder สำหรับผู้มีคู่ทั้ง engine และ UI ให้ผู้ใหญ่ 18+ ปัดได้ทุกสถานะคู่รัก โดยคง Match เป็นเพื่อนและไม่เปลี่ยนคู่เดิมอัตโนมัติ. เพิ่ม regression สำหรับ PARTNER/SPOUSE, ปัดซ้ำและอายุต่ำกว่า 18. ยังไม่รวมคบซ้อน/ผลการนอกใจ; รอ CI และมือถือจริง.

## Activity navigation candidate — 15 ธ.ค. 2569
- PR #63: รวมสุขภาพ/รูปลักษณ์เป็นดูแลตัวเอง, ย้ายแข่งขันกีฬาเข้า กีฬา, สัตว์เลี้ยงอยู่ในซื้อของ, ซ่อนหมวดสังคม. ไม่เปลี่ยน engine หรือ save schema. CI เดิม 268/269 ผ่าน แต่ assertion ชื่อเมนูเดิมล้มเหลว https://github.com/meechiki/ThaiLife/actions/runs/49441132339 ; ปรับ regression ให้ตรวจชื่อใหม่และการเข้าถึงสัตว์เลี้ยงในร้านแล้ว รอ CI ใหม่, typecheck, build, mobile browser smoke และตรวจ PR #50 ที่แตะ UI เดียวกันก่อน merge. มือถือจริงยังไม่ทดสอบ.

## Activity navigation and routine selection — 15 ธ.ค. 2569
- PR #63 merged at 7eab628b4fdf1376bddbc7516e022a0f35be0371; main push Actions 49467760139 completed successfully: https://github.com/meechiki/ThaiLife/actions/runs/49467760139 . Physical device QA pending.
- Port only routine selection JSX from PR #50 onto current main, retaining consolidated activity groups. Original branch untouched; new candidate requires regression and mobile smoke verification before merge. No save schema changes.


## V18 — Student economy and housing follow-up
- PR #67 merged; seasonal part-time limits, 40–55 THB/hour; main build/deploy succeeded (Actions 49668354792).
- Housing catalog: add seven local options while preserving existing offer IDs and prices. Regression test added; CI and deployment pending for this change. Prices are fictional game balance, not live market quotes. Lifestyle effects and real-device QA remain open.

## V18 lifestyle effects candidate — 16 ธ.ค. 2569
- Housing PR #68 main deploy verified: https://github.com/meechiki/ThaiLife/actions/runs/49688484170 .
- Isolated lifestyle effects from PR #49: gradual reversible effective stats, adult-only effects, self-care mitigation, weekly free time, deterministic journal. Optional save field; existing base stats unchanged. Tests added; CI and physical-device QA pending. Values are game tuning.

## Backlog 4 — salary negotiation (16 ธ.ค. 2569)
- ปรับโอกาสเจรจาตามผลงานและอายุงาน คงเพดานเงินเดือนและ cooldown เดิม; UI ปิดปุ่มเมื่อยังไม่ถึงเวลาและแจ้งเกณฑ์. เพิ่ม regression test สูตรผลตอบแทนและเพดาน. ไม่เปลี่ยน schema หรือเงินย้อนหลัง. รอ CI/typecheck/build/browser smoke; ยังไม่ทดสอบมือถือจริง และยังไม่ปิด backlog 4 จนตรวจผล.

## Backlog 5 — Workplace review (16 ธ.ค. 2569)
- เชื่อมความสัมพันธ์หัวหน้าและเพื่อนร่วมงานที่ยังมีชีวิตในงานปัจจุบันกับโอกาสเจรจาเงินเดือนและเลื่อนตำแหน่ง/ยศที่ผ่านคุณสมบัติแล้ว สูงสุด ±10 จุดเปอร์เซ็นต์; ไม่เปลี่ยนคะแนนผลงานหรือเกณฑ์ขั้นต่ำ ไม่เพิ่มความเครียดจาก Work Harder และไม่เพิ่ม popup. แสดงความสัมพันธ์ในเมนูงานปัจจุบัน.
- ใช้ NPC เดิม ไม่เปลี่ยน schema; เซฟที่ไม่มีคนร่วมงานใช้ค่าเป็นกลาง. เพิ่ม regression tests สำหรับคนจากงานเก่า ผู้เสียชีวิต และเพดานโอกาส. รอ CI/typecheck/build/mobile smoke; ยังไม่ทดสอบมือถือจริง. ยังขาดเหตุการณ์ทีมและระบบ HR เชิงลึก จึงยังไม่ปิด backlog 5 ทั้งหมด.

## Backlog 5 — Team journal and HR candidate (16 ธ.ค. 2569)
- PR #71 main deploy verified: https://github.com/meechiki/ThaiLife/actions/runs/49790469861 . เพิ่มเหตุการณ์ทีมตามผลงานและความสัมพันธ์จริง (15% ต่อเดือน, เว้นอย่างน้อย 6 เดือน) ลง journal เท่านั้น; HR ใช้กับความขัดแย้งในงานปัจจุบันและช่วยฟื้นความสัมพันธ์เล็กน้อย. ไม่เปลี่ยน schema หรือ RNG stream หลัก. เพิ่ม 3 regression tests; รอ CI และมือถือจริง. ยังไม่ใช่ระบบร้องเรียน/สอบสวน HR เต็มรูปแบบ.

## Backlog 6 — Internal promotion exam (17 ธ.ค. 2569)
- เพิ่มทางเลือกสอบเลื่อนยศ/ระดับภายในจากหน้าราชการปัจจุบัน ใช้เกณฑ์อายุงาน ผลงาน สมรรถภาพ วุฒิ และคะแนนจำลอง 65; จำกัดหนึ่งครั้งต่อปีต่อระดับผ่าน marker เดิม ไม่เพิ่ม schema. ผ่านแล้วปรับยศและเงินเดือนโดยคงอายุราชการ; การประเมินอัตโนมัติเดิมยังอยู่.
- เพิ่ม regression tests; รอ CI/typecheck/build/mobile smoke และ merge/deploy. ยังไม่รวมการสอบข้ามสายประทวนไปสัญญาบัตรหรือทดสอบมือถือจริง.

## Backlog 6 — Internal officer exam candidate (17 ธ.ค. 2569)
- เพิ่มทางเลือกสอบประทวนขึ้นสัญญาบัตร 4 เหล่า เกณฑ์จำลองอายุ 22–59 ปี วุฒิปริญญาตรี อายุราชการ 48 เดือน ผลงาน 75 สมรรถภาพและวินัย สอบปีละครั้ง คะแนนผ่าน 65; คงอายุราชการและไม่ลดฐานเงินเดือนทันที ไม่เพิ่ม schema.
- เพิ่ม UI และ regression tests สำหรับการปฏิเสธและเลือกสายยศ; ยังรอ CI/typecheck/build/mobile smoke และทดสอบมือถือจริง ไม่ใช่เกณฑ์ราชการจริง และยังไม่ปิด backlog จนตรวจผ่าน.

## Backlog 7 — personal league selection records candidate (18 ธ.ค. 2569)
- PR #74 main deployment verified: https://github.com/meechiki/ThaiLife/actions/runs/50081472175 . เพิ่มบันทึกตัวจริง/สำรอง/บาดเจ็บตามรอบลีกจริงแบบ optional ไม่สร้างสถิติย้อนหลัง ไม่เพิ่ม RNG; แสดงในหน้าสถิติ. สำรองหมายถึงได้รับเลือก ไม่ใช่ยืนยันลงสนาม. เพิ่ม regression ป้องกันนับซ้ำและนอกฤดูกาล. ยังไม่รวมตำแหน่งเฉพาะกีฬา ประตู/แต้ม/แอสซิสต์ หรือกีฬาเดี่ยว; รอ CI และมือถือจริง.

## Backlog 7 — league settlement regression candidate (18 ธ.ค. 2569)
- แก้การ settle รอบเดิมซ้ำที่เคยเขียน leagueImpact ทับแม้บันทึกตัวจริง/สำรองแล้ว; ยึดผลครั้งแรกและเพิ่ม regression assertion. ไม่เปลี่ยน schema หรือแก้เซฟย้อนหลัง. รอ CI และ deploy; ยังไม่ปิดข้อ 7.

## Backlog 7 — legacy league settlement guard (18 ธ.ค. 2569)
- PR #76 main deploy verified: https://github.com/meechiki/ThaiLife/actions/runs/50178759355 . Guard legacy leagueImpact entries (including zero) before creating personal records or overwriting impact; no retroactive selection inference. Regression covers legacy zero impact. Pending CI and physical-device QA; position-specific statistics remain open.

## Backlog 7 — multi-sport league rollover regression (18 ธ.ค. 2569)
- PR #77 deployment verified: https://github.com/meechiki/ThaiLife/actions/runs/50205578839 . Restrict active club promotion journal to its own sport during multi-sport rollover; otherwise a prior sport can look up the active club's destination in the wrong league list and crash. Regression covers two tracked sports and repeated settlement. No schema changes; CI and physical-device QA pending. Position-specific stats remain open.


## Backlog 7 — position records candidate (18 ธ.ค. 2569)
- PR #78 main deployment verified: https://github.com/meechiki/ThaiLife/actions/runs/50252280675 . Add deterministic sport-specific assigned positions for four league sports, record position only for new starter selections, show counts in career records. Legacy entries without position remain unknown; no change to league results or main RNG. Position assignment is game tuning, not player-selected; esports roles are generic. Goals/assists/points and individual sports remain open. Regression extended; CI and physical-device QA pending.


## Backlog 20–21 — character portrait and hairstyle candidate (18 ธ.ค. 2569)
- PR #80: shared procedural portrait shading, 12 selectable hairstyles (10 approved plus two legacy), deterministic NPC hairstyles. Existing save fields retained. Distinguish high bun and tied-back silhouette; regression tests cover validation and distinct rendered markup. Prior head 0979e9c passed tests/typecheck/build/mobile browser smoke: https://github.com/meechiki/ThaiLife/actions/runs/50298827214 . Latest test commit requires fresh CI before merge.
- Not the exact reference raster art; eye customization, three-step creator, bust portrait main header, visual QA and physical-device testing remain open. Do not mark backlog 20–21 complete.

## Backlog 21 — expression prototype (18 Dec 2569)
- PR #80: shared renderer adds happiness mouth variants, low-health under-eye shading and skin-specific blemishes; player uses live primary stats and skin score. NPC missing data stays neutral. Three rendering regression tests added; no save schema or engine changes. Pending CI. Existing procedural SVG is a prototype only, not approved raster assets; intelligence, motion, detailed age/face variants and actual mobile QA remain open.

## Backlog 21 — confusion effect candidate (18 Dec 2569)
- Previous expression prototype CI passed: https://github.com/meechiki/ThaiLife/actions/runs/50321288573 . Add intermittent pixel stars for intelligence below 25 using live base + modifier; neutral fallback, deceased guard, reduced-motion static alternative. Add boundary regression. No engine/save changes. New CI pending; approved raster assets, other animations and real-device QA remain open.

## Backlog 21 — severe health expression candidate (18 Dec 2569)
- Prior confusion effect CI passed: https://github.com/meechiki/ThaiLife/actions/runs/50331834016 . Add cheek shading below 25 health and heavy eyelids below 10, prevent normal cheek highlight from obscuring fatigue. Boundary regression added. No engine/save changes; new CI pending, raster assets and physical-device QA remain open.

## Backlog 21 — happiness tiers candidate (19 Dec 2569)
- Severe health candidate CI passed: https://github.com/meechiki/ThaiLife/actions/runs/50344156018 . Distinguish sadness below 25 with tear pixel, frown 25–49, joy 80+; test boundaries and combination with frailty. No engine/save changes. New CI pending; prototype only, approved raster assets and physical-device QA remain open.

## Backlog 21 — tear layering regression (19 Dec 2569)
- Happiness tiers CI passed: https://github.com/meechiki/ThaiLife/actions/runs/50355442172 . Paint tears after frailty and age shading so combined sadness and poor health remain visible; regression checks render order and threshold. No engine/save changes. New CI pending; raster assets and physical-device QA remain open.

## Backlog 21 — blink animation candidate (19 Dec 2569)
- Tear layering CI passed: https://github.com/meechiki/ThaiLife/actions/runs/50366881984 . Add intermittent CSS blink for living portraits, suppress during severe weakness and reduced motion; regression covers guards. No engine/save changes. Pending CI and visual QA; approved raster assets and physical-device testing remain open.

## Backlog 21 — distinct frown and brows (19 Dec 2569)
- Blink CI passed: https://github.com/meechiki/ThaiLife/actions/runs/50377707377 . Distinguish frown mouth from sadness and add furrowed brows below 50 happiness; neutral/deceased guards tested. Prototype only; no engine/save changes. New CI and visual QA pending; approved raster assets and physical-device QA remain open.

## Backlog 21 — infant silhouette candidate (19 Dec 2569)
- Frown/brows CI passed: https://github.com/meechiki/ThaiLife/actions/runs/50386543801 . Separate infant swaddle from adult torso geometry in shared portrait renderer; regression covers age boundary and both views. Prototype only; new CI, reference raster assets and physical-device QA pending. No engine/save changes.


## Backlog 21 — infant portrait framing fix (19 Dec 2569)
- Infant silhouette CI passed (build; deploy skipped): https://github.com/meechiki/ThaiLife/actions/runs/50397402956 . Move infant head up six SVG units so the swaddle remains visible in the cropped portrait; add framing regression assertions. No engine/save changes. New CI and visual QA pending; raster reference assets and physical-device QA remain open.


## Backlog 21 — infant crop bounds (19 Dec 2569)
- Prior framing CI passed tests/typecheck/build/mobile browser smoke; PR deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50405829770 . Infant cropped view now includes the complete swaddle (previous 28-unit viewport clipped its lower portion); adult/child and full views unchanged. Regression asserts viewport bounds. New CI and visual QA pending; reference raster assets and physical-device QA remain open. No save or engine changes.

## Backlog 21 — infant crop regression verification (19 Dec 2569)
- Head 66cd7ad: Actions 50421526548 passed tests/typecheck, build, mobile browser smoke and screenshot generation; PR deploy skipped. https://github.com/meechiki/ThaiLife/actions/runs/50421526548 . Main c27e513 deployment verified: https://github.com/meechiki/ThaiLife/actions/runs/50280812661 . No new gameplay or save changes. Screenshot generation is not visual acceptance; approved raster assets and physical-device QA remain outstanding. Keep PR #80 unmerged pending visual review.

## Backlog 21 — infant hairstyle silhouette (19 Dec 2569)
- Previous head 102fe77 passed tests/typecheck/build/mobile browser smoke and screenshot generation (deploy skipped): https://github.com/meechiki/ThaiLife/actions/runs/50429093603 . Render short infant hair regardless of saved style to avoid covering the swaddle; restore selected style at age 3 without mutating saves. Regression covers both portrait modes and age boundary. This is a prototype art decision; new CI, approved raster assets and visual/physical-device QA remain pending.

## Backlog 21/22 — legacy portrait stat regression (19 Dec 2569)
- Head 4e2f1c4 passed tests/typecheck/build/mobile browser smoke and screenshot generation; PR deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50434569889 . Added regression for NaN and +/-Infinity in all four optional portrait stats (4aaafeebb40ce2bdb8b5745b94000b45da5f045b); new CI pending. This tests renderer fallback, not full legacy save migration. No gameplay or save changes. Keep PR #80 unmerged pending reference art and visual/physical-device QA.

## Backlog 21 — deceased portrait consistency (19 Dec 2569)
- Head 9e6bc19 passed tests/typecheck/build/mobile browser smoke and screenshot generation (deploy skipped): https://github.com/meechiki/ThaiLife/actions/runs/50441014230 . Prevent health-driven fatigue from suppressing neutral cheek shading on deceased portraits; regression compares health 0 and 100. No save or engine changes. New CI pending; reference assets and visual/physical-device QA still outstanding.


## Backlog 21 — deceased illness tint (19 Dec 2569)
- Head 1dcecab passed tests/typecheck/build/mobile browser smoke and screenshot generation; deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50445967129 . Main deployment remains verified at c27e513. Suppress illness mouth tint for deceased portraits and extend regression to explicit unwell flag. No engine/save changes. New CI pending; reference raster assets, visual and physical-device QA remain open.

- 19 Dec: PR #80 prior head eec75e0 CI passed (tests/typecheck, build, mobile browser smoke; deploy skipped): https://github.com/meechiki/ThaiLife/actions/runs/50451599267 . Candidate normalizes child portrait width for NPCs and players alike; adult width categories retained from age 13. Regression covers both portrait modes. New CI and visual/physical-device QA pending; no save or engine changes.

- 19 Dec: PR #80 head 99b1277 passed tests/typecheck, build, mobile browser smoke and screenshot generation; deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50457487775 . Guard non-finite adult portrait build values to prevent invalid SVG geometry, with both-view regression. No save or engine changes. New CI pending; reference art and visual/physical-device QA remain open.

## Player portrait effective-stat guard — 19 ธ.ค. 2569
- PR #80 previous head 988e9bf: Actions 50462628467 passed tests/typecheck, build, mobile browser smoke and screenshots; deploy skipped for PR. Fix non-finite effective health/happiness before clamping in PixelSprite, with integration regression. No save changes; new CI pending. Final art and physical-device QA remain open.

## Player portrait BMI guard — 19 ธ.ค. 2569
- PR #80 head 23aaf47 passed tests/typecheck, build, mobile browser smoke and screenshot step; deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50468429386 . Normalize non-finite computed adult BMI before selecting portrait build, with player integration regression. No engine/save changes. New CI pending; approved raster assets and visual/physical-device QA remain open.


## Player portrait illness guard — 19 ธ.ค. 2569
- PR #80 head 35ed4b2 passed tests/typecheck, build, mobile browser smoke and screenshots; deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50473308983 . Guard non-finite base health in illness indicator, retaining valid low-health and actual condition behavior. Integration regression added; new CI pending. No engine/save changes; approved raster art and physical-device QA remain open.


## Player portrait invalid dimensions — 19 ธ.ค. 2569
- PR #80 head 53c9886 passed tests/typecheck, build, mobile browser smoke and screenshots; deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50478754773 . Reject non-finite height and nonpositive weight before computing portrait BMI; neutral visual fallback only. Regression added; new CI pending. No engine/save changes; approved raster art and physical-device QA remain open.

## Player portrait effective illness tint — 19 ธ.ค. 2569
- PR #80 head f01c643 passed tests/typecheck, build, mobile browser smoke and screenshots; deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50484654352 . Align illness tint with effective health (including modifiers and lifestyle), retain actual condition override and neutral fallback. Integration regression added. No engine/save changes; new CI pending; approved raster assets and physical-device QA remain open.


## P0 portrait test fixture regression — 19 ธ.ค. 2569
- PR #80 CI 50489989785 failed 1/300: seeded happiness selected the joy mouth, which intentionally overrides the neutral illness tint. Set happiness explicitly to 60 with zero modifier in the tint regression; retain all health assertions and production behavior. https://github.com/meechiki/ThaiLife/actions/runs/50489989785 . New CI pending; no engine/save changes, no merge or physical-device QA.

## Portrait canonical effective stats — 19 ธ.ค. 2569
- PR #80 head ee9daa8 CI passed tests/typecheck/build/mobile browser smoke/screenshots; deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50495905270 . Use canonical effective-stat calculation for valid portrait inputs, preserving neutral fallback for invalid inputs; respect adult-only lifestyle effects and zero-health rule. Regression covers childhood stale modifiers and zero health. New CI pending; no engine/save changes. Reference art and physical-device QA remain open.

## Portrait moderate intelligence expression — 19 ธ.ค. 2569
- PR #80 head 5aa6b89 passed tests/typecheck/build/mobile browser smoke/screenshots; deploy skipped: https://github.com/meechiki/ThaiLife/actions/runs/50502437036 . Add intermittent question mark at intelligence 25–49, distinct from stars below 25; suppress motion effect under reduced-motion preference. Both-view integration regression added. No engine/save changes. New CI pending; approved raster assets and visual/physical-device QA remain open.
