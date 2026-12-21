"""วัดคุณภาพผ่าน NGINX (http://127.0.0.1:8080/v1/chat/completions) · 1 คำขอต่อ 1 รายการ · ส่งพร้อมกัน 4 · ตามลำดับ ORDER
  --set hidden : ชุดวัดผลลับ → results/quality/{baseline_predictions,predictions}.jsonl
  --set val    : validation 50 ใบ (มีเฉลย) → results/train/val_predictions.jsonl (baseline + trained ในไฟล์เดียว) + val_summary.json
--model baseline เรียกชื่อ "base" · --model trained เรียกชื่อ "trained" ของ vLLM ตัวเดียวกัน
"""
import argparse, asyncio, json, os, sys, time
from pathlib import Path

import aiohttp

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import (SERVED_BASE, SERVED_TRAINED, answer_from_raw, chat_body, metrics, order, raw_from_completion, read_manifest,  # noqa: E402
                    resize_jpeg, tag, utc_ms, write_jsonl)


def find(d: Path, iid: str) -> Path:
    for ext in (".jpg", ".jpeg", ".png", ""):
        if (d / f"{iid}{ext}").exists():
            return d / f"{iid}{ext}"
    raise FileNotFoundError(iid)


async def send(s, url, key, iid, jpeg, model, served, tg):
    t_send = time.time(); status = 0; raw = {}; err = None; rid = ups = None
    try:
        async with s.post(url, json=chat_body(jpeg, served), headers={"Authorization": f"Bearer {key}"}) as r:
            status, rid, ups = r.status, r.headers.get("X-Request-Id"), r.headers.get("X-Upstream")
            body = await r.text()
            if status == 200:
                raw = raw_from_completion(json.loads(body))
            else:
                err = f"HTTP {status}"
    except asyncio.TimeoutError:
        err = "timeout"
    except (aiohttp.ClientError, json.JSONDecodeError, KeyError) as e:
        err = type(e).__name__
    t_recv = time.time()
    ans = answer_from_raw(raw) if raw else None
    if raw and ans is None:
        err = "แปลง JSON ของโมเดลไม่ได้"
    return {"tag": tg, "id": iid, "model": model, "request_id": rid, "x_upstream": ups, "t_send": utc_ms(t_send), "t_recv": utc_ms(t_recv),
            "status": status, "raw": raw, "answer": ans, "error": err}


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--set", choices=["hidden", "val"], required=True); ap.add_argument("--model", choices=["baseline", "trained"], required=True)
    ap.add_argument("--url", default="http://127.0.0.1:8080/v1/chat/completions")
    ap.add_argument("--manifest"); ap.add_argument("--items"); ap.add_argument("--data"); ap.add_argument("--split")
    ap.add_argument("--out", required=True); ap.add_argument("--concurrency", type=int, default=4)
    a = ap.parse_args()
    key = os.environ.get("AI_API_KEY") or sys.exit("ตั้ง AI_API_KEY ก่อน")
    tg = os.environ.get("STUDENT_TAG") or tag(); served = SERVED_BASE if a.model == "baseline" else SERVED_TRAINED
    truth = None
    if a.set == "hidden":
        ids = order(read_manifest(a.manifest)); paths = {i: find(Path(a.items), i) for i in ids}
    else:
        labels = {json.loads(l)["id"]: json.loads(l) for l in open(Path(a.data) / "val" / "labels.jsonl")}
        ids = order([v["id"] for v in json.load(open(a.split))["val"]]); paths = {i: Path(a.data) / "val" / f"{i}.jpg" for i in ids}
        truth = {i: labels[i]["truth"] for i in ids}
    jpegs = {i: resize_jpeg(paths[i].read_bytes()) for i in ids}
    sem = asyncio.Semaphore(a.concurrency)
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=120)) as s:
        async def job(i):
            async with sem:
                r = await send(s, a.url, key, i, jpegs[i], a.model, served, tg)
                if truth:
                    r["truth"] = truth[i]
                return r
        rows = await asyncio.gather(*(job(i) for i in ids))
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    write_jsonl(a.out, rows, mode="a" if a.set == "val" else "w")
    print(f"[eval] set={a.set} model={a.model} n={len(rows)} errors={sum(1 for r in rows if r['error'])} -> {a.out}", flush=True)
    if truth:
        m = metrics(rows); p = Path(a.out).with_name("val_summary.json")
        allm = json.loads(p.read_text()) if p.exists() else {}; allm[a.model] = m; p.write_text(json.dumps(allm, indent=2))
        print(f"[eval] {a.model}: {m}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
