#!/usr/bin/env bash
# Retélécharge les rushes Mixkit (licence Mixkit : usage commercial autorisé) et extrait les séquences 9:16 utilisées par v2.html.
set -e; cd "$(dirname "$0")/.."; mkdir -p assets/rushes out/seq
for id in 4331 14669 13091 46893 51295 18151; do [ -f assets/rushes/$id.mp4 ] || for r in 1080 720; do curl -sfL -A "Mozilla/5.0" -o assets/rushes/$id.mp4 "https://assets.mixkit.co/videos/$id/$id-$r.mp4" && break; done; done
ex(){ mkdir -p out/seq/$1; ffmpeg -loglevel error -y -ss $2 -t $3 -i assets/rushes/$1.mp4 -vf "crop=ih*9/16:ih:(iw-ih*9/16)*$4:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,fps=30" -q:v 3 out/seq/$1/%04d.jpg; }
ex 4331 4.3 3.5 0.5; ex 14669 0.3 5.5 0.72; ex 13091 3.4 4.8 0.42; ex 46893 8.8 3.5 0.42; ex 51295 7.8 3.5 0.5
mkdir -p out/seq/18151 && ffmpeg -loglevel error -y -i assets/rushes/18151.mp4 -t 6 -vf "scale=1920:1080,fps=30" -q:v 4 out/seq/18151/%04d.jpg
