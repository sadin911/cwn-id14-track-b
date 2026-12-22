แบบทดสอบจบการศึกษา Teaching CWN

ชื่อ-นามสกุล: ชลทิศ ดีระดา
รหัสพนักงาน: 32902
เลขผู้สอบ: 14
repository นี้: แทร็ก B ข้อ 3 InvoiceFlow

แทร็ก A: ข้อ 7 SiteGate
github.com/sadin911/cwn-id14-track-a

แทร็ก B: ข้อ 3 InvoiceFlow
github.com/sadin911/cwn-id14-track-b

---

# InvoiceFlow · อ่านใบแจ้งหนี้และตรวจยอด

เว็บให้พนักงานบัญชีอัปโหลดภาพใบแจ้งหนี้เป็นชุด ระบบอ่านเป็น 7 ช่อง (`invoice_no` · `invoice_date` · `seller` · `client` · `net` · `vat` · `gross`) แล้วตรวจว่ายอดก่อนภาษี + ภาษี ตรงกับยอดรวมถึงเซนต์ พร้อมเตือนยอดสูงและหัวใบที่อ่านไม่ครบ แยกสถานะ `OK` · `WARN` · `ALERT` · `INVALID` ให้ผู้จัดการบัญชีแก้ผลและดูรายงานรายวัน (Next.js + PostgreSQL + NGINX `least_conn` + mock-ai 2 ตัว)

## วิธีเปิดโหมดจำลอง (3 คำสั่ง)

```bash
cd hw/app
cp .env.example .env
docker compose up -d --build
```

เปิดเว็บที่ `http://127.0.0.1:3430` · ตรวจสุขภาพที่ `http://127.0.0.1:3430/api/health` · บัญชีทดสอบ `staff1` (แผนกจัดซื้อ U1) · `staff2` (แผนกคลังสินค้า U2) · `reviewer1` (ผู้จัดการบัญชี) · `admin1` (ไอที) รหัสผ่าน `Hw-test-pass` (เฉพาะโหมดจำลอง)

ในโหมดจำลอง ผลของโมเดลมาจากชื่อไฟล์ `n<net_c>_v<vat_c>_g<gross_c>_m<M>` เช่น `n10000_v700_g10700_m0.jpg` (ดู [hw/docs/TEST-DATA.md](hw/docs/TEST-DATA.md))

## วิธีรันชุดทดสอบ

```bash
cd hw/test/e2e
npm install
npx playwright test
```

ต้องเปิดโหมดจำลองไว้ก่อน (เว็บที่ `:3430`) · ชุดทดสอบมี 61 Test Case (TC-FIX สั่ง `docker compose` เอง ต้องรันกับเว็บที่เปิดจาก `hw/app`) · ทดสอบ `BUG_MODE=1` โดยตั้งค่าใน `hw/app/.env` แล้วเปิดระบบใหม่

## เอกสาร

| ระยะ | ไฟล์ |
|---|---|
| A1 User Story | [hw/docs/USER-STORIES.md](hw/docs/USER-STORIES.md) |
| A2 Requirement | [hw/docs/REQUIREMENTS.md](hw/docs/REQUIREMENTS.md) |
| A3 Design | [hw/docs/DESIGN.md](hw/docs/DESIGN.md) |
| A4 ข้อมูลทดสอบ · บั๊กลับ | [hw/docs/TEST-DATA.md](hw/docs/TEST-DATA.md) · [hw/docs/BUGS-SECRET.md](hw/docs/BUGS-SECRET.md) |
| D1 Charter · สำรวจ | [hw/test/CHARTERS.md](hw/test/CHARTERS.md) · [hw/test/EXPLORATION.md](hw/test/EXPLORATION.md) |
| D2 Test Plan | [hw/test/TEST-PLAN.md](hw/test/TEST-PLAN.md) |
| D3 ตรวจไขว้ | [hw/test/PLAN-REVIEW.md](hw/test/PLAN-REVIEW.md) · คำตอบดิบ `hw/results/answers/` |
| D4 รายงานทดสอบ · GIF | [hw/test/TEST-REPORT.md](hw/test/TEST-REPORT.md) · `hw/evidence/gif/TC-*.gif` |
| D5 Bug Hunt | [hw/test/BUG-HUNT.md](hw/test/BUG-HUNT.md) · `hw/test/evidence/bughunt/` |

## สถานะงาน (STATUS)

