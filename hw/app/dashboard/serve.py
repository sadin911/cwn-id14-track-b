"""Live Training Dashboard บนเครื่องเรา (stdlib) · http://127.0.0.1:8090
  /            index.html (1280 × 720)
  /status      ส่งต่อไปที่ status_server.py บนเครื่องที่เช่าผ่าน SSH tunnel (ค่าเริ่ม 127.0.0.1:18091)
  /vast.jpg    ภาพหน้า Instances ของ Vast.ai ล่าสุดที่ capture.mjs จับไว้ (เบลอข้อมูลลับแล้ว)
  /config      nonce · tag ของข้อนี้ (อ่านจาก env NONCE · STUDENT_TAG)
usage: NONCE=... STUDENT_TAG=hw-14a-... python3 serve.py --upstream http://127.0.0.1:18091 --shots /path/to/shots
"""
import argparse, json, os, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ap = argparse.ArgumentParser(); ap.add_argument("--port", type=int, default=8090)
ap.add_argument("--upstream", default="http://127.0.0.1:18091"); ap.add_argument("--shots", required=True)
A = ap.parse_args(); HERE = Path(__file__).parent; SHOTS = Path(A.shots)
CFG = {"nonce": os.environ.get("NONCE", "-"), "tag": os.environ.get("STUDENT_TAG", "-")}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, code, body, ctype):
        self.send_response(code); self.send_header("Content-Type", ctype); self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        p = self.path.split("?")[0]
        if p in ("/", "/index.html"):
            return self.send(200, (HERE / "index.html").read_bytes(), "text/html; charset=utf-8")
        if p == "/config":
            return self.send(200, json.dumps(CFG).encode(), "application/json")
        if p == "/vast.jpg":
            f = SHOTS / "vast.jpg"
            return self.send(200, f.read_bytes(), "image/jpeg") if f.exists() else self.send(404, b"", "text/plain")
        if p == "/status":
            try:
                with urllib.request.urlopen(A.upstream + "/status", timeout=4) as r:
                    return self.send(200, r.read(), "application/json")
            except Exception as e:
                return self.send(502, json.dumps({"error": f"tunnel: {e}"}).encode(), "application/json")
        self.send(404, b"", "text/plain")


print(f"dashboard http://127.0.0.1:{A.port} upstream={A.upstream}", flush=True)
ThreadingHTTPServer(("127.0.0.1", A.port), H).serve_forever()
