// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, doc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDqmXapIA_JUSFn5RjdwKtX6Kjg3yvmDdM",
  authDomain: "sistem-latihan-mpt.firebaseapp.com",
  projectId: "sistem-latihan-mpt",
  storageBucket: "sistem-latihan-mpt.firebasestorage.app",
  messagingSenderId: "472903815950",
  appId: "1:472903815950:web:3c49ddcea7cdf34db9fd5f",
  measurementId: "G-KPLFGQ583C"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export {
  collection, doc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, increment,
  signInWithEmailAndPassword, signOut, onAuthStateChanged
};