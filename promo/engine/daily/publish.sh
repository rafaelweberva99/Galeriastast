#!/bin/bash
# Sube el video del día a la rama promo-videos y verifica la URL pública. Uso: bash daily/publish.sh YYYY-MM-DD
set -e
D=$1; S=/tmp/claude-0/-home-user/25e3e7ba-9e5d-5860-8b37-7e1cb0ddbfb0/scratchpad; F=Estadio_GaluchaStats_$D.mp4
cp $S/v3d/out_daily/$F $S/pv/promo/v3/$F
cp $S/v3d/hinchas/$D.json $S/pv/promo/engine/hinchas/
[ -f $S/v3d/hinchas/trivia.json ] && cp $S/v3d/hinchas/trivia.json $S/pv/promo/engine/hinchas/
cd $S/pv && git add promo/v3/$F promo/engine/hinchas/ && git commit -qm "Estadio diario $D" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_014UG45R8RQLEfQUaCUDwBLY" && for i in 1 2 3 4; do git push -q origin HEAD:promo-videos && break || sleep $((2**i)); done
U=https://raw.githubusercontent.com/rafaelweberva99/Galeriastast/promo-videos/promo/v3/$F
for i in 1 2 3 4 5 6; do c=$(curl -s -o /dev/null -w '%{http_code}' -I $U); [ "$c" = 200 ] && echo "URL $U" && exit 0; sleep 10; done; echo "URL no responde $c"; exit 1
