# Restaurar el motor del video diario (si el scratchpad se borró)
S=<scratchpad>
1. mkdir -p $S/v3d $S/ani $S/vid/work
2. cp -r promo/engine/engine $S/v3d/engine && (cd $S/v3d/engine && npm ci)
3. cp -r promo/engine/daily promo/engine/subs promo/engine/hinchas $S/v3d/ ; cp promo/engine/final.sh promo/engine/mixsub.sh $S/v3d/
4. cp promo/engine/ani/sfx.py $S/ani/ ; cp promo/engine/ani/music.wav $S/vid/work/
5. pip install kokoro-onnx soundfile scipy ; mkdir -p /tmp/kk ; descargar kokoro-v1.0.onnx y voices-v1.0.bin de
   https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/
6. python3 $S/v3d/daily/run_daily.py YYYY-MM-DD
(OJO: engine/post.js es parte del motor; si falta, el render se cuelga esperando la página.)
7. Si cambió la ruta del scratchpad: grep -rl <ruta_vieja> $S/v3d $S/ani | xargs sed -i 's#<ruta_vieja>#'$S'#g'
8. Para publicar: git clone --filter=blob:none --single-branch --branch promo-videos <origin> $S/pv
(las rutas absolutas del scratchpad están en final.sh, mixsub.sh y sfx.py: ajustarlas si cambia el scratchpad)
