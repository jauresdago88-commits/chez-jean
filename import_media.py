import shutil
from pathlib import Path

SRC_DIRS = [
    Path.home() / "storage/pictures/WhatsApp",
    Path.home() / "storage/downloads",
]

AFFICHES_DIR = Path.home() / "chez-jean/affiches_src"
MENU_DIR = Path.home() / "chez-jean/assets/menus/2026-12-28"
REVIEW_DIR = Path.home() / "chez-jean/affiches_review"

AFFICHES_IDS = {"12927", "12924", "12925", "12926", "12923", "12922", "12921", "12932", "12937"}
SKIP_SUBSTRINGS = ("_2", "watermarked_img_")
REVIEW_IDS = {"12947"}

AFFICHES_DIR.mkdir(parents=True, exist_ok=True)
MENU_DIR.mkdir(parents=True, exist_ok=True)
REVIEW_DIR.mkdir(parents=True, exist_ok=True)

copied = 0
for src in SRC_DIRS:
    if not src.exists():
        continue
    for f in src.iterdir():
        if not f.is_file() or f.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        if any(s in f.name for s in SKIP_SUBSTRINGS):
            continue
        stem_digits = "".join(ch for ch in f.stem if ch.isdigit())
        if stem_digits in REVIEW_IDS:
            dest = REVIEW_DIR / f.name
        elif stem_digits in AFFICHES_IDS:
            dest = AFFICHES_DIR / f.name
        else:
            dest = MENU_DIR / f.name
        shutil.copy2(f, dest)
        copied += 1

print(f"Copie terminee : {copied} fichier(s).")
