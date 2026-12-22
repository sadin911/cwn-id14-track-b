# Requirements · InvoiceFlow (แทร็ก B ข้อ 3)

อ้างอิง: [USER-STORIES.md](USER-STORIES.md) · โจทย์ `05_Final_Homework/problems/03_invoiceflow.md` · โจทย์กลาง `05_Final_Homework/README.md`
เลขผู้สอบ 14 · แทร็ก B · ยอดเงินเป็นจำนวนเต็มเซนต์ทุกจุด · ร้อยละเทียบด้วยจำนวนเต็ม (อัตราปกติเก็บเป็นค่า ×10 เช่น 80.0 → 800)

## 1. Functional Requirements (FR)

| รหัส | ข้อกำหนด | ที่มา (US) |
|---|---|---|
| FR-01 | เข้าสู่ระบบด้วยชื่อผู้ใช้/รหัสผ่าน (`/login`) 4 บัญชี: `staff1`(U1) · `staff2`(U2) · `reviewer1` · `admin1` · รหัสผิดแสดง `login-error` · ออกจากระบบได้ · หน้าแรกพาไปตามบทบาท | US-01 |
| FR-02 | หน้า `/submit` เลือกหลายไฟล์ (`submit-files`) · ติ๊ก `submit-urgent` ได้ทั้งชุด · ปุ่ม `submit-send` · แสดงข้อผิดพลาดใน `submit-error` และข้อความสำเร็จใน `submit-ok` | US-02 · US-04 |
| FR-03 | ตรวจขนาดชุด (G1: 1–30) และชุดด่วน (G3: ≤ 5) ก่อนบันทึก · ปฏิเสธทั้งชุด (HTTP 400) ไม่บันทึกรายการใดเลย | US-02 · US-04 |
| FR-04 | ตรวจชนิดไฟล์จาก magic bytes (JPEG `FF D8 FF` · PNG 8 ไบต์ signature) และขนาด ≤ 5×1024×1024 ไบต์ (G2) · ผิดข้อใด ปฏิเสธทั้งชุด ข้อความระบุชื่อไฟล์ | US-03 |
| FR-05 | บันทึก 1 แถวต่อ 1 ภาพในตาราง `items` สถานะ `QUEUED` (Outbox) พร้อม `unit` ของผู้ส่ง · ธง `urgent` | US-02 · US-04 |
| FR-06 | Dispatcher หยิบรายการด้วย `FOR UPDATE SKIP LOCKED` ตามลำดับ 4 : 1 (G4) · ตั้ง `PROCESSING` · `attempts` + 1 · กำหนด `seq` ครั้งแรกที่ถูกหยิบ | US-15 |
| FR-07 | ส่ง HTTP `POST /predict` ไป `AI_BASE_URL` ทีละภาพ พร้อม `Authorization: Bearer <AI_API_KEY>` · `X-Filename` · `X-Attempt` · อ่าน `X-Upstream` และ `X-Request-Id` จากคำตอบแล้วบันทึกตามที่ได้รับ | US-18 · US-21 · US-22 |
| FR-08 | ลองซ้ำรวมไม่เกิน 3 ครั้ง (G5) เมื่อ HTTP ไม่ใช่ 200 · เกิน 60 วินาที · แปลงคำตอบของโมเดลไม่ได้ · ครบ 3 ครั้งเป็น `ERROR` | US-17 |
| FR-09 | แปลง `raw` → `answer {invoice_no, invoice_date, seller, client, net_c, vat_c, gross_c, conf_pct}`: `raw.text` ต้องเป็น JSON 1 ก้อน (ตัดรั้วโค้ด ```` ``` ```` ได้) · ข้อความตัดช่องว่างหัวท้าย ว่าง = `null` · ยอดเงินแปลงเป็นเซนต์ด้วย `toCents` · `conf_pct` = ⌊exp(Σ `logprob`) × 100⌋ จำกัด 0–100 | US-05 · US-07 · US-18 · US-25 |
| FR-10 | คิดสถานะ `OK`/`WARN`/`ALERT`/`INVALID` ที่เว็บด้วย R1–R4 และ G7 (โค้ดชุดเดียวกันทั้งโหมดจำลองและ GPU) | US-05 ถึง US-09 |
| FR-11 | หน้า `/results` แสดงทุกรายการที่มีสิทธิ์เห็นในหน้าเดียว ไม่แบ่งหน้า รายการใหม่อยู่บน · มีภาพย่อของใบ · แต่ละ `result-row` มี `data-item` `data-unit` `data-urgent` `data-status` `data-original-status` `data-seq` `data-attempts` `data-upstream` `data-request-id` | US-04 · US-10 · US-15 · US-19 |
| FR-12 | ผู้ตรวจทานแก้สถานะได้ (`override-open` → `override-status` · `override-reason` · `override-submit`) · เหตุผลหลังตัดช่องว่างหัวท้าย ≥ 10 ตัวอักษร (นับ Unicode code point) · ข้อผิดพลาดใน `override-error` · แก้ได้เมื่อรายการพ้น `QUEUED`/`PROCESSING` แล้วเท่านั้น (409) | US-10 |
| FR-13 | เก็บประวัติการแก้ในตาราง `overrides` (สถานะเดิม · สถานะใหม่ · เหตุผล · ผู้แก้ · เวลา) และคง `data-original-status` เป็นสถานะที่ระบบตัดสินเอง | US-10 |
| FR-14 | หน้า `/report` (วันตั้งต้น = วันนี้ Asia/Bangkok · `report-date`) แสดง `report-row` 1 แถวต่อแผนก มี `data-ok-rate` `data-alert` `data-total` `data-n-ok` `data-n-warn` `data-n-alert` `data-n-invalid` `data-n-error` | US-12 · US-13 |
| FR-15 | ปุ่ม `report-export-csv` ดาวน์โหลด CSV คอลัมน์ `date,unit,total,ok,warn,alert,invalid,error,ok_rate` | US-14 |
| FR-16 | หน้า `/telemetry` แสดง `telemetry-pending` และ `upstream-row` (`data-upstream` · `data-state` `up`/`down` · `data-count`) | US-24 · US-16 · US-23 |
| FR-17 | ปฏิเสธชุดปกติเมื่อ P + n > 200 ด้วย HTTP 429 + `Retry-After` (G6) · ชุดด่วนไม่ถูกนับและไม่ถูกปฏิเสธ | US-16 |
| FR-18 | ควบคุมสิทธิ์ตามบทบาท (G12): ผู้ส่งงานเห็นเฉพาะแผนกตนเอง (รวมภาพ `/api/items/:id/image`) · ผู้ตรวจทานเห็นทุกแผนก · ผู้ดูแลระบบเข้าได้เฉพาะ `/telemetry` · ไม่มีสิทธิ์ → พากลับ `/login` (หน้า) หรือ 401/403 (API) | US-11 · US-19 |
| FR-19 | `build-stamp` ท้ายทุกหน้า: `STUDENT_TAG` · `AI_MODE` · commit สั้น · เวลา UTC ของเซิร์ฟเวอร์ (โหมด GPU เพิ่ม instance id) | ข้อกำหนดโจทย์กลาง |
| FR-20 | API สำหรับทดสอบ (เปิดเมื่อ `ENABLE_TEST_API=1` และมี `X-Test-Key`): `POST /api/test/reset` · `POST /api/test/dispatcher` | ข้อกำหนดโจทย์กลาง |
| FR-21 | `GET /api/health` ตอบ 200 `{"status":"ok"}` | ข้อกำหนดโจทย์กลาง |
| FR-22 | โหมดจำลอง: `mock-ai-0/1` ตอบจากชื่อไฟล์ `n<net_c>_v<vat_c>_g<gross_c>_m<M>` (ไม่ตรง = `n10000_v700_g10700_m0`) · `g0` = `gross` เป็น `null` · `poison` → HTTP 500 เสมอ · `fail2` → 500 ใน 2 ครั้งแรก | US-17 · US-18 |
| FR-23 | NGINX โหมดจำลอง `least_conn` + `zone` + Passive Failover + `proxy_buffering off` + ตรวจ API key + `log_format hw` + header `X-Request-Id` / `X-Upstream` | US-22 · US-23 |
| FR-24 | โหมด `BUG_MODE=1` ทำให้กติกาผิด 3 ข้อ (R1 · R2 · G3) ที่ค่าขอบ เพื่อใช้ทดสอบชุดทดสอบ (ดู [BUGS-SECRET.md](BUGS-SECRET.md)) | ข้อกำหนดโจทย์กลาง (A4/D5) |
| FR-25 | โหมด GPU (`AI_MODE=gpu`): อ่าน `AI_BASE_URL` · `AI_API_KEY` จาก `.env` · ไม่สร้างบัญชีถ้าไม่ตั้ง `SEED_PASSWORD` · `build-stamp` แสดง instance id | US-22 · US-23 (ตรวจด้วย TC-GPU-1) |

## 2. Business Rules (BR) พร้อมค่าขอบ

### 2.1 กติกากลาง G1–G12

| รหัส | กติกา | ค่าขอบ 3 จุด | ที่มา (US) |
|---|---|---|---|
| BR-G1 | ชุดละ 1–30 รายการ | 30 → รับ · 31 → ปฏิเสธทั้งชุด · 0 → ปฏิเสธ | US-02 |
| BR-G2 | ภาพ JPG/PNG ไม่เกิน 5 MB (5×1024×1024 ไบต์) · มีรายการผิดปฏิเสธทั้งชุด (ข้อ "ข้อความ 1–500 ตัวอักษร" ของโจทย์กลางไม่ใช้กับข้อนี้ เพราะรับเฉพาะภาพ) | 5×1024×1024 → รับ · +1 ไบต์ → ปฏิเสธ · −1 ไบต์ → รับ (จุดที่ 3 อนุมานจากกติกา) | US-03 |
| BR-G3 | ชุดด่วนติ๊กได้ทั้งชุด ไม่เกิน 5 รายการ | 5 → รับ · 6 → ปฏิเสธทั้งชุด · 1 → รับ (จุดที่ 3 อนุมาน) | US-04 |
| BR-G4 | ลำดับ 4 : 1 · วัดจาก `data-seq` | ด่วนติดกัน 3 → ถัดไปเป็นด่วนได้ · ด่วนติดกัน 4 → ถัดไปต้องเป็นปกติ · ไม่มีปกติรอ → ด่วนติดกันกี่รายการก็ได้ | US-15 |
| BR-G5 | ลองซ้ำรวม 3 ครั้ง · ครบ 3 ครั้งไม่สำเร็จ → `ERROR` ไม่มีครั้งที่ 4 | ล้มเหลว 2 ครั้งแล้วครั้งที่ 3 สำเร็จ → ได้ผลปกติ · ล้มเหลว 3 ครั้ง → `ERROR` · `data-attempts` ไม่เกิน 3 | US-17 |
| BR-G6 | P = จำนวนรายการปกติ `QUEUED` + `PROCESSING` ทั้งระบบ · รับเมื่อ P + n ≤ 200 · เกิน → 429 + `Retry-After` = max(60, ⌈(P + n − 200) ÷ 8⌉ × 60) วินาที · ชุดด่วนไม่นับ | P + n = 199 → รับ · 200 → รับ · 201 → 429 และ `Retry-After: 60` | US-16 |
| BR-G7 | ลำดับสถานะ `INVALID` > `ALERT` > `WARN` > `OK` | `n934579_v65421_g1000000_m2` (R2 + R3) → `ALERT` · `n10000_v700_g0_m2` → `INVALID` · ไม่เข้ากติกาใด → `OK` | US-09 |
| BR-G8 | แก้ผลได้เฉพาะผู้ตรวจทาน · เหตุผล ≥ 10 ตัวอักษร (หลังตัดช่องว่างหัวท้าย) · เก็บสถานะเดิม ผู้แก้ และเวลา | 9 ตัวอักษร → ปฏิเสธ · 10 → รับ · 11 → รับ | US-10 |
| BR-G9 | อัตราปกติ = `OK ÷ (OK + WARN + ALERT) × 100` ปัดครึ่งขึ้น 1 ตำแหน่ง · ใช้สถานะหลังแก้ · ไม่นับ `INVALID`/`ERROR` · ตัวหาร 0 → `NA` · วันที่ตามเวลา Asia/Bangkok | ตัวหาร 0 → `NA` · 1 ÷ 16 = 6.25 → `6.3` (ปัดครึ่งขึ้น) · 9 ÷ 10 → `90.0` | US-12 |
| BR-G10 | อัตราปกติ **ต่ำกว่า** 80.0 → แดง (เกณฑ์ของข้อนี้) | 79.9 → แดง · 80.0 → ไม่แดง · 80.1 → ไม่แดง (ตามโจทย์กลาง "ต่ำกว่าเกณฑ์ 0.1 · เท่ากับ · สูงกว่า 0.1") | US-13 |
| BR-G11 | CSV คอลัมน์ `date,unit,total,ok,warn,alert,invalid,error,ok_rate` | — (ไม่มีตัวเลขค่าขอบ) | US-14 |
| BR-G12 | ผู้ส่งงาน: ส่งและดูผลของแผนกตนเอง · ผู้ตรวจทาน: ดูทุกแผนก แก้ผล ดูรายงาน · ผู้ดูแลระบบ: ดูหน้า `/telemetry` อย่างเดียว | — (ไม่มีตัวเลขค่าขอบ) | US-11 · US-24 |

### 2.2 กติกาเฉพาะโจทย์ R1–R4 และการแปลงยอดเงิน

D = |`net_c` + `vat_c` − `gross_c`| (คิดเฉพาะเมื่อทั้ง 3 ค่าไม่เป็น `null`) · M = จำนวนช่อง `null` ใน `invoice_no` · `invoice_date` · `seller` · `client`

| รหัส | เงื่อนไข | สถานะ | ค่าขอบ 3 จุด (ตามตาราง "ค่าขอบ" ของไฟล์โจทย์ ชื่อไฟล์ mock) | ที่มา (US) |
|---|---|---|---|---|
| BR-R1 | `net_c` `vat_c` `gross_c` ไม่เป็น `null` และ D > 1 | `ALERT` | เส้น D = 1: D 0 `n10000_v700_g10700_m0` → `OK` · D 1 `n10000_v700_g10701_m0` → `OK` · D 2 `n10000_v700_g10702_m0` → `ALERT` · (เพิ่ม) D 2 ด้านขาด `n10000_v700_g10698_m0` → `ALERT` | US-05 |
| BR-R2 | `gross_c` ≥ 1,000,000 | อย่างน้อย `WARN` | เส้น 1,000,000: `n934579_v65420_g999999_m0` → `OK` · `n934579_v65421_g1000000_m0` → `WARN` · `n934579_v65422_g1000001_m0` → `WARN` | US-06 |
| BR-R3 | M = 1 → อย่างน้อย `WARN` · M ≥ 2 → `ALERT` | `WARN`/`ALERT` | เส้น M = 1: `n10000_v700_g10700_m0` → `OK` · `..._m1` → `WARN` · `..._m2` → `ALERT` | US-07 |
| BR-R4 | `gross_c` เป็น `null` หรือ `gross_c` ≤ 0 | `INVALID` | เส้น `gross_c` = 1: `n0_v0_g0_m0` (`null`) → `INVALID` · `n1_v0_g1_m0` → `OK` · `n2_v0_g2_m0` → `OK` | US-08 |
| BR-CV | แปลงยอดเงินเป็นเซนต์: ตัด `$` และช่องว่างทุกตัว → `,` เป็นจุดทศนิยม → ×100 ปัดจำนวนเต็ม · แปลงไม่ได้ = `null` | — | `"$ 192,81"` → 19281 · `"$ 8 825,67"` → 882567 · `null` หรือข้อความที่ไม่ใช่ตัวเลข → `null` | US-18 |

ไม่เข้ากติกาใด → `OK` · เมื่อชนกันใช้ BR-G7 · หมายเหตุ: mock ให้ `gross_c` = 0 ไม่ได้ (`g0` หมายถึง `null`) จึงยังไม่มีข้อมูลทดสอบของ `gross_c` = 0 และค่าติดลบ (ดูช่องว่างใน [TEST-PLAN §5](../test/TEST-PLAN.md))

## 3. Non-Functional Requirements (NFR)

| รหัส | หมวด | ข้อกำหนด (ตัวเลข) | วิธีตรวจ / ขอบเขต | ที่มา (US) |
|---|---|---|---|---|
| NFR-01 | คุณภาพโมเดล | `acc_all` ของโมเดลที่เทรนบนชุดวัดผลลับ **26 ใบ** ≥ **80.0** (ถูกครบ 3 ช่อง `invoice_no` · `invoice_date` · `gross_c` อย่างน้อย 21 ใบ = 80.8%) | วัดบน GPU แล้ว: validation 50 ใบได้ 96.0 · ค่าบนชุดลับรอผู้สอนแจ้ง | US-20 |
| NFR-02 | คุณภาพเทียบ Baseline | `acc_all` ของโมเดลที่เทรน − ของ Baseline (โมเดลตั้งต้นเดียวกันไม่ใส่ adapter) ≥ **5.0** จุดร้อยละ · เทรนช่วง `train` ≤ 60 นาที | วัดบน GPU แล้ว: ดีกว่า Baseline 0.0 จุด (**ไม่ผ่าน**) · ช่วง `train` 40.1 นาที | US-20 |
| NFR-03 | ความเร็วเริ่มตอบ | p95 ของ `ttft_ms` ≤ **3,000 ms** (nearest-rank บนคำขอที่สำเร็จ · ผ่าน NGINX 127.0.0.1:8080) | วัดบน GPU แล้ว: c3 ที่ 128 ผู้ใช้ 1,121 ms | US-21 |
| NFR-04 | ความเร็วทยอยตอบ | p5 ของ `speed_tps` ≥ **15.0** token/วินาที โดย `speed_tps` = (`completion_tokens` − 1) ÷ max(`t_end` − `t_first`, 0.001) | วัดบน GPU แล้ว: c3 ที่ 128 ผู้ใช้ 23.971 | US-21 |
| NFR-05 | อัตราล้มเหลว | error rate < **1%** ต่อขั้นโหลด (HTTP ไม่ใช่ 200 · timeout · สตรีมขาดก่อน `[DONE]` · `completion_tokens` < 2) | วัดบน GPU แล้ว: c3 ที่ 128 ผู้ใช้ 0% | US-21 |
| NFR-06 | เงื่อนไขการวัดคงที่ | `max_tokens` = **256** · `temperature` = 0 · `stream: true` ตอนวัด Serving · system prompt · `image_size` ชุดเดียวกันทั้งเทรน วัดคุณภาพ และ Serving · Baseline ใช้ค่าเดียวกันผ่าน vLLM + NGINX | ใช้ตามนี้ในการรันจริง ดู `results/train/prompt.md` และ `results/train/COMPARE.md` | US-20 · US-21 |
| NFR-07 | การเปิดระบบ | หลัง `docker compose up -d --build` `GET /api/health` ตอบ 200 `{"status":"ok"}` ภายใน **600 วินาที** โดยไม่แก้ไฟล์ใด | ตรวจทางอ้อม (ชุดทดสอบรันได้หลังเปิดระบบ) · ไม่ได้จับเวลา | FR-21 |
| NFR-08 | ปริมาณงาน | ชุด **30** รายการได้สถานะสุดท้ายครบภายใน **60 วินาที** (โหมดจำลอง · `MOCK_DELAY_MS=200` · Dispatcher 8 worker) | TC-G1-1 (รอด้วย timeout 90 วินาที ไม่ได้ยืนยัน 60 วินาทีเป๊ะ) | US-02 · US-21 |
| NFR-09 | ความทนทาน / Failover | โหมดจำลอง: หยุด `mock-ai-1` 10 วินาที แล้วส่ง 20 รายการ ได้ `ERROR` = **0** · โหมด GPU: error ช่วง [40, 90) วินาทีของการทดสอบ Failover = **0** (หยุดกลุ่ม GPU 1 ที่วินาที 30 ± 2) | TC-FAIL-1 (จำลอง) · โหมด GPU error ช่วง [40, 90) = 0 (ผ่าน) | US-23 |
| NFR-10 | ความปลอดภัยและความเป็นส่วนตัว | ทุกคำขอ `/predict` ต้องมี API key (`Authorization: Bearer`) ไม่ตรง → 401 · key อยู่ใน `.env` ไม่ commit ไม่ฝังโค้ด · ชุดวัดผลลับ **อ่านบนเครื่องเช่าเท่านั้น ห้ามส่ง OCR/บริการภายนอก** · ภาพหน้าจอ/วิดีโอหลักฐานเบลอ key อีเมล ยอดเงิน · รหัสผ่านเก็บแบบ scrypt + salt · cookie เซสชันลงนาม HMAC-SHA256 · API ทดสอบใช้ได้เมื่อ `ENABLE_TEST_API=1` และมี `X-Test-Key` | ตรวจจากโค้ด/กระบวนการ · TC-AUTH-1 · TC-G12-1 · TC-GPU-1 (401 ของ NGINX) | US-01 · US-11 · US-22 |
| NFR-11 | Timeout | คำขอไป NGINX รอไม่เกิน **60 วินาที** (`AbortSignal.timeout(60000)`) เกินนับเป็นล้มเหลวตาม G5 | ตรวจจากโค้ด (ไม่มี TC จำลอง timeout) | US-17 |
| NFR-12 | ความถูกต้องของตัวเลข | ยอดเงินเป็นจำนวนเต็มเซนต์ · D คำนวณด้วยจำนวนเต็ม · อัตราปกติเทียบด้วยค่า ×10 (`floor((ok×2000 + d) ÷ (2d))`) · นับตัวอักษรแบบ Unicode code point หลังตัดช่องว่างหัวท้าย · ปัดครึ่งขึ้น | TC-R1-* · TC-G8-1 · TC-G9/G10 | US-05 · US-10 · US-12 · US-13 · US-18 |
| NFR-13 | ทรัพยากร GPU | เช่า **1 เครื่อง GPU รุ่นเดียวกัน 2 ใบ** VRAM ใบละ ≥ **24 GB** · เช่าต่อเนื่อง 1 ครั้ง ตั้งแต่ฝึกจนวัด Serving จบ · เทรนช่วง `train` ≤ **60 นาที** · เก็บผลแล้วลบเครื่อง | ทำแล้ว: instance `67166693` 2× RTX 3090 · ช่วง `train` 40.1 นาที · ลบเครื่องแล้ว (`results/cost.md`) | US-23 |
| NFR-14 | ตรวจสอบย้อนหลัง | ทุกรายการเก็บ `request_id` และ `upstream` จาก header ของ NGINX · ล็อกที่ `hw/app/logs/nginx_access.log` รูปแบบ `$request_id\|$msec\|$upstream_addr\|$upstream_response_time\|$request_time\|$status\|$request_method\|$uri\|<tag>` | TC-LB-1 อ่านล็อกจริง | US-23 · US-24 |
| NFR-15 | ความจุหน้าแสดงผล | `/results` แสดง ≥ **300** แถวในหน้าเดียว ไม่แบ่งหน้า (โค้ดจำกัดที่ 1,000 แถว) | TC-G6-1 ทำคิว 200 รายการ แต่ไม่ได้ตรวจจำนวนแถวที่แสดง · TC-G10-1 seed 134 รายการ | US-02 |

หมายเหตุ: NFR-01 ถึง NFR-06 และ NFR-13 วัดหรือดำเนินการบน GPU จริงแล้ว รายละเอียดอยู่ใน `results/serving/SERVING.md` · `results/train/COMPARE.md` · `results/cost.md`

## 4. ตาราง User Story → Requirement

| US | FR | BR | NFR |
|---|---|---|---|
| US-01 เข้าสู่ระบบ | FR-01 · FR-18 · FR-19 | BR-G12 | NFR-10 |
| US-02 ส่งชุด 1–30 | FR-02 · FR-03 · FR-05 | BR-G1 | NFR-08 · NFR-15 |
| US-03 ชนิด/ขนาดไฟล์ | FR-04 | BR-G2 | — |
| US-04 งานด่วน ≤ 5 | FR-02 · FR-03 · FR-05 · FR-11 | BR-G3 | — |
| US-05 ยอดไม่ลงตัว R1 | FR-09 · FR-10 | BR-R1 · BR-CV | NFR-12 |
| US-06 ยอดสูง R2 | FR-10 | BR-R2 | NFR-12 |
| US-07 หัวใบไม่ครบ R3 | FR-09 · FR-10 | BR-R3 | — |
| US-08 ยอดรวมใช้ไม่ได้ R4 | FR-10 | BR-R4 | — |
| US-09 ลำดับสถานะ | FR-10 | BR-G7 | — |
| US-10 แก้ผล | FR-12 · FR-13 | BR-G8 | NFR-12 |
| US-11 สิทธิ์ | FR-18 | BR-G12 | NFR-10 |
| US-12 รายงานรายวัน | FR-14 | BR-G9 | NFR-12 |
| US-13 สีแดง | FR-14 | BR-G10 | NFR-12 |
| US-14 CSV | FR-15 | BR-G11 | — |
| US-15 ลำดับ 4 : 1 | FR-06 · FR-11 | BR-G4 | — |
| US-16 เพดาน 429 | FR-16 · FR-17 | BR-G6 | — |
| US-17 ลองซ้ำ 3 ครั้ง | FR-08 · FR-22 | BR-G5 | NFR-11 |
| US-18 อ่าน 7 ช่อง · แปลงเซนต์ | FR-07 · FR-09 · FR-22 | BR-CV | NFR-12 |
| US-19 ภาพต้นฉบับ | FR-11 · FR-18 | BR-G12 | — |
| US-20 คุณภาพ | FR-09 | — | NFR-01 · NFR-02 · NFR-06 |
| US-21 ความเร็ว | FR-07 | — | NFR-03 · NFR-04 · NFR-05 · NFR-06 · NFR-08 |
| US-22 ความเป็นส่วนตัว · API key | FR-07 · FR-23 · FR-25 | — | NFR-10 |
| US-23 2 GPU · Failover | FR-23 · FR-16 · FR-25 | — | NFR-09 · NFR-13 · NFR-14 |
| US-24 `/telemetry` | FR-16 | BR-G12 | NFR-14 |
| US-25 `conf_pct` | FR-09 | — | — |

ทุก US ที่เป็น Must มี Requirement ≥ 1 ข้อ · FR-19 ถึง FR-21 · FR-24 ไม่ได้มาจาก US โดยตรงแต่มาจากข้อกำหนดของโจทย์กลาง
