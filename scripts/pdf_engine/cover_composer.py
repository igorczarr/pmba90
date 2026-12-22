"""Compositor de capa, contracapa e emblemas 100% opacos em RGB (zero SMask / anti-rosa)."""

from __future__ import annotations

import base64
import io
from pathlib import Path

from PIL import Image, ImageDraw

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
SYMBOL_PATH = ROOT_DIR / "public" / "brand" / "symbol-90.png"
BRASAO_PATH = ROOT_DIR / "public" / "editorial" / "brasao-pmba.png"

NAVY_DARK = (14, 27, 36)       # #0E1B24
NAVY_SURFACE = (20, 37, 49)    # #142531
NAVY_BRAND = (24, 45, 59)      # #182D3B
NAVY_LINE = (38, 62, 78)       # #263E4E
GOLD = (197, 164, 98)          # #C5A462
GOLD_DARK = (168, 138, 82)     # #A88A52


def _to_jpeg_data_uri(img: Image.Image, quality: int = 90) -> str:
    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="JPEG", quality=quality, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def _build_hero_canvas(width: int = 1240, height: int = 1754) -> Image.Image:
    """Composição geométrica naval PMBA90 A4 100% opaca em RGB."""
    img = Image.new("RGB", (width, height), NAVY_DARK)
    draw = ImageDraw.Draw(img)

    # Painel lateral direito tático
    draw.rectangle((int(width * 0.78), 0, width, height), fill=NAVY_SURFACE)
    draw.line((int(width * 0.78), 0, int(width * 0.78), height), fill=GOLD_DARK, width=2)

    # Malha geométrica sutil (grid de carta topográfica)
    step = 88
    for x in range(0, width, step):
        draw.line((x, 0, x, height), fill=NAVY_LINE, width=1)
    for y in range(0, height, step):
        draw.line((0, y, width, y), fill=NAVY_LINE, width=1)

    # Blocos arquitetônicos angulares discretos (Navy Brand #182D3B)
    draw.polygon([(width, 0), (int(width * 0.52), 0), (width, int(height * 0.34))], fill=NAVY_BRAND)
    draw.polygon([(0, height), (0, int(height * 0.74)), (int(width * 0.42), height)], fill=NAVY_SURFACE)

    # Chevrons sutis na área direita
    cx = int(width * 0.89)
    for idx in range(5):
        cy = 480 + idx * 145
        pts = [(cx - 56, cy), (cx, cy - 34), (cx + 56, cy), (cx + 56, cy + 20), (cx, cy - 14), (cx - 56, cy + 20)]
        draw.polygon(pts, fill=NAVY_BRAND, outline=NAVY_LINE)

    # Filetes verticais e mira geométrica minimalista
    target_x, target_y = int(width * 0.78), int(height * 0.49)
    for radius, col in ((220, NAVY_LINE), (150, NAVY_LINE), (88, GOLD_DARK)):
        draw.ellipse((target_x - radius, target_y - radius, target_x + radius, target_y + radius), outline=col, width=2)
    draw.line((target_x - 260, target_y, target_x + 260, target_y), fill=NAVY_LINE, width=1)
    draw.line((target_x, target_y - 260, target_x, target_y + 260), fill=NAVY_LINE, width=1)

    # Faixa superior e inferior douradas sólidas
    draw.rectangle((0, 0, width, 12), fill=GOLD)
    draw.rectangle((0, height - 10, width, height), fill=GOLD_DARK)

    # Cantoneiras táticas no perímetro interno
    m, arm = 54, 42
    corners = [
        ((m, m), (m + arm, m), (m, m + arm)),
        ((width - m, m), (width - m - arm, m), (width - m, m + arm)),
        ((m, height - m), (m + arm, height - m), (m, height - m - arm)),
        ((width - m, height - m), (width - m - arm, height - m), (width - m, height - m - arm)),
    ]
    for origin, horiz, vert in corners:
        draw.line((origin, horiz), fill=GOLD, width=3)
        draw.line((origin, vert), fill=GOLD, width=3)

    return img


