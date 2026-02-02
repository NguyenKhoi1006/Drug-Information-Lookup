import { useState } from 'react';
import {
  Plus,
  Upload,
  Search,
  Edit2,
  Trash2,
  Eye,
  Download,
  FileUp,
  CheckCircle,
  Pill,
  TrendingUp,
  Users
} from 'lucide-react';

interface Drug {
  id: string;
  name: string;
  classification: string;
  sort: string;
  safetyLevel: 'safe' | 'caution' | 'danger';
  createdAt: string;
  status: 'active' | 'inactive';
  views: number;
}

const mockDrugs: Drug[] = [
  {
    id: '1',
    name: 'Paracetamol',
    classification: 'Non-opioid analgesic',
    sort: 'Thuốc giảm đau',
    safetyLevel: 'safe',
    createdAt: '2024-01-15',
    status: 'active',
    views: 1250
  },
  {
    id: '2',
    name: 'Ibuprofen',
    classification: 'NSAID',
    sort: 'Chống viêm',
    safetyLevel: 'caution',
    createdAt: '2024-01-10',
    status: 'active',
    views: 980
  },
  {
    id: '3',
    name: 'Aspirin',
    classification: 'Antiplatelet',
    sort: 'Tim mạch',
    safetyLevel: 'safe',
    createdAt: '2024-01-05',
    status: 'active',
    views: 750
  }
];

const safetyConfig = {
  safe: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'An toàn' },
  caution: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Thận trọng' },
  danger: { bg: 'bg-red-100', text: 'text-red-700', label: 'Nguy hiểm' }
};

export default function AdminDrugManagement() {
  const [drugs, setDrugs] = useState(mockDrugs);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const filteredDrugs = drugs.filter(drug => {
    const matchesSearch = drug.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || drug.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const totalDrugs = drugs.length;
  const activeDrugs = drugs.filter(d => d.status === 'active').length;
  const totalViews = drugs.reduce((sum, d) => sum + d.views, 0);

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2 mb-1">
              <Pill className="w-8 h-8 text-teal-600" />
              Quản Lý Thuốc
            </h1>
            <p className="text-slate-600">Thêm, chỉnh sửa, xóa và quản lý danh sách thuốc</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center gap-2 transition-colors"
            >
              <FileUp className="w-5 h-5" />
              Upload Thuốc
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium flex items-center gap-2 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Thêm Thuốc
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-600 text-sm font-medium">Tổng số thuốc</p>
              <Pill className="w-5 h-5 text-teal-600" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{totalDrugs}</p>
            <p className="text-xs text-slate-500 mt-1">Trong hệ thống</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-600 text-sm font-medium">Thuốc hoạt động</p>
              <CheckCircle className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{activeDrugs}</p>
            <p className="text-xs text-slate-500 mt-1">Đang công khai</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-600 text-sm font-medium">Lượt xem</p>
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{totalViews.toLocaleString()}</p>
            <p className="text-xs text-slate-500 mt-1">Tất cả thuốc</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-600 text-sm font-medium">Người dùng</p>
              <Users className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-3xl font-bold text-slate-900">2.4K</p>
            <p className="text-xs text-slate-500 mt-1">Hôm nay</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm thuốc..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
            />
          </div>

          <div className="flex gap-2">
            {['all', 'active', 'inactive'].map(status => (
              <button
                key={status}
                onClick={() => setFilterStatus(status as any)}
                className={`px-4 py-2.5 rounded-lg font-medium text-sm transition-colors ${
                  filterStatus === status
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {status === 'all' ? 'Tất cả' : status === 'active' ? 'Hoạt động' : 'Tạm dừng'}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Tên Thuốc</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Phân Loại</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Nhóm</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Mức An Toàn</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Lượt Xem</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Trạng Thái</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900">Hành Động</th>
                </tr>
              </thead>
              <tbody>
                {filteredDrugs.map((drug, idx) => (
                  <tr key={drug.id} className={`border-b border-slate-200 hover:bg-slate-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-slate-900">{drug.name}</p>
                        <p className="text-xs text-slate-500">{new Date(drug.createdAt).toLocaleDateString('vi-VN')}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700">{drug.classification}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{drug.sort}</td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg ${safetyConfig[drug.safetyLevel].bg} ${safetyConfig[drug.safetyLevel].text}`}>
                        {safetyConfig[drug.safetyLevel].label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{drug.views.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg ${
                        drug.status === 'active'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {drug.status === 'active' ? '🟢 Hoạt động' : '⚫ Tạm dừng'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button className="p-2 hover:bg-blue-100 rounded-lg transition-colors text-blue-600" title="Xem">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button className="p-2 hover:bg-teal-100 rounded-lg transition-colors text-teal-600" title="Chỉnh sửa">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button className="p-2 hover:bg-red-100 rounded-lg transition-colors text-red-600" title="Xóa">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Drug Modal */}
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="bg-teal-50 px-8 py-6 border-b border-teal-100 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-900">Thêm Thuốc Mới</h2>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-2 hover:bg-white/50 rounded-lg transition-colors"
                >
                  ✕
                </button>
              </div>
              <div className="p-8 space-y-5">
                <input type="text" placeholder="Tên thuốc" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm" />
                <input type="text" placeholder="Phân loại" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm" />
                <input type="text" placeholder="Nhóm" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm" />
                <select className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm bg-white">
                  <option>Chọn mức an toàn</option>
                  <option>An toàn</option>
                  <option>Thận trọng</option>
                  <option>Nguy hiểm</option>
                </select>
                <div className="flex gap-3 justify-end pt-4 border-t border-slate-200">
                  <button onClick={() => setIsAddModalOpen(false)} className="px-6 py-2.5 text-slate-700 hover:bg-slate-100 rounded-lg font-medium transition-colors">Hủy</button>
                  <button className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium transition-colors">Thêm</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Upload Modal */}
        {isUploadModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl">
              <div className="bg-blue-50 px-8 py-6 border-b border-blue-100 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-slate-900">Upload Dữ Liệu Thuốc</h2>
                <button
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-2 hover:bg-white/50 rounded-lg transition-colors"
                >
                  ✕
                </button>
              </div>
              <div className="p-8 space-y-6">
                <div className="border-2 border-dashed border-blue-300 rounded-xl p-8 text-center cursor-pointer hover:bg-blue-50 transition-colors">
                  <Upload className="w-12 h-12 text-blue-600 mx-auto mb-3" />
                  <p className="font-semibold text-slate-900 mb-1">Kéo file Excel vào đây</p>
                  <p className="text-sm text-slate-600">hoặc click để chọn file</p>
                  <p className="text-xs text-slate-500 mt-2">Hỗ trợ: .xlsx, .xls</p>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-900">
                    <strong>Format:</strong> File Excel cần có các cột: Tên thuốc, Phân loại, Nhóm, Mức an toàn
                  </p>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t border-slate-200">
                  <button onClick={() => setIsUploadModalOpen(false)} className="px-6 py-2.5 text-slate-700 hover:bg-slate-100 rounded-lg font-medium transition-colors">Hủy</button>
                  <button className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Upload
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
