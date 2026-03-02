

// FIX: Corrected Firebase initialization to use the modular v9+ SDK syntax. The namespace import `* as firebase` is part of the older v8 compat library.
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// SECRETS: Use environment variables in production.
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyADxFKL4tSV8zgG0gy-EdhnliiZAibxfME",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "oxford-e128c.firebaseapp.com",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://oxford-e128c-default-rtdb.firebaseio.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "oxford-e128c",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "oxford-e128c.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "27556464595",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:27556464595:web:c1a753a0a0a81edaa39126",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-V0FNVQCXX0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };