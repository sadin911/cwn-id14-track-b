# Test Plan · InvoiceFlow (แทร็ก B ข้อ 3)

อ้างอิง: [USER-STORIES](../docs/USER-STORIES.md) · [REQUIREMENTS](../docs/REQUIREMENTS.md) · [DESIGN](../docs/DESIGN.md) · [TEST-DATA](../docs/TEST-DATA.md) · สคริปต์ `hw/test/e2e/rules.spec.js` · `hw/test/e2e/system.spec.js`

## 1. ขอบเขตและวิธีทดสอบ

- **ขอบเขต:** เว็บโหมดจำลอง (`AI_MODE=mock`) เท่านั้น · Test Case ทั้ง 38 ข้อรันกับ `mock-ai-0/1` ผ่าน NGINX ในเครื่องเดียว · **ไม่ครอบคลุม** การทดสอบบน GPU จริง (คุณภาพโมเดล NFR-01/02 · ความเร็ว NFR-03/04/05 · Failover บน GPU NFR-09) ซึ่งเป็นงานระยะ M/C และ **ยังไม่ได้ทำ**
- **เครื่องมือ:** Playwright (`@playwright/test`) · `workers: 1` (แชร์ฐานข้อมูลเดียวกัน ทดสอบทีละข้อ) · `retries: 0` · timeout ต่อข้อ 120 วินาที · บันทึกวิดีโอทุกข้อ แล้วแปลงเป็น GIF ด้วย `hw/test/make-gifs.sh`
- **ก่อนทุกข้อ:** `POST /api/test/reset` (ล้างข้อมูล) และเปิด Dispatcher
- **การรัน:** `cd hw/app && docker compose up -d --build` แล้ว `cd hw/test/e2e && npm install && npx playwright test` · เปิดโหมดบั๊กด้วย `BUG_MODE=1` ใน `.env` (ดู [BUG-HUNT.md](BUG-HUNT.md))
- รูปแบบ ID: `TC-<กติกา>-<เลข>` · GIF ของทุกข้ออยู่ที่ `hw/evidence/gif/TC-xx.gif`
- ข้อมูลของ mock มาจากชื่อไฟล์ `n<net_c>_v<vat_c>_g<gross_c>_m<M>` จึงทดสอบได้เฉพาะรูปแบบคำตอบที่ mock ให้ (ยอดเงินรูป `$ N,NN` · `conf_pct` 90) ไม่ได้ทดสอบการอ่านภาพจริง

## 2. Test Case ทั้ง 38 ข้อ

คอลัมน์ "ผูกกับ" ใช้ FR/BR/NFR/US ตาม [REQUIREMENTS](../docs/REQUIREMENTS.md) · ข้อมูลที่ใช้ดู [TEST-DATA](../docs/TEST-DATA.md)

### 2.1 `rules.spec.js` — กติกาเฉพาะ R1–R4 · G7 · mock (16 ข้อ)

ขั้นตอนเหมือนกันทุกข้อ: ล็อกอิน `staff1` → `/submit` เลือกไฟล์ชื่อที่ระบุ 1 ไฟล์ → `submit-send` → `submit-ok` → `/results` → รอแถวเดียวได้สถานะสุดท้าย → อ่าน `data-status`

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
| TC-PRI-1 | G7 · R2 (`WARN`) + R3 M=2 (`ALERT`) → `ALERT` | `n934579_v65421_g1000000_m2` | `ALERT` | FR-10 · BR-G7 · US-09 |
| TC-PRI-2 | G7 · `gross` `null` + M=2 → `INVALID` | `n10000_v700_g0_m2` | `INVALID` | FR-10 · BR-G7 · US-09 |
| TC-MOCK-1 | ชื่อไฟล์ไม่ตรงรูปแบบ → `n10000_v700_g10700_m0` | `scan.jpg` | `OK` | FR-22 · FR-09 · US-18 |

### 2.2 `system.spec.js` — กติกากลาง G1–G12 · บัญชี · Load balance · Failover (22 ข้อ)

