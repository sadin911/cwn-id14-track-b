# Test Plan · InvoiceFlow (แทร็ก B ข้อ 3)

อ้างอิง: [USER-STORIES](../docs/USER-STORIES.md) · [REQUIREMENTS](../docs/REQUIREMENTS.md) · [DESIGN](../docs/DESIGN.md) · [TEST-DATA](../docs/TEST-DATA.md) · สคริปต์ `hw/test/e2e/rules.spec.js` · `hw/test/e2e/system.spec.js`

## 1. ขอบเขตและวิธีทดสอบ

- **ขอบเขต:** เว็บโหมดจำลอง (`AI_MODE=mock`) เท่านั้น · Test Case ทั้ง 50 ข้อรันกับ `mock-ai-0/1` ผ่าน NGINX ในเครื่องเดียว · **ไม่ครอบคลุม** การทดสอบบน GPU จริง (คุณภาพโมเดล NFR-01/02 · ความเร็ว NFR-03/04/05 · Failover บน GPU NFR-09) ซึ่งวัดแยกในระยะ M/C แล้ว · ยกเว้น TC-GPU-1 (§2.3) ที่ตรวจการตั้งค่าโหมด GPU ของ FR-25 นอกชุด Playwright
- **เครื่องมือ:** Playwright (`@playwright/test`) · `workers: 1` (แชร์ฐานข้อมูลเดียวกัน ทดสอบทีละข้อ) · `retries: 0` · timeout ต่อข้อ 120 วินาที · บันทึกวิดีโอทุกข้อ แล้วแปลงเป็น GIF ด้วย `hw/test/make-gifs.sh`
- **ก่อนทุกข้อ:** `POST /api/test/reset` (ล้างข้อมูล) และเปิด Dispatcher
- **การรัน:** `cd hw/app && docker compose up -d --build` แล้ว `cd hw/test/e2e && npm install && npx playwright test` · เปิดโหมดบั๊กด้วย `BUG_MODE=1` ใน `.env` (ดู [BUG-HUNT.md](BUG-HUNT.md))
- รูปแบบ ID: `TC-<กติกา>-<เลข>` · GIF ของทุกข้ออยู่ที่ `hw/evidence/gif/TC-xx.gif`
- ข้อมูลของ mock มาจากชื่อไฟล์ `n<net_c>_v<vat_c>_g<gross_c>_m<M>` จึงทดสอบได้เฉพาะรูปแบบคำตอบที่ mock ให้ (ยอดเงินรูป `$ N,NN` · `conf_pct` 90) ไม่ได้ทดสอบการอ่านภาพจริง

## 2. Test Case ทั้ง 50 ข้อ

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
| TC-R4-4 | R4 · `gross_c` = 0 และติดลบ (ระดับฟังก์ชัน) | ไม่ส่งไฟล์ — เรียก `interpretRaw` → `statusFromAnswer` ของ `hw/app/web/lib/problem.js` ตรง ด้วย `gross` = `"$ 0,00"` · `"$ -5,00"` · `"$ 0,01"` | `gross_c` 0 → `INVALID` · −500 → `INVALID` · 1 → `OK` | FR-09 · FR-10 · BR-R4 · BR-CV · US-08 |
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
| TC-G9-2 | อัตราเปลี่ยนตามการแก้ผล | seed 9 OK + 1 ALERT (90.0) → `reviewer1` แก้ ALERT → OK → `/report` | `100.0` | FR-12 · FR-14 · BR-G9 · US-12 |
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

## 3. การครอบคลุม: ทุก BR และ FR มี Test Case ≥ 1

### 3.1 FR → TC

