"""M2: LoRA บน Qwen/Qwen3-VL-2B-Instruct (ไม่แตะ vision encoder) ด้วย split train 425 ใบ · 1 GPU · ≤ 60 นาที · seed จาก nonce
บันทึก: train-log.csv (ทุก optimizer step) · val-log.csv (ทุก epoch: val_loss + val_metric = acc_all บน validation แบบ greedy)
        adapter ของ epoch ที่ acc_all ดีที่สุด → ~/hw/weights/adapter · adapter.tar.gz · train-config.json · model-card.json · curves.png · prompt.md

usage: CUDA_VISIBLE_DEVICES=0 python train.py --data /workspace/data/invoices --out ~/hw/results/train --weights ~/hw/weights --epochs 4
"""
import argparse, csv, json, math, os, random, shutil, sys, tarfile, time
from pathlib import Path

import torch
from PIL import Image
from transformers import AutoProcessor, Qwen3VLForConditionalGeneration, get_cosine_schedule_with_warmup
from peft import LoraConfig, get_peft_model

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import (BASE_MODEL, IMAGE_SIZE, MAX_TOKENS, SYSTEM_PROMPT, USER_PROMPT, answer_from_raw, metrics, resize_jpeg,  # noqa: E402
                    seed, sha256_bytes, tag, utc_ms)

ap = argparse.ArgumentParser()
ap.add_argument("--data", required=True); ap.add_argument("--out", required=True); ap.add_argument("--weights", required=True)
ap.add_argument("--epochs", type=int, default=4); ap.add_argument("--batch", type=int, default=8); ap.add_argument("--grad-accum", type=int, default=1)
ap.add_argument("--lr", type=float, default=2e-4); ap.add_argument("--rank", type=int, default=16)
ap.add_argument("--budget-min", type=float, default=50.0)
ap.add_argument("--limit", type=int, default=0)        # ซ้อมบนเครื่องเราเท่านั้น: ใช้แค่ N ภาพแรกของแต่ละชุด
a = ap.parse_args()
TAG, SEED = tag(), seed()
random.seed(SEED); torch.manual_seed(SEED)
dev = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
out, W = Path(a.out), Path(a.weights); out.mkdir(parents=True, exist_ok=True); W.mkdir(parents=True, exist_ok=True)


def load(split):
    rows = [json.loads(l) for l in open(Path(a.data) / split / "labels.jsonl")]
    rows = rows[: a.limit] if a.limit else rows
    for r in rows:
        import io
        r["image"] = Image.open(io.BytesIO(resize_jpeg((Path(a.data) / split / f"{r['id']}.jpg").read_bytes(), IMAGE_SIZE))).convert("RGB")
    return rows


train_rows, val_rows = load("train"), load("val")
proc = AutoProcessor.from_pretrained(BASE_MODEL)
proc.tokenizer.padding_side = "right"
model = Qwen3VLForConditionalGeneration.from_pretrained(BASE_MODEL, dtype=torch.bfloat16).to(dev)
model.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
model.enable_input_require_grads()
lora = LoraConfig(r=a.rank, lora_alpha=2 * a.rank, lora_dropout=0.05, bias="none", task_type="CAUSAL_LM",
                  target_modules=r".*language_model.*\.(q_proj|k_proj|v_proj|o_proj|gate_proj|up_proj|down_proj)")
model = get_peft_model(model, lora)
model.print_trainable_parameters()
ASSIST = proc.tokenizer.encode("<|im_start|>assistant\n", add_special_tokens=False)


def msgs(img, target=None):
    m = [{"role": "system", "content": [{"type": "text", "text": SYSTEM_PROMPT}]},
         {"role": "user", "content": [{"type": "image", "image": img}, {"type": "text", "text": USER_PROMPT}]}]
    if target is not None:
        m.append({"role": "assistant", "content": [{"type": "text", "text": target}]})
    return m


