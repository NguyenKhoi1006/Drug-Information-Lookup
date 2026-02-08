import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import { useRealtimeDrugs } from "../hooks/useRealtimeDrugs";
import type { Drug } from "../hooks/useRealtimeDrugs";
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
  X,
  Loader2,
  Moon,
  Zap,
  UtensilsCrossed,
  Clock,
} from "lucide-react";

interface UserProfile {
  displayName: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  dateOfBirth: string;
  gender: string;
  bloodType: string;
  height: string;
  weight: string;
  joinDate: string;
  healthConditions: string[];
  currentMedications: Array<{
    drugId: string;
    name: string;
    time: string;
    dateAdded: string;
  }>;
  allergies: string[];
  notifications: {
    medicationReminders: boolean;
    drugInteractionAlerts: boolean;
    healthTips: boolean;
    newsletter: boolean;
  };
}

interface DailyCheckIn {
  date: string;
  metrics: {
    sleep: number;
    stress: number;
    activity: number;
    overall: number;
  };
  nutrition: {
    properMeals: boolean;
    spicyOily: boolean;
    lateNight: boolean;
  };
  medications: string[];
  timestamp: string;
}

const DEFAULT_PROFILE: UserProfile = {
  displayName: "",
  email: "",
  phone: "",
  location: "",
  bio: "",
  dateOfBirth: "",
  gender: "",
  bloodType: "",
  height: "",
  weight: "",
  joinDate: "",
  healthConditions: [],
  currentMedications: [],
  allergies: [],
  notifications: {
    medicationReminders: true,
    drugInteractionAlerts: true,
    healthTips: true,
    newsletter: false,
  },
};

