# RUNBOOK · ข้อ 3 InvoiceFlow บนเครื่องที่เช่า (เครดิตจำกัด → ทำตามลำดับ ไม่ลองผิดลองถูกบนเครื่อง)

| ช่วง (PHASE) | คำสั่ง | เวลาประมาณ |
|---|---|---|
| setup | `pip install -r requirements.txt` · clone `evidence-live` · เปิด `recorder.py` · ดาวน์โหลด `Qwen/Qwen3-VL-2B-Instruct` ล่วงหน้า (`huggingface-cli download`) | 10–15 นาที |
| data | `python train/make_split.py /workspace/data/invoices ~/hw/results/train` (ดึงจาก Hugging Face · ไม่ต้องใช้ token) | 2 นาที |
| train | `CUDA_VISIBLE_DEVICES=0 python train/train.py --data /workspace/data/invoices --out ~/hw/results/train --weights ~/hw/weights --epochs 4` (หยุดเองเมื่อเกิน 50 นาที · เก็บ adapter ของ epoch ที่ acc_all บน validation ดีที่สุด) · timelapse ทุก 20 วินาที | 20–40 นาที |
| serve | `bash serve/cluster.sh up c3` → เว็บบนเครื่องเรา `AI_MODE=gpu` (SSH tunnel 8080) ส่ง 10 รายการแรกของ ORDER | 5 นาที |
| eval | ไม่ต้องสลับโมเดล: vLLM ให้บริการทั้ง `base` (Baseline) และ `trained` · `python eval/eval.py --set hidden --model baseline ...` · `--model trained` · `--set val` ทั้ง 2 โมเดล | 5 นาที |
| load | `cluster.sh up c1` → `loadgen.py --config c1` · `up c2` → `--config c2` · `up c3` → `--config c3` | 20–30 นาที |
| failover | `python loadgen/loadgen.py --failover --users <⌊capacity_c3 × 0.5⌋> --stop-cmd "bash serve/cluster.sh kill-gpu 1" ...` | 2 นาที |
| teardown | `python loadgen/summarize.py ... > summary.json` · รวม timelapse · คัดลอก `~/hw/results/` กลับ · รอ recorder push · **ลบเครื่อง** | 10 นาที |

## ค่าที่ล็อกไว้

- `image_size` = 1280 (ด้านยาวสุด · ไม่ขยาย · JPEG 90) — ทดสอบบนเครื่องเรา: Baseline อ่านถูก 2/3 ใบที่ 1280 แต่ 1/3 ใบที่ 896 (อ่านตัวเลขผิด)
- `max_tokens` 256 · `temperature` 0 · `logprobs: true` · `top_logprobs: 1` · prompt ใน `common.py` = `web/lib/problem.js`
- `conf_pct` จาก token ที่ซ้อนทับค่าของ `gross` เท่านั้น (โมเดลไม่พิมพ์ความมั่นใจเอง)
- API key อยู่ใน `~/hw/api_key.env` และ `/root/hw/secrets/api_key_map.conf` · ไม่อยู่ใน nginx.conf ที่ส่ง

## ซ้อมแล้ว (2026-12-21 บนเครื่องเรา · ไม่ใช่หลักฐาน)

- make_split.py กับ Dataset จริง: train 425 · validation 50 · ไม่แตะ test
- train.py บน Mac (MPS) 4 ภาพ 2 epoch: ได้ train-log / val-log / adapter / adapter.tar.gz / curves.png / prompt.md / model-card.json
- cluster.sh + eval.py + loadgen.py (stream) + failover ใน container nginx:1.27 กับ fake_vllm.py: request_id ทุกคำขอพบในล็อก · เวลาต่างจาก `$msec` ≤ 5 ms · failover ช่วง 40–90 วินาที error = 0 · ไม่มี key → 401
- เว็บ `AI_MODE=gpu` กับภาพใบแจ้งหนี้จริง 6 ใบผ่าน NGINX → `/v1/chat/completions` (mock ตอบแบบ vLLM): สถานะถูกทุกกติกา · logprobs มาจาก token ของ gross
- ยังไม่ได้ซ้อม: vLLM จริงบน CUDA (ชื่อ `trained` ผ่าน `--lora-modules`) · udocker บน Vast

## ของจากผู้สอน (t0_kit · ได้รับ 2026-12-21)

- `recorder.py` รุ่น 1.0-rc1 · sha256 `954d3c36115e00a9f0d90f5f1024283e3d6addc6126e3ac0ead50517545d4f3a` (ตรวจแล้วตรง) · **ห้ามแก้**
- ชุดวัดผลลับ 26 ใบ · sha256 ทุกไฟล์ตรง `manifest.csv` แล้ว · commit เฉพาะ `hw/results/quality/manifest.csv` · ไฟล์ input ไม่ commit
- image: `pytorch/pytorch:<รุ่น>-cuda12.x-cudnn9-runtime` (ไม่ใช้ `vastai/pytorch`) · ตรวจ `python3 -c "import torch;print(torch.cuda.is_available(), torch.cuda.device_count())"` ต้องได้ `True 2`

## คำสั่งบนเครื่องที่เช่า (ตามลำดับ)

```bash
mkdir -p ~/hw/results && echo setup > ~/hw/PHASE
export GH_EVIDENCE_TOKEN=github_pat_...   # พิมพ์ใน shell ไม่เขียนลงไฟล์
git clone --branch evidence-live --single-branch https://x-access-token:$GH_EVIDENCE_TOKEN@github.com/sadin911/cwn-id14-track-b.git ~/evidence
nohup python3 recorder.py --nonce "$NONCE" --examinee 14b --repo ~/evidence --watch ~/hw/results --phase-file ~/hw/PHASE > ~/recorder.log 2>&1 &
head -1 ~/recorder.log          # ถ้าขึ้น instance_id=None ให้เปิดใหม่พร้อม --instance-id <id>
# วาง vast_instance_start.json (ผลของ show instance --raw ที่ลบ extra_env · jupyter_token · onstart · ssh_key แล้ว) ที่ ~/evidence/evidence/live/
# ก่อนเริ่มแต่ละช่วง: echo train > ~/hw/PHASE · eval · load · failover · teardown
# weights ของ Release ต้องอยู่ใน ~/hw/results/train/weights/ ก่อน teardown (train.py คัดลอกให้แล้ว)
# ปิดงาน: kill <pid ของ recorder> (ไม่ใช้ -9) แล้วรอ ~/recorder.log ขึ้น "exit on signal ... final_push=ok" ก่อนลบเครื่อง
```
