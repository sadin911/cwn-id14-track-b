# Test Report · InvoiceFlow (แทร็ก B ข้อ 3)

อ้างอิง: [TEST-PLAN.md](TEST-PLAN.md) · สคริปต์ `hw/test/e2e/rules.spec.js` · `hw/test/e2e/system.spec.js` · GIF ที่ `hw/evidence/gif/`

## 1. สรุปผล

| รายการ | ค่า |
|---|---|
| โหมดที่ทดสอบ | โหมดจำลอง (`AI_MODE=mock`) · `BUG_MODE=0` · `MOCK_DELAY_MS=200` |
| เครื่องมือ | Playwright (`@playwright/test`) · `workers=1` · `retries=0` |
| Test Case ทั้งหมด | 38 (`rules.spec.js` 16 · `system.spec.js` 22) |
| **ผ่าน / ไม่ผ่าน** | **38 / 0** (ผ่าน 100%) |
| เวลารันรอบที่ผ่านครบ | 1.2 นาที (รวมวิดีโอทุกข้อ) |
| หลักฐาน | GIF 38 ไฟล์ `hw/evidence/gif/TC-*.gif` (แปลงจากวิดีโอ Playwright ด้วย `hw/test/make-gifs.sh`) |
| ผลการรันกับ `BUG_MODE=1` | ดู [BUG-HUNT.md](BUG-HUNT.md) (ล้ม 4 ข้อ ผ่าน 34 ข้อ) |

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
| 17 | TC-AUTH-1 | ล็อกอินได้ครบ 4 บัญชี ไปหน้าแรกของบทบาท · รหัสผิดเข้าไม่ได้ | PASS | [evidence/gif/TC-AUTH-1.gif](../evidence/gif/TC-AUTH-1.gif) |
| 18 | TC-AUTH-2 | build-stamp แสดง (tag · mode · commit · เวลา UTC) | PASS | [evidence/gif/TC-AUTH-2.gif](../evidence/gif/TC-AUTH-2.gif) |
| 19 | TC-G1-1 | ชุด 30 ใบรับได้ ได้ผลครบ | PASS | [evidence/gif/TC-G1-1.gif](../evidence/gif/TC-G1-1.gif) |
| 20 | TC-G1-2 | ชุด 31 ใบถูกปฏิเสธทั้งชุด ไม่มีรายการถูกบันทึก | PASS | [evidence/gif/TC-G1-2.gif](../evidence/gif/TC-G1-2.gif) |
| 21 | TC-G1-3 | ไม่เลือกรูปเลยส่งไม่ได้ | PASS | [evidence/gif/TC-G1-3.gif](../evidence/gif/TC-G1-3.gif) |
| 22 | TC-G2-1 | ไฟล์ขนาด 5×1024×1024 ไบต์พอดี รับได้ | PASS | [evidence/gif/TC-G2-1.gif](../evidence/gif/TC-G2-1.gif) |
| 23 | TC-G2-2 | ไฟล์เกิน 5 MB เพียง 1 ไบต์ ปฏิเสธ | PASS | [evidence/gif/TC-G2-2.gif](../evidence/gif/TC-G2-2.gif) |
| 24 | TC-G2-3 | ไฟล์ผิดชนิดแม้ 1 ไฟล์ ปฏิเสธทั้งชุด | PASS | [evidence/gif/TC-G2-3.gif](../evidence/gif/TC-G2-3.gif) |
| 25 | TC-G3-1 | ชุดด่วน 5 ใบรับได้ data-urgent=true | PASS | [evidence/gif/TC-G3-1.gif](../evidence/gif/TC-G3-1.gif) |
| 26 | TC-G3-2 | ชุดด่วน 6 ใบปฏิเสธทั้งชุด | PASS | [evidence/gif/TC-G3-2.gif](../evidence/gif/TC-G3-2.gif) |
| 27 | TC-G4-1 | ด่วนก่อนปกติแต่ไม่ติดกันเกิน 4 ขณะมีปกติรอ | PASS | [evidence/gif/TC-G4-1.gif](../evidence/gif/TC-G4-1.gif) |
| 28 | TC-G5-1 | fail2 ได้ผลปกติที่ครั้งที่ 3 · poison ได้ ERROR ครั้งที่ 3 · รายการอื่นไม่กระทบ | PASS | [evidence/gif/TC-G5-1.gif](../evidence/gif/TC-G5-1.gif) |
| 29 | TC-G6-1 | คิวปกติ 200 รับ · รายการที่ 201 ได้ 429 + Retry-After 60 · ชุดด่วนยังรับ | PASS | [evidence/gif/TC-G6-1.gif](../evidence/gif/TC-G6-1.gif) |
| 30 | TC-G8-1 | แก้ผล: เหตุผล 9 ตัวอักษรไม่ได้ · 10 และ 11 ได้ · สถานะเดิมยังอยู่ · ผู้ส่งแก้ไม่ได้ | PASS | [evidence/gif/TC-G8-1.gif](../evidence/gif/TC-G8-1.gif) |
| 31 | TC-G9-1 | อัตราปกติ 80.0 พอดี ไม่แดง · INVALID ไม่นับ · U2 ไม่มีงานแสดง NA | PASS | [evidence/gif/TC-G9-1.gif](../evidence/gif/TC-G9-1.gif) |
| 32 | TC-G10-1 | อัตราปกติ 79.9 (ต่ำกว่า 80.0) แดง | PASS | [evidence/gif/TC-G10-1.gif](../evidence/gif/TC-G10-1.gif) |
| 33 | TC-G10-2 | อัตราปกติ 81.8 (สูงกว่า 80.0) ไม่แดง · ปัดครึ่งขึ้น 1/16 → 6.3 | PASS | [evidence/gif/TC-G10-2.gif](../evidence/gif/TC-G10-2.gif) |
| 34 | TC-G9-2 | อัตราปกติเปลี่ยนตามการแก้ผล (ใช้สถานะหลังแก้) 90.0 → 100.0 | PASS | [evidence/gif/TC-G9-2.gif](../evidence/gif/TC-G9-2.gif) |
| 35 | TC-G11-1 | ปุ่ม CSV: คอลัมน์ถูกต้องและตัวเลขตรงกับตารางรายงาน | PASS | [evidence/gif/TC-G11-1.gif](../evidence/gif/TC-G11-1.gif) |
| 36 | TC-G12-1 | สิทธิ์: staff2 ไม่เห็นของ U1 · admin1 ส่ง/แก้/ดูผลไม่ได้ · staff1 เปิด /telemetry ไม่ได้ · reviewer1 เห็นทั้งสองแผนก | PASS | [evidence/gif/TC-G12-1.gif](../evidence/gif/TC-G12-1.gif) |
| 37 | TC-LB-1 | ส่ง 30 รายการ → upstream 2 แถว data-count>0 ทั้งคู่ และ nginx_access.log มี upstream 2 ที่อยู่ | PASS | [evidence/gif/TC-LB-1.gif](../evidence/gif/TC-LB-1.gif) |
| 38 | TC-FAIL-1 | หยุด mock-ai-1 → รอ 10 วินาที → ส่ง 20 รายการ ได้ผลสุดท้ายไม่ใช่ ERROR ครบ | PASS | [evidence/gif/TC-FAIL-1.gif](../evidence/gif/TC-FAIL-1.gif) |