def batch_inputs(rows, with_target=True):
    texts = [proc.apply_chat_template(msgs(r["image"], r["target"] if with_target else None), tokenize=False,
                                      add_generation_prompt=not with_target) for r in rows]
    enc = proc(text=texts, images=[r["image"] for r in rows], return_tensors="pt", padding=True)
    if with_target:   # loss เฉพาะ token คำตอบ: ตัดทุกอย่างจนถึง "<|im_start|>assistant\n" ครั้งสุดท้าย + padding
        labels = enc["input_ids"].clone()
        for i, ids in enumerate(enc["input_ids"].tolist()):
            start = max(j for j in range(len(ids) - len(ASSIST) + 1) if ids[j:j + len(ASSIST)] == ASSIST) + len(ASSIST)
            labels[i, :start] = -100
        labels[enc["attention_mask"] == 0] = -100
        enc["labels"] = labels
    return {k: v.to(dev) for k, v in enc.items()}


@torch.no_grad()
def validate():
    model.eval(); losses = []; preds = []
    for i in range(0, len(val_rows), a.batch):
        rs = val_rows[i:i + a.batch]
        losses.append(float(model(**batch_inputs(rs)).loss))
        proc.tokenizer.padding_side = "left"
        enc = batch_inputs(rs, with_target=False)
        gen = model.generate(**enc, max_new_tokens=MAX_TOKENS, do_sample=False)
        proc.tokenizer.padding_side = "right"
        for r, g in zip(rs, gen[:, enc["input_ids"].shape[1]:]):
            text = proc.tokenizer.decode(g, skip_special_tokens=True)
            preds.append({"answer": answer_from_raw({"text": text, "logprobs": []}), "truth": r["truth"]})
    model.train()
    return sum(losses) / len(losses), metrics(preds)["acc_all"]


tlog = open(out / "train-log.csv", "w", newline=""); tw = csv.writer(tlog); tw.writerow(["tag", "ts_utc", "step", "epoch", "train_loss", "lr", "gpu_mem_mb"])
vlog = open(out / "val-log.csv", "w", newline=""); vw = csv.writer(vlog); vw.writerow(["tag", "ts_utc", "epoch", "step", "val_loss", "val_metric"])
steps_per_epoch = math.ceil(len(train_rows) / (a.batch * a.grad_accum))
opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=a.lr, weight_decay=0.0)
sched = get_cosine_schedule_with_warmup(opt, max(1, int(0.05 * steps_per_epoch * a.epochs)), steps_per_epoch * a.epochs)
T0 = time.time(); STARTED = utc_ms(); step = 0; best = (-1.0, 0); done_epochs = 0
model.train()
for ep in range(1, a.epochs + 1):
    order = list(range(len(train_rows))); random.Random(SEED + ep).shuffle(order)
    for s in range(steps_per_epoch):
        opt.zero_grad(set_to_none=True); tot = 0.0
        for g in range(a.grad_accum):
            idx = order[(s * a.grad_accum + g) * a.batch:(s * a.grad_accum + g + 1) * a.batch]
            if not idx:
                continue
            loss = model(**batch_inputs([train_rows[i] for i in idx])).loss / a.grad_accum
            loss.backward(); tot += float(loss)
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0); opt.step(); sched.step(); step += 1
        mem = torch.cuda.max_memory_reserved() / 2**20 if dev == "cuda" else 0
        tw.writerow([TAG, utc_ms(), step, ep, f"{tot:.6f}", f"{sched.get_last_lr()[0]:.8f}", f"{mem:.0f}"])
        if step % 10 == 0:
            tlog.flush(); print(f"[progress] epoch {ep} step {step}/{steps_per_epoch * a.epochs} loss={tot:.4f} elapsed={(time.time() - T0) / 60:.1f}min", flush=True)
    vl, acc = validate(); done_epochs = ep
    vw.writerow([TAG, utc_ms(), ep, step, f"{vl:.6f}", f"{acc:.1f}"]); vlog.flush()
    print(f"[val] epoch {ep} val_loss={vl:.4f} acc_all={acc:.1f} elapsed={(time.time() - T0) / 60:.1f}min", flush=True)
    if acc > best[0]:
        best = (acc, ep); shutil.rmtree(W / "adapter", ignore_errors=True); model.save_pretrained(W / "adapter")
    if (time.time() - T0) / 60 > a.budget_min and ep < a.epochs:
        print(f"[train] budget {a.budget_min} min reached → stop after epoch {ep}", flush=True); break
train_seconds = time.time() - T0
tlog.close(); vlog.close()
cfgj = json.loads((W / "adapter" / "adapter_config.json").read_text()); cfgj["base_model_name_or_path"] = BASE_MODEL
(W / "adapter" / "adapter_config.json").write_text(json.dumps(cfgj, indent=2))
with tarfile.open(W / "adapter.tar.gz", "w:gz") as tf:
    tf.add(W / "adapter", arcname="adapter")
