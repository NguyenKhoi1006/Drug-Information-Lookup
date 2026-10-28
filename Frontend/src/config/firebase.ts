import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDYmooKOX34tXAMko5L4LkmTF1QWiiFq1A",
  authDomain: "smartbox-2b650.firebaseapp.com",
  projectId: "smartbox-2b650",
  storageBucket: "smartbox-2b650.firebasestorage.app",
  messagingSenderId: "3740660866",
  appId: "1:3740660866:web:c47806fcdbcedea54cf09b",
  measurementId: "G-B6SLH36FPW"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