| ID | ทดสอบ | ขั้นตอน | ผลที่คาดหวัง | ผูกกับ |
|---|---|---|---|---|
| TC-AUTH-1 | ล็อกอิน 4 บัญชี · รหัสผิด | วนล็อกอิน `staff1` `staff2` `reviewer1` `admin1` ตรวจ URL หลังเข้า แล้วออกจากระบบ · ล็อกอิน `staff1` ด้วย `wrong-pass` | ไป `/submit` `/submit` `/results` `/telemetry` · รหัสผิด `login-error` แสดง อยู่ที่ `/login` | FR-01 · FR-18 · BR-G12 · NFR-10 · US-01 |
| TC-AUTH-2 | `build-stamp` | เปิด `/login` | ข้อความตรงรูปแบบ `hw-14b-… mock … <ISO UTC>Z` | FR-19 |
| TC-G1-1 | ชุด 30 ใบรับ | `staff1` ส่ง 30 ไฟล์ OK · รอผล | `submit-ok` · 30 แถว ทุกแถว `OK` (รอสูงสุด 90 วินาที) | FR-02 · FR-05 · BR-G1 · NFR-08 · NFR-15 · US-02 · US-21 |
| TC-G1-2 | ชุด 31 ใบปฏิเสธ | ส่ง 31 ไฟล์ · ไป `/results` | `submit-error` มี "30" · 0 แถว | FR-03 · BR-G1 · US-02 |
| TC-G1-3 | ไม่เลือกรูป | ไม่ใส่ไฟล์ กดส่ง | `submit-error` แสดง | FR-03 · BR-G1 · US-02 |
| TC-G2-1 | ไฟล์ 5×1024×1024 ไบต์ | ส่ง PNG 5,242,880 ไบต์ | `submit-ok` | FR-04 · BR-G2 · US-03 |
| TC-G2-2 | ไฟล์ +1 ไบต์ | ส่ง PNG 5,242,881 ไบต์ | `submit-error` มี "5 MB" | FR-04 · BR-G2 · US-03 |
| TC-G2-3 | ผิดชนิดแม้ 1 ไฟล์ | ส่ง JPG + `note.txt` + JPG | `submit-error` มี `note.txt` · 0 แถว | FR-04 · BR-G2 · US-03 |
| TC-G3-1 | ชุดด่วน 5 รับ | ติ๊กด่วน ส่ง 5 ไฟล์ | `submit-ok` · ทุกแถว `data-urgent="true"` | FR-02 · FR-03 · FR-11 · BR-G3 · US-04 |
| TC-G3-2 | ชุดด่วน 6 ปฏิเสธ | ติ๊กด่วน ส่ง 6 ไฟล์ | `submit-error` มี "5" · 0 แถว | FR-03 · BR-G3 · US-04 |
| TC-G4-1 | ลำดับ 4 : 1 | หยุด Dispatcher → ส่งปกติ 10 + ด่วน 5 + ด่วน 5 (ผ่าน API) → เปิด Dispatcher → รอครบ 20 → เรียงตาม `data-seq` | ไม่มีด่วนติดกัน 5 ขณะมีปกติรอ · ด่วน 10 รายการถูกหยิบก่อนปกติรายการที่ 3 · `data-seq` = 1…20 | FR-06 · FR-11 · BR-G4 · US-15 |
| TC-G5-1 | ลองซ้ำ 3 ครั้ง | ส่ง `fail2_…` · `poison_…` · ไฟล์ปกติ ในชุดเดียว | `fail2` → `OK` `attempts=3` · `poison` → `ERROR` `attempts=3` · ปกติ → `OK` `attempts=1` | FR-08 · FR-11 · FR-22 · BR-G5 · NFR-11 · US-17 |
| TC-G6-1 | เพดาน 429 | หยุด Dispatcher → ส่งปกติ 6×30 + 20 (= 200) → ส่ง 1 รูป → ส่งด่วน 2 → ส่ง 1 รูปผ่านหน้าเว็บ → `admin1` เปิด `/telemetry` | 200 รับ (201) · รูปที่ 201 → 429 + `Retry-After: 60` · ชุดด่วนรับ (201) · `submit-error` มี "วินาที" · `telemetry-pending` = `200` | FR-05 · FR-16 · FR-17 · BR-G6 · US-16 · US-24 |
| TC-G8-1 | แก้ผล | `staff1` ส่ง `n10000_v700_g10700_m2` (ไม่เห็น `override-open`) → `reviewer1` แก้เป็น `OK` ด้วยเหตุผล 9 ตัว (ปฏิเสธ) · 10 ตัว (รับ) · แก้เป็น `WARN` ด้วย 11 ตัว (รับ) | `data-status` ตามที่แก้ · `data-original-status` = `ALERT` ตลอด | FR-12 · FR-13 · BR-G8 · NFR-12 · US-10 |
| TC-G9-1 | อัตราปกติ 80.0 · ไม่นับ INVALID · NA | seed U1: 4 OK + 1 ALERT + 3 INVALID → `/report` | U1 `80.0` · `none` · total 8 · n-invalid 3 · U2 `NA` `none` | FR-14 · BR-G9 · BR-G10 · NFR-12 · US-12 · US-13 |
| TC-G10-1 | อัตรา 79.9 แดง | seed U1: 107 OK + 27 ALERT | `79.9` · `red` | FR-14 · BR-G10 · NFR-12 · US-13 |
| TC-G10-2 | อัตรา 81.8 ไม่แดง · ปัดครึ่งขึ้น | seed 9 OK + 2 ALERT → ตรวจ · reset · seed 1 OK + 15 ALERT | `81.8` `none` · แล้ว `6.3` | FR-14 · BR-G9 · BR-G10 · NFR-12 · US-12 · US-13 |
| TC-G9-2 | อัตราเปลี่ยนตามการแก้ผล | seed 9 OK + 1 ALERT (90.0) → `reviewer1` แก้ ALERT → OK → `/report` | `100.0` | FR-12 · FR-14 · BR-G9 · US-12 |
| TC-G11-1 | CSV | seed 4 OK + 1 ALERT + 2 WARN + 1 INVALID → กด `report-export-csv` | หัวคอลัมน์ถูก · แถว U1 `8,4,2,1,1,0,57.1` · แถว U2 `0,0,0,0,0,0,NA` · ตรงกับ `report-row` | FR-15 · BR-G11 · US-14 |
| TC-G12-1 | สิทธิ์ 3 บทบาท | ตาม [TEST-DATA §12](../docs/TEST-DATA.md) | `staff1` เปิด `/telemetry` `/report` ไม่ได้ · `staff2` ไม่เห็นของ U1 · `reviewer1` เห็น U1+U2 · `admin1` `/submit` ไม่ได้ และ API 403 ทั้ง 3 | FR-18 · BR-G12 · NFR-10 · US-11 |
| TC-LB-1 | `least_conn` กระจาย 2 upstream | ล้างล็อก NGINX · ส่ง 30 ใบ · `admin1` เปิด `/telemetry` · อ่าน `nginx_access.log` | `upstream-row` 2 แถว `data-count` > 0 ทั้งคู่ · ล็อกมี `$upstream_addr` 2 ค่า | FR-07 · FR-16 · FR-23 · NFR-14 · US-23 · US-24 |
| TC-FAIL-1 | Failover (mock) | `docker compose stop mock-ai-1` → รอ 10 วินาที → ส่ง 20 ใบ → รอผล → `admin1` เปิด `/telemetry` → `docker compose start mock-ai-1` | 20 รายการไม่มี `ERROR` · `upstream-row[data-state=down]` = 1 แถว | FR-07 · FR-08 · FR-16 · FR-23 · NFR-09 · US-23 |

