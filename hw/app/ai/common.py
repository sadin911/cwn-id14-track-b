"""ค่าที่ใช้ร่วมกันของสคริปต์ฝั่ง GPU (ข้อ 3 InvoiceFlow · แทร็ก B)
ฝั่งเว็บมีโค้ดคู่กันใน web/lib/problem.js (toCents · interpretRaw · grossLogprobs) ต้องให้ผลตรงกัน"""
import csv, datetime, hashlib, io, json, math, os, re

from PIL import Image

EXAMINEE, TRACK = 14, "b"
IMAGE_SIZE = int(os.environ.get("IMAGE_SIZE", "1280"))     # ด้านยาวสุดของภาพ (พิกเซล) · ใช้ค่าเดียวกันทั้งเทรน วัด และ Serving
MAX_TOKENS = 256
BASE_MODEL = "Qwen/Qwen3-VL-2B-Instruct"
SERVED_BASE, SERVED_TRAINED = "base", "trained"            # ชื่อใน vLLM: base = ไม่ใส่ adapter (Baseline) · trained = + LoRA
SYSTEM_PROMPT = (
    "You read invoice images. Reply with exactly one JSON object and nothing else, with these keys in this order: "
    "invoice_no, invoice_date, seller, client, net, vat, gross. "
    "seller and client are the company or person names only, without address. "
    "net, vat and gross are the totals in the summary table, copied exactly as printed (keep the $ sign and the comma decimal). "
    "Use null for any field you cannot read."
)
USER_PROMPT = "Extract the invoice fields as JSON."
KEYS = ["invoice_no", "invoice_date", "seller", "client", "net", "vat", "gross"]


def nonce() -> str:
    n = os.environ.get("NONCE", "").strip()
    if not re.fullmatch(r"[a-z0-9]{6,}", n):
        raise SystemExit("ตั้ง NONCE ของข้อนี้ก่อน (a-z0-9 · จาก Google Sheet ของผู้สอน)")
    return n


def tag(n=None) -> str:
    return f"hw-{EXAMINEE}{TRACK}-{(n or nonce())[:6]}"


def seed(n=None) -> int:
    return int(hashlib.sha256((n or nonce()).encode()).hexdigest()[:8], 16)


def order(ids, n=None):
    n = n or nonce()
    return sorted(ids, key=lambda i: hashlib.sha256(f"{n}:{i}".encode()).hexdigest())


def utc_ms(t=None) -> str:
    d = datetime.datetime.fromtimestamp(t, datetime.timezone.utc) if t is not None else datetime.datetime.now(datetime.timezone.utc)
    return d.strftime("%Y-%m-%dT%H:%M:%S.") + f"{d.microsecond // 1000:03d}Z"


