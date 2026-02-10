import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { ROUTES } from "../router/routes";
import { useHealthWarnings } from "../hooks/usehealthwarnings";
import { getWarningColor } from "../utils/Healthscoreutils";
import { Mail, Settings2, UserPen, MessageCircleQuestion, LogOut, X, Bell, AlertTriangle, CheckCircle } from "lucide-react";

interface HeaderProps {
  userName?: string | null;
  userRole?: string;
  userAvatar?: string;
  onLoginClick?: () => void;
}

const pageTitles: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Tổng Quan',
    description: 'Chào mừng bạn đến với PK MedLab - Hệ thống tra cứu thông tin thuốc toàn diện',
  },
  '/search': {
    title: 'Tìm kiếm thuốc',
    description: 'Dữ liệu phục vụ học tập – không dùng cho chẩn đoán y khoa',
  },
  '/catalog': {
    title: 'Danh mục thuốc',
    description: 'Khám phá danh mục đầy đủ các loại thuốc được phân loại',
  },
  '/medicine-effects': {
    title: 'Tra cứu thông tin tác dụng thuốc',
    description: 'Xem tác dụng của thuốc lên các cơ quan cơ thể',
  },
  '/interact': {
    title: 'Tra cứu thông tin tương tác thuốc',
    description: 'Tìm hiểu về các tương tác thuốc quan trọng',
  },
  '/warnings': {
    title: 'Lưu ý an toàn',
    description: 'Những điều quan trọng cần biết để sử dụng thuốc an toàn và hiệu quả',
  },
};

