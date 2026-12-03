"""Pack an internal catalog and any downloaded originals for static Qlik hosting."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import unicodedata
from zipfile import ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("catalog", type=Path)
parser.add_argument("originals", type=Path, help="Directory with original PPTX attachments")
parser.add_argument("output", type=Path, help="public before build, or the deployed index.html directory")
args = parser.parse_args()
catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
files = {unicodedata.normalize("NFC", p.name).casefold(): p for p in args.originals.rglob("*") if p.is_file() and p.suffix.lower() == ".pptx"}
assets = args.output / "team-templates"
assets.mkdir(parents=True, exist_ok=True)
count = 0
for entry in catalog["templates"]:
    source = files.get(unicodedata.normalize("NFC", entry["filename"]).casefold())
    if not source:
        continue
    with ZipFile(source) as archive:
        if "ppt/presentation.xml" not in archive.namelist():
            raise ValueError(f"Invalid presentation: {source}")
        for ext, mime in [("jpeg", "jpeg"), ("jpg", "jpeg"), ("png", "png")]:
            path = "docProps/thumbnail." + ext
            if path in archive.namelist():
                entry["cover"] = f"data:image/{mime};base64," + base64.b64encode(archive.read(path)).decode("ascii")
                break
    entry["mirror"] = []
    with source.open("rb") as stream:
        while chunk := stream.read(3 * 1024 * 1024):
            stem = hashlib.sha256(chunk).hexdigest()[:20]
            target = assets / (stem + ".txt")
            target.write_bytes(base64.b64encode(chunk))
            entry["mirror"].append("team-templates/" + target.name)
    count += 1
manifest = args.output / "team-templates.json"
manifest.with_suffix(".tmp").write_text(json.dumps(catalog, ensure_ascii=False), encoding="utf-8")
manifest.with_suffix(".tmp").replace(manifest)
print(f"Packed {count} local PPTX files for {len(catalog['templates'])} catalog entries.")
