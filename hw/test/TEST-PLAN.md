# Test Plan · InvoiceFlow (แทร็ก B ข้อ 3)

อ้างอิง: [USER-STORIES](../docs/USER-STORIES.md) · [REQUIREMENTS](../docs/REQUIREMENTS.md) · [DESIGN](../docs/DESIGN.md) · [TEST-DATA](../docs/TEST-DATA.md) · [BACKLOG](../BACKLOG.md) (EXP-01–06) · สคริปต์ `test/e2e/rules.spec.js` · `test/e2e/system.spec.js` · `test/e2e/hardening.spec.js`  · `test/e2e/gaps.spec.js`  · เทสต์ระดับฟังก์ชัน `test/unit/problem.test.mjs`

> **สถานะ (2026-12-22):** แผนนี้มี TC-FIX-1…6 (ยืนยันการแก้ EXP-01–06) และ TC-GAP-1…5 (ปิดช่องว่างที่รู้) รวมเป็น **61 ข้อ** · แต่ละข้อมีระดับความสำคัญ สูง/กลาง/ต่ำ (§2.4) · **ผลรันจริงมีแหล่งเดียวคือ [`HOST-RUN.log`](../HOST-RUN.log)** (รันบนโฮสต์ macOS + Docker หลังรวมโค้ด · Playwright `--reporter=list`): โหมดปกติ **61 passed (3.1m)** · `BUG_MODE=1` **4 failed · 57 passed (3.2m)** ล้มเฉพาะ TC-R1-3 · TC-R1-4 · TC-R2-2 · TC-G3-2 · ล็อกมีผลรายข้อครบ 61 ข้อ · เทสต์ระดับฟังก์ชัน `node --test 'test/unit/*.mjs'` ผู้เขียนแผนรันใน container (Node v22.23.4) ได้ 11 ผ่าน 0 ล้ม · กติกา R1–R4 · G1–G12 · `data-testid` · ข้อความ API ที่เทสต์เดิมใช้ และพฤติกรรม `BUG_MODE` ไม่เปลี่ยน

## 1. ขอบเขตและวิธีทดสอบ

- **ขอบเขต:** เว็บโหมดจำลอง (`AI_MODE=mock`) เท่านั้น · Test Case 61 ข้อในชุด Playwright รันกับ `mock-ai-0/1` ผ่าน NGINX ในเครื่องเดียว · **ไม่ครอบคลุม** การทดสอบบน GPU จริง (คุณภาพโมเดล NFR-01/02 · ความเร็ว NFR-03/04/05 · Failover บน GPU NFR-09) ซึ่งวัดแยกในระยะ M/C แล้ว · ยกเว้น TC-GPU-1 (§2.3) ที่ตรวจการตั้งค่าโหมด GPU ของ FR-25 นอกชุด Playwright
- **เครื่องมือ:** Playwright (`@playwright/test`) · `workers: 1` (แชร์ฐานข้อมูลเดียวกัน ทดสอบทีละข้อ) · `retries: 0` · timeout ต่อข้อ 120 วินาที · `video: 'on'` ทุกข้อ · ทุกไฟล์ spec บันทึกวิดีโอลง `test/evidence/` ด้วย `videoSaver` แล้วแปลงเป็น GIF ด้วย `test/make-gifs.sh`
- **เทสต์ระดับฟังก์ชัน (เสริม ไม่นับใน 61 ข้อ):** `node --test 'test/unit/*.mjs'` ทดสอบ `toCents` · `interpretRaw` · `conf_pct` · `statusFromAnswer` ของ `app/web/lib/problem.js` ตรง ใช้ปิดช่องว่างที่ mock สร้างข้อมูลไม่ได้ (ดู §5) · รันได้โดยไม่ต้องติดตั้ง dependency ของเว็บ (ใน container ไม่มี `app/web/node_modules` และรันผ่าน) · ผล 2026-12-22: **11 ผ่าน · 0 ล้ม**
- **ก่อนทุกข้อ:** `POST /api/test/reset` (ล้างข้อมูล) และเปิด Dispatcher
- **การเปิดระบบ:** `cd app && cp .env.example .env && docker compose up -d --build` (ไม่แก้ไฟล์ใด) · เปิดโหมดบั๊กด้วย `BUG_MODE=1` ใน `.env` (ดู [BUG-HUNT.md](BUG-HUNT.md)) · `docker-compose.yml` ส่ง `SESSION_SECRET: ${SESSION_SECRET:-}` ให้ service `web` แล้ว (ว่าง = เว็บสุ่ม secret ครั้งแรกแล้วเก็บใน `settings.session_secret` ไม่ใช้ค่าคงที่ในซอร์ส) จึงไม่ต้องแก้ `.env` · `HOST-RUN.log` บันทึก `up exit 0` และ `/api/health` ตอบ `{"status":"ok"}` หลัง 17 วินาที · หมายเหตุสภาพแวดล้อม: ใน container ของทีม build image ด้วย compose ล้ม ("rosetta error") จึงใช้ผลบนโฮสต์เป็นผลรันอ้างอิง
- **การรัน:** `cd test/e2e && npm install && npx playwright test` · รันเฉพาะ TC-FIX และ TC-GAP: `npx playwright test hardening.spec.js gaps.spec.js`
- **ระดับความสำคัญของ TC-FIX/TC-GAP:** **สูง** = ถ้าล้มแปลว่ามีช่องโหว่ด้านสิทธิ์/ความปลอดภัย หรือข้อมูลหาย/ค้างถาวร (ต้องผ่านก่อนส่งมอบ) · **กลาง** = ผลหรือข้อมูลที่ผู้ใช้เห็นผิด หรือเว็บตอบ 500 แทนข้อผิดพลาดที่ถูกต้อง แต่ไม่รั่วข้อมูล · **ต่ำ** = เพิ่มเส้นทางให้กติกาที่มี TC อื่นครอบคลุมค่าขอบแล้ว หรือกรณีที่ผู้ใช้เข้าถึงได้เฉพาะเมื่อพิมพ์ URL เอง
- **เงื่อนไขเพิ่มของ TC-FIX-1 · TC-FIX-2 · TC-FIX-4:** เครื่องที่รัน Playwright ต้องสั่ง `docker compose` ได้ และสคริปต์สั่งจากโฟลเดอร์ `app/` (TC-FIX-1: `db` + `restart web` · TC-FIX-2: `exec db psql` ใส่แถว `sessions` · TC-FIX-4: `stop`/`start` `mock-ai-0` `mock-ai-1` และ `exec nginx wget`) จึงรันกับเว็บที่เปิดด้วย compose ในเครื่องเดียวกันเท่านั้น · TC-FIX-4 หยุด mock ทั้งสองแล้วเปิดคืนใน `finally` และรอ `/health` ของทั้งคู่ก่อนจบ
- รูปแบบ ID: `TC-<กติกา>-<เลข>` · `TC-FIX-n` = ยืนยันการแก้ EXP-0n · `TC-GAP-n` = ช่องว่างที่รู้จาก D1 · GIF อยู่ที่ `test/evidence/TC-xx.gif`
- ข้อมูลของ mock มาจากชื่อไฟล์ `n<net_c>_v<vat_c>_g<gross_c>_m<M>` จึงทดสอบได้เฉพาะรูปแบบคำตอบที่ mock ให้ (ยอดเงินรูป `$ N,NN` · `conf_pct` 90) ไม่ได้ทดสอบการอ่านภาพจริง · mock ไม่มีโหมด "ล้ม 1 ครั้ง" มีแค่ `fail2` (ล้ม 2 ครั้งแรก) และ `poison` (ล้มเสมอ)

## 2. Test Case ทั้ง 61 ข้อ

คอลัมน์ "ผูกกับ" ใช้ FR/BR/NFR/US ตาม [REQUIREMENTS](../docs/REQUIREMENTS.md) · ข้อมูลที่ใช้ดู [TEST-DATA](../docs/TEST-DATA.md)

### 2.1 `rules.spec.js` — กติกาเฉพาะ R1–R4 · G7 · mock (17 ข้อ)

ขั้นตอนเหมือนกันทุกข้อ (ยกเว้น TC-R4-4): ล็อกอิน `staff1` → `/submit` เลือกไฟล์ชื่อที่ระบุ 1 ไฟล์ → `submit-send` → `submit-ok` → `/results` → รอแถวเดียวได้สถานะสุดท้าย → อ่าน `data-status`

| ID | ทดสอบ | ไฟล์ที่ส่ง | ผลที่คาดหวัง | ผูกกับ |
|---|---|---|---|---|
| TC-R1-1 | R1 · D = 0 | `n10000_v700_g10700_m0` | `OK` | FR-09 · FR-10 · BR-R1 · BR-CV · US-05 · US-18 |
| TC-R1-2 | R1 · D = 1 (เส้น) | `n10000_v700_g10701_m0` | `OK` | FR-10 · BR-R1 · NFR-12 · US-05 |
| TC-R1-3 | R1 · D = 2 ด้านเกิน | `n10000_v700_g10702_m0` | `ALERT` | FR-10 · BR-R1 · NFR-12 · US-05 |
| TC-R1-4 | R1 · D = 2 ด้านขาด | `n10000_v700_g10698_m0` | `ALERT` | FR-10 · BR-R1 · NFR-12 · US-05 |
| TC-R2-1 | R2 · `gross_c` = 999,999 | `n934579_v65420_g999999_m0` | `OK` | FR-10 · BR-R2 · US-06 |
| TC-R2-2 | R2 · `gross_c` = 1,000,000 พอดี | `n934579_v65421_g1000000_m0` | `WARN` | FR-10 · BR-R2 · US-06 |
| TC-R2-3 | R2 · `gross_c` = 1,000,001 | `n934579_v65422_g1000001_m0` | `WARN` | FR-10 · BR-R2 · US-06 |
| TC-R3-1 | R3 · M = 0 | `n10000_v700_g10700_m0` | `OK` | FR-09 · FR-10 · BR-R3 · US-07 |
| TC-R3-2 | R3 · M = 1 | `n10000_v700_g10700_m1` | `WARN` | FR-09 · FR-10 · BR-R3 · US-07 |
| TC-R3-3 | R3 · M = 2 | `n10000_v700_g10700_m2` | `ALERT` | FR-10 · BR-R3 · US-07 |
| TC-R4-1 | R4 · `gross` = `null` | `n0_v0_g0_m0` | `INVALID` | FR-10 · BR-R4 · US-08 |
| TC-R4-2 | R4 · `gross_c` = 1 | `n1_v0_g1_m0` | `OK` | FR-10 · BR-R4 · US-08 |
| TC-R4-3 | R4 · `gross_c` = 2 | `n2_v0_g2_m0` | `OK` | FR-10 · BR-R4 · US-08 |
| TC-R4-4 | R4 · `gross_c` = 0 และติดลบ (ระดับฟังก์ชัน) | ไม่ส่งไฟล์ — เรียก `interpretRaw` → `statusFromAnswer` ของ `app/web/lib/problem.js` ตรง ด้วย `gross` = `"$ 0,00"` · `"$ -5,00"` · `"$ 0,01"` | `gross_c` 0 → `INVALID` · −500 → `INVALID` · 1 → `OK` | FR-09 · FR-10 · BR-R4 · BR-CV · US-08 |
| TC-PRI-1 | G7 · R2 (`WARN`) + R3 M=2 (`ALERT`) → `ALERT` | `n934579_v65421_g1000000_m2` | `ALERT` | FR-10 · BR-G7 · US-09 |
| TC-PRI-2 | G7 · `gross` `null` + M=2 → `INVALID` | `n10000_v700_g0_m2` | `INVALID` | FR-10 · BR-G7 · US-09 |
| TC-MOCK-1 | ชื่อไฟล์ไม่ตรงรูปแบบ → `n10000_v700_g10700_m0` | `scan.jpg` | `OK` | FR-22 · FR-09 · US-18 |

