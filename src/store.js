const feed = document.getElementById("feed");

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
