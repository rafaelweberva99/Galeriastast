# mixvo.sh VIDEO AUDIOBED PREFIX "t0 t1 ..." OUT
V=$1; BED=$2; P=$3; TS=($4); OUT=$5
IN="-i $V -i $BED"; F="[1:a]volume=0.45[bed];"; M="[bed]"
for i in "${!TS[@]}"; do IN="$IN -i vo/$P$i.wav"; ms=$(python3 -c "print(int(${TS[$i]}*1000))"); F="$F[$((i+2)):a]aresample=44100,pan=stereo|c0=c0|c1=c0,adelay=$ms|$ms,volume=1.6[v$i];"; M="$M[v$i]"; done
N=$(( ${#TS[@]} + 1 ))
ffmpeg -y -v error $IN -filter_complex "$F${M}amix=inputs=$N:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=9[a]" -map 0:v -map "[a]" -vf "ass=subs/$P.ass:fontsdir=engine/film" -c:v libx264 -crf 24 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart $OUT