TC-R4-4 ทดสอบระดับฟังก์ชันเพราะ mock ให้ `gross_c` = 0 หรือติดลบไม่ได้ (`g0` = `null` · รูปแบบชื่อไฟล์รับเฉพาะตัวเลขบวก) สคริปต์อ่านซอร์ส `problem.js` ของเว็บแล้ว import ตรง (ไฟล์นี้ไม่มี import ระดับบนสุด) จึงเป็นโค้ดเดียวกับที่ Dispatcher ใช้ แต่ไม่ได้ผ่านเส้นทาง Dispatcher → `/results`

### 2.2 `system.spec.js` — กติกากลาง G1–G12 · บัญชี · Load balance · Failover (33 ข้อ)

| ID | ทดสอบ | ขั้นตอน | ผลที่คาดหวัง | ผูกกับ |
|---|---|---|---|---|
| TC-AUTH-1 | ล็อกอิน 4 บัญชี · รหัสผิด | วนล็อกอิน `staff1` `staff2` `reviewer1` `admin1` ตรวจ URL หลังเข้า แล้วออกจากระบบ · ล็อกอิน `staff1` ด้วย `wrong-pass` | ไป `/submit` `/submit` `/results` `/telemetry` · รหัสผิด `login-error` แสดง อยู่ที่ `/login` | FR-01 · FR-18 · BR-G12 · NFR-10 · US-01 |
| TC-AUTH-2 | `build-stamp` | เปิด `/login` | ข้อความตรงรูปแบบ `hw-14b-… mock … <ISO UTC>Z` | FR-19 |
| TC-HEALTH-1 | `/api/health` | ไม่ล็อกอิน `GET /api/health` · เปิด URL เดียวกันในเบราว์เซอร์ | 200 · body `{"status":"ok"}` | FR-21 · NFR-07 |
| TC-G1-1 | ชุด 30 ใบรับ | `staff1` ส่ง 30 ไฟล์ OK · รอผล | `submit-ok` · 30 แถว ทุกแถว `OK` (รอสูงสุด 90 วินาที) | FR-02 · FR-05 · BR-G1 · NFR-08 · NFR-15 · US-02 · US-21 |
| TC-G1-2 | ชุด 31 ใบปฏิเสธ | ส่ง 31 ไฟล์ · ไป `/results` | `submit-error` มี "30" · 0 แถว | FR-03 · BR-G1 · US-02 |
| TC-G1-3 | ไม่เลือกรูป | ไม่ใส่ไฟล์ กดส่ง | `submit-error` แสดง | FR-03 · BR-G1 · US-02 |
| TC-G2-1 | ไฟล์ 5×1024×1024 ไบต์ | ส่ง PNG 5,242,880 ไบต์ | `submit-ok` | FR-04 · BR-G2 · US-03 |
| TC-G2-2 | ไฟล์ +1 ไบต์ | ส่ง PNG 5,242,881 ไบต์ | `submit-error` มี "5 MB" | FR-04 · BR-G2 · US-03 |
| TC-G2-4 | ไฟล์ −1 ไบต์ | ส่ง PNG 5,242,879 ไบต์ (5×1024×1024 − 1) | `submit-ok` · 1 แถวได้สถานะสุดท้าย | FR-04 · BR-G2 · US-03 |
| TC-G2-3 | ผิดชนิดแม้ 1 ไฟล์ | ส่ง JPG + `note.txt` + JPG | `submit-error` มี `note.txt` · 0 แถว | FR-04 · BR-G2 · US-03 |
| TC-G3-1 | ชุดด่วน 5 รับ | ติ๊กด่วน ส่ง 5 ไฟล์ | `submit-ok` · ทุกแถว `data-urgent="true"` | FR-02 · FR-03 · FR-11 · BR-G3 · US-04 |
| TC-G3-2 | ชุดด่วน 6 ปฏิเสธ | ติ๊กด่วน ส่ง 6 ไฟล์ | `submit-error` มี "5" · 0 แถว | FR-03 · BR-G3 · US-04 |
| TC-G3-3 | ชุดด่วน 1 รับ | ติ๊กด่วน ส่ง 1 ไฟล์ | `submit-ok` · แถว `data-urgent="true"` | FR-02 · FR-03 · FR-11 · BR-G3 · US-04 |
| TC-G4-1 | ลำดับ 4 : 1 | หยุด Dispatcher → ส่งปกติ 10 + ด่วน 5 + ด่วน 5 (ผ่าน API) → เปิด Dispatcher → รอครบ 20 → เรียงตาม `data-seq` | ไม่มีด่วนติดกัน 5 ขณะมีปกติรอ · ด่วน 10 รายการถูกหยิบก่อนปกติรายการที่ 3 · `data-seq` = 1…20 | FR-06 · FR-11 · BR-G4 · US-15 |
| TC-G4-2 | ด่วนติดกัน 3 และ 4 ขณะมีปกติรอ | หยุด Dispatcher → ส่งปกติ 3 + ด่วน 5 (ผ่าน API) → เปิด → เรียงตาม `data-seq` | ลำดับ `UUUUNUNN` พอดี (หลังด่วนติดกัน 3 ตัวถัดไปยังเป็นด่วน · หลังด่วนติดกัน 4 ตัวถัดไปเป็นปกติ) · `data-seq` = 1…8 | FR-06 · FR-11 · BR-G4 · US-15 |
| TC-G4-3 | ไม่มีปกติรอ | หยุด Dispatcher → ส่งปกติ 1 + ด่วน 5 + ด่วน 5 → เปิด → เรียงตาม `data-seq` | ลำดับ `UUUUNUUUUUU` พอดี (หลังปกติรายการเดียวถูกหยิบ ไม่มีปกติรอ ด่วนติดกัน 6 ได้) · `data-seq` = 1…11 | FR-06 · FR-11 · BR-G4 · US-15 |
| TC-G5-1 | ลองซ้ำ 3 ครั้ง | ส่ง `fail2_…` · `poison_…` · ไฟล์ปกติ ในชุดเดียว | `fail2` → `OK` `attempts=3` · `poison` → `ERROR` `attempts=3` · ปกติ → `OK` `attempts=1` | FR-08 · FR-11 · FR-22 · BR-G5 · NFR-11 · US-17 |
| TC-G6-1 | เพดาน 429 | หยุด Dispatcher → ส่งปกติ 6×30 + 20 (= 200) → ส่ง 1 รูป → ส่งด่วน 2 → ส่ง 1 รูปผ่านหน้าเว็บ → `admin1` เปิด `/telemetry` | 200 รับ (201) · รูปที่ 201 → 429 + `Retry-After: 60` · ชุดด่วนรับ (201) · `submit-error` มี "วินาที" · `telemetry-pending` = `200` | FR-05 · FR-16 · FR-17 · BR-G6 · US-16 · US-24 |
| TC-G6-2 | P + n = 199 · สูตร `Retry-After` | หยุด Dispatcher → ส่งปกติ 6×30 + 19 (= 199) → ส่ง 10 รูป (API) → ส่ง 10 รูปผ่านหน้าเว็บ → `admin1` เปิด `/telemetry` | 199 รับ (201) · P + n = 209 → 429 + `Retry-After: 120` (= max(60, ⌈9 ÷ 8⌉ × 60)) · `submit-error` มี "120" · `telemetry-pending` = `199` | FR-05 · FR-16 · FR-17 · BR-G6 · US-16 |
| TC-G8-1 | แก้ผล | `staff1` ส่ง `n10000_v700_g10700_m2` (ไม่เห็น `override-open`) → `reviewer1` แก้เป็น `OK` ด้วยเหตุผล 9 ตัว (ปฏิเสธ) · 10 ตัว (รับ) · แก้เป็น `WARN` ด้วย 11 ตัว (รับ) | `data-status` ตามที่แก้ · `data-original-status` = `ALERT` ตลอด | FR-12 · FR-13 · BR-G8 · NFR-12 · US-10 |
| TC-G9-1 | อัตราปกติ 80.0 · ไม่นับ INVALID · NA | seed U1: 4 OK + 1 ALERT + 3 INVALID → `/report` | U1 `80.0` · `none` · total 8 · n-invalid 3 · U2 `NA` `none` | FR-14 · BR-G9 · BR-G10 · NFR-12 · US-12 · US-13 |
| TC-G10-1 | อัตรา 79.9 แดง | seed U1: 107 OK + 27 ALERT | `79.9` · `red` | FR-14 · BR-G10 · NFR-12 · US-13 |
| TC-G10-2 | อัตรา 81.8 ไม่แดง · ปัดครึ่งขึ้น | seed 9 OK + 2 ALERT → ตรวจ · reset · seed 1 OK + 15 ALERT | `81.8` `none` · แล้ว `6.3` | FR-14 · BR-G9 · BR-G10 · NFR-12 · US-12 · US-13 |
| TC-G10-3 | อัตรา 80.1 ไม่แดง | seed U1: 109 OK + 27 ALERT | 109 ÷ 136 × 100 = 80.147 → `80.1` · `none` | FR-14 · BR-G9 · BR-G10 · NFR-12 · US-13 |
| TC-G9-3 | ไม่นับ `ERROR` แต่แสดงจำนวน | seed U1: 4 OK + 1 ALERT + 2 `poison_…` (→ `ERROR`) + 1 INVALID → `/report` → กด `report-export-csv` | `80.0` (= 4 ÷ 5 · ถ้านับ ERROR จะได้ 57.1) · `none` · total 8 · n-error 2 · n-invalid 1 · CSV แถว U1 `8,4,0,1,1,2,80.0` | FR-14 · FR-15 · BR-G9 · BR-G11 · NFR-12 · US-12 |
| TC-G9-2 | อัตราเปลี่ยนตามการแก้ผล | seed 9 OK + 1 ALERT (90.0) → `reviewer1` แก้ ALERT → OK → `/report` | ก่อนแก้ `90.0` · หลังแก้ `100.0` | FR-12 · FR-14 · BR-G9 · US-12 |
| TC-G11-1 | CSV | seed 4 OK + 1 ALERT + 2 WARN + 1 INVALID → กด `report-export-csv` | หัวคอลัมน์ถูก · แถว U1 `8,4,2,1,1,0,57.1` · แถว U2 `0,0,0,0,0,0,NA` · ตรงกับ `report-row` | FR-15 · BR-G11 · US-14 |
| TC-G12-1 | สิทธิ์ 3 บทบาท | ตาม [TEST-DATA §12](../docs/TEST-DATA.md) | `staff1` เปิด `/telemetry` `/report` ไม่ได้ · `staff2` ไม่เห็นของ U1 · `reviewer1` เห็น U1+U2 · `admin1` `/submit` ไม่ได้ และ API 403 ทั้ง 3 | FR-18 · BR-G12 · NFR-10 · US-11 |
| TC-G12-2 | สิทธิ์ผู้ตรวจทาน | `reviewer1` เปิด `/submit` · `POST /api/batches` · `GET /api/report` · `GET /api/telemetry` · เปิด `/telemetry` | `/submit` → `/login` · batches 403 · report 200 · telemetry 200 และหน้าเปิดได้ (คงพฤติกรรมตาม DESIGN §7.4 · ข้อกำหนดไม่ชัด ดูข้อ 5) | FR-18 · BR-G12 · US-11 |
| TC-G12-3 | สิทธิ์ผู้ส่งงาน · ภาพข้ามแผนก | `staff1` ส่ง 1 ใบ → `GET /api/items/:id/image` → เรียก API ต้องห้าม → `staff2` ดึงภาพเดียวกัน | ภาพของตัวเอง 200 `image/jpeg` · `GET /api/report` `/api/report/csv` `/api/telemetry` และ `GET`/`POST /api/items/:id/override` → 403 · `staff2` ได้ 404 ไม่ได้ภาพ · `/api/results` ของ `staff2` 0 แถว | FR-11 · FR-18 · BR-G12 · US-11 · US-19 |
| TC-G12-4 | สิทธิ์ผู้ดูแลระบบ · ไม่ล็อกอิน | `admin1` เปิด `/results` `/report` และเรียก API · ออกจากระบบ → เปิดทุกหน้า · เรียก API โดยไม่มีคุกกี้ | `admin1`: `/results` `/report` → `/login` · `GET /api/report` `/api/report/csv` `/api/items/1/image` `/api/items/1/override` → 403 · ไม่ล็อกอิน: `/submit` `/results` `/report` `/telemetry` → `/login` · API 8 เส้น (`GET` results · report · report/csv · telemetry · image · override · `POST` batches · override) → 401 | FR-18 · BR-G12 · NFR-10 · US-11 |
| TC-LB-1 | `least_conn` กระจาย 2 upstream | ล้างล็อก NGINX · ส่ง 30 ใบ · `admin1` เปิด `/telemetry` · อ่าน `nginx_access.log` | `upstream-row` 2 แถว `data-count` > 0 ทั้งคู่ · ล็อกมี `$upstream_addr` 2 ค่า | FR-07 · FR-16 · FR-23 · NFR-14 · US-23 · US-24 |
| TC-FAIL-1 | Failover (mock) | `docker compose stop mock-ai-1` → รอ 10 วินาที → ส่ง 20 ใบ → รอผล → `admin1` เปิด `/telemetry` → `docker compose start mock-ai-1` | 20 รายการไม่มี `ERROR` · `upstream-row[data-state=down]` = 1 แถว | FR-07 · FR-08 · FR-16 · FR-23 · NFR-09 · US-23 |

