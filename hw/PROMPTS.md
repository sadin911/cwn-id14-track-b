# PROMPTS · พรอมต์ที่ใช้จริง (InvoiceFlow)

พรอมต์ของระยะ B ทั้ง 12 บล็อก และของการตรวจไขว้ Test Plan (D3)

| ขั้น | พรอมต์ | คำตอบ |
|---|---|---|
| D3 (Gemini · Antigravity) | [D3-prompt.md](results/answers/D3-prompt.md) | [D3-plan-review-antigravity.md](results/answers/D3-plan-review-antigravity.md) |
| B1–B3 · D3 (Codex) (`dag-planner` + `agent-team`) | ด้านล่าง ทุกบล็อก | `results/answers/B02.md` · `B04.md` · `B12.md` · `D3-R2-B11.*` · `agent-team/` |

## คำสั่งที่ใช้รัน

```text
dagplan.py dag invoiceflow-r2 --blocks blocks.json
dagplan.py plan invoiceflow-r2 --accounts yolo1,yolo2,cyolo1,cyolo2
dagplan.py export invoiceflow-r2
dagplan.py run invoiceflow-r2 --detach
team.py run --resume invoiceflow-r2-20261222-091313 --set B11.prompt=… --set B12.prompt=…
dagplan.py report invoiceflow-r2
```

## พรอมต์ของแต่ละบล็อก (จาก `graph.json` ของ run)

B11 และ B12 แสดงฉบับที่ใช้ตอน resume

### B01

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B01 (1 ใน 12 บล็อก): สรุปรายการงานค้างจากการสำรวจ D1
รายละเอียดงาน: อ่าน test/EXPLORATION.md หัวข้อสรุป · test/TEST-PLAN.md ข้อ 5 และโค้ดใน app/web แล้วเขียน BACKLOG.md: รหัส · อาการ · ไฟล์และฟังก์ชันที่ต้องแก้ · เกณฑ์ผ่าน · ระบุช่องว่างของเทสต์ที่ยังไม่มี TC ห้ามแก้โค้ด · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/BACKLOG.md (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): มีตาราง EXP-01 ถึง EXP-06 ครบ แต่ละแถวมีไฟล์ที่ต้องแก้และเกณฑ์ผ่านที่ทดสอบได้
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ BACKLOG.md
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B02

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B02 (1 ใน 12 บล็อก): ตัดสินใจวิธียกเลิกและหมดอายุของเซสชัน
รายละเอียดงาน: EXP-03: ออกจากระบบแล้วคุกกี้เดิมยังใช้ได้และไม่มีวันหมดอายุ อ่าน app/web/lib/auth.js · db.js เลือกระหว่างตาราง sessions ใน PostgreSQL กับตัวเลขรุ่นเซสชันต่อผู้ใช้ในตาราง users โดยผู้ใช้เดียวเปิดหลายเบราว์เซอร์พร้อมกันได้ และการออกจากเครื่องหนึ่งไม่ควรทำให้อีกเครื่องหลุด · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด
ผลของบล็อกนี้คือเนื้อหาของไฟล์ /workspace/plans/invoiceflow-r2/app/decision.md — ตอบเป็นเนื้อหาไฟล์ฉบับเต็มในคำตอบ ไม่ต้องเขียนไฟล์เอง (ระบบบันทึกคำตอบที่ถูกลงไฟล์นี้ให้)
เกณฑ์เสร็จ (ต้องตรวจได้): เลือกวิธีเดียว บอกอายุเซสชันเป็นตัวเลข ที่เก็บข้อมูล และเหตุผล 2 ข้อ
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/BACKLOG.md (ผลของ B01: สรุปรายการงานค้างจากการสำรวจ D1)
ห้ามแก้หรือลบไฟล์ใด ๆ ใน app/
ตอบเนื้อหาไฟล์ฉบับเต็มเท่านั้น
````