| FR | TC ที่ครอบคลุม |
|---|---|
| FR-01 | TC-AUTH-1 |
| FR-02 | TC-G1-1 · TC-G3-1 · TC-G3-3 |
| FR-03 | TC-G1-2 · TC-G1-3 · TC-G3-2 · TC-G3-3 |
| FR-04 | TC-G2-1 · TC-G2-2 · TC-G2-3 · TC-G2-4 |
| FR-05 | TC-G1-1 · TC-G6-1 · TC-G6-2 |
| FR-06 | TC-G4-1 · TC-G4-2 · TC-G4-3 |
| FR-07 | TC-LB-1 · TC-FAIL-1 · ทุก TC ที่ได้สถานะสุดท้าย (ส่งผ่าน `/predict` จริง) |
| FR-08 | TC-G5-1 · TC-FAIL-1 |
| FR-09 | TC-R1-1 · TC-R3-1 · TC-R3-2 · TC-MOCK-1 (M นับจากช่อง `null` · `toCents` ของรูป `$ N,NN`) · TC-R4-4 (`toCents` ของ `$ 0,00` · `$ -5,00` ระดับฟังก์ชัน) · ยังไม่มี TC ของรูปยอดอื่น (ดูข้อ 5) |
| FR-10 | TC-R1-1…R4-4 · TC-PRI-1 · TC-PRI-2 |
| FR-11 | TC-G4-1…G4-3 (`data-seq` · `data-urgent`) · TC-G3-1 · TC-G3-3 · TC-G5-1 (`data-attempts`) · TC-G12-3 (`/api/items/:id/image`) · ภาพย่อบนหน้า `/results` ไม่มี TC |
| FR-12 | TC-G8-1 · TC-G9-2 |
| FR-13 | TC-G8-1 (`data-original-status`) · ไม่ได้อ่านตาราง `overrides` หรือ `GET /api/items/:id/override` |
| FR-14 | TC-G9-1 · TC-G9-2 · TC-G9-3 · TC-G10-1 · TC-G10-2 · TC-G10-3 |
| FR-15 | TC-G11-1 · TC-G9-3 (คอลัมน์ `error`) |
| FR-16 | TC-G6-1 · TC-G6-2 (`telemetry-pending`) · TC-LB-1 · TC-FAIL-1 |
| FR-17 | TC-G6-1 · TC-G6-2 |
| FR-18 | TC-G12-1 · TC-G12-2 · TC-G12-3 · TC-G12-4 · TC-AUTH-1 |
| FR-19 | TC-AUTH-2 |
| FR-20 | ทุก TC (ใช้ `reset` ใน `beforeEach`) · TC-G4-1/G6-1 (`dispatcher`) |
| FR-21 | TC-HEALTH-1 (ไม่ได้จับเวลา 600 วินาทีของ NFR-07 ดูข้อ 5) |
| FR-22 | TC-MOCK-1 · TC-G5-1 · ทุก TC |
| FR-23 | TC-LB-1 · TC-FAIL-1 · TC-GPU-1 (401 ของ NGINX) |
| FR-24 | ชุดทดสอบทั้งชุดรันกับ `BUG_MODE=1` (ดู [BUG-HUNT.md](BUG-HUNT.md)) → ล้ม TC-R1-3 · TC-R1-4 · TC-R2-2 · TC-G3-2 |
| FR-25 | TC-GPU-1 (§2.3) |

### 3.2 BR → TC