### 2.3 Test Case โหมด GPU — รันนอกชุด Playwright (1 ข้อ)

| TC | ทดสอบ | ขั้นตอน | ผลที่คาดหวัง | ผูกกับ |
|---|---|---|---|---|
| TC-GPU-1 | การตั้งค่าโหมด GPU | (ก) บนเครื่องเช่า: เปิดเว็บด้วย `AI_MODE=gpu` · `AI_BASE_URL` · `AI_API_KEY` จาก `.env` แล้วรัน `gpu_scenes.mjs e2e` ส่ง 10 รายการ · (ข) ในเครื่องเรา: `AI_MODE=gpu` ฐานข้อมูลว่าง ไม่ตั้ง `SEED_PASSWORD` แล้วนับแถว `users` จากนั้นตั้ง `SEED_PASSWORD` เปิดใหม่แล้วนับซ้ำ · (ค) ยิง `/predict` ผ่าน NGINX แบบไม่มี key · key ผิด · key ถูก | (ก) 10 รายการได้ HTTP 200 จาก upstream บน GPU และ `build-stamp` มี `gpu` กับ instance id · (ข) `users` = 0 แล้วเป็น 4 · (ค) 401 · 401 · 200 | FR-25 · FR-23 · NFR-10 · US-22 · US-23 |

### 2.4 `hardening.spec.js` — ยืนยันการแก้ข้อบกพร่อง EXP-01–06 (6 ข้อ)

ใช้ไฟล์ `n10000_v700_g10700_m0` (D 0 · M 0 → `OK` ไม่พึ่งกติกาที่ `BUG_MODE` บิด) · คอลัมน์ "ผลที่คาดหวัง" คือสิ่งที่สคริปต์ assert จริง ณ ไฟล์ปัจจุบัน · คอลัมน์ "เกณฑ์ BACKLOG ที่สคริปต์ยังไม่ assert" บอกส่วนที่เหลือของเกณฑ์ผ่าน (บันทึกเป็นช่องว่างใน §5) · คอลัมน์ "ผูกกับ" ใส่**เฉพาะ FR/BR ที่สคริปต์ assert จริง** · ถ้าผลหลักไม่มี FR/BR ใน REQUIREMENTS รองรับ เขียน "ไม่มี FR/BR โดยตรง" พร้อมเหตุผล · ผลรัน: ผ่านทั้ง 6 ข้อทั้งโหมดปกติและ `BUG_MODE=1` ตาม `HOST-RUN.log` (ไม่อยู่ในรายการล้มของทั้งสองโหมด)

