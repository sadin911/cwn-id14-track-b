"""status server บนเครื่องที่เช่า → ข้อมูลของ Live Training Dashboard (stdlib · bind 127.0.0.1 เท่านั้น เข้าได้ผ่าน SSH tunnel)
GET /status → {utc, phase, evidence_sha, gpus[], train[], val[], eval{baseline, trained}, metric_label}
usage: nohup python3 status_server.py --hw ~/hw --evidence ~/evidence --port 8091 --metric-label "val mAP50" > ~/status_server.log 2>&1 &
"""
import argparse, csv, json, os, subprocess, time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("--hw", default=str(Path.home() / "hw")); ap.add_argument("--evidence", default=str(Path.home() / "evidence"))
ap.add_argument("--port", type=int, default=8091); ap.add_argument("--metric-label", default="val metric")
A = ap.parse_args(); HW, EV = Path(A.hw), Path(A.evidence)
SMI = os.environ.get("NVIDIA_SMI") or next((p for p in ("/usr/bin/nvidia-smi", "/usr/local/nvidia/bin/nvidia-smi", "/usr/local/bin/nvidia-smi") if os.path.exists(p)), None)   # NVIDIA_SMI ใช้ตอนซ้อมเท่านั้น
_cache = {}


def cached(key, ttl, fn):
    t, v = _cache.get(key, (0, None))
    if time.time() - t > ttl:
        try:
            v = fn()
        except Exception as e:
            v = {"error": str(e)}
        _cache[key] = (time.time(), v)
    return v


def gpus():
    if not SMI:
        return []
    out = subprocess.run([SMI, "--query-gpu=index,name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw",
                          "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=5).stdout
    rows = []
    for line in out.strip().splitlines():
        i, name, u, mu, mt, t, p = [x.strip() for x in line.split(",")]
        rows.append({"index": int(i), "name": name, "util": float(u), "mem_used": float(mu), "mem_total": float(mt), "temp": float(t),
                     "power": float(p) if p not in ("[N/A]", "") else None})
    return rows


def csv_rows(p, keep=400):
    if not p.exists():
        return []
    rows = list(csv.DictReader(open(p)))
    if len(rows) > keep:   # ลดจุดให้กราฟเบา แต่เก็บจุดสุดท้ายเสมอ
        step = len(rows) / keep
        rows = [rows[int(i * step)] for i in range(keep - 1)] + [rows[-1]]
    return rows


def eval_progress():
    q = HW / "results" / "quality"; total = 0
    man = q / "manifest.csv"
    if man.exists():
        total = max(0, sum(1 for _ in open(man)) - 1)
    out = {"total": total}
    for name, f in (("baseline", "baseline_predictions.jsonl"), ("trained", "predictions.jsonl")):
        p = q / f; done = err = 0; ups = {}
        if p.exists():
            for line in open(p):
                try:
                    r = json.loads(line)
                except Exception:
                    continue
                done += 1; err += bool(r.get("error"))
                u = (r.get("x_upstream") or "-").split(",")[-1].strip(); ups[u] = ups.get(u, 0) + 1
        out[name] = {"done": done, "errors": err, "upstreams": ups}
    return out


def status():
    phase = (HW / "PHASE").read_text().strip() if (HW / "PHASE").exists() else "-"
    sha = cached("sha", 10, lambda: subprocess.run(["git", "-C", str(EV), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip() or "-")
    tr = HW / "results" / "train"
    return {"utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "phase": phase, "evidence_sha": sha,
            "gpus": cached("gpu", 2, gpus), "train": cached("train", 5, lambda: csv_rows(tr / "train-log.csv")),
            "val": cached("val", 5, lambda: csv_rows(tr / "val-log.csv", 200)), "eval": cached("eval", 2, eval_progress), "metric_label": A.metric_label}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split("?")[0] != "/status":
            self.send_response(404); self.end_headers(); return
        b = json.dumps(status()).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)


print(f"status server 127.0.0.1:{A.port} hw={HW} nvidia-smi={SMI}", flush=True)
ThreadingHTTPServer(("127.0.0.1", A.port), H).serve_forever()
