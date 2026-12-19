"""Auditable downloader and extractor for PMBA 90 study library sources.

Saves raw files outside Git under /storage/library/<category>/<slug>/ and writes
a compact, versionable manifest to data/library/sources-manifest.json.

Never bypasses CAPTCHAs, Cloudflare challenges, paywalls, or logins: blocked
sources are recorded honestly as `manual_required` or `unavailable`.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urljoin, urlparse

import fitz  # PyMuPDF
import requests
from bs4 import BeautifulSoup

from source_registry import SOURCES, sanitize_url

REPO_ROOT = Path(__file__).resolve().parents[2]
STORAGE_ROOT = REPO_ROOT / "storage" / "library"
MANIFEST_PATH = REPO_ROOT / "data" / "library" / "sources-manifest.json"
MAX_DOWNLOAD_BYTES = 80 * 1024 * 1024  # 80 MB safety cap
USER_AGENT = "PMBA90-StudyLibraryBot/1.0 (+educational-local-ingest)"

ANTI_BOT_MARKERS = (
    "cf-browser-verification",
    "attention required! | cloudflare",
    "just a moment...",
    "recaptcha",
    "hcaptcha",
    "verify you are human",
    "enable javascript and cookies to continue",
)


def detect_html_encoding(raw_bytes: bytes, header_encoding: str | None, url: str) -> str:
    """Resolve correct HTML charset, handling Planalto's windows-1252/latin-1 pages."""
    sample = raw_bytes[:4096].decode("ascii", errors="ignore")
    meta_match = re.search(r'charset\s*=\s*["\']?([a-zA-Z0-9_\-]+)', sample, re.IGNORECASE)
    if meta_match:
        return meta_match.group(1).lower()
    if "planalto.gov.br" in url.lower():
        try:
            raw_bytes.decode("utf-8")
            return "utf-8"
        except UnicodeDecodeError:
            return "windows-1252"
    if header_encoding and header_encoding.lower() not in ("iso-8859-1", "latin-1"):
        return header_encoding
    try:
        raw_bytes.decode("utf-8")
        return "utf-8"
    except UnicodeDecodeError:
        return "windows-1252"


def is_anti_bot_html(html_text: str) -> bool:
    """Detect common anti-bot/CAPTCHA interstitials without trying to bypass them."""
    lowered = html_text[:8000].lower()
    if len(html_text) < 25000:
        return any(marker in lowered for marker in ANTI_BOT_MARKERS)
    return False


def find_dspace_bitstream_url(html_text: str, base_url: str) -> str | None:
    """Find a public PDF or XLSX bitstream link on eduCAPES/DSpace/gov pages."""
    soup = BeautifulSoup(html_text, "html.parser")
    candidates: list[tuple[int, str]] = []
    for tag in soup.find_all("a", href=True):
        href = str(tag["href"]).strip()
        if not href or href.startswith("#") or href.startswith("javascript:"):
            continue
        full = urljoin(base_url, href)
        low = full.lower()
        text = tag.get_text(" ", strip=True).lower()
        if "/bitstream/" in low and ".pdf" in low:
            candidates.append((10, full))
        elif "/bitstream/" in low and (".xlsx" in low or ".xls" in low):
            candidates.append((9, full))
        elif low.endswith(".pdf") or ".pdf?" in low or "/download" in low and "pdf" in text:
            candidates.append((8, full))
        elif low.endswith(".xlsx") or ".xlsx?" in low:
            candidates.append((7, full))
        elif "/bitstreams/" in low and "download" in low:
            candidates.append((6, full))
    if not candidates:
        return None
    candidates.sort(key=lambda item: item[0], reverse=True)
    return candidates[0][1]


def extract_pdf_data(pdf_path: Path) -> dict[str, Any]:
    doc = fitz.open(pdf_path)
    try:
        toc_raw = doc.get_toc(simple=True)
        toc = [f"{'  ' * max(0, lvl - 1)}{title.strip()} (p. {page})" for lvl, title, page in toc_raw[:60]]
        pages: list[dict[str, Any]] = []
        for idx in range(len(doc)):
            text = doc[idx].get_text("text").strip()
            pages.append({"page": idx + 1, "text": text})
        return {
            "format": "pdf",
            "page_count": len(doc),
            "toc": toc,
            "pages": pages,
        }
    finally:
        doc.close()


