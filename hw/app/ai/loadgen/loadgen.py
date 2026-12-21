"""loadgen แทร็ก B ตาม protocol กลาง: stream · temperature 0 · max_tokens 256 · include_usage · closed-loop think time 0
ต่อคำขอ: t_start · t_first (chunk แรกที่มี content) · t_end (หลัง [DONE]) · completion_tokens จาก usage · stream_broken
error = HTTP ไม่ใช่ 200 · timeout 60 วินาที (ถึง chunk สุดท้าย) · สตรีมขาดก่อน [DONE] · completion_tokens < 2
SLO ข้อ 3: p95 ttft ≤ 3000 ms · p5 speed_tps ≥ 15.0 · error rate < 1%
  python loadgen.py --config c3 --manifest hidden_eval/manifest.csv --items hidden_eval --out ~/hw/results/serving/loadgen_raw.jsonl
  python loadgen.py --failover --users N --stop-cmd "bash ../serve/cluster.sh kill-gpu 1" ...
"""
import argparse, asyncio, json, math, os, sys, time
from pathlib import Path

import aiohttp

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import SERVED_TRAINED, chat_body, order, read_manifest, resize_jpeg, tag, utc_ms  # noqa: E402

LEVELS_B = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]
WARMUP, MEASURE, TIMEOUT = 10.0, 60.0, 60.0
S = float(os.environ.get("LOADGEN_TIME_SCALE", "1"))   # ซ้อมเท่านั้น · วัดจริงต้องเป็น 1
SLO_TTFT_MS, SLO_SPEED = 3000.0, 15.0


def p_nearest(xs, q):
    xs = sorted(xs); return xs[math.ceil(q * len(xs)) - 1] if xs else None


async def one(s, url, key, body):
    t_start = time.time(); t_first = t_end = None; status = 0; err = None; rid = ups = None; toks = None; done = False; started = False
    try:
        async with s.post(url, data=body, headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"}) as r:
            status, rid, ups = r.status, r.headers.get("X-Request-Id"), r.headers.get("X-Upstream")
            if status != 200:
                await r.read(); err = f"HTTP {status}"
            else:
                buf = b""
                async for chunk in r.content.iter_any():
                    buf += chunk
                    while b"\n" in buf:
                        line, buf = buf.split(b"\n", 1); line = line.strip()
                        if not line.startswith(b"data:"):
                            continue
                        d = line[5:].strip()
                        if d == b"[DONE]":
                            done = True; continue
                        ev = json.loads(d)
                        if ev.get("usage"):
                            toks = ev["usage"].get("completion_tokens")
                        for c in ev.get("choices") or []:
                            if (c.get("delta") or {}).get("content"):
                                started = True
                                if t_first is None:
                                    t_first = time.time()
                t_end = time.time()
                if not done:
                    err = "stream_broken"
                elif (toks or 0) < 2:
                    err = "completion_tokens < 2"
    except asyncio.TimeoutError:
        err = "timeout"
    except (aiohttp.ClientError, json.JSONDecodeError, ConnectionError) as e:
        err = f"connect: {type(e).__name__}"
    broken = started and not done
    if broken and err and not err.startswith("stream_broken"):
        err = "stream_broken: " + err
    return dict(request_id=rid, x_upstream=ups, status=status, error=err, stream_broken=broken, completion_tokens=toks,
                t_start=t_start, t_first=t_first, t_end=t_end)


async def run_level(url, key, bodies, ids, n, duration, meta):
    out = []; t0 = time.time()
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=TIMEOUT), connector=aiohttp.TCPConnector(limit=0)) as s:
        async def user(u):
            j = 0
            while time.time() - t0 < duration:
                iid = ids[(u + j) % len(ids)]
                out.append({**meta, "user": u, "item_id": iid, **(await one(s, url, key, bodies[iid]))}); j += 1
        await asyncio.gather(*(user(u) for u in range(n)))
    return out


def to_row(r, tg):
    f = lambda t: utc_ms(t) if t else None
    return {"tag": tg, "request_id": r["request_id"], "x_upstream": r["x_upstream"], "status": r["status"], "error": r["error"],
            "stream_broken": r["stream_broken"], "completion_tokens": r["completion_tokens"], "config": r["config"], "n": r["n"], "run": r["run"],
            "user": r["user"], "item_id": r["item_id"], "level_start": f(r["level_start"]), "t_start": f(r["t_start"]), "t_first": f(r["t_first"]), "t_end": f(r["t_end"])}


def level_stats(rows, L):
    cnt = [r for r in rows if L + WARMUP * S <= r["t_start"] < L + (WARMUP + MEASURE) * S]; ok = [r for r in cnt if r["error"] is None]
    err = (len(cnt) - len(ok)) / len(cnt) * 100 if cnt else 100.0
    ttft = p_nearest([(r["t_first"] - r["t_start"]) * 1000 for r in ok], 0.95)
    spd = p_nearest([(r["completion_tokens"] - 1) / max(r["t_end"] - r["t_first"], 0.001) for r in ok], 0.05)
    passed = bool(ok) and ttft <= SLO_TTFT_MS and spd >= SLO_SPEED and err < 1.0
    return dict(requests=len(cnt), error_rate_pct=round(err, 3), p95_ttft_ms=round(ttft, 1) if ttft else None, p5_speed_tps=round(spd, 2) if spd else None,
                throughput_rps=round(len(ok) / (MEASURE * S), 3), tokens_per_s=round(sum(r["completion_tokens"] for r in ok) / (MEASURE * S), 1), passed=passed)