| ID | EXP | ระดับ | ขั้นตอน | ผลที่คาดหวัง (assert) | เกณฑ์ BACKLOG ที่สคริปต์ยังไม่ assert | ผูกกับ |
|---|---|---|---|---|---|---|
| TC-FIX-1 | EXP-01 | **สูง** — รายการค้าง `PROCESSING` ไม่มีวันได้ผลและกินเพดาน G6 ถาวร | หยุด Dispatcher → `staff1` ส่ง 2 ไฟล์ปกติ (`…_retry` · `…_exhausted`) ผ่านหน้าเว็บ → `submit-ok` → ใน `db` ตั้งทั้ง 2 แถวเป็น `PROCESSING` (แถว id ต่ำสุด `attempts` = 1 · อีกแถว `attempts` = 3) จำลองเว็บล่มกลางงาน → `docker compose restart web` → รอ `GET /api/health` = 200 (≤ 30 วินาที) → เปิด Dispatcher → `/results` รอ 2 แถวได้สถานะสุดท้าย | ทั้ง 2 แถวได้สถานะสุดท้าย (ไม่ค้าง `PROCESSING`) · `ERROR` = 1 แถวพอดี (แถวที่ค้างครบ 3 ครั้ง ไม่มีครั้งที่ 4 · G5) · มีอย่างน้อย 1 แถวเป็น `OK`/`WARN`/`ALERT`/`INVALID` (แถวที่กลับเข้าคิว) | `telemetry-pending` ลดลงหลังเริ่มใหม่ (ไม่ได้อ่าน `/telemetry`) · ไม่ได้ผูกว่าแถว `ERROR` คือแถว `attempts` = 3 · ไม่ได้ตรวจข้อความ `ERROR` ของการกู้คืน · ไม่ได้ assert P ของ G6 (เมื่อเติมจะผูก BR-G6 · FR-16) | FR-06 · FR-08 · FR-11 · FR-21 · BR-G5 · US-15 · US-17 |
| TC-FIX-2 | EXP-02 | **สูง** — ผู้รู้ค่า secret ในซอร์สปลอมคุกกี้เป็นผู้ใช้ใดก็ได้ | ไม่ล็อกอิน · สร้าง token สุ่ม 32 ไบต์ → เรียก `GET /api/results` ด้วยลายเซ็นศูนย์ 1 ครั้ง (ให้ตาราง `sessions` ถูกสร้าง) → **ใส่แถวจริงใน `sessions`** (`id` = SHA-256 ของ token · `staff1` · หมดอายุอีก 1 ชม.) ผ่าน `docker compose exec db psql` → ลงนาม token ด้วย HMAC-SHA256 ด้วยค่า secret คงที่ที่เคยอยู่ในซอร์สรุ่นแรก (ไม่คัดลอกค่าลงแผนหรือรายงาน) → `GET /api/results` พร้อมคุกกี้ `hw_session=<token>.<sig>` | HTTP 401 · เพราะแถวเซสชันมีอยู่จริงและยังไม่หมดอายุ 401 นี้จึงมาจากลายเซ็นที่ไม่ตรงกับ secret ของการติดตั้งเท่านั้น ไม่ใช่เพราะไม่มีเซสชัน | ไม่ได้ปลอมคุกกี้เป็น `reviewer1` แล้วเปิด `/api/report` · ไม่ได้ตรวจว่าสองการติดตั้งได้ secret ต่างกัน · login ปกติยังผ่าน และ reviewer เห็นตามสิทธิ์ ตรวจโดย TC-AUTH-1 · TC-G12-2 (ไม่ใช่ส่วนของสคริปต์นี้) | FR-01 · FR-18 · BR-G12 · NFR-10 (คุกกี้เซสชันลงนามด้วย secret ที่ไม่ฝังในโค้ด) · US-01 · US-11 |
| TC-FIX-3 | EXP-03 | **สูง** — คุกกี้ที่หลุดยังใช้ได้หลังผู้ใช้ออกจากระบบ | `staff1` ล็อกอินผ่านหน้าเว็บ → เก็บค่าคุกกี้ `hw_session` → กด `logout` → `GET /api/results` ด้วยค่าคุกกี้เดิม | ก่อน logout มีคุกกี้ · หลัง logout คุกกี้เดิมได้ 401 | คุกกี้ที่เลยอายุ session (8 ชม. = 28,800 วินาที ตาม [decision.md](../decision.md) ไม่ได้อยู่ใน REQUIREMENTS) → 401 · login 2 เครื่องแล้ว logout เครื่องเดียว อีกเครื่องยังใช้ได้ (เกณฑ์ข้อ 2 ของ decision.md) · คุกกี้ที่ยังไม่หมดอายุยังใช้ได้ (ทางอ้อม: ทุก TC ที่ล็อกอินแล้วเรียก API) | FR-01 · FR-18 · BR-G12 · NFR-10 · US-01 |
| TC-FIX-4 | EXP-04 | **กลาง** — `/telemetry` แสดงเครื่องที่ไม่มีอยู่ ทำให้ผู้ดูแลอ่านสถานะผิด แต่ไม่กระทบผลของรายการ | `docker compose stop mock-ai-0 mock-ai-1` → `staff1` ส่ง 1 ไฟล์ปกติผ่านหน้าเว็บ → `submit-ok` → `/results` รอ 1 แถวได้สถานะสุดท้าย → `logout` → `admin1` `GET /api/telemetry` → (`finally`) เปิด mock ทั้งสอง รอ `/health` ของทั้งคู่ผ่าน `nginx` (≤ 30 วินาที) แล้วรออีก 11 วินาทีให้พ้น `fail_timeout=10s` ของ NGINX | แถวได้สถานะสุดท้าย · `/api/telemetry` 200 · รายการ `upstreams[].upstream` ไม่มีค่า `ai` | ไม่ได้ assert ว่าแถวเป็น `ERROR` · `data-attempts` = 3 (G5) · ไม่ได้ตรวจ `upstream-row` บนหน้า `/telemetry` (เมื่อเติมสองข้อแรกจะผูก BR-G5 · US-17) | FR-07 · FR-08 (ลองซ้ำสิ้นสุด ได้สถานะสุดท้าย) · FR-16 · FR-23 · BR-G12 (`admin1` อ่าน `/api/telemetry` ได้ 200) · NFR-14 · US-23 · US-24 |
| TC-FIX-5 | EXP-05 | **กลาง** — ID ผิดรูปทำให้เว็บตอบ 500 และ `POST` ID ที่ไม่มีอยู่ได้ 409 ที่ทำให้เข้าใจผิด แต่ไม่รั่วข้อมูล | `reviewer1` ล็อกอิน → สำหรับ ID 5 ค่า `abc` · `0` · `-1` · `1.5` · `9223372036854775808` (bigint สูงสุด + 1) เรียก 3 เส้น: `GET /api/items/:id/override` · `POST /api/items/:id/override` (body ถูกต้อง: `status` `OK` · `reason` `ตรวจสอบรายการแล้ว` 17 code point) · `GET /api/items/:id/image` → แล้วเรียก 3 เส้นเดิมด้วย `9223372036854775807` (bigint สูงสุด ไม่มีรายการนี้) | ID ผิดรูปทั้ง 15 คำขอ: HTTP 400 · body `{"error":"รหัสรายการไม่ถูกต้อง"}` พอดี · ID ที่ถูกรูปแต่ไม่มีอยู่ทั้ง 3 เส้น: HTTP 404 | `01` (ศูนย์นำหน้า) ไม่อยู่ในชุดค่า · 409 ของ `QUEUED` คงข้อความเดิม ตรวจโดย TC-GAP-3 · ID ถูกต้องและมีสิทธิ์ยังทำงานตามเดิม ตรวจโดย TC-G12-3 (image 200) · TC-G8-1 · TC-GAP-5 (override) ไม่ใช่สคริปต์นี้ · ไม่ได้ตรวจกับ `staff1` (ผู้ส่งงานได้ 403 ที่ override ก่อนถึงการตรวจ ID) · ไม่ได้ตรวจ `PROCESSING` → 409 | **ไม่มี FR/BR โดยตรง** — REQUIREMENTS ไม่มีเกณฑ์ของรูปแบบ ID หรือรหัส 400/404 ของรายการที่ไม่มีอยู่ (เกณฑ์อยู่ใน BACKLOG EXP-05 เท่านั้น · เสนอเพิ่มใน FR-11/FR-12/FR-13 ที่ §5) · ผลทางอ้อม: FR-18 · BR-G12 · US-11 (`reviewer1` ผ่านด่านสิทธิ์ของ override และ image ได้ 400/404 ไม่ใช่ 401/403) · ไม่ผูก FR-13 · BR-G8 · US-10 เพราะไม่ได้ตรวจการเก็บ/อ่านประวัติหรือการแก้ผล |
| TC-FIX-6 | EXP-06 | **ต่ำ** — ช่องเลือกวันที่บนหน้าเว็บสร้างวันที่ไม่มีจริงไม่ได้ ต้องพิมพ์ URL เอง ผลคือ 500 ไม่รั่วข้อมูล | `reviewer1` ล็อกอิน → สำหรับทั้ง `/api/report` และ `/api/report/csv` เรียก `?date=` 4 ค่า: `2026-02-30` (ปี 2026 กุมภาพันธ์มี 28 วัน) · `2026-13-45` · `0000-00-00` · `2026/12/22` (รูปแบบผิด) → แล้วเรียก `?date=2024-02-29` (ปีอธิกสุรทิน) | 8 คำขอ: HTTP 400 · body `{"error":"รูปแบบวันที่ไม่ถูกต้อง"}` พอดี (ข้อความเดิมของรูปแบบผิด ใช้ร่วมทั้ง JSON และ CSV) · `2024-02-29` ได้ 200 ทั้งสองเส้น | ไม่ได้ตรวจเนื้อหา/หัวคอลัมน์ CSV ของวันที่จริง (BR-G11 ตรวจโดย TC-G11-1 · TC-G9-3) · ค่าขอบเพิ่มที่เสนอใน §5 (`2026-02-28` · `2026-02-29` · `2026-01-32` · `2026-00-10` · `2026-1-1`) | FR-14 · FR-15 (เส้น `/api/report/csv` ปฏิเสธวันที่ไม่มีจริง 400 และตอบ 200 กับวันจริง) · BR-G9 (วันที่ของรายงานรายวัน) · US-12 · US-14 · **ไม่ผูก BR-G11** เพราะไม่ได้ assert หัวคอลัมน์/ตัวเลขใน CSV |

**สิ่งที่ยืนยันจากโค้ดปัจจุบัน (อ่านไฟล์ 2026-12-22):** `app/web/app/api/report/route.js` และ `report/csv/route.js` เรียก `isRealDate` (`app/web/lib/report.js` · ปฏิเสธปี 0 และวันที่ที่ `Date.UTC` เลื่อนเดือน) ก่อน `buildReport` · `app/web/app/api/items/[id]/image/route.js` และ override route (`GET`/`POST`) เรียก `isItemId` (`app/web/lib/ids.js` · `^[1-9]\d{0,18}$` และ ≤ 9223372036854775807) หลังตรวจสิทธิ์ ก่อน query · ทั้งสองข้อยืนยันด้วยผลรัน TC-FIX-5 · TC-FIX-6 ใน `HOST-RUN.log` (61 ผ่าน)

### 2.5 `gaps.spec.js` — ช่องว่างที่รู้ (5 ข้อ)

ใช้ไฟล์ `n10000_v700_g10700_m0` → `OK` · เหตุผลแก้ผล `abcdefghijkl` (12 code point ≥ 10 · G8) · ผลรัน: ผ่านทั้ง 5 ข้อทั้งโหมดปกติและ `BUG_MODE=1` ตาม `HOST-RUN.log`

