#!/bin/sh
# แปลงวิดีโอ Playwright (test/evidence/*.webm) เป็น GIF ใน evidence/gif/ — ใช้: sh test/make-gifs.sh [src_dir] [dst_dir]
SRC=${1:-test/evidence}; DST=${2:-evidence/gif}; mkdir -p "$DST"
for f in "$SRC"/*.webm; do
  [ -e "$f" ] || continue
  n=$(basename "$f" .webm)
  ffmpeg -y -loglevel error -i "$f" -vf "fps=6,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" -loop 0 "$DST/$n.gif"
done
