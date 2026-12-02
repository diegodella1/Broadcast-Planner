#!/usr/bin/env bash
set -euo pipefail
repo_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
media_dir="${1:-/tmp/broadcast-planner-rehearsal-media}"
mkdir -p "$media_dir"
for name in night morning ad fill; do
    case "$name" in
        night) color=navy; tone=440; duration=3600 ;;
        morning) color=darkgreen; tone=660; duration=3600 ;;
        ad) color=maroon; tone=880; duration=60 ;;
        fill) color=purple; tone=550; duration=300 ;;
    esac
    ffmpeg -hide_banner -loglevel error -y -f lavfi -i "color=c=$color:s=640x360:r=10" \
        -f lavfi -i "sine=frequency=$tone:sample_rate=44100" \
        -vf "drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='REHEARSAL $name':fontcolor=white:fontsize=36:x=(w-tw)/2:y=(h-th)/2" \
        -t 10 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac -b:a 48k "$media_dir/$name-sample.mp4"
    ffmpeg -hide_banner -loglevel error -y -stream_loop -1 -i "$media_dir/$name-sample.mp4" \
        -t "$duration" -c copy -movflags +faststart "$media_dir/$name.mp4"
    (cd "$repo_dir" && ./node_modules/.bin/wrangler r2 object put "broadcast-planner-rehearsal-media/rehearsal/$name.mp4" \
        --local --file "$media_dir/$name.mp4" --content-type video/mp4)
done
