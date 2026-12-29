#!/usr/bin/env python3
"""Verify MemPalace per-palace single-writer lock refuses a second writer process.

Holds `mine_palace_lock` in this process, then attempts `mempalace mine` as a
separate process against the same palace. The child must fail with the
already-running error and leave the SQLite database unchanged.
"""
from __future__ import annotations

import hashlib
import os
import subprocess
import sys
import time
from pathlib import Path

PALACE = Path(r"E:\MyCompany\AI-Company\integrations\ai-workforce\memory\palace")
SOURCE = Path(r"E:\MyCompany\AI-Company\integrations\ai-workforce\memory\source")
DB = PALACE / "sqlite_exact.sqlite3"


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    from mempalace.palace import mine_palace_lock

    print("timestamp=" + time.strftime("%Y-%m-%dT%H:%M:%S%z"))
    print("palace=" + str(PALACE))
    before_hash = sha256(DB)
    before_mtime = DB.stat().st_mtime_ns
    print(f"db_before_sha256={before_hash}")
    print(f"db_before_mtime_ns={before_mtime}")

    env = dict(os.environ)
    env["MEMPALACE_BACKEND"] = "sqlite_exact"
    cmd = [
        "mempalace", "--palace", str(PALACE), "mine", str(SOURCE),
        "--backend", "sqlite_exact", "--agent", "lock-test", "--direct",
    ]
    print("child_cmd=" + " ".join(cmd))
    started = time.time()
    with mine_palace_lock(str(PALACE)):
        print("parent_lock_acquired=true")
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=180, env=env)
    elapsed = round(time.time() - started, 3)
    combined = (proc.stdout or "") + "\n" + (proc.stderr or "")
    print(f"child_exit_code={proc.returncode}")
    print(f"child_elapsed_seconds={elapsed}")
    print("--- child stdout ---")
    print((proc.stdout or "").strip())
    print("--- child stderr (tail) ---")
    print("\n".join((proc.stderr or "").strip().splitlines()[-25:]))
    after_hash = sha256(DB)
    after_mtime = DB.stat().st_mtime_ns
    print(f"db_after_sha256={after_hash}")
    print(f"db_after_mtime_ns={after_mtime}")
    print(f"db_unchanged={before_hash == after_hash and before_mtime == after_mtime}")
    refused = proc.returncode != 0 and (
        "is held by pid" in combined.lower()
        or "already" in combined.lower()
        or "MineAlreadyRunning" in combined
    )
    print(f"second_writer_refused={refused}")
    return 0 if refused else 2


if __name__ == "__main__":
    raise SystemExit(main())
