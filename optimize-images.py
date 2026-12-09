"""
FitHome image optimizer (on-page SEO: right size, modern format, small files).

1. pip install pillow
2. Put your original photos in  images/originals/  using these names
   (.jpg, .jpeg or .png):
       hero-home-workout-pushups.jpg       (wide photo, at least 1600 px wide)
       routine-full-body-starter.jpg
       routine-core-cardio-blast.jpg
       routine-morning-mobility.jpg
       og-fithome-share.jpg                (social share image)
3. Run:  python optimize-images.py
   Output goes to images/ as WebP + JPG at each width the pages reference,
   e.g. hero-home-workout-pushups-1200.webp / .jpg
"""
from pathlib import Path
from PIL import Image, ImageOps

SRC = Path("images/originals")
OUT = Path("images")
# name -> (widths, aspect ratio w/h to crop to)
JOBS = {
    "hero-home-workout-pushups": ([800, 1200, 1600], 16 / 9),
    "routine-full-body-starter": ([480, 800], 2 / 1),
    "routine-core-cardio-blast": ([480, 800], 2 / 1),
    "routine-morning-mobility": ([480, 800], 2 / 1),
}
OG = ("og-fithome-share", (1200, 630))


def find(name):
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        p = SRC / (name + ext)
        if p.exists():
            return p
    return None


def crop_to(img, ratio):
    w, h = img.size
    if w / h > ratio:
        nw = int(h * ratio)
        return img.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    nh = int(w / ratio)
    return img.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))


def save(img, stem):
    img.save(OUT / f"{stem}.webp", "WEBP", quality=78, method=6)
    img.save(OUT / f"{stem}.jpg", "JPEG", quality=80, optimize=True, progressive=True)
    print("  wrote", stem, f"({img.size[0]}x{img.size[1]})")


def main():
    OUT.mkdir(exist_ok=True)
    for name, (widths, ratio) in JOBS.items():
        p = find(name)
        if not p:
            print("skip (not found):", name)
            continue
        base = crop_to(ImageOps.exif_transpose(Image.open(p)).convert("RGB"), ratio)
        for w in widths:
            if w > base.width:
                print(f"  note: {name} original is narrower than {w}px")
                continue
            save(base.resize((w, round(w / ratio)), Image.LANCZOS), f"{name}-{w}")
    p = find(OG[0])
    if p:
        base = crop_to(ImageOps.exif_transpose(Image.open(p)).convert("RGB"), OG[1][0] / OG[1][1])
        img = base.resize(OG[1], Image.LANCZOS)
        img.save(OUT / f"{OG[0]}.jpg", "JPEG", quality=82, optimize=True, progressive=True)
        print("  wrote", OG[0])
    else:
        print("skip (not found):", OG[0])


if __name__ == "__main__":
    main()
