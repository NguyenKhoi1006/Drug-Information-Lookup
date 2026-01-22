import { useNavigate } from 'react-router-dom';
import { useRealtimeDrugs } from '../hooks/useRealtimeDrugs';
import { ROUTES } from '../router/routes';

interface OverviewSectionProps {
  medicationCount: number;
  onNavigate: (section: string) => void;
}

export function OverviewSection({ medicationCount, onNavigate }: OverviewSectionProps) {
  const navigate = useNavigate();
  const { drugs } = useRealtimeDrugs();
  const drugDatabaseCount = drugs.length;

  return (
    <div className="max-w-8xl">
      {/* Welcome Card */}
      <div className="mb-8 p-8 bg-gradient-to-br from-[#E0FDFA] to-[#CCFBF1] rounded-3xl border border-[#99F6E4]">
        <div className="flex items-start gap-6">
          <div className="text-6xl">👨‍⚕️</div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-[#0F766E] mb-3">
              Chào mừng bạn đến với PK MedLab
            </h2>
            <p className="text-[#0F766E] mb-4 leading-relaxed">
              Hệ thống tra cứu thông tin thuốc dành cho sinh viên dược và các bạn yêu thích y dược học. <br></br>
              Dữ liệu được tổng hợp từ các nguồn đáng tin cậy, phục vụ mục đích học tập và tham khảo.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => navigate(ROUTES.SEARCH)}
                className="px-6 py-2.5 bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold transition-colors"
                style={{borderRadius: '20px'}}
              >
                Bắt đầu tra cứu
              </button>
              <button
                onClick={() => navigate(ROUTES.WARNING)}
                className="px-6 py-2.5 bg-white hover:bg-gray-50 text-[#0F766E] border border-[#99F6E4] font-semibold transition-colors"
                style={{borderRadius: '20px'}}
              >
                Xem lưu ý an toàn
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {/* Medication Count */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 bg-[#FEF3C7] rounded-xl flex items-center justify-center text-2xl">
              💊
            </div>
            <div className="text-3xl font-bold text-[#F97316]">
              {medicationCount}
            </div>
          </div>
          <h3 className="font-semibold text-[#0F172A] mb-1">
            Thuốc đang sử dụng
          </h3>
          <p className="text-sm text-[#64748B]">
            Số lượng thuốc trong danh sách của bạn
          </p>
          {medicationCount > 0 && (
            <button
              onClick={() => onNavigate('medications')}
              className="mt-4 text-sm text-[#14B8A6] hover:text-[#0F766E] font-semibold"
            >
              Xem danh sách →
            </button>
          )}
        </div>

        {/* Drug Database */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 bg-[#DBEAFE] rounded-xl flex items-center justify-center text-2xl">
              📚
            </div>
            <div className="text-3xl font-bold text-[#3B82F6]">
              {drugDatabaseCount}
            </div>
          </div>
          <h3 className="font-semibold text-[#0F172A] mb-1">
            Thuốc trong cơ sở dữ liệu
          </h3>
          <p className="text-sm text-[#64748B]">
            Thông tin chi tiết về các loại thuốc phổ biến
          </p>
          <button
            onClick={() => navigate(ROUTES.SEARCH)}
            className="mt-4 text-sm text-[#14B8A6] hover:text-[#0F766E] font-semibold"
          >
            Tra cứu ngay →
          </button>
        </div>

        {/* Safety Notes */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 bg-[#FEE2E2] rounded-xl flex items-center justify-center text-2xl">
              ⚠️
            </div>
            <div className="text-3xl font-bold text-[#DC2626]">
              10
            </div>
          </div>
          <h3 className="font-semibold text-[#0F172A] mb-1">
            Lưu ý an toàn
          </h3>
          <p className="text-sm text-[#64748B]">
            Những điều cần biết khi sử dụng thuốc
          </p>
          <button
            onClick={() => navigate(ROUTES.WARNING)}
            className="mt-4 text-sm text-[#14B8A6] hover:text-[#0F766E] font-semibold"
          >
            Tìm hiểu thêm →
          </button>
        </div>
      </div>

      {/* Quick Access Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Drug Lookup Feature */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex items-start gap-4 mb-4">
            <div className="text-4xl">🔍</div>
            <div>
              <h3 className="font-bold text-[#0F172A] mb-2">
                Tra cứu thông tin thuốc
              </h3>
              <p className="text-sm text-[#64748B] mb-4">
                Tìm kiếm thông tin chi tiết về thuốc bao gồm liều dùng, tác dụng phụ, 
                chống chỉ định, và tương tác thuốc.
              </p>
            </div>
          </div>
          <ul className="space-y-2 mb-4">
            <li className="flex items-start gap-2 text-sm text-[#64748B]">
              <span className="text-[#16A34A] mt-0.5">✓</span>
              <span>Tìm kiếm theo tên thuốc hoặc triệu chứng</span>
            </li>
            <li className="flex items-start gap-2 text-sm text-[#64748B]">
              <span className="text-[#16A34A] mt-0.5">✓</span>
              <span>Lọc theo độ tuổi phù hợp</span>
            </li>
            <li className="flex items-start gap-2 text-sm text-[#64748B]">
              <span className="text-[#16A34A] mt-0.5">✓</span>
              <span>Xem thông tin chi tiết và cảnh báo</span>
            </li>
          </ul>
        </div>

        {/* Medication Tracker */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex items-start gap-4 mb-4">
            <div className="text-4xl">📝</div>
            <div>
              <h3 className="font-bold text-[#0F172A] mb-2">
                Quản lý thuốc đang dùng
              </h3>
              <p className="text-sm text-[#64748B] mb-4">
                Theo dõi danh sách các loại thuốc bạn đang sử dụng và kiểm tra 
                tương tác thuốc nguy hiểm.
              </p>
            </div>
          </div>
          <ul className="space-y-2 mb-4">
            <li className="flex items-start gap-2 text-sm text-[#64748B]">
              <span className="text-[#16A34A] mt-0.5">✓</span>
              <span>Lưu danh sách thuốc đang dùng</span>
            </li>
            <li className="flex items-start gap-2 text-sm text-[#64748B]">
              <span className="text-[#16A34A] mt-0.5">✓</span>
              <span>Cảnh báo về mức độ an toàn</span>
            </li>
            <li className="flex items-start gap-2 text-sm text-[#64748B]">
              <span className="text-[#16A34A] mt-0.5">✓</span>
              <span>Dễ dàng quản lý và cập nhật</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="mt-8 p-6 bg-yellow-50 border border-yellow-200 rounded-2xl">
        <div className="flex items-start gap-4">
          <div className="text-3xl">⚠️</div>
          <div>
            <h3 className="font-bold text-yellow-900 mb-2">
              Lưu ý quan trọng
            </h3>
            <p className="text-sm text-yellow-800">
              Thông tin trên hệ thống này chỉ mang tính chất tham khảo cho mục đích học tập. 
              Không tự ý điều trị. Luôn tham khảo ý kiến bác sĩ hoặc dược sĩ trước khi sử dụng 
              bất kỳ loại thuốc nào.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}