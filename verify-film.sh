#!/usr/bin/env bash
set -euo pipefail
log=$(mktemp)
trap 'rm -f "$log"' EXIT
for v in pilot/videos/*.mp4 pilot/videos/*.webm; do
 echo "$v"
 ffprobe -v error -select_streams v -show_entries stream=width,height,r_frame_rate,codec_name:format=duration -of csv "$v"
 ffmpeg -nostdin -xerror -i "$v" -vf 'blackdetect=d=0:pix_th=0.025' -f null - 2>"$log"
 if grep -q 'black_start' "$log"; then echo "Black frame detected"; exit 1; fi
 tr '\r' '\n' < "$log" | grep '^frame=' | tail -1
 ffmpeg -y -v error -i "$v" -vf 'fps=1/9,scale=320:-1,tile=3x2' -frames:v 1 "${v%.*}.jpg"
done
node check-frames.mjs
