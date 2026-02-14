import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useRealtimeDrugs } from '../hooks/useRealtimeDrugs';
import { ROUTES } from '../router/routes';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, 
  X, 
  Plus,
  AlertCircle,
  Moon,
  Zap,
  Activity as ActivityIcon,
  Heart,
  UtensilsCrossed,
  Pill,
  Search,
  Clock,
} from 'lucide-react';

interface DailyCheckIn {
  date: string;
  metrics: {
    sleep: number;
    stress: number;
    activity: number;
  };
  nutrition: {
    properMeals: boolean;
    spicyOily: boolean;
    lateNight: boolean;
  };
  medications: Array<{
    name: string;
    time: string;
  }>;
  timestamp: string;
}

interface OverviewSectionProps {
  medicationCount: number;
  onNavigate: (section: string) => void;
}

interface HealthSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  gradientType: 'good' | 'mid' | 'low';
  icon: React.ReactNode;
}

const HealthSlider = ({ label, value, onChange, gradientType, icon }: HealthSliderProps) => {
  const [isDragging, setIsDragging] = useState(false);

  const gradients = {
    good: 'from-emerald-400 to-teal-500',
    mid: 'from-amber-400 to-orange-500',
    low: 'from-rose-400 to-red-500',
  };

  const borderColors = {
    good: '#14b8a6',
    mid: '#f59e0b', 
    low: '#f43f5e',
  };

  return (
    <div className="py-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-sl font-semibold text-slate-700">{label}</span>
        </div>
        <span className="text-2xl font-bold text-slate-900">{value}%</span>
      </div>
      
      {/* Slider container */}
      <div className="relative h-3">
        {/* Background track */}
        <div className="absolute inset-0 bg-slate-100 rounded-full" />
        
        {/* Filled portion with gradient - positioned behind thumb */}
        <motion.div
          className={`absolute left-0 top-0 h-full bg-gradient-to-r ${gradients[gradientType]} rounded-full pointer-events-none`}
          initial={false}
          animate={{ width: `${value}%` }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
        
        {/* Thumb positioned at the end of the bar */}
        <motion.div
          className="absolute top-1/2 -translate-y-1/2 pointer-events-none z-10"
          initial={false}
          animate={{ left: `${value}%` }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          style={{ marginLeft: '-10px' }} // Center the 20px thumb
        >
          <div
            className={`w-5 h-5 rounded-full bg-white shadow-lg border-3 transition-transform ${
              isDragging ? 'scale-125' : 'scale-100'
            }`}
            style={{
              borderWidth: '3px',
              borderStyle: 'solid',
              borderColor: borderColors[gradientType],
              boxShadow: isDragging 
                ? '0 3px 12px rgba(0, 0, 0, 0.3)' 
                : '0 2px 8px rgba(0, 0, 0, 0.2)',
            }}
          />
        </motion.div>
        
        {/* Invisible input slider for interaction */}
        <input
          type="range"
          min="0"
          max="100"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onTouchStart={() => setIsDragging(true)}
          onTouchEnd={() => setIsDragging(false)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
          style={{
            WebkitAppearance: 'none',
            MozAppearance: 'none',
          }}
        />
      </div>
    </div>
  );
};

export function OverviewSection({ medicationCount, onNavigate }: OverviewSectionProps) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { drugs } = useRealtimeDrugs();
  const drugDatabaseCount = drugs.length;

  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [hasCheckedInToday, setHasCheckedInToday] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCheckInReminder, setShowCheckInReminder] = useState(false);

  // Form states
  const [metrics, setMetrics] = useState({
    sleep: 70,
    stress: 45,
    activity: 35,
  });

  const [nutrition, setNutrition] = useState({
    properMeals: true,
    spicyOily: false,
    lateNight: false,
  });

  // Medication state with time
  const [userMedications, setUserMedications] = useState<Array<{ name: string; time: string }>>([]);
  const [showMedicationSearch, setShowMedicationSearch] = useState(false);
  const [medicationSearchTerm, setMedicationSearchTerm] = useState('');

  // Check if user has checked in today
  useEffect(() => {
    async function checkTodayCheckIn() {
      if (!currentUser) return;

      try {
        setLoading(true);
        const today = new Date().toISOString().split('T')[0];
        const checkInDocRef = doc(db, 'users', currentUser.uid, 'dailyCheckIns', today);
        const checkInDoc = await getDoc(checkInDocRef);

        if (checkInDoc.exists()) {
          setHasCheckedInToday(true);
          setShowCheckInReminder(false);
        } else {
          // Load user's medications from profile
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const data = userDoc.data();
            const medications = data.currentMedications || [];
            // Load with existing time from profile
            setUserMedications(medications.map((m: any) => ({
              name: m.name,
              time: m.time || 'Buổi sáng' // Default time if not set
            })));
          }
          
          // Show reminder banner instead of auto-opening modal
          setShowCheckInReminder(true);
        }
      } catch (error) {
        console.error('Error checking daily check-in:', error);
      } finally {
        setLoading(false);
      }
    }

    checkTodayCheckIn();
  }, [currentUser]);

  const handleUpdateMetric = (key: keyof typeof metrics, value: number) => {
    setMetrics(prev => ({ ...prev, [key]: value }));
  };

  const getGradient = (val: number, inverse = false): 'good' | 'mid' | 'low' => {
    if (inverse) {
      if (val < 33) return 'good';
      if (val < 66) return 'mid';
      return 'low';
    }
    if (val > 66) return 'good';
    if (val > 33) return 'mid';
    return 'low';
  };

  const filteredDrugs = drugs
    .filter(drug =>
      drug.name.toLowerCase().includes(medicationSearchTerm.toLowerCase())
    )
    .slice(0, 5);

  const addMedication = (drugName: string) => {
    if (!userMedications.some(m => m.name === drugName)) {
      setUserMedications([...userMedications, { name: drugName, time: 'Buổi sáng' }]);
    }
    setMedicationSearchTerm('');
    setShowMedicationSearch(false);
  };

  const removeMedication = (index: number) => {
    setUserMedications(prev => prev.filter((_, i) => i !== index));
  };

  const updateMedicationTime = (index: number, time: string) => {
    setUserMedications(prev => prev.map((med, i) => 
      i === index ? { ...med, time } : med
    ));
  };

  const handleSubmitCheckIn = async () => {
    if (!currentUser) return;

    try {
      setSaving(true);
      const today = new Date().toISOString().split('T')[0];
      const checkInData: DailyCheckIn = {
        date: today,
        metrics,
        nutrition,
        medications: userMedications,
        timestamp: new Date().toISOString(),
      };

      const checkInDocRef = doc(db, 'users', currentUser.uid, 'dailyCheckIns', today);
      await setDoc(checkInDocRef, checkInData);

      // Sync medications to profile WITH TIME
      if (userMedications.length > 0) {
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const existingMeds = userDoc.data().currentMedications || [];
          const existingMedMap = new Map(existingMeds.map((m: any) => [m.name, m]));
          
          // Update existing medications with new time or add new ones
          const updatedMeds = userMedications.map(med => {
            const existing = existingMedMap.get(med.name);
            if (existing) {
              // Update existing medication with new time
              return {
                ...existing,
                time: med.time,
              };
            } else {
              // Add new medication
              const drug = drugs.find(d => d.name === med.name);
              return {
                drugId: drug?.id || '',
                name: med.name,
                time: med.time,
                dateAdded: new Date().toISOString(),
              };
            }
          });
          
          // Merge with medications not in today's check-in
          const checkInMedNames = new Set(userMedications.map(m => m.name));
          const otherMeds = existingMeds.filter((m: any) => !checkInMedNames.has(m.name));
          
          await updateDoc(userDocRef, {
            currentMedications: [...updatedMeds, ...otherMeds],
          });
        }
      }

      setHasCheckedInToday(true);
      setShowCheckInModal(false);
      setShowCheckInReminder(false);
    } catch (error) {
      console.error('Error submitting check-in:', error);
      alert('Không thể lưu thông tin. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Daily Check-In Modal */}
      <AnimatePresence>
        {showCheckInModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sl flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="p-8">
                {/* Header */}
                <div className="text-center mb-8 relative">
                  {/* Close button */}
                  <button
                    onClick={() => setShowCheckInModal(false)}
                    style={{borderRadius: '20px'}}
                    className="absolute -top-2 -right-2 w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-full flex items-center justify-center transition-colors group"
                  >
                    <X className="w-5 h-5 text-slate-600 group-hover:text-slate-900" />
                  </button>

                  <div className="w-16 h-16 bg-gradient-to-br from-teal-400 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Heart className="w-8 h-8 text-white" />
                  </div>
                  <h2 className="text-3xl font-bold text-slate-900 mb-2">Khảo sát hàng ngày</h2>
                  <p className="text-slate-500">Cập nhật trạng thái sức khỏe của bạn hôm nay</p>
                </div>

                {/* Health Metrics */}
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-slate-900 mb-4">Chỉ số sức khỏe</h3>
                  <div className="space-y-2">
                    <HealthSlider
                      label="Giấc ngủ"
                      value={metrics.sleep}
                      onChange={(v) => handleUpdateMetric('sleep', v)}
                      gradientType={getGradient(metrics.sleep)}
                      icon={<Moon className="w-5 h-5 text-slate-600" />}
                    />
                    <HealthSlider
                      label="Căng thẳng"
                      value={metrics.stress}
                      onChange={(v) => handleUpdateMetric('stress', v)}
                      gradientType={getGradient(metrics.stress, true)}
                      icon={<Zap className="w-5 h-5 text-slate-600" />}
                    />
                    <HealthSlider
                      label="Vận động"
                      value={metrics.activity}
                      onChange={(v) => handleUpdateMetric('activity', v)}
                      gradientType={getGradient(metrics.activity)}
                      icon={<ActivityIcon className="w-5 h-5 text-slate-600" />}
                    />
                  </div>
                </div>

                {/* Nutrition */}
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <UtensilsCrossed className="w-5 h-5 text-slate-600" />
                    Ăn uống hôm nay
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => setNutrition({ ...nutrition, properMeals: !nutrition.properMeals })}
                      className={`px-5 py-2.5 text-sl font-medium transition-all ${
                        nutrition.properMeals
                          ? 'bg-sky-100 text-sky-700 border-2 border-sky-300'
                          : 'bg-slate-100 text-slate-500 border-2 border-transparent'
                      }`}
                      style={{borderRadius: '20px'}}
                    >
                      Ăn đúng bữa
                    </button>
                    <button
                      onClick={() => setNutrition({ ...nutrition, spicyOily: !nutrition.spicyOily })}
                      className={`px-5 py-2.5 text-sl font-medium transition-all ${
                        nutrition.spicyOily
                          ? 'bg-red-100 text-red-700 border-2 border-red-300'
                          : 'bg-slate-100 text-slate-500 border-2 border-transparent'
                      }`}
                      style={{borderRadius: '20px'}}
                    >
                      Ăn cay / dầu
                    </button>
                    <button
                      onClick={() => setNutrition({ ...nutrition, lateNight: !nutrition.lateNight })}
                      className={`px-5 py-2.5 text-sl font-medium transition-all ${
                        nutrition.lateNight
                          ? 'bg-amber-100 text-amber-700 border-2 border-amber-300'
                          : 'bg-slate-100 text-slate-500 border-2 border-transparent'
                      }`}
                      style={{borderRadius: '20px'}}
                    >
                      Ăn muộn
                    </button>
                  </div>
                </div>

                {/* Medications WITH TIME SELECTION */}
                <div className="mb-8">
                  <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Pill className="w-5 h-5 text-slate-600" />
                    Thuốc đã uống hôm nay
                  </h3>
                  
                  {showMedicationSearch ? (
                    <div className="mb-4">
                      <div className="relative mb-2">
                        <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Tìm kiếm thuốc..."
                          value={medicationSearchTerm}
                          onChange={(e) => setMedicationSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                          autoFocus
                        />
                      </div>
                      {medicationSearchTerm && (
                        <div className="bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                          {filteredDrugs.map(drug => (
                            <button
                              key={drug.id}
                              onClick={() => addMedication(drug.name)}
                              className="w-full text-left px-4 py-2 hover:bg-teal-50 transition-colors"
                            >
                              <p className="font-medium text-slate-900">{drug.name}</p>
                              <p className="text-xs text-slate-500">{drug.classification}</p>
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        onClick={() => {
                          setShowMedicationSearch(false);
                          setMedicationSearchTerm('');
                        }}
                        className="mt-2 text-sl text-slate-600 hover:text-slate-900"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {userMedications.map((med, index) => (
                        <div
                          key={index}
                          className="bg-teal-50 border border-teal-200 rounded-lg p-4"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3 flex-1">
                              <Pill className="w-5 h-5 text-teal-600 flex-shrink-0" />
                              <span className="font-semibold text-teal-900">{med.name}</span>
                            </div>
                            <button
                              onClick={() => removeMedication(index)}
                              className="p-1 hover:bg-teal-200 rounded transition-colors"
                            >
                              <X className="w-4 h-4 text-teal-700" />
                            </button>
                          </div>
                          
                          {/* Time Selection */}
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-teal-600 flex-shrink-0" />
                            <select
                              value={med.time}
                              onChange={(e) => updateMedicationTime(index, e.target.value)}
                              className="flex-1 px-3 py-2 bg-white border border-teal-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                            >
                              <option value="Buổi sáng">Buổi sáng</option>
                              <option value="Buổi trưa">Buổi trưa</option>
                              <option value="Buổi tối">Buổi tối</option>
                              <option value="Trước bữa ăn">Trước bữa ăn</option>
                              <option value="Sau bữa ăn">Sau bữa ăn</option>
                              <option value="Trước khi ngủ">Trước khi ngủ</option>
                              <option value="Khi cần">Khi cần</option>
                            </select>
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() => setShowMedicationSearch(true)}
                        className="w-full bg-slate-100 border-2 border-dashed border-slate-300 text-slate-600 px-4 py-3 rounded-lg text-sl font-medium flex items-center justify-center gap-2 hover:bg-slate-200 transition-colors"
                      >
                        <Plus className="w-5 h-5" />
                        Thêm thuốc
                      </button>
                    </div>
                  )}
                </div>

                {/* Info Box */}
                <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sl text-blue-900 font-medium mb-1">Lưu ý</p>
                      <p className="text-xs text-blue-800">
                        Thông tin này sẽ được sử dụng để phân tích xu hướng sức khỏe của bạn. 
                        Thời gian uống thuốc sẽ được cập nhật vào hồ sơ của bạn.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={handleSubmitCheckIn}
                    disabled={saving}
                    style={{borderRadius: '20px'}}
                    className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white py-4 font-bold text-lg flex items-center justify-center gap-2 hover:from-teal-600 hover:to-cyan-600 transition-all disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Đang lưu...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        Xác nhận
                      </>
                    )}
                  </button>
                </div>

                <p className="text-center text-xs text-slate-500 mt-4">
                  Bạn sẽ không thể chỉnh sửa sau khi xác nhận
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="max-w-8xl">
        {/* Daily Check-in Reminder Banner */}
        {showCheckInReminder && !hasCheckedInToday && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-6 bg-gradient-to-r from-teal-50 to-cyan-50 border-2 border-teal-200 rounded-2xl shadow-sl"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-14 h-14 bg-gradient-to-br from-teal-400 to-cyan-500 rounded-2xl flex items-center justify-center flex-shrink-0">
                  <Heart className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-teal-900 text-lg mb-1">
                    📋 Bạn chưa hoàn thành khảo sát hôm nay
                  </p>
                  <p className="text-sl text-teal-700">
                    Dành 2 phút để cập nhật tình trạng sức khỏe và nhận được tư vấn chính xác hơn
                  </p>
                </div>
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <button
                  onClick={() => setShowCheckInModal(true)}
                  style={{borderRadius: '20px'}}
                  className="px-6 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white transition-all text-sl font-bold shadow-md hover:shadow-lg"
                >
                  Làm khảo sát ngay
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Check-in Status Banner */}
        {hasCheckedInToday && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-green-50 border border-green-200 rounded-2xl"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-green-600" />
              <div>
                <p className="font-semibold text-green-900">Đã hoàn thành khảo sát hôm nay</p>
                <p className="text-sl text-green-700">Cảm ơn bạn đã cập nhật trạng thái sức khỏe!</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Welcome Card */}
        <div className="mb-8 p-8 bg-gradient-to-br from-[#E0FDFA] to-[#CCFBF1] rounded-3xl border border-[#99F6E4]">
          <div className="flex items-start gap-6">
            <div className="text-6xl">👨‍⚕️</div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-[#0F766E] mb-3">
                Chào mừng bạn đến với PK MedLab
              </h2>
              <p className="text-[#0F766E] mb-4 leading-relaxed">
                Trợ lý an toàn dược phẩm cá nhân dành cho mọi người. <br />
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
            <p className="text-sl text-[#64748B]">
              Số lượng thuốc trong danh sách của bạn
            </p>
            {medicationCount > 0 && (
              <button
                onClick={() => onNavigate('medications')}
                className="mt-4 text-sl text-[#14B8A6] hover:text-[#0F766E] font-semibold"
              >
                Xem danh sách →
              </button>
            )}
          </div>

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
            <p className="text-sl text-[#64748B]">
              Thông tin chi tiết về các loại thuốc phổ biến
            </p>
            <button
              onClick={() => navigate(ROUTES.SEARCH)}
              className="mt-4 text-sl text-[#14B8A6] hover:text-[#0F766E] font-semibold"
            >
              Tra cứu ngay →
            </button>
          </div>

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
            <p className="text-sl text-[#64748B]">
              Những điều cần biết khi sử dụng thuốc
            </p>
            <button
              onClick={() => navigate(ROUTES.WARNING)}
              className="mt-4 text-sl text-[#14B8A6] hover:text-[#0F766E] font-semibold"
            >
              Tìm hiểu thêm →
            </button>
          </div>
        </div>

        {/* Quick Access Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="text-4xl">🔍</div>
              <div>
                <h3 className="font-bold text-[#0F172A] mb-2">
                  Tra cứu thông tin thuốc
                </h3>
                <p className="text-sl text-[#64748B] mb-4">
                  Tìm kiếm thông tin chi tiết về thuốc bao gồm liều dùng, tác dụng phụ, 
                  chống chỉ định, và tương tác thuốc.
                </p>
              </div>
            </div>
            <ul className="space-y-2 mb-4">
              <li className="flex items-start gap-2 text-sl text-[#64748B]">
                <span className="text-[#16A34A] mt-0.5">✓</span>
                <span>Tìm kiếm theo tên thuốc hoặc triệu chứng</span>
              </li>
              <li className="flex items-start gap-2 text-sl text-[#64748B]">
                <span className="text-[#16A34A] mt-0.5">✓</span>
                <span>Lọc theo độ tuổi phù hợp</span>
              </li>
              <li className="flex items-start gap-2 text-sl text-[#64748B]">
                <span className="text-[#16A34A] mt-0.5">✓</span>
                <span>Xem thông tin chi tiết và cảnh báo</span>
              </li>
            </ul>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="text-4xl">📝</div>
              <div>
                <h3 className="font-bold text-[#0F172A] mb-2">
                  Quản lý thuốc đang dùng
                </h3>
                <p className="text-sl text-[#64748B] mb-4">
                  Theo dõi danh sách các loại thuốc bạn đang sử dụng và kiểm tra 
                  tương tác thuốc nguy hiểm.
                </p>
              </div>
            </div>
            <ul className="space-y-2 mb-4">
              <li className="flex items-start gap-2 text-sl text-[#64748B]">
                <span className="text-[#16A34A] mt-0.5">✓</span>
                <span>Lưu danh sách thuốc đang dùng</span>
              </li>
              <li className="flex items-start gap-2 text-sl text-[#64748B]">
                <span className="text-[#16A34A] mt-0.5">✓</span>
                <span>Cảnh báo về mức độ an toàn</span>
              </li>
              <li className="flex items-start gap-2 text-sl text-[#64748B]">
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
              <p className="text-sl text-yellow-800">
                Thông tin trên hệ thống này chỉ mang tính chất tham khảo cho mục đích học tập. 
                Không tự ý điều trị. Luôn tham khảo ý kiến bác sĩ hoặc dược sĩ trước khi sử dụng 
                bất kỳ loại thuốc nào.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}