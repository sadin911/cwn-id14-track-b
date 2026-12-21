"""M1: ดาวน์โหลด katanaml-org/invoices-donut-data-v1 (Hugging Face · สาธารณะ) → บันทึกภาพต้นฉบับ + เฉลย · split.json · DATA-CARD.md
ใช้ split train 425 และ validation 50 ทั้งหมด · ไม่แตะ split test
usage: python make_split.py /workspace/data/invoices ~/hw/results/train"""
import io, json, sys
from collections import Counter
from pathlib import Path

from datasets import load_dataset

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import IMAGE_SIZE, sha256_bytes, status_from_answer, tag, target_from_gt, target_text, truth_from_target  # noqa: E402

dst, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
split, stats = {}, {}
for key, hf in (("train", "train"), ("val", "validation")):
    ds = load_dataset("katanaml-org/invoices-donut-data-v1", split=hf)
    d = dst / key; d.mkdir(parents=True, exist_ok=True); rows = []; st = Counter(); nulls = Counter()
    for ex in ds:
        buf = io.BytesIO(); ex["image"].convert("RGB").save(buf, "JPEG", quality=95); b = buf.getvalue()
        h = sha256_bytes(b); iid = h[:12]
        (d / f"{iid}.jpg").write_bytes(b)
        t = target_from_gt(ex["ground_truth"]); tr = truth_from_target(t)
        rows.append({"id": iid, "sha256": h, "target": target_text(t), "truth": tr})
        st[status_from_answer(tr)] += 1; nulls.update(k for k, v in t.items() if v is None)
    (d / "labels.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows))
    split[key] = [{"id": r["id"], "sha256": r["sha256"]} for r in rows]
    stats[key] = {"n": len(rows), "status_of_truth": dict(st), "null_fields": dict(nulls), "image": f"{ex['image'].size[0]}x{ex['image'].size[1]}"}
assert len(split["train"]) == 425 and len(split["val"]) == 50, "จำนวนไม่ตรงโจทย์"
(out / "split.json").write_text(json.dumps(split))
(out / "DATA-CARD.md").write_text(f"""# DATA-CARD · {tag()}

| เรื่อง | ค่า |
|---|---|
| Dataset | katanaml-org/invoices-donut-data-v1 (Hugging Face · MIT) |
| Training Set | split `train` {stats['train']['n']} ใบ (ใช้ทั้งหมด) |
| Validation Set | split `validation` {stats['val']['n']} ใบ (ใช้เลือก checkpoint) |
| Test Set | split `test` 26 ใบ — ไม่ใช้ |
| ขนาดภาพต้นฉบับ | {stats['train']['image']} · ย่อด้านยาวสุดเป็น {IMAGE_SIZE} px ก่อนส่งให้โมเดล (`image_size`) |
| สถานะตามกติกา R1–R4 ของเฉลย | train {stats['train']['status_of_truth']} · val {stats['val']['status_of_truth']} |
| ช่องที่เป็น null ในเฉลย | train {stats['train']['null_fields'] or 'ไม่มี'} · val {stats['val']['null_fields'] or 'ไม่มี'} |

## การแปลงเฉลยเป็นคำตอบเป้าหมาย

- `invoice_no` · `invoice_date` จาก `gt_parse.header` ตามเดิม
- `seller` · `client` ใน Dataset มีชื่อต่อด้วยที่อยู่ → ตัดที่ตัวเลขแรกที่ขึ้นคำใหม่ ให้เหลือชื่ออย่างเดียวตามตัวอย่างในไฟล์โจทย์ (2 ช่องนี้ไม่ใช้คิดตัวชี้วัด แต่ใช้คิด M ของ R3)
- `net` · `vat` · `gross` = `total_net_worth` · `total_vat` · `total_gross_worth` เป็นข้อความตามที่พิมพ์ · แปลงเป็นเซนต์ตามหัวข้อ 2 ของไฟล์โจทย์
""")
print(json.dumps(stats, indent=1, ensure_ascii=False))
