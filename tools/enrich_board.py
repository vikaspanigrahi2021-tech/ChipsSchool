"""Gives the blueprint's real board (img/bp-real*.jpg) a finished, dark PCB look without moving any geometry,
so it still lines up with img/bp-draw*.jpg.

  python tools/enrich_board.py img/bp-real-src.jpg      (writes img/bp-real.jpg and img/bp-real-1000.jpg)

- background -> matte black solder mask with grain, a soft key light on the chip and darker edges;
  the render's own contact shadows are kept by modulating with its brightness
- vias (ellipses in the board's perspective) and silkscreen labels on the bare board
- copper traces -> warmer, brighter metal with a lit edge and a gentle sheen
- the top LED's glow, which the render clipped at a hard line, is redrawn as a full radial glow
- the chip's top gets a faint mould texture and a soft reflection
Needs Pillow, NumPy and fontTools (for the bundled JetBrains Mono)."""
import io, sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = Image.open(sys.argv[1]).convert("RGB")
W, H = src.size
assert (W, H) == (2000, 1125), "expects the 2000×1125 render"
im = np.asarray(src).astype(np.float32) / 255.0
R, G, B = im[..., 0], im[..., 1], im[..., 2]
lum = .2126 * R + .7152 * G + .0722 * B
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255.0

def poly_mask(pts, grow=0):
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255)
    if grow: m = m.filter(ImageFilter.MaxFilter(grow * 2 + 1))
    return np.asarray(m).astype(np.float32) / 255.0

# ---- masks ----
chip = poly_mask([(1062, 350), (1345, 450), (1350, 470), (1185, 680), (858, 520), (860, 495)], grow=6)
chip_top = poly_mask([(1066, 360), (1335, 455), (1182, 640), (868, 505)])
sat = im.max(-1) - im.min(-1)
copper = np.clip(((R - B) - .12) / .08, 0, 1) * np.clip(((G - B) - .045) / .04, 0, 1) * (lum < .5) * (1 - chip)
copper = blur(copper, .6)
# the LEDs' halo: board tinted red (green and blue stay together); it is board, so it gets replaced too,
# and the glows are drawn again cleanly at the end
halo = (R - G > .04) * (np.abs(G - B) < .07) * (lum < .55)
bare = (((sat < .075) * (lum < .32)) | (halo > 0)) * (lum > .12) * (lum < .55)   # pins and chrome (brighter) stay
bare[:60] = np.maximum(bare[:60], (lum[:60] < .5))           # the far edge of the board at the top
bg = bare * (1 - chip) * (1 - np.clip(copper * 3, 0, 1))
bg = blur(bg.astype(np.float32), 1.2)
bg = np.clip((bg - .35) / .5, 0, 1)