def sha256_bytes(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def read_manifest(path):
    with open(path, newline="") as f:
        return [r["id"] for r in csv.DictReader(f)]


def resize_jpeg(data: bytes, size: int = IMAGE_SIZE) -> bytes:
    """ย่อด้านยาวสุดเป็น size (ไม่ขยาย) → JPEG quality 90 · เว็บใช้ sharp ด้วยค่าเดียวกัน"""
    im = Image.open(io.BytesIO(data)).convert("RGB")
    s = size / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    out = io.BytesIO(); im.save(out, "JPEG", quality=90); return out.getvalue()


def messages(image_url: str):
    return [{"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": [{"type": "image_url", "image_url": {"url": image_url}}, {"type": "text", "text": USER_PROMPT}]}]


def chat_body(jpeg: bytes, model: str, stream=False):
    import base64
    b = {"model": model, "messages": messages("data:image/jpeg;base64," + base64.b64encode(jpeg).decode()),
         "temperature": 0, "max_tokens": MAX_TOKENS, "logprobs": True, "top_logprobs": 1}
    if stream:
        b.update(stream=True, stream_options={"include_usage": True})
    return b


# ---------- ยอดเงิน / คำตอบ ----------
def to_cents(v):
    """ตัด $ และช่องว่างทุกตัว → , เป็นจุดทศนิยม → ×100 ปัดจำนวนเต็ม · แปลงไม่ได้ = None"""
    if v is None:
        return None
    t = re.sub(r"[$\s]", "", str(v)).replace(",", ".")
    if not re.fullmatch(r"-?\d+(\.\d+)?", t):
        return None
    return int(math.floor(float(t) * 100 + 0.5)) if float(t) >= 0 else -int(math.floor(-float(t) * 100 + 0.5))


def _text(v):
    if v is None:
        return None
    s = str(v).strip()
    return s or None


def parse_json(text: str):
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    try:
        o = json.loads(t)
    except Exception:
        return None
    return o if isinstance(o, dict) else None


def answer_from_raw(raw):
    """raw {text, logprobs, completion_tokens} → answer (ตรงกับ web/lib/problem.js interpretRaw)"""
    if not isinstance(raw, dict) or not isinstance(raw.get("text"), str):
        return None
    o = parse_json(raw["text"])
    if o is None:
        return None
    lp = raw.get("logprobs") or []
    conf = max(0, min(100, math.floor(math.exp(sum(float(t.get("logprob", 0)) for t in lp)) * 100 + 1e-9))) if lp else 0
    return {"invoice_no": _text(o.get("invoice_no")), "invoice_date": _text(o.get("invoice_date")), "seller": _text(o.get("seller")),
            "client": _text(o.get("client")), "net_c": to_cents(o.get("net")), "vat_c": to_cents(o.get("vat")),
            "gross_c": to_cents(o.get("gross")), "conf_pct": conf}


def gross_span(text: str):
    """ช่วงตัวอักษรของค่าในช่อง gross (ไม่รวมเครื่องหมายคำพูด) · null → คำว่า null · ไม่พบ → None"""
    m = re.search(r'"gross"\s*:\s*', text)
    if not m:
        return None
    i = m.end()
    if text.startswith("null", i):
        return (i, i + 4)
    if i < len(text) and text[i] == '"':
        j = i + 1
        while j < len(text) and not (text[j] == '"' and text[j - 1] != "\\"):
            j += 1
        return (i + 1, j)
    m2 = re.match(r"-?[\d.,]+", text[i:])
    return (i, i + m2.end()) if m2 else None


def gross_logprobs(text: str, content):
    """content = choices[0].logprobs.content ของ vLLM ([{token, logprob, ...}]) → token ที่ซ้อนทับค่าของ gross ตามลำดับ"""
    sp = gross_span(text)
    if not sp or not content:
        return []
    out, pos = [], 0
    for c in content:
        tok = c.get("token", ""); a, b = pos, pos + len(tok); pos = b
        if a < sp[1] and b > sp[0]:
            out.append({"token": tok, "logprob": float(c.get("logprob", 0.0))})
    return out


def raw_from_completion(body):
    ch = body["choices"][0]
    text = ch["message"]["content"] or ""
    content = (ch.get("logprobs") or {}).get("content") or []
    return {"text": text, "logprobs": gross_logprobs(text, content), "completion_tokens": (body.get("usage") or {}).get("completion_tokens")}


def status_from_answer(a):
    if a["gross_c"] is None or a["gross_c"] <= 0:
        return "INVALID"
    rank = {"OK": 0, "WARN": 1, "ALERT": 2}; s = "OK"
    def up(x):
        nonlocal s
        s = x if rank[x] > rank[s] else s
    if a["net_c"] is not None and a["vat_c"] is not None and abs(a["net_c"] + a["vat_c"] - a["gross_c"]) > 1:
        up("ALERT")
    if a["gross_c"] >= 1_000_000:
        up("WARN")
    M = sum(a[k] is None for k in ("invoice_no", "invoice_date", "seller", "client"))
    if M >= 2: up("ALERT")
    elif M == 1: up("WARN")
    return s


# ---------- เฉลยจาก Dataset ----------
def name_only(s):
    """header.seller / client ใน Dataset มีชื่อ + ที่อยู่ → ตัดที่ตัวเลขแรกที่ขึ้นคำใหม่ (ชื่ออย่างเดียวตามตัวอย่างในไฟล์โจทย์)"""
    if s is None:
        return None
    m = re.match(r"^(.*?)\s+\d", s.strip())
    return (m.group(1) if m else s).strip() or None


def target_from_gt(gt_json: str) -> dict:
    g = json.loads(gt_json)["gt_parse"]
    # Dataset มี label 3 แบบ: {header, summary} · แบบแบน (คีย์อยู่ชั้นเดียว) · ห่อด้วยคีย์ "None" — รุ่นแรกอ่านได้แค่แบบแรก
    # ทำให้ train 9 ใบ · val 2 ใบ ได้เฉลยว่างทั้งหมด (พบระหว่างรันจริง 2026-12-21 · ดู results/train/DATA-CARD.md)
    if "None" in g and isinstance(g["None"], dict):
        g = g["None"]
    if "header" in g or "summary" in g:
        h, s = g.get("header", {}), g.get("summary", {})
    else:
        h, s = g, g
    return {"invoice_no": h.get("invoice_no"), "invoice_date": h.get("invoice_date"), "seller": name_only(h.get("seller")),
            "client": name_only(h.get("client")), "net": s.get("total_net_worth"), "vat": s.get("total_vat"), "gross": s.get("total_gross_worth")}


def target_text(t: dict) -> str:
    return json.dumps({k: t.get(k) for k in KEYS}, ensure_ascii=False)


def truth_from_target(t: dict) -> dict:
    a = answer_from_raw({"text": target_text(t), "logprobs": []}); a["conf_pct"] = 100
    return a


def metrics(rows):
    """หัวข้อ 6 ของไฟล์โจทย์: answer เป็น null = ผิดทุกช่อง"""
    M = len(rows)
    ok = lambda r, k: r["answer"] is not None and r["answer"][k] == r["truth"][k]
    c = {k: sum(ok(r, k) for r in rows) for k in ("invoice_no", "invoice_date", "gross_c")}
    allc = sum(ok(r, "invoice_no") and ok(r, "invoice_date") and ok(r, "gross_c") for r in rows)
    p = lambda x: round(x / M * 100, 1) if M else 0.0
    return {"n": M, "acc_invoice_no": p(c["invoice_no"]), "acc_invoice_date": p(c["invoice_date"]), "acc_gross": p(c["gross_c"]), "acc_all": p(allc)}


def write_jsonl(path, rows, mode="a"):
    with open(path, mode) as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
