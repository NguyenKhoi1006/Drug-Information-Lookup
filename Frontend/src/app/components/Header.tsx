import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { ROUTES } from "../router/routes";
import { Mail, Settings2, UserPen, MessageCircleQuestion, LogOut } from "lucide-react";

interface HeaderProps {
  userName?: string | null;
  userRole?: string;
  userAvatar?: string;
  onLoginClick?: () => void;
}

export function Header({ userName, userRole, userAvatar, onLoginClick }: HeaderProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { logout, currentUser } = useAuth();

  // Đóng dropdown khi click bên ngoài
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      setShowDropdown(false);
      navigate(ROUTES.AUTHPAGE);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
     <header className="bg-white border-b border-[#E5E7EB] ml-[260px]">
      <div className="h-[94px] px-10 flex items-center justify-between">
        {/* Page title */}
        <h2 className="text-[20px] font-semibold text-[#0F172A]">
          TRA CỨU THÔNG TIN THUỐC
        </h2>

        <div className="flex items-center gap-3">


          {/* User / Login */}
          
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 hover:bg-slate-30 rounded-lg px-3 py-2 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center overflow-hidden border-2 border-teal-200">
                  {userAvatar ? (
                    <img 
                      src={userAvatar} 
                      alt={userName || "User"} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[15px] font-bold text-teal-700">
                      {userName?.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[15px] font-semibold text-slate-900">
                    {userName}
                  </span>
                  {userRole && (
                    <span className="text-[12px] text-slate-500 w-[100px]">{userRole}</span>
                  )}
                </div>
                {/* Chevron icon */}
                <svg
                  className={`w-4 h-4 text-slate-400 transition-transform ${
                    showDropdown ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {showDropdown && (
                <div className="absolute right-0 mt-2 w-70 bg-white rounded-lg shadow-lg border border-gray-200 py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                  {/* User Info Section */}
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-xl font-semibold text-slate-900">
                      {userName}
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                      {currentUser?.email}
                    </p>
                    
                  </div>
                  

                  {/* Menu Items */}
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        // Navigate to profile page
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                    >
                      <span className="text-lg"><UserPen/></span>
                      <span>Thông tin cá nhân</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        // Navigate to settings
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                    >
                      <span className="text-lg"><Settings2 /></span>
                      <span>Cài đặt</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowDropdown(false);
                        // Navigate to help
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                    >
                      <span className="text-lg"><MessageCircleQuestion /></span>
                      <span>Trợ giúp</span>
                    </button>
                  </div>

                  {/* Logout Section */}
                  <div className="border-t border-gray-100 py-1">
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                    >
                      <span className="text-lg"><LogOut /></span>
                      <span className="font-medium">Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          {/* Notification */}
          <button
            className="relative w-12 h-12 flex items-center justify-center hover:bg-slate-100 transition-colors"
            style={{ borderRadius: "100px" }}
          >
            <span className="text-[24px]"><Mail/></span>
          </button>
        </div>
      </div>
    </header>
  );
}