| BR | TC | ค่าขอบที่ทดสอบ |
|---|---|---|
| BR-G1 | TC-G1-1 · TC-G1-2 · TC-G1-3 | 30 · 31 · 0 |
| BR-G2 | TC-G2-4 · TC-G2-1 · TC-G2-2 · TC-G2-3 | 5×1024×1024 − 1 · 5×1024×1024 · +1 ไบต์ · ผิดชนิด |
| BR-G3 | TC-G3-3 · TC-G3-1 · TC-G3-2 | 1 · 5 · 6 |
| BR-G4 | TC-G4-1 · TC-G4-2 · TC-G4-3 | ด่วนติดกัน 3 → ถัดไปเป็นด่วน · ติดกัน 4 → ถัดไปเป็นปกติ (TC-G4-2) · ไม่มีปกติรอ → ติดกันเกิน 4 ได้ (TC-G4-3) · ด่วนทั้งหมดก่อนปกติรายการที่ 3 (TC-G4-1) |
| BR-G5 | TC-G5-1 | ล้มเหลว 2 แล้วสำเร็จ · ล้มเหลว 3 → `ERROR` · `attempts` = 3 |
| BR-G6 | TC-G6-2 · TC-G6-1 | 199 · 200 · 201 · `Retry-After` 60 และ 120 · ด่วนไม่นับ |
| BR-G7 | TC-PRI-1 · TC-PRI-2 | INVALID > ALERT > WARN > OK |
| BR-G8 | TC-G8-1 | 9 · 10 · 11 |
| BR-G9 | TC-G9-1 · TC-G9-2 · TC-G9-3 · TC-G10-2 | ตัวหาร 0 → NA · ปัดครึ่งขึ้น 6.25 → 6.3 · ใช้สถานะหลังแก้ · ไม่นับ INVALID · ไม่นับ ERROR |
| BR-G10 | TC-G10-1 · TC-G9-1 · TC-G10-3 · TC-G10-2 | 79.9 แดง · 80.0 ไม่แดง · 80.1 ไม่แดง · (81.8 ไม่แดง) |
| BR-G11 | TC-G11-1 | หัวคอลัมน์ + ตัวเลขตรง |
| BR-G12 | TC-G12-1 · TC-G12-2 · TC-G12-3 · TC-G12-4 · TC-AUTH-1 | 3 บทบาท × หน้า/API + ไม่ล็อกอิน (หน้า → `/login` · API 401/403) |
| BR-R1 | TC-R1-1 · TC-R1-2 · TC-R1-3 · TC-R1-4 | D 0 · 1 · 2 เกิน · 2 ขาด |
| BR-R2 | TC-R2-1 · TC-R2-2 · TC-R2-3 | 999,999 · 1,000,000 · 1,000,001 |
| BR-R3 | TC-R3-1 · TC-R3-2 · TC-R3-3 | M 0 · 1 · 2 |
| BR-R4 | TC-R4-1 · TC-R4-2 · TC-R4-3 · TC-R4-4 | `null` · 1 · 2 · 0 และติดลบ (TC-R4-4 ระดับฟังก์ชัน) |
| BR-CV | TC-R1-1 · TC-MOCK-1 และทุก TC ที่ผ่านรูป `$ N,NN` | เฉพาะรูปแบบที่ mock ให้ (ไม่มีช่องว่างหลักพัน) |

### 3.3 NFR และ US

| NFR | การตรวจ |
|---|---|
| NFR-01 · 02 · 03 · 04 · 05 · 06 · 13 | นอกขอบเขตของแผนนี้ · วัดบน GPU แล้วในระยะ M/C (`results/serving/SERVING.md` · `results/train/COMPARE.md`) |
| NFR-07 | TC-HEALTH-1 ตรวจคำตอบ · ไม่ได้จับเวลา 600 วินาที |
| NFR-08 | TC-G1-1 (รอสูงสุด 90 วินาที) |
| NFR-09 | TC-FAIL-1 (โหมดจำลองเท่านั้น) |
| NFR-10 | TC-AUTH-1 · TC-G12-1 · TC-G12-4 · TC-GPU-1 (401 ของ NGINX) (การไม่ส่งภาพออกนอกเครื่อง · การเบลอหลักฐาน ยังไม่มี TC) |
| NFR-11 | ไม่มี TC (ไม่ได้จำลอง timeout 60 วินาที) |
| NFR-12 | TC-R1-2…4 · TC-G8-1 · TC-G9-1 · TC-G10-1/2 |
| NFR-14 | TC-LB-1 |
| NFR-15 | ไม่มี TC เฉพาะ (TC-G10-1 seed 134 รายการแต่ไม่ตรวจจำนวนแถว) |

