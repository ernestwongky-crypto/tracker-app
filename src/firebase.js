import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB2DZUXl2joJM-WKVnOHm_AoJE_W6iCQzA",
  authDomain: "tracker-app-68551.firebaseapp.com",
  projectId: "tracker-app-68551",
  storageBucket: "tracker-app-68551.firebasestorage.app",
  messagingSenderId: "463262135770",
  appId: "1:463262135770:web:11e086e6dcb4778a233ce3",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);