import { useState } from 'react';
import { X, User, Calendar, Heart, AlertCircle, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../router/routes';

interface AddRecordModalProps {
  isOpen: boolean;
  onSubmit: (data: any) => void;
}

export function AddMedicalRecordModal({ isOpen, onSubmit }: AddRecordModalProps) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    dateOfBirth: '',
    gender: '',
    bloodType: '',
    diagnosis: '',
    medications: '',
    notes: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = () => {
    if (formData.fullName.trim()) {
      onSubmit(formData);
      setFormData({
        fullName: '',
        dateOfBirth: '',
        gender: '',
        bloodType: '',
        diagnosis: '',
        medications: '',
        notes: ''
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[95vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-50 to-emerald-50 px-8 py-6 flex items-start justify-between border-b border-teal-100">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2 mb-1">
              <User className="w-6 h-6 text-teal-600" />
              Hồ sơ bệnh án cá nhân
            </h2>
            <p className="text-sm text-slate-600">Quản lý thông tin y tế cá nhân của bạn</p>
          </div>
          <button
            onClick={() => navigate(ROUTES.OVERVIEW)}
            className="p-2 hover:bg-white/50 transition-colors text-slate-600"
            style={{borderRadius: '15px'}}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-8">
            {/* Section 1: Thông tin chung */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-1 h-6 bg-teal-600 rounded-full"></div>
                <h3 className="text-lg font-bold text-slate-900">Thông tin chung</h3>
              </div>

              <div className="space-y-4">
                {/* Họ và Tên */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">Họ và tên *</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Nhập họ và tên"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                  />
                </div>

                {/* Ngày sinh & Giới tính */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 mb-2">Ngày sinh</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                      <input
                        type="date"
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleChange}
                        className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 mb-2">Giới tính</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm appearance-none bg-white cursor-pointer transition-all"
                    >
                      <option value="">Chọn giới tính</option>
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                      <option value="other">Khác</option>
                    </select>
                  </div>
                </div>

                {/* Nhóm máu */}
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">Nhóm máu</label>
                  <select
                    name="bloodType"
                    value={formData.bloodType}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm appearance-none bg-white cursor-pointer transition-all"
                    style={{borderRadius: '15px'}}
                  >
                    <option value="">Chọn nhóm máu</option>
                    <option value="O">O</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="AB">AB</option>
                    <option value="other">Khác</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Bệnh nền */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-1 h-6 bg-teal-600 rounded-full"></div>
                <h3 className="text-lg font-bold text-slate-900">Thông tin chi tiết</h3>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <label className="text-sm font-semibold text-slate-900">Bệnh nền</label>
              </div>
              <textarea
                name="diagnosis"
                value={formData.diagnosis}
                onChange={handleChange}
                placeholder="Ví dụ: Tiểu đường, Cao huyết áp"
                rows={3}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none transition-all"
              />
            </div>

            {/* Section 3: Dị ứng thuốc */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <label className="text-sm font-semibold text-slate-900">Thuốc đang sử dụng</label>
              </div>
              <textarea
                name="medications"
                value={formData.medications}
                onChange={handleChange}
                placeholder="Ví dụ: Penicillin, Aspirin"
                rows={3}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none transition-all"
              />
            </div>

            {/* Section 4: Ghi chú */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-4 h-4 text-blue-600" />
                <label className="text-sm font-semibold text-slate-900">Ghi chú thêm</label>
              </div>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Thông tin bổ sung về sức khỏe"
                rows={3}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm resize-none transition-all"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-8 py-4 flex items-center justify-end gap-3">
          <button
            onClick={() => navigate(ROUTES.OVERVIEW)}
            className="px-6 py-2.5 text-slate-700 hover:bg-slate-200 font-medium transition-colors"
            style={{borderRadius: '15px'}}
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-medium transition-colors shadow-lg hover:shadow-xl"
            style={{borderRadius: '15px'}}
          >
            Lưu Hồ Sơ
          </button>
        </div>
      </div>
    </div>
  );
}