"""summary.json จาก loadgen_raw.jsonl ด้วยนิยามเดียวกับ hw_checker (แทร็ก B · SLO ข้อ 3)
usage: python summarize.py loadgen_raw.jsonl failover_timeline.json > summary.json"""
import datetime, json, math, sys
from collections import defaultdict

SLO = {"p95_ttft_ms": 3000, "p5_speed_tps": 15.0, "error_rate_pct_lt": 1.0}
ts = lambda s: datetime.datetime.strptime(s, "%Y-%m-%dT%H:%M:%S.%fZ").replace(tzinfo=datetime.timezone.utc).timestamp() if s else None
def p_nearest(xs, q):
    xs = sorted(xs); return xs[math.ceil(q * len(xs)) - 1] if xs else None

rows = [json.loads(l) for l in open(sys.argv[1])]; tl = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
out = {"slo": SLO}; g = defaultdict(list)
for r in rows:
    g[(r["config"], r["n"], r["run"])].append(r)
for cfg in ("c1", "c2", "c3"):
    levels = []
    for (c, n, run), rs in sorted(g.items(), key=lambda kv: (kv[0][1], kv[0][2])):
        if c != cfg:
            continue
        L = ts(rs[0]["level_start"]); cnt = [r for r in rs if L + 10 <= ts(r["t_start"]) < L + 70]; ok = [r for r in cnt if r["error"] is None]
        err = (len(cnt) - len(ok)) / len(cnt) * 100 if cnt else 100.0
        ttft = p_nearest([(ts(r["t_first"]) - ts(r["t_start"])) * 1000 for r in ok], 0.95)
        spd = p_nearest([(r["completion_tokens"] - 1) / max(ts(r["t_end"]) - ts(r["t_first"]), 0.001) for r in ok], 0.05)
        levels.append({"n": n, "run": run, "requests": len(cnt), "error_rate_pct": round(err, 4), "throughput_rps": round(len(ok) / 60, 4),
                       "tokens_per_s": round(sum(r["completion_tokens"] for r in ok) / 60, 2), "ttft_p95_ms": round(ttft, 2) if ttft is not None else None,
                       "speed_p5_tps": round(spd, 3) if spd is not None else None,
                       "pass": bool(ok) and ttft <= SLO["p95_ttft_ms"] and spd >= SLO["p5_speed_tps"] and err < 1.0})
    out[cfg] = {"capacity": max([l["n"] for l in levels if l["run"] == 1 and l["pass"]], default=0), "levels": levels}
fo = [r for r in rows if r["config"] == "failover" and r.get("run", 1) == 1]   # hw_checker ใช้รอบแรก
if fo and tl:
    t0 = ts(tl["t0_utc"]); stop = ts(tl["stop_utc"]) - t0 if tl.get("stop_utc") else 30.0
    def win(r):   # ข้อกำหนด: คำขอที่เริ่มก่อนวินาทีที่ 30 แต่ยังไม่จบตอนหยุด upstream นับเป็นของช่วง [30, 40)
        s = ts(r["t_start"]) - t0; e = ts(r["t_end"]) - t0 if r.get("t_end") else float("inf")
        return 30.0 if s < 30 and e >= stop else s
    c = lambda lo, hi, k: sum(1 for r in fo if r.get(k) and lo <= win(r) < hi)
    out["failover"] = {"n_users": tl["n_users"], "errors_0_30": c(0, 30, "error"), "errors_30_40": c(30, 40, "error"), "errors_40_90": c(40, 90, "error"),
                       "stream_broken_0_30": c(0, 30, "stream_broken"), "stream_broken_30_40": c(30, 40, "stream_broken"),
                       "stream_broken_40_90": c(40, 90, "stream_broken"), "pass": c(40, 90, "error") == 0}
print(json.dumps(out, indent=2))
