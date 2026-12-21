# DATA-CARD · hw-14b-xijki3

| เรื่อง | ค่า |
|---|---|
| Dataset | katanaml-org/invoices-donut-data-v1 (Hugging Face · MIT) |
| Training Set | split `train` 425 ใบ (ใช้ทั้งหมด) |
| Validation Set | split `validation` 50 ใบ (ใช้เลือก checkpoint) |
| Test Set | split `test` 26 ใบ — ไม่ใช้ |
| ขนาดภาพต้นฉบับ | 2481x3508 · ย่อด้านยาวสุดเป็น 1280 px ก่อนส่งให้โมเดล (`image_size`) |
| สถานะตามกติกา R1–R4 ของเฉลย | train {'OK': 340, 'WARN': 71, 'INVALID': 14} · val {'OK': 41, 'INVALID': 2, 'WARN': 7} |
| ช่องที่เป็น null ในเฉลย | train {'invoice_no': 9, 'invoice_date': 8, 'seller': 10, 'client': 9, 'net': 10, 'vat': 10, 'gross': 11} · val {'invoice_no': 2, 'invoice_date': 2, 'seller': 2, 'client': 2, 'net': 2, 'vat': 2, 'gross': 2} |

## การแปลงเฉลยเป็นคำตอบเป้าหมาย

- `invoice_no` · `invoice_date` จาก `gt_parse.header` ตามเดิม
- `seller` · `client` ใน Dataset มีชื่อต่อด้วยที่อยู่ → ตัดที่ตัวเลขแรกที่ขึ้นคำใหม่ ให้เหลือชื่ออย่างเดียวตามตัวอย่างในไฟล์โจทย์ (2 ช่องนี้ไม่ใช้คิดตัวชี้วัด แต่ใช้คิด M ของ R3)
- `net` · `vat` · `gross` = `total_net_worth` · `total_vat` · `total_gross_worth` เป็นข้อความตามที่พิมพ์ · แปลงเป็นเซนต์ตามหัวข้อ 2 ของไฟล์โจทย์

## หมายเหตุหลังรันจริง (2026-12-21)

ตัวอ่าน label รุ่นที่ใช้ตอนรัน (`common.target_from_gt`) อ่านได้เฉพาะ label แบบ `{header, summary}` · label แบบแบนชั้นเดียวและแบบห่อด้วยคีย์ `"None"` จึงได้เฉลยเป็น `null` ทุกช่อง: **train 9 ใน 425 ใบ · validation 2 ใน 50 ใบ** (`0a33c84c9ded` · `34dceb3aa568`) · แก้ตัวอ่านแล้วใน `app/ai/common.py` หลังรัน · ไฟล์ผลที่บันทึกไว้ไม่ได้แก้ ผลกระทบดู `COMPARE.md` หัวข้อ 1
