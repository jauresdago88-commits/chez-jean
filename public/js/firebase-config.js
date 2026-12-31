import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

export const WHATSAPP_NUMBER = "2250788873880";

const firebaseConfig = {
  apiKey: "COLLE_API_KEY",
  authDomain: "COLLE_AUTH_DOMAIN",
  projectId: "COLLE_PROJECT_ID",
  storageBucket: "COLLE_STORAGE_BUCKET",
  messagingSenderId: "COLLE_SENDER_ID",
  appId: "COLLE_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
