import os
import sys

from PIL import Image, ImageFilter

RAW = sys.argv[1]
OUT = sys.argv[2]
NAMES = ["gm", "lgtm", "ship-it", "hmm", "on-it", "vibing", "brb", "it-works"]

os.makedirs(OUT, exist_ok=True)
done = []
for i, name in enumerate(NAMES):
    im = Image.open(f"{RAW}/{i}.png").convert("RGBA")
    pad = 40
    big = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0))
    big.paste(im, (pad, pad))
    solid = big.getchannel("A").point(lambda v: 255 if v > 30 else 0)
    ring = solid.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(1.2))
    shadow_alpha = ring.filter(ImageFilter.GaussianBlur(8)).point(lambda v: int(v * 0.28))
    out = Image.new("RGBA", big.size, (0, 0, 0, 0))
    shadow = Image.new("RGBA", big.size, (20, 10, 30, 0))
    shadow.putalpha(shadow_alpha)
    out.alpha_composite(shadow, (0, 6))
    white = Image.new("RGBA", big.size, (255, 255, 255, 0))
    white.putalpha(ring)
    out.alpha_composite(white)
    out.alpha_composite(big)
    out = out.crop(out.getbbox())
    scale = 496 / max(out.size)
    out = out.resize((round(out.width * scale), round(out.height * scale)), Image.LANCZOS)
    final = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    final.alpha_composite(out, ((512 - out.width) // 2, (512 - out.height) // 2))
    stem = f"{OUT}/{i + 1:02d}-{name}"
    final.save(f"{stem}.png")
    quality = 90
    while True:
        final.save(f"{stem}.webp", "WEBP", quality=quality, method=6)
        if os.path.getsize(f"{stem}.webp") < 100_000 or quality <= 40:
            break
        quality -= 10
    done.append(final)

done[0].resize((96, 96), Image.LANCZOS).save(f"{OUT}/tray.png")
sheet = Image.new("RGBA", (512 * 4, 512 * 2), (233, 241, 236, 255))
for i, im in enumerate(done):
    sheet.alpha_composite(im, ((i % 4) * 512, (i // 4) * 512))
sheet.convert("RGB").save(f"{OUT}/preview-sheet.png")
