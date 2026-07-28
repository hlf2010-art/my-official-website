"""Crop full-viewport figure screenshots down to the figure host rect.
Reads validation-shots/figs/manifest.json written by shot-figures.mjs,
crops each PNG in place-named `crop-<file>` at 2x upscale for review."""
import json
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "validation-shots" / "figs"


def main() -> None:
    manifest = json.loads((OUT / "manifest.json").read_text(encoding="utf-8"))
    for item in manifest:
        src = OUT / item["file"]
        if not src.exists():
            print("missing", src.name)
            continue
        r = item["rect"]
        box = (int(r["x"]), int(r["y"]), int(r["x"] + r["width"]), int(r["y"] + r["height"]))
        img = Image.open(src).convert("RGB")
        crop = img.crop(box)
        crop = crop.resize((crop.width * 2, crop.height * 2), Image.LANCZOS)
        dst = OUT / ("crop-" + item["file"])
        crop.save(dst)
        print("cropped", dst.name, crop.size)


if __name__ == "__main__":
    sys.exit(main())