| ID | ปิดช่องว่าง  | ระดับ | ขั้นตอน | ผลที่คาดหวัง (assert) | ผูกกับ |
|---|---|---|---|---|---|
| TC-GAP-1 | API key · `X-Test-Key` ผิด | **สูง** — ถ้าไม่มี key ก็เรียก `reset` ได้ ข้อมูลทั้งระบบถูกล้างโดยไม่ต้องล็อกอิน | `staff1` ล็อกอิน → หยุด Dispatcher → ส่ง 1 ไฟล์ผ่าน API (201) → เรียก `POST /api/test/reset` และ `POST /api/test/dispatcher` แบบละ 3 กรณี: ไม่มี header · `X-Test-Key: wrong-key` · `X-Test-Key` ว่าง → `GET /api/results` → `POST /api/test/dispatcher` ด้วย key ถูก | ทั้ง 6 คำขอได้ 403 · `/api/results` ยังมี 1 แถว (reset ที่ถูกปฏิเสธไม่ได้ล้างข้อมูล) · key ถูกได้ 200 | FR-20 · FR-05 · NFR-10 · **BR: ไม่มี FR/BR โดยตรงในหมวด BR** — FR-20 เป็น "ข้อกำหนดโจทย์กลาง" ใน REQUIREMENTS ไม่มี BR กำกับ และ BR-G12 เป็นสิทธิ์ตามบทบาท ไม่ครอบคลุม `X-Test-Key` · FR-20 ไม่ได้กำหนดรหัส HTTP ของกรณีปฏิเสธ จึงยึด 403 ตามโค้ด |
| TC-GAP-2 | ไฟล์นามสกุลหลอก (magic bytes) | **กลาง** — ไฟล์ที่ไม่ใช่ภาพเข้าคิวและส่งต่อไปโมเดล ข้อกำหนด FR-04 ระบุ magic bytes ตรง | `staff1` ล็อกอิน → `POST /api/batches` ด้วย JPG ปกติ + `fake.jpg` (เนื้อหา PDF `%PDF-1.4…` · `image/jpeg`) → ส่ง `fake.jpg` เดี่ยวผ่าน API → ส่ง `fake.jpg` ผ่านหน้า `/submit` → `GET /api/results` | ชุดผสม 400 และ `error` มีคำว่า `fake.jpg` (ปฏิเสธทั้งชุด) · ไฟล์เดี่ยว 400 · หน้าเว็บแสดง `submit-error` ไม่มี `submit-ok` · 0 แถว | FR-03 · FR-04 · FR-05 · BR-G2 · US-03 |
| TC-GAP-3 | แก้ผลขณะ `QUEUED` → 409 (FR-12) | **กลาง** — ถ้าแก้ได้ก่อนเสร็จ Dispatcher จะเขียนทับผลที่ผู้ตรวจทานแก้ และประวัติไม่ตรงกับสถานะ | `staff1` หยุด Dispatcher → ส่ง 1 ไฟล์ (201) → `reviewer1` (context แยก) อ่าน `/api/results` → `POST /api/items/:id/override` `{status: OK, reason: 12 ตัว}` → `GET …/override` → `GET /api/results` → เปิด Dispatcher รอสถานะ `OK` (≤ 60 วินาที) → `POST …/override` `{status: WARN}` | ก่อนแก้รายการเป็น `QUEUED` · แก้ได้ 409 · `error` = `แก้ผลได้เมื่อรายการประมวลผลเสร็จแล้วเท่านั้น` พอดี · ประวัติ 0 แถว · สถานะยัง `QUEUED` · หลังเสร็จ (`OK`) แก้ได้ 200 | FR-12 · FR-13 · BR-G8 · BR-G12 · US-10 |
| TC-GAP-4 | `report-date` เลือกวันอื่น (FR-14) | **กลาง** — ผู้ตรวจทานดูรายงานย้อนหลังผิดวัน ตัวเลขอัตราปกติที่ใช้ตัดสินใจผิด | `staff1` ส่ง 2 ไฟล์ปกติผ่าน API → `/results` รอ 2 แถวเสร็จ → `logout` → `reviewer1` เปิด `/report` (วันนี้) → กรอก `report-date` = `2020-01-02` → `GET /api/report?date=2020-01-02` | วันนี้ U1 `data-total` = 2 · วันที่ 2020-01-02 U1 และ U2 `data-total` = 0 · U1 `data-ok-rate` = `NA` (ตัวหาร 0 · G9) · API 200 และ `rows[].total` = `[0, 0]` ตรงหน้าเว็บ | FR-14 · BR-G9 · US-12 |
| TC-GAP-5 | ลองซ้ำในเส้นทางด่วน + ประวัติแก้ผลผ่าน API (FR-13) | **ต่ำ** — ค่าขอบของ G5 และการแก้ผลมี TC-G5-1 · TC-G8-1 ครอบคลุมแล้ว ข้อนี้เพิ่มเส้นทางชุดด่วนและการอ่านประวัติผ่าน API | `staff1` ส่งชุดด่วน 1 ไฟล์ `fail2_n10000_v700_g10700_m0` ผ่าน API → `/results` รอเสร็จ → `reviewer1` อ่าน `/api/results` → `GET …/override` → `POST …/override` `{status: WARN, reason: 12 ตัว}` → `GET …/override` | แถว `data-status` `OK` · `data-attempts` `3` · `data-urgent` `true` (ล้ม 2 ครั้ง สำเร็จครั้งที่ 3 ไม่เป็น `ERROR`) · ก่อนแก้ `n_override` = 0 และประวัติ `[]` · แก้ได้ 200 · หลังแก้ประวัติ 1 แถว `old_status` `OK` · `new_status` `WARN` · `by_user` `reviewer1` | FR-08 · FR-11 · FR-13 · FR-22 · BR-G3 · BR-G5 · BR-G8 · US-04 · US-10 · US-17 |

TC-GAP-5 ใช้ `fail2` แทน "ล้ม 1 ครั้ง" เพราะ mock ไม่มีโหมดนั้น · ค่าขอบของ G5 (ล้ม 2 สำเร็จครั้งที่ 3 · ล้ม 3 → `ERROR`) ตรงกับ REQUIREMENTS BR-G5 ทั้งสองจุดแล้วใน TC-G5-1 · TC-GAP-5 เพิ่มเส้นทางชุดด่วน

**สรุประดับ:** สูง 4 (TC-FIX-1 · TC-FIX-2 · TC-FIX-3 · TC-GAP-1) · กลาง 5 (TC-FIX-4 · TC-FIX-5 · TC-GAP-2 · TC-GAP-3 · TC-GAP-4) · ต่ำ 2 (TC-FIX-6 · TC-GAP-5) · ทั้ง 11 ข้อผ่านในผลรันล่าสุด

## 3. การครอบคลุม: ทุก BR และ FR มี Test Case ≥ 1

### 3.1 FR → TC

| FR | TC ที่ครอบคลุม |
|---|---|
| FR-01 | TC-AUTH-1 · TC-FIX-2 (คุกกี้ลงนามด้วย secret เดิม → 401) · TC-FIX-3 (คุกกี้เดิมหลัง logout → 401) |
| FR-02 | TC-G1-1 · TC-G3-1 · TC-G3-3 |
| FR-03 | TC-G1-2 · TC-G1-3 · TC-G3-2 · TC-G3-3 · TC-GAP-2 (ปฏิเสธทั้งชุด 400) |
| FR-04 | TC-G2-1 · TC-G2-2 · TC-G2-3 · TC-G2-4 · TC-GAP-2 (magic bytes: PDF ชื่อ `.jpg`) |
| FR-05 | TC-G1-1 · TC-G6-1 · TC-G6-2 · TC-GAP-1 · TC-GAP-3 (`QUEUED` หลังส่ง) |
| FR-06 | TC-G4-1 · TC-G4-2 · TC-G4-3 · TC-FIX-1 (หยิบรายการที่กู้คืนจาก `PROCESSING` ค้าง) |
| FR-07 | TC-LB-1 · TC-FAIL-1 · TC-FIX-4 (ไม่บันทึก `X-Upstream` ที่ไม่ใช่เครื่องจริง) · ทุก TC ที่ได้สถานะสุดท้าย (ส่งผ่าน `/predict` จริง) |
| FR-08 | TC-G5-1 · TC-FAIL-1 · TC-FIX-1 (`attempts` 3 ค้าง → `ERROR`) · TC-FIX-4 · TC-GAP-5 (`fail2` ชุดด่วน) |
| FR-09 | TC-R1-1 · TC-R3-1 · TC-R3-2 · TC-MOCK-1 (M นับจากช่อง `null` · `toCents` ของรูป `$ N,NN`) · TC-R4-4 (`toCents` ของ `$ 0,00` · `$ -5,00` ระดับฟังก์ชัน) · รูปยอดอื่น · รั้วโค้ด · JSON ผิดรูป · `conf_pct` มีเฉพาะเทสต์ระดับฟังก์ชัน `test/unit/problem.test.mjs` (ไม่นับเป็น TC · ดูข้อ 5) |
| FR-10 | TC-R1-1…R4-4 · TC-PRI-1 · TC-PRI-2 |
| FR-11 | TC-G4-1…G4-3 (`data-seq` · `data-urgent`) · TC-G3-1 · TC-G3-3 · TC-G5-1 (`data-attempts`) · TC-G12-3 (`/api/items/:id/image`) · TC-GAP-5 (`data-attempts` · `data-urgent` เส้นทางด่วน) · ภาพย่อบนหน้า `/results` และ `data-upstream`/`data-request-id` ไม่มี TC |
| FR-12 | TC-G8-1 · TC-G9-2 · TC-GAP-3 (`QUEUED` → 409 · หลังเสร็จ → 200) · TC-GAP-5 |
| FR-13 | TC-G8-1 (`data-original-status`) · TC-GAP-5 (`GET /api/items/:id/override` ว่างก่อนแก้ · หลังแก้ 1 แถว สถานะเดิม/ใหม่/ผู้แก้) · TC-GAP-3 (409 ไม่สร้างประวัติ) · ยังไม่ assert `reason` และเวลา `at` |
| FR-14 | TC-G9-1 · TC-G9-2 · TC-G9-3 · TC-G10-1 · TC-G10-2 · TC-G10-3 · TC-GAP-4 (`report-date` วันอื่น) · TC-FIX-6 (`/api/report` วันที่ไม่มีจริง/รูปแบบผิด → 400 · `2024-02-29` → 200) |
| FR-15 | TC-G11-1 · TC-G9-3 (คอลัมน์ `error`) · TC-FIX-6 (`/api/report/csv` วันที่ไม่มีจริง/รูปแบบผิด → 400 · `2024-02-29` → 200 · ไม่ได้ตรวจเนื้อหา CSV) |
| FR-16 | TC-G6-1 · TC-G6-2 (`telemetry-pending`) · TC-LB-1 · TC-FAIL-1 · TC-FIX-4 (`/api/telemetry` ไม่มีแถว `ai`) |
| FR-17 | TC-G6-1 · TC-G6-2 |
| FR-18 | TC-G12-1 · TC-G12-2 · TC-G12-3 · TC-G12-4 · TC-AUTH-1 · TC-FIX-2 · TC-FIX-3 · TC-GAP-3 (ผู้ตรวจทานแก้ผล) · TC-FIX-5 (ทางอ้อม: `reviewer1` ผ่านด่านสิทธิ์ของ override `GET`/`POST` และ image ได้ 400/404 ไม่ใช่ 401/403) |
| FR-19 | TC-AUTH-2 |
| FR-20 | ทุก TC (ใช้ `reset` ใน `beforeEach`) · TC-G4-1/G6-1 (`dispatcher`) · TC-GAP-1 (ไม่มี key · key ผิด · key ว่าง → 403 และไม่ล้างข้อมูล) |
| FR-21 | TC-HEALTH-1 · TC-FIX-1 (รอ 200 หลัง restart web ≤ 30 วินาที) · เวลาเปิดระบบของ NFR-07 ไม่มี TC แต่ `HOST-RUN.log` บันทึก `health after 17s` 1 ครั้ง (ดูข้อ 5) |
| FR-22 | TC-MOCK-1 · TC-G5-1 · TC-GAP-5 (`fail2`) · ทุก TC |
| FR-23 | TC-LB-1 · TC-FAIL-1 · TC-FIX-4 (upstream ทั้งสองล้ม) · TC-GPU-1 (401 ของ NGINX) |
| FR-24 | ชุดทดสอบทั้งชุดรันกับ `BUG_MODE=1` (ดู [BUG-HUNT.md](BUG-HUNT.md)) → ผล (`HOST-RUN.log`): ล้ม 4 ข้อ TC-R1-3 · TC-R1-4 · TC-R2-2 · TC-G3-2 · ผ่าน 57 ข้อ รวม TC-FIX/TC-GAP ทั้ง 11 ข้อ (ไม่ใช้ค่าขอบ R1/R2/G3) |
| FR-25 | TC-GPU-1 (§2.3) |

