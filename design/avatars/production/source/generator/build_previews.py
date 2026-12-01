"""Presentation boards for human review (Canva-ready). Every board is composed
from the delivered production sheets through compose.py — nothing is drawn
separately. Usage: python build_previews.py <path-to-makerspace-preview.png>"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(__file__))
from compose import ROOT, load_json, compose, frame, sheet

M = load_json("manifest.json")
P = load_json("palette.json")
OUT = os.path.join(ROOT, "previews")
os.makedirs(OUT, exist_ok=True)

PAPER, INK, PURPLE, YELLOW, GRAY, WHITE = "#EEEADE", "#0D0E12", "#6D18FF", "#FAD01D", "#3E3C44", "#FFFFFF"
FONT_DIR = "/usr/share/fonts/opentype/inter/"


def font(size, bold=False):
    for name in (("Inter-Bold.otf" if bold else "Inter-Regular.otf"),):
        p = os.path.join(FONT_DIR, name)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


MONO = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 15)
DEFAULT = dict(M["defaultAvatar"])


def cfg(**kw):
    c = dict(DEFAULT)
    c.update(kw)
    return c


_comp = {}


def comp(c):
    key = tuple(sorted(c.items()))
    if key not in _comp:
        _comp[key] = compose(c, M, P)
    return _comp[key]


def up(img, s):
    return img.resize((img.width * s, img.height * s), Image.NEAREST)


def board(w, h, title, subtitle):
    im = Image.new("RGBA", (w, h), PAPER)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 86), fill=INK)
    d.rectangle((0, 86, w, 92), fill=PURPLE)
    d.text((40, 18), title, font=font(30, True), fill=WHITE)
    d.text((40, 56), subtitle, font=font(16), fill=YELLOW)
    return im, d


def shadow(d, cx, by, s):
    d.ellipse((cx - 7 * s, by - 2 * s, cx + 7 * s, by + 1 * s), fill="#D8D2C2")


def put_avatar(im, d, c, idx, x, y, s, ground=True):
    """x, y = top-left of the frame box (32*s by 48*s)."""
    if ground:
        shadow(d, x + 16 * s, y + 45 * s, s)
    im.alpha_composite(up(frame(comp(c), idx), s), (x, y))


# ---------------------------------------------------------------- collection
CHARS = [
    cfg(),
    cfg(skin="skin-01", hair="long", hairColor="hair-ginger", top="shirt", topColor="clothing-paper",
        bottom="skirt", bottomColor="bottoms-sage", shoes="boots", shoeColor="brown", glasses="glasses"),
    cfg(skin="skin-05", hair="afro", hairColor="hair-black", top="overalls", topColor="clothing-blue",
        shoes="sneakers", shoeColor="paper"),
    cfg(skin="skin-02", hair="bun", hairColor="hair-blonde", top="apron", topColor="clothing-green",
        bottom="trousers", bottomColor="bottoms-ink", shoes="boots", shoeColor="ink"),
    cfg(skin="skin-06", hair="braids", hairColor="hair-black", top="tshirt", topColor="clothing-yellow",
        bottom="shorts", bottomColor="bottoms-denim", shoeColor="paper", glasses="glasses"),
    cfg(skin="skin-04", hair="bald", top="shirt", topColor="clothing-ink", bottom="trousers",
        bottomColor="bottoms-khaki", shoes="boots", shoeColor="brown", glasses="glasses"),
    cfg(skin="skin-03", hair="curly", hairColor="hair-brown", top="apron", topColor="clothing-purple",
        bottom="skirt", bottomColor="bottoms-gray", shoeColor="ink"),
    cfg(skin="skin-01", hair="side-part", hairColor="hair-gray", top="shirt", topColor="clothing-blue",
        bottom="trousers", bottomColor="bottoms-gray", shoeColor="brown", glasses="glasses"),
    cfg(skin="skin-05", hair="long", hairColor="hair-dark-brown", top="tshirt", topColor="clothing-white",
        bottom="trousers", bottomColor="bottoms-denim", shoeColor="ink"),
    cfg(skin="skin-02", hair="short", hairColor="hair-ginger", top="overalls", topColor="clothing-yellow",
        shoes="boots", shoeColor="brown"),
    cfg(skin="skin-06", hair="bun", hairColor="hair-gray", top="tshirt", topColor="clothing-gray",
        bottom="skirt", bottomColor="bottoms-paper", shoeColor="ink", glasses="glasses"),
    cfg(skin="skin-04", hair="afro", hairColor="hair-dark-brown", top="overalls", topColor="clothing-green",
        shoes="sneakers", shoeColor="ink", glasses="glasses"),
]


def short_label(c):
    return [f"{c['skin']} · {c['hair']}", f"{c['top']} {c['topColor'].replace('clothing-', '')}",
            ("(overalls) " if c["top"] == "overalls" else "") + f"{c['bottom']} {c['bottomColor'].replace('bottoms-', '')}",
            f"{c['shoes']} {c['shoeColor']}" + (" · glasses" if c["glasses"] == "glasses" else "")]


def collection():
    s, cw, ch, cols = 6, 300, 420, 6
    im, d = board(cols * cw + 80, 2 * ch + 150, "beta kit avatars v1 — character collection",
                  "12 avatars composed from the modular production layers · idle, facing down · 6x nearest-neighbour")
    for i, c in enumerate(CHARS):
        x0, y0 = 40 + (i % cols) * cw, 120 + (i // cols) * ch
        put_avatar(im, d, c, 0, x0 + (cw - 32 * s) // 2, y0, s)
        for j, line in enumerate(short_label(c)):
            d.text((x0 + 12, y0 + 48 * s + 4 + j * 18), line, font=MONO, fill=INK if j else PURPLE)
    im.save(os.path.join(OUT, "character-collection.png"))


# ---------------------------------------------------------------- options
def options():
    s, cell, rowh = 4, 150, 262
    cats = M["categories"]
    rows = [
        ("skin", lambda o: cfg(skin=o)),
        ("hair", lambda o: cfg(hair=o)),
        ("hairColor", lambda o: cfg(hair="long", hairColor=o)),
        ("top", lambda o: cfg(top=o)),
        ("topColor", lambda o: cfg(topColor=o)),
        ("bottom", lambda o: cfg(bottom=o, top="tshirt")),
        ("bottomColor", lambda o: cfg(bottomColor=o)),
        ("shoes", lambda o: cfg(shoes=o, shoeColor="brown", bottom="shorts")),
        ("shoeColor", lambda o: cfg(shoeColor=o)),
        ("glasses", lambda o: cfg(glasses=o)),
    ]
    W = 260 + 8 * cell + 40
    im, d = board(W, 120 + len(rows) * rowh, "beta kit avatars v1 — customization options",
                  "every option by category with its manifest id · idle, facing down · 4x")
    for r, (cat, mk) in enumerate(rows):
        y0 = 120 + r * rowh
        d.rectangle((40, y0, W - 40, y0 + rowh - 14), fill="#E4DFD0")
        d.text((60, y0 + 18), cats[cat]["label"], font=font(22, True), fill=INK)
        d.text((60, y0 + 50), f'"{cat}"', font=MONO, fill=PURPLE)
        d.text((60, y0 + 72), cats[cat]["kind"], font=MONO, fill=GRAY)
        for i, o in enumerate(cats[cat]["options"]):
            x0 = 260 + i * cell
            put_avatar(im, d, mk(o["id"]), 0, x0 + (cell - 128) // 2, y0 + 8, s)
            if "paletteOption" in o:
                grp = cats[cat]["paletteGroup"]
                ramp = P["palettes"][grp]["options"][o["id"]]["ramp"]
                for k, t in enumerate(("highlight", "base", "shadow", "outline")):
                    d.rectangle((x0 + 22 + k * 27, y0 + 205, x0 + 46 + k * 27, y0 + 217), fill=ramp[t])
            d.text((x0 + 10, y0 + 224), o["id"], font=MONO, fill=INK)
    im.save(os.path.join(OUT, "customization-options.png"))


# ---------------------------------------------------------------- directions
def directions():
    s, cw = 6, 220
    sel = [CHARS[i] for i in (0, 1, 2, 3, 4, 6)]
    im, d = board(260 + 4 * cw + 40, 140 + len(sel) * 310, "beta kit avatars v1 — four directions",
                  "idle frame of each direction row (down · left · right · up) · 6x · same anchor (16,44) in every frame")
    for j, name in enumerate(M["directionOrder"]):
        d.text((260 + j * cw + 70, 104), name, font=font(20, True), fill=PURPLE)
    for i, c in enumerate(sel):
        y0 = 140 + i * 310
        for k, line in enumerate(short_label(c)):
            d.text((40, y0 + 90 + k * 18), line, font=MONO, fill=INK)
        for j, name in enumerate(M["directionOrder"]):
            put_avatar(im, d, c, M["animations"]["frames"][name]["idle"], 260 + j * cw + 14, y0, s)
    im.save(os.path.join(OUT, "four-directions.png"))


# ---------------------------------------------------------------- gif
def walk_gif():
    s, cw = 4, 160
    sel = [CHARS[i] for i in (0, 1, 2, 3)]
    W, H = 40 + 4 * cw + 20, 70 + len(sel) * 210
    frames = []
    for t in range(8):  # two full cycles of 4 walk frames
        im = Image.new("RGBA", (W, H), PAPER)
        d = ImageDraw.Draw(im)
        for j, name in enumerate(M["directionOrder"]):
            d.text((40 + j * cw + 45, 20), name, font=font(18, True), fill=PURPLE)
        for i, c in enumerate(sel):
            for j, name in enumerate(M["directionOrder"]):
                idx = M["animations"]["frames"][name]["walk"][t % 4]
                put_avatar(im, d, c, idx, 40 + j * cw + 16, 60 + i * 210, s)
        frames.append(im.convert("P", palette=Image.ADAPTIVE, colors=255))
    frames[0].save(os.path.join(OUT, "walk-cycle.gif"), save_all=True, append_images=frames[1:],
                   duration=[120, 130] * 4, loop=0, disposal=2)


# ---------------------------------------------------------------- map
def map_scale(map_path):
    base = Image.open(map_path).convert("RGBA")
    world = base.copy()
    F = M["animations"]["frames"]
    # (label, anchor x, anchor y in map pixels, char, frame)
    spots = [
        ("Entrada beta kit", 912, 1300, CHARS[0], F["up"]["walk"][0]),
        ("Copa / Cozinha", 880, 1008, CHARS[3], F["down"]["idle"]),
        ("Bancada de eletrônica", 300, 760, CHARS[1], F["up"]["idle"]),
        ("Espaço de papelão", 400, 488, CHARS[2], F["right"]["walk"][1]),
        ("Porta papelão → copa", 640, 600, CHARS[4], F["left"]["walk"][2]),
        ("Copa (mesa)", 700, 700, CHARS[6], F["right"]["idle"]),
    ]
    for _, ax, ay, c, idx in spots:
        world.alpha_composite(frame(comp(c), idx), (ax - M["anchor"]["x"], ay - M["anchor"]["y"]))

    # native 1:1 crop + 4x detail crops
    nat_box = (160, 430, 1060, 1340)
    nat = world.crop(nat_box)
    z = 4
    det_w, det_h = 120, 90
    W = 40 + nat.width + 40 + 2 * (det_w * z) + 40 + 40
    H = 120 + max(nat.height + 60, 3 * (det_h * z + 60)) + 20
    im, d = board(W, H, "beta kit avatars v1 — map scale comparison",
                  "real makerspace map (design/tiled/production/preview.png, unmodified) · left: native 1:1 · right: 4x nearest-neighbour detail")
    d.text((40, 104), "native scale 1:1 — tile 32x32 px, avatar frame 32x48 px", font=font(16, True), fill=INK)
    im.alpha_composite(nat, (40, 130))
    for i, (label, ax, ay, c, idx) in enumerate(spots):
        col, row = i % 2, i // 2
        x0 = 40 + nat.width + 40 + col * (det_w * z + 40)
        y0 = 130 + row * (det_h * z + 60)
        box = (ax - det_w // 2, ay - det_h + 24, ax + det_w // 2, ay + 24)
        im.alpha_composite(up(world.crop(box), z), (x0, y0))
        d.text((x0, y0 - 24), f"{label}  (anchor {ax},{ay})", font=font(15, True), fill=INK)
        # mark spot on native panel
        if nat_box[0] <= ax < nat_box[2] and nat_box[1] <= ay < nat_box[3]:
            px, py = 40 + ax - nat_box[0], 130 + ay - nat_box[1]
            d.text((px + 14, py - 50), str(i + 1), font=font(16, True), fill=PURPLE)
            d.text((x0 + det_w * z - 24, y0 - 24), str(i + 1), font=font(16, True), fill=PURPLE)
    im.save(os.path.join(OUT, "map-scale-comparison.png"))
    world.save(os.path.join(OUT, "map-scale-full-native.png"))


# ---------------------------------------------------------------- composition
def composition():
    from compose import layers_for, recolor
    F = M["animations"]["frames"]
    cases = [
        ("Long hair + glasses", cfg(hair="long", hairColor="hair-blonde", glasses="glasses", top="shirt",
                                    topColor="clothing-blue", skin="skin-02"), "left"),
        ("Volume hair (afro) + overalls", cfg(hair="afro", hairColor="hair-black", top="overalls",
                                              topColor="clothing-yellow", skin="skin-06"), "down"),
        ("Apron + trousers", cfg(top="apron", topColor="clothing-blue", bottom="trousers",
                                 bottomColor="bottoms-khaki", skin="skin-04", hair="curly"), "right"),
        ("Apron + skirt", cfg(top="apron", topColor="clothing-paper", bottom="skirt", bottomColor="bottoms-ink",
                              skin="skin-01", hair="braids", hairColor="hair-ginger", glasses="glasses"), "down"),
        ("Braids, back view", cfg(hair="braids", hairColor="hair-dark-brown", skin="skin-05", top="overalls",
                                  topColor="clothing-purple"), "up"),
        ("Long hair, back view", cfg(hair="long", hairColor="hair-gray", skin="skin-03", top="apron",
                                     topColor="clothing-green", bottom="shorts", bottomColor="bottoms-denim"), "up"),
    ]
    s = 4
    cw = 32 * s + 14
    W = 40 + 270 + 7 * cw + 40 + 4 * cw + 40 + 6 * 80 + 40
    rowh = 48 * s + 70
    im, d = board(W, 140 + len(cases) * rowh + 40, "beta kit avatars v1 — composition test",
                  "real production layers, recoloured via palette.json and stacked in manifest order · walk frames · all 6 skin tones")
    for i, (label, c, dirn) in enumerate(cases):
        y0 = 120 + i * rowh
        d.rectangle((30, y0, W - 30, y0 + rowh - 12), fill="#E4DFD0")
        d.text((44, y0 + 14), label, font=font(18, True), fill=INK)
        d.text((44, y0 + 42), f"direction: {dirn}", font=MONO, fill=PURPLE)
        for k, line in enumerate(short_label(c)):
            d.text((44, y0 + 70 + k * 18), line, font=MONO, fill=GRAY)
        idx = F[dirn]["walk"][0]
        x = 40 + 270
        for path, grp, col in layers_for(c, M):
            sh = sheet(path)
            if grp:
                sh = recolor(sh, grp, col, P)
            im.alpha_composite(up(frame(sh, idx), s), (x, y0 + 30))
            d.text((x, y0 + 8), os.path.basename(os.path.dirname(path)) + "/" + os.path.basename(path)[:-4],
                   font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 11), fill=INK)
            x += cw
        d.text((x + 6, y0 + 110), "=", font=font(30, True), fill=PURPLE)
        x = 40 + 270 + 7 * cw + 20
        for k, wi in enumerate(F[dirn]["walk"]):
            put_avatar(im, d, c, wi, x + k * cw, y0 + 30, s)
            d.text((x + k * cw + 40, y0 + 8), f"frame {wi}", font=MONO, fill=INK)
        # skin sweep (idle) at 2x
        x = 40 + 270 + 7 * cw + 40 + 4 * cw
        for k, sk in enumerate(M["categories"]["skin"]["options"]):
            put_avatar(im, d, dict(c, skin=sk["id"]), F[dirn]["walk"][k % 4], x + k * 80, y0 + 70, 2)
    im.save(os.path.join(OUT, "composition-test.png"))


if __name__ == "__main__":
    collection()
    options()
    directions()
    walk_gif()
    composition()
    if len(sys.argv) > 1:
        map_scale(sys.argv[1])
    print("previews done")