## 3. ข้อบกพร่องที่พบระหว่างการรัน (Defect table)

ระหว่างพัฒนาชุดทดสอบมีเหตุที่ทำให้ Test Case ล้มหรือผลไม่ตรง 6 เรื่อง ทุกเรื่องแก้แล้ว และรอบสุดท้ายผ่านครบ 38 ข้อ · จัดประเภทตามระยะ D4: **เว็บผิด** (บั๊กหรือช่องโหว่ของเว็บ/คอนฟิก) · **แผนผิด** (Test Plan/ข้อมูลที่คาดหวังผิด) · **สคริปต์ผิด** (สคริปต์ Playwright ผิด)

| # | พบที่ | อาการ | สาเหตุ | ประเภท | การแก้ไข | สถานะ |
|---|---|---|---|---|---|---|
| D-1 | helper ล็อกอิน (`login` ใน `helpers.js`) | TC ที่ต้องล็อกอินล้มในรอบแรกๆ | helper ไม่รอให้หน้าเปลี่ยนออกจาก `/login` หลังกด `login-submit` | **สคริปต์ผิด** | เพิ่ม `page.waitForURL` รอให้ออกจาก `/login` (พารามิเตอร์ `wait` ปิดได้สำหรับกรณีรหัสผิด) | แก้แล้ว |
| D-2 | helper ส่งหลายไฟล์ผ่าน API (`apiBatch` ใน `helpers.js` ใช้ใน TC-G4-1 · TC-G6-1 และการ seed รายงาน) | ส่งชุดหลายไฟล์ไม่สำเร็จ | Playwright ส่ง multipart ที่มีหลายไฟล์ใต้ key เดียว (array ของไฟล์) ไม่ได้ | **สคริปต์ผิด** | สร้าง `FormData` + `Blob` ของ Node แล้วส่งด้วย `fetch` พร้อมคุกกี้เซสชัน (โค้ดปัจจุบันของ `apiBatch`) | แก้แล้ว |
| D-3 | TC-FAIL-1 (หยุด `mock-ai-1`) | หน้า `/telemetry` ไม่แสดง upstream ที่หยุดเป็น `down` | Dispatcher ไม่ได้บันทึกรายการที่อยู่ที่ล้มใน `X-Upstream` (ตัวก่อนหน้าในรายการที่คั่นด้วย `, `) จึงไม่มีเหตุการณ์ล้มเหลวให้คิด `down` | **เว็บผิด / ช่องโหว่** (การออกแบบขาดการบันทึกที่อยู่ที่ล้ม) | `dispatcher.js` แยกที่อยู่ทั้งหมดใน `X-Upstream` (`addrs`) แล้วบันทึกตัวก่อนหน้าเป็น `upstream_events(ok=false)` (`markFailed`) ตัวสุดท้ายเป็นผู้ตอบ | แก้แล้ว |
| D-4 | NGINX โหมดจำลอง (TC-LB-1 และการกระจายงาน) | งานเกือบทั้งหมดไปที่ upstream ตัวเดียว | `least_conn` ที่ไม่มี `zone` นับจำนวนคำขอแยกต่อ worker process (พบที่โปรเจกต์พี่น้อง SiteGate แล้วนำบทเรียนมาใช้ที่นี่) | **เว็บ/คอนฟิกผิด** | เพิ่ม `zone ai 64k;` ใน `upstream ai` ของ `nginx/default.conf.template` | แก้แล้ว |
| D-5 | ข้อมูลทดสอบ ALERT ของ TC รายงานและการแก้ผล | ในรอบ `BUG_MODE=1` TC ที่ไม่เกี่ยวข้องล้มตามกันหลายข้อ | ข้อมูล ALERT เริ่มแรกใช้กติกา R1 (D = 2) ซึ่งเป็นกติกาที่ถูกบิดใน `BUG_MODE` จึงทำให้ seed รายงาน/แก้ผลเพี้ยน | **แผนผิด** (ข้อมูลที่ใช้ไม่เป็นอิสระจากกติกาที่ถูกบิด) | เปลี่ยนข้อมูล ALERT เป็น M = 2 (R3) (`n10000_v700_g10700_m2_a_NNN`) ทำให้ล้มเฉพาะ TC ของกติกาที่บิดจริง | แก้แล้ว |
| D-6 | `POST /api/test/reset` (ผลต่อ TC-G4-1 ในรอบ `BUG_MODE=1`) | TC-G4-1 ล้ม 1 ครั้ง | reset ไม่รอรายการ `PROCESSING` ที่ยังค้าง (เกิด race กับรายการที่ถูกรับด้วยบั๊ก G3 ของ TC ก่อนหน้า) จึงมีรายการเก่าปนเข้าชุดถัดไป | **เว็บผิด** (API สำหรับทดสอบ) | reset หยุด Dispatcher แล้วรอรายการ `PROCESSING` ให้จบก่อน (สูงสุด ~10 วินาที) จึงล้างตาราง | แก้แล้ว |