### 3.2 BR → TC

| BR | TC | ค่าขอบที่ทดสอบ |
|---|---|---|
| BR-G1 | TC-G1-1 · TC-G1-2 · TC-G1-3 | 30 · 31 · 0 |
| BR-G2 | TC-G2-4 · TC-G2-1 · TC-G2-2 · TC-G2-3 · TC-GAP-2 | 5,242,879 (5×1024×1024 − 1) → รับ · 5,242,880 → รับ · 5,242,881 → ปฏิเสธ · ผิดชนิดตามนามสกุล (TC-G2-3) · ผิดชนิดตาม magic bytes ทั้งที่นามสกุล `.jpg` (TC-GAP-2) |
| BR-G3 | TC-G3-3 · TC-G3-1 · TC-G3-2 · TC-GAP-5 | 1 → รับ · 5 → รับ · 6 → ปฏิเสธทั้งชุด |
| BR-G4 | TC-G4-1 · TC-G4-2 · TC-G4-3 | ด่วนติดกัน 3 → ถัดไปเป็นด่วน · ติดกัน 4 → ถัดไปเป็นปกติ (TC-G4-2) · ไม่มีปกติรอ → ติดกันเกิน 4 ได้ (TC-G4-3) · ด่วนทั้งหมดก่อนปกติรายการที่ 3 (TC-G4-1) |
| BR-G5 | TC-G5-1 · TC-GAP-5 · TC-FIX-1 | ล้มเหลว 2 แล้วครั้งที่ 3 สำเร็จ → ผลปกติ (TC-G5-1 · TC-GAP-5 ชุดด่วน) · ล้มเหลว 3 → `ERROR` (TC-G5-1) · ครบ 3 ครั้งค้าง `PROCESSING` ตอนเว็บล่ม → `ERROR` ไม่มีครั้งที่ 4 (TC-FIX-1) · `data-attempts` ไม่เกิน 3 · (TC-FIX-4 ไม่ assert `ERROR`/`attempts` จึงไม่นับ) |
| BR-G6 | TC-G6-2 · TC-G6-1 | P + n = 199 → รับ · 200 → รับ · 201 → 429 + `Retry-After: 60` · 209 → `Retry-After: 120` · ด่วนไม่นับ · (TC-FIX-1 ทำให้ `PROCESSING` ค้างไม่กินเพดานถาวร แต่ไม่ได้ assert P) |
| BR-G7 | TC-PRI-1 · TC-PRI-2 | INVALID > ALERT > WARN > OK |
| BR-G8 | TC-G8-1 · TC-GAP-3 · TC-GAP-5 | 9 → ปฏิเสธ · 10 → รับ · 11 → รับ (TC-G8-1) · แก้ได้เฉพาะหลังพ้น `QUEUED` (TC-GAP-3) · เก็บสถานะเดิมและผู้แก้ (TC-GAP-5) · (TC-FIX-5 ไม่ได้ตรวจประวัติหรือการแก้ผล จึงไม่นับ) |
| BR-G9 | TC-G9-1 · TC-G9-2 · TC-G9-3 · TC-G10-2 · TC-GAP-4 · TC-FIX-6 | ตัวหาร 0 → `NA` (TC-G9-1 · TC-GAP-4) · 1 ÷ 16 = 6.25 → `6.3` · 9 ÷ 10 → `90.0` (TC-G9-2) · ใช้สถานะหลังแก้ · ไม่นับ INVALID · ไม่นับ ERROR · วันที่ตาม `report-date` (TC-GAP-4) · วันที่ไม่มีจริง `2026-02-30` · `2026-13-45` · `0000-00-00` และรูปแบบผิด `2026/12/22` → 400 · วันอธิกสุรทิน `2024-02-29` → 200 (TC-FIX-6 · ค่าวันที่มาจากปฏิทินเกรกอเรียน ไม่ได้อยู่ในตารางค่าขอบของ BR-G9) |
| BR-G10 | TC-G10-1 · TC-G9-1 · TC-G10-3 · TC-G10-2 | 79.9 แดง · 80.0 ไม่แดง · 80.1 ไม่แดง · (81.8 ไม่แดง) |
| BR-G11 | TC-G11-1 · TC-G9-3 | หัวคอลัมน์ + ตัวเลขตรง · (TC-FIX-6 เรียก `/api/report/csv` แต่ assert เฉพาะรหัส 400/200 ไม่ได้ตรวจหัวคอลัมน์ จึงผูก FR-15 แต่ไม่ผูก BR-G11) |
| BR-G12 | TC-G12-1 · TC-G12-2 · TC-G12-3 · TC-G12-4 · TC-AUTH-1 · TC-FIX-2 · TC-FIX-3 · TC-FIX-4 · TC-FIX-5 · TC-GAP-3 | 3 บทบาท × หน้า/API + ไม่ล็อกอิน (หน้า → `/login` · API 401/403) · คุกกี้ปลอม/ถูก revoke → 401 · `admin1` อ่าน `/api/telemetry` 200 (TC-FIX-4) · ผู้ตรวจทานผ่านด่านสิทธิ์ของ override และ image API (TC-FIX-5 ทางอ้อม) · ผู้ตรวจทานแก้ผล (TC-GAP-3) |
| BR-R1 | TC-R1-1 · TC-R1-2 · TC-R1-3 · TC-R1-4 | D 0 · 1 · 2 เกิน · 2 ขาด |
| BR-R2 | TC-R2-1 · TC-R2-2 · TC-R2-3 | 999,999 · 1,000,000 · 1,000,001 |
| BR-R3 | TC-R3-1 · TC-R3-2 · TC-R3-3 | M 0 · 1 · 2 |
| BR-R4 | TC-R4-1 · TC-R4-2 · TC-R4-3 · TC-R4-4 | `null` · 1 · 2 · 0 และติดลบ (TC-R4-4 ระดับฟังก์ชัน) |
| BR-CV | TC-R1-1 · TC-MOCK-1 และทุก TC ที่ผ่านรูป `$ N,NN` · TC-R4-4 (`$ 0,00` → 0 · `$ -5,00` → −500) | ผ่านเว็บ: เฉพาะรูปแบบที่ mock ให้ · `"$ 8 825,67"` → 882567 และข้อความผิดรูป → `null` มีในเทสต์ระดับฟังก์ชัน `test/unit/problem.test.mjs` เท่านั้น |

`FR-20` (`/api/test/*` · TC-GAP-1) และ `FR-21` (`/api/health`) เป็น "ข้อกำหนดโจทย์กลาง" ใน REQUIREMENTS ไม่มี US และ BR กำกับ · TC-GAP-1 ซึ่งตรวจ FR-20 เป็นหลักจึงระบุว่าไม่มี BR โดยตรง แทนการผูก BR ที่ไม่ได้ทดสอบ · TC-FIX-5 ระบุ **"ไม่มี FR/BR โดยตรง"** เพราะผลหลัก (ID ผิดรูป → 400 · ไม่มีอยู่ → 404) ไม่มีเกณฑ์ใน REQUIREMENTS ผูกได้เฉพาะ EXP-05 · FR-18 · BR-G12 ที่ระบุเป็นผลทางอ้อม (ผ่านด่านสิทธิ์) ไม่ใช่การตรวจประวัติการแก้

### 3.3 EXP (ข้อบกพร่องจาก D1) → TC

| EXP | TC ยืนยันการแก้ | ส่วนของเกณฑ์ผ่านใน BACKLOG ที่มี TC | ส่วนที่ยังไม่มี TC |
|---|---|---|---|
| EXP-01 | TC-FIX-1 | `PROCESSING` ค้างหลัง restart web ได้สถานะสุดท้าย · ครบ 3 ครั้ง → `ERROR` | `telemetry-pending` ลดลง |
| EXP-02 | TC-FIX-2 | session ที่ลงนามด้วย secret คงที่เดิม → 401 แม้มีแถวใน `sessions` จริง · compose ส่ง `SESSION_SECRET` แล้ว (ค่าว่างสุ่มต่อการติดตั้ง · อ่านจากไฟล์ ไม่ใช่ TC) · login ปกติยังผ่าน (TC-AUTH-1) · สิทธิ์ reviewer จริง (TC-G12-2) | ตรวจว่าแต่ละการติดตั้งได้ secret ต่างกัน |
| EXP-03 | TC-FIX-3 | คุกกี้เดิมหลัง logout → 401 · คุกกี้ปกติยังใช้ได้ (ทุก TC ที่ล็อกอิน) | คุกกี้ที่หมดอายุ → 401 |
| EXP-04 | TC-FIX-4 | upstream ทั้งสองล้ม → `/api/telemetry` ไม่มีแถว `ai` | รายการเป็น `ERROR` · `attempts` = 3 · `upstream-row` บนหน้า |
| EXP-05 | TC-FIX-5 · TC-GAP-3 | ID ผิดรูป 5 ค่า → 400 ข้อความเดิม และ ID ไม่มีอยู่ → 404 ทั้ง image · override `GET` · override `POST` · `QUEUED` → 409 ข้อความเดิม (TC-GAP-3) | `PROCESSING` → 409 · ค่า `01` |
| EXP-06 | TC-FIX-6 · TC-GAP-4 | ทั้ง `/api/report` และ `/api/report/csv`: `2026-02-30` · `2026-13-45` · `0000-00-00` · `2026/12/22` → 400 ข้อความเดิม · `2024-02-29` → 200 · วันที่จริงอื่นตอบ 200 (TC-GAP-4) | ค่าขอบเพิ่มใน §5 (`2026-02-29` · `2026-01-32` · `2026-00-10` · `2026-1-1`) |

### 3.4 NFR และ US

