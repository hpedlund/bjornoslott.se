"""Adds a photo to the site, or replaces one:
    pip install pillow
    python3 tools/images.py path/to/photo.jpg logen-kvall

Writes public/img/<name>-<width>.webp and lists the photo in src/images.json.
Metadata, including GPS position, is not copied. Keep the original elsewhere.
"""
import io, json, re, sys
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parent.parent
WIDTHS = (480, 960, 1280, 1920)
MAX_BYTES = {480: 60_000, 960: 180_000, 1280: 260_000, 1920: 450_000}


def convert(source, name):
    image = Image.open(source)
    profile = image.info.get("icc_profile")
    image = ImageOps.exif_transpose(image).convert("RGB")
    if profile:
        image = ImageCms.profileToProfile(
            image, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile("sRGB")
        )
        image.info.pop("icc_profile", None)
    widths = sorted({min(w, image.width) for w in WIDTHS})
    for width in widths:
        limit = next(MAX_BYTES[w] for w in WIDTHS if width <= w)
        resized = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
        for quality in (80, 72, 64, 56, 48):
            data = io.BytesIO()
            resized.save(data, "WEBP", quality=quality, method=6)
            if data.tell() <= limit:
                break
        (ROOT / "public/img" / f"{name}-{width}.webp").write_bytes(data.getvalue())
    return {"width": image.width, "height": image.height, "widths": widths}


if __name__ == "__main__":
    if len(sys.argv) != 3 or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", sys.argv[2]):
        sys.exit("Usage: python3 tools/images.py photo.jpg name   (name: a-z, 0-9 and hyphens)")
    source, name = sys.argv[1:]
    listing = ROOT / "src/images.json"
    photos = json.loads(listing.read_text())
    old = photos.get(name, {"widths": []})["widths"]
    photos[name] = convert(source, name)
    for width in set(old) - set(photos[name]["widths"]):
        (ROOT / "public/img" / f"{name}-{width}.webp").unlink(missing_ok=True)
    listing.write_text(json.dumps(photos, indent=1) + "\n")
