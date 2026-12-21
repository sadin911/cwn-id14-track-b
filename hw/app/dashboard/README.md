# Live Training Dashboard + timelapse (ขั้นที่ 4 ของระบบหลักฐาน)

| ไฟล์ | รันที่ | ทำอะไร |
|---|---|---|
| `status_server.py` | เครื่องที่เช่า (127.0.0.1:8091) | ส่ง nvidia-smi · train-log/val-log · ความคืบหน้า eval · phase · sha ของ `~/evidence` เป็น JSON |
| `serve.py` + `index.html` | เครื่องเรา (127.0.0.1:8090) | หน้า 1280×720 4 ช่อง + นาฬิกา UTC · nonce · sha · phase · ดึง `/status` ผ่าน SSH tunnel |
| `login.mjs` | เครื่องเรา | เปิดเบราว์เซอร์ให้ล็อกอิน Vast.ai เอง 1 ครั้ง → storage state ที่ `~/.cwn/vast_state.json` (chmod 600 · นอก repo · ห้ามคัดลอกขึ้นเครื่องที่เช่า) |
| `capture.mjs` + `blur.js` | เครื่องเรา | ทุก 20 วินาที: จับหน้า Instances ของ Vast.ai (เบลออีเมล · ยอดเงิน · key) → จับ dashboard JPEG q70 → `scp` ขึ้น `~/evidence/evidence/live/timelapse/frames/` |

```bash
# เครื่องที่เช่า
nohup python3 hw/app/dashboard/status_server.py --hw ~/hw --evidence ~/evidence --metric-label "val acc_all (%)" > ~/status_server.log 2>&1 &
mkdir -p ~/evidence/evidence/live/timelapse/frames
# เครื่องเรา: tunnel (status 18091 · NGINX 8080 ใช้ตอนเว็บโหมด GPU)
ssh -N -i ~/.ssh/vast_key -p <PORT> -L 18091:127.0.0.1:8091 -L 18080:127.0.0.1:8080 root@<HOST> &
NONCE=<nonce> STUDENT_TAG=<tag> python3 hw/app/dashboard/serve.py --shots ~/.cwn/shots_<a|b> &
cd hw/app/dashboard && node capture.mjs --shots ~/.cwn/shots_<a|b> --frames ~/.cwn/frames_<a|b> --state ~/.cwn/vast_state.json \
  --copy "scp -q -i ~/.ssh/vast_key -P <PORT> {file} root@<HOST>:evidence/evidence/live/timelapse/frames/"
```

ซ้อมแล้ว 2026-12-21 บนเครื่องเรา: เฟรม 46–57 KB (เพดาน 150 KB) · ทุกช่องแสดงผล (nvidia-smi จำลองด้วย `NVIDIA_SMI`) · คัดลอกทันทีหลังจับ
