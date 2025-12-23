interface SafetyWarning {
  id: string;
  title: string;
  icon: string;
  description: string;
  keyPoints: string[];
}

interface SafetyPageProps {
  onWarningSelect: (warningId: string) => void;
}

export function SafetyPage({ onWarningSelect }: SafetyPageProps) {
  const warnings: SafetyWarning[] = [
    {
      id: 'combination',
      title: 'Không tự ý phối hợp thuốc',
      icon: '⚠️',
      description: 'Tương tác giữa các loại thuốc có thể gây nguy hiểm',
      keyPoints: [
        'Luôn hỏi bác sĩ/dược sĩ trước khi dùng nhiều thuốc',
        'Ghi chép đầy đủ danh sách thuốc đang sử dụng',
        'Cảnh giác với thực phẩm chức năng và thuốc',
      ],
    },
    {
      id: 'pregnancy',
      title: 'Phụ nữ mang thai',
      icon: '🤰',
      description: 'Nhiều loại thuốc có thể ảnh hưởng đến thai nhi',
      keyPoints: [
        'Tránh tự ý dùng thuốc khi mang thai',
        'Thông báo cho bác sĩ nếu đang mang thai hoặc cho con bú',
        'Chỉ dùng thuốc khi lợi ích vượt trội rủi ro',
      ],
    },
    {
      id: 'elderly',
      title: 'Người cao tuổi',
      icon: '👴',
      description: 'Cần điều chỉnh liều lượng và theo dõi chặt chẽ',
      keyPoints: [
        'Chức năng gan, thận giảm → cần giảm liều',
        'Dễ bị tác dụng phụ hơn người trẻ',
        'Theo dõi sát tương tác thuốc',
      ],
    },
    {
      id: 'storage',
      title: 'Bảo quản thuốc',
      icon: '🧊',
      description: 'Bảo quản không đúng cách làm giảm hiệu quả thuốc',
      keyPoints: [
        'Tránh ánh sáng, nhiệt độ cao, độ ẩm',
        'Để xa tầm tay trẻ em',
        'Kiểm tra hạn sử dụng thường xuyên',
      ],
    },
  ];

  return (
    <div>
      <div className="mb-6 p-6 bg-orange-50 w-3xl rounded-2xl border border-orange-200">
        <div className="flex items-start gap-3">
          <span className="text-[32px]">⚠️</span>
          <div>
            <h3 className="font-semibold text-orange-900 mb-2">
              Lưu ý an toàn khi sử dụng thuốc
            </h3>
            <p className="text-[14px] text-orange-800">
              Sử dụng thuốc không đúng cách có thể gây nguy hiểm cho sức khỏe. <br/>
              Vui lòng đọc kỹ các cảnh báo dưới đây.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-10 w-10xl">
        {warnings.map((warning) => (
          <button
            key={warning.id}
            onClick={() => onWarningSelect(warning.id)}
            style={{borderRadius: '20px'}}
            className="min-h-[140px] bg-amber-50 p-6 flex flex-col items-start hover:bg-amber-100 hover:shadow-md transition-all text-left group border border-amber-200"
          >
            <div className="flex items-start gap-3 mb-3 w-full">
              <span className="text-[28px]">{warning.icon}</span>
              <h3 className="font-semibold text-slate-900 group-hover:text-amber-700 transition-colors flex-1">
                {warning.title}
              </h3>
            </div>
            <p className="text-[13px] text-slate-700 font-medium mb-3">
              {warning.description}
            </p>
            <ul className="space-y-1 mb-3">
              {warning.keyPoints.map((point, index) => (
                <li key={index} className="text-[12px] text-slate-600 flex items-start">
                  <span className="mr-2 text-amber-600">•</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <span className="text-[12px] text-amber-700 font-medium mt-auto">
              Xem chi tiết →
            </span>
          </button>
        ))}
      </div>

      {/* Emergency Contact */}
      <div className="mt-10 grid grid-cols-3 gap-5 w-10xl">
        <div className="p-6 bg-red-50 rounded-2xl border border-red-200">
          <h3 className="font-semibold text-red-900 mb-3">
            🚨 Trường hợp khẩn cấp
          </h3>
          <p className="text-[14px] text-red-800 mb-3">
            Nếu nghi ngờ ngộ độc hoặc phản ứng nghiêm trọng, gọi ngay:
          </p>
          <div className="space-y-2">
            <p className="text-[16px] font-bold text-red-900">
              📞 115 - Cấp cứu
            </p>
            <p className="text-[16px] font-bold text-red-900">
              📞 114 - Trung tâm chống độc
            </p>
          </div>
        </div>

        <div className="p-6 bg-blue-50 rounded-2xl border border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-3">
            📞 Liên hệ tư vấn
          </h3>
          <p className="text-[14px] text-blue-800 mb-3">
            Cần tư vấn về sử dụng thuốc? Liên hệ:
          </p>
          <div className="space-y-2">
            <p className="text-[14px] text-blue-900">
              <strong>Hotline:</strong> 1900-xxxx
            </p>
            <p className="text-[14px] text-blue-900">
              <strong>Email:</strong> support@pkmedlab.vn
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
