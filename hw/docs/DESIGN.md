# Design · InvoiceFlow (แทร็ก B ข้อ 3)

อ้างอิง: [REQUIREMENTS.md](REQUIREMENTS.md) · โค้ดจริงอยู่ที่ `hw/app/` (`web/lib/*.js` · `nginx/default.conf.template` · `mock-ai/server.js`)

## 1. สถาปัตยกรรม (Architecture)

```mermaid
flowchart LR
    subgraph Browser["เบราว์เซอร์"]
        B["ผู้ส่งงาน · ผู้ตรวจทาน · ผู้ดูแลระบบ"]
    end
    subgraph Ours["เครื่องเรา (docker compose · project cwn-id14-track-b)"]
        W["web · Next.js 15 :3430<br/>กติกา R1–R4 G1–G12<br/>แปลง raw เป็น answer<br/>รายงาน · /telemetry"]
        D["Dispatcher<br/>(ใน web · 8 worker · instrumentation.js)"]
        DB[("db · PostgreSQL 16<br/>users · items (Outbox) · overrides<br/>upstream_events · settings")]
        N["nginx 1.27 :8080<br/>least_conn + zone · Failover<br/>proxy_buffering off"]
        M0["mock-ai-0 :8000"]
        M1["mock-ai-1 :8000"]
    end
    subgraph Rented["เครื่องเช่า 1 โหนด × 2 GPU (โหมด GPU · ยังไม่ได้ทำ)"]
        RN["NGINX :8080"]
        G0["GPU 0 · vLLM replica :8001"]
        G1["GPU 1 · vLLM replica :8002"]
    end
    B -->|"HTTP 3430"| W
    W <--> DB
    D <-->|"FOR UPDATE SKIP LOCKED"| DB
    W --- D
    D -->|"POST /predict + Bearer key"| N
    N --> M0
    N --> M1
    D -. "โหมด GPU: AI_BASE_URL=http://ip:8080" .-> RN
    RN --> G0
    RN --> G1
```

โหมดจำลองและโหมด GPU ต่างกันเฉพาะ `AI_MODE` · `AI_BASE_URL` · `AI_API_KEY` ใน `.env` · โค้ดกติกาเป็นชุดเดียวกัน (ฝั่ง GPU ส่งกลับเฉพาะผลดิบของโมเดล เว็บเป็นผู้แปลงเป็น `answer` และคิดสถานะ) · เครื่องเช่าเรียกกลับเครื่องเราไม่ได้ จึงให้ Dispatcher เป็นฝ่ายเรียก · ภาพใบแจ้งหนี้ (ชื่อคู่ค้า ยอดเงิน) ถูกส่งเฉพาะไปยัง NGINX ที่ `AI_BASE_URL` เท่านั้น ไม่มีการเรียกบริการภายนอกอื่น (NFR-10)

## 2. ER (ตรงกับ `hw/app/web/lib/db.js`)

ตารางไม่ได้ประกาศ FOREIGN KEY ในฐานข้อมูล ความสัมพันธ์ในภาพเป็นความสัมพันธ์เชิงตรรกะ (`items.submitted_by` → `users.username` · `overrides.item_id` → `items.id`)

```mermaid
erDiagram
    users ||--o{ items : "submitted_by"
    items ||--o{ overrides : "item_id"
    items }o--o| upstream_events : "upstream (ที่อยู่เดียวกัน)"

    users {
        text username PK
        text pw "scrypt salt:hash"
        text role "submitter | reviewer | admin"
        text unit "U1 | U2 | null"
    }
    items {
        bigserial id PK
        text batch_id
        int item_no "ลำดับในชุด เริ่ม 1"
        text name "ชื่อไฟล์"
        text unit
        text submitted_by
        boolean urgent
        bytea content "ไบต์ของภาพ"
        text mime "image/jpeg | image/png"
        text status "QUEUED PROCESSING OK WARN ALERT INVALID ERROR"
        text model_status "สถานะที่ระบบตัดสินเอง ก่อนแก้"
        int seq "เลขลำดับหยิบครั้งแรก"
        int attempts "0 ถึง 3"
        text upstream "X-Upstream"
        text request_id "X-Request-Id"
        jsonb raw "ผลดิบ text logprobs completion_tokens"
        jsonb answer "invoice_no invoice_date seller client net_c vat_c gross_c conf_pct"
        text error
        timestamptz created_at
        timestamptz finished_at
    }
    overrides {
        bigserial id PK
        bigint item_id
        text old_status
        text new_status
        text reason
        text by_user
        timestamptz at
    }
    upstream_events {
        bigserial id PK
        text upstream
        boolean ok
        timestamptz at
    }
    settings {
        text k PK "paused | consec_urgent | seq"
        text v
    }
```

