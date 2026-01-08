interface HeaderProps {
  userName?: string | null;
  userRole?: string;
  onLoginClick?: () => void;
}

export function Header({ userName, userRole, onLoginClick }: HeaderProps) {
  const isLoggedIn = Boolean(userName?.trim());

  return (
    <header className="fixed top-0 left-[280px] right-0 h-[72px] bg-white border-b border-gray-200 z-10">
      <div className="h-full flex items-center justify-between px-10">
        <h2 className="text-[20px] font-semibold text-slate-900">
          Tra cứu thông tin thuốc
        </h2>

        <div className="flex items-center gap-6">
          {/* Notification */}
          <button
            className="w-12 h-12 flex items-center justify-center hover:bg-slate-200 transition-colors"
            style={{ borderRadius: "100px" }}
          >
            <span className="text-[24px]">🔔</span>
          </button>

          {/* User / Login */}
          {isLoggedIn ? (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <span className="text-[14px] font-bold text-green-700">
                  {userName?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[14px] font-semibold text-slate-900">
                  {userName}
                </span>
                {userRole && (
                  <span className="text-[12px] text-slate-500">{userRole}</span>
                )}
              </div>
            </div>
          ) : (
            <button
              onClick={onLoginClick}
              className="px-4 py-2 rounded-lg bg-green-600 text-white text-[14px] font-semibold hover:bg-green-700 transition"
            >
              Đăng nhập / Đăng kí
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
