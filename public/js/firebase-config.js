import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

export const WHATSAPP_NUMBER = "2250788873880";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBJUxcQAxYGzPAb1CUNtyeaUvTni5aXBuQ",
  authDomain: "chez-jean.firebaseapp.com",
  projectId: "chez-jean",
  storageBucket: "chez-jean.firebasestorage.app",
  messagingSenderId: "187203629477",
  appId: "1:187203629477:web:bfc2553c04772cb460b84c",
  measurementId: "G-PWZCF1SH16"
};
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
