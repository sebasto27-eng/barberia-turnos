#!/bin/bash
# Genera "Así quedaría tu página" con el nombre de una barbería, para mandar por WhatsApp o DM.
# Uso: bash marketing/demo-personalizada.sh "Barbería Don Pepe"   (con el server local en :8765)
set -e
NAME="$1"; SLUG=$(python3 -c "import sys,unicodedata,re; t=unicodedata.normalize('NFD',sys.argv[1]).encode('ascii','ignore').decode().lower(); print(re.sub('[^a-z0-9]+','-',t).strip('-'))" "$NAME")
D="$(dirname "$0")"; OUT="$D/demos/$SLUG"; mkdir -p "$OUT"
node "$D/capturas.js" http://localhost:8765 "$OUT/tmp" "" barberia "$NAME" >/dev/null
python3 - "$OUT" "$NAME" <<'PY'
import sys
from PIL import Image, ImageDraw, ImageFont
out, name = sys.argv[1], sys.argv[2]
W, H = 1080, 1350
img = Image.new("RGB", (W, H), (20, 40, 74))
d = ImageDraw.Draw(img)
for y in range(H):  # degradé azul
    k = y / H; d.line([(0, y), (W, y)], fill=(int(31 - 11 * k), int(58 - 18 * k), int(104 - 30 * k)))
F = lambda s, b=True: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if b else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
d.text((W / 2, 92), "Así quedaría tu página", font=F(54), fill=(201, 212, 232), anchor="mm")
t = name.upper(); s = 76
while d.textlength(t, font=F(s)) > W - 120: s -= 4
d.text((W / 2, 175), t, font=F(s), fill="white", anchor="mm")
for i, f in enumerate(["celu-app-1-inicio.png", "celu-app-4-dia-y-horario.png"]):
    ph = Image.open(f"{out}/tmp/{f}").convert("RGBA"); ph = ph.resize((440, int(ph.height * 440 / ph.width)))
    ph = ph.rotate([5, -5][i], expand=True, resample=Image.BICUBIC)
    img.paste(ph, ([70, 540][i], 255), ph)
d.rounded_rectangle([140, 1220, W - 140, 1300], radius=40, fill=(194, 42, 51))
d.text((W / 2, 1260), "1er mes gratis · altoqueturnos.click", font=F(36), fill="white", anchor="mm")
img.save(f"{out}/asi-quedaria.png"); print(f"{out}/asi-quedaria.png")
PY
rm -rf "$OUT/tmp"
