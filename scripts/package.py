#!/usr/bin/env python3
"""Create a deterministic, runtime-only extension ZIP using the Python standard library."""
import json
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parent.parent
manifest = json.loads((root / 'manifest.json').read_text())
destination = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'release' / f"clearcart-for-amazon-v{manifest['version']}.zip"
destination.parent.mkdir(parents=True, exist_ok=True)
files = ['manifest.json', 'rules.js', 'settings.js', 'content.js', 'popup.html', 'popup.css', 'popup.js', 'README.md', 'LICENSE', 'CHANGELOG.md']
files += [str(path.relative_to(root)) for path in sorted((root / 'assets').rglob('*')) if path.is_file()]
with ZipFile(destination, 'w', compression=ZIP_DEFLATED) as archive:
    for name in files:
        info = ZipInfo(name, date_time=(2026, 11, 28, 0, 0, 0))
        info.compress_type = ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        archive.writestr(info, (root / name).read_bytes())
print(destination.resolve())
