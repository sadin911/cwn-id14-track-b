# Test Report · InvoiceFlow (แทร็ก B ข้อ 3)

อ้างอิง: [TEST-PLAN.md](TEST-PLAN.md) · สคริปต์ `hw/test/e2e/rules.spec.js` · `hw/test/e2e/system.spec.js` · GIF ที่ `hw/evidence/gif/`

## 1. สรุปผล

| รายการ | ค่า |
|---|---|
| โหมดที่ทดสอบ | โหมดจำลอง (`AI_MODE=mock`) · `BUG_MODE=0` · `MOCK_DELAY_MS=200` |
| เครื่องมือ | Playwright (`@playwright/test`) · `workers=1` · `retries=0` |
| Test Case ทั้งหมด | 61 (`rules.spec.js` 17 · `system.spec.js` 33 · `hardening.spec.js` 6 · `gaps.spec.js` 5) |
| **ผ่าน / ไม่ผ่าน** | **61 / 0** (ผ่าน 100%) · รันบนเครื่องโฮสต์ |
| เวลารันรอบที่ผ่านครบ | 3.1 นาที (รวมวิดีโอทุกข้อ · เริ่ม 2026-12-22T04:59:12Z · ล็อกรายข้อ [`HOST-RUN.log`](../HOST-RUN.log)) |
| หลักฐาน | GIF 61 ไฟล์ `hw/evidence/gif/TC-*.gif` จากการรันรอบเดียวกับล็อก |
| ผลการรันกับ `BUG_MODE=1` | ดู [BUG-HUNT.md](BUG-HUNT.md) (ล้ม 4 ข้อ ผ่าน 57 · 3.3 นาที) |

หมายเหตุ: ไฟล์นี้ไม่มีเวลาต่อ Test Case เพราะบันทึกเฉพาะสรุปรวม

## 2. ผลรายข้อ

