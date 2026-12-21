# NGINX 1.27 ของเครื่องที่เช่า (แทร็ก B · vLLM) · cluster.sh เขียนไฟล์นี้เป็น nginx.conf (c3) · nginx_c1.conf · nginx_c2.conf
user root;
worker_processes 4;
worker_rlimit_nofile 16384;
pid /run/hw-nginx.pid;
error_log /root/hw/results/serving/nginx_error.log warn;
events { worker_connections 4096; }

http {
    log_format hw '$request_id|$msec|$upstream_addr|$upstream_response_time|$request_time|$status|$request_method|$uri|@@TAG@@';
    access_log /root/hw/results/serving/nginx_access.log hw;
    server_tokens off;
    client_max_body_size 32m;
    client_body_buffer_size 8m;

    # API key อยู่ในไฟล์แยก (chmod 600 · ไม่อยู่ใน results/ และไม่ถูก commit)
    map_hash_bucket_size 128;
    include /root/hw/secrets/api_key_map.conf;

    upstream llm {
        zone llm 64k;
        least_conn;
@@SERVERS@@
        keepalive 64;
    }

    server {
        listen 8080 backlog=4096;
        add_header X-Request-Id $request_id always;
        add_header X-Upstream   $upstream_addr always;

        location = /lb/health { access_log off; return 200 '{"status":"ok"}\n'; }

        location /v1/ {
            if ($hw_auth_ok = 0) { return 401 '{"detail":"bad api key"}\n'; }
            proxy_pass http://llm;
            proxy_http_version 1.1;
            proxy_set_header Connection "";
            proxy_set_header X-Request-Id $request_id;
            proxy_buffering off;                       # สตรีม token ทันที
            proxy_cache off;
            proxy_request_buffering on;
            proxy_connect_timeout 2s;
            proxy_send_timeout 60s;
            proxy_read_timeout 90s;
            proxy_next_upstream error timeout non_idempotent;
            proxy_next_upstream_tries 0;   # 0 = ลองได้ทุก upstream (บทเรียนจากข้อ A: tries 2 ทำให้ได้ 502 เมื่อลองแต่ upstream ที่ตาย)
        }

        location / { return 404 '{"detail":"not found"}\n'; }
    }
}
