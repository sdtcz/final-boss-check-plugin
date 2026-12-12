#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
EXT_DIR="$ROOT_DIR/chrome-extension"
OUT_DIR="$ROOT_DIR/release"
OUT_ZIP="$OUT_DIR/final-boss-check-chrome-extension.zip"

mkdir -p "$OUT_DIR"
rm -f "$OUT_ZIP"

python3 - "$EXT_DIR" "$OUT_ZIP" <<'PY'
import os, sys, zipfile

ext_dir, out_zip = sys.argv[1], sys.argv[2]
exclude_dirs = {"store-assets", ".git", "node_modules"}
exclude_files = {"CHROMEWEBSTORE.md", ".DS_Store"}

with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as zf:
    for root, dirs, files in os.walk(ext_dir):
        dirs[:] = [d for d in dirs if d not in exclude_dirs]
        for fname in sorted(files):
            if fname in exclude_files or fname.endswith(".zip"):
                continue
            full = os.path.join(root, fname)
            rel = os.path.relpath(full, ext_dir)
            zf.write(full, rel)

print(f"Packaged: {out_zip}")
PY