- `items` เป็น **Outbox**: แถวที่ `status='QUEUED'` คือคิวงาน · ดัชนี `items_q (status, urgent, id)`
- `settings` เก็บตัวควบคุมของ Dispatcher: `paused` (0/1) · `consec_urgent` (จำนวนรายการด่วนที่หยิบติดกัน) · `seq` (ตัวนับ `data-seq` ทั้งระบบ)
- `upstream_events` ใช้คิดสถานะ `up`/`down` และ `data-count` ใน `/telemetry`
- บัญชีทดสอบ 4 บัญชีถูกสร้างตอนเริ่มระบบด้วยรหัสผ่านจาก `SEED_PASSWORD` (โหมดจำลองค่าตั้งต้น `Hw-test-pass`)

## 3. Sequence: ส่งชุด → อ่านใบ → แสดงผล

```mermaid
sequenceDiagram
    actor U as ผู้ส่งงาน
    participant W as web (API /api/batches)
    participant DB as PostgreSQL (Outbox)
    participant D as Dispatcher (worker)
    participant N as NGINX least_conn
    participant A as mock-ai / vLLM
    U->>W: POST multipart files[] + urgent
    W->>W: G1 G2 G3 ตรวจทั้งชุด (ผิด → 400 ไม่บันทึก)
    W->>DB: advisory lock · นับ P ปกติ QUEUED+PROCESSING
    alt ชุดปกติ และ P + n > 200
        W-->>U: 429 + Retry-After (G6)
    else รับ
        W->>DB: INSERT items สถานะ QUEUED
        W-->>U: 201 รับแล้ว
    end
    loop worker แต่ละตัว
        D->>DB: pickNext() ลำดับ 4:1 (G4) · SKIP LOCKED
        DB-->>D: item → PROCESSING · attempts+1 · seq
        D->>N: POST /predict Bearer key · X-Filename · X-Attempt · body = ภาพ
        N->>A: least_conn (เชื่อมต่อล้ม → ลอง upstream อื่น)
        A-->>N: 200 {raw:{text,logprobs,completion_tokens}}
        N-->>D: ผล + X-Upstream + X-Request-Id
        D->>D: interpretRaw → answer (toCents · conf_pct) · statusFromAnswer (R1–R4 · G7)
        D->>DB: UPDATE status/model_status/answer · upstream_events(ok)
    end
    U->>W: เปิด /results (poll ทุก 1 วินาที)
    W->>DB: SELECT items ตามสิทธิ์
    W-->>U: result-row พร้อม data-*
```

## 4. State ของรายการ (item)

```mermaid
stateDiagram-v2
    [*] --> QUEUED: ส่งชุดผ่าน G1–G3 และ G6
    QUEUED --> PROCESSING: Dispatcher หยิบ (attempts+1 · seq ครั้งแรก)
    PROCESSING --> OK: 200 + R1–R4/G7 ได้ OK
    PROCESSING --> WARN: 200 + ได้ WARN
    PROCESSING --> ALERT: 200 + ได้ ALERT
    PROCESSING --> INVALID: 200 + ได้ INVALID (R4)
    PROCESSING --> QUEUED: ล้มเหลว และ attempts < 3 (ลองซ้ำ G5)
    PROCESSING --> ERROR: ล้มเหลว และ attempts = 3
    OK --> ALERT: ผู้ตรวจทานแก้ผล (เหตุผล ≥ 10)
    WARN --> OK: ผู้ตรวจทานแก้ผล
    ALERT --> OK: ผู้ตรวจทานแก้ผล
    INVALID --> WARN: ผู้ตรวจทานแก้ผล
    ERROR --> OK: ผู้ตรวจทานแก้ผล
    OK --> [*]
    WARN --> [*]
    ALERT --> [*]
    INVALID --> [*]
    ERROR --> [*]
```

