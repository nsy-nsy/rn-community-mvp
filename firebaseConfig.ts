import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDyCOMRMUjRk-YV4AQmDpvu0hSB_LRgAo4",
  authDomain: "expo-c780d.firebaseapp.com",
  projectId: "expo-c780d",
  storageBucket: "expo-c780d.firebasestorage.app",
  messagingSenderId: "488286727496",
  appId: "1:488286727496:web:f90ba48d223b41644a177d",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;