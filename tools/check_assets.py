#!/usr/bin/env python3
"""
check_assets.py — the pixel-art contract gate for DEVOUR.

This is the script that stops a 2K anti-aliased reference render from ever reaching
the build. See docs/07_ART_ASSET_RULES.md.

WHY THIS EXISTS
---------------
images/ contains beautiful 2048x1152 reference renders. They are homework for the
pixel artist. They are NOT game assets. If somebody drags one into assets/ and hits
Build, the entire 16-bit art direction is silently destroyed — and it cannot be
fixed later, because every other sprite was authored to match it.

So: fail the build. Loudly.

USAGE
-----
    python tools/check_assets.py --dir assets/art \
        --max-colours 32 \
        --max-size 128 \
        --no-alpha-blend \
        --palette assets/palettes/master_64.gpl

    # also refuse to let images/ leak in:
    python tools/check_assets.py --dir assets/ --forbid-path images/

Exit code 0 = clean, 1 = violations found. Wire it into CI.
"""

import argparse
import os
import sys
from collections import Counter

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is required:  pip install Pillow")

SUPPORTED = {".png", ".bmp", ".gif", ".tga", ".webp"}

# Per-class size caps. Keyed by the folder segment found in the path.
CLASS_CAPS = {
    "sprites/demons":   (64,  32),
    "sprites/bosses":   (128, 32),
    "sprites/player":   (32,  32),
    "sprites/parts":    (32,  16),
    "sprites/items":    (16,  16),
    "sprites/ui":       (32,  16),
    "tilesets":         (16,  24),
    "backdrops":        (320, 32),
    "portraits":        (64,  32),
}
DEFAULT_CAP = (32, 24)


def load_palette(path):
    """Parse a GIMP .gpl palette into a set of (r,g,b) tuples."""
    colours = set()
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#") or line.lower().startswith("gimp palette"):
                continue
            parts = line.split("\t")
            if len(parts) >= 3:
                try:
                    colours.add((int(parts[0]), int(parts[1]), int(parts[2])))
                except ValueError:
                    continue
    return colours


def check_image(path, args, palette):
    """Return a list of violation strings for one image."""
    errs = []
    im = Image.open(path)

    # --- alpha must be 0 or 255, nothing between -------------------------
    if args.no_alpha_blend and im.mode in ("RGBA", "LA", "PA"):
        alpha = im.getchannel("A")
        lo, hi = alpha.getextrema()
        if lo != 0 or hi != 255:
            # Count how many offending pixels, for a useful message.
            px = list(alpha.getdata())
            mid = sum(1 for a in px if 0 < a < 255)
            errs.append(
                f"anti-aliased alpha: {mid} pixel(s) have alpha between 1 and 254 "
                f"(range {lo}..{hi}). Pixel art needs hard edges — alpha must be 0 or 255."
            )

    # --- colour count -----------------------------------------------------
    rgb = im.convert("RGB")
    counter = Counter(rgb.getdata())
    n_colours = len(counter)
    _, cap_colours = CLASS_CAPS.get(_class_of(path, args), DEFAULT_CAP)
    cap_colours = args.max_colours or cap_colours
    if n_colours > cap_colours:
        worst = ", ".join(f"#{r:02x}{g:02x}{b:02x}×{n}" for (r, g, b), n in counter.most_common(5))
        errs.append(
            f"{n_colours} colours, cap is {cap_colours}. Most common: {worst}"
        )

    # --- palette membership ----------------------------------------------
    if palette:
        off = [c for c in counter if c not in palette]
        if off:
            sample = ", ".join(f"#{r:02x}{g:02x}{b:02x}" for r, g, b in off[:6])
            errs.append(
                f"{len(off)} colour(s) outside assets/palettes/master_64.gpl, e.g. {sample}"
            )

    # --- dimensions -------------------------------------------------------
    cap_w, _ = CLASS_CAPS.get(_class_of(path, args), DEFAULT_CAP)
    cap_w = args.max_size or cap_w
    if im.width > cap_w or im.height > cap_w:
        errs.append(
            f"{im.width}x{im.height} exceeds the {cap_w}px cap for its asset class. "
            f"This looks like a reference render, not a sprite."
        )
        errs.append(
            f"   -> if this IS a reference image, it belongs in reference/ or images/, "
            f"never in {args.dir}"
        )

    return errs


def _class_of(path, args):
    norm = path.replace(os.sep, "/").lower()
    for key in CLASS_CAPS:
        if key in norm:
            return key
    return ""


def main():
    ap = argparse.ArgumentParser(description="DEVOUR pixel-art asset gate")
    ap.add_argument("--dir", default="assets", help="directory to scan")
    ap.add_argument("--max-colours", type=int, default=0, help="override per-class colour cap")
    ap.add_argument("--max-size", type=int, default=0, help="override per-class size cap")
    ap.add_argument("--no-alpha-blend", action="store_true", help="forbid semi-transparent pixels")
    ap.add_argument("--palette", help="path to a .gpl master palette")
    ap.add_argument("--forbid-path", action="append", default=[],
                    help="fail if this path segment appears anywhere (e.g. images/)")
    args = ap.parse_args()

    if not os.path.isdir(args.dir):
        sys.exit(f"--dir {args.dir} is not a directory")

    palette = load_palette(args.palette) if args.palette else None

    files = []
    for root, _, names in os.walk(args.dir):
        for n in names:
            if os.path.splitext(n)[1].lower() in SUPPORTED:
                files.append(os.path.join(root, n))

    if not files:
        print(f"check_assets: no images found under {args.dir}")
        return 0

    total_errs = 0
    for f in sorted(files):
        norm = f.replace(os.sep, "/")
        blocked = [b for b in args.forbid_path if b.strip("/") in norm]
        if blocked:
            print(f"FAIL  {f}")
            print(f"      path is forbidden here: {blocked}. Reference renders do not ship.")
            total_errs += 1
            continue
        errs = check_image(f, args, palette)
        if errs:
            total_errs += len(errs)
            print(f"FAIL  {f}")
            for e in errs:
                print(f"      - {e}")

    print()
    if total_errs:
        print(f"check_assets: {total_errs} violation(s) in {len(files)} file(s). "
              f"Build rejected. See docs/07_ART_ASSET_RULES.md")
        return 1

    print(f"check_assets: OK — {len(files)} file(s) meet the pixel-art contract.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