def next_run(path, cfg, n):
    if not path.exists():
        return 1
    return max([r["run"] for r in map(json.loads, path.open()) if r["config"] == cfg and r["n"] == n], default=0) + 1


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://127.0.0.1:8080/v1/chat/completions")
    ap.add_argument("--manifest", required=True); ap.add_argument("--items", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--config", choices=["c1", "c2", "c3"], default="c3"); ap.add_argument("--levels", default=",".join(map(str, LEVELS_B)))
    ap.add_argument("--failover", action="store_true"); ap.add_argument("--users", type=int, default=0); ap.add_argument("--stop-cmd", default="")
    ap.add_argument("--timeline", default=""); ap.add_argument("--model", default=SERVED_TRAINED)
    a = ap.parse_args()
    key = os.environ.get("AI_API_KEY") or sys.exit("ตั้ง AI_API_KEY ก่อน")
    if S != 1:
        print(f"[loadgen] LOADGEN_TIME_SCALE={S} — โหมดซ้อม ห้ามใช้ผลนี้เป็นหลักฐาน", flush=True)
    tg = os.environ.get("STUDENT_TAG") or tag()
    ids = order(read_manifest(a.manifest))
    def path_of(i):
        for ext in (".jpg", ".jpeg", ".png", ""):
            if (Path(a.items) / f"{i}{ext}").exists():
                return Path(a.items) / f"{i}{ext}"
        raise FileNotFoundError(i)
    bodies = {i: json.dumps(chat_body(resize_jpeg(path_of(i).read_bytes()), a.model, stream=True)).encode() for i in ids}
    out = Path(a.out); out.parent.mkdir(parents=True, exist_ok=True)
    if a.failover:
        n = a.users or sys.exit("--failover ต้องมี --users = max(1, floor(capacity_c3 × 0.5))")
        t0 = time.time(); tl = {"tag": tg, "t0_utc": utc_ms(t0), "n_users": n, "stopped_upstreams": ["127.0.0.1:8002"]}
        meta = {"config": "failover", "n": n, "run": next_run(out, "failover", n), "level_start": t0}
        async def stopper():
            await asyncio.sleep(30.0 * S - (time.time() - t0)); tl["stop_utc"] = utc_ms()
            if a.stop_cmd:
                p = await asyncio.create_subprocess_shell(a.stop_cmd); await p.wait()
            print(f"[failover] stopped GPU 1 group at +{time.time() - t0:.1f}s", flush=True)
        res, _ = await asyncio.gather(run_level(a.url, key, bodies, ids, n, 90.0 * S, meta), stopper())
        tl["restart_utc"] = None
        with out.open("a") as f:
            f.writelines(json.dumps(to_row(r, tg)) + "\n" for r in res)
        cnt = lambda lo, hi, k: sum(1 for r in res if r[k] and lo * S <= r["t_start"] - t0 < hi * S)
        e = {w: cnt(lo, hi, "error") for w, (lo, hi) in {"0_30": (0, 30), "30_40": (30, 40), "40_90": (40, 90)}.items()}
        b = {w: cnt(lo, hi, "stream_broken") for w, (lo, hi) in {"0_30": (0, 30), "30_40": (30, 40), "40_90": (40, 90)}.items()}
        print(f"[failover] users={n} requests={len(res)} errors={e} stream_broken={b} pass={e['40_90'] == 0}", flush=True)
        Path(a.timeline or out.parent / "failover_timeline.json").write_text(json.dumps(tl, indent=2)); return
    fails = 0
    for n in [int(x) for x in a.levels.split(",")]:
        L = time.time(); meta = {"config": a.config, "n": n, "run": next_run(out, a.config, n), "level_start": L}
        res = await run_level(a.url, key, bodies, ids, n, (WARMUP + MEASURE) * S, meta)
        with out.open("a") as f:
            f.writelines(json.dumps(to_row(r, tg)) + "\n" for r in res)
        st = level_stats(res, L)
        print(f"[{a.config}] N={n:>3} run={meta['run']} req={st['requests']:>5} err={st['error_rate_pct']:.2f}% p95_ttft={st['p95_ttft_ms']} ms "
              f"p5_speed={st['p5_speed_tps']} tok/s thr={st['throughput_rps']} rps tok/s={st['tokens_per_s']} -> {'PASS' if st['passed'] else 'FAIL'}", flush=True)
        fails = 0 if st["passed"] else fails + 1
        if fails >= 2:
            break


if __name__ == "__main__":
    asyncio.run(main())
