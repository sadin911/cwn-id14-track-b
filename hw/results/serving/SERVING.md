# C5 · สรุปผล Serving (แทร็ก B · ข้อ 3 InvoiceFlow)

ทุกตัวเลขในไฟล์นี้มาจาก `results/serving/summary.json` (คำนวณจาก `loadgen_raw.jsonl` ด้วย `app/ai/loadgen/summarize.py`) และ heartbeat ใน branch `evidence-live` · เครื่อง `67166693` (2× RTX 3090 · Oregon) · ช่วง `load` 2026-12-21 19:32–20:04 UTC

## SLO ที่ใช้

| ค่า | เกณฑ์ |
|---|---|
| p95 TTFT (เวลาถึง token แรก) | ≤ **3,000 ms** |
| p5 ความเร็วหลังเริ่มตอบ | ≥ **15.0 token/s** |
| error rate (รวมสตรีมที่ขาดก่อน `[DONE]`) | < **1%** |
| คำขอ | ภาพใบแจ้งหนี้ 1 ภาพ · model `trained` (LoRA) · `max_tokens = 256` · `temperature = 0` · stream |
| ระดับผู้ใช้ | 1 · 2 · 4 · 8 · 16 · 32 · 64 · 128 · 256 · 512 (ระดับละ 60 วินาที ตัด 10 วินาทีแรก · หยุดเมื่อไม่ผ่าน 2 ระดับติดกัน) |
| ความจุ | ระดับ `n` สูงสุดที่ผ่าน SLO ในรอบแรก (`run = 1`) |

## ค่าที่ตั้งจริง

| ค่า | c1 | c2 | c3 |
|---|---|---|---|
| replica | vLLM 1 ตัว บน GPU 0 (`8001`) | vLLM 1 ตัว บน GPU 0 (`8001`) | vLLM 1 ตัวต่อ GPU × 2 (`8001` · `8002`) |
| `--max-num-seqs` | **1** | **64** | **64** ต่อ replica |
| `--gpu-memory-utilization` | 0.88 | 0.88 | 0.88 |
| อื่น ๆ | `--max-model-len 4096` · `--enable-lora --max-lora-rank 16 --max-loras 1` · `--limit-mm-per-prompt {"image": 1}` | เหมือนกัน | เหมือนกัน |
| NGINX | `least_conn` · `keepalive 64` · `proxy_buffering off` · `proxy_read_timeout 90s` | เหมือนกัน | เหมือนกัน |
| `max_fails` · `fail_timeout` | `1` · `10s` | `1` · `10s` | `1` · `10s` |
| `proxy_next_upstream` | `error timeout non_idempotent` · `proxy_next_upstream_tries 0` | | |

ต่างจากค่าเริ่มต้นของบทเรียน (`--max-num-seqs 256` · `--gpu-memory-utilization 0.90` · `fail_timeout=30s`) เพราะ: RTX 3090 มี 24 GB และโมเดลภาพกิน KV cache มาก จึงลด `max-num-seqs` เหลือ 64 และเผื่อหน่วยความจำ 0.88 · ลด `fail_timeout` เหลือ 10 วินาทีให้ NGINX ลองกลับไปหา upstream เร็วขึ้น (ใช้ร่วมกับ `tries 0` จึงไม่เกิด 502 แบบรอบแรกของข้อ A)

ไฟล์ตั้งค่าจริง: `nginx_c1.conf` · `nginx_c2.conf` · `nginx.conf` (c3)

## ความจุ 3 แบบ

| แบบ | ความจุ | p95 TTFT ที่ระดับความจุ | p5 speed | tokens/s รวม | ระดับถัดไปที่ไม่ผ่าน | error ทุกระดับ |
|---|---|---|---|---|---|---|
| c1 | **4** | 2,082 ms | 145.8 tok/s | 134.3 | 8 → TTFT 4,632 ms | 0% |
| c2 | **64** | 620 ms | 24.0 tok/s | 1,556.4 | 128 → TTFT 4,424 ms | 0% |
| c3 | **128** | 1,121 ms | 24.0 tok/s | 3,179.4 | 256 → TTFT 4,337 ms | 0% |

| อัตราส่วน | ความจุ | tokens/s ที่ระดับความจุ |
|---|---|---|
| c2 ÷ c1 | 64 ÷ 4 = **16.0** | 1,556.4 ÷ 134.3 = 11.6 |
| c3 ÷ c2 | 128 ÷ 64 = **2.0** | 3,179.4 ÷ 1,556.4 = 2.04 |

## คอขวด

