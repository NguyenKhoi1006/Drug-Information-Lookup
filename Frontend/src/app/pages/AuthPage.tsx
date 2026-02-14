import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../router/routes";
import { Mail, Lock, Eye, EyeOff, Shield, Search, Book, AlertCircle, Loader } from "lucide-react";
import Logo from '../../assets/img/logo.png';

export function AuthPage() {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const { login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (activeTab === "login") {
        await login(email, password);
      } else {
        if (!agreedToTerms) {
          setError("Vui lòng đồng ý với điều khoản sử dụng");
          setLoading(false);
          return;
        }
        await register(email, password);
      }
      navigate(ROUTES.OVERVIEW || "/");
    } catch (err: any) {
      const errorMessages: Record<string, string> = {
        "auth/email-already-in-use": "Email đã được sử dụng",
        "auth/invalid-email": "Email không hợp lệ",
        "auth/weak-password": "Mật khẩu quá yếu (tối thiểu 6 ký tự)",
        "auth/user-not-found": "Tài khoản không tồn tại",
        "auth/wrong-password": "Mật khẩu không đúng",
        "auth/invalid-credential": "Email hoặc mật khẩu không đúng",
      };
      setError(errorMessages[err.code] || "Đã xảy ra lỗi. Vui lòng thử lại");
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
      setError("Đăng nhập Google thất bại");
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: "login" | "register") => {
    setActiveTab(tab);
    setError("");
    setAgreedToTerms(false);
    setRememberMe(false);
    setEmail("");
    setPassword("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 flex items-center justify-center p-4 sm:p-6">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-teal-200/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-200/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "2s" }} />
      </div>

      <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 relative z-10">
        
        {/* Left Section - Brand & Features */}
        <div className="hidden lg:flex flex-col justify-center space-y-12">
          {/* Brand */}
          <div className="space-y-4">
            <div className="inline-flex items-center space-x-3">
              <img src={Logo} alt="PK MedLab Logo" style={{width: '80px', height: '80px'}} />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                PK MedLab
              </h1>
            </div>
            <p className="text-xl text-slate-700 font-semibold">
              Trợ lý an toàn dược phẩm cá nhân
            </p>
            <p className="text-slate-600">
              Cá nhân hóa • An toàn • Đáng tin cậy
            </p>
          </div>

          {/* Features */}
          <div className="space-y-5">
            {[
              { icon: Search, title: "Tra cứu chính xác", desc: "Database thuốc cập nhật liên tục" },
              { icon: Shield, title: "An toàn đảm bảo", desc: "Mã hóa end-to-end cho dữ liệu" },
              { icon: Book, title: "Cá nhân hóa trải nghiệm", desc: "Tạo hồ sơ thuốc cá nhân, theo dõi uống thuốc,..." },
            ].map((feature, idx) => (
              <div key={idx} className="flex items-start space-x-4 p-4 rounded-xl bg-white/50 backdrop-blur-sm border border-slate-200/50 hover:border-teal-200/50 transition-all hover:shadow-md">
                <div className="text-2xl mt-1"><feature.icon className="w-6 h-6 text-teal-600" /></div>
                <div>
                  <h3 className="text-slate-800 font-semibold">{feature.title}</h3>
                  <p className="text-slate-600 text-sl">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 p-6 bg-white/50 backdrop-blur-sm rounded-2xl border border-slate-200/50">
            {[
              { value: "10K+", label: "Loại thuốc" },
              { value: "50K+", label: "Người dùng" },
              { value: "100%", label: "An toàn" },
            ].map((stat, idx) => (
              <div key={idx} className="text-center">
                <p className="text-2xl font-bold text-teal-600">{stat.value}</p>
                <p className="text-xs text-slate-600">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Section - Auth Form */}
        <div className="flex items-center justify-center">
          <div className="w-full max-w-md">
            {/* Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-shadow">
              
              {/* Tabs */}
              <div className="flex gap-2 mb-8 p-1 bg-slate-100/60 rounded-xl">
                {["login", "register"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => handleTabChange(tab as "login" | "register")}
                    className={`flex-1 py-2 px-4 font-medium text-sm transition-all duration-300 ${
                      activeTab === tab
                        ? "bg-gradient-to-r from-teal-500 to-cyan-500 text-white shadow-md"
                        : "text-slate-600 hover:text-slate-700 hover:bg-white/50"
                    }`}
                    style={{borderRadius: '20px'}}
                  >
                    {tab === "login" ? "Đăng nhập" : "Đăng ký"}
                  </button>
                ))}
              </div>

              {/* Error Alert */}
              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200/50 rounded-lg flex items-start gap-3 animate-in slide-in-from-top">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sl text-red-700">{error}</p>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Email Input */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all"
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-12 pr-12 py-3 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all"
                      required
                      disabled={loading}
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-3.5 text-slate-500 hover:text-slate-700 transition-colors"
                      disabled={loading}
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Login Options */}
                {activeTab === "login" && (
                  <div className="flex items-center justify-between pt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 bg-white text-teal-500 focus:ring-teal-500/20"
                        disabled={loading}
                      />
                      <span className="text-sm text-slate-700 ml-2">Ghi nhớ đăng nhập</span>
                    </label>
                    <button
                      type="button"
                      className="text-sm text-teal-600 hover:text-teal-700 font-medium transition-colors"
                      disabled={loading}
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                )}

                {/* Terms & Conditions */}
                {activeTab === "register" && (
                  <div className="pt-2">
                    <label className="flex items-start gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={agreedToTerms}
                        onChange={(e) => setAgreedToTerms(e.target.checked)}
                        className="w-4 h-4 mt-1 rounded border-slate-300 bg-white text-teal-500 focus:ring-teal-500/20"
                        disabled={loading}
                      />
                      <span className="text-sm text-slate-700 leading-relaxed ml-2">
                        Tôi đồng ý với{" "}
                        <button
                          type="button"
                          onClick={() => setShowTermsModal(true)}
                          className="text-teal-600 hover:text-teal-700 underline transition-colors font-medium"
                        >
                          điều khoản sử dụng
                        </button>
                        {" "}và{" "}
                        <button
                          type="button"
                          onClick={() => setShowPrivacyModal(true)}
                          className="text-teal-600 hover:text-teal-700 underline transition-colors font-medium"
                        >
                          chính sách bảo mật
                        </button>
                      </span>
                    </label>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading || (activeTab === "register" && !agreedToTerms)}
                  className={`w-full py-3 px-4 font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 mt-6 ${
                    loading || (activeTab === "register" && !agreedToTerms)
                      ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                      : "bg-gradient-to-r from-teal-500 to-cyan-500 text-white hover:shadow-lg hover:shadow-teal-500/30 active:scale-95"
                  }`}
                  style={{borderRadius: '20px'}}
                >
                  {loading ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <span>{activeTab === "login" ? "Đăng nhập" : "Tạo tài khoản"}</span>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-300/50" />
                </div>
                <div className="relative flex justify-center">
                  <span className="px-2 bg-white text-xs text-slate-600">
                    hoặc tiếp tục với
                  </span>
                </div>
              </div>

              {/* Google Button */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading || (activeTab === "register" && !agreedToTerms)}
                className="w-full py-3 px-4 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:border-slate-400"
                style={{borderRadius: '20px'}}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Google</span>
              </button>

              {/* Footer */}
              <p className="text-center text-xs text-slate-600 ">
                {activeTab === "login" ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
                <button
                  type="button"
                  onClick={() => handleTabChange(activeTab === "login" ? "register" : "login")}
                  className="text-teal-600 hover:text-teal-700 font-medium transition-colors mt-4"
                >
                  {activeTab === "login" ? "Đăng ký ngay" : "Đăng nhập"}
                </button>
              </p>
            </div>

            {/* Mobile Brand */}
            <div className="lg:hidden text-center mt-8">
              <div className="inline-flex items-center space-x-2 mb-4">
                <img src={Logo} alt="PK MedLab Logo" style={{width: '50px', height: '50px'}} />
                <h1 className="text-2xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                  PK MedLab
                </h1>
              </div>
              <p className="text-slate-600 text-xs">Trợ lý an toàn dược phẩm cá nhân</p>
            </div>
          </div>
        </div>
      </div>

      {/* Terms Modal */}
      {showTermsModal && (
        <div 
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowTermsModal(false)}
        >
          <div 
            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6 sm:p-8 animate-in fade-in scale-95 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Điều khoản sử dụng</h2>
              <button
                onClick={() => setShowTermsModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors text-slate-500"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4 text-slate-700 text-sm">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">1. Giới thiệu</h3>
                <p>Chào mừng bạn đến với PK MedLab. Bằng việc sử dụng dịch vụ của chúng tôi, bạn đồng ý với các điều khoản sau.</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">2. Sử dụng dịch vụ</h3>
                <p>PK MedLab cung cấp thông tin thuốc phục vụ mục đích học tập và tham khảo. Thông tin này không thay thế cho tư vấn y tế chuyên nghiệp.</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">3. Trách nhiệm người dùng</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Cung cấp thông tin chính xác khi đăng ký</li>
                  <li>Bảo mật thông tin tài khoản</li>
                  <li>Không sử dụng dịch vụ cho mục đích bất hợp pháp</li>
                </ul>
              </div>
            </div>

            <button
              onClick={() => {
                setShowTermsModal(false);
                setAgreedToTerms(true);
              }}
              className="mt-6 w-full py-3 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold hover:shadow-lg transition-all"
            >
              Tôi đã hiểu và đồng ý
            </button>
          </div>
        </div>
      )}

      {/* Privacy Modal */}
      {showPrivacyModal && (
        <div 
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowPrivacyModal(false)}
        >
          <div 
            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6 sm:p-8 animate-in fade-in scale-95 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Chính sách bảo mật</h2>
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors text-slate-500"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-4 text-slate-700 text-sm">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">1. Thu thập thông tin</h3>
                <p>Chúng tôi thu thập email, mật khẩu và thông tin profile khi bạn đăng ký.</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">2. Bảo mật thông tin</h3>
                <p>Chúng tôi sử dụng Firebase Authentication và Firestore để bảo vệ dữ liệu. Mật khẩu được mã hóa và không ai có thể đọc được.</p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">3. Chia sẻ thông tin</h3>
                <p>Thông tin của bạn sẽ không được chia sẻ với bên thứ ba mà không có sự đồng ý của bạn.</p>
              </div>
            </div>

            <button
              onClick={() => {
                setShowPrivacyModal(false);
                setAgreedToTerms(true);
              }}
              className="mt-6 w-full py-3 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold hover:shadow-lg transition-all"
            >
              Tôi đã hiểu và đồng ý
            </button>
          </div>
        </div>
      )}
    </div>
  );
}