import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../router/routes";

export function AuthPage() {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false); // Riêng cho điều khoản
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const { login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // KIỂM TRA ĐIỀU KHOẢN KHI ĐĂNG KÝ
    if (activeTab === "register" && !agreedToTerms) {
      setError("Bạn phải đồng ý với điều khoản sử dụng để đăng ký");
      return;
    }

    setLoading(true);

    try {
      if (activeTab === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      navigate(ROUTES.OVERVIEW || "/");
    } catch (err: any) {
      console.error("Auth error:", err);
      
      if (err.code === "auth/email-already-in-use") {
        setError("Email đã được sử dụng");
      } else if (err.code === "auth/invalid-email") {
        setError("Email không hợp lệ");
      } else if (err.code === "auth/weak-password") {
        setError("Mật khẩu quá yếu (tối thiểu 6 ký tự)");
      } else if (err.code === "auth/user-not-found") {
        setError("Tài khoản không tồn tại");
      } else if (err.code === "auth/wrong-password") {
        setError("Mật khẩu không đúng");
      } else if (err.code === "auth/invalid-credential") {
        setError("Email hoặc mật khẩu không đúng");
      } else {
        setError("Đã xảy ra lỗi. Vui lòng thử lại");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);
    
    try {
      await loginWithGoogle();
      navigate(ROUTES.OVERVIEW || "/");
    } catch (err: any) {
      console.error("Google login error:", err);
      setError("Đăng nhập Google thất bại");
    } finally {
      setLoading(false);
    }
  };

  // Reset states khi chuyển tab
  const handleTabChange = (tab: "login" | "register") => {
    setActiveTab(tab);
    setError("");
    setAgreedToTerms(false);
    setRememberMe(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Left Illustration Panel */}
      <div className="hidden lg:flex lg:w-[620px] bg-[#ECFEFF] flex-col px-20 py-20">
        <div className="mb-20">
          <h1 className="text-[32px] font-bold mb-4" style={{ color: '#04ac0cff' }}>
            PK MedLab
          </h1>
          <p className="text-lg mb-2">
            Nền tảng tra cứu thuốc
          </p>
          <p className="text-base">
            Cá nhân hóa – An toàn – Học thuật
          </p>
        </div>

        {/* Decorative Icons */}
        <div className="relative h-64">
          <div className="absolute left-14 top-8 w-[72px] h-[72px] bg-[#99F6E4] rounded-full flex items-center justify-center text-[22px]">
            💊
          </div>
          <div className="absolute left-[180px] top-[68px] w-14 h-14 bg-[#5EEAD4] rounded-full flex items-center justify-center text-lg">
            🧬
          </div>
          <div className="absolute left-[100px] top-[148px] w-[60px] h-[60px] bg-[#2DD4BF] rounded-full flex items-center justify-center text-lg">
            🩺
          </div>
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[520px] bg-white border border-[#E5E7EB] px-10 py-8" style={{ borderRadius: "28px" }}>
          {/* Tabs */}
          <div className="flex gap-4 mb-8">
            <button
              onClick={() => handleTabChange("login")}
              className={`flex-1 h-11 text-[15px] font-semibold transition-all ${
                activeTab === "login"
                  ? "bg-[#ECFEFF] text-[#0F766E]"
                  : "bg-transparent text-[#64748B] hover:bg-gray-50"
              }`}
              style={{ borderRadius: "28px" }}
            >
              Đăng nhập
            </button>
            <button
              onClick={() => handleTabChange("register")}
              className={`flex-1 h-11 rounded-[22px] text-[15px] font-semibold transition-all ${
                activeTab === "register"
                  ? "bg-[#ECFEFF] text-[#0F766E]"
                  : "bg-transparent text-[#64748B] hover:bg-gray-50"
              }`}
              style={{ borderRadius: "28px" }}
            >
              Đăng ký
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 flex items-start gap-2">
              <span className="text-base">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Email Field */}
            <div className="mb-6">
              <label className="block text-sm text-[#334155] mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                className="w-full h-12 px-5 bg-[#F8FAFC] border border-[#CBD5E1] text-sm text-[#334155] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20 transition-all" style={{ borderRadius: "28px" }}
                required
                disabled={loading}
              />
            </div>

            {/* Password Field */}
            <div className="mb-6">
              <label className="block text-sm text-[#334155] mb-2">
                Mật khẩu
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-12 px-5 bg-[#F8FAFC] border border-[#CBD5E1] text-sm text-[#334155] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20 transition-all" style={{ borderRadius: "28px" }}
                required
                disabled={loading}
                minLength={6}
              />
            </div>

            {/* ĐĂNG NHẬP - Remember Me & Forgot Password */}
            {activeTab === "login" && (
              <div className="flex items-center justify-between mb-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-[18px] h-[18px] rounded border-[#CBD5E1] text-[#14B8A6] focus:ring-[#14B8A6] focus:ring-offset-0"
                    disabled={loading}
                  />
                  <span className="text-[15px] pl-2">
                    Ghi nhớ đăng nhập
                  </span>
                </label>
                <button
                  type="button"
                  className="text-[13px] text-[#0F766E] hover:text-[#14B8A6] transition-colors"
                  disabled={loading}
                >
                  Quên mật khẩu?
                </button>
              </div>
            )}

            {/* ĐĂNG KÝ - Terms & Conditions */}
            {activeTab === "register" && (
              <div className="mb-6">
                <label className="flex items-start gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className={`mt-0.5 w-[18px] h-[18px] rounded border-[#CBD5E1] text-[#14B8A6] focus:ring-[#14B8A6] focus:ring-offset-0 ${
                      !agreedToTerms && error ? 'border-red-500' : ''
                    }`}
                    disabled={loading}
                  />
                  <span className="text-[15px] pl-2 leading-relaxed">
                    Tôi đồng ý với{" "}
                    <button
                      type="button"
                      onClick={() => setShowTermsModal(true)}
                      className="text-[#0F766E] hover:text-[#14B8A6] underline transition-colors font-medium"
                    >
                      điều khoản sử dụng
                    </button>
                    {" "}và{" "}
                    <button
                      type="button"
                      onClick={() => setShowPrivacyModal(true)}
                      className="text-[#0F766E] hover:text-[#14B8A6] underline transition-colors font-medium"
                    >
                      chính sách bảo mật
                    </button>
                    {" "}của PK MedLab
                  </span>
                </label>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || (activeTab === "register" && !agreedToTerms)}
              className={`w-full h-[52px] text-white text-base font-semibold transition-all ${
                loading || (activeTab === "register" && !agreedToTerms)
                  ? "bg-gray-300 cursor-not-allowed"
                  : "bg-[#14B8A6] hover:bg-[#0F766E] active:scale-[0.98]"
              }`}
              style={{ borderRadius: "28px" }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Đang xử lý...
                </span>
              ) : (
                activeTab === "login" ? "Đăng nhập" : "Đăng ký"
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="px-3 bg-white text-xs text-[#94A3B8]">
                hoặc
              </span>
            </div>
          </div>

          {/* Social Login Buttons */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading || (activeTab === "register" && !agreedToTerms)}
              className="flex-1 h-11 bg-[#F8FAFC] border border-[#CBD5E1] text-sm text-[#334155] hover:bg-gray-50 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed" style={{ borderRadius: "28px" }}
            >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              <span>Google</span>
            </button>
          </div>
        </div>
      </div>

      {/* Terms Modal */}
      {showTermsModal && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowTermsModal(false)}
        >
          <div 
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">
                Điều khoản sử dụng
              </h2>
              <button
                onClick={() => setShowTermsModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors"
              >
                <span className="text-2xl text-slate-400">×</span>
              </button>
            </div>
            
            <div className="prose prose-sm max-w-none text-slate-600 space-y-4">
              <h3 className="text-lg font-semibold text-slate-900">1. Giới thiệu</h3>
              <p>
                Chào mừng bạn đến với PK MedLab. Bằng việc sử dụng dịch vụ của chúng tôi,
                bạn đồng ý với các điều khoản sau...
              </p>

              <h3 className="text-lg font-semibold text-slate-900">2. Sử dụng dịch vụ</h3>
              <p>
                PK MedLab cung cấp thông tin thuốc phục vụ mục đích học tập và tham khảo.<br />
                Thông tin này không thay thế cho tư vấn y tế chuyên nghiệp.
              </p>

              <h3 className="text-lg font-semibold text-slate-900">3. Trách nhiệm người dùng</h3>
              <ul className="list-disc pl-5 space-y-2">
                <li>Cung cấp thông tin chính xác khi đăng ký</li>
                <li>Bảo mật thông tin tài khoản</li>
                <li>Không sử dụng dịch vụ cho mục đích bất hợp pháp</li>
              </ul>
            </div>

            <button
              onClick={() => {
                setShowTermsModal(false);
                setAgreedToTerms(true);
              }}
              className="mt-6 w-full h-12 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 transition-colors"
            >
              Tôi đã hiểu và đồng ý với chính sách cũng như điều khoản trên.
            </button>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowPrivacyModal(false)}
        >
          <div 
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">
                Chính sách bảo mật
              </h2>
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors"
              >
                <span className="text-2xl text-slate-400">×</span>
              </button>
            </div>
            
            <div className="prose prose-sm max-w-none text-slate-600 space-y-4">
              <h3 className="text-lg font-semibold text-slate-900">1. Thu thập thông tin</h3>
              <p>Chúng tôi thu thập email, mật khẩu và thông tin profile khi bạn đăng ký.</p>

              <h3 className="text-lg font-semibold text-slate-900">2. Bảo mật thông tin</h3>
              <p>
                Chúng tôi sử dụng Firebase Authentication và Firestore để bảo vệ dữ liệu.
                Mật khẩu được mã hóa và không ai có thể đọc được.
              </p>
            </div>

            <button
              onClick={() => {
                setShowPrivacyModal(false);
                setAgreedToTerms(true);
              }}
              className="mt-6 w-full h-12 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 transition-colors"
            >
              Tôi đã hiểu và đồng ý với chính sách cũng như điều khoản trên.
            </button>
          </div>
        </div>
      )}
    </div>
  );
}