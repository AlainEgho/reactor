#!/bin/bash
# contact sheet of the stills of some shots: sheet.sh out.jpg cols shot...
out=$1; cols=$2; shift 2; cd /d/supa/tiktok/work; for s in "$@"; do n=$(ls stills/$s/*.jpg | wc -l); ffmpeg -y -loglevel error -pattern_type none -f concat -safe 0 -i <(for f in stills/$s/*.jpg; do echo "file 'D:/supa/tiktok/work/$f'"; done) -vf "scale=216:-1,tile=${cols}x$(( (n+cols-1)/cols ))" -frames:v 1 sheet-$s.jpg 2>/dev/null || python - "$s" "$cols" <<'PY'
PY
done