## 3. การครอบคลุม: ทุก BR และ FR (ที่ทดสอบได้ในโหมดจำลอง) มี Test Case ≥ 1

### 3.1 FR → TC

| FR | TC ที่ครอบคลุม |
|---|---|
| FR-01 | TC-AUTH-1 |
| FR-02 | TC-G1-1 · TC-G3-1 |
| FR-03 | TC-G1-2 · TC-G1-3 · TC-G3-2 |
| FR-04 | TC-G2-1 · TC-G2-2 · TC-G2-3 |
| FR-05 | TC-G1-1 · TC-G6-1 |
| FR-06 | TC-G4-1 |
| FR-07 | TC-LB-1 · TC-FAIL-1 · ทุก TC ที่ได้สถานะสุดท้าย (ส่งผ่าน `/predict` จริง) |
| FR-08 | TC-G5-1 · TC-FAIL-1 |
| FR-09 | TC-R1-1 · TC-R3-1 · TC-R3-2 · TC-MOCK-1 (M นับจากช่อง `null` · `toCents` ของรูป `$ N,NN`) · ยังไม่มี TC ของรูปยอดอื่น (ดูข้อ 5) |
| FR-10 | TC-R1-1…R4-3 · TC-PRI-1 · TC-PRI-2 |
| FR-11 | TC-G4-1 (`data-seq` · `data-urgent`) · TC-G3-1 · TC-G5-1 (`data-attempts`) · ภาพย่อไม่มี TC |
| FR-12 | TC-G8-1 · TC-G9-2 |
| FR-13 | TC-G8-1 (`data-original-status`) · ไม่ได้อ่านตาราง `overrides` หรือ `GET /api/items/:id/override` |
| FR-14 | TC-G9-1 · TC-G9-2 · TC-G10-1 · TC-G10-2 |
| FR-15 | TC-G11-1 |
| FR-16 | TC-G6-1 (`telemetry-pending`) · TC-LB-1 · TC-FAIL-1 |
| FR-17 | TC-G6-1 |
| FR-18 | TC-G12-1 · TC-AUTH-1 |
| FR-19 | TC-AUTH-2 |
| FR-20 | ทุก TC (ใช้ `reset` ใน `beforeEach`) · TC-G4-1/G6-1 (`dispatcher`) |
| FR-21 | **ไม่มี TC เฉพาะ `/api/health`** — ตรวจทางอ้อม (ชุดทดสอบรันได้หลังเปิดระบบ) ถือเป็นช่องว่าง ดูข้อ 5 |
| FR-22 | TC-MOCK-1 · TC-G5-1 · ทุก TC |
| FR-23 | TC-LB-1 · TC-FAIL-1 (ไม่มี TC ตรวจ 401 ของ NGINX) |
| FR-24 | ชุดทดสอบทั้งชุดรันกับ `BUG_MODE=1` (ดู [BUG-HUNT.md](BUG-HUNT.md)) → ล้ม TC-R1-3 · TC-R1-4 · TC-R2-2 · TC-G3-2 |
| FR-25 | **ไม่มี TC** — โหมด GPU อยู่นอกขอบเขตของแผนนี้ |

