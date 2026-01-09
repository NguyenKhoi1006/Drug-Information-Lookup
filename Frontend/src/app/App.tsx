import { useEffect, useState } from "react";
import AppRouter from "./router";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "./../firebase";

export default function App() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      console.log("Firebase user:", firebaseUser);
      setUser(firebaseUser);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />

      <Header
        userName={user?.displayName || user?.email || "Guess"} // fallback email nếu không có displayName
        userRole={user ? "User" : undefined}
        onLoginClick={() => {
          window.location.href = "http://localhost:5000/login";
        }}
      />

      <main className="ml-[260px] pt-[72px]">
        <div className="p-10">
          <AppRouter />
        </div>
      </main>
    </div>
  );
}