| # | TC | ทดสอบ / ผลที่คาดหวัง | ผล | GIF |
|---|---|---|---|---|
| 1 | TC-R1-1 | D=0 · `n10000_v700_g10700_m0` → OK | PASS | [evidence/gif/TC-R1-1.gif](../evidence/gif/TC-R1-1.gif) |
| 2 | TC-R1-2 | D=1 · `n10000_v700_g10701_m0` → OK | PASS | [evidence/gif/TC-R1-2.gif](../evidence/gif/TC-R1-2.gif) |
| 3 | TC-R1-3 | D=2 เกิน · `n10000_v700_g10702_m0` → ALERT | PASS | [evidence/gif/TC-R1-3.gif](../evidence/gif/TC-R1-3.gif) |
| 4 | TC-R1-4 | D=2 ขาด · `n10000_v700_g10698_m0` → ALERT | PASS | [evidence/gif/TC-R1-4.gif](../evidence/gif/TC-R1-4.gif) |
| 5 | TC-R2-1 | gross=999,999 · `n934579_v65420_g999999_m0` → OK | PASS | [evidence/gif/TC-R2-1.gif](../evidence/gif/TC-R2-1.gif) |
| 6 | TC-R2-2 | gross=1,000,000 พอดี · `n934579_v65421_g1000000_m0` → WARN | PASS | [evidence/gif/TC-R2-2.gif](../evidence/gif/TC-R2-2.gif) |
| 7 | TC-R2-3 | gross=1,000,001 · `n934579_v65422_g1000001_m0` → WARN | PASS | [evidence/gif/TC-R2-3.gif](../evidence/gif/TC-R2-3.gif) |
| 8 | TC-R3-1 | M=0 · `n10000_v700_g10700_m0` → OK | PASS | [evidence/gif/TC-R3-1.gif](../evidence/gif/TC-R3-1.gif) |
| 9 | TC-R3-2 | M=1 · `n10000_v700_g10700_m1` → WARN | PASS | [evidence/gif/TC-R3-2.gif](../evidence/gif/TC-R3-2.gif) |
| 10 | TC-R3-3 | M=2 · `n10000_v700_g10700_m2` → ALERT | PASS | [evidence/gif/TC-R3-3.gif](../evidence/gif/TC-R3-3.gif) |
| 11 | TC-R4-1 | gross=null · `n0_v0_g0_m0` → INVALID | PASS | [evidence/gif/TC-R4-1.gif](../evidence/gif/TC-R4-1.gif) |
| 12 | TC-R4-2 | gross=1 · `n1_v0_g1_m0` → OK | PASS | [evidence/gif/TC-R4-2.gif](../evidence/gif/TC-R4-2.gif) |
| 13 | TC-R4-3 | gross=2 · `n2_v0_g2_m0` → OK | PASS | [evidence/gif/TC-R4-3.gif](../evidence/gif/TC-R4-3.gif) |
| 14 | TC-PRI-1 | R2 + R3(M=2) (G7) · `n934579_v65421_g1000000_m2` → ALERT | PASS | [evidence/gif/TC-PRI-1.gif](../evidence/gif/TC-PRI-1.gif) |
| 15 | TC-PRI-2 | gross=null + M=2 (G7) · `n10000_v700_g0_m2` → INVALID | PASS | [evidence/gif/TC-PRI-2.gif](../evidence/gif/TC-PRI-2.gif) |
| 16 | TC-MOCK-1 | ชื่อไฟล์ไม่ตรงรูปแบบ · `scan` → OK | PASS | [evidence/gif/TC-MOCK-1.gif](../evidence/gif/TC-MOCK-1.gif) |
| 17 | TC-R4-4 | ระดับฟังก์ชัน · gross `$ 0,00` → INVALID · `$ -5,00` → INVALID · `$ 0,01` → OK | PASS | [evidence/gif/TC-R4-4.gif](../evidence/gif/TC-R4-4.gif) |
| 18 | TC-AUTH-1 | ล็อกอินได้ครบ 4 บัญชี ไปหน้าแรกของบทบาท · รหัสผิดเข้าไม่ได้ | PASS | [evidence/gif/TC-AUTH-1.gif](../evidence/gif/TC-AUTH-1.gif) |
| 19 | TC-AUTH-2 | build-stamp แสดง (tag · mode · commit · เวลา UTC) | PASS | [evidence/gif/TC-AUTH-2.gif](../evidence/gif/TC-AUTH-2.gif) |
| 20 | TC-HEALTH-1 | `GET /api/health` → 200 `{"status":"ok"}` โดยไม่ต้องล็อกอิน | PASS | [evidence/gif/TC-HEALTH-1.gif](../evidence/gif/TC-HEALTH-1.gif) |
| 21 | TC-G1-1 | ชุด 30 ใบรับได้ ได้ผลครบ | PASS | [evidence/gif/TC-G1-1.gif](../evidence/gif/TC-G1-1.gif) |
| 22 | TC-G1-2 | ชุด 31 ใบถูกปฏิเสธทั้งชุด ไม่มีรายการถูกบันทึก | PASS | [evidence/gif/TC-G1-2.gif](../evidence/gif/TC-G1-2.gif) |
| 23 | TC-G1-3 | ไม่เลือกรูปเลยส่งไม่ได้ | PASS | [evidence/gif/TC-G1-3.gif](../evidence/gif/TC-G1-3.gif) |
| 24 | TC-G2-1 | ไฟล์ขนาด 5×1024×1024 ไบต์พอดี รับได้ | PASS | [evidence/gif/TC-G2-1.gif](../evidence/gif/TC-G2-1.gif) |
| 25 | TC-G2-2 | ไฟล์เกิน 5 MB เพียง 1 ไบต์ ปฏิเสธ | PASS | [evidence/gif/TC-G2-2.gif](../evidence/gif/TC-G2-2.gif) |
| 26 | TC-G2-4 | ไฟล์ 5 MB − 1 ไบต์ (5,242,879) รับได้ | PASS | [evidence/gif/TC-G2-4.gif](../evidence/gif/TC-G2-4.gif) |
| 27 | TC-G2-3 | ไฟล์ผิดชนิดแม้ 1 ไฟล์ ปฏิเสธทั้งชุด | PASS | [evidence/gif/TC-G2-3.gif](../evidence/gif/TC-G2-3.gif) |
| 28 | TC-G3-1 | ชุดด่วน 5 ใบรับได้ data-urgent=true | PASS | [evidence/gif/TC-G3-1.gif](../evidence/gif/TC-G3-1.gif) |
| 29 | TC-G3-2 | ชุดด่วน 6 ใบปฏิเสธทั้งชุด | PASS | [evidence/gif/TC-G3-2.gif](../evidence/gif/TC-G3-2.gif) |
| 30 | TC-G3-3 | ชุดด่วน 1 ใบรับได้ data-urgent=true | PASS | [evidence/gif/TC-G3-3.gif](../evidence/gif/TC-G3-3.gif) |
| 31 | TC-G4-1 | ด่วนก่อนปกติแต่ไม่ติดกันเกิน 4 ขณะมีปกติรอ | PASS | [evidence/gif/TC-G4-1.gif](../evidence/gif/TC-G4-1.gif) |
| 32 | TC-G4-2 | ปกติ 3 + ด่วน 5 → ลำดับ `UUUUNUNN` (ด่วนติดกัน 3 → ด่วน · 4 → ปกติ) | PASS | [evidence/gif/TC-G4-2.gif](../evidence/gif/TC-G4-2.gif) |
| 33 | TC-G4-3 | ปกติ 1 + ด่วน 10 → ลำดับ `UUUUNUUUUUU` (ไม่มีปกติรอ ด่วนติดกันเกิน 4 ได้) | PASS | [evidence/gif/TC-G4-3.gif](../evidence/gif/TC-G4-3.gif) |
| 34 | TC-G5-1 | fail2 ได้ผลปกติที่ครั้งที่ 3 · poison ได้ ERROR ครั้งที่ 3 · รายการอื่นไม่กระทบ | PASS | [evidence/gif/TC-G5-1.gif](../evidence/gif/TC-G5-1.gif) |
| 35 | TC-G6-1 | คิวปกติ 200 รับ · รายการที่ 201 ได้ 429 + Retry-After 60 · ชุดด่วนยังรับ | PASS | [evidence/gif/TC-G6-1.gif](../evidence/gif/TC-G6-1.gif) |
| 36 | TC-G6-2 | P + n = 199 รับ · P = 199 ส่ง 10 → 429 + Retry-After 120 · telemetry-pending 199 | PASS | [evidence/gif/TC-G6-2.gif](../evidence/gif/TC-G6-2.gif) |
| 37 | TC-G8-1 | แก้ผล: เหตุผล 9 ตัวอักษรไม่ได้ · 10 และ 11 ได้ · สถานะเดิมยังอยู่ · ผู้ส่งแก้ไม่ได้ | PASS | [evidence/gif/TC-G8-1.gif](../evidence/gif/TC-G8-1.gif) |
| 38 | TC-G9-1 | อัตราปกติ 80.0 พอดี ไม่แดง · INVALID ไม่นับ · U2 ไม่มีงานแสดง NA | PASS | [evidence/gif/TC-G9-1.gif](../evidence/gif/TC-G9-1.gif) |
| 39 | TC-G10-1 | อัตราปกติ 79.9 (ต่ำกว่า 80.0) แดง | PASS | [evidence/gif/TC-G10-1.gif](../evidence/gif/TC-G10-1.gif) |
| 40 | TC-G10-2 | อัตราปกติ 81.8 (สูงกว่า 80.0) ไม่แดง · ปัดครึ่งขึ้น 1/16 → 6.3 | PASS | [evidence/gif/TC-G10-2.gif](../evidence/gif/TC-G10-2.gif) |
| 41 | TC-G10-3 | อัตราปกติ 80.1 (109 ÷ 136) ไม่แดง | PASS | [evidence/gif/TC-G10-3.gif](../evidence/gif/TC-G10-3.gif) |
| 42 | TC-G9-3 | 4 OK + 1 ALERT + 2 ERROR + 1 INVALID → 80.0 · n-error 2 · CSV `8,4,0,1,1,2,80.0` | PASS | [evidence/gif/TC-G9-3.gif](../evidence/gif/TC-G9-3.gif) |
| 43 | TC-G9-2 | อัตราปกติเปลี่ยนตามการแก้ผล (ใช้สถานะหลังแก้) 90.0 → 100.0 | PASS | [evidence/gif/TC-G9-2.gif](../evidence/gif/TC-G9-2.gif) |
| 44 | TC-G11-1 | ปุ่ม CSV: คอลัมน์ถูกต้องและตัวเลขตรงกับตารางรายงาน | PASS | [evidence/gif/TC-G11-1.gif](../evidence/gif/TC-G11-1.gif) |
| 45 | TC-G12-1 | สิทธิ์: staff2 ไม่เห็นของ U1 · admin1 ส่ง/แก้/ดูผลไม่ได้ · staff1 เปิด /telemetry ไม่ได้ · reviewer1 เห็นทั้งสองแผนก | PASS | [evidence/gif/TC-G12-1.gif](../evidence/gif/TC-G12-1.gif) |
| 46 | TC-G12-2 | reviewer1: /submit → /login · POST /api/batches 403 · /telemetry เปิดได้ (คงพฤติกรรม EXP-10) | PASS | [evidence/gif/TC-G12-2.gif](../evidence/gif/TC-G12-2.gif) |
| 47 | TC-G12-3 | staff: API report/csv/telemetry/override 403 · ภาพตัวเอง 200 · staff2 ดึงภาพ U1 ได้ 404 | PASS | [evidence/gif/TC-G12-3.gif](../evidence/gif/TC-G12-3.gif) |
| 48 | TC-G12-4 | admin1: /results /report → /login · API 403 · ไม่ล็อกอิน: หน้า → /login · API 8 เส้น → 401 | PASS | [evidence/gif/TC-G12-4.gif](../evidence/gif/TC-G12-4.gif) |
| 49 | TC-LB-1 | ส่ง 30 รายการ → upstream 2 แถว data-count>0 ทั้งคู่ และ nginx_access.log มี upstream 2 ที่อยู่ | PASS | [evidence/gif/TC-LB-1.gif](../evidence/gif/TC-LB-1.gif) |
| 50 | TC-FAIL-1 | หยุด mock-ai-1 → รอ 10 วินาที → ส่ง 20 รายการ ได้ผลสุดท้ายไม่ใช่ ERROR ครบ | PASS | [evidence/gif/TC-FAIL-1.gif](../evidence/gif/TC-FAIL-1.gif) |
| 51 | TC-FIX-1 | EXP-01 · รีสตาร์ต `web` ขณะมี `PROCESSING` → กลับเข้าคิวจนจบ · ครบ 3 ครั้งเป็น `ERROR` (ตรวจสถานะและ `attempts` รายแถว) | PASS | [evidence/gif/TC-FIX-1.gif](../evidence/gif/TC-FIX-1.gif) |
| 52 | TC-FIX-2 | EXP-02 · คุกกี้ของเซสชันจริงที่ลงนามด้วย secret เก่าในซอร์ส → 401 | PASS | [evidence/gif/TC-FIX-2.gif](../evidence/gif/TC-FIX-2.gif) |
| 53 | TC-FIX-3 | EXP-03 · อายุคุกกี้ 8 ชม. · ออกจากระบบแล้วคุกกี้เดิม → 401 · เซสชันหมดอายุใน DB → 401 · เบราว์เซอร์ที่ 2 ไม่หลุด | PASS | [evidence/gif/TC-FIX-3.gif](../evidence/gif/TC-FIX-3.gif) |
| 54 | TC-FIX-4 | EXP-04 · upstream ล้มทั้งคู่ `/telemetry` ไม่มีแถว `ai` | PASS | [evidence/gif/TC-FIX-4.gif](../evidence/gif/TC-FIX-4.gif) |
| 55 | TC-FIX-5 | EXP-05 · id ผิดรูป 400 · ไม่มีอยู่ 404 (override · image) | PASS | [evidence/gif/TC-FIX-5.gif](../evidence/gif/TC-FIX-5.gif) |
| 56 | TC-FIX-6 | EXP-06 · วันที่ไม่มีจริง 400 (JSON · CSV) | PASS | [evidence/gif/TC-FIX-6.gif](../evidence/gif/TC-FIX-6.gif) |
| 57 | TC-GAP-1 | Test API ไม่มีหรือผิด `X-Test-Key` → 403 | PASS | [evidence/gif/TC-GAP-1.gif](../evidence/gif/TC-GAP-1.gif) |
| 58 | TC-GAP-2 | ไฟล์ `.jpg` ที่เนื้อหาเป็น PDF ถูกปฏิเสธทั้งชุด | PASS | [evidence/gif/TC-GAP-2.gif](../evidence/gif/TC-GAP-2.gif) |
| 59 | TC-GAP-3 | แก้ผลขณะ `QUEUED` → 409 · เสร็จแล้วแก้ได้ | PASS | [evidence/gif/TC-GAP-3.gif](../evidence/gif/TC-GAP-3.gif) |
| 60 | TC-GAP-4 | เลือก `report-date` วันอื่น → 0 รายการ · `NA` | PASS | [evidence/gif/TC-GAP-4.gif](../evidence/gif/TC-GAP-4.gif) |
| 61 | TC-GAP-5 | ประวัติการแก้ผ่าน API · รายการ `fail2` สำเร็จครั้งที่ 3 | PASS | [evidence/gif/TC-GAP-5.gif](../evidence/gif/TC-GAP-5.gif) |

### 2.1 Test Case โหมด GPU (รันนอกชุด Playwright · ไม่นับรวมใน 61 ข้อ)

| TC | ส่วน | ผลที่ได้ | ผล | หลักฐาน |
|---|---|---|---|---|
| TC-GPU-1 | (ก) บนเครื่องเช่า `67166693` · 2026-12-21 19:30 UTC | 10/10 รายการ HTTP 200 จาก `8001` และ `8002` · `build-stamp` = `hw-14b-xijki3 · gpu · 7fa39b5 · 2026-12-21T19:30:56.362Z · instance 67166693` | PASS | [gpu-e2e.gif](../evidence/gif/gpu-e2e.gif) · [E2E.md](../results/deploy/E2E.md) |
| TC-GPU-1 | (ข) ในเครื่องเรา · 2026-12-22 01:57 UTC | ไม่ตั้ง `SEED_PASSWORD`: `users` 0 แถว · ตั้งแล้วเปิดใหม่: 4 แถว | PASS | รันด้วยมือ ไม่มี GIF |
| TC-GPU-1 | (ค) ในเครื่องเรา · 2026-12-22 01:57 UTC | `/predict` ผ่าน NGINX: ไม่มี key 401 · key ผิด 401 · key ถูก 200 | PASS | รันด้วยมือ ไม่มี GIF |

ส่วน (ข) และ (ค) ใช้ `docker compose` โครงการแยกจาก commit `51b9ec3` โดย upstream ยังเป็น `mock-ai` จึงพิสูจน์เฉพาะการตั้งค่าของเว็บและ NGINX

## 3. ข้อบกพร่องที่พบระหว่างการรัน (Defect table)

ระหว่างพัฒนาชุดทดสอบมีเหตุที่ทำให้ Test Case ล้มหรือผลไม่ตรง 6 เรื่อง ทุกเรื่องแก้แล้ว และรอบสุดท้ายผ่านครบ 61 ข้อ · จัดประเภทตามระยะ D4: **เว็บผิด** (บั๊กหรือช่องโหว่ของเว็บ/คอนฟิก) · **แผนผิด** (Test Plan/ข้อมูลที่คาดหวังผิด) · **สคริปต์ผิด** (สคริปต์ Playwright ผิด)

| # | พบที่ | อาการ | สาเหตุ | ประเภท | การแก้ไข | สถานะ |
|---|---|---|---|---|---|---|
| D-1 | helper ล็อกอิน (`login` ใน `helpers.js`) | TC ที่ต้องล็อกอินล้มในรอบแรกๆ | helper ไม่รอให้หน้าเปลี่ยนออกจาก `/login` หลังกด `login-submit` | **สคริปต์ผิด** | เพิ่ม `page.waitForURL` รอให้ออกจาก `/login` (พารามิเตอร์ `wait` ปิดได้สำหรับกรณีรหัสผิด) | แก้แล้ว |
| D-2 | helper ส่งหลายไฟล์ผ่าน API (`apiBatch` ใน `helpers.js` ใช้ใน TC-G4-1 · TC-G6-1 และการ seed รายงาน) | ส่งชุดหลายไฟล์ไม่สำเร็จ | Playwright ส่ง multipart ที่มีหลายไฟล์ใต้ key เดียว (array ของไฟล์) ไม่ได้ | **สคริปต์ผิด** | สร้าง `FormData` + `Blob` ของ Node แล้วส่งด้วย `fetch` พร้อมคุกกี้เซสชัน (โค้ดปัจจุบันของ `apiBatch`) | แก้แล้ว |
| D-3 | TC-FAIL-1 (หยุด `mock-ai-1`) | หน้า `/telemetry` ไม่แสดง upstream ที่หยุดเป็น `down` | Dispatcher ไม่ได้บันทึกรายการที่อยู่ที่ล้มใน `X-Upstream` (ตัวก่อนหน้าในรายการที่คั่นด้วย `, `) จึงไม่มีเหตุการณ์ล้มเหลวให้คิด `down` | **เว็บผิด / ช่องโหว่** (การออกแบบขาดการบันทึกที่อยู่ที่ล้ม) | `dispatcher.js` แยกที่อยู่ทั้งหมดใน `X-Upstream` (`addrs`) แล้วบันทึกตัวก่อนหน้าเป็น `upstream_events(ok=false)` (`markFailed`) ตัวสุดท้ายเป็นผู้ตอบ | แก้แล้ว |
| D-4 | NGINX โหมดจำลอง (TC-LB-1 และการกระจายงาน) | งานเกือบทั้งหมดไปที่ upstream ตัวเดียว | `least_conn` ที่ไม่มี `zone` นับจำนวนคำขอแยกต่อ worker process (พบที่โปรเจกต์พี่น้อง SiteGate แล้วนำบทเรียนมาใช้ที่นี่) | **เว็บ/คอนฟิกผิด** | เพิ่ม `zone ai 64k;` ใน `upstream ai` ของ `nginx/default.conf.template` | แก้แล้ว |
| D-5 | ข้อมูลทดสอบ ALERT ของ TC รายงานและการแก้ผล | ในรอบ `BUG_MODE=1` TC ที่ไม่เกี่ยวข้องล้มตามกันหลายข้อ | ข้อมูล ALERT เริ่มแรกใช้กติกา R1 (D = 2) ซึ่งเป็นกติกาที่ถูกบิดใน `BUG_MODE` จึงทำให้ seed รายงาน/แก้ผลเพี้ยน | **แผนผิด** (ข้อมูลที่ใช้ไม่เป็นอิสระจากกติกาที่ถูกบิด) | เปลี่ยนข้อมูล ALERT เป็น M = 2 (R3) (`n10000_v700_g10700_m2_a_NNN`) ทำให้ล้มเฉพาะ TC ของกติกาที่บิดจริง | แก้แล้ว |
| D-6 | `POST /api/test/reset` (ผลต่อ TC-G4-1 ในรอบ `BUG_MODE=1`) | TC-G4-1 ล้ม 1 ครั้ง | reset ไม่รอรายการ `PROCESSING` ที่ยังค้าง (เกิด race กับรายการที่ถูกรับด้วยบั๊ก G3 ของ TC ก่อนหน้า) จึงมีรายการเก่าปนเข้าชุดถัดไป | **เว็บผิด** (API สำหรับทดสอบ) | reset หยุด Dispatcher แล้วรอรายการ `PROCESSING` ให้จบก่อน (สูงสุด ~10 วินาที) จึงล้างตาราง | แก้แล้ว |

สรุปตามประเภท: เว็บผิด 3 (D-3 · D-4 · D-6) · แผนผิด 1 (D-5) · สคริปต์ผิด 2 (D-1 · D-2) · ข้อบกพร่องที่ยังเปิดอยู่ 0

รอบแก้ผลตรวจไขว้ D3 (12 TC ใหม่): ทุกข้อผ่านตั้งแต่รอบแรกในโหมดปกติ ไม่มี TC ล้ม จึงไม่มีข้อบกพร่องใหม่ในตาราง · ไม่ได้แก้โค้ดเว็บ · ประเด็นที่ข้อกำหนดไม่ชัด 2 เรื่อง (`reviewer1` เปิด `/telemetry` ได้ · ภาพข้ามแผนกได้ 404 แทน 403) คงพฤติกรรมไว้และบันทึกใน [TEST-PLAN §5](TEST-PLAN.md)

บันทึกความจำกัด: ในโฟลเดอร์ส่งงานไม่มีล็อกดิบของรอบที่ล้มระหว่างพัฒนา รายละเอียดอาการสรุปจากการแก้ไขที่ทำ ไม่ใช่การคัดลอกจากล็อก

### ข้อบกพร่องจากการทดสอบเชิงสำรวจ (D1) ที่แก้แล้ว

| # | พบที่ | ประเภท | การแก้ | ยืนยันด้วย |
|---|---|---|---|---|
| EXP-01 | รายการค้าง `PROCESSING` หลังรีสตาร์ต `web` | **เว็บผิด** | `dispatcher.js` คืนรายการค้างก่อนเปิด worker | TC-FIX-1 |
| EXP-02 | secret ของคุกกี้อยู่ในซอร์ส | **เว็บผิด** | ส่ง `SESSION_SECRET` จาก compose · ถ้าไม่ตั้งจะสุ่มแล้วเก็บในฐานข้อมูล | TC-FIX-2 |
| EXP-03 | คุกกี้ใช้ได้หลังออกจากระบบ และไม่หมดอายุ | **เว็บผิด** | ตาราง `sessions` อายุ 8 ชั่วโมง | TC-FIX-3 |
| EXP-04 | แถว upstream ปลอม `ai` | **เว็บผิด** | บันทึกเฉพาะ `host:port` | TC-FIX-4 |
| EXP-05 | id ผิดได้ 500 หรือ 409 | **เว็บผิด** | `lib/ids.js` ใช้ใน override และ image | TC-FIX-5 |
| EXP-06 | วันที่ไม่มีจริงได้ 500 | **เว็บผิด** | ตรวจวันจริงก่อน query | TC-FIX-6 |
| EXP-08 | `conf_pct` เป็น `null` หรือ 100 เมื่อ logprob ผิด | **เว็บผิด** | `problem.js` ให้เป็น 0 | unit test |
| D-R2-1 | TC-FIX-2 แยกไม่ออกว่า secret เป็นค่าเก่าหรือไม่ | **สคริปต์ผิด** | ใส่แถวเซสชันจริงก่อนทดสอบ | ตั้ง secret กลับเป็นค่าเก่าแล้ว TC-FIX-2 ล้ม (ได้ 200) |