export default function UserProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { currentUser } = useAuth();

  // Modal states
  const [showMedicationModal, setShowMedicationModal] = useState(false);
  const [showConditionModal, setShowConditionModal] = useState(false);
  const [showAllergyModal, setShowAllergyModal] = useState(false);

  // Medication search
  const { drugs } = useRealtimeDrugs();
  const [medicationSearchTerm, setMedicationSearchTerm] = useState("");
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);

  const [profileData, setProfileData] = useState<UserProfile>(DEFAULT_PROFILE);
  const [editData, setEditData] = useState<UserProfile>(DEFAULT_PROFILE);

  // Daily check-in data
  const [todayCheckIn, setTodayCheckIn] = useState<DailyCheckIn | null>(null);

  // Filter drugs based on search
  const filteredDrugs = useMemo(() => {
    if (!medicationSearchTerm.trim()) return drugs.slice(0, 10);
    
    return drugs
      .filter(drug =>
        drug.name.toLowerCase().includes(medicationSearchTerm.toLowerCase()) ||
        drug.classification.toLowerCase().includes(medicationSearchTerm.toLowerCase())
      )
      .slice(0, 10);
  }, [drugs, medicationSearchTerm]);

  // Load user profile and today's check-in from Firestore
  useEffect(() => {
    async function loadUserData() {
      if (!currentUser) return;

      try {
        setLoading(true);
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const data = userDoc.data();
          const profile: UserProfile = {
            displayName: data.displayName || currentUser.displayName || "",
            email: currentUser.email || "",
            phone: data.phone || "",
            location: data.location || "",
            bio: data.bio || "",
            dateOfBirth: data.dateOfBirth || "",
            gender: data.gender || "",
            bloodType: data.bloodType || "",
            height: data.height || "",
            weight: data.weight || "",
            joinDate: data.createdAt
              ? new Date(data.createdAt).toLocaleDateString("vi-VN")
              : "",
            healthConditions: data.healthConditions || [],
            currentMedications: data.currentMedications || [],
            allergies: data.allergies || [],
            notifications: data.notifications || DEFAULT_PROFILE.notifications,
          };

          setProfileData(profile);
          setEditData(profile);
        } else {
          const newProfile = {
            ...DEFAULT_PROFILE,
            displayName: currentUser.displayName || "",
            email: currentUser.email || "",
            joinDate: new Date().toLocaleDateString("vi-VN"),
          };
          setProfileData(newProfile);
          setEditData(newProfile);
        }

        // Load today's check-in
        const today = new Date().toISOString().split('T')[0];
        const checkInDocRef = doc(db, 'users', currentUser.uid, 'dailyCheckIns', today);
        const checkInDoc = await getDoc(checkInDocRef);

        if (checkInDoc.exists()) {
          const checkInData = checkInDoc.data() as DailyCheckIn;
          setTodayCheckIn(checkInData);
          
          // Sync medications from check-in to profile if they don't exist
          if (checkInData.medications && checkInData.medications.length > 0) {
            await syncMedicationsFromCheckIn(checkInData.medications);
          }
        } else {
          setTodayCheckIn(null);
        }
      } catch (error) {
        console.error("Error loading user data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadUserData();
  }, [currentUser]);

  const handleEditChange = (field: keyof UserProfile, value: any) => {
    setEditData({ ...editData, [field]: value });
  };

  const handleSave = async () => {
    if (!currentUser) return;

    try {
      setSaving(true);
      const userDocRef = doc(db, "users", currentUser.uid);

      await setDoc(
        userDocRef,
        {
          displayName: editData.displayName,
          phone: editData.phone,
          location: editData.location,
          bio: editData.bio,
          dateOfBirth: editData.dateOfBirth,
          gender: editData.gender,
          bloodType: editData.bloodType,
          height: editData.height,
          weight: editData.weight,
          healthConditions: editData.healthConditions,
          currentMedications: editData.currentMedications,
          allergies: editData.allergies,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );

      setProfileData(editData);
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving profile:", error);
      alert("Không thể lưu thông tin. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditData(profileData);
    setIsEditing(false);
  };

  const handleNotificationChange = async (
    key: keyof UserProfile["notifications"],
    value: boolean
  ) => {
    if (!currentUser) return;

    const newNotifications = { ...profileData.notifications, [key]: value };

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        notifications: newNotifications,
      });

      setProfileData({
        ...profileData,
        notifications: newNotifications,
      });
      setEditData({
        ...editData,
        notifications: newNotifications,
      });
    } catch (error) {
      console.error("Error updating notifications:", error);
    }
  };

  const addHealthCondition = async (condition: string) => {
    if (!currentUser || !condition.trim()) return;

    const newConditions = [...profileData.healthConditions, condition.trim()];

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        healthConditions: newConditions,
      });

      setProfileData({ ...profileData, healthConditions: newConditions });
      setEditData({ ...editData, healthConditions: newConditions });
    } catch (error) {
      console.error("Error adding health condition:", error);
    }
  };

  const removeHealthCondition = async (index: number) => {
    if (!currentUser) return;

    const newConditions = profileData.healthConditions.filter(
      (_, i) => i !== index
    );

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        healthConditions: newConditions,
      });

      setProfileData({ ...profileData, healthConditions: newConditions });
      setEditData({ ...editData, healthConditions: newConditions });
    } catch (error) {
      console.error("Error removing health condition:", error);
    }
  };

  const addAllergy = async (allergy: string) => {
    if (!currentUser || !allergy.trim()) return;

    const newAllergies = [...profileData.allergies, allergy.trim()];

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        allergies: newAllergies,
      });

      setProfileData({ ...profileData, allergies: newAllergies });
      setEditData({ ...editData, allergies: newAllergies });
    } catch (error) {
      console.error("Error adding allergy:", error);
    }
  };

  const removeAllergy = async (index: number) => {
    if (!currentUser) return;

    const newAllergies = profileData.allergies.filter((_, i) => i !== index);

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        allergies: newAllergies,
      });

      setProfileData({ ...profileData, allergies: newAllergies });
      setEditData({ ...editData, allergies: newAllergies });
    } catch (error) {
      console.error("Error removing allergy:", error);
    }
  };

  const addMedication = async (medication: {
    drugId: string;
    name: string;
    time: string;
  }) => {
    if (!currentUser || !medication.name.trim()) return;

    const medicationWithDate = {
      ...medication,
      dateAdded: new Date().toISOString(),
    };

    const newMedications = [...profileData.currentMedications, medicationWithDate];

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        currentMedications: newMedications,
      });

      setProfileData({ ...profileData, currentMedications: newMedications });
      setEditData({ ...editData, currentMedications: newMedications });
    } catch (error) {
      console.error("Error adding medication:", error);
    }
  };

  const removeMedication = async (index: number) => {
    if (!currentUser) return;

    const newMedications = profileData.currentMedications.filter(
      (_, i) => i !== index
    );

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        currentMedications: newMedications,
      });

      setProfileData({ ...profileData, currentMedications: newMedications });
      setEditData({ ...editData, currentMedications: newMedications });
    } catch (error) {
      console.error("Error removing medication:", error);
    }
  };

  // Sync medications from daily check-in to profile medications
  const syncMedicationsFromCheckIn = async (checkInMedications: string[]) => {
    if (!currentUser) return;

    const existingMedNames = profileData.currentMedications.map(m => m.name);
    const newMeds: Array<{
      drugId: string;
      name: string;
      time: string;
      dateAdded: string;
    }> = [];

    for (const medName of checkInMedications) {
      if (!existingMedNames.includes(medName)) {
        // Find drug info from database
        const drug = drugs.find(d => d.name === medName);
        newMeds.push({
          drugId: drug?.id || '',
          name: medName,
          time: 'Từ khảo sát hàng ngày',
          dateAdded: new Date().toISOString(),
        });
      }
    }

    if (newMeds.length > 0) {
      const updatedMedications = [...profileData.currentMedications, ...newMeds];
      
      try {
        const userDocRef = doc(db, "users", currentUser.uid);
        await updateDoc(userDocRef, {
          currentMedications: updatedMedications,
        });

        setProfileData({ ...profileData, currentMedications: updatedMedications });
        setEditData({ ...editData, currentMedications: updatedMedications });
      } catch (error) {
        console.error("Error syncing medications:", error);
      }
    }
  };

  const getHealthMetricColor = (value: number, inverse = false): string => {
    if (inverse) {
      if (value < 33) return 'text-emerald-600';
      if (value < 66) return 'text-amber-600';
      return 'text-rose-600';
    }
    if (value > 66) return 'text-emerald-600';
    if (value > 33) return 'text-amber-600';
    return 'text-rose-600';
  };

  const getHealthMetricBg = (value: number, inverse = false): string => {
    if (inverse) {
      if (value < 33) return 'bg-emerald-50 border-emerald-200';
      if (value < 66) return 'bg-amber-50 border-amber-200';
      return 'bg-rose-50 border-rose-200';
    }
    if (value > 66) return 'bg-emerald-50 border-emerald-200';
    if (value > 33) return 'bg-amber-50 border-amber-200';
    return 'bg-rose-50 border-rose-200';
  };

  // Tính điểm tổng quan tự động
  const calculateOverallScore = (metrics: DailyCheckIn['metrics']): number => {
    // Công thức: (sleep + activity + (100 - stress)) / 3
    // Stress càng cao càng ảnh hưởng tiêu cực, nên đảo ngược
    const sleepScore = metrics.sleep;
    const activityScore = metrics.activity;
    const stressScore = 100 - metrics.stress; // Đảo ngược stress
    
    return Math.round((sleepScore + activityScore + stressScore) / 3);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Đang tải hồ sơ...</p>
        </div>
      </div>
    );
  }

  // Tính điểm tổng quan nếu có dữ liệu check-in
  const overallScore = todayCheckIn ? calculateOverallScore(todayCheckIn.metrics) : 0;

  return (
    <>
      {/* Medication Modal */}
      {showMedicationModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-900">Thêm thuốc mới</h3>
              <button
                onClick={() => {
                  setShowMedicationModal(false);
                  setMedicationSearchTerm("");
                  setSelectedDrug(null);
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {!selectedDrug ? (
                <>
                  {/* Search Section */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Tìm kiếm thuốc <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Nhập tên thuốc hoặc phân loại..."
                        value={medicationSearchTerm}
                        onChange={(e) => setMedicationSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Drug List */}
                  <div className="space-y-2">
                    {filteredDrugs.length === 0 ? (
                      <div className="text-center py-8 text-slate-500">
                        <Pill className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                        <p className="text-sm">Không tìm thấy thuốc</p>
                      </div>
                    ) : (
                      filteredDrugs.map((drug) => (
                        <button
                          key={drug.id}
                          onClick={() => setSelectedDrug(drug)}
                          className="w-full text-left p-4 border border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-blue-200 transition-colors">
                              <Pill className="w-5 h-5 text-blue-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-slate-900 mb-1">{drug.name}</p>
                              <p className="text-sm text-slate-600 mb-1">{drug.classification}</p>
                              <div className="flex flex-wrap gap-2">
                                <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs">
                                  {drug.sort}
                                </span>
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-xs ${
                                    drug.safetyLevel === "safe"
                                      ? "bg-green-100 text-green-700"
                                      : drug.safetyLevel === "caution"
                                      ? "bg-yellow-100 text-yellow-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {drug.safetyLevel === "safe"
                                    ? "An toàn"
                                    : drug.safetyLevel === "caution"
                                    ? "Thận trọng"
                                    : "Nguy hiểm"}
                                </span>
                              </div>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </>
              ) : (
                /* Selected Drug Details */
                <div>
                  <button
                    onClick={() => setSelectedDrug(null)}
                    className="mb-4 text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    ← Quay lại danh sách
                  </button>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Pill className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-900 text-lg mb-1">{selectedDrug.name}</h4>
                        <p className="text-sm text-slate-700">{selectedDrug.classification}</p>
                      </div>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.currentTarget);
                      const time = formData.get("time") as string;
                      
                      if (selectedDrug && time) {
                        addMedication({
                          drugId: selectedDrug.id,
                          name: selectedDrug.name,
                          time: time,
                        });
                        setShowMedicationModal(false);
                        setMedicationSearchTerm("");
                        setSelectedDrug(null);
                      }
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label htmlFor="medTime" className="block text-sm font-medium text-slate-700 mb-2">
                        Thời gian uống <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="medTime"
                        name="time"
                        required
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Chọn thời gian</option>
                        <option value="Buổi sáng">Buổi sáng</option>
                        <option value="Buổi trưa">Buổi trưa</option>
                        <option value="Buổi tối">Buổi tối</option>
                        <option value="Trước bữa ăn">Trước bữa ăn</option>
                        <option value="Sau bữa ăn">Sau bữa ăn</option>
                        <option value="Trước khi ngủ">Trước khi ngủ</option>
                        <option value="Khi cần">Khi cần</option>
                      </select>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                      <p className="text-sm font-medium text-slate-900 mb-1">Hướng dẫn sử dụng:</p>
                      <p className="text-sm text-slate-700">{selectedDrug.instructions}</p>
                    </div>

                    {selectedDrug.warning && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-amber-900 mb-1">Cảnh báo:</p>
                            <p className="text-sm text-amber-800">{selectedDrug.warning}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedDrug(null)}
                        className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                      >
                        Quay lại
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                      >
                        Thêm thuốc
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Health Condition Modal */}
      {showConditionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900">Thêm tình trạng sức khỏe</h3>
              <button
                onClick={() => setShowConditionModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const condition = formData.get("condition") as string;
                if (condition.trim()) {
                  addHealthCondition(condition.trim());
                  setShowConditionModal(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="condition" className="block text-sm font-medium text-slate-700 mb-2">
                  Tên tình trạng <span className="text-red-500">*</span>
                </label>
                <input
                  id="condition"
                  name="condition"
                  type="text"
                  placeholder="Ví dụ: Cao huyết áp, Tiểu đường..."
                  required
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                <p className="mt-2 text-sm text-slate-500">
                  Nhập các tình trạng sức khỏe hiện tại của bạn để hệ thống có thể tư vấn thuốc phù hợp.
                </p>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <p className="text-sm text-orange-800">
                  <strong>Gợi ý:</strong> Cao huyết áp, Tiểu đường type 2, Hen suyễn, Viêm gan, Suy thận...
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowConditionModal(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium"
                >
                  Thêm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Allergy Modal */}
      {showAllergyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-red-600" />
                <h3 className="text-xl font-bold text-slate-900">Thêm dị ứng thuốc</h3>
              </div>
              <button
                onClick={() => setShowAllergyModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const allergy = formData.get("allergy") as string;
                if (allergy.trim()) {
                  addAllergy(allergy.trim());
                  setShowAllergyModal(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="allergy" className="block text-sm font-medium text-slate-700 mb-2">
                  Tên thuốc/Thành phần dị ứng <span className="text-red-500">*</span>
                </label>
                <input
                  id="allergy"
                  name="allergy"
                  type="text"
                  placeholder="Ví dụ: Penicillin, Aspirin..."
                  required
                  className="w-full px-4 py-2.5 border border-red-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-900 mb-1">Quan trọng!</p>
                    <p className="text-sm text-red-800">
                      Thông tin này sẽ được sử dụng để cảnh báo khi bạn tra cứu thuốc có chứa thành phần gây dị ứng.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <p className="text-sm text-slate-700">
                  <strong>Gợi ý:</strong> Penicillin, Aspirin, Ibuprofen, Cephalosporin, Sulfa drugs...
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAllergyModal(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                >
                  Thêm dị ứng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="min-h-screen bg-white">
        {/* Header */}
        <div className="border-b border-slate-200 bg-gradient-to-br from-blue-50 to-cyan-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              {/* Avatar */}
              <div className="relative group">
                <div className="w-24 h-24 rounded-full border-2 border-blue-200 overflow-hidden bg-blue-600 flex items-center justify-center">
                  {currentUser?.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-bold text-white">
                      {profileData.displayName.charAt(0).toUpperCase() || "U"}
                    </span>
                  )}
                </div>
                <button className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="h-5 w-5 text-white" />
                </button>
              </div>

              {/* Profile Info */}
              <div className="flex-1">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h1 className="text-2xl sm:text-3xl font-bold">
                        {profileData.displayName || "Người dùng"}
                      </h1>
                      {currentUser?.emailVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-md text-sm">
                          <CheckCircle className="w-3 h-3" />
                          Đã xác minh
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600">
                      {profileData.gender && profileData.dateOfBirth
                        ? `${profileData.gender} • ${profileData.dateOfBirth}`
                        : profileData.gender || profileData.dateOfBirth || ""}
                    </p>
                  </div>
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 text-sm hover:bg-slate-50 transition-colors"
                      style={{borderRadius: '20px'}}
                    >
                      <Edit className="w-4 h-4" />
                      Chỉnh sửa
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors disabled:opacity-50"
                        style={{borderRadius: '20px'}}
                      >
                        {saving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        Lưu
                      </button>
                      <button
                        onClick={handleCancel}
                        disabled={saving}
                        className="px-4 py-2 text-sm transition-colors disabled:opacity-50"
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-slate-600 mb-4 max-w-2xl">
                  {profileData.bio || "Chưa có mô tả"}
                </p>
                <div className="flex flex-wrap gap-4 sm:gap-6 text-sm text-slate-600">
                  {profileData.bloodType && (
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      Nhóm máu: {profileData.bloodType}
                    </div>
                  )}
                  {profileData.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      {profileData.location}
                    </div>
                  )}
                  {profileData.joinDate && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Tham gia {profileData.joinDate}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Health Profile */}
              <div>
                <h2 className="text-lg font-semibold mb-4">Hồ sơ sức khỏe</h2>
                {isEditing ? (
                  <div className="space-y-4 bg-slate-50 rounded-lg p-4 sm:p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label htmlFor="displayName" className="block text-sm font-medium">
                          Họ và tên
                        </label>
                        <input
                          id="displayName"
                          type="text"
                          value={editData.displayName}
                          onChange={(e) => handleEditChange("displayName", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="dateOfBirth" className="block text-sm font-medium">
                          Ngày sinh
                        </label>
                        <input
                          id="dateOfBirth"
                          type="date"
                          value={editData.dateOfBirth}
                          onChange={(e) => handleEditChange("dateOfBirth", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label htmlFor="gender" className="block text-sm font-medium">
                          Giới tính
                        </label>
                        <select
                          id="gender"
                          value={editData.gender}
                          onChange={(e) => handleEditChange("gender", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Chọn giới tính</option>
                          <option value="Nam">Nam</option>
                          <option value="Nữ">Nữ</option>
                          <option value="Khác">Khác</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="bloodType" className="block text-sm font-medium">
                          Nhóm máu
                        </label>
                        <select
                          id="bloodType"
                          value={editData.bloodType}
                          onChange={(e) => handleEditChange("bloodType", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Chọn nhóm máu</option>
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="O">O</option>
                          <option value="AB">AB</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label htmlFor="height" className="block text-sm font-medium">
                          Chiều cao (cm)
                        </label>
                        <input
                          id="height"
                          type="text"
                          value={editData.height}
                          onChange={(e) => handleEditChange("height", e.target.value)}
                          placeholder="170"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="weight" className="block text-sm font-medium">
                          Cân nặng (kg)
                        </label>
                        <input
                          id="weight"
                          type="text"
                          value={editData.weight}
                          onChange={(e) => handleEditChange("weight", e.target.value)}
                          placeholder="65"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label htmlFor="phone" className="block text-sm font-medium">
                          Số điện thoại
                        </label>
                        <input
                          id="phone"
                          type="tel"
                          value={editData.phone}
                          onChange={(e) => handleEditChange("phone", e.target.value)}
                          placeholder="0123456789"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="email" className="block text-sm font-medium">
                          Email
                        </label>
                        <input
                          id="email"
                          type="email"
                          value={editData.email}
                          disabled
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 text-slate-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="location" className="block text-sm font-medium">
                        Địa chỉ
                      </label>
                      <input
                        id="location"
                        type="text"
                        value={editData.location}
                        onChange={(e) => handleEditChange("location", e.target.value)}
                        placeholder="TP. Hồ Chí Minh"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="bio" className="block text-sm font-medium">
                        Ghi chú
                      </label>
                      <textarea
                        id="bio"
                        value={editData.bio}
                        onChange={(e) => handleEditChange("bio", e.target.value)}
                        rows={3}
                        placeholder="Thông tin thêm về bạn..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[
                      {
                        icon: User,
                        label: "Họ và tên",
                        value: profileData.displayName || "Chưa cập nhật",
                      },
                      {
                        icon: Calendar,
                        label: "Ngày sinh",
                        value: profileData.dateOfBirth || "Chưa cập nhật",
                      },
                      {
                        icon: Activity,
                        label: "Nhóm máu",
                        value: profileData.bloodType || "Chưa cập nhật",
                      },
                      {
                        icon: TrendingUp,
                        label: "Chiều cao / Cân nặng",
                        value:
                          profileData.height && profileData.weight
                            ? `${profileData.height} cm / ${profileData.weight} kg`
                            : "Chưa cập nhật",
                      },
                      {
                        icon: Mail,
                        label: "Email",
                        value: profileData.email || "Chưa cập nhật",
                      },
                      {
                        icon: Phone,
                        label: "Số điện thoại",
                        value: profileData.phone || "Chưa cập nhật",
                      },
                      {
                        icon: MapPin,
                        label: "Địa chỉ",
                        value: profileData.location || "Chưa cập nhật",
                      },
                    ].map((item, idx) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-3 py-3 border-b border-slate-100 last:border-0"
                        >
                          <Icon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                          <span className="text-sm text-slate-500 w-32 flex-shrink-0">
                            {item.label}
                          </span>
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
                  <button
                    onClick={() => setShowMedicationModal(true)}
                    className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 text-sm hover:bg-slate-50 transition-colors"
                    style={{borderRadius: '20px'}}
                  >
                    <Plus className="w-4 h-4" />
                    Thêm thuốc
                  </button>
                </div>
                {profileData.currentMedications.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-sm">
                    Chưa có thuốc nào
                  </div>
                ) : (
                  <div className="space-y-3">
                    {profileData.currentMedications.map((med, idx) => {
                      const dateAdded = med.dateAdded 
                        ? new Date(med.dateAdded).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })
                        : 'Không rõ';
                      
                      return (
                        <div
                          key={idx}
                          className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-lg group"
                        >
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Pill className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-900">{med.name}</p>
                            <p className="text-xs text-slate-500 mt-1">
                              Thời gian uống: {med.time}
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Thêm ngày {dateAdded}
                            </p>
                          </div>
                          <button
                            onClick={() => removeMedication(idx)}
                            className="p-2 hover:bg-blue-200 rounded-lg transition-colors"
                          >
                            <X className="w-4 h-4 text-red-600" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Health Conditions */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">Tình trạng sức khỏe</h2>
                  <button
                    onClick={() => setShowConditionModal(true)}
                    className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 text-sm hover:bg-slate-50 transition-colors"
                    style={{borderRadius: '20px'}}
                  >
                    <Plus className="w-4 h-4" />
                    Thêm
                  </button>
                </div>
                {profileData.healthConditions.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-sm">
                    Chưa có tình trạng sức khỏe nào
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {profileData.healthConditions.map((condition, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-2 px-3 py-1 bg-orange-50 text-orange-700 border border-orange-200 text-sm group"
                        style={{borderRadius: '20px'}}
                      >
                        {condition}
                        <button
                          onClick={() => removeHealthCondition(idx)}
                          className="hover:bg-orange-200 rounded p-0.5 transition-colors"
                        >
                          <X className="w-4 h-4 text-orange-600" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Allergies */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    Dị ứng thuốc
                  </h2>
                  <button
                    onClick={() => setShowAllergyModal(true)}
                    className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 text-sm hover:bg-slate-50 transition-colors"
                    style={{borderRadius: '20px'}}
                  >
                    <Plus className="w-4 h-4" />
                    Thêm
                  </button>
                </div>
                {profileData.allergies.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-sm">
                    Chưa có dị ứng thuốc nào
                  </div>
                ) : (
                  <div className="space-y-2">
                    {profileData.allergies.map((allergy, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg group"
                      >
                        <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                        <span className="font-medium text-red-900 flex-1">
                          {allergy}
                        </span>
                        <button
                          onClick={() => removeAllergy(idx)}
                          className="p-2 hover:bg-red-200 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Notification Preferences */}
              <div>
                <h2 className="text-lg font-semibold mb-4">Tùy chọn thông báo</h2>
                <div className="space-y-3">
                  {[
                    {
                      id: "medicationReminders",
                      label: "Nhắc nhở uống thuốc",
                      description: "Nhận thông báo về lịch uống thuốc",
                    },
                    {
                      id: "drugInteractionAlerts",
                      label: "Cảnh báo tương tác thuốc",
                      description: "Thông báo khi có nguy cơ tương tác thuốc",
                    },
                    {
                      id: "healthTips",
                      label: "Mẹo sức khỏe",
                      description: "Nhận thông tin chăm sóc sức khỏe",
                    },
                    {
                      id: "newsletter",
                      label: "Bản tin",
                      description: "Nhận bản tin hàng tuần",
                    },
                  ].map((pref) => (
                    <div
                      key={pref.id}
                      className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0"
                    >
                      <div>
                        <p className="text-sm font-medium">{pref.label}</p>
                        <p className="text-xs text-slate-500">
                          {pref.description}
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={
                            profileData.notifications[
                              pref.id as keyof typeof profileData.notifications
                            ]
                          }
                          onChange={(e) =>
                            handleNotificationChange(
                              pref.id as keyof typeof profileData.notifications,
                              e.target.checked
                            )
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
                      <CheckCircle
                        className={`w-4 h-4 ${
                          currentUser?.emailVerified
                            ? "text-green-600"
                            : "text-slate-400"
                        }`}
                      />
                      <div>
                        <p className="text-sm font-medium">Email đã xác minh</p>
                        <p className="text-xs text-slate-500">
                          {currentUser?.emailVerified
                            ? "Email của bạn đã được xác minh"
                            : "Email chưa được xác minh"}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <Lock className="w-4 h-4 text-slate-400" />
                      <div>
                        <p className="text-sm font-medium">Mật khẩu</p>
                        <p className="text-xs text-slate-500">
                          Bảo mật tài khoản của bạn
                        </p>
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
              {/* Today's Health Check-In */}
              <div>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-teal-600" />
                  Sức khỏe hôm nay
                </h2>
                {todayCheckIn ? (
                  <div className="space-y-3">
                    {/* Overall Status */}
                    <div className={`p-4 rounded-lg border ${getHealthMetricBg(overallScore)}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-700">Tổng quan</span>
                        <span className={`text-2xl font-bold ${getHealthMetricColor(overallScore)}`}>
                          {overallScore}%
                        </span>
                      </div>
                      <div className="h-2 bg-white/50 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-current opacity-60"
                          style={{ width: `${overallScore}%` }}
                        />
                      </div>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 gap-2">
                      {/* Sleep */}
                      <div className={`p-3 rounded-lg border ${getHealthMetricBg(todayCheckIn.metrics.sleep)}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <Moon className="w-4 h-4 text-slate-600" />
                          <span className="text-xs font-medium text-slate-700">Giấc ngủ</span>
                        </div>
                        <span className={`text-lg font-bold ${getHealthMetricColor(todayCheckIn.metrics.sleep)}`}>
                          {todayCheckIn.metrics.sleep}%
                        </span>
                      </div>

                      {/* Stress */}
                      <div className={`p-3 rounded-lg border ${getHealthMetricBg(todayCheckIn.metrics.stress, true)}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <Zap className="w-4 h-4 text-slate-600" />
                          <span className="text-xs font-medium text-slate-700">Căng thẳng</span>
                        </div>
                        <span className={`text-lg font-bold ${getHealthMetricColor(todayCheckIn.metrics.stress, true)}`}>
                          {todayCheckIn.metrics.stress}%
                        </span>
                      </div>

                      {/* Activity */}
                      <div className={`p-3 rounded-lg border ${getHealthMetricBg(todayCheckIn.metrics.activity)}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <Activity className="w-4 h-4 text-slate-600" />
                          <span className="text-xs font-medium text-slate-700">Vận động</span>
                        </div>
                        <span className={`text-lg font-bold ${getHealthMetricColor(todayCheckIn.metrics.activity)}`}>
                          {todayCheckIn.metrics.activity}%
                        </span>
                      </div>

                      {/* Nutrition Summary */}
                      <div className="p-3 rounded-lg border bg-blue-50 border-blue-200">
                        <div className="flex items-center gap-2 mb-1">
                          <UtensilsCrossed className="w-4 h-4 text-slate-600" />
                          <span className="text-xs font-medium text-slate-700">Ăn uống</span>
                        </div>
                        <div className="flex gap-1">
                          {todayCheckIn.nutrition.properMeals && (
                            <span className="px-1.5 py-0.5 bg-sky-200 text-sky-800 rounded text-[10px]">✓</span>
                          )}
                          {todayCheckIn.nutrition.spicyOily && (
                            <span className="px-1.5 py-0.5 bg-red-200 text-red-800 rounded text-[10px]">🌶️</span>
                          )}
                          {todayCheckIn.nutrition.lateNight && (
                            <span className="px-1.5 py-0.5 bg-amber-200 text-amber-800 rounded text-[10px]">🌙</span>
                          )}
                          {!todayCheckIn.nutrition.properMeals && !todayCheckIn.nutrition.spicyOily && !todayCheckIn.nutrition.lateNight && (
                            <span className="text-xs text-slate-500">-</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Medications Taken Today */}
                    {todayCheckIn.medications.length > 0 && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Pill className="w-4 h-4 text-slate-600" />
                          <span className="text-xs font-medium text-slate-700">Đã uống thuốc</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {todayCheckIn.medications.map((med, idx) => (
                            <span key={idx} className="px-2 py-0.5 bg-teal-100 text-teal-700 rounded text-xs">
                              {med}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Timestamp */}
                    <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-200">
                      <Clock className="w-3 h-3" />
                      <span>
                        Cập nhật lúc {new Date(todayCheckIn.timestamp).toLocaleTimeString('vi-VN', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg text-center">
                    <Heart className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p className="text-sm text-slate-600 mb-2 font-medium">
                      Chưa có dữ liệu hôm nay
                    </p>
                    <p className="text-xs text-slate-500">
                      Hoàn thành khảo sát hàng ngày để theo dõi sức khỏe
                    </p>
                  </div>
                )}
              </div>

              {/* Health Score */}
              <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-slate-900">
                    Điểm sức khỏe
                  </h3>
                  <Heart className="w-5 h-5 text-green-600" />
                </div>
                <div className="text-4xl font-bold text-green-600 mb-2">
                  {todayCheckIn 
                    ? `${Math.round(overallScore / 10)}/10`
                    : profileData.healthConditions.length === 0 ? "10/10" : "8.5/10"
                  }
                </div>
                <p className="text-sm text-slate-600">
                  {todayCheckIn 
                    ? "Dựa trên khảo sát hôm nay"
                    : `Tình trạng sức khỏe ${profileData.healthConditions.length === 0 ? "rất tốt" : "tốt"}. Tiếp tục duy trì!`
                  }
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}