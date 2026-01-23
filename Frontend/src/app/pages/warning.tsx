import React, { useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Clock,
  Info,
  CheckCircle2,
  XCircle,
  Droplets,
  Sun,
  Moon,
  Refrigerator,
  Phone,
  Shield,
  Stethoscope,
} from 'lucide-react';

export default function SafetyPage() {
  const storageGuidelines = [
    {
      icon: Sun,
      title: 'Nhiệt độ phòng (15-25°C)',
      examples: ['Viên nén thông thường', 'Viên nang', 'Siro đã mở'],
      notes: 'Nơi khô ráo, thoáng mát, tránh ánh sáng trực tiếp',
    },
    {
      icon: Refrigerator,
      title: 'Tủ lạnh (2-8°C)',
      examples: ['Insulin', 'Vaccine', 'Một số kháng sinh hỗn dịch'],
      notes: 'Không để cạnh ngăn đá, không để đông đá',
    },
    {
      icon: Moon,
      title: 'Tránh ánh sáng',
      examples: ['Nitroglycerine', 'Vitamin', 'Một số thuốc nhỏ mắt'],
      notes: 'Để trong lọ/hộp kín màu nâu hoặc hộp carton',
    },
    {
      icon: Droplets,
      title: 'Tránh ẩm',
      examples: ['Viên sủi', 'Thuốc đặt âm đạo', 'Thuốc ngậm dưới lưỡi'],
      notes: 'Không bảo quản trong phòng tắm',
    },
  ];

  const emergencySigns = [
    {
      icon: AlertTriangle,
      level: 'Khẩn cấp - Gọi 115 ngay',
      color: 'red',
      signs: [
        'Khó thở, tím tái, sưng môi/lưỡi/họng',
        'Đau ngực dữ dội, lan ra vai/hàm',
        'Co giật, mất ý thức',
        'Chảy máu không cầm được',
        'Phản ứng dị ứng nặng (phù Quincke)',
      ],
    },
    {
      icon: AlertCircle,
      level: 'Cần gặp bác sĩ trong 24h',
      color: 'orange',
      signs: [
        'Phát ban lan rộng, ngứa nhiều',
        'Buồn nôn/nôn kéo dài, không ăn uống được',
        'Tiêu chảy nước >6 lần/ngày',
        'Chóng mặt, ngất, tim đập nhanh bất thường',
        'Vàng da, vàng mắt, nước tiểu sẫm màu',
      ],
    },
    {
      icon: Info,
      level: 'Tư vấn dược sĩ',
      color: 'blue',
      signs: [
        'Tác dụng phụ nhẹ, chưa biết có cần ngừng thuốc',
        'Muốn thay đổi giờ uống thuốc',
        'Quên uống thuốc, không biết xử lý',
        'Cần tư vấn bảo quản, sử dụng thuốc',
      ],
    },
  ];


  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Disclaimer */}
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl shadow-lg p-6 md:p-8 border-l-4 border-amber-500">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-amber-100 rounded-xl">
              <AlertCircle className="w-6 h-6 text-amber-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-amber-900 mb-3">Lưu Ý Quan Trọng</h3>
              <div className="space-y-2 text-amber-800">
                <p className="flex items-start gap-2">
                  <Info className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span>Thông tin trong trang này chỉ mang tính chất <strong>giáo dục và tham khảo</strong> cho sinh viên dược và người học.</span>
                </p>
                <p className="flex items-start gap-2">
                  <XCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span><strong>KHÔNG</strong> sử dụng để tự chẩn đoán hoặc tự điều trị bệnh mà chưa có chỉ định của bác sĩ.</span>
                </p>
                <p className="flex items-start gap-2">
                  <Stethoscope className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span>Khi có bất kỳ vấn đề sức khỏe nào, hãy <strong>luôn tham khảo ý kiến</strong> của bác sĩ hoặc dược sĩ có chứng chỉ hành nghề.</span>
                </p>
                <p className="flex items-start gap-2">
                  <Phone className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span>Trong trường hợp khẩn cấp, gọi ngay <strong>115</strong> hoặc đến cơ sở y tế gần nhất.</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* General Safety Tips */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl shadow-lg p-6 border-2 border-green-200">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              </div>
              <h3 className="font-bold text-gray-800">Trước khi dùng thuốc</h3>
            </div>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-green-600 font-bold">✓</span>
                <span>Đọc kỹ tờ hướng dẫn sử dụng</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-green-600 font-bold">✓</span>
                <span>Kiểm tra hạn sử dụng và bao bì</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-green-600 font-bold">✓</span>
                <span>Thông báo dược sĩ/bác sĩ về thuốc đang dùng</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-green-600 font-bold">✓</span>
                <span>Hỏi rõ cách dùng, liều lượng, thời gian</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-green-600 font-bold">✓</span>
                <span>Báo tiền sử dị ứng thuốc (nếu có)</span>
              </li>
            </ul>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl shadow-lg p-6 border-2 border-blue-200">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="font-bold text-gray-800">Trong khi điều trị</h3>
            </div>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-blue-600 font-bold">✓</span>
                <span>Uống đúng giờ, đủ liều theo chỉ định</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-blue-600 font-bold">✓</span>
                <span>Không tự ý tăng/giảm liều hoặc ngừng thuốc</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-blue-600 font-bold">✓</span>
                <span>Ghi nhật ký dùng thuốc và tác dụng</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-blue-600 font-bold">✓</span>
                <span>Tránh rượu bia khi dùng thuốc</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-blue-600 font-bold">✓</span>
                <span>Báo ngay nếu có triệu chứng bất thường</span>
              </li>
            </ul>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl shadow-lg p-6 border-2 border-purple-200">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Shield className="w-5 h-5 text-purple-600" />
              </div>
              <h3 className="font-bold text-gray-800">An toàn chung</h3>
            </div>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-purple-600 font-bold">✓</span>
                <span>Bảo quản nơi khô ráo, tránh ánh sáng</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-purple-600 font-bold">✓</span>
                <span>Để xa tầm với trẻ em và vật nuôi</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-purple-600 font-bold">✓</span>
                <span>Không dùng thuốc hết hạn hoặc đổi màu</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-purple-600 font-bold">✓</span>
                <span>Vứt thuốc thừa đúng quy định</span>
              </li>
              <li className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-purple-600 font-bold">✓</span>
                <span>Không chia sẻ thuốc kê đơn với người khác</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Storage Guidelines */}
        <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Refrigerator className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Bảo Quản Thuốc Đúng Cách</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {storageGuidelines.map((guide, idx) => {
              const Icon = guide.icon;
              return (
                <div key={idx} className="border-2 border-blue-200 rounded-xl p-4 bg-blue-50">
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className="w-5 h-5 text-blue-600" />
                    <h4 className="font-bold text-gray-800 text-sm">{guide.title}</h4>
                  </div>
                  <div className="space-y-2 mb-3">
                    {guide.examples.map((ex, i) => (
                      <div key={i} className="text-sm text-gray-600 flex items-start gap-1">
                        <span className="text-blue-600">•</span>
                        <span>{ex}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-blue-200">
                    <p className="text-sm text-blue-700 italic">{guide.notes}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Emergency Signs */}
        <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-red-100 rounded-lg">
              <Phone className="w-6 h-6 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Khi Nào Cần Đến Bác Sĩ?</h2>
          </div>

          <div className="space-y-4">
            {emergencySigns.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className={`border-2 border-${item.color}-200 rounded-xl p-5 bg-${item.color}-50`}>
                  <div className="flex items-center gap-3 mb-4">
                    <Icon className={`w-6 h-6 text-${item.color}-600`} />
                    <h3 className={`text-lg font-bold text-${item.color}-900`}>{item.level}</h3>
                  </div>
                  <div className="grid md:grid-cols-2 gap-2">
                    {item.signs.map((sign, i) => (
                      <div key={i} className="flex items-start gap-2 p-2 bg-white rounded-lg border border-gray-200">
                        <CheckCircle2 className={`w-4 h-4 text-${item.color}-600 mt-0.5 flex-shrink-0`} />
                        <span className="text-[15px] text-gray-700">{sign}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>



        
      </div>
    </div>
  );
}