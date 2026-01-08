import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBFYiakllxTChbR2oa78mRLEFHxe8VyVF4",
  authDomain: "pk-medlab-data.firebaseapp.com",
  projectId: "pk-medlab-data",
  storageBucket: "pk-medlab-data.firebasestorage.app",
  messagingSenderId: "889147623716",
  appId: "1:889147623716:web:3f609d38db2cb6d266cbb1",
  measurementId: "G-8L79X4VK0E"
};

const firebaseApp = initializeApp(firebaseConfig);

export const auth = getAuth(firebaseApp);