- สถานะสุดท้าย 5 ค่า: `OK` `WARN` `ALERT` `INVALID` `ERROR` · การแก้ผลทำได้จากสถานะสุดท้ายใดก็ได้ไปเป็น `OK` `WARN` `ALERT` `INVALID` (ลูกศรในภาพเป็นตัวอย่าง) · ห้ามแก้ขณะ `QUEUED`/`PROCESSING` (HTTP 409) · ค่าที่แก้ได้เลือกได้เฉพาะ `OK` `WARN` `ALERT` `INVALID`
- `model_status` ไม่ถูกแก้โดยการแก้ผล จึงใช้เป็น `data-original-status`
- เกิด `ERROR` ได้ 2 ทาง: HTTP ไม่ใช่ 200/timeout/เชื่อมต่อไม่ได้ครบ 3 ครั้ง · หรือแปลง `raw` เป็น `answer` ไม่ได้ (เช่น `raw.text` ไม่ใช่ JSON) ครบ 3 ครั้ง

## 5. API contract: Dispatcher ↔ NGINX

### คำขอ

```http
POST {AI_BASE_URL}/predict
Authorization: Bearer <AI_API_KEY>
Content-Type: image/jpeg | image/png
X-Filename: <encodeURIComponent(ชื่อไฟล์)>
X-Attempt: 1 | 2 | 3
<body = ไบต์ของภาพ 1 ไฟล์ · 1 คำขอต่อ 1 รายการ>
```

| header | ความหมาย |
|---|---|
| `Authorization` | ต้องเป็น `Bearer <AI_API_KEY>` ตรงกับที่ NGINX ตั้งไว้ · ไม่ตรง → NGINX ตอบ 401 |
| `X-Filename` | ชื่อไฟล์เข้ารหัส URL · mock ใช้ถอดค่า `n/v/g/m` จากชื่อ · ฝั่ง GPU ไม่ต้องใช้ |
| `X-Attempt` | ลำดับครั้งที่ส่ง (1–3) · mock ใช้กับ `fail2` (ตอบ 500 เมื่อ attempt < 3) |

ข้างบนคือโหมดจำลอง (`AI_MODE=mock`) · **โหมด GPU (`AI_MODE=gpu`)** เว็บเรียก vLLM ผ่าน NGINX ตรง ๆ (`web/lib/problem.js` `modelRequest` · `rawFromBody`):

```http
POST {AI_BASE_URL}/v1/chat/completions
Authorization: Bearer <AI_API_KEY>
Content-Type: application/json

{"model": "trained", "temperature": 0, "max_tokens": 256, "logprobs": true, "top_logprobs": 1,
 "messages": [{"role": "system", "content": "<SYSTEM_PROMPT>"},
              {"role": "user", "content": [{"type": "image_url", "image_url": {"url": "data:image/jpeg;base64,<ภาพย่อด้านยาวสุด 1280 px>"}},
                                           {"type": "text", "text": "Extract the invoice fields as JSON."}]}]}
```

เว็บแปลงคำตอบของ vLLM เป็น `raw` schema เดียวกับข้างล่าง: `text` = `choices[0].message.content` · `logprobs` = token ใน `choices[0].logprobs.content` ที่ซ้อนทับช่วงตัวอักษรของค่า `gross` · `completion_tokens` = `usage.completion_tokens` · prompt ชุดเดียวกับ `ai/common.py` และ `results/train/prompt.md` · mock ตอบเส้นทางนี้ได้ด้วย (ใช้ซ้อมโหมด GPU บนเครื่องเรา)

### คำตอบ (สำเร็จ)

```json
HTTP 200
{ "raw": { "text": "{\"invoice_no\": \"MOCK\", \"invoice_date\": \"MOCK\", \"seller\": \"MOCK\", \"client\": \"MOCK\", \"net\": \"$ 100,00\", \"vat\": \"$ 7,00\", \"gross\": \"$ 107,00\"}",
           "logprobs": [ {"token": "$ 107,00", "logprob": -0.0997} ],
           "completion_tokens": 48 } }
```