| งาน | สถานะ | หมายเหตุ |
|---|---|---|
| เว็บโหมดจำลอง (`AI_MODE=mock`) | ทำแล้ว | web + db + nginx + mock-ai-0/1 · กติกา R1–R4 · G1–G12 · `BUG_MODE=1` |
| เอกสารระยะ A1–A4 | ทำแล้ว | `hw/docs/` |
| D1 สำรวจตาม Charter | ทำแล้ว | สำรวจครบ 5 charter · 36 ข้อ · พบ 13 ประเด็น (เว็บผิด 7 · รุนแรงสูง 2) · ใช้สคริปต์ Playwright เพราะเครื่องไม่มี `playwright-cli` |
| D2 · D4 · D5 ทดสอบ | ทำแล้ว | 61 Test Case ผ่านครบในโหมดจำลอง · รัน `BUG_MODE=1` ผ่าน 57 ล้ม 4 ข้อ (TC-R1-3 · TC-R1-4 · TC-R2-2 · TC-G3-2) = จับได้ 3 จาก 3 กติกา · GIF ครบ 61 ไฟล์ |
| D3 ตรวจไขว้ Test Plan | ทำแล้ว | Gemini (Antigravity) พบรุนแรงสูง 3 แก้ครบ เหลือ 0 · Codex ตรวจแผนฉบับ 12 บล็อก (`agent-team`): สูง 0 · อนุมัติ |
| ระยะ M (เทรนโมเดล) | ทำแล้ว | LoRA rank 16 บน `Qwen/Qwen3-VL-2B-Instruct` · 4 epoch · validation `acc_all` 96.0 เท่ากับ Baseline (ไม่ผ่านเกณฑ์ชนะ Baseline ≥ 5.0) · ดู `hw/results/train/COMPARE.md` |
| ระยะ C (Serving บน GPU) | ทำแล้ว | vLLM · ความจุ c1 4 · c2 64 · c3 128 · E2E 10/10 · failover ผ่าน · ดู `hw/results/serving/SERVING.md` |
| branch `evidence-live` | ทำแล้ว | heartbeat · timelapse `train.mp4` · `eval.mp4` · commit ปิดงาน (`instances_empty.txt` · `vast_backcheck.mp4` · `vast_billing.csv`) |
| E1 ปิดงาน · `results/cost.md` | ทำแล้ว | $1.322 ตรงกับ `vast_billing.csv` |
| E3 `hw/DELIVERY.md` | ทำแล้ว | ส่งมอบได้แบบมีเงื่อนไข |
| Release `hw-final` (`adapter.tar.gz`) | ทำตอนติด tag | |
| ระยะ B (`plan/` · `agent-team/`) | ทำแล้ว (รอบ 2) | **ขอบเขตจริง:** เว็บรุ่นแรกและสคริปต์ AI/GPU สร้างและ commit ไว้ก่อน (21 ธ.ค.) · โฟลเดอร์ `plan/` และ `agent-team/` ที่ส่งนี้คือ **รอบที่ 2 (`invoiceflow-r2`, 22 ธ.ค.)** ใช้ `dag-planner` + `agent-team` 12 บล็อก 4 สกิล (Claude 2 + Codex 2 บัญชี) เพื่อแก้ข้อบกพร่อง D1 (`EXP-01…06`, `EXP-08`), เพิ่ม unit/E2E test และตรวจไขว้ Test Plan · [PLAN](hw/plan/PLAN.md) · [REPORT](hw/plan/REPORT.md) |
| `hw/PROMPTS.md` | มีของระยะ B และ D3 | พรอมต์ครบ 12 บล็อกของ `agent-team` และพรอมต์ตรวจไขว้ Test Plan |

ข้อที่ยังไม่ผ่าน: โมเดลที่เทรนไม่ดีกว่า Baseline และไม่พบใบที่ตอบผิดในชุดลับ 26 ใบ — **หมายเหตุเรื่องเกณฑ์ C2b / M4b:** Baseline (`Qwen/Qwen3-VL-2B-Instruct`) ทำได้ถึง **96.0% บน validation (100.0% หลังแก้ตัวอ่าน label 2 ใบ)** และตอบเหมือนโมเดลที่เทรนทั้ง **26/26 ใบในชุดวัดผลลับ** จึงเป็นไปไม่ได้ทางคณิตศาสตร์ที่จะชนะ Baseline ≥ +5.0 จุด (C2b) หรือระบุใบที่ตอบผิดจริง ≥ 3 ใบ (M4b) โดยไม่จงใจทำให้ Baseline แย่ลงหรือแต่ง `id` ที่ตอบถูก · รายละเอียดใน [hw/DELIVERY.md](hw/DELIVERY.md) และ [hw/results/train/COMPARE.md](hw/results/train/COMPARE.md)
