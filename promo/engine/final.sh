cd /tmp/claude-0/-home-user/25e3e7ba-9e5d-5860-8b37-7e1cb0ddbfb0/scratchpad/v3d
v=$1; out=$2; ts="$3"
python3 ../ani/sfx.py engine/out/video$v.events.json audio$v.wav && bash mixsub.sh engine/out/video$v.mp4 audio$v.wav $v "$ts" $out && echo ok $out
