import { auth, db } from "./firebase-config.js";
import {
signInWithEmailAndPassword,
signOut,
onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
collection,
doc,
addDoc,
setDoc,
deleteDoc,
onSnapshot,
query,
orderBy,
limit,
serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
​const $ = (s) => document.querySelector(s);
let cacheMenu = new Map();
let unsubs = [];
​function clearSubs() {
unsubs.forEach((u) => {
try { u(); } catch (_) {}
});
unsubs = [];
}
​function resetForm() {
if ($("#itemId")) ("#itemId").value = "";
if (("#nom")) ("#nom").value = "";
if (("#desc")) ("#desc").value = "";
if (("#prix")) ("#prix").value = "";
if (("#photo")) ("#photo").value = "";
if (("#photoPreview")) {
$("#photoPreview").src = "";
("#photoPreview").style.display = "none";
}
if (("#dispo")) $("#dispo").checked = true;
}
​if ($("#btnLogin")) {
$("#btnLogin").onclick = async () => {
const msg = ("#loginMsg");
if (msg) msg.textContent = "Connexion...";
try {
const email = (("#email")?.value || "").trim();
const pass = $("#pass")?.value || "";
await signInWithEmailAndPassword(auth, email, pass);
if (msg) msg.textContent = "";
} catch (e) {
if (msg) msg.textContent = "Erreur : " + (e?.message || e);
}
};
}
​if ($("#btnLogout")) {
$("#btnLogout").onclick = async () => {
try {
await signOut(auth);
} catch (e) {
console.error("Logout error:", e);
}
};
}
​if ($("#btnReset")) {
$("#btnReset").onclick = resetForm;
}
​if (("#btnSave")) {
$("#btnSave").onclick = async () => {
const btn = $("#btnSave");
const statusEl = $("#saveMsg");
btn.disabled = true;
if (statusEl) statusEl.textContent = "Enregistrement...";
try {
const id = ($("#itemId")?.value || "").trim();
const data = {
univers: $("#univers")?.value || "restaurant",
categorie: ($("#categorie")?.value || "plats").trim(),
nom: ($("#nom")?.value || "").trim(),
desc: ($("#desc")?.value || "").trim(),
prix: Number(("#prix")?.value || 0),
photo: (("#photo")?.value || "").trim(),
dispo: Boolean(("#dispo")?.checked),
updatedAt: serverTimestamp()
};
​if (!data.nom) {
throw new Error("Le nom du plat est obligatoire.");
}
​if (id) {
await setDoc(doc(db, "menu", id), data, { merge: true });
} else {
data.createdAt = serverTimestamp();
await addDoc(collection(db, "menu"), data);
}
​resetForm();
if (statusEl) statusEl.textContent = "Enregistré.";
} catch (e) {
if (statusEl) statusEl.textContent = "Erreur : " + (e?.message || e);
} finally {
btn.disabled = false;
}
};
}
​function renderMenu(items) {
const list = $("#listeMenu") \vert{}\vert{} ("#liste");
if (!list) return;
list.innerHTML = "";
items.forEach((item) => {
const div = document.createElement("div");
div.className = "item";
div.innerHTML = `
<strong>${item.nom || ""}</strong> — ${item.prix || 0} FCFA
<span>(${item.dispo ? "Dispo" : "Indispo"})</span>
<button type="button" data-edit="${item.id}">Modifier</button>
<button type="button" data-del="${item.id}">Supprimer</button>
`;
div.querySelector("[data-edit]")?.addEventListener("click", () => {
if (("#itemId")) ("#itemId").value = item.id;
if (("#univers")) ("#univers").value = item.univers || "restaurant";
if (("#categorie")) ("#categorie").value = item.categorie || "";
if (("#nom")) ("#nom").value = item.nom || "";
if (("#desc")) ("#desc").value = item.desc || "";
if (("#prix")) ("#prix").value = item.prix ?? "";
if (("#photo")) ("#photo").value = item.photo || "";
if (("#dispo")) $("#dispo").checked = Boolean(item.dispo);
});
div.querySelector("[data-del]")?.addEventListener("click", async () => {
try {
await deleteDoc(doc(db, "menu", item.id));
} catch (e) {
console.error("Delete error:", e);
}
});
list.appendChild(div);
});
}
​function startListeners() {
clearSubs();
const qMenu = query(collection(db, "menu"), orderBy("nom"), limit(100));
const unsubMenu = onSnapshot(
qMenu,
(snap) => {
cacheMenu.clear();
const items = [];
snap.forEach((d) => {
const val = { id: d.id, ...d.data() };
cacheMenu.set(d.id, val);
items.push(val);
});
renderMenu(items);
},
(err) => {
console.error("Firestore menu error:", err);
}
);
unsubs.push(unsubMenu);
}
​onAuthStateChanged(auth, (user) => {
const statusEl = $("#authStatus");
const loginBox = $("#loginBox");
const appBox = $("#appBox") \vert{}\vert{} $("#adminPanel");
​if (user) {
if (statusEl) statusEl.textContent = "Connecté : " + (user.email || user.uid);
if (loginBox) loginBox.style.display = "none";
if (appBox) appBox.style.display = "block";
startListeners();
} else {
clearSubs();
if (statusEl) statusEl.textContent = "Déconnecté";
if (loginBox) loginBox.style.display = "block";
if (appBox) appBox.style.display = "none";
}
});
​// Prise de photo directe + compression auto (base64)
const photoFileInput = document.querySelector("#photoFile");
const photoPreviewEl = document.querySelector("#photoPreview");
if (photoFileInput) {
photoFileInput.addEventListener("change", (ev) => {
const file = ev.target.files?.[0];
if (!file) return;
const reader = new FileReader();
reader.onload = (e) => {
const img = new Image();
img.onload = () => {
const maxW = 800;
const scale = Math.min(1, maxW / img.width);
const canvas = document.createElement("canvas");
canvas.width = Math.round(img.width * scale);
canvas.height = Math.round(img.height * scale);
const ctx = canvas.getContext("2d");
ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
const photoInput = document.querySelector("#photo");
if (photoInput) photoInput.value = dataUrl;
if (photoPreviewEl) {
photoPreviewEl.src = dataUrl;
photoPreviewEl.style.display = "block";
}
};
img.src = e.target.result;
};
reader.readAsDataURL(file);
});
}