def extract_html_data(html_text: str, source_url: str) -> dict[str, Any]:
    soup = BeautifulSoup(html_text, "html.parser")
    for tag in soup(["script", "style", "noscript", "svg", "iframe"]):
        tag.decompose()
    title = soup.title.get_text(" ", strip=True) if soup.title else ""
    toc: list[str] = []
    for heading in soup.find_all(["h1", "h2", "h3"]):
        txt = re.sub(r"\s+", " ", heading.get_text(" ", strip=True))
        if 2 <= len(txt) <= 140 and txt not in toc:
            toc.append(txt)
        if len(toc) >= 60:
            break
    body_text = soup.get_text("\n", strip=True)
    cleaned_lines = [line.strip() for line in body_text.splitlines() if line.strip()]
    full_text = "\n".join(cleaned_lines)
    # Chunk into pseudo-pages of ~3500 chars for traceability
    pages: list[dict[str, Any]] = []
    chunk_size = 3500
    for i in range(0, len(full_text), chunk_size):
        pages.append({"page": (i // chunk_size) + 1, "text": full_text[i : i + chunk_size]})
    return {
        "format": "html",
        "title": title,
        "source_url": source_url,
        "page_count": len(pages),
        "char_count": len(full_text),
        "toc": toc,
        "pages": pages,
    }


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def fetch_with_retries(
    session: requests.Session,
    url: str,
    timeout: tuple[int, int] = (15, 45),
    max_retries: int = 2,
) -> requests.Response:
    last_err: Exception | None = None
    for attempt in range(max_retries + 1):
        try:
            res = session.get(url, timeout=timeout, stream=True, allow_redirects=True)
            if res.status_code in (500, 502, 503, 504) and attempt < max_retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            return res
        except requests.RequestException as err:
            last_err = err
            if attempt < max_retries:
                time.sleep(1.5 * (attempt + 1))
    assert last_err is not None
    raise last_err


def read_limited_bytes(res: requests.Response, limit: int = MAX_DOWNLOAD_BYTES) -> tuple[bytes | None, int]:
    total = 0
    chunks: list[bytes] = []
    for chunk in res.iter_content(chunk_size=65536):
        if not chunk:
            continue
        total += len(chunk)
        if total > limit:
            return None, total
        chunks.append(chunk)
    return b"".join(chunks), total


def save_and_extract(
    entry: dict[str, Any],
    session: requests.Session,
    force: bool = False,
    timeout: tuple[int, int] = (15, 45),
) -> dict[str, Any]:
    slug = entry["slug"]
    category = entry["category"]
    url = sanitize_url(entry["canonical_url"])
    target_dir = STORAGE_ROOT / category / slug
    extracted_path = target_dir / "extracted.json"

    base_record: dict[str, Any] = {
        "slug": slug,
        "title": entry["title"],
        "author": entry["author"],
        "institution": entry["institution"],
        "year": entry["year"],
        "versionLabel": entry["version_label"],
        "category": category,
        "hierarchyTier": entry["hierarchy_tier"],
        "curriculumScope": entry["curriculum_scope"],
        "sourceUrl": url,
        "licenseType": entry["license_type"],
        "usageConditions": entry["usage_conditions"],
        "acquisitionStatus": "manual_required",
        "httpStatus": None,
        "sha256": None,
        "pageCount": None,
        "tocSummary": [],
        "localRelativePath": None,
        "notes": None,
        "acquiredAt": None,
    }

    if not force and extracted_path.exists():
        try:
            meta = json.loads(extracted_path.read_text(encoding="utf-8"))
            if meta.get("manifest_record"):
                return meta["manifest_record"]
        except Exception:
            pass

    target_dir.mkdir(parents=True, exist_ok=True)
    try:
        res = fetch_with_retries(session, url, timeout=timeout)
    except requests.RequestException as err:
        base_record["acquisitionStatus"] = "unavailable"
        base_record["notes"] = f"Erro de conexão/rede: {type(err).__name__}: {str(err)[:180]}"
        return base_record

    base_record["httpStatus"] = res.status_code
    if res.status_code in (401, 403, 429):
        base_record["acquisitionStatus"] = "manual_required"
        base_record["notes"] = f"HTTP {res.status_code} (bloqueio de acesso/anti-bot). Baixar manualmente pelo navegador."
        return base_record
    if res.status_code >= 400:
        base_record["acquisitionStatus"] = "unavailable"
        base_record["notes"] = f"HTTP {res.status_code} retornado pela fonte."
        return base_record

    content_type = res.headers.get("Content-Type", "").lower()
    raw_bytes, size_bytes = read_limited_bytes(res)
    if raw_bytes is None:
        base_record["acquisitionStatus"] = "manual_required"
        base_record["notes"] = f"Arquivo excedeu limite de {MAX_DOWNLOAD_BYTES // (1024 * 1024)} MB."
        return base_record

    is_pdf = "application/pdf" in content_type or raw_bytes[:5] == b"%PDF-"
    is_xlsx = "spreadsheet" in content_type or urlparse(res.url).path.lower().endswith(".xlsx")

    # If DSpace / HTML repository page, look for direct PDF/XLSX bitstream
    if not is_pdf and not is_xlsx and entry.get("expected_format") == "dspace":
        enc = detect_html_encoding(raw_bytes, res.encoding, res.url)
        html_text = raw_bytes.decode(enc, errors="replace")
        if is_anti_bot_html(html_text):
            base_record["acquisitionStatus"] = "manual_required"
            base_record["notes"] = "Página protegida por desafio anti-bot/JavaScript. Baixar manualmente."
            return base_record
        bitstream_url = find_dspace_bitstream_url(html_text, res.url)
        if bitstream_url:
            try:
                bs_res = fetch_with_retries(session, bitstream_url, timeout=timeout)
                if bs_res.status_code == 200:
                    bs_bytes, bs_size = read_limited_bytes(bs_res)
                    if bs_bytes is not None:
                        bs_ct = bs_res.headers.get("Content-Type", "").lower()
                        if "application/pdf" in bs_ct or bs_bytes[:5] == b"%PDF-":
                            raw_bytes = bs_bytes
                            size_bytes = bs_size
                            is_pdf = True
                            base_record["notes"] = f"Bitstream PDF resolvido via {bitstream_url}"
                        elif "spreadsheet" in bs_ct or urlparse(bitstream_url).path.lower().endswith(".xlsx"):
                            raw_bytes = bs_bytes
                            size_bytes = bs_size
                            is_xlsx = True
                            base_record["notes"] = f"Planilha XLSX resolvida via {bitstream_url}"
            except requests.RequestException as err:
                base_record["notes"] = f"Falha ao baixar bitstream {bitstream_url}: {type(err).__name__}"

    now_iso = datetime.now(timezone.utc).isoformat()
    if is_pdf:
        raw_path = target_dir / "source.pdf"
        raw_path.write_bytes(raw_bytes)
        try:
            extracted = extract_pdf_data(raw_path)
        except Exception as err:
            base_record["acquisitionStatus"] = "manual_required"
            base_record["sha256"] = sha256_file(raw_path)
            base_record["localRelativePath"] = str(raw_path.relative_to(REPO_ROOT)).replace("\\", "/")
            base_record["notes"] = f"PDF salvo mas erro na extração: {type(err).__name__}"
            return base_record
        base_record.update(
            {
                "acquisitionStatus": "acquired",
                "sha256": sha256_file(raw_path),
                "pageCount": extracted["page_count"],
                "tocSummary": [item[:140] for item in extracted["toc"][:30]],
                "localRelativePath": str(raw_path.relative_to(REPO_ROOT)).replace("\\", "/"),
                "acquiredAt": now_iso,
            }
        )
        extracted["manifest_record"] = base_record
        extracted_path.write_text(json.dumps(extracted, ensure_ascii=False), encoding="utf-8")
        return base_record

    if is_xlsx:
        raw_path = target_dir / "source.xlsx"
        raw_path.write_bytes(raw_bytes)
        base_record.update(
            {
                "acquisitionStatus": "acquired",
                "sha256": sha256_file(raw_path),
                "pageCount": None,
                "localRelativePath": str(raw_path.relative_to(REPO_ROOT)).replace("\\", "/"),
                "acquiredAt": now_iso,
            }
        )
        extracted_path.write_text(
            json.dumps({"format": "xlsx", "bytes": size_bytes, "manifest_record": base_record}, ensure_ascii=False),
            encoding="utf-8",
        )
        return base_record

    # HTML extraction
    enc = detect_html_encoding(raw_bytes, res.encoding, res.url)
    html_text = raw_bytes.decode(enc, errors="replace")
    if is_anti_bot_html(html_text):
        base_record["acquisitionStatus"] = "manual_required"
        base_record["notes"] = "Página protegida por desafio anti-bot/JavaScript. Baixar manualmente."
        return base_record

    raw_path = target_dir / "source.html"
    raw_path.write_text(html_text, encoding="utf-8")
    extracted = extract_html_data(html_text, res.url)
    char_count = extracted.get("char_count", 0)
    status = "acquired" if char_count >= 500 else "metadata_only"
    if status == "metadata_only" and not base_record["notes"]:
        base_record["notes"] = f"Página HTML curta ({char_count} chars); provável portal JS ou página-índice."
    base_record.update(
        {
            "acquisitionStatus": status,
            "sha256": sha256_file(raw_path),
            "pageCount": extracted["page_count"],
            "tocSummary": [item[:140] for item in extracted["toc"][:30]],
            "localRelativePath": str(raw_path.relative_to(REPO_ROOT)).replace("\\", "/"),
            "acquiredAt": now_iso,
        }
    )
    extracted["manifest_record"] = base_record
    extracted_path.write_text(json.dumps(extracted, ensure_ascii=False), encoding="utf-8")
    return base_record


def load_existing_manifest() -> dict[str, dict[str, Any]]:
    if not MANIFEST_PATH.exists():
        return {}
    try:
        data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        return {item["slug"]: item for item in data.get("sources", []) if isinstance(item, dict) and "slug" in item}
    except Exception:
        return {}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Acquire and index PMBA 90 study library sources.")
    parser.add_argument("--only-category", type=str, default=None)
    parser.add_argument("--slug", type=str, default=None)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--timeout", type=int, default=35)
    args = parser.parse_args(argv)

    selected = sorted(SOURCES, key=lambda s: (s["acquisition_order"], s["slug"]))
    if args.only_category:
        selected = [s for s in selected if s["category"] == args.only_category]
    if args.slug:
        selected = [s for s in selected if s["slug"] == args.slug]

    if args.dry_run:
        for s in selected:
            print(f"[DRY] ord={s['acquisition_order']} {s['category']:24s} {s['slug']} -> {s['canonical_url']}")
        print(f"Total: {len(selected)} sources.")
        return 0

    existing = load_existing_manifest()
    session = requests.Session()
    session.headers.update({"User-Agent": USER_AGENT, "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.5"})

    counts: dict[str, int] = {}
    for idx, entry in enumerate(selected, start=1):
        rec = save_and_extract(entry, session, force=args.force, timeout=(12, args.timeout))
        existing[rec["slug"]] = rec
        st = rec["acquisitionStatus"]
        counts[st] = counts.get(st, 0) + 1
        print(
            f"[{idx:02d}/{len(selected):02d}] {st:15s} http={str(rec['httpStatus']):>4s} "
            f"pages={str(rec['pageCount']):>4s} {rec['slug']}"
        )
        sys.stdout.flush()

    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    ordered_manifest = [existing[s["slug"]] for s in SOURCES if s["slug"] in existing]
    payload = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "totalSources": len(ordered_manifest),
        "summary": counts,
        "sources": ordered_manifest,
    }
    MANIFEST_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Manifest saved: {MANIFEST_PATH} | summary={counts}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