TC-FIX ทั้ง 6 ข้อล้มเมื่อรันกับเว็บรุ่นก่อนแก้ · TC-FIX-2 ล้มเพราะรุ่นเก่าไม่มีตาราง `sessions` จึงใช้การตั้ง secret กลับเป็นค่าเก่าเป็นหลักฐานแทน · unit test `node --test test/unit/*.test.mjs` ผ่าน 11/11

## 4. สิ่งที่รายงานนี้ไม่ได้ครอบคลุม

- NFR-01 ถึง NFR-06 (`acc_all` · p95 `ttft_ms` · p5 `speed_tps` · error rate · เงื่อนไขการวัด) และ NFR-13 วัดบน GPU แยกจากรายงานนี้ ผลอยู่ใน `results/serving/SERVING.md` และ `results/train/COMPARE.md`
- ค่าขอบของกติกากลางครบแล้ว (เติมในรอบ D3) · R4 `gross_c` = 0 / ติดลบ ทดสอบได้เฉพาะระดับฟังก์ชัน (TC-R4-4) เพราะ mock ส่งค่านี้ไม่ได้ · ดู [TEST-PLAN §5](TEST-PLAN.md)
- การแปลงยอดเงินรูปแบบอื่นนอกจาก `$ N,NN` และคำตอบของโมเดลที่ผิดรูป ยังไม่มี TC
- ผลการสำรวจ (D1) อยู่ใน [EXPLORATION.md](EXPLORATION.md) · ผลตรวจไขว้แผน (D3) อยู่ใน [PLAN-REVIEW.md](PLAN-REVIEW.md) · ข้อรุนแรงกลาง/ต่ำของ D3 ที่ยังไม่แก้ดูในไฟล์นั้น