| NFR | การตรวจ |
|---|---|
| NFR-01 · 02 · 03 · 04 · 05 · 06 · 13 | นอกขอบเขตของแผนนี้ · วัดบน GPU แล้วในระยะ M/C (`results/serving/SERVING.md` · `results/train/COMPARE.md`) |
| NFR-07 | TC-HEALTH-1 ตรวจคำตอบ · ไม่มี TC จับเวลา 600 วินาที · `HOST-RUN.log` บันทึก `up exit 0` และ `health after 17s` (17 ≤ 600 · วัดครั้งเดียวด้วยสคริปต์บนโฮสต์) · การเปิดด้วย `cp .env.example .env` โดยไม่แก้ไฟล์ เป็นเงื่อนไขของทุก TC |
| NFR-08 | TC-G1-1 (รอสูงสุด 90 วินาที) |
| NFR-09 | TC-FAIL-1 (โหมดจำลองเท่านั้น) |
| NFR-10 | TC-AUTH-1 · TC-G12-1 · TC-G12-4 · TC-GPU-1 (401 ของ NGINX) · TC-FIX-2 (secret คงที่ในซอร์สใช้ไม่ได้) · TC-FIX-3 · TC-GAP-1 (`X-Test-Key`) (การไม่ส่งภาพออกนอกเครื่อง · การเบลอหลักฐาน ยังไม่มี TC) |
| NFR-11 | ไม่มี TC (ไม่ได้จำลอง timeout 60 วินาที) |
| NFR-12 | TC-R1-2…4 · TC-G8-1 · TC-G9-1 · TC-G10-1/2 |
| NFR-14 | TC-LB-1 · TC-FIX-4 (ไม่บันทึก upstream ปลอม) |
| NFR-15 | ไม่มี TC เฉพาะ (TC-G10-1 seed 134 รายการแต่ไม่ตรวจจำนวนแถว) |

US ที่เป็น Must ทุกเรื่องมี TC ≥ 1 ยกเว้น US-20 (คุณภาพโมเดล) · US-21 (ความเร็ว: ตรวจเฉพาะส่วนชุด 30 ใบ TC-G1-1) · US-22 (API key: TC-GPU-1 · ความเป็นส่วนตัว: ไม่มี TC) · US-23 (GPU: TC-GPU-1 และ Failover โหมดจำลอง) ซึ่งตรวจนอกแผนนี้ · US-19 (ภาพต้นฉบับ) มีเฉพาะ TC-G12-3 ที่ตรวจ API ภาพและการกั้นแผนก (ไม่ตรวจภาพย่อบนหน้า) · US-25 (`conf_pct`) ไม่มี TC ในชุด Playwright (มีเทสต์ระดับฟังก์ชันใน `test/unit/problem.test.mjs`)

## 4. Test Case ขั้นต่ำของไฟล์โจทย์ (ข้อ 9)

| ต้องมี | อยู่ใน |
|---|---|
| TC-R1-1…4 · TC-R2-1…3 · TC-R3-1…3 · TC-R4-1…3 · TC-PRI-1 · TC-PRI-2 · TC-MOCK-1 | ครบ 16 ข้อใน §2.1 |

รวม **61 ข้อ** ในชุด Playwright (17 + 33 + 6 + 5) + TC-GPU-1 นอกชุด (12 ข้อเพิ่มจากผลตรวจไขว้ D3 · ดู [PLAN-REVIEW.md](PLAN-REVIEW.md)) · รวม TC-FIX-1…6 และ TC-GAP-1…5

## 5. ช่องว่างที่รู้ (บันทึกอย่างตรงไปตรงมา)

| เรื่อง | รายละเอียด |
|---|---|
| ค่าขอบของกติกากลาง | เติมครบในรอบ D3: G2 (5 MB − 1 · TC-G2-4) · G3 (ด่วน 1 · TC-G3-3) · G4 (ด่วนติดกัน 3 และไม่มีปกติรอ · TC-G4-2 · TC-G4-3) · G6 (P + n = 199 และ `Retry-After` 120 · TC-G6-2) · G10 (80.1 · TC-G10-3) · ไม่มีจุดค่าขอบที่ยังขาด |
| R4 `gross_c` ≤ 0 | mock ให้ `g0` = `null` เท่านั้น และชื่อไฟล์รับเฉพาะตัวเลขบวก จึงส่ง `gross_c` = 0 หรือติดลบผ่านเส้นทางเว็บจริงไม่ได้ · ปิดด้วย TC-R4-4 ระดับฟังก์ชัน (เรียก `interpretRaw` → `statusFromAnswer` ของเว็บตรง) แต่ยังไม่ได้พิสูจน์ผ่าน Dispatcher → `/results` |
| R1 เมื่อ `net`/`vat` เป็น `null` | mock ให้ `net`/`vat` เป็น `null` ไม่ได้ จึงไม่ได้พิสูจน์ผ่านเว็บว่า "ไม่คิด D" · มีเทสต์ระดับฟังก์ชันใน `test/unit/problem.test.mjs` (`gross_c` 10702 กับ `net_c` `null` → `OK`) ซึ่งไม่นับเป็น TC · รันแล้ว 2026-12-22 ได้ 11 ผ่าน 0 ล้ม (ทั้งไฟล์) |
| R3 ช่องที่ขาด | mock เลือกช่องที่เป็น `null` ตามลำดับ M ช่องแรกเท่านั้น ไม่ได้ทดสอบช่องอื่นเดี่ยวๆ ผ่านเว็บ · เทสต์ระดับฟังก์ชันตรวจ `seller` เดี่ยว และ `seller`+`client` (ไม่นับเป็น TC) |
| การแปลงยอดเงิน (BR-CV) | ผ่านเว็บทดสอบเฉพาะรูป `$ N,NN` ของ mock · ช่องว่างคั่นหลักพัน `"$ 8 825,67"` → 882567 · ข้อความผิดรูป → `null` · `raw.text` ที่ไม่ใช่ JSON · รั้วโค้ด มีเฉพาะในเทสต์ระดับฟังก์ชัน `test/unit/problem.test.mjs` (ไม่นับเป็น TC) |
| `conf_pct` | ไม่มี TC ในชุด Playwright (mock ให้ 90 เสมอ) · เทสต์ระดับฟังก์ชันตรวจ ⌊exp(Σ logprob) × 100⌋ และการจำกัด 0–100 |
| `/api/health` | TC-HEALTH-1 ตรวจคำตอบ · ไม่มี TC จับเวลา 600 วินาที (NFR-07) · `HOST-RUN.log` วัดได้ 17 วินาที 1 ครั้ง (สคริปต์บนโฮสต์ ไม่ใช่ TC) |
| 60 วินาทีของชุด 30 ใบ | TC-G1-1 รอได้ถึง 90 วินาที ผ่านถ้าครบภายในนั้น ไม่ได้ assert ที่ 60 |
| API key | 401 ของ NGINX เมื่อไม่มี key หรือ key ผิด ตรวจใน TC-GPU-1 · `X-Test-Key` ไม่มี/ผิด/ว่าง → 403 ปิดด้วย TC-GAP-1 (ผ่านตาม `HOST-RUN.log`) · FR-20 ไม่ได้กำหนดรหัส HTTP ของกรณีปฏิเสธ TC-GAP-1 จึงยึด 403 ตามโค้ดปัจจุบัน |
| แก้ผลขณะ `QUEUED`/`PROCESSING` (FR-12) | `QUEUED` → 409 ปิดด้วย TC-GAP-3 (ผ่านตาม `HOST-RUN.log`) · `PROCESSING` ยังไม่มี TC เพราะต้องตรึงรายการไว้กลางการเรียก `/predict` (ทำได้โดยตั้ง `PROCESSING` ใน `db` ตรงแบบ TC-FIX-1 แต่ยังไม่ได้เขียน) |
| `report-date` และวันตามเวลา Asia/Bangkok (FR-14) | เลือกวันอื่นปิดด้วย TC-GAP-4 (ผ่านตาม `HOST-RUN.log`) · รายการที่ส่งคร่อมเที่ยงคืนเวลา Asia/Bangkok (17:00 UTC) ยังไม่มี TC |
| `data-upstream` · `data-request-id` บน `result-row` (FR-11) | ไม่มี TC ตรวจค่า (TC-LB-1 อ่านจาก `/telemetry` และล็อก NGINX แทน) |
| ไฟล์นามสกุลหลอก (FR-04) | ปิดด้วย TC-GAP-2 (ผ่านตาม `HOST-RUN.log`): PDF ที่ตั้งชื่อ `.jpg` ถูกปฏิเสธทั้งชุด · ยังไม่มีกรณี PNG ที่ signature ไม่ครบ 8 ไบต์ |
| `/results` ≥ 300 แถว (NFR-15) | ไม่มี TC ตรวจจำนวนแถวที่แสดง (TC-G10-3 seed 136 รายการ · TC-G6-1 ค้างคิว 200 รายการ) |
| Timeout 60 วินาที | ไม่ได้จำลอง |
| ประวัติการแก้ผล | TC-GAP-5 อ่าน `GET /api/items/:id/override` ตรวจ `old_status` · `new_status` · `by_user` (ผ่านตาม `HOST-RUN.log`) · ยังไม่ assert `reason` และเวลา `at` |
| ภาพย่อ / `/api/items/:id/image` | TC-G12-3 ตรวจ API ภาพ (แผนกตัวเอง 200 · แผนกอื่นไม่ได้ภาพ) · ภาพย่อบนหน้า `/results` ยังไม่มี TC |
| ภาพข้ามแผนกได้ 404 ไม่ใช่ 403 | FR-18 เขียนว่า API ที่ไม่มีสิทธิ์ได้ 401/403 แต่เว็บตอบ `staff2` ด้วย 404 ("ไม่พบรายการ" ไม่บอกว่ามีรายการนั้นอยู่) · ภาพไม่ถูกส่งออก จึงไม่ละเมิด G12 · คงพฤติกรรมไว้ TC-G12-3 ยืนยัน 404 (บันทึกเป็นความต่างของถ้อยคำ FR-18 ไม่ใช่บั๊ก) |
| สิทธิ์ `/telemetry` ของ `reviewer1` | G12/FR-18 เขียนว่าผู้ดูแลระบบ "ดู `/telemetry` อย่างเดียว" และรายการสิทธิ์ของผู้ตรวจทานไม่มี `/telemetry` แต่ก็ไม่มีข้อใดห้ามผู้ตรวจทานตรงๆ · คุณต้นพูดถึงบัญชีไอทีของตัวเองเท่านั้น · DESIGN §7.4 อนุญาต และ D1 จัดเป็น "ข้อกำหนดไม่ชัด" (EXP-10) จึงคงพฤติกรรมไว้ · TC-G12-2 ยืนยันพฤติกรรมปัจจุบัน (เปิดได้) · ต้องถามคุณต้นก่อนเปลี่ยน |
| โหมด GPU | TC-GPU-1 ตรวจเฉพาะการตั้งค่า · `acc_all` · ttft · speed · error · Failover บน GPU วัดในระยะ M/C ไม่ใช่ Test Case ของแผนนี้ |
| EXP-01 ส่วนที่เหลือ | TC-FIX-1 ไม่ได้อ่าน `telemetry-pending` ก่อน/หลัง restart · ข้อเสนอ: อ่าน `/api/telemetry` ของ `admin1` หลังตั้ง `PROCESSING` (คาด 2) และหลังรายการเสร็จ (คาด 0) |
| EXP-02 ส่วนที่เหลือ | ยังไม่มี TC ว่า secret ต่างกันต่อการติดตั้ง · จากการอ่านไฟล์: `docker-compose.yml` ส่ง `SESSION_SECRET: ${SESSION_SECRET:-}` และ `auth.js` สุ่ม 32 ไบต์เก็บใน `settings.session_secret` เมื่อค่าว่าง (`/api/test/reset` ไม่ลบ) · TC-FIX-2 พิสูจน์ว่าค่าเดิมในซอร์สใช้ไม่ได้แม้มีแถวเซสชันจริง · ข้อเสนอ: อ่าน `settings.session_secret` จาก `db` ของการติดตั้งใหม่ 2 ครั้ง (ลบ volume ระหว่างกัน) แล้วเทียบว่าไม่เท่ากัน โดยไม่พิมพ์ค่า · แผนและรายงานต้องไม่คัดลอกค่า secret |
| EXP-03 หมดอายุ session | ยังไม่มี TC · REQUIREMENTS ไม่ได้กำหนดอายุ session (ค่า 8 ชม. = 28,800 วินาที มาจากการออกแบบ) · ข้อเสนอค่าขอบ: ตั้ง `expires_at` ของแถวใน `sessions` เป็น `now() − 1 วินาที` → 401 · `now() + 60 วินาที` → 200 · การ logout เครื่องเดียว (เกณฑ์ข้อ 2 ของ [decision.md](../decision.md)): login `staff1` 2 context แล้ว logout context A → คุกกี้ A ได้ 401 · คุกกี้ B ได้ 200 · ยังไม่มี TC |
| EXP-04 ส่วนที่เหลือ | TC-FIX-4 ไม่ได้ assert ว่ารายการเป็น `ERROR` และ `data-attempts` = 3 (G5) และไม่ได้ตรวจ `upstream-row` บนหน้า `/telemetry` |
| EXP-05 ส่วนที่เหลือ | TC-FIX-5 ครอบคลุมแล้ว: image · override `GET` · override `POST` ด้วย `abc` · `0` · `-1` · `1.5` · `9223372036854775808` → 400 และ `9223372036854775807` → 404 · ที่ยังไม่มี: `01` (ศูนย์นำหน้า · โค้ดปฏิเสธด้วย `^[1-9]`) → 400 · `PROCESSING` → 409 ข้อความเดิม (ตั้ง `PROCESSING` ใน `db` แบบ TC-FIX-1) · ผู้ส่งงานกับ image ID ผิดรูป → 400 (ผ่านด่านสิทธิ์ของ image ได้) · **REQUIREMENTS ไม่มี FR/BR ของการตรวจรูปแบบ ID** (เกณฑ์ 400/404 อยู่ใน BACKLOG EXP-05 เท่านั้น) TC-FIX-5 จึงระบุ "ไม่มี FR/BR โดยตรง" · ข้อเสนอ: เพิ่มเกณฑ์นี้ใน FR-11 (image) และ FR-12/FR-13 (override) ในรอบปรับ REQUIREMENTS ถัดไป |
| EXP-06 ส่วนที่เหลือ | TC-FIX-6 ครอบคลุมแล้วทั้ง `/api/report` และ `/api/report/csv`: `2026-02-30` · `2026-13-45` · `0000-00-00` · `2026/12/22` → 400 และ `2024-02-29` → 200 · ข้อเสนอค่าขอบเพิ่ม (ปฏิทินเกรกอเรียน ไม่ได้อยู่ใน REQUIREMENTS): `2026-02-28` → 200 · `2026-02-29` → 400 (ไม่ใช่ปีอธิกสุรทิน) · `2026-12-31` → 200 · `2026-01-32` · `2026-00-10` → 400 · `2026-1-1` → 400 (รูปแบบผิด) · ทุก 400 ใช้ข้อความเดิม `รูปแบบวันที่ไม่ถูกต้อง` · ยังไม่มี TC ตรวจเนื้อหา CSV ของวันที่ที่เลือกเอง |
| สภาพแวดล้อม | TC-FIX-1 · TC-FIX-2 · TC-FIX-4 ต้องสั่ง `docker compose` จากเครื่องที่รัน Playwright และชื่อโปรเจกต์ compose ถูกกำหนดตายตัวใน `docker-compose.yml` จึงห้ามรันชุดนี้พร้อมกันหลายชุดบนเครื่องเดียว |