### B03

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B03 (1 ใน 12 บล็อก): ความลับของเซสชันไม่ใช้ค่าในซอร์ส (EXP-02)
รายละเอียดงาน: แก้ app/web/lib/config.js · app/web/lib/db.js · app/docker-compose.yml · app/.env.example: ส่ง SESSION_SECRET จาก compose ถ้าไม่ตั้ง ให้สุ่มครั้งแรกแล้วเก็บในตาราง settings เพื่อให้เซสชันอยู่ข้ามการรีสตาร์ต · export ฟังก์ชันอ่าน secret จาก db.js ให้ auth.js ใช้ (บล็อก B05 จะแก้ auth.js) · POST /api/test/reset ต้องไม่ลบ secret · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/app/web/lib/config.js (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): ไม่มีค่า secret คงที่ในซอร์ส และเว็บเปิดได้โดยไม่ตั้ง SESSION_SECRET
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/BACKLOG.md (ผลของ B01: สรุปรายการงานค้างจากการสำรวจ D1)
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ app/web/lib/config.js
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B04

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B04 (1 ใน 12 บล็อก): คืนรายการค้าง PROCESSING และตัด upstream ปลอม (EXP-01 · EXP-04)
รายละเอียดงาน: แก้เฉพาะ app/web/lib/dispatcher.js: ตอน startDispatcher ก่อนเปิด worker ให้คืนรายการ PROCESSING ที่ค้าง: attempts < 3 เป็น QUEUED · attempts = 3 เป็น ERROR พร้อมข้อความ error (มี web ตัวเดียว จึงไม่มี process อื่นถือรายการอยู่) · EXP-04: กรองค่า "ai" ใน X-Upstream ซึ่งเป็นชื่อกลุ่มของ NGINX · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด · พอร์ต 3430 ใน container นี้ถูกโปรเจกต์อื่นใช้อยู่: ก่อนใช้ docker compose หรือ playwright ให้ export COMPOSE_FILE=/workspace/plans/invoiceflow-r2/app/app/docker-compose.yml:/workspace/plans/invoiceflow-r2/ports.yml และ export BASE_URL=http://127.0.0.1:3441 · ห้ามแตะ container ของโปรเจกต์อื่น
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/app/web/lib/dispatcher.js (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): เริ่ม Dispatcher แล้วรายการ PROCESSING ที่ค้างจาก process ก่อนกลับเป็น QUEUED หรือ ERROR ตาม G5 · ไม่บันทึกชื่อ upstream ที่ไม่ใช่ host:port · ลำดับ G4 และ data-seq เดิมไม่เปลี่ยน
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/BACKLOG.md (ผลของ B01: สรุปรายการงานค้างจากการสำรวจ D1)
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ app/web/lib/dispatcher.js
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B05

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B05 (1 ใน 12 บล็อก): เซสชันหมดอายุและออกจากระบบแล้วใช้คุกกี้เดิมไม่ได้ (EXP-03)
รายละเอียดงาน: ทำตาม decision.md แก้ app/web/lib/auth.js · app/web/app/api/login/route.js · app/web/app/api/logout/route.js และเพิ่มตารางใน app/web/lib/db.js ถ้าจำเป็น · เทียบลายเซ็นด้วย timingSafeEqual · ใช้ secret จากฟังก์ชันของ B03 · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด · พอร์ต 3430 ใน container นี้ถูกโปรเจกต์อื่นใช้อยู่: ก่อนใช้ docker compose หรือ playwright ให้ export COMPOSE_FILE=/workspace/plans/invoiceflow-r2/app/app/docker-compose.yml:/workspace/plans/invoiceflow-r2/ports.yml และ export BASE_URL=http://127.0.0.1:3441 · ห้ามแตะ container ของโปรเจกต์อื่น
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/app/web/lib/auth.js (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): คุกกี้ที่ออกจากระบบแล้วหรือเกินอายุได้ 401 · เบราว์เซอร์อื่นของผู้ใช้เดียวกันไม่หลุด
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- {{file:B02}} (ผลของ B02: ตัดสินใจวิธียกเลิกและหมดอายุของเซสชัน)
- /workspace/plans/invoiceflow-r2/app/app/web/lib/config.js (ผลของ B03: ความลับของเซสชันไม่ใช้ค่าในซอร์ส (EXP-02))
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ app/web/lib/auth.js
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B06

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B06 (1 ใน 12 บล็อก): ตรวจ id ของรายการก่อนใช้ (EXP-05)
รายละเอียดงาน: แก้ app/web/app/api/items/[id]/override/route.js (GET และ POST) และ app/web/app/api/items/[id]/image/route.js รวม id ที่เกินช่วง bigint · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/app/web/app/api/items/[id]/override/route.js (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): id ไม่ใช่จำนวนเต็มบวกได้ 400 · id ไม่มีอยู่ได้ 404 · QUEUED/PROCESSING ยังได้ 409
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/BACKLOG.md (ผลของ B01: สรุปรายการงานค้างจากการสำรวจ D1)
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ app/web/app/api/items/[id]/override/route.js
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B07

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B07 (1 ใน 12 บล็อก): ตรวจวันที่ของรายงาน (EXP-06)
รายละเอียดงาน: เพิ่มฟังก์ชันตรวจวันจริงใน app/web/lib/report.js แล้วใช้ใน app/web/app/api/report/route.js และ app/web/app/api/report/csv/route.js · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/app/web/lib/report.js (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): 2026-13-45 · 2026-02-30 · 0000-00-00 ได้ 400 ทั้ง /api/report และ CSV · วันที่จริงได้ผลเดิม
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/BACKLOG.md (ผลของ B01: สรุปรายการงานค้างจากการสำรวจ D1)
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ app/web/lib/report.js
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B08

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B08 (1 ใน 12 บล็อก): conf_pct ที่ไม่ใช่ตัวเลข และ unit test การแปลงยอดเงิน (EXP-08)
รายละเอียดงาน: แก้ app/web/lib/problem.js เฉพาะ conf_pct: logprob ที่ไม่ใช่ตัวเลขจำกัดหรือเป็น null ให้ถือว่าไม่มีความมั่นใจ (conf_pct 0) · เขียน unit test ด้วย node:test ครอบคลุม toCents ("$ 8 825,67" · ผิดรูป) · JSON มีรั้วโค้ด · raw.text ไม่ใช่ JSON · net/vat เป็น null · gross 0 และติดลบ · ค่าขอบ R1–R4 · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/test/unit/problem.test.mjs (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): รัน node --test test/unit ผ่านทุกข้อ · conf_pct เป็นจำนวนเต็ม 0–100 เสมอ
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/BACKLOG.md (ผลของ B01: สรุปรายการงานค้างจากการสำรวจ D1)
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ test/unit/problem.test.mjs
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B09

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B09 (1 ใน 12 บล็อก): E2E ของข้อบกพร่องที่แก้
รายละเอียดงาน: เขียน Playwright ตามแบบ helpers.js และ system.spec.js · TC-FIX-1 รีสตาร์ต web ขณะมี PROCESSING แล้วต้องจบครบ · TC-FIX-2 คุกกี้ที่ลงนามด้วยค่าเริ่มต้นเก่า hw-session-secret-change-me ใช้ไม่ได้ · TC-FIX-3 ออกจากระบบแล้วคุกกี้เดิมได้ 401 · TC-FIX-4 หยุด mock ทั้งสองแล้ว /telemetry ไม่มีแถว ai (เปิดกลับและรอพร้อมตอนจบ) · TC-FIX-5 id ผิด · TC-FIX-6 วันที่ผิด · ใช้คำสั่ง docker compose แบบเดียวกับ TC-FAIL-1 · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด · พอร์ต 3430 ใน container นี้ถูกโปรเจกต์อื่นใช้อยู่: ก่อนใช้ docker compose หรือ playwright ให้ export COMPOSE_FILE=/workspace/plans/invoiceflow-r2/app/app/docker-compose.yml:/workspace/plans/invoiceflow-r2/ports.yml และ export BASE_URL=http://127.0.0.1:3441 · ห้ามแตะ container ของโปรเจกต์อื่น
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/test/e2e/hardening.spec.js (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): มี TC อย่างน้อย 1 ข้อต่อ EXP-01 ถึง EXP-06 ชื่อขึ้นต้น TC-FIX-
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/app/web/lib/dispatcher.js (ผลของ B04: คืนรายการค้าง PROCESSING และตัด upstream ปลอม (EXP-01 · EXP-04))
- /workspace/plans/invoiceflow-r2/app/app/web/lib/auth.js (ผลของ B05: เซสชันหมดอายุและออกจากระบบแล้วใช้คุกกี้เดิมไม่ได้ (EXP-03))
- /workspace/plans/invoiceflow-r2/app/app/web/app/api/items/[id]/override/route.js (ผลของ B06: ตรวจ id ของรายการก่อนใช้ (EXP-05))
- /workspace/plans/invoiceflow-r2/app/app/web/lib/report.js (ผลของ B07: ตรวจวันที่ของรายงาน (EXP-06))
- /workspace/plans/invoiceflow-r2/app/test/unit/problem.test.mjs (ผลของ B08: conf_pct ที่ไม่ใช่ตัวเลข และ unit test การแปลงยอดเงิน (EXP-08))
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ test/e2e/hardening.spec.js
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B10

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B10 (1 ใน 12 บล็อก): E2E ของช่องว่างที่รู้
รายละเอียดงาน: เขียน Playwright ตามแบบ helpers.js: TC-GAP-1 Test API ไม่มีหรือผิด X-Test-Key ถูกปฏิเสธ · TC-GAP-2 ไฟล์ .jpg ที่เนื้อหาเป็น PDF ถูกปฏิเสธ · TC-GAP-3 แก้ผลขณะ QUEUED ได้ 409 · TC-GAP-4 เลือก report-date วันอื่นแล้วได้ 0 รายการ · TC-GAP-5 fail 1 ครั้งหรือกรณีที่ mock รองรับใกล้เคียงที่สุดของ G5 (อ่าน app/mock-ai/server.js ก่อน ถ้าทำไม่ได้ให้ทดสอบประวัติ GET override แทน) · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด · พอร์ต 3430 ใน container นี้ถูกโปรเจกต์อื่นใช้อยู่: ก่อนใช้ docker compose หรือ playwright ให้ export COMPOSE_FILE=/workspace/plans/invoiceflow-r2/app/app/docker-compose.yml:/workspace/plans/invoiceflow-r2/ports.yml และ export BASE_URL=http://127.0.0.1:3441 · ห้ามแตะ container ของโปรเจกต์อื่น
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/test/e2e/gaps.spec.js (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): มี TC-GAP-1 ถึง TC-GAP-5 และไม่ซ้ำกับ TC เดิม
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/BACKLOG.md (ผลของ B01: สรุปรายการงานค้างจากการสำรวจ D1)
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ test/e2e/gaps.spec.js
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่
````

