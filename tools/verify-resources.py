#!/usr/bin/env python3
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REQUIRED_DIRS = [
    "apk-resources", "webview-assets", "word-table-assets", "vocab-quiz-assets",
    "assets", "account-assets", "about-assets", "home-assets", "login-assets",
    "message-assets", "phrase-assets", "pwa", "shanbay-web", "audio-cache", "local-data",
]
REQUIRED_FILES = [
    "local-data/offline_vocabs_20260708.db",
    "local-data/media",
]


def main() -> None:
    missing = []
    for name in REQUIRED_DIRS:
        if not (ROOT / name).is_dir():
            missing.append(name)
    for name in REQUIRED_FILES:
        if not (ROOT / name).exists():
            missing.append(name)
    if missing:
        raise SystemExit(json.dumps({"ok": False, "missing": missing}, ensure_ascii=False, indent=2))
    print(json.dumps({"ok": True, "checkedDirectories": len(REQUIRED_DIRS)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