def _build_back_canvas(width: int = 1240, height: int = 1754) -> Image.Image:
    """Contracapa naval PMBA90 A4 100% opaca em RGB."""
    img = Image.new("RGB", (width, height), NAVY_DARK)
    draw = ImageDraw.Draw(img)

    step = 110
    for x in range(0, width, step):
        draw.line((x, 0, x, height), fill=NAVY_LINE, width=1)
    for y in range(0, height, step):
        draw.line((0, y, width, y), fill=NAVY_LINE, width=1)

    draw.rectangle((0, 0, width, 10), fill=GOLD_DARK)
    draw.rectangle((0, height - 12, width, height), fill=GOLD)
    draw.rectangle((72, 72, width - 72, height - 72), outline=NAVY_LINE, width=2)
    draw.rectangle((86, 86, width - 86, height - 86), outline=GOLD_DARK, width=1)
    return img


def _compose_brand_mark(size: int = 320) -> str:
    """Compõe public/brand/symbol-90.png sobre #0E1B24 em JPEG RGB opaco."""
    if not SYMBOL_PATH.exists():
        return ""
    canvas = Image.new("RGB", (size, size), NAVY_DARK)
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, size - 1, size - 1), outline=GOLD_DARK, width=4)
    draw.rectangle((8, 8, size - 9, size - 9), outline=NAVY_LINE, width=2)

    mark = Image.open(SYMBOL_PATH).convert("RGBA")
    inner = size - 44
    mark.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    px = (size - mark.width) // 2
    py = (size - mark.height) // 2
    canvas.paste(mark, (px, py), mark)
    return _to_jpeg_data_uri(canvas, quality=92)


def _strip_white_border(rgba: Image.Image, threshold: int = 232) -> Image.Image:
    """Remove fundo branco externo mantendo interior da heráldica intacto (flood-fill nas bordas)."""
    w, h = rgba.size
    pixels = rgba.load()
    if pixels is None:
        return rgba

    def is_light(x: int, y: int) -> bool:
        r, g, b, a = pixels[x, y]
        return a > 0 and r >= threshold and g >= threshold and b >= threshold

    visited = bytearray(w * h)
    stack: list[tuple[int, int]] = []
    for x in range(w):
        if is_light(x, 0):
            stack.append((x, 0))
        if is_light(x, h - 1):
            stack.append((x, h - 1))
    for y in range(h):
        if is_light(0, y):
            stack.append((0, y))
        if is_light(w - 1, y):
            stack.append((w - 1, y))

    while stack:
        x, y = stack.pop()
        idx = y * w + x
        if visited[idx]:
            continue
        visited[idx] = 1
        if not is_light(x, y):
            continue
        pixels[x, y] = (0, 0, 0, 0)
        if x > 0:
            stack.append((x - 1, y))
        if x + 1 < w:
            stack.append((x + 1, y))
        if y > 0:
            stack.append((x, y - 1))
        if y + 1 < h:
            stack.append((x, y + 1))

    bbox = rgba.getbbox()
    return rgba.crop(bbox) if bbox else rgba


def _compose_brasao(size: int = 320) -> str:
    """Compõe public/editorial/brasao-pmba.png sem fundo claro sobre #0E1B24 em JPEG RGB opaco."""
    if not BRASAO_PATH.exists():
        return ""
    canvas = Image.new("RGB", (size, size), NAVY_DARK)
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, size - 1, size - 1), outline=GOLD, width=4)
    draw.rectangle((8, 8, size - 9, size - 9), outline=GOLD_DARK, width=2)

    raw = Image.open(BRASAO_PATH).convert("RGBA")
    cleaned = _strip_white_border(raw)
    inner = size - 48
    cleaned.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    px = (size - cleaned.width) // 2
    py = (size - cleaned.height) // 2
    canvas.paste(cleaned, (px, py), cleaned)
    return _to_jpeg_data_uri(canvas, quality=92)


def load_cover_assets() -> dict[str, str]:
    """Retorna ativos 100% opacos em RGB para capa e contracapa PMBA90."""
    return {
        "hero_baked": _to_jpeg_data_uri(_build_hero_canvas(), quality=88),
        "back_baked": _to_jpeg_data_uri(_build_back_canvas(), quality=86),
        "brand_mark_opaque": _compose_brand_mark(),
        "brasao_opaque": _compose_brasao(),
    }