# ---- background: matte black solder mask ----
base_l = blur(lum, 40)                     # the render's broad lighting
shade = np.clip(lum / np.maximum(base_l, 1e-3), .35, 1.25)   # its contact shadows, relative to that lighting
cx, cy = 1100, 520
d = np.sqrt(((xx - cx) / 1.0) ** 2 + ((yy - cy) / .62) ** 2)
key = .55 + .75 * np.exp(-(d / 900) ** 2)  # a soft key light on the chip, falling away to dark edges
grain = rng.normal(0, 1, (H, W)).astype(np.float32)
grain = blur(grain * .5 + .5, .7) - .5
weave = blur(rng.normal(0, 1, (H // 3, W // 3)).astype(np.float32) * .5 + .5, 1.5)
weave = np.asarray(Image.fromarray((weave * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255 - .5
mask_col = np.array([.082, .094, .090], np.float32)   # near-black with a cool green cast, like a matte PCB
new_bg = mask_col * (key * shade * (1 + grain * .18 + weave * .12))[..., None]
# a faint sheen where the key light grazes the mask
new_bg += np.array([.05, .055, .06], np.float32) * (np.exp(-(d / 520) ** 2) * .35)[..., None]

out = im.copy()
out = out * (1 - bg[..., None]) + new_bg * bg[..., None]

# ---- vias and silkscreen, only on bare board ----
layer = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(layer)
free = (bg > .95).astype(np.uint8)
free_far = np.asarray(Image.fromarray(free * 255).filter(ImageFilter.MinFilter(31))) > 0
placed = 0
for _ in range(4000):
    if placed >= 70: break
    x, y = int(rng.uniform(60, W - 60)), int(rng.uniform(120, H - 40))
    if not free_far[y, x]: continue
    s = .55 + .75 * (y / H)                      # nearer the camera, bigger
    rx, ry = 7 * s, 3.6 * s
    dr.ellipse([x - rx, y - ry, x + rx, y + ry], fill=(156, 104, 52, 210))
    dr.ellipse([x - rx * .45, y - ry * .45, x + rx * .45, y + ry * .45], fill=(8, 9, 9, 255))
    placed += 1
# silkscreen labels: drawn flat, then squashed into the board's tilt
fnt_path = ROOT / "fonts" / "JetBrainsMono.woff2"
try:
    from fontTools.ttLib import TTFont
    t = TTFont(str(fnt_path)); t.flavor = None; buf = io.BytesIO(); t.save(buf); buf.seek(0)
    font = ImageFont.truetype(buf, 30)
except Exception:
    font = ImageFont.load_default()
labels = [("U1", 1300, 340), ("Y1", 560, 540), ("C1", 830, 330), ("C2", 735, 440), ("C3", 640, 600), ("D1", 1130, 330),
          ("D2", 1700, 520), ("C4", 1200, 880), ("C5", 1580, 455), ("CHIPSCHOOL · REV A", 1460, 960)]
free_lbl = bg > .9
for text, x, y in labels:
    tl = Image.new("RGBA", (420, 60), (0, 0, 0, 0)); ImageDraw.Draw(tl).text((4, 6), text, font=font, fill=(214, 216, 210, 150))
    s = .55 + .6 * (y / H)
    tl = tl.resize((int(420 * s), int(60 * s * .55)), Image.LANCZOS)
    tl = tl.transform(tl.size, Image.AFFINE, (1, .55, -tl.size[1] * .55 * .5, 0, 1, 0), Image.BICUBIC)   # lean with the board
    ox, oy = int(x - 20 * s), int(y)
    ink = np.asarray(tl)[..., 3] > 20
    ys, xs = np.nonzero(ink)
    if len(xs) and free_lbl[np.clip(oy + ys, 0, H - 1), np.clip(ox + xs, 0, W - 1)].mean() < .97:
        print("label skipped (not on bare board):", text); continue
    layer.alpha_composite(tl, (ox, oy))
lay = np.asarray(layer).astype(np.float32) / 255.0
a = lay[..., 3:4] * bg[..., None]
out = out * (1 - a) + lay[..., :3] * a

# ---- copper: warmer metal, a lit edge and a sheen ----
cu = np.array([.80, .47, .22], np.float32)
c_l = np.clip(lum / .3, .35, 1.4)
sheen = .75 + .5 * np.clip(np.sin((xx * .6 + yy) / 140.0) * .5 + .5, 0, 1) ** 3
edge = np.clip(copper - blur(copper, 2.2), 0, 1) * 2.2
cu_col = cu * (c_l * sheen)[..., None] + np.array([1, .78, .55], np.float32) * (edge * .35)[..., None]
k = copper[..., None] * .85
out = out * (1 - k) + cu_col * k

# ---- chip: mould texture and a soft reflection on the top ----
mould = blur(rng.normal(0, 1, (H, W)).astype(np.float32) * .5 + .5, 1.2) - .5
refl = np.exp(-(((xx - 1150) * .8 + (yy - 430)) / 140.0) ** 2) * .07
ct = chip_top[..., None]
out = out * (1 - ct) + (out * (1 + mould[..., None] * .25) + refl[..., None]) * ct

# ---- the LEDs' glows, drawn again whole: a wide soft halo on the board and a hot core ----
glow_col = np.array([1.0, .22, .14], np.float32)
for lx, ly, size in [(1080, 282, 1.0), (1565, 612, .9), (1630, 632, .9)]:
    gd = np.sqrt((xx - lx) ** 2 + ((yy - ly) / .62) ** 2)      # flattened: the light lies on the board
    glow = (np.exp(-(gd / (120 * size)) ** 2) * .55 + np.exp(-(gd / (42 * size)) ** 2) * .5)
    out = out + glow_col * glow[..., None] * (1 - out) * .85      # screen-like, so bright parts don't clip

out = np.clip(out, 0, 1)
img = Image.fromarray((out * 255 + .5).astype(np.uint8))
img.save(ROOT / "img" / "bp-real.jpg", quality=88, optimize=True, progressive=True)
img.resize((1000, 563), Image.LANCZOS).save(ROOT / "img" / "bp-real-1000.jpg", quality=86, optimize=True, progressive=True)
print("bg", round(float(bg.mean()), 3), "copper", round(float(copper.mean()), 3), "vias", placed)