### B11

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B11 (1 ใน 12 บล็อก): ปรับ Test Plan และตรวจไขว้ต่างค่าย (D3)
รายละเอียดงาน: ผู้ทำแก้ test/TEST-PLAN.md เท่านั้น ผู้ตรวจอ่านทั้งแผนเทียบ docs/REQUIREMENTS.md และไฟล์ spec แล้วให้ระดับ สูง/กลาง/ต่ำ ทุกข้อ · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/test/TEST-PLAN.md (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): TC-FIX และ TC-GAP ทุกข้ออยู่ในแผนพร้อมขั้นตอน ผลที่คาดหวัง และรหัส FR/BR · ทุก FR และ BR มี TC · ค่าขอบถูกต้องตาม REQUIREMENTS · ไม่อ้างผลที่ยังไม่ได้รัน
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/test/e2e/hardening.spec.js (ผลของ B09: E2E ของข้อบกพร่องที่แก้)
- /workspace/plans/invoiceflow-r2/app/test/e2e/gaps.spec.js (ผลของ B10: E2E ของช่องว่างที่รู้)
ห้ามแก้หรือลบไฟล์ของบล็อกอื่น เขียนเฉพาะ test/TEST-PLAN.md
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่

รอบ resume: หลังรอบก่อน โค้ดและ spec ถูกแก้แล้ว อ่านไฟล์ปัจจุบันก่อนแก้แผน: hardening.spec.js (TC-FIX-2 มีแถวเซสชันจริง · TC-FIX-5 ตรวจ GET/POST override และ image ทั้ง 400 และ 404 · TC-FIX-6 ตรวจทั้ง JSON และ CSV) · route report, report/csv, image เชื่อมตัวตรวจแล้ว · docker-compose ส่ง SESSION_SECRET แล้ว · ผลรันจริงอยู่ใน HOST-RUN.log ให้แผนตรงกับไฟล์เหล่านี้ · ใส่ระดับความสำคัญ สูง/กลาง/ต่ำ ให้ TC-FIX และ TC-GAP ทุกข้อ · ข้อที่ไม่มี FR/BR ตรงกัน ให้เขียนว่า "ไม่มี FR/BR โดยตรง" พร้อมเหตุผล ถือว่าผ่านเกณฑ์รหัส
````