(out / "weights").mkdir(exist_ok=True)   # recorder ต้องเห็น sha256 ของ asset ใน Release ใต้ ~/hw/results/train/weights/ ก่อน teardown (K5)
shutil.copy(W / "adapter.tar.gz", out / "weights" / "adapter.tar.gz")
blob = (W / "adapter.tar.gz").read_bytes()
(out / "model-card.json").write_text(json.dumps({"tag": TAG, "base_model": BASE_MODEL, "train_seconds": round(train_seconds, 1), "best_epoch": best[1],
                                                 "files": [{"name": "adapter.tar.gz", "sha256": sha256_bytes(blob), "bytes": len(blob)}]}, indent=2))
(out / "train-config.json").write_text(json.dumps({
    "tag": TAG, "base_model": BASE_MODEL, "method": "lora", "seed": SEED, "lora_rank": a.rank, "lora_alpha": 2 * a.rank, "lora_dropout": 0.05,
    "lora_targets": "language model q k v o gate up down (vision encoder frozen)", "epochs": done_epochs, "epochs_planned": a.epochs,
    "batch_size": a.batch * a.grad_accum, "learning_rate": a.lr, "scheduler": "cosine · warmup 5%", "optimizer": "AdamW", "image_size": IMAGE_SIZE,
    "image_size_rule": "ด้านยาวสุด (พิกเซล) · ไม่ขยาย · JPEG quality 90", "max_tokens": MAX_TOKENS, "temperature": 0, "gpus": 1, "dtype": "bfloat16",
    "selected_checkpoint": f"adapter ของ epoch {best[1]} (acc_all บน validation สูงสุด {best[0]})", "baseline": "โมเดลตั้งต้นไม่ใส่ adapter",
    "total_optimizer_steps": step, "train_seconds": round(train_seconds, 1), "started_utc": STARTED, "finished_utc": utc_ms(),
    "device": torch.cuda.get_device_name(0) if dev == "cuda" else dev,
    "splits_used": {"train": f"train ({len(train_rows)})", "val": f"validation ({len(val_rows)})", "test": "not used"}}, indent=2, ensure_ascii=False))
(out / "prompt.md").write_text(f"""# prompt · {TAG}

ใช้ชุดเดียวกันทั้ง Baseline · โมเดลที่เทรน · Serving benchmark · เว็บ (web/lib/problem.js)

- ภาพ: ย่อด้านยาวสุดเป็น {IMAGE_SIZE} px (ไม่ขยาย) · JPEG quality 90 · ส่งเป็น data URL
- `temperature` = 0 · `max_tokens` = {MAX_TOKENS} · `logprobs: true` · `top_logprobs: 1`
- ชื่อโมเดลใน vLLM: `base` (Baseline) · `trained` (+ LoRA adapter)

## system
```
{SYSTEM_PROMPT}
```

## user
```
[image] {USER_PROMPT}
```

## รูปแบบคำตอบที่เทรนให้ตอบ
```
{{"invoice_no": "...", "invoice_date": "...", "seller": "...", "client": "...", "net": "...", "vat": "...", "gross": "..."}}
```
""")
try:
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    t = list(csv.DictReader(open(out / "train-log.csv"))); v = list(csv.DictReader(open(out / "val-log.csv")))
    fig, ax = plt.subplots(1, 2, figsize=(11, 4))
    ax[0].plot([int(r["step"]) for r in t], [float(r["train_loss"]) for r in t], lw=.7, label="train_loss (step)")
    ax[0].plot([int(r["step"]) for r in v], [float(r["val_loss"]) for r in v], "o-", label="val_loss (epoch)"); ax[0].legend(); ax[0].set_xlabel("step")
    ax[1].plot([int(r["epoch"]) for r in v], [float(r["val_metric"]) for r in v], "o-"); ax[1].set_title("val acc_all (%)"); ax[1].set_xlabel("epoch")
    fig.suptitle(TAG); fig.tight_layout(); fig.savefig(out / "curves.png", dpi=110)
except Exception as e:
    print("curves.png:", e)
print(f"[done] {done_epochs} epochs · {train_seconds / 60:.1f} min · best epoch {best[1]} acc_all={best[0]}", flush=True)
