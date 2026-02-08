import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { initializeUserProfile } from '../app/utils/Firestoreutils';

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  register: (email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Export useAuth hook
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

// Export AuthProvider component
export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Đăng ký user mới
  async function register(email: string, password: string) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Tạo displayName từ email
      const displayName = email.split('@')[0];
      
      // Cập nhật displayName trong Firebase Auth
      await updateProfile(userCredential.user, {
        displayName: displayName
      });

      // Tự động khởi tạo Firestore structure
      await initializeUserProfile(userCredential.user);

      console.log('✅ User registered and Firestore initialized:', userCredential.user.uid);
    } catch (error) {
      console.error('Error during registration:', error);
      throw error;
    }
  }

  // Đăng nhập
  async function login(email: string, password: string) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // Cập nhật last login và đảm bảo structure tồn tại
      await initializeUserProfile(userCredential.user);

      console.log('✅ User logged in:', userCredential.user.uid);
    } catch (error) {
      console.error('Error during login:', error);
      throw error;
    }
  }

  // Đăng nhập bằng Google
  async function loginWithGoogle() {
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      
      // Tự động khởi tạo hoặc cập nhật Firestore structure
      await initializeUserProfile(userCredential.user);

      console.log('✅ User logged in with Google:', userCredential.user.uid);
    } catch (error) {
      console.error('Error during Google login:', error);
      throw error;
    }
  }

  // Đăng xuất
  function logout() {
    return signOut(auth);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      // Nếu user đăng nhập, đảm bảo Firestore structure tồn tại
      if (user) {
        try {
          await initializeUserProfile(user);
        } catch (error) {
          console.error('Error initializing user profile:', error);
        }
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    loading,
    register,
    login,
    logout,
    loginWithGoogle,
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        // Hiển thị loading screen khi đang kiểm tra auth
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-cyan-50">
          <div className="text-center">
            <div className="w-20 h-20 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <h2 className="text-2xl font-bold text-teal-900 mb-2">PK MedLab</h2>
            <p className="text-teal-700 font-medium">Đang khởi tạo hệ thống...</p>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}