### B12

````text
เป้าหมายรวมของโปรเจกต์: InvoiceFlow รอบที่ 2: แก้ข้อบกพร่องที่ยังค้างจากการสำรวจ D1 (EXP-01 ถึง EXP-06) เพิ่มเทสต์ที่ขาด และตรวจไขว้ Test Plan ต่างค่าย โดยเว็บรุ่นแรกทำงานและผ่านเทสต์เดิมอยู่แล้ว
คุณรับผิดชอบบล็อก B12 (1 ใน 12 บล็อก): รวม เปิดระบบ และรันเทสต์ทั้งหมด
รายละเอียดงาน: docker ใช้ได้ใน container นี้ (Docker-in-Docker) · cd app && cp .env.example .env && docker compose up -d --build · cd test/e2e && npm ci && npx playwright test (ถ้าเบราว์เซอร์ไม่ตรงรุ่นใช้ npx playwright install chromium) · แก้โค้ดหรือ spec ใหม่ที่ผิดได้ แต่ห้ามแก้ผลหรือข้ามเทสต์ · จบแล้ว docker compose down ของโปรเจกต์นี้เท่านั้น · ถ้ารันไม่ได้ให้เขียนตามจริง · ข้อจำกัด: ห้ามเปลี่ยนกติกา R1–R4 · G1–G12 · data-testid · ข้อความ API ที่เทสต์เดิมใช้ · พฤติกรรม BUG_MODE · ห้ามแก้ไฟล์ใน test/e2e/rules.spec.js และ test/e2e/system.spec.js เว็บต้องเปิดได้ด้วย cp .env.example .env แล้ว docker compose up -d --build โดยไม่แก้ไฟล์ใด · พอร์ต 3430 ใน container นี้ถูกโปรเจกต์อื่นใช้อยู่: ก่อนใช้ docker compose หรือ playwright ให้ export COMPOSE_FILE=/workspace/plans/invoiceflow-r2/app/app/docker-compose.yml:/workspace/plans/invoiceflow-r2/ports.yml และ export BASE_URL=http://127.0.0.1:3441 · ห้ามแตะ container ของโปรเจกต์อื่น
ไฟล์ผลที่ต้องเขียน: /workspace/plans/invoiceflow-r2/app/TEST-RUN.md (โฟลเดอร์ทำงานร่วมของทีม = /workspace/plans/invoiceflow-r2/app)
เกณฑ์เสร็จ (ต้องตรวจได้): TEST-RUN.md มีผลจริงของ unit test · Playwright BUG_MODE=0 และ BUG_MODE=1 พร้อมจำนวนผ่าน/ล้มและสาเหตุของทุกข้อที่ล้ม
ไฟล์ของบล็อกก่อนหน้าที่ต้องอ่านก่อนเริ่ม (อ่านเองจากไฟล์ ไม่ต้องให้ใครส่งเนื้อหามา):
- /workspace/plans/invoiceflow-r2/app/test/unit/problem.test.mjs (ผลของ B08: conf_pct ที่ไม่ใช่ตัวเลข และ unit test การแปลงยอดเงิน (EXP-08))
- /workspace/plans/invoiceflow-r2/app/test/TEST-PLAN.md (ผลของ B11: ปรับ Test Plan และตรวจไขว้ต่างค่าย (D3))
บล็อกนี้เป็นบล็อกรวมระบบ/ทดสอบสุดท้าย (รันคนเดียว) แก้ไฟล์ของบล็อกอื่นได้เท่าที่จำเป็นเพื่อรวมและทดสอบ
ห้ามทำงานนอกโฟลเดอร์ app/ ของแผนนี้
เมื่อเสร็จ ตอบสั้น ๆ 1–2 บรรทัดว่าเขียนไฟล์อะไร (path) และผ่านเกณฑ์เสร็จหรือไม่

รอบ resume: image web build ใน container นี้ไม่ได้ (runc/rosetta error จากการรันข้อ A) จึงมีการรัน Playwright บนเครื่องโฮสต์แทน ผลดิบอยู่ใน HOST-RUN.log · ให้รัน node --test test/unit/*.test.mjs และ node --check กับไฟล์ที่แก้ด้วยตัวเอง ตรวจว่าโค้ดเชื่อมกันครบ แล้วเขียน TEST-RUN.md โดยแยกให้ชัดว่าส่วนไหนรันเอง ส่วนไหนคัดจาก HOST-RUN.log · ไม่ต้องลอง docker
````
