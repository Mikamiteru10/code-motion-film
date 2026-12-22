#!/usr/bin/env bash
# Probe a finished video and write a 4x4 contact sheet of evenly spaced frames from it.
# Usage: bash check_video.sh "film.mp4" [sheet.jpg]
set -euo pipefail
in="$1"; sheet="${2:-${in%.*}_check.jpg}"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -of compact "$in"
dur=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$in")
tmp=$(mktemp -d)
for i in $(seq 0 15); do
  t=$(awk -v d="$dur" -v i="$i" 'BEGIN{printf "%.2f", (i+0.5)*d/16}')
  ffmpeg -loglevel error -y -ss "$t" -i "$in" -frames:v 1 -vf scale=480:-2 "$tmp/f_$(printf %02d "$i").jpg"
done
ffmpeg -loglevel error -y -framerate 1 -i "$tmp/f_%02d.jpg" -vf tile=4x4 -frames:v 1 -q:v 3 "$sheet"
rm -rf "$tmp"
echo "contact sheet: $sheet"