### 3.2 BR → TC

| BR | TC | ค่าขอบที่ทดสอบ |
|---|---|---|
| BR-G1 | TC-G1-1 · TC-G1-2 · TC-G1-3 | 30 · 31 · 0 |
| BR-G2 | TC-G2-1 · TC-G2-2 · TC-G2-3 | 5×1024×1024 · +1 ไบต์ · ผิดชนิด (ไม่มีจุด −1 ไบต์) |
| BR-G3 | TC-G3-1 · TC-G3-2 | 5 · 6 (ไม่มีจุด 1) |
| BR-G4 | TC-G4-1 | ด่วนติดกัน 4 → ปกติ · ด่วนทั้งหมดก่อนปกติรายการที่ 3 · หมดปกติ/ไม่มีปกติรอ (ทางอ้อม) |
| BR-G5 | TC-G5-1 | ล้มเหลว 2 แล้วสำเร็จ · ล้มเหลว 3 → `ERROR` · `attempts` = 3 |
| BR-G6 | TC-G6-1 | 200 · 201 (+ ด่วนไม่นับ) (ไม่มีจุด 199) |
| BR-G7 | TC-PRI-1 · TC-PRI-2 | INVALID > ALERT > WARN > OK |
| BR-G8 | TC-G8-1 | 9 · 10 · 11 |
| BR-G9 | TC-G9-1 · TC-G9-2 · TC-G10-2 | ตัวหาร 0 → NA · ปัดครึ่งขึ้น 6.25 → 6.3 · ใช้สถานะหลังแก้ · ไม่นับ INVALID |
| BR-G10 | TC-G9-1 · TC-G10-1 · TC-G10-2 | 80.0 ไม่แดง · 79.9 แดง · 81.8 ไม่แดง (ไม่ใช่ 80.1) |
| BR-G11 | TC-G11-1 | หัวคอลัมน์ + ตัวเลขตรง |
| BR-G12 | TC-G12-1 · TC-AUTH-1 | 3 บทบาท |
| BR-R1 | TC-R1-1 · TC-R1-2 · TC-R1-3 · TC-R1-4 | D 0 · 1 · 2 เกิน · 2 ขาด |
| BR-R2 | TC-R2-1 · TC-R2-2 · TC-R2-3 | 999,999 · 1,000,000 · 1,000,001 |
| BR-R3 | TC-R3-1 · TC-R3-2 · TC-R3-3 | M 0 · 1 · 2 |
| BR-R4 | TC-R4-1 · TC-R4-2 · TC-R4-3 | `null` · 1 · 2 (ไม่มี 0 และติดลบ) |
| BR-CV | TC-R1-1 · TC-MOCK-1 และทุก TC ที่ผ่านรูป `$ N,NN` | เฉพาะรูปแบบที่ mock ให้ (ไม่มีช่องว่างหลักพัน) |

### 3.3 NFR และ US

