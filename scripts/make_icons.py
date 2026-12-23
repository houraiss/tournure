"""Draw the app icons (two speech bubbles on brick red) with no extra libraries.

Writes app/icons/: icon.svg (browser tab), apple-touch-icon.png (180),
icon-192.png, icon-512.png and icon-maskable-512.png (Android's shaped icons).
Run:  python scripts/make_icons.py
"""

import math
import struct
import zlib
from pathlib import Path

ICONS = Path(__file__).resolve().parent.parent / "app" / "icons"

BRICK = (200, 55, 30)
INK = (31, 27, 22)
WHITE = (255, 255, 255)
PAPER = (244, 242, 238)

# Geometry in a 0..1 square.
B1 = (0.14, 0.155, 0.62, 0.475, 0.075)          # white bubble: x0, y0, x1, y1, radius
T1 = ((0.22, 0.455), (0.34, 0.455), (0.20, 0.585))
BARS1 = [(0.22, 0.245, 0.54, 0.285), (0.22, 0.33, 0.46, 0.37)]
B2 = (0.38, 0.415, 0.86, 0.735, 0.075)          # dark bubble
T2 = ((0.66, 0.715), (0.78, 0.715), (0.80, 0.845))
BARS2 = [(0.46, 0.505, 0.78, 0.545), (0.46, 0.59, 0.70, 0.63)]
OUTLINE = 0.03


def sd_rrect(x0, y0, x1, y1, r):
    cx, cy, hx, hy = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - r, (y1 - y0) / 2 - r

    def f(x, y):
        qx, qy = abs(x - cx) - hx, abs(y - cy) - hy
        return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - r
    return f


def sd_tri(p0, p1, p2):
    pts = (p0, p1, p2)
    s = math.copysign(1.0, (p1[0] - p0[0]) * (p0[1] - p2[1]) - (p1[1] - p0[1]) * (p0[0] - p2[0]))

    def f(x, y):
        best, cross = 1e9, 1e9
        for i in range(3):
            a, b = pts[i], pts[(i + 1) % 3]
            ex, ey = b[0] - a[0], b[1] - a[1]
            vx, vy = x - a[0], y - a[1]
            t = max(0.0, min(1.0, (vx * ex + vy * ey) / (ex * ex + ey * ey)))
            dx, dy = vx - ex * t, vy - ey * t
            best = min(best, dx * dx + dy * dy)
            cross = min(cross, s * (vx * ey - vy * ex))
        d = math.sqrt(best)
        return d if cross < 0 else -d   # negative inside
    return f


def union(*fs):
    return lambda x, y: min(f(x, y) for f in fs)


def grow(f, w):
    return lambda x, y: f(x, y) - w


def pill(x0, y0, x1, y1):
    return sd_rrect(x0, y0, x1, y1, (y1 - y0) / 2)


bubble1 = union(sd_rrect(*B1), sd_tri(*T1))
bubble2 = union(sd_rrect(*B2), sd_tri(*T2))
LAYERS = [
    (bubble1, WHITE, (0.13, 0.15, 0.63, 0.59)),
    *[(pill(*b), BRICK, (b[0] - .01, b[1] - .01, b[2] + .01, b[3] + .01)) for b in BARS1],
    (grow(bubble2, OUTLINE), BRICK, (0.34, 0.38, 0.90, 0.88)),
    (bubble2, INK, (0.37, 0.40, 0.87, 0.85)),
    *[(pill(*b), PAPER, (b[0] - .01, b[1] - .01, b[2] + .01, b[3] + .01)) for b in BARS2],
]


def render(size: int, scale: float = 1.0) -> bytes:
    """Full-bleed square icon; `scale` shrinks the artwork (maskable safe zone)."""
    px = 1.0 / size
    rows = []
    for j in range(size):
        uy = 0.5 + ((j + 0.5) / size - 0.5) / scale
        row = bytearray(b"\x00")
        for i in range(size):
            ux = 0.5 + ((i + 0.5) / size - 0.5) / scale
            r, g, b = BRICK
            for fn, (cr, cg, cb), (bx0, by0, bx1, by1) in LAYERS:
                if ux < bx0 or ux > bx1 or uy < by0 or uy > by1:
                    continue
                cov = 0.5 - fn(ux, uy) * scale / px
                if cov <= 0:
                    continue
                if cov > 1:
                    cov = 1.0
                r += (cr - r) * cov
                g += (cg - g) * cov
                b += (cb - b) * cov
            row += bytes((int(r + 0.5), int(g + 0.5), int(b + 0.5)))
        rows.append(bytes(row))
    return png(size, size, b"".join(rows))


def png(w: int, h: int, raw: bytes) -> bytes:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def svg() -> str:
    S = 512
    hexc = lambda c: "#%02x%02x%02x" % c  # noqa: E731

    def rect(x0, y0, x1, y1, r, fill, extra=""):
        return (f'<rect x="{x0*S:.1f}" y="{y0*S:.1f}" width="{(x1-x0)*S:.1f}" height="{(y1-y0)*S:.1f}" '
                f'rx="{r*S:.1f}" fill="{fill}"{extra}/>')

    def tri(p, fill, extra=""):
        d = "M" + "L".join(f"{x*S:.1f} {y*S:.1f}" for x, y in p) + "Z"
        return f'<path d="{d}" fill="{fill}"{extra}/>'

    stroke = f' stroke="{hexc(BRICK)}" stroke-width="{2*OUTLINE*S:.1f}" stroke-linejoin="round"'
    parts = [
        f'<rect width="{S}" height="{S}" rx="112" fill="{hexc(BRICK)}"/>',
        rect(*B1, hexc(WHITE)), tri(T1, hexc(WHITE)),
        *[rect(*b, (b[3] - b[1]) / 2, hexc(BRICK)) for b in BARS1],
        rect(*B2, hexc(INK), stroke), tri(T2, hexc(INK), stroke),
        rect(*B2, hexc(INK)), tri(T2, hexc(INK)),
        *[rect(*b, (b[3] - b[1]) / 2, hexc(PAPER)) for b in BARS2],
    ]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}">' + "".join(parts) + "</svg>\n"


def main() -> None:
    ICONS.mkdir(parents=True, exist_ok=True)
    (ICONS / "icon.svg").write_text(svg(), encoding="utf-8")
    for name, size, scale in [("apple-touch-icon.png", 180, 1.0), ("icon-192.png", 192, 1.0),
                              ("icon-512.png", 512, 1.0), ("icon-maskable-512.png", 512, 0.78)]:
        (ICONS / name).write_bytes(render(size, scale))
        print("wrote", name)
    print("wrote icon.svg")


if __name__ == "__main__":
    main()
