import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import AppRouter from "./router";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { FooterComponent } from "./components/footer";
import { useAuth } from "../contexts/AuthContext";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../config/firebase";

export default function App() {
  const { currentUser } = useAuth();
  const [userName, setUserName] = useState<string>("");
  const [userAvatar, setUserAvatar] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  const isAuthPage = location.pathname === "/auth";

  useEffect(() => {
    const fetchUserData = async () => {
      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setUserName(
              userData.displayName || 
              currentUser.displayName || 
              currentUser.email?.split("@")[0] || 
              "User"
            );
            setUserAvatar(userData.photoURL || currentUser.photoURL || "");
          } else {
            setUserName(
              currentUser.displayName || 
              currentUser.email?.split("@")[0] || 
              "User"
            );
            setUserAvatar(currentUser.photoURL || "");
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          setUserName(
            currentUser.displayName || 
            currentUser.email?.split("@")[0] || 
            "User"
          );
          setUserAvatar(currentUser.photoURL || "");
        }
      } else {
        setUserName("");
        setUserAvatar("");
      }
      setLoading(false);
    };

    fetchUserData();
  }, [currentUser]);

  // Nếu đang ở trang auth, không hiển thị sidebar và header
  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-slate-50">
        <AppRouter />
        <FooterComponent />
      </div>
    );
  }

  // Hiển thị loading khi đang fetch user data
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Đang tải thông tin...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header - Sticky */}
        <div className="sticky top-0 w-full z-20 bg-white border-b">
          <Header
            userName={userName || undefined}
            userRole={currentUser ? "Người dùng" : undefined}
            userAvatar={userAvatar || undefined}
            onLoginClick={() => {
              window.location.href = "/auth";
            }}
          />
        </div>

        {/* Main Content Area */}
        <main className="flex-1 pt-4 sm:pt-6 lg:pt-2">
          <div className="px-4 sm:px-6 lg:px-8 py-6">
            <AppRouter />
          </div>
        </main>

        {/* Footer */}
        <FooterComponent />
      </div>
    </div>
  );
}