US ที่เป็น Must ทุกเรื่องมี TC ≥ 1 ยกเว้น US-20 (คุณภาพโมเดล) · US-21 (ความเร็ว: ตรวจเฉพาะส่วนชุด 30 ใบ TC-G1-1) · US-22 (API key: TC-GPU-1 · ความเป็นส่วนตัว: ไม่มี TC) · US-23 (GPU: TC-GPU-1 และ Failover โหมดจำลอง) ซึ่งตรวจนอกแผนนี้ · US-19 (ภาพต้นฉบับ) มีเฉพาะ TC-G12-3 ที่ตรวจ API ภาพและการกั้นแผนก (ไม่ตรวจภาพย่อบนหน้า) · US-25 (`conf_pct`) ไม่มี TC

## 4. Test Case ขั้นต่ำของไฟล์โจทย์ (ข้อ 9)

| ต้องมี | อยู่ใน |
|---|---|
| TC-R1-1…4 · TC-R2-1…3 · TC-R3-1…3 · TC-R4-1…3 · TC-PRI-1 · TC-PRI-2 · TC-MOCK-1 | ครบ 16 ข้อใน §2.1 |

รวม **50 ข้อ** (17 + 33) มากกว่าขั้นต่ำ 30 ข้อของระยะ D2 · 12 ข้อเพิ่มในรอบแก้ผลตรวจไขว้ D3 (ดู [PLAN-REVIEW.md](PLAN-REVIEW.md))

## 5. ช่องว่างที่รู้ (บันทึกอย่างตรงไปตรงมา)