ฟิลด์เสริม `served_by` (เฉพาะ mock) ไม่ถูกใช้ · `raw.text` คือข้อความเต็มที่โมเดลตอบ (JSON 1 ก้อนตามลำดับช่อง `invoice_no` · `invoice_date` · `seller` · `client` · `net` · `vat` · `gross` · ช่องที่อ่านไม่ได้ตอบ `null` · ยอดเงินเป็นข้อความตามที่พิมพ์ในใบ) · `raw.logprobs` คือ token ที่ประกอบเป็นค่าของช่อง `gross` เท่านั้น (top 1)

| header ตอบกลับ | ความหมาย |
|---|---|
| `X-Request-Id` | `$request_id` ของ NGINX (hex 32 ตัว) · เว็บบันทึกลง `items.request_id` ตามที่ได้รับ |
| `X-Upstream` | `$upstream_addr` · เมื่อ Failover อาจมีหลายที่อยู่คั่นด้วย `, ` ตัวสุดท้ายคือตัวที่ตอบ ตัวก่อนหน้าคือที่เชื่อมต่อไม่ได้ · Dispatcher บันทึกตัวก่อนหน้าเป็น `upstream_events(ok=false)` และตัวสุดท้ายเป็น `items.upstream` |

### การแปลง raw → answer (`web/lib/problem.js · interpretRaw`)

| ขั้น | วิธี |
|---|---|
| 1 | `raw.text` ต้องเป็น string · ตัดช่องว่างและรั้วโค้ด ```` ```json ```` / ```` ``` ```` ที่ครอบ แล้ว `JSON.parse` · ไม่ใช่ object (หรือเป็น array) หรือ parse ไม่ได้ → `answer = null` |
| 2 | ช่องข้อความ `invoice_no` `invoice_date` `seller` `client`: ตัดช่องว่างหัวท้าย · ข้อความว่างหรือ `null` → `null` |
| 3 | ช่องยอดเงิน `net` `vat` `gross` → `net_c` `vat_c` `gross_c` ด้วย `toCents`: ตัด `$` และช่องว่างทุกตัว → `,` เป็น `.` → ต้องตรง `^-?\d+(\.\d+)?$` มิฉะนั้น `null` → ×100 `Math.round` · ตัวอย่าง `"$ 192,81"` → 19281 · `"$ 8 825,67"` → 882567 |
| 4 | `conf_pct` = ⌊exp(Σ `logprob` ของทุกรายการใน `raw.logprobs`) × 100⌋ จำกัด 0–100 (ไม่มี `logprobs` = 0) · เป็นค่าจากโมเดลจริงเท่านั้น ไม่ให้โมเดลพิมพ์ตัวเลขเอง · mock ส่ง logprob = ln 0.905 → 90.5 → `conf_pct` = 90 |
| 5 | `answer` ผ่านไปคิดสถานะที่ `statusFromAnswer` (R4 → R1 → R2 → R3 แล้วรวมด้วย G7) · `conf_pct` ไม่ถูกใช้ตัดสินสถานะ |

### ความหมายของ Failover และความผิดพลาด

| ค่าตั้งใน NGINX (`nginx/default.conf.template`) | ผล |
|---|---|
| `upstream ai { zone ai 64k; least_conn; server mock-ai-0:8000 max_fails=1 fail_timeout=10s; server mock-ai-1:8000 max_fails=1 fail_timeout=10s; }` | `zone` ทำให้ `least_conn` และจำนวนความล้มเหลวใช้ร่วมกันทุก worker (ไม่มี `zone` ต่าง worker นับแยกกัน) |
| `proxy_next_upstream error timeout non_idempotent; proxy_next_upstream_tries 2;` | เชื่อมต่อ/อ่านล้มเหลว (error/timeout) → NGINX ลอง upstream อีกตัว 1 ครั้งภายในคำขอเดียวกัน (รวม POST) · **HTTP 500 จาก upstream ไม่อยู่ในรายการนี้** จึงส่งต่อถึง Dispatcher เป็นความล้มเหลวและเข้า G5 |
| `proxy_buffering off` | ไม่พักคำตอบใน NGINX จึงส่งต่อสตรีม (โหมด GPU ที่ตอบแบบ SSE) ได้ทันที |
| `proxy_connect_timeout 2s; proxy_read_timeout 60s` | เชื่อมต่อไม่ได้ภายใน 2 วินาทีถือว่า upstream ล้ม |
| `client_max_body_size 8m` | ภาพ ≤ 5 MB ผ่าน (เว็บตรวจ G2 ก่อนอยู่แล้ว) |
| `if ($http_authorization != "Bearer ${AI_API_KEY}") { return 401; }` | ตรวจ API key ทุกคำขอ `/predict` |
| `location = /healthz` | ตอบ `ok` ไม่ต้องใช้ key ไม่เขียนล็อก |

