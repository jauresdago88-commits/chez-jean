import { auth, db } from "./firebase-config.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection, doc, addDoc, setDoc, deleteDoc, onSnapshot, query, orderBy, limit, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = (s) => document.querySelector(s);
let cacheMenu = new Map();
let unsubs = [];

function clearSubs() { unsubs.forEach((u) => u()); unsubs = []; }

function resetForm() {
  $("#itemId").value = ""; $("#nom").value = ""; $("#desc").value = "";
  $("#prix").value = ""; $("#photo").value = ""; $("#dispo").checked = true;
}

$("#btnLogin").onclick = async () => {
  $("#loginMsg").textContent = "Connexion...";
  try {
    await signInWithEmailAndPassword(auth, $("#email").value.trim(), $("#pass").value);
    $("#loginMsg").textContent = "";
  } catch (e) {
    $("#loginMsg").textContent = "Erreur : " + e.message;
  }
};
$("#btnLogout").onclick = () => signOut(auth);
$("#btnReset").onclick = resetForm;

$("#btnSave").onclick = async () => {
  const user = auth.currentUser;
  if (!user) return alert("Connectez-vous d'abord.");
  const btn = $("#btnSave");
  const id = $("#itemId").value.trim();
  const data = {
    univers: $("#univers").value,
    cat: $("#cat").value.trim() || "Général",
    nom: $("#nom").value.trim(),
    desc: $("#desc").value.trim(),
    prix: Number($("#prix").value || 0),
    photo: $("#photo").value.trim(),
    dispo: $("#dispo").checked,
    updatedAt: serverTimestamp()
  };
  if (!data.nom) return alert("Nom requis");
  if (data.photo.length > 900000) return alert("Photo trop lourde pour Firestore. Choisissez une image plus légère.");
  btn.disabled = true;
  try {

  if (id) {
    const prev = cacheMenu.get(id) || {};
    await setDoc(doc(db, "menu", id), data, { merge: true });
    await addDoc(collection(db, "audit_logs"), {
      type: "MODIF", itemId: id, nom: data.nom,
      avantPrix: prev.prix ?? null, apresPrix: data.prix,
      avantDispo: prev.dispo ?? true, apresDispo: data.dispo,
      by: user.email, notifiedTelegram: false, createdAt: serverTimestamp()
    });
  } else {
    const ref = await addDoc(collection(db, "menu"), { ...data, createdAt: serverTimestamp() });
    await addDoc(collection(db, "audit_logs"), {
      type: "AJOUT", itemId: ref.id, nom: data.nom,
      apresPrix: data.prix, by: user.email, notifiedTelegram: false, createdAt: serverTimestamp()
    });
  }
  resetForm();
  alert("Enregistré.");
  } catch (e) {
    alert("Erreur enregistrement : " + (e.message || e));
  } finally {
    btn.disabled = false;
  }
};

onAuthStateChanged(auth, (user) => {
  clearSubs();
  if (!user) {
    $("#userEmail").textContent = "Déconnecté";
    $("#btnLogout").classList.add("hide");
    $("#loginBox").classList.remove("hide");
    $("#panel").classList.add("hide");
    return;
  }
  $("#userEmail").textContent = user.email;
  $("#btnLogout").classList.remove("hide");
  $("#loginBox").classList.add("hide");
  $("#panel").classList.remove("hide");

  unsubs.push(onSnapshot(collection(db, "menu"), (snap) => {
    cacheMenu.clear();
    const rows = snap.docs.map((d) => { const v = { id: d.id, ...d.data() }; cacheMenu.set(d.id, v); return v; });
    $("#listeMenu").innerHTML = rows.map((r) => `
      <div class="item">
        <div><strong>${r.nom}</strong> <span class="muted">(${r.univers} / ${r.cat})</span><br>
        <span class="muted">${Number(r.prix).toLocaleString("fr-FR")} F · ${r.dispo === false ? "Épuisé" : "Dispo"}</span></div>
        <div style="display:flex;gap:6px">
          <button class="sec" data-edit="${r.id}">Éditer</button>
          <button class="sec" data-del="${r.id}">Suppr</button>
        </div>
      </div>`).join("") || "Aucun article.";

    $("#listeMenu").querySelectorAll("[data-edit]").forEach((b) => {
      b.onclick = () => {
        const r = cacheMenu.get(b.dataset.edit);
        if (!r) return;
        $("#itemId").value = r.id; $("#univers").value = r.univers || "resto";
        $("#cat").value = r.cat || ""; $("#nom").value = r.nom || "";
        $("#desc").value = r.desc || ""; $("#prix").value = r.prix ?? "";
        $("#photo").value = r.photo || ""; $("#dispo").checked = r.dispo !== false;
      };
    });
    $("#listeMenu").querySelectorAll("[data-del]").forEach((b) => {
      b.onclick = async () => {
        const r = cacheMenu.get(b.dataset.del);
        await deleteDoc(doc(db, "menu", b.dataset.del));
        await addDoc(collection(db, "audit_logs"), {
          type: "SUPPR", itemId: b.dataset.del, nom: r?.nom || b.dataset.del,
          by: auth.currentUser.email, notifiedTelegram: false, createdAt: serverTimestamp()
        });
      };
    });
  }));

  unsubs.push(onSnapshot(query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(15)), (snap) => {
    $("#listeOrders").innerHTML = snap.docs.map((d) => {
      const o = d.data();
      return `<div class="item"><div><strong>${o.ref || d.id}</strong> — ${Number(o.total || 0).toLocaleString("fr-FR")} F<br>
      <span class="muted">${o.clientNom || ""} (${o.clientTel || ""})</span></div></div>`;
    }).join("") || "Aucune commande.";
  }));

  unsubs.push(onSnapshot(query(collection(db, "audit_logs"), orderBy("createdAt", "desc"), limit(20)), (snap) => {
    $("#listeLogs").innerHTML = snap.docs.map((d) => {
      const l = d.data();
      const delta = l.type === "MODIF" ? ` (${l.avantPrix} → ${l.apresPrix} F)` : ` (${l.apresPrix ?? ""} F)`;
      return `<div class="item"><div><strong>[${l.type}]</strong> ${l.nom}${delta}<br>
      <span class="muted">par ${l.by || "?"}</span></div></div>`;
    }).join("") || "Aucun log.";
  }));
});

// Compression photo sécurisée pour Firestore (< 1 Mo)
document.addEventListener("change", (ev) => {
  const input = ev.target;
  if (!input || input.id !== "photoFile") return;
  const file = input.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 600;
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

      let quality = 0.62;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);
      while (dataUrl.length > 750000 && quality > 0.25) {
        quality -= 0.1;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
      }

      const photoInput = document.querySelector("#photo");
      const previewEl = document.querySelector("#photoPreview");
      if (photoInput) photoInput.value = dataUrl;
      if (previewEl) {
        previewEl.src = dataUrl;
        previewEl.style.display = "block";
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
});

});

// Compression photo sécurisée pour Firestore (< 1 Mo)
document.addEventListener("change", (ev) => {
  const input = ev.target;
  if (!input || input.id !== "photoFile") return;
  const file = input.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 600;
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

      let quality = 0.62;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);
      while (dataUrl.length > 750000 && quality > 0.25) {
        quality -= 0.1;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
      }

      const photoInput = document.querySelector("#photo");
      const previewEl = document.querySelector("#photoPreview");
      if (photoInput) photoInput.value = dataUrl;
      if (previewEl) {
        previewEl.src = dataUrl;
        previewEl.style.display = "block";
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
});
