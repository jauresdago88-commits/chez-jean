const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const key = require("./serviceAccountKey.json");

const app = initializeApp({
  credential: cert(key),
  projectId: key.project_id,
});

const db = getFirestore(app);

async function main() {
  const plats = [
    { id: "garba-01", nom: "Garba Royal", prix: 1500, disponible: true },
    { id: "alloco-01", nom: "Alloco Poulet Braisé", prix: 3500, disponible: true },
    { id: "attiéké-01", nom: "Attiéké Poisson Thon", prix: 2500, disponible: true },
  ];

  for (const plat of plats) {
    await db.collection("plats").doc(plat.id).set(plat, { merge: true });
  }

  console.log("SEED_OK: 3 plats enregistrés dans Firestore.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
