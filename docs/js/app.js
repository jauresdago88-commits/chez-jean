import { db, WHATSAPP_NUMBER } from "./firebase-config.js";
import { collection, doc, onSnapshot, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const META = {
  resto: { titre: "La table de Chez Jean", sous: "Cuisine maison, grillades et plats du jour", cats: ["Plats", "Entrées", "Garnitures", "Boissons"] },
  pat: { titre: "La pâtisserie de Chez Jean", sous: "Gâteaux, entremets, viennoiseries et pains", cats: ["Gâteaux", "Viennoiseries", "Pains"] },
  epicerie: { titre: "Épicerie fine Chez Jean", sous: "Produits gourmands, coffrets et douceurs", cats: ["Épicerie", "Coffrets"] }
};
const FALLBACK = [
  { id: "f1", univers: "resto", cat: "Plats", nom: "Couscous Royal", desc: "Exemple à remplacer", prix: 8500, dispo: true, photo: "" },
  { id: "f2", univers: "resto", cat: "Plats", nom: "Dinde au Feu de Bois", desc: "Exemple à remplacer", prix: 9000, dispo: true, photo: "" },
  { id: "f3", univers: "pat", cat: "Gâteaux", nom: "Tarte au citron", desc: "Exemple à remplacer", prix: 3000, dispo: true, photo: "" },
  { id: "f4", univers: "pat", cat: "Pains", nom: "Baguette", desc: "Exemple à remplacer", prix: 300, dispo: true, photo: "" },
  { id: "f5", univers: "epicerie", cat: "Épicerie", nom: "Miel & Confitures", desc: "Exemple à remplacer", prix: 4500, dispo: true, photo: "" }
];
const $ = (s) => document.querySelector(s);
let univers = "resto", categorie = null, items = [...FALLBACK];
let panier = JSON.parse(localStorage.getItem("cj_panier") || "[]");
let horaires = { debut: 9.5, fin: 23, label: "Ouvert du lundi au dimanche (9 h 30 – 23 h)" };

function majStatutHoraire() {
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  const ouvert = h >= horaires.debut && h < horaires.fin;
  $("#statusDot").className = ouvert ? "dot" : "dot off";
  $("#statusText").textContent = ouvert ? "Ouvert · Lun–Dim" : "Fermé · Lun–Dim";
  $("#horairesTxt").textContent = horaires.label;
}
function sauvegarderPanier() {
  localStorage.setItem("cj_panier", JSON.stringify(panier));
  const count = panier.reduce((s, x) => s + x.qty, 0);
  const total = panier.reduce((s, x) => s + x.prix * x.qty, 0);
  $("#panierCount").textContent = `${count} article${count > 1 ? "s" : ""}`;
  $("#panierTotal").textContent = `${total.toLocaleString("fr-FR")} F`;
}
function ajouterAuPanier(item) {
  const exist = panier.find((x) => x.id === item.id);
  if (exist) exist.qty += 1;
  else panier.push({ id: item.id, nom: item.nom, prix: Number(item.prix), univers: item.univers, qty: 1 });
  sauvegarderPanier();
}
function render() {
  const meta = META[univers];
  $("#titreUnivers").textContent = meta.titre;
  $("#sousTitreUnivers").textContent = meta.sous;
  const filtres = items.filter((x) => x.univers === univers);
  const cats = [...new Set([...meta.cats, ...filtres.map((x) => x.cat).filter(Boolean)])];
  if (!categorie || !cats.includes(categorie)) categorie = cats[0] || "Tous";
  $("#cats").replaceChildren(...cats.map((c) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = c; b.className = c === categorie ? "actif" : "";
    b.onclick = () => { categorie = c; render(); };
    return b;
  }));
  const liste = filtres.filter((x) => x.cat === categorie);
  if (!liste.length) { $("#menu").innerHTML = `<div class="vide">Aucun article dans cette catégorie pour le moment.</div>`; return; }
  $("#menu").innerHTML = liste.map((x) => `
    <article class="item">
      <img src="${x.photo || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Crect width='96' height='96' fill='%23e8e3dc'/%3E%3C/svg%3E"}" alt="${x.nom}">
      <div class="item-info"><h3>${x.nom}</h3><small>${x.desc || ""}</small><div class="prix">${Number(x.prix).toLocaleString("fr-FR")} F</div></div>
      <button class="add" data-id="${x.id}" ${x.dispo === false ? "disabled" : ""}>${x.dispo === false ? "Épuisé" : "+ Ajouter"}</button>
    </article>`).join("");
  $("#menu").querySelectorAll(".add").forEach((btn) => {
    btn.onclick = () => { const found = items.find((i) => i.id === btn.dataset.id); if (found) ajouterAuPanier(found); };
  });
}
function renderModal() {
  const box = $("#lignesPanier");
  if (!panier.length) { box.innerHTML = `<div class="vide">Votre panier est vide.</div>`; return; }
  box.innerHTML = panier.map((x, idx) => `
    <div class="ligne">
      <div><strong>${x.nom}</strong><br><small>${(x.prix * x.qty).toLocaleString("fr-FR")} F</small></div>
      <div class="qty"><button data-act="moins" data-i="${idx}">-</button><span>${x.qty}</span><button data-act="plus" data-i="${idx}">+</button></div>
    </div>`).join("");
  box.querySelectorAll("button").forEach((b) => {
    b.onclick = () => {
      const i = Number(b.dataset.i);
      if (b.dataset.act === "plus") panier[i].qty += 1;
      else if (--panier[i].qty <= 0) panier.splice(i, 1);
      sauvegarderPanier(); renderModal();
    };
  });
}
document.querySelectorAll(".univers button").forEach((btn) => {
  btn.onclick = () => {
    univers = btn.dataset.u; categorie = null;
    document.querySelectorAll(".univers button").forEach((b) => b.classList.toggle("actif", b === btn));
    render();
  };
});
$("#btnOuvrirPanier").onclick = () => { renderModal(); $("#modalPanier").showModal(); };
$("#btnFermerPanier").onclick = () => $("#modalPanier").close();
$("#btnEnvoyerWA").onclick = async () => {
  if (!panier.length) return;
  const nom = $("#clientNom").value.trim() || "Client";
  const tel = $("#clientTel").value.trim() || "Non précisé";
  const note = $("#clientNote").value.trim();
  const total = panier.reduce((s, x) => s + x.prix * x.qty, 0);
  const ref = "CJ-" + Math.floor(1000 + Math.random() * 9000);
  const resume = panier.map((x) => `- ${x.qty}x ${x.nom} (${(x.prix * x.qty).toLocaleString("fr-FR")} F)`).join("\n");
  const texte = `Bonjour Chez Jean, commande ${ref} :\n${resume}\nTotal : ${total.toLocaleString("fr-FR")} F\nClient : ${nom} (${tel})${note ? `\nNote : ${note}` : ""}`;
  try {
    await addDoc(collection(db, "orders"), { ref, items: panier, total, clientNom: nom, clientTel: tel, note, source: "whatsapp_redirect", notifiedTelegram: false, createdAt: serverTimestamp() });
  } catch (e) { console.warn("Log Firestore commande :", e); }
  panier = []; sauvegarderPanier(); $("#modalPanier").close();
  window.location.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texte)}`;
};
onSnapshot(collection(db, "menu"), (snap) => { if (!snap.empty) { items = snap.docs.map((d) => ({ id: d.id, ...d.data() })); render(); } });
onSnapshot(doc(db, "config", "horaires"), (snap) => { if (snap.exists()) { horaires = { ...horaires, ...snap.data() }; majStatutHoraire(); } });
majStatutHoraire(); sauvegarderPanier(); render();
