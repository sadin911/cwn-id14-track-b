"""vLLM จำลอง (OpenAI /v1/chat/completions · stream และไม่ stream · logprobs) สำหรับซ้อม cluster.sh / eval / loadgen · stdlib · ห้ามใช้ทำหลักฐาน"""
import json, math, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8001
TEXT = '{"invoice_no": "65321852", "invoice_date": "04/11/2021", "seller": "Kaufman, Cooper and Young", "client": "Wells-Carlson", "net": "$ 194,76", "vat": "$ 19,48", "gross": "$ 214,24"}'
TOKENS = [TEXT[i:i + 4] for i in range(0, len(TEXT), 4)]


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def _json(self, code, obj):
        b = json.dumps(obj).encode(); self.send_response(code); self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        self._json(200, {"data": [{"id": "base"}, {"id": "trained"}]})
    def do_POST(self):
        req = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
        lp = lambda t: {"token": t, "logprob": -0.002 * (1 + len(t)), "top_logprobs": [{"token": t, "logprob": -0.002 * (1 + len(t))}]}
        usage = {"prompt_tokens": 1230, "completion_tokens": len(TOKENS), "total_tokens": 1230 + len(TOKENS)}
        time.sleep(0.15)   # prefill
        if not req.get("stream"):
            time.sleep(0.01 * len(TOKENS))
            return self._json(200, {"id": "x", "object": "chat.completion", "model": req.get("model"), "usage": usage,
                                    "choices": [{"index": 0, "finish_reason": "stop", "message": {"role": "assistant", "content": TEXT},
                                                 "logprobs": {"content": [lp(t) for t in TOKENS]}}]})
        self.send_response(200); self.send_header("Content-Type", "text/event-stream"); self.send_header("Transfer-Encoding", "chunked"); self.end_headers()
        def send(s):
            b = s.encode(); self.wfile.write(f"{len(b):x}\r\n".encode() + b + b"\r\n"); self.wfile.flush()
        for t in TOKENS:
            send("data: " + json.dumps({"choices": [{"index": 0, "delta": {"content": t}, "logprobs": {"content": [lp(t)]}}]}) + "\n\n"); time.sleep(0.01)
        send("data: " + json.dumps({"choices": [], "usage": usage}) + "\n\n"); send("data: [DONE]\n\n")
        self.wfile.write(b"0\r\n\r\n"); self.wfile.flush()


ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