| ผลที่ Dispatcher ได้ | การจัดการ |
|---|---|
| 200 + `raw` แปลงได้ | บันทึกผลและสถานะ |
| 200 แต่ `raw` แปลงไม่ได้ (`raw.text` ไม่ใช่ JSON) | ล้มเหลว (`แปลงคำตอบของโมเดลไม่ได้`) → G5 |
| HTTP ไม่ใช่ 200 (401/500/502/504 …) | ล้มเหลว `HTTP <code>` → G5 |
| เกิน 60 วินาที / เชื่อมต่อไม่ได้ | ล้มเหลว → G5 |

ล็อก NGINX รูปแบบ `hw`: `$request_id|$msec|$upstream_addr|$upstream_response_time|$request_time|$status|$request_method|$uri|${STUDENT_TAG}` เขียนที่ `hw/app/logs/nginx_access.log` (mount ออกนอก container) และ `nginx_error.log` ระดับ `warn`

## 6. Outbox และ Dispatcher (G3 · G4 · G5 · G6)

**ภาพรวม:** ตาราง `items` ทำหน้าที่เป็นทั้งข้อมูลและคิว (Outbox) · Dispatcher เป็น loop 8 ตัวในโปรเซสเว็บ (เริ่มจาก `instrumentation.js`) แต่ละตัววน `pickNext()` → `processItem()` · ไม่มีโบรกเกอร์ข้อความ

| กติกา | วิธีทำ (ไฟล์ · ฟังก์ชัน) |
|---|---|
| **G3** ชุดด่วน ≤ 5 | `lib/rules.js · checkBatch(files, urgent)`: ถ้า `urgent` และจำนวนไฟล์ > 5 → ข้อความผิดพลาด ปฏิเสธทั้งชุด (400) ก่อนเปิดธุรกรรม · ธง `urgent` ทั้งชุดเก็บลง `items.urgent` · `BUG_MODE=1` เปลี่ยนเพดานเป็น 6 |
| **G4** ลำดับ 4 : 1 | `lib/dispatcher.js · pickNext()`: ภายในธุรกรรมล็อกแถว `settings` (`FOR UPDATE`) เพื่อให้ผู้หยิบเรียงทีละตัวและ `seq` ตรงกับลำดับจริง · ถ้ามีรายการปกติ `QUEUED` อยู่และ `consec_urgent ≥ 4` ข้ามด่วนไปหยิบปกติ (แล้วรีเซ็ต `consec_urgent=0`) · มิฉะนั้นหยิบด่วนเก่าสุดก่อน (`consec_urgent+1`) ถ้าไม่มีด่วนจึงหยิบปกติเก่าสุด · `seq` กำหนดเมื่อรายการถูกหยิบครั้งแรกเท่านั้น (`COALESCE(seq, …)`) ไม่เปลี่ยนเมื่อลองซ้ำ · การหยิบแถวใช้ `FOR UPDATE SKIP LOCKED` |
| **G5** ลองซ้ำ 3 ครั้ง | `processItem()`: ทุกครั้งที่หยิบ `attempts+1` และส่ง `X-Attempt` · ถ้าล้มเหลว (รวมกรณี `raw.text` แปลงเป็น JSON ไม่ได้) และ `attempts < 3` ตั้งกลับเป็น `QUEUED` พร้อม `error` (จะถูกหยิบใหม่ตามลำดับ id เดิม) · ถ้า `attempts ≥ 3` ตั้ง `ERROR` · ไม่มีครั้งที่ 4 · การส่งซ้ำโดยผู้ใช้ = ส่งภาพนั้นเป็นชุดใหม่ |
| **G6** เพดาน 429 | `app/api/batches/route.js`: ชุดปกติเปิดธุรกรรม + `pg_advisory_xact_lock(2)` (กันชุดที่ส่งพร้อมกันนับซ้ำ) → นับ P = ปกติที่ `QUEUED`+`PROCESSING` → ถ้า P + n > 200 `ROLLBACK` แล้วตอบ 429 พร้อม `Retry-After = max(60, ⌈(P+n−200)/8⌉×60)` (`lib/rules.js · retryAfter`) · ชุดด่วนข้ามการนับนี้ |

