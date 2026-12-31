import json
from pathlib import Path
from PIL import Image, ImageDraw

base = Path.home() / "chez-jean"
menu_dir = base / "assets/menus/2026-12-28"
qr_dir = base / "affiches_qr"
src_affiches = base / "affiches_src"
assets_dir = base / "assets"
data_dir = base / "data"
src_dir = base / "src"

for d in (menu_dir, qr_dir, src_affiches, assets_dir, data_dir, src_dir):
    d.mkdir(parents=True, exist_ok=True)

exts = {".jpg", ".jpeg", ".png", ".webp"}

# 1. Fond plage photo propre (si pas déjà fourni par l'utilisateur)
beach_path = assets_dir / "beach.jpg"
if not beach_path.exists():
    w, h = 1280, 720
    img = Image.new("RGB", (w, h), "#0e7490")
    draw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        if t < 0.48:
            r = int(14 + 120 * (t / 0.48))
            g = int(140 + 95 * (t / 0.48))
            b = int(215 + 30 * (t / 0.48))
        elif t < 0.68:
            k = (t - 0.48) / 0.20
            r = int(6 + 20 * k)
            g = int(145 + 65 * k)
            b = int(185 + 25 * k)
        else:
            k = (t - 0.68) / 0.32
            r = int(228 + 18 * k)
            g = int(196 + 18 * k)
            b = int(142 + 20 * k)
        draw.line([(0, y), (w, y)], fill=(r, g, b))
    # Ligne d'écume + silhouettes cocotiers simples
    draw.rectangle([0, int(h * 0.66), w, int(h * 0.69)], fill=(240, 253, 250))
    for tx, base_y, top_y in [(180, h, int(h * 0.24)), (1080, h, int(h * 0.30))]:
        draw.line([(tx, base_y), (tx + (28 if tx < 600 else -28), top_y)], fill=(92, 58, 33), width=18)
        cx, cy = tx + (28 if tx < 600 else -28), top_y
        for dx, dy in [(-120, 45), (-90, -25), (0, -55), (95, -20), (125, 48)]:
            draw.line([(cx, cy), (cx + dx, cy + dy)], fill=(21, 128, 61), width=12)
    img.save(beach_path, quality=88)

# 2. Affiches (priorité affiches_qr, sinon affiches_src)
affiches_files = sorted(
    p for p in qr_dir.iterdir() if p.is_file() and p.suffix.lower() in exts
) if any(qr_dir.iterdir()) else sorted(
    p for p in src_affiches.iterdir() if p.is_file() and p.suffix.lower() in exts
)
affiches = [
    {
        "title": p.stem.replace("_qr", "").replace("_", " "),
        "photo": f"{'affiches_qr' if p.parent == qr_dir else 'affiches_src'}/{p.name}",
    }
    for p in affiches_files
]

# 3. Médias menu (tous visibles, sans filtre caché)
menu_files = sorted(
    p.name for p in menu_dir.iterdir() if p.is_file() and p.suffix.lower() in exts
)
items = []
for i, name in enumerate(menu_files):
    low = name.lower()
    if any(k in low for k in ("drink", "boisson", "jus", "cocktail", "12966", "12960")):
        pole = "Boissons"
    elif any(k in low for k in ("pat", "cake", "croissant", "tarte", "12936", "12952", "12931")):
        pole = "Pâtisserie"
    else:
        pole = "Restaurant"
    items.append({
        "id": f"item-{i}",
        "pole": pole,
        "name": f"{pole} — {name}",
        "price": None,
        "photo": f"assets/menus/2026-12-28/{name}",
    })