export function Header({ userName, userRole, userAvatar, onLoginClick }: HeaderProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { logout, currentUser } = useAuth();
  const { warnings, unreadCount, loading, markAsRead, markAllAsRead } = useHealthWarnings();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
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

  const handleNotificationClick = async (warningId: string) => {
    await markAsRead(warningId);
  };

  const location = useLocation();
  const currentPage = pageTitles[location.pathname] || { title: '', description: '' };

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="px-6 sm:px-8 lg:px-10 py-2 sm:py-7 lg:py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 sm:gap-8">
        
        {/* Left - Title and Description */}
        <div className="flex-1 min-w-0 ml-10">
          <h3 className="text-xl sm:text-2xl lg:text-2xl font-semibold text-slate-900 mt-1">
            {currentPage.title}
          </h3>
          <p className="text-sm sm:text-base text-slate-500 mt-1 sm:mt-2 mb-2">
            {currentPage.description}
          </p>
        </div>

        {/* Right - User Menu & Notification */}
        <div className="flex items-center gap-4 flex-shrink-0">

          {/* User Menu */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center gap-3 hover:bg-slate-50 rounded-lg px-3 py-2 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center overflow-hidden border-2 border-teal-200 flex-shrink-0">
                {userAvatar ? (
                  <img 
                    src={userAvatar} 
                    alt={userName || "User"} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-base font-bold text-teal-700">
                    {userName?.charAt(0).toUpperCase() || 'U'}
                  </span>
                )}
              </div>
              
              <div className="flex flex-col text-left min-w-0">
                <span className="text-base font-semibold text-slate-900 truncate">
                  {userName}
                </span>
                {userRole && (
                  <span className="text-sm text-slate-500 truncate">{userRole}</span>
                )}
              </div>

              <svg
                className={`w-4 h-4 text-slate-400 transition-transform flex-shrink-0 ${
                  showDropdown ? 'rotate-180' : ''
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
              <div className="fixed inset-0 z-40 md:absolute md:inset-auto md:right-0 md:mt-2 md:w-72 bg-white md:rounded-lg shadow-lg md:border border-gray-200 md:py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                
                <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-gray-100">
                  <p className="text-lg font-semibold text-slate-900 ml-10">Menu</p>
                  <button
                    onClick={() => setShowDropdown(false)}
                    className="p-1 hover:bg-gray-100 rounded transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>

                <div className="px-4 py-3 md:py-3 border-b border-gray-100">
                  <p className="text-base md:text-lg font-semibold text-slate-900 truncate">
                    {userName}
                  </p>
                  <p className="text-sm text-slate-500 mt-1 truncate">
                    {currentUser?.email}
                  </p>
                </div>

                <div className="py-1 md:py-1 max-h-[calc(100vh-200px)] overflow-y-auto md:overflow-visible">
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      navigate(ROUTES.MED_PROFILE);
                    }}
                    className="w-full px-4 py-3 md:py-2 text-left text-base md:text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                  >
                    <UserPen className="w-5 h-5 md:w-4 md:h-4 flex-shrink-0" />
                    <span>Thông tin cá nhân</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowDropdown(false);
                    }}
                    className="w-full px-4 py-3 md:py-2 text-left text-base md:text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                  >
                    <MessageCircleQuestion className="w-5 h-5 md:w-4 md:h-4 flex-shrink-0" />
                    <span>Trợ giúp</span>
                  </button>
                </div>

                <div className="border-t border-gray-100 py-1 md:py-1">
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-3 md:py-2 text-left text-base md:text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                  >
                    <LogOut className="w-5 h-5 md:w-4 md:h-4 flex-shrink-0" />
                    <span className="font-medium">Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}

            {showDropdown && (
              <div
                className="fixed inset-0 md:hidden z-30"
                onClick={() => setShowDropdown(false)}
              />
            )}
          </div>
        </div>

        {/* Notification Button */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative w-10 h-10 flex items-center justify-center hover:bg-slate-100 transition-colors flex-shrink-0"
              style={{borderRadius: '20px'}}
            >
              <Bell className="w-5 h-5 text-slate-600" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="fixed inset-0 z-40 md:absolute md:inset-auto md:right-0 md:mt-4 md:w-96 bg-white md:rounded-lg shadow-xl md:border border-gray-200 animate-in fade-in slide-in-from-top-2 duration-200">
                
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 mt-2">
                  <div className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-slate-600" />
                    <h3 className="text-lg font-semibold text-slate-900">
                      Cảnh báo sinh hoạt
                    </h3>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                        {unreadCount} mới
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="p-1 hover:bg-gray-100 rounded transition-colors md:hidden"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>

                {/* Mark all as read button */}
                {unreadCount > 0 && (
                  <div className="px-4 py-2 border-b border-gray-100">
                    <button
                      onClick={markAllAsRead}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Đánh dấu tất cả đã đọc
                    </button>
                  </div>
                )}

                {/* Notifications List */}
                <div className="max-h-[calc(100vh-200px)] md:max-h-96 overflow-y-auto">
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  ) : warnings.length === 0 ? (
                    <div className="text-center py-8 px-4">
                      <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                      <p className="text-slate-600 font-medium mb-1">Không có cảnh báo</p>
                      
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {warnings.map((warning) => {
                        const colors = getWarningColor(warning.level);
                        return (
                          <button
                            key={warning.id}
                            onClick={() => handleNotificationClick(warning.id)}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                              !warning.read ? 'bg-blue-50' : ''
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`w-10 h-10 rounded-lg ${colors.bg} border ${colors.border} flex items-center justify-center flex-shrink-0`}>
                                <AlertTriangle className={`w-5 h-5 ${colors.icon}`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                  <p className="font-semibold text-slate-900 text-sm">
                                    {warning.title}
                                  </p>
                                  {!warning.read && (
                                    <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1"></span>
                                  )}
                                </div>
                                <p className="text-sm text-slate-600 mb-2">
                                  {warning.message}
                                </p>
                                {warning.affectsMedication && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs font-medium">
                                    <AlertTriangle className="w-3 h-3" />
                                    Ảnh hưởng đến thuốc
                                  </span>
                                )}
                                <p className="text-xs text-slate-400 mt-2">
                                  {new Date(warning.timestamp).toLocaleString('vi-VN')}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Footer */}
                {warnings.length > 0 && (
                  <div className="px-4 py-3 border-t border-gray-100">
                    <button
                      onClick={() => {
                        setShowNotifications(false);
                        navigate(ROUTES.MED_PROFILE);
                      }}
                      className="w-full text-center text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Xem tất cả trong hồ sơ →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Mobile Overlay */}
            {showNotifications && (
              <div
                className="fixed inset-0 md:hidden z-30"
                onClick={() => setShowNotifications(false)}
              />
            )}
          </div>
      </div>
    </header>
  );
}