การหยุด/เปิด Dispatcher สำหรับทดสอบ: `POST /api/test/dispatcher {"paused":true|false}` เปลี่ยนค่า `settings.paused` ซึ่ง `pickNext()` อ่านทุกครั้ง · `POST /api/test/reset` หยุด Dispatcher แล้วรอรายการ `PROCESSING` ที่ค้างอยู่ให้จบก่อน (สูงสุด ~10 วินาที) จึงล้างตาราง `items` `overrides` `upstream_events` แล้วตั้ง `paused=0` `consec_urgent=0` `seq=0`

รายงาน (`lib/report.js`): นับต่อแผนกตาม `(created_at AT TIME ZONE 'Asia/Bangkok')::date` จากสถานะสุดท้าย 5 ค่า · `okRateX10 = floor((ok×2000 + d) ÷ (2d))` เมื่อ `d = ok+warn+alert` (ปัดครึ่งขึ้นด้วยจำนวนเต็ม ×10) · แดงเมื่อค่า ×10 < 800 (`PROBLEM.redBelowX10`) · เทียบกับค่าที่ปัดแล้ว (เช่น ค่าจริง 79.96 ปัดเป็น 80.0 จึงไม่แดง)

## 7. ข้อกำหนดของเว็บเพื่อการตรวจ (จากโจทย์กลาง)

### 7.1 การเปิดระบบ

```bash
cd hw/app
cp .env.example .env
docker compose up -d --build
```

- หลังคำสั่งที่ 3 จบ `GET http://127.0.0.1:3430/api/health` ต้องตอบ 200 `{"status":"ok"}` ภายใน 600 วินาที โดยไม่แก้ไฟล์ใด
- `.env.example` (โหมดจำลอง): `AI_MODE=mock` · `ENABLE_TEST_API=1` · `TEST_KEY=hw-test-key` · `BUG_MODE=0` · `MOCK_DELAY_MS=200` · `STUDENT_TAG=hw-14b-xijki3` (ค่าชั่วคราว จะเปลี่ยนเป็น `hw-14b-<nonce6>` เมื่อได้ nonce) · `AI_API_KEY=hw-mock-key`
- service ใน `docker-compose.yml`: `web` · `db` · `nginx` · `mock-ai-0` · `mock-ai-1`
- พอร์ต: เว็บ **3430** (เปิดออกเครื่อง) · NGINX 8080 · mock-ai 8000 · PostgreSQL 5432 (สามส่วนหลังอยู่ในเครือข่ายภายใน compose ไม่เปิดออก)
- NGINX ใช้ `least_conn` + Failover และเขียนล็อกที่ `hw/app/logs/nginx_access.log`
- ชุด 30 รายการต้องได้สถานะสุดท้ายครบภายใน 60 วินาที

### 7.2 บัญชีทดสอบ (รหัสผ่านทุกบัญชี `Hw-test-pass` · ใช้ได้เฉพาะโหมดจำลอง)

| ชื่อผู้ใช้ | บทบาท | หน่วยงาน |
|---|---|---|
| `staff1` | ผู้ส่งงาน | `U1` (แผนกจัดซื้อ) |
| `staff2` | ผู้ส่งงาน | `U2` (แผนกคลังสินค้า) |
| `reviewer1` | ผู้ตรวจทาน | ทุกหน่วยงาน |
| `admin1` | ผู้ดูแลระบบ | — |

โหมด GPU: ไม่สร้างบัญชีถ้าไม่ตั้ง `SEED_PASSWORD` (ไม่มีรหัสผ่านตั้งต้น)

### 7.3 ตัวประมวลผลจำลองและ API สำหรับทดสอบ

