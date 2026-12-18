#!/bin/bash
# Bir bölümü videoya çevirir: ./uret.sh HAFTA GUN CIKTI.mp4   (GUN: 1-7 ya da trailer)
# Gerekenler: node, npm install, Chrome (CHROME_PATH), ffmpeg, python3 + numpy
set -e
cd "$(dirname "$0")"
W=$1; D=$2; OUT=$3
TAG=$([ "$W" = "1" ] && echo "d$D" || echo "w${W}d$D")
mkdir -p out
WEEK=$W DAY=$D PORT=${PORT:-8765} node render.mjs video
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/${TAG}_silent.mp4)
python3 sound.py $DUR 0 0 out/sfx_${TAG}.json out/${TAG}.wav
ffmpeg -y -loglevel error -i out/${TAG}_silent.mp4 -i out/${TAG}.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart "$OUT"
echo "Bitti → $OUT ($DUR sn)"
