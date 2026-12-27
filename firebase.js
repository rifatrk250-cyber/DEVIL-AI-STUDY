
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
  apiKey: "AIzaSyCaI4HBj55LMuJNIlp23cGo7PFovvfS418",
  authDomain: "devil-ai-study.firebaseapp.com",
  projectId: "devil-ai-study",
  storageBucket: "devil-ai-study.firebasestorage.app",
  messagingSenderId: "998738418630",
  appId: "1:998738418630:web:843b77343d9666f346b0c7"
};

// INITIALIZE FIREBASE
export const app = initializeApp(firebaseConfig);

// AUTHENTICATION
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// FIRESTORE DATABASE
export const db = getFirestore(app);

// AUTH FUNCTIONS
export {
  signInWithPopup,
  signOut,
  onAuthStateChanged
};

// FIRESTORE FUNCTIONS
export {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  serverTimestamp
};

console.log("DEVIL AI STUDY Firebase Connected");