- `mock-ai-0` / `mock-ai-1` ใช้ API contract เดียวกับฝั่ง GPU (ข้อ 5) · ผลมาจากชื่อไฟล์ `n<net_c>_v<vat_c>_g<gross_c>_m<M>` (มีข้อความต่อท้ายได้ เช่น `n10000_v700_g10700_m0_a.jpg` · ชื่อไม่ตรงรูปแบบ = `n10000_v700_g10700_m0`) · `g0` = `gross` เป็น `null` · `m<M>` = ให้ M ช่องแรกตามลำดับ `invoice_no` → `invoice_date` → `seller` → `client` เป็น `null` ช่องที่เหลือเป็น `MOCK` · `conf_pct` = 90 · หน่วงเวลา `MOCK_DELAY_MS` ms ต่อรายการ · ยอดเงินในคำตอบเขียนรูปแบบ `$ <ดอลลาร์>,<เซนต์ 2 หลัก>` (เช่น 10700 → `$ 107,00`)
- ชื่อไฟล์มีคำว่า `poison` → HTTP 500 ทุกครั้ง · มี `fail2` → HTTP 500 ใน 2 ครั้งแรก (`X-Attempt` < 3) แล้วตอบปกติครั้งที่ 3 (ทดสอบ G5)
- API ทดสอบ (เปิดเมื่อ `ENABLE_TEST_API=1` · ต้องมี header `X-Test-Key: hw-test-key` · ไม่ตรง → 403)

| API | ผล |
|---|---|
| `POST /api/test/reset` | ล้างรายการ ผล ประวัติแก้ผล และเหตุการณ์ upstream (รายงานคำนวณจากรายการจึงหายไปด้วย) · คงบัญชีผู้ใช้ · ตั้ง `paused=0` · ตั้ง `seq` กลับเป็น 0 |
| `POST /api/test/dispatcher` body `{"paused": true}` / `{"paused": false}` | หยุด/เปิด Dispatcher |

### 7.4 หน้าเว็บและ `data-testid`

| หน้า | เส้นทาง | `data-testid` | ผู้ที่เข้าได้ |
|---|---|---|---|
| เข้าสู่ระบบ | `/login` | `login-username` · `login-password` · `login-submit` · `login-error` | ทุกคน |
| ส่งงาน | `/submit` | `submit-files` (input file หลายไฟล์) · `submit-urgent` · `submit-send` · `submit-error` · (`submit-ok` ข้อความสำเร็จ เพิ่มเอง) | ผู้ส่งงาน |
| ผล | `/results` | `result-row` · `override-open` (เห็นเฉพาะผู้ตรวจทาน เมื่อรายการไม่ใช่ `QUEUED`/`PROCESSING`) | ผู้ส่งงาน (เฉพาะแผนกตน) · ผู้ตรวจทาน |
| แก้ผล | กล่องโต้ตอบ | `override-status` (select) · `override-reason` · `override-submit` · `override-error` | ผู้ตรวจทาน |
| รายงานรายวัน | `/report` | `report-date` · `report-row` · `report-export-csv` | ผู้ตรวจทาน |
| สถานะระบบ | `/telemetry` | `telemetry-pending` · `upstream-row` | ผู้ดูแลระบบ (และผู้ตรวจทาน ตามโค้ดปัจจุบัน) |
| ทุกหน้า | — | `build-stamp` (ท้ายหน้า: `STUDENT_TAG` · `AI_MODE` · commit สั้น · เวลา UTC · โหมด GPU เพิ่ม `instance <id>`) | — |

| องค์ประกอบ | แอตทริบิวต์ |
|---|---|
| `result-row` | `data-item` (ชื่อไฟล์) · `data-unit` · `data-urgent` (`true`/`false`) · `data-status` · `data-original-status` · `data-seq` (ว่างเมื่อยังไม่ถูกหยิบ) · `data-attempts` (0–3) · `data-upstream` · `data-request-id` |
| `report-row` | `data-unit` · `data-ok-rate` (`90.0` หรือ `NA`) · `data-alert` (`red`/`none`) · `data-total` · `data-n-ok` · `data-n-warn` · `data-n-alert` · `data-n-invalid` · `data-n-error` |
| `upstream-row` | `data-upstream` (ค่าเดียวกับ `X-Upstream`) · `data-state` (`up`/`down`) · `data-count` |

กติกาของหน้า: `/results` แสดงทุกรายการที่มีสิทธิ์เห็นในหน้าเดียว ไม่แบ่งหน้า (โค้ดดึงสูงสุด 1,000 แถว รายการใหม่อยู่บน) · `/report` เปิดมาเป็นวันนี้ตามเวลา Asia/Bangkok · `total` = จำนวนรายการที่ได้สถานะสุดท้ายแล้ว (`OK`+`WARN`+`ALERT`+`INVALID`+`ERROR`) · คำขอที่ถูกปฏิเสธแสดงข้อความใน `submit-error`/`override-error` และไม่บันทึกรายการใดในชุดนั้น · G6 ตอบ 429 + `Retry-After` ที่ API `POST /api/batches` · ผู้ใช้ที่ไม่มีสิทธิ์ถูกพากลับ `/login` (หน้า) หรือได้ 401/403 (API)