| NFR | การตรวจ |
|---|---|
| NFR-01 · 02 · 03 · 04 · 05 · 06 · 13 | นอกขอบเขตของแผนนี้ (ต้องวัดบน GPU ระยะ M/C ยังไม่ได้ทำ) |
| NFR-07 | ไม่มี TC · ตรวจทางอ้อม |
| NFR-08 | TC-G1-1 (รอสูงสุด 90 วินาที) |
| NFR-09 | TC-FAIL-1 (โหมดจำลองเท่านั้น) |
| NFR-10 | TC-AUTH-1 · TC-G12-1 (การตรวจ 401 ของ NGINX · การไม่ส่งภาพออกนอกเครื่อง · การเบลอหลักฐาน ยังไม่มี TC) |
| NFR-11 | ไม่มี TC (ไม่ได้จำลอง timeout 60 วินาที) |
| NFR-12 | TC-R1-2…4 · TC-G8-1 · TC-G9-1 · TC-G10-1/2 |
| NFR-14 | TC-LB-1 |
| NFR-15 | ไม่มี TC เฉพาะ (TC-G10-1 seed 134 รายการแต่ไม่ตรวจจำนวนแถว) |

US ที่เป็น Must ทุกเรื่องมี TC ≥ 1 ยกเว้น US-20 (คุณภาพโมเดล) · US-21 (ความเร็ว: ตรวจเฉพาะส่วนชุด 30 ใบ TC-G1-1) · US-22 (API key · ความเป็นส่วนตัว: ไม่มี TC) · US-23 (GPU: ตรวจเฉพาะ Failover โหมดจำลอง) ซึ่งตรวจนอกแผนนี้ · US-19 (ภาพต้นฉบับ) และ US-25 (`conf_pct`) ไม่มี TC

## 4. Test Case ขั้นต่ำของไฟล์โจทย์ (ข้อ 9)

| ต้องมี | อยู่ใน |
|---|---|
| TC-R1-1…4 · TC-R2-1…3 · TC-R3-1…3 · TC-R4-1…3 · TC-PRI-1 · TC-PRI-2 · TC-MOCK-1 | ครบ 16 ข้อใน §2.1 |

รวม **38 ข้อ** (16 + 22) มากกว่าขั้นต่ำ 30 ข้อของระยะ D2

## 5. ช่องว่างที่รู้ (บันทึกอย่างตรงไปตรงมา)

| เรื่อง | รายละเอียด |
|---|---|
| ค่าขอบที่ไม่ได้ทดสอบ | G2 (5 MB − 1) · G3 (ด่วน 1) · G6 (P + n = 199 · `Retry-After` > 60) · G10 (80.1 — ชุดทดสอบใช้ 81.8) · G4 (ด่วนติดกัน 3) |
| R4 `gross_c` ≤ 0 | mock ให้ `g0` = `null` เท่านั้น จึงยังไม่มีข้อมูลทดสอบ `gross_c` = 0 หรือติดลบ (โค้ดคิดเป็น `INVALID` ตามกติกา แต่ไม่ได้พิสูจน์ผ่าน TC) |
| R1 เมื่อ `net`/`vat` เป็น `null` | mock ให้ `net`/`vat` เป็น `null` ไม่ได้ จึงไม่ได้พิสูจน์ว่า "ไม่คิด D" |
| R3 ช่องที่ขาด | mock เลือกช่องที่เป็น `null` ตามลำดับ M ช่องแรกเท่านั้น ไม่ได้ทดสอบช่องอื่นเดี่ยวๆ |
| การแปลงยอดเงิน (BR-CV) | ทดสอบเฉพาะรูป `$ N,NN` ของ mock · ไม่ได้ทดสอบช่องว่างคั่นหลักพัน `"$ 8 825,67"` · ข้อความผิดรูป · `raw.text` ที่ไม่ใช่ JSON · รั้วโค้ด |
| `conf_pct` | ไม่มี TC ยืนยันค่า (mock ให้ 90 เสมอ) |
| `/api/health` | ไม่มี TC เฉพาะ · ไม่ได้จับเวลา 600 วินาที |
| 60 วินาทีของชุด 30 ใบ | TC-G1-1 รอได้ถึง 90 วินาที ผ่านถ้าครบภายในนั้น ไม่ได้ assert ที่ 60 |
| API key | ยังไม่ทดสอบ 401 เมื่อ key ผิด |
| Timeout 60 วินาที | ไม่ได้จำลอง |
| ประวัติการแก้ผล | ตรวจ `data-original-status` เท่านั้น ไม่ได้อ่านตาราง `overrides` (ผู้แก้ เวลา เหตุผล) |
| ภาพย่อ / `/api/items/:id/image` | ไม่มี TC (รวมการกั้นแผนกอื่น) |
| สิทธิ์ `/telemetry` ของ `reviewer1` | โค้ดปัจจุบันอนุญาต (ไม่มี TC ยืนยันหรือห้าม) — เทียบกับ G12 และคำของคุณต้น |
| โหมด GPU | ไม่ครอบคลุม (acc_all · ttft · speed · error · Failover บน GPU · streaming) |