| เรื่อง | รายละเอียด |
|---|---|
| ค่าขอบของกติกากลาง | เติมครบในรอบ D3: G2 (5 MB − 1 · TC-G2-4) · G3 (ด่วน 1 · TC-G3-3) · G4 (ด่วนติดกัน 3 และไม่มีปกติรอ · TC-G4-2 · TC-G4-3) · G6 (P + n = 199 และ `Retry-After` 120 · TC-G6-2) · G10 (80.1 · TC-G10-3) · ไม่มีจุดค่าขอบที่ยังขาด |
| R4 `gross_c` ≤ 0 | mock ให้ `g0` = `null` เท่านั้น และชื่อไฟล์รับเฉพาะตัวเลขบวก จึงส่ง `gross_c` = 0 หรือติดลบผ่านเส้นทางเว็บจริงไม่ได้ · ปิดด้วย TC-R4-4 ระดับฟังก์ชัน (เรียก `interpretRaw` → `statusFromAnswer` ของเว็บตรง) แต่ยังไม่ได้พิสูจน์ผ่าน Dispatcher → `/results` |
| R1 เมื่อ `net`/`vat` เป็น `null` | mock ให้ `net`/`vat` เป็น `null` ไม่ได้ จึงไม่ได้พิสูจน์ว่า "ไม่คิด D" |
| R3 ช่องที่ขาด | mock เลือกช่องที่เป็น `null` ตามลำดับ M ช่องแรกเท่านั้น ไม่ได้ทดสอบช่องอื่นเดี่ยวๆ |
| การแปลงยอดเงิน (BR-CV) | ทดสอบเฉพาะรูป `$ N,NN` ของ mock · ไม่ได้ทดสอบช่องว่างคั่นหลักพัน `"$ 8 825,67"` · ข้อความผิดรูป · `raw.text` ที่ไม่ใช่ JSON · รั้วโค้ด |
| `conf_pct` | ไม่มี TC ยืนยันค่า (mock ให้ 90 เสมอ) |
| `/api/health` | TC-HEALTH-1 ตรวจคำตอบ · ไม่ได้จับเวลา 600 วินาที (NFR-07) |
| 60 วินาทีของชุด 30 ใบ | TC-G1-1 รอได้ถึง 90 วินาที ผ่านถ้าครบภายในนั้น ไม่ได้ assert ที่ 60 |
| API key | 401 ของ NGINX เมื่อไม่มี key หรือ key ผิด ตรวจใน TC-GPU-1 · ยังไม่ทดสอบ `X-Test-Key` ผิด |
| แก้ผลขณะ `QUEUED`/`PROCESSING` (FR-12) | ไม่มี TC ยืนยัน HTTP 409 |
| `report-date` และวันตามเวลา Asia/Bangkok (FR-14) | ไม่มี TC เลือกวันอื่น หรือรายการที่ส่งคร่อมเที่ยงคืน |
| `data-upstream` · `data-request-id` บน `result-row` (FR-11) | ไม่มี TC ตรวจค่า (TC-LB-1 อ่านจาก `/telemetry` และล็อก NGINX แทน) |
| ไฟล์นามสกุลหลอก (FR-04) | ไม่มี TC ยืนยันการตรวจ magic bytes (สำรวจใน D1 แล้ว: PDF ที่เปลี่ยนเป็น `.jpg` ถูกปฏิเสธ) |
| `/results` ≥ 300 แถว (NFR-15) | ไม่มี TC ตรวจจำนวนแถวที่แสดง (TC-G10-3 seed 136 รายการ · TC-G6-1 ค้างคิว 200 รายการ) |
| Timeout 60 วินาที | ไม่ได้จำลอง |
| ประวัติการแก้ผล | ตรวจ `data-original-status` เท่านั้น ไม่ได้อ่านตาราง `overrides` (ผู้แก้ เวลา เหตุผล) |
| ภาพย่อ / `/api/items/:id/image` | TC-G12-3 ตรวจ API ภาพ (แผนกตัวเอง 200 · แผนกอื่นไม่ได้ภาพ) · ภาพย่อบนหน้า `/results` ยังไม่มี TC |
| ภาพข้ามแผนกได้ 404 ไม่ใช่ 403 | FR-18 เขียนว่า API ที่ไม่มีสิทธิ์ได้ 401/403 แต่เว็บตอบ `staff2` ด้วย 404 ("ไม่พบรายการ" ไม่บอกว่ามีรายการนั้นอยู่) · ภาพไม่ถูกส่งออก จึงไม่ละเมิด G12 · คงพฤติกรรมไว้ TC-G12-3 ยืนยัน 404 (บันทึกเป็นความต่างของถ้อยคำ FR-18 ไม่ใช่บั๊ก) |
| สิทธิ์ `/telemetry` ของ `reviewer1` | G12/FR-18 เขียนว่าผู้ดูแลระบบ "ดู `/telemetry` อย่างเดียว" และรายการสิทธิ์ของผู้ตรวจทานไม่มี `/telemetry` แต่ก็ไม่มีข้อใดห้ามผู้ตรวจทานตรงๆ · คุณต้นพูดถึงบัญชีไอทีของตัวเองเท่านั้น · DESIGN §7.4 อนุญาต และ D1 จัดเป็น "ข้อกำหนดไม่ชัด" (EXP-10) จึงคงพฤติกรรมไว้ · TC-G12-2 ยืนยันพฤติกรรมปัจจุบัน (เปิดได้) · ต้องถามคุณต้นก่อนเปลี่ยน |
| โหมด GPU | TC-GPU-1 ตรวจเฉพาะการตั้งค่า · `acc_all` · ttft · speed · error · Failover บน GPU วัดในระยะ M/C ไม่ใช่ Test Case ของแผนนี้ |

## 5.1 การทดสอบเชิงสำรวจและตรวจไขว้

- Charter และการสำรวจ: [CHARTERS.md](CHARTERS.md) · [EXPLORATION.md](EXPLORATION.md) (สำรวจครบ 5 charter · พบ 13 ประเด็น)
- ตรวจไขว้แผน: [PLAN-REVIEW.md](PLAN-REVIEW.md) (Google Gemini ผ่าน Antigravity · 2026-12-21T20:40:41Z · พบรุนแรงสูง 3 ข้อ แก้ครบ เหลือ 0 · คำตอบดิบ `hw/results/answers/D3-plan-review-antigravity.md`)

## 6. Exit Criteria (เป็นตัวเลข)

