import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Edit,
  Save,
  Camera,
  CheckCircle,
  Lock,
  Heart,
  Pill,
  AlertTriangle,
  Activity,
  FileText,
  Plus,
  Search,
  TrendingUp,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function UserProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    displayName: currentUser?.displayName || "Người dùng",
    email: currentUser?.email || "email@example.com",
    phone: "",
    location: "",
    bio: "",
    dateOfBirth: "",
    gender: "",
    bloodType: "",
    height: "",
    weight: "",
    joinDate: "",
  });

  const [healthConditions, setHealthConditions] = useState([
    "Cao huyết áp",
    "Tiểu đường type 2",
  ]);

  const [currentMedications, setCurrentMedications] = useState([
    { name: "Amlodipine 5mg", dosage: "1 viên/ngày", time: "Buổi sáng" },
    { name: "Metformin 500mg", dosage: "2 viên/ngày", time: "Sau bữa ăn" },
  ]);

  const [allergies, setAllergies] = useState([
    "Penicillin",
    "Aspirin",
  ]);

  const [editData, setEditData] = useState(formData);
  const [notifications, setNotifications] = useState({
    medicationReminders: true,
    drugInteractionAlerts: true,
    healthTips: true,
    newsletter: false,
  });

  const handleEditChange = (field: string, value: string) => {
    setEditData({ ...editData, [field]: value });
  };

  const handleSave = () => {
    setFormData(editData);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditData(formData);
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-slate-200 bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="max-w-5xl mx-auto px-6 py-12">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            {/* Avatar */}
            <div className="relative group">
              <div className="w-24 h-24 rounded-full border-2 border-blue-200 overflow-hidden bg-blue-600 flex items-center justify-center">
                {currentUser?.photoURL ? (
                      <img
                        src={currentUser.photoURL}
                        alt="Avatar"
                        className="w-full h-full object-cover rounded-2xl"
                      />
                    ) : (
                      <span>{formData.displayName.charAt(0).toUpperCase()}</span>
                    )}
              </div>
              <button className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-5 w-5 text-white" />
              </button>
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h1 className="text-3xl">{formData.displayName}</h1>
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-md text-sm">
                      <CheckCircle className="w-3 h-3" />
                      Đã xác minh
                    </span>
                  </div>
                  <p className="text-slate-600">{formData.gender} • {formData.dateOfBirth}</p>
                </div>
                {!isEditing ? (
                  <button 
                    onClick={() => setIsEditing(true)} 
                    className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                    Chỉnh sửa
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button 
                      onClick={handleSave} 
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      Lưu
                    </button>
                    <button 
                      onClick={handleCancel} 
                      className="px-4 py-2 hover:bg-slate-100 rounded-lg text-sm transition-colors"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>
              <p className="text-slate-600 mb-4 max-w-2xl">{formData.bio}</p>
              <div className="flex flex-wrap gap-6 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Nhóm máu: {formData.bloodType}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {formData.location}
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Tham gia {formData.joinDate}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Health Profile */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Hồ sơ sức khỏe</h2>
              {isEditing ? (
                <div className="space-y-4 bg-slate-50 rounded-lg p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label htmlFor="displayName" className="block text-sm font-medium">Họ và tên</label>
                      <input
                        id="displayName"
                        type="text"
                        value={editData.displayName}
                        onChange={(e) => handleEditChange("displayName", e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="dateOfBirth" className="block text-sm font-medium">Ngày sinh</label>
                      <input
                        id="dateOfBirth"
                        type="text"
                        value={editData.dateOfBirth}
                        onChange={(e) => handleEditChange("dateOfBirth", e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label htmlFor="gender" className="block text-sm font-medium">Giới tính</label>
                      <input
                        id="gender"
                        type="text"
                        value={editData.gender}
                        onChange={(e) => handleEditChange("gender", e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="bloodType" className="block text-sm font-medium">Nhóm máu</label>
                      <input
                        id="bloodType"
                        type="text"
                        value={editData.bloodType}
                        onChange={(e) => handleEditChange("bloodType", e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label htmlFor="height" className="block text-sm font-medium">Chiều cao</label>
                      <input
                        id="height"
                        type="text"
                        value={editData.height}
                        onChange={(e) => handleEditChange("height", e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="weight" className="block text-sm font-medium">Cân nặng</label>
                      <input
                        id="weight"
                        type="text"
                        value={editData.weight}
                        onChange={(e) => handleEditChange("weight", e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label htmlFor="phone" className="block text-sm font-medium">Số điện thoại</label>
                      <input
                        id="phone"
                        type="tel"
                        value={editData.phone}
                        onChange={(e) => handleEditChange("phone", e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="email" className="block text-sm font-medium">Email</label>
                      <input
                        id="email"
                        type="email"
                        value={editData.email}
                        onChange={(e) => handleEditChange("email", e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="location" className="block text-sm font-medium">Địa chỉ</label>
                    <input
                      id="location"
                      type="text"
                      value={editData.location}
                      onChange={(e) => handleEditChange("location", e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="bio" className="block text-sm font-medium">Ghi chú</label>
                    <textarea
                      id="bio"
                      value={editData.bio}
                      onChange={(e) => handleEditChange("bio", e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {[
                    { icon: User, label: "Họ và tên", value: formData.displayName },
                    { icon: Calendar, label: "Ngày sinh", value: formData.dateOfBirth },
                    { icon: Activity, label: "Nhóm máu", value: formData.bloodType },
                    { icon: TrendingUp, label: "Chiều cao / Cân nặng", value: `${formData.height} / ${formData.weight}` },
                    { icon: Mail, label: "Email", value: formData.email },
                    { icon: Phone, label: "Số điện thoại", value: formData.phone },
                    { icon: MapPin, label: "Địa chỉ", value: formData.location },
                  ].map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div key={idx} className="flex items-center gap-3 py-3 border-b border-slate-100 last:border-0">
                        <Icon className="w-4 h-4 text-slate-400" />
                        <span className="text-sm text-slate-500 w-32">{item.label}</span>
                        <span className="text-slate-900">{item.value}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Current Medications */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Thuốc đang sử dụng</h2>
                <button className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 transition-colors">
                  <Plus className="w-4 h-4" />
                  Thêm thuốc
                </button>
              </div>
              <div className="space-y-3">
                {currentMedications.map((med, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Pill className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{med.name}</p>
                      <p className="text-sm text-slate-600">Liều lượng: {med.dosage}</p>
                      <p className="text-xs text-slate-500">Thời gian uống: {med.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Health Conditions */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Tình trạng sức khỏe</h2>
                <button className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 transition-colors">
                  <Plus className="w-4 h-4" />
                  Thêm
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {healthConditions.map((condition, idx) => (
                  <span key={idx} className="inline-block px-3 py-1 bg-orange-50 text-orange-700 border border-orange-200 rounded-md text-sm">
                    {condition}
                  </span>
                ))}
              </div>
            </div>

            {/* Allergies */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                  Dị ứng thuốc
                </h2>
                <button className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm hover:bg-slate-50 transition-colors">
                  <Plus className="w-4 h-4" />
                  Thêm
                </button>
              </div>
              <div className="space-y-2">
                {allergies.map((allergy, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    <span className="font-medium text-red-900">{allergy}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Notification Preferences */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Tùy chọn thông báo</h2>
              <div className="space-y-3">
                {[
                  { id: "medicationReminders", label: "Nhắc nhở uống thuốc", description: "Nhận thông báo về lịch uống thuốc" },
                  { id: "drugInteractionAlerts", label: "Cảnh báo tương tác thuốc", description: "Thông báo khi có nguy cơ tương tác thuốc" },
                  { id: "healthTips", label: "Mẹo sức khỏe", description: "Nhận thông tin chăm sóc sức khỏe" },
                  { id: "newsletter", label: "Bản tin", description: "Nhận bản tin hàng tuần" },
                ].map((pref) => (
                  <div key={pref.id} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{pref.label}</p>
                      <p className="text-xs text-slate-500">{pref.description}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifications[pref.id as keyof typeof notifications]}
                        onChange={(e) =>
                          setNotifications({ ...notifications, [pref.id]: e.target.checked })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Security */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Bảo mật tài khoản</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <div>
                      <p className="text-sm font-medium">Email đã xác minh</p>
                      <p className="text-xs text-slate-500">Email của bạn đã được xác minh</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <Lock className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="text-sm font-medium">Mật khẩu</p>
                      <p className="text-xs text-slate-500">Đổi mật khẩu 2 tháng trước</p>
                    </div>
                  </div>
                  <button className="px-3 py-2 hover:bg-slate-100 rounded-lg text-sm transition-colors">
                    Đổi mật khẩu
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Activity Stats */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Hoạt động</h2>
              <div className="space-y-3">
                {[
                  { label: "Tra cứu thuốc", value: "245", icon: Search, color: "blue" },
                  { label: "Bài viết đã lưu", value: "32", icon: FileText, color: "green" },
                  { label: "Kiểm tra tương tác", value: "18", icon: AlertTriangle, color: "orange" },
                ].map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <div key={idx} className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <div className={`w-10 h-10 bg-${stat.color}-100 rounded-lg flex items-center justify-center flex-shrink-0`}>
                        <Icon className={`w-5 h-5 text-${stat.color}-600`} />
                      </div>
                      <div className="flex-1">
                        <p className="text-2xl font-semibold">{stat.value}</p>
                        <p className="text-xs text-slate-500">{stat.label}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Health Score */}
            <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-900">Điểm sức khỏe</h3>
                <Heart className="w-5 h-5 text-green-600" />
              </div>
              <div className="text-4xl font-bold text-green-600 mb-2">8.5/10</div>
              <p className="text-sm text-slate-600">Tình trạng sức khỏe tốt. Tiếp tục duy trì!</p>
            </div>

            {/* Quick Actions */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Thao tác nhanh</h2>
              <div className="space-y-2">
                {[
                  "Tra cứu thuốc",
                  "Kiểm tra tương tác",
                  "Tìm nhà thuốc",
                  "Bài viết đã lưu",
                  "Lịch sử tra cứu",
                  "Cài đặt",
                  "Hỗ trợ",
                  "Đăng xuất"
                ].map((link, idx) => (
                  <button
                    key={idx}
                    className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    {link}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
