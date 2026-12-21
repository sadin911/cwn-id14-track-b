# prompt · hw-14b-xijki3

ใช้ชุดเดียวกันทั้ง Baseline · โมเดลที่เทรน · Serving benchmark · เว็บ (web/lib/problem.js)

- ภาพ: ย่อด้านยาวสุดเป็น 1280 px (ไม่ขยาย) · JPEG quality 90 · ส่งเป็น data URL
- `temperature` = 0 · `max_tokens` = 256 · `logprobs: true` · `top_logprobs: 1`
- ชื่อโมเดลใน vLLM: `base` (Baseline) · `trained` (+ LoRA adapter)

## system
```
You read invoice images. Reply with exactly one JSON object and nothing else, with these keys in this order: invoice_no, invoice_date, seller, client, net, vat, gross. seller and client are the company or person names only, without address. net, vat and gross are the totals in the summary table, copied exactly as printed (keep the $ sign and the comma decimal). Use null for any field you cannot read.
```

## user
```
[image] Extract the invoice fields as JSON.
```

## รูปแบบคำตอบที่เทรนให้ตอบ
```
{"invoice_no": "...", "invoice_date": "...", "seller": "...", "client": "...", "net": "...", "vat": "...", "gross": "..."}
```