| # | เกณฑ์ | เป้า | สถานะปัจจุบัน |
|---|---|---|---|
| EX-1 | Test Case ที่ผ่านในโหมดปกติ (`BUG_MODE=0`) | 50 ÷ 50 = **100%** | 50 ผ่าน (ดู [TEST-REPORT.md](TEST-REPORT.md)) |
| EX-2 | บั๊กที่ใส่ไว้ถูกจับได้เมื่อ `BUG_MODE=1` | **3 ÷ 3** กติกา (TC-R1-3 · TC-R1-4 · TC-R2-2 · TC-G3-2 ล้ม) และไม่มี TC อื่นล้ม (46 ผ่าน) | 3 ÷ 3 · 46 ผ่าน (ดู [BUG-HUNT.md](BUG-HUNT.md)) |
| EX-3 | ทุก BR มี TC ≥ 1 | **17 ÷ 17** BR (G1–G12 · R1–R4 · BR-CV) | 17 ÷ 17 (BR-CV เฉพาะรูป `$ N,NN`) |
| EX-4 | ทุก FR มี TC ≥ 1 | **25 ÷ 25** | **25 ÷ 25** (24 ข้อในโหมดจำลอง · FR-25 ด้วย TC-GPU-1) |
| EX-5 | ค่าขอบของ R1–R4 ทดสอบครบทุกจุด | **13 ÷ 13** จุด (R1 4 · R2 3 · R3 3 · R4 3) | 13 ÷ 13 (+ R4 `gross_c` 0 · ติดลบ ระดับฟังก์ชัน TC-R4-4) |
| EX-6 | กติกาตัวเลข (G1 G2 G3 G4 G5 G6 G8 G9 G10 R1–R4 = 13 ข้อ) ที่มีค่าขอบครบ 3 จุดใน TC | **13 ÷ 13** | **13 ÷ 13** (เติม G2 · G3 · G4 · G6 · G10 ในรอบ D3 ดูข้อ 3.2) |
| EX-7 | GIF ต่อ TC | 50 ไฟล์ใน `hw/evidence/gif/` | 50 ไฟล์ |
| EX-8 | เวลารันชุดทดสอบทั้งหมดในโหมดปกติ | ≤ 5 นาที | 2.4 นาที |
| EX-9 | Test Case ที่ล้มเพราะ "เว็บผิด" ที่ยังไม่แก้ | **0** | 0 |
| EX-10 | Charter ที่สำรวจแล้ว | ≥ 4 จาก 5 | **5 จาก 5** (ดู [EXPLORATION.md](EXPLORATION.md) · พบข้อบกพร่อง 13 ข้อ) |
| EX-11 | แผนผ่านการตรวจไขว้ | ข้อบกพร่องรุนแรงสูง 0 ข้อ | **ตรวจแล้ว** (Gemini · Antigravity) · พบสูง 3 ข้อ (Checklist 3 · 10 · 15) แก้ครบ · **เหลือ 0** (ดู [PLAN-REVIEW.md](PLAN-REVIEW.md)) |
| — | `acc_all` ≥ 80.0 และ ≥ Baseline + 5.0 · p95 `ttft_ms` ≤ 3,000 · p5 `speed_tps` ≥ 15.0 · error < 1% | นอกขอบเขตของแผนนี้ (ระยะ M/C) | วัดแล้ว: SLO ผ่าน · `acc_all` ผ่านบน validation · ชนะ Baseline ≥ 5.0 **ไม่ผ่าน** (ดู [DELIVERY](../DELIVERY.md) หัวข้อ 5) |

เงื่อนไข "พร้อมส่งมอบ" ของส่วนเว็บโหมดจำลอง: EX-1 ถึง EX-11 ครบทุกข้อ จึงถือว่า Exit Criteria ของแผนนี้ผ่าน · ยังเหลือข้อรุนแรงกลาง/ต่ำจากการตรวจไขว้ที่ยังไม่แก้ (ดู [PLAN-REVIEW.md](PLAN-REVIEW.md)) และช่องว่างในข้อ 5 ซึ่งไม่ใช่เงื่อนไขของ Exit Criteria · ข้อบกพร่อง "เว็บผิด" จาก D1 (EXP-01 · EXP-02) ยังไม่ได้แก้โค้ด ดู [EXPLORATION.md](EXPLORATION.md) และงานบน GPU อยู่นอกขอบเขตของแผนนี้
