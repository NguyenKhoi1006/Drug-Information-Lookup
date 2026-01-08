console.log("log.js loaded");
// -------------------------
// Firebase setup
// -------------------------
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.6.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBFYiakllxTChbR2oa78mRLEFHxe8VyVF4",
  authDomain: "pk-medlab-data.firebaseapp.com",
  projectId: "pk-medlab-data",
  storageBucket: "pk-medlab-data.firebasestorage.app",
  messagingSenderId: "889147623716",
  appId: "1:889147623716:web:3f609d38db2cb6d266cbb1",
  measurementId: "G-8L79X4VK0E"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// -------------------------
// HELPER: toggle password
// -------------------------
function togglePassword(input, icon) {
  if (!input || !icon) return;

  icon.addEventListener("click", () => {
    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";

    icon.classList.toggle("ri-eye-off-fill");
    icon.classList.toggle("ri-eye-fill");
  });
}

// -------------------------
// SELECT ELEMENTS
// -------------------------
const loginForm = document.querySelector(".login__access .login__form");
const emailLogin = document.getElementById("email");
const passwordLogin = document.getElementById("password");
const loginPasswordToggle = document.getElementById("loginPassword");

const registerForm = document.querySelector(".login__register .login__form");
const emailRegister = document.getElementById("emailCreate");
const passwordRegister = document.getElementById("passwordCreate");
const registerPasswordToggle = document.getElementById("loginPasswordCreate");

// gọi SAU khi hàm đã tồn tại
togglePassword(passwordLogin, loginPasswordToggle);
togglePassword(passwordRegister, registerPasswordToggle);

// -------------------------
// SEND TOKEN TO FLASK
// -------------------------
async function sendTokenToBackend(idToken) {
  const res = await fetch("http://localhost:5000/api/login", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + idToken,
    },
  });

  if (!res.ok) {
    throw new Error("Backend auth failed");
  }
}

// -------------------------
// LOGIN
// -------------------------
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      emailLogin.value,
      passwordLogin.value
    );

    const idToken = await userCredential.user.getIdToken();
    console.log("Logged in:", userCredential.user);
    await sendTokenToBackend(idToken);

    window.location.href = "http://localhost:5173/dashboard";
  } catch (err) {
    alert(err.message);
  }
});

// -------------------------
// REGISTER
// -------------------------
registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      emailRegister.value,
      passwordRegister.value
    );

    const idToken = await userCredential.user.getIdToken();
    await sendTokenToBackend(idToken);

    window.location.href = "/dashboard";
  } catch (err) {
    alert(err.message);
  }
});