## 5.1 การทดสอบเชิงสำรวจและตรวจไขว้

- Charter และการสำรวจ: [CHARTERS.md](CHARTERS.md) · [EXPLORATION.md](EXPLORATION.md) (สำรวจครบ 5 charter · พบ 13 ประเด็น)
- ตรวจไขว้แผนโดย Google Gemini (Antigravity): พบรุนแรงสูง 3 ข้อ แก้ครบ เหลือ 0
- ตรวจไขว้แผนโดย Codex (`cyolo1` · `cyolo2`): สูง 0 ทุกครั้ง · ข้อกลางและต่ำแก้แล้ว · **อนุมัติ**
- รายละเอียดทั้งหมด: [PLAN-REVIEW.md](PLAN-REVIEW.md)

## 6. Exit Criteria (เป็นตัวเลข)

| # | เกณฑ์ | เป้า | สถานะปัจจุบัน |
|---|---|---|---|
| EX-1 | Test Case ที่ผ่านในโหมดปกติ (`BUG_MODE=0`) | 61 ÷ 61 = **100%** | **ผ่าน: 61 ÷ 61** (`HOST-RUN.log` · 3.1 นาที) |
| EX-2 | บั๊กที่ใส่ไว้ถูกจับได้เมื่อ `BUG_MODE=1` | **3 ÷ 3** กติกา (TC-R1-3 · TC-R1-4 · TC-R2-2 · TC-G3-2 ล้ม) และไม่มี TC อื่นล้ม (57 ผ่าน) | **ผ่าน** (`HOST-RUN.log`): ล้ม 4 ข้อตรงตามรายการ (R1 2 ข้อ · R2 1 ข้อ · G3 1 ข้อ = 3 ÷ 3 กติกา) · `57 passed (3.2m)` · TC-FIX/TC-GAP ไม่ล้ม |
| EX-3 | ทุก BR มี TC ≥ 1 | **17 ÷ 17** BR (G1–G12 · R1–R4 · BR-CV) | 17 ÷ 17 ในแผน (§3.2) · BR-CV ผ่านเว็บเฉพาะรูป `$ N,NN` |
| EX-4 | ทุก FR มี TC ≥ 1 | **25 ÷ 25** | **25 ÷ 25** ในแผน (§3.1 · 24 ข้อในโหมดจำลอง · FR-25 ด้วย TC-GPU-1) |
| EX-5 | ค่าขอบของ R1–R4 ทดสอบครบทุกจุด | **13 ÷ 13** จุด (R1 4 · R2 3 · R3 3 · R4 3) | 13 ÷ 13 (+ R4 `gross_c` 0 · ติดลบ ระดับฟังก์ชัน TC-R4-4) |
| EX-6 | กติกาตัวเลข (G1 G2 G3 G4 G5 G6 G8 G9 G10 R1–R4 = 13 ข้อ) ที่มีค่าขอบครบ 3 จุดใน TC | **13 ÷ 13** | **13 ÷ 13** (เติม G2 · G3 · G4 · G6 · G10 ในรอบ D3 ดูข้อ 3.2) |
| EX-7 | หลักฐาน GIF ต่อ TC | 61 ไฟล์ · ไฟล์ละ ≤ 3 MB · ยาว ≤ 20 วินาที | **61 ไฟล์** · ใหญ่สุด 0.75 MB · ยาวสุด 17.8 วินาที |
| EX-8 | เวลารันชุดทดสอบทั้งหมดในโหมดปกติ | ≤ 5 นาที | **ผ่าน: 3.1 นาที** (61 ข้อ) · `BUG_MODE=1` 3.2 นาที |
| EX-9 | Test Case ที่ล้มเพราะ "เว็บผิด" ที่ยังไม่แก้ | **0** | **ผ่าน: 0** (โหมดปกติไม่มีข้อล้ม) |
| EX-10 | Charter ที่สำรวจแล้ว | ≥ 4 จาก 5 | **5 จาก 5** (ดู [EXPLORATION.md](EXPLORATION.md) · พบข้อบกพร่อง 13 ข้อ) |
| EX-11 | แผนผ่านการตรวจไขว้ | ข้อบกพร่องรุนแรงสูง 0 ข้อ | **ผ่าน** · Gemini สูง 3 แก้ครบ · Codex สูง 0 และอนุมัติ ([PLAN-REVIEW.md](PLAN-REVIEW.md)) |
| EX-12 | ข้อบกพร่อง EXP-01–06 มี TC ยืนยันการแก้ | **6 ÷ 6** | **ผ่าน: 6 ÷ 6** มี TC และผ่านในผลรัน (TC-FIX-1…6 · §3.3) · เกณฑ์ BACKLOG บางส่วนยังไม่มี TC (§5) |
| — | `acc_all` ≥ 80.0 และ ≥ Baseline + 5.0 · p95 `ttft_ms` ≤ 3,000 · p5 `speed_tps` ≥ 15.0 · error < 1% | นอกขอบเขตของแผนนี้ (ระยะ M/C) | วัดแล้ว: SLO ผ่าน · `acc_all` ผ่านบน validation · ชนะ Baseline ≥ 5.0 **ไม่ผ่าน** (ดู [DELIVERY](../DELIVERY.md) หัวข้อ 5) |

เงื่อนไข "พร้อมส่งมอบ" ของส่วนเว็บโหมดจำลอง: EX-1 ถึง EX-12 ครบทุกข้อ · **ครบแล้ว** · ช่องว่างใน §5 ไม่ใช่เงื่อนไขของ Exit Criteria