## 5.1 การทดสอบเชิงสำรวจและตรวจไขว้

- Charter และการสำรวจ: [CHARTERS.md](CHARTERS.md) · [EXPLORATION.md](EXPLORATION.md) (สำรวจครบ 5 charter · พบ 13 ประเด็น)
- ตรวจไขว้แผน: [PLAN-REVIEW.md](PLAN-REVIEW.md) (ยังไม่ได้ตรวจ)

## 6. Exit Criteria (เป็นตัวเลข)

| # | เกณฑ์ | เป้า | สถานะปัจจุบัน |
|---|---|---|---|
| EX-1 | Test Case ที่ผ่านในโหมดปกติ (`BUG_MODE=0`) | 38 ÷ 38 = **100%** | 38 ผ่าน (ดู [TEST-REPORT.md](TEST-REPORT.md)) |
| EX-2 | บั๊กที่ใส่ไว้ถูกจับได้เมื่อ `BUG_MODE=1` | **3 ÷ 3** กติกา (TC-R1-3 · TC-R1-4 · TC-R2-2 · TC-G3-2 ล้ม) และไม่มี TC อื่นล้ม (34 ผ่าน) | 3 ÷ 3 (ดู [BUG-HUNT.md](BUG-HUNT.md)) |
| EX-3 | ทุก BR มี TC ≥ 1 | **17 ÷ 17** BR (G1–G12 · R1–R4 · BR-CV) | 17 ÷ 17 (BR-CV เฉพาะรูป `$ N,NN`) |
| EX-4 | FR ที่ทดสอบได้ในโหมดจำลองมี TC ≥ 1 | 25 FR ลบ FR-25 (GPU) = **24 ÷ 24** | 23 ÷ 24 (ขาด FR-21 ตรวจทางอ้อม) |
| EX-5 | ค่าขอบของ R1–R4 ทดสอบครบทุกจุด | **13 ÷ 13** จุด (R1 4 · R2 3 · R3 3 · R4 3) | 13 ÷ 13 |
| EX-6 | กติกาตัวเลข (G1 G2 G3 G4 G5 G6 G8 G9 G10 R1–R4 = 13 ข้อ) ที่มีค่าขอบครบ 3 จุดใน TC | **13 ÷ 13** | 8 ÷ 13 (ขาด G2 · G3 · G4 · G6 · G10 อย่างน้อย 1 จุด ดูข้อ 5) |
| EX-7 | GIF ต่อ TC | 38 ไฟล์ใน `hw/evidence/gif/` | 38 ไฟล์ |
| EX-8 | เวลารันชุดทดสอบทั้งหมดในโหมดปกติ | ≤ 5 นาที | 1.2 นาที |
| EX-9 | Test Case ที่ล้มเพราะ "เว็บผิด" ที่ยังไม่แก้ | **0** | 0 |
| EX-10 | Charter ที่สำรวจแล้ว | ≥ 4 จาก 5 | **5 จาก 5** (ดู [EXPLORATION.md](EXPLORATION.md) · พบข้อบกพร่อง 13 ข้อ) |
| EX-11 | แผนผ่านการตรวจไขว้ | ข้อบกพร่องรุนแรงสูง 0 ข้อ | ยังไม่ได้ตรวจ |
| — | `acc_all` ≥ 80.0 และ ≥ Baseline + 5.0 · p95 `ttft_ms` ≤ 3,000 · p5 `speed_tps` ≥ 15.0 · error < 1% | นอกขอบเขตของแผนนี้ (ระยะ M/C) | ยังไม่ได้ทำ |

เงื่อนไข "พร้อมส่งมอบ" ของส่วนเว็บโหมดจำลอง: EX-1 ถึง EX-5 · EX-7 ถึง EX-10 ครบ · EX-6 · EX-11 ยังไม่ครบ จึงยังไม่ถือว่าระยะ D ปิดสมบูรณ์