| แบบ | คอขวด | ตัวเลขที่อ้าง |
|---|---|---|
| c1 | **รับได้ทีละคำขอ (`max-num-seqs 1`)** | tokens/s คงที่ 124–136 ทุกระดับ · ความเร็วต่อคำขอสูง (p5 146 tok/s) แต่ TTFT โตตามคิว: n = 2 → 785 ms · n = 4 → 2,082 ms · n = 8 → 4,632 ms · n = 16 → 10,001 ms · GPU 0 ใช้ 90–99% (heartbeat) เพราะ decode ทีละ token แบบ batch 1 |
| c2 | **GPU 0 ใบเดียว (compute)** | tokens/s ขึ้นจาก 124 (n = 1) ถึง 1,556 (n = 64) แล้วลดเป็น 1,467 (n = 128) · ความเร็วต่อคำขอลดจาก 146 → 24 tok/s · TTFT n = 128 กระโดดเป็น 4,424 ms เพราะเกิน `max-num-seqs 64` ต้องรอคิว · GPU 0 ใช้ 96–99% · GPU 1 ว่าง 0% |
| c3 | **GPU ทั้ง 2 ใบ (compute)** | tokens/s ขึ้นถึง 3,179 ที่ n = 128 (2.04 เท่าของ c2) · GPU 0 และ GPU 1 ใช้ 97–99% ทั้งคู่ · n = 256 เกินช่องรวม 2 × 64 = 128 จึงรอคิว TTFT 4,337 ms |

การเปิด continuous batching (c1 → c2) ได้ความจุ 16 เท่าเพราะ GPU ถอดรหัสหลายคำขอพร้อมกันในรอบเดียว · การเพิ่ม GPU (c2 → c3) ได้ 2 เท่าพอดี เพราะ GPU แต่ละใบเต็มอยู่แล้วและ NGINX แบ่งงานเท่ากัน (`least_conn`)

## Failover (C4)

ยิง 64 ผู้ใช้ (ครึ่งหนึ่งของความจุ c3) นาน 90 วินาที · วินาทีที่ 30 (20:05:05.8 UTC) หยุด replica บน GPU 1 (`8002`) ด้วย `cluster.sh kill-gpu 1`

| ช่วง (วินาที) | error | stream_broken |
|---|---|---|
| [0, 30) | 0 | 0 |
| [30, 40) | 32 | 28 |
| **[40, 90)** | **0** | **0** |

**ผ่าน** (คำขอทั้งหมด 1,435 · ช่วง [40, 90) ไม่มี error)

- error 32 รายการเป็นคำขอที่วิ่งอยู่บน `8002` ตอนถูกหยุด ทุกรายการเริ่มก่อนวินาทีที่ 30 · ตามข้อกำหนดจึงนับเป็นช่วง [30, 40) · ในนั้น 28 รายการเป็นสตรีมที่ได้ token ไปแล้วแต่ขาดก่อน `[DONE]` · อีก 4 รายการยังไม่ได้ token แรก
- `nginx_error.log` มี `upstream prematurely closed connection` แล้ว `upstream server temporarily disabled` ที่ 20:05:05 UTC
- หลังจากนั้นคำขอใหม่ไปที่ `8001` ทั้งหมด · heartbeat ระหว่าง failover: GPU 0 ใช้ 98% · GPU 1 ลดเหลือ 35% (เฉลี่ยทั้งช่วง)
- ภาพ `evidence/gif/gpu-failover.gif`: หน้า `/telemetry` แสดง `8002` เปลี่ยนเป็น `down` ขณะจำนวนคำตอบของ `8001` เพิ่มต่อ

## หลักฐาน

`loadgen_raw.jsonl` · `nginx_access.log` · `nginx_error.log` · `nginx.conf` · `nginx_c1.conf` · `nginx_c2.conf` · `failover_timeline.json` · `summary.json` · `summary_load.json` · `evidence/gif/gpu-load.gif` · `evidence/gif/gpu-failover.gif`

**`summary.json` สร้างใหม่หลังรัน:** sha256 จึงไม่ตรงกับ heartbeat · ที่เปลี่ยนคือชื่อคีย์ (`p95_ttft_ms` → `ttft_p95_ms` · `p5_speed_tps` → `speed_p5_tps`) และการนับ error ของ failover ตามช่วงเวลาในข้อกำหนด · คำนวณจาก `loadgen_raw.jsonl` เดิมที่ไม่ได้แก้ · ไฟล์ `summary_load.json` คือสรุปช่วง `load` ฉบับตอนรันจริง sha256 `a2ecf90a9dd15a9d9b408961b5be3ab6944d02168596bb8e847dc3501353bc81` ตรงกับ heartbeat