`data-state` ของ upstream (`GET /api/telemetry`): `down` เมื่อเหตุการณ์ล่าสุดของ upstream นั้นล้มเหลว หรือไม่มีคำตอบสำเร็จใน 30 วินาทีล่าสุดขณะที่ upstream อื่นมี · `data-count` = จำนวนรายการที่ `upstream` นั้นตอบ (ไม่นับ `ERROR`) ตั้งแต่ reset

### 7.5 สิ่งที่ชุดทดสอบของผู้สอนตรวจ (V1–V17)

| รหัส | ทดสอบอะไร | กติกา |
|---|---|---|
| V1 | เปิดระบบ · `/api/health` · ล็อกอิน 4 บัญชี · รหัสผิดเข้าไม่ได้ · รายการปกติได้ `OK` | — |
| V2–V5 | ค่าขอบ 3 จุดตามตารางในไฟล์โจทย์ | R1 · R2 · R3 · R4 |
| V6 | หลายเงื่อนไขชนกัน | G7 |
| V7 | ชุด 30/31 · ขนาดไฟล์พอดี/เกิน | G1 · G2 |
| V8 | ชุดด่วน 5 รับ · 6 ปฏิเสธ · `data-urgent` | G3 |
| V9 | หยุด Dispatcher → ปกติ 10 + ด่วน 5 + 5 → เปิด → ตรวจ `data-seq` | G4 |
| V10 | `fail2` · `poison` · รายการอื่นไม่กระทบ | G5 |
| V11 | ค้าง 200 รับ · 201 → 429 + `Retry-After: 60` · ชุดด่วนยังรับ | G6 |
| V12 | แก้ผล: สิทธิ์ · เหตุผล 9/10/11 · สถานะเดิมยังอยู่ | G8 |
| V13 | อัตราปกติ · สีแดง · ไม่นับ `INVALID` · เปลี่ยนตามการแก้ผล · CSV | G9 · G10 · G11 |
| V14 | `staff2` ไม่เห็น `U1` · `admin1` ส่ง/แก้ไม่ได้ · `staff1` เปิด `/telemetry` ไม่ได้ | G12 |
| V15 | ส่ง 30 รายการ → `upstream-row` 2 แถว `data-count` > 0 | — |
| V16 | หยุด `mock-ai-1` 10 วินาที → ส่ง 20 → ไม่มี `ERROR` | — |
| V17 | `BUG_MODE=1` แล้วชุดทดสอบไม่ผ่านอย่างน้อย 3 กติกา | — |

## 8. โหมด `BUG_MODE`

ตั้ง `BUG_MODE=1` ใน `hw/app/.env` แล้วเปิดระบบใหม่ (`docker compose up -d --build`) จะทำให้กติกา **3 ข้อ** ผิดที่ค่าขอบ: **R1** (ส่วนต่าง D = 2 ได้ `OK` แทน `ALERT`) · **R2** (`gross_c` = 1,000,000 พอดีได้ `OK` แทน `WARN`) · **G3** (ชุดด่วน 6 รูปถูกรับ) · `BUG_MODE=0` หรือไม่ตั้ง ระบบทำงานถูกทุกข้อ · โค้ดอ่านค่าผ่าน `lib/config.js` (`cfg.bug`) ไปยัง `lib/problem.js` (`statusFromAnswer(answer, cfg.bug)`) และ `lib/rules.js` · รายละเอียดตำแหน่งและวิธีที่ชุดทดสอบจับได้อยู่ใน [BUGS-SECRET.md](BUGS-SECRET.md) (เอกสารลับสำหรับผู้ตรวจ) · ห้ามให้หน้าเว็บ ล็อก หรือข้อความตอบกลับบอกใบ้ว่าอยู่ในโหมดนี้ (ข้อความ G3 ยังพิมพ์ "ไม่เกิน 5 รูป" ทั้งสองโหมด)