สรุปตามประเภท: เว็บผิด 3 (D-3 · D-4 · D-6) · แผนผิด 1 (D-5) · สคริปต์ผิด 2 (D-1 · D-2) · ข้อบกพร่องที่ยังเปิดอยู่ 0

บันทึกความจำกัด: ในโฟลเดอร์ส่งงานไม่มีล็อกดิบของรอบที่ล้มระหว่างพัฒนา รายละเอียดอาการสรุปจากการแก้ไขที่ทำ ไม่ใช่การคัดลอกจากล็อก

## 4. สิ่งที่รายงานนี้ไม่ได้ครอบคลุม

- NFR-01 ถึง NFR-06 (`acc_all` · p95 `ttft_ms` · p5 `speed_tps` · error rate · เงื่อนไขการวัด) และ NFR-13 ต้องวัดบน GPU ในระยะ M/C ยังไม่ได้ทำ
- ค่าขอบที่ยังไม่มี TC: G2 (5 MB − 1) · G3 (ด่วน 1) · G6 (P + n = 199) · G10 (80.1) · R4 (`gross_c` = 0 / ติดลบ) · ดู [TEST-PLAN §5](TEST-PLAN.md)
- การแปลงยอดเงินรูปแบบอื่นนอกจาก `$ N,NN` และคำตอบของโมเดลที่ผิดรูป ยังไม่มี TC
- การสำรวจเชิงสำรวจ (D1) และการตรวจไขว้แผน (D3) ยังไม่ได้ทำ
