"""beta kit avatars v1 — colour system.

Every recolourable region uses a 4-tone ramp: outline, shadow, base, highlight.
Sprites are drawn with one *reference* ramp per region; the runtime swaps each
reference colour for the matching tone of the chosen option (exact RGB match,
single pass). Fixed colours are never swapped.
"""

TONES = ["outline", "shadow", "base", "highlight"]
TONE_KEYS = {"o": "outline", "s": "shadow", "b": "base", "h": "highlight"}


def _hex(c):
    return "#%02X%02X%02X" % tuple(int(round(v)) for v in c)


def _rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _mix(a, b, t):
    a, b = _rgb(a), _rgb(b)
    return _hex(tuple(a[i] + (b[i] - a[i]) * t for i in range(3)))


def _lum(h):
    r, g, b = _rgb(h)
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255


def make_ramp(base, kind):
    """Derive outline / shadow / highlight from a base colour.
    kind: skin | hair | cloth"""
    L = _lum(base)
    if kind == "skin":
        hi = _mix(base, "#FFF1DC", 0.30)
        sh = _mix(base, "#5A2A35", 0.28)
        ol = _mix(base, "#1A0E12", 0.66)
    elif kind == "hair":
        hi = _mix(base, "#FFF6E8", 0.24 if L > 0.12 else 0.16)
        sh = _mix(base, "#140C18", 0.32)
        ol = _mix(base, "#0D0E12", 0.70)
    else:  # cloth / material
        if L < 0.04:          # ink: lift highlight, keep outline pure dark
            hi = _mix(base, "#5A5868", 0.30)
            sh = _mix(base, "#000000", 0.30)
            ol = "#000000"
        elif L > 0.92:        # white / paper: shade cool, keep base bright
            hi = "#FFFFFF" if base.upper() != "#FFFFFF" else "#FFFFFF"
            sh = _mix(base, "#8A8299", 0.24)
            ol = _mix(base, "#0D0E12", 0.72)
        else:
            hi = _mix(base, "#FFFFFF", 0.28)
            sh = _mix(base, "#1B1030", 0.30)
            ol = _mix(base, "#0D0E12", 0.70)
    return {"outline": ol, "shadow": sh, "base": base.upper(), "highlight": hi}


SKIN = {
    "skin-01": "#F2D1AD", "skin-02": "#DFA678", "skin-03": "#C48B60",
    "skin-04": "#A16A48", "skin-05": "#70452F", "skin-06": "#493027",
}
HAIR = {
    "hair-black": "#201D20", "hair-dark-brown": "#3B2924", "hair-brown": "#79513B",
    "hair-blonde": "#C9A454", "hair-ginger": "#A74A32", "hair-gray": "#C4C4C4",
}
CLOTHING = {
    "clothing-purple": "#6D18FF", "clothing-blue": "#0254FF", "clothing-yellow": "#FAD01D",
    "clothing-paper": "#EEEADE", "clothing-white": "#FFFFFF", "clothing-gray": "#3E3C44",
    "clothing-ink": "#0D0E12", "clothing-green": "#478566",
}
BOTTOMS = {
    "bottoms-denim": "#334D6C", "bottoms-ink": "#0D0E12", "bottoms-khaki": "#9F825E",
    "bottoms-sage": "#6C7770", "bottoms-gray": "#3E3C44", "bottoms-paper": "#EEEADE",
}
SHOES = {"ink": "#0D0E12", "paper": "#EEEADE", "brown": "#79513B"}

GROUPS = {
    # group: (options, ramp kind, reference option, layers it applies to)
    "skin": (SKIN, "skin", "skin-03"),
    "hair": (HAIR, "hair", "hair-dark-brown"),
    "clothing": (CLOTHING, "cloth", "clothing-purple"),
    "bottoms": (BOTTOMS, "cloth", "bottoms-denim"),
    "shoes": (SHOES, "cloth", "brown"),
}


def option_ramps(group):
    opts, kind, _ = GROUPS[group]
    return {k: make_ramp(v, kind) for k, v in opts.items()}


def reference_ramp(group):
    opts, kind, ref = GROUPS[group]
    return make_ramp(opts[ref], kind)


# Fixed (protected) colours — never recoloured.
FIXED = {
    "eye": "#1B1720",
    "glasses-frame": "#141219",
    "glasses-glint": "#DDEBF5",
    "apron-outline": "#4E3F2C",
    "apron-shadow": "#9C8160",
    "apron-base": "#BFA27B",
    "apron-highlight": "#D6C19C",
    "tee-outline": "#55525C",
    "tee-shadow": "#B9B3A6",
    "tee-base": "#DAD5C9",
    "tee-highlight": "#ECE8DF",
    "button-gold": "#E8C223",
    "button-light": "#F4F1E8",
    "sole-light": "#F2EFE7",
    "sole-light-edge": "#8E897F",
    "sole-dark": "#2A2630",
    "hair-tie": "#FAD01D",
}
