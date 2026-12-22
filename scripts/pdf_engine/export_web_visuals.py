"""Exporta data/library/unit-visuals.json com SVGs tematizados (WEB_PALETTE) e pranchas públicas."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from scripts.pdf_engine.theme import WEB_PALETTE  # noqa: E402
from scripts.pdf_engine.visual_registry import UNIT_VISUAL_SPECS, build_unit_visuals  # noqa: E402

OUTPUT_PATH = ROOT_DIR / "data" / "library" / "unit-visuals.json"


def export_web_visuals(output_path: Path = OUTPUT_PATH) -> dict[str, list[dict[str, object]]]:
    payload: dict[str, list[dict[str, object]]] = {}
    for unit_code in sorted(UNIT_VISUAL_SPECS.keys()):
        figs, _ = build_unit_visuals(
            unit_code=unit_code,
            counter_start=1,
            palette=WEB_PALETTE,
            for_web=True,
            skip_duplicates_of_briefing=False,
        )
        entries: list[dict[str, object]] = []
        for fig in figs:
            item: dict[str, object] = {
                "figNum": fig.fig_num,
                "kind": fig.kind,
                "caption": fig.caption,
                "source": fig.source,
            }
            if fig.kind == "svg":
                item["svgHtml"] = fig.svg_html
            else:
                item["imagePath"] = fig.image_path
                if fig.photo_filter:
                    item["photoFilter"] = fig.photo_filter
                if fig.notes:
                    item["notes"] = fig.notes
            entries.append(item)
        payload[unit_code] = entries

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return payload


def main() -> int:
    data = export_web_visuals()
    total_figs = sum(len(v) for v in data.values())
    print(f"Exportado {OUTPUT_PATH.relative_to(ROOT_DIR)}: {len(data)} unidades, {total_figs} recursos visuais.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
