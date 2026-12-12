#!/usr/bin/env python3
from __future__ import annotations

import argparse

from local_backend import LocalBackend


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or delete a local account.")
    parser.add_argument("--account", required=True)
    parser.add_argument("--password")
    parser.add_argument("--delete", action="store_true")
    args = parser.parse_args()
    backend = LocalBackend()
    if args.delete:
        backend.delete_local_account(args.account)
        print({"ok": True, "deleted": True})
        return
    if not args.password:
        raise SystemExit("--password is required when creating an account")
    result = backend.seed_local_account(args.account, args.password)
    print({"ok": result["ok"], "user_id": result["user_id"]})


if __name__ == "__main__":
    main()
