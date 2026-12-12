#!/usr/bin/env python3
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    manifest = (ROOT / "spa/src/host/legacyStyleManifest.ts").read_text(encoding="utf-8")
    css_refs = sorted(set(re.findall(r'"(/[^"?]+\.css)(?:\?[^"]*)?"', manifest)))
    js_refs: set[str] = set()
    for path in (ROOT / "spa/src").rglob("*"):
        if not path.is_file() or path.suffix not in {".ts", ".tsx"}:
            continue
        text = path.read_text(encoding="utf-8")
        for ref in re.findall(r"['\"](/[^'\"]+\.js(?:\?[^'\"]*)?)['\"]", text):
            js_refs.add(ref.split("?", 1)[0])

    missing: list[str] = []
    root_css = [ref for ref in css_refs if not ref.startswith("/webview-assets/")]
    for ref in root_css:
        if not (ROOT / ref.lstrip("/")).is_file():
            missing.append(ref)
    root_js = [ref for ref in sorted(js_refs) if not ref.startswith(("/spa/", "/word-next/", "/shanbay-web/"))]
    for ref in root_js:
        if not (ROOT / ref.lstrip("/")).is_file():
            missing.append(ref)

    payload = {
        "ok": not missing,
        "rootCssRefs": len(root_css),
        "rootJsRefs": len(root_js),
        "missing": missing,
    }
    print(json.dumps(payload, ensure_ascii=False, indent=2))
    if missing:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