payload = {"affiches": affiches, "items": items}
(data_dir / "menu-today.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

# 4. index.html (scroll continu, zéro onglet)
(base / "index.html").write_text("""<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Chez Jean — Grand-Bassam</title>
  <link rel="stylesheet" href="src/style.css" />
</head>
<body>
  <div class="beach-bg" aria-hidden="true"></div>
  <div class="scrim" aria-hidden="true"></div>

  <header class="topbar">
    <div>
      <h1>Chez Jean</h1>
      <p>Grand-Bassam · Aperçu complet (Affiches, Restaurant, Pâtisserie, Boissons)</p>
    </div>
    <a class="call-btn" href="tel:0788873880">Appeler 0788873880</a>
  </header>

  <main class="feed" id="feed"></main>

  <script type="module" src="src/store.js"></script>
</body>
</html>
""", encoding="utf-8")

# 5. style.css (fond photo panoramique lent + grille continue)
(src_dir / "style.css").write_text("""* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  color: #f8fafc;
  background: #071318;
  min-height: 100vh;
}
.beach-bg {
  position: fixed;
  inset: -40px;
  z-index: -2;
  background: url("../assets/beach.jpg") center / cover no-repeat;
  animation: drift 28s ease-in-out infinite alternate;
}
@keyframes drift {
  from { transform: translateX(-24px) scale(1.04); }
  to { transform: translateX(24px) scale(1.04); }
}
@media (prefers-reduced-motion: reduce) {
  .beach-bg { animation: none; }
}
.scrim {
  position: fixed;
  inset: 0;
  z-index: -1;
  background: linear-gradient(180deg, rgba(4, 14, 20, 0.55), rgba(4, 14, 20, 0.82));
}
.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: rgba(6, 18, 24, 0.82);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}
.topbar h1 { margin: 0; font-size: 1.35rem; }
.topbar p { margin: 2px 0 0; font-size: 0.82rem; color: #cbd5e1; }
.call-btn {
  background: #f59e0b;
  color: #111827;
  text-decoration: none;
  font-weight: 700;
  padding: 10px 14px;
  border-radius: 999px;
  white-space: nowrap;
}
.feed { max-width: 1120px; margin: 0 auto; padding: 18px 16px 64px; }
.section-title {
  margin: 26px 0 12px;
  font-size: 1.15rem;
  border-left: 4px solid #f59e0b;
  padding-left: 10px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 14px;
}
.card {
  background: rgba(9, 22, 29, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  overflow: hidden;
}
.card img {
  width: 100%;
  height: 240px;
  object-fit: cover;
  display: block;
  background: #0f172a;
}
.card-body { padding: 10px 12px; }
.card-title { margin: 0 0 4px; font-size: 0.95rem; word-break: break-word; }
.card-sub { margin: 0; font-size: 0.82rem; color: #fbbf24; }
""", encoding="utf-8")

# 6. store.js (affichage direct de toutes les sections, sans boutons de filtre)
(src_dir / "store.js").write_text("""const feed = document.getElementById("feed");

function renderSection(title, cards, isPoster = false) {
  if (!cards.length) return "";
  const html = cards.map((c) => `
    <article class="card">
      <img src="${c.photo}" alt="${c.title || c.name || "Visuel"}" loading="lazy" />
      <div class="card-body">
        <h3 class="card-title">${c.title || c.name}</h3>
        <p class="card-sub">${isPoster ? "Affiche · Scanner ou appeler 0788873880" : `${c.pole} · Détails par appel`}</p>
      </div>
    </article>
  `).join("");
  return `<h2 class="section-title">${title} (${cards.length})</h2><div class="grid">${html}</div>`;
}

async function init() {
  let data = { affiches: [], items: [] };
  try {
    const res = await fetch("data/menu-today.json", { cache: "no-store" });
    if (res.ok) data = await res.json();
  } catch (_) {}

  const rest = data.items.filter((i) => i.pole === "Restaurant");
  const pat = data.items.filter((i) => i.pole === "Pâtisserie");
  const drinks = data.items.filter((i) => i.pole === "Boissons");

  const output = [
    renderSection("Affiches & Promotions", data.affiches, true),
    renderSection("Restaurant", rest, false),
    renderSection("Pâtisserie", pat, false),
    renderSection("Boissons", drinks, false),
  ].filter(Boolean).join("");

  feed.innerHTML = output || `<p>Aucune image trouvée dans affiches_qr/ ou assets/menus/2026-12-28/.</p>`;
}

init();
""", encoding="utf-8")

print(f"OK -> {len(affiches)} affiche(s), {len(items)} photo(s) menu, fond: {beach_path}")
