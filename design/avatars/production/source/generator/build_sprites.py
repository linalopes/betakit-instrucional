"""Render every production spritesheet (160x192 RGBA) into ../../sprites/."""
import os
import sys
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from sprites import (FW, FH, COLS, frame_canvases, token_color, draw_body, draw_bottoms,
                     draw_shoes, draw_top, draw_hair, draw_glasses)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

HAIR_SPLIT = {"long", "braids"}   # styles delivered as -front / -back pairs


def hexrgba(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def render(canvases):
    img = Image.new("RGBA", (FW * COLS, FH * 4), (0, 0, 0, 0))
    px = img.load()
    for i, c in enumerate(canvases):
        ox, oy = (i % COLS) * FW, (i // COLS) * FH
        for (x, y), tok in c.px.items():
            px[ox + x, oy + y] = hexrgba(token_color(tok))
    return img


def sheet_specs():
    """path -> list of 20 canvases"""
    specs = {"sprites/body/base.png": frame_canvases(draw_body)}
    for s in ("short", "side-part", "curly", "afro", "long", "bun", "braids"):
        pairs = frame_canvases(lambda p, s=s: draw_hair(p, s))
        if s in HAIR_SPLIT:
            specs[f"sprites/hair/{s}-front.png"] = [f for f, _ in pairs]
            specs[f"sprites/hair/{s}-back.png"] = [b for _, b in pairs]
        else:
            specs[f"sprites/hair/{s}.png"] = [f for f, _ in pairs]
    for s in ("tshirt", "shirt", "overalls", "apron"):
        specs[f"sprites/tops/{s}.png"] = frame_canvases(lambda p, s=s: draw_top(p, s))
    for s in ("trousers", "shorts", "skirt"):
        specs[f"sprites/bottoms/{s}.png"] = frame_canvases(lambda p, s=s: draw_bottoms(p, s))
    for s in ("sneakers", "boots"):
        specs[f"sprites/shoes/{s}.png"] = frame_canvases(lambda p, s=s: draw_shoes(p, s))
    specs["sprites/accessories/glasses.png"] = frame_canvases(draw_glasses)
    return specs


def main():
    for rel, canv in sheet_specs().items():
        out = os.path.join(ROOT, rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        render(canv).save(out, optimize=True)
        print("wrote", rel)


if __name__ == "__main__":
    main()
