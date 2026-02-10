import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, X, AlertCircle, CheckCircle, AlertTriangle, Activity, Shield, User, Heart, TrendingDown } from 'lucide-react';
import { useRealtimeDrugs, Drug, OrganRisk } from '../hooks/useRealtimeDrugs';
import { useUserProfile } from '../hooks/Useuserprofile';
import { useDrugAnalysis } from '../hooks/useDrugAnalysis';

interface OrganEffect {
  name: string;
  safetyLevel: 'safe' | 'caution' | 'danger';
  description: string;
  drugs?: string[];
}

interface Interaction {
  drug1: string;
  drug2: string;
  severity: 'safe' | 'caution' | 'danger';
  description: string;
}

interface OrganOverload {
  organ: string;
  organName: string;
  drugCount: number;
  drugs: string[];
  severityLevel: 'warning' | 'critical';
  recommendation: string;
}

const INTERACTION_DATABASE: Record<string, Record<string, Interaction>> = {
  'alcohol': {
    'aspirin': { drug1: 'Alcohol', drug2: 'Aspirin', severity: 'danger', description: 'Tăng nguy cơ chảy máu dạ dày. Tránh dùng kết hợp.' },
    'ibuprofen': { drug1: 'Alcohol', drug2: 'Ibuprofen', severity: 'danger', description: 'Tăng nguy cơ chảy máu và tổn thương dạ dày.' },
    'paracetamol': { drug1: 'Alcohol', drug2: 'Paracetamol', severity: 'caution', description: 'Tăng nguy cơ hỏng gan. Hạn chế dùng kết hợp.' },
  },
  'liver_disease': {
    'paracetamol': { drug1: 'Liver Disease', drug2: 'Paracetamol', severity: 'danger', description: 'Nguy hiểm với bệnh gan. Cần tư vấn bác sĩ.' },
  },
  'warfarin': {
    'aspirin': { drug1: 'Warfarin', drug2: 'Aspirin', severity: 'danger', description: 'Tăng nguy cơ chảy máu. Cần theo dõi sát sao.' },
  },
};

const convertOrganRisksToEffects = (organRisks: OrganRisk[]): Record<string, OrganEffect> => {
  const effects: Record<string, OrganEffect> = {};
  
  const organAliases: Record<string, string> = {
    'não': 'brain',
    'brain': 'brain',
    'tim': 'heart',
    'heart': 'heart',
    'phổi': 'lungs',
    'lungs': 'lungs',
    'gan': 'liver',
    'liver': 'liver',
    'dạ dày': 'stomach',
    'stomach': 'stomach',
    'thận': 'kidneys',
    'kidney': 'kidneys',
    'kidneys': 'kidneys',
  };
  
  const organViNames: Record<string, string> = {
    'brain': 'Não',
    'heart': 'Tim',
    'lungs': 'Phổi',
    'liver': 'Gan',
    'stomach': 'Dạ dày',
    'kidneys': 'Thận',
  };
  
  organRisks.forEach(risk => {
    const riskKeyLower = risk.organ.toLowerCase().trim();
    const matchedKey = organAliases[riskKeyLower];
    
    if (matchedKey) {
      effects[matchedKey] = {
        name: organViNames[matchedKey],
        safetyLevel: risk.riskLevel,
        description: risk.reason,
      };
    }
  });
  
  return effects;
};

export default function DrugAnalysis() {
  const { drugs, loading, error } = useRealtimeDrugs();
  const { profile } = useUserProfile();
  
  // States
  const [selectedDrugs, setSelectedDrugs] = useState<Drug[]>([]);
  const [hoveredOrgan, setHoveredOrgan] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDrugForAnalysis, setSelectedDrugForAnalysis] = useState<Drug | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Personalized analysis for selected drug
  const { analysis, loading: analysisLoading, hasWarnings } = useDrugAnalysis(selectedDrugForAnalysis);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredDrugs = useMemo(() => {
    return drugs.filter(drug =>
      drug.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !selectedDrugs.some(selected => selected.id === drug.id)
    );
  }, [drugs, searchTerm, selectedDrugs]);

  // Combined organ effects - BÂY GIỜ BAO GỒM CẢ THUỐC TRONG PROFILE
  const organEffects = useMemo(() => {
    // Kết hợp selectedDrugs với currentMedications từ profile
    const allDrugs = [...selectedDrugs];
    
    // Thêm thuốc từ profile vào danh sách phân tích
    if (profile?.currentMedications) {
      profile.currentMedications.forEach(med => {
        const drugInfo = drugs.find(d => d.id === med.drugId || d.name === med.name);
        if (drugInfo && !allDrugs.some(d => d.id === drugInfo.id)) {
          allDrugs.push(drugInfo);
        }
      });
    }
    
    if (allDrugs.length === 0) return {};
    
    const combined: Record<string, OrganEffect & { drugs: string[] }> = {};
    
    allDrugs.forEach(drug => {
      const effects = convertOrganRisksToEffects(drug.organRisks);
      
      Object.entries(effects).forEach(([organ, effect]) => {
        if (!combined[organ]) {
          combined[organ] = { 
            ...effect,
            drugs: [drug.name],
            description: `${drug.name}: ${effect.description}`
          };
        } else {
          const severityOrder: Record<string, number> = { 'safe': 1, 'caution': 2, 'danger': 3 };
          if (severityOrder[effect.safetyLevel] > severityOrder[combined[organ].safetyLevel]) {
            combined[organ].safetyLevel = effect.safetyLevel;
          }
          combined[organ].description += `\n\n${drug.name}: ${effect.description}`;
          combined[organ].drugs.push(drug.name);
        }
      });
    });
    
    return combined;
  }, [selectedDrugs, profile?.currentMedications, drugs]);

  // PHÂN TÍCH GÁNH NẶNG THUỐC
  const organOverloads = useMemo((): OrganOverload[] => {
    const overloads: OrganOverload[] = [];
    
    Object.entries(organEffects).forEach(([organ, effect]) => {
      if (effect.drugs && effect.drugs.length >= 2) {
        const severityLevel = effect.drugs.length >= 3 ? 'critical' : 'warning';
        
        overloads.push({
          organ,
          organName: effect.name,
          drugCount: effect.drugs.length,
          drugs: effect.drugs,
          severityLevel,
          recommendation: severityLevel === 'critical'
            ? `⚠️ CẢNH BÁO NGHIÊM TRỌNG: ${effect.drugs.length} loại thuốc cùng tác động lên ${effect.name}. Có thể gây quá tải và tổn thương cơ quan. Cần tham khảo bác sĩ ngay để điều chỉnh phác đồ điều trị.`
            : `⚠️ Lưu ý: ${effect.drugs.length} loại thuốc cùng tác động lên ${effect.name}. Nên theo dõi chức năng cơ quan và tham khảo bác sĩ/dược sĩ về liều lượng phù hợp.`
        });
      }
    });
    
    return overloads.sort((a, b) => {
      if (a.severityLevel === 'critical' && b.severityLevel !== 'critical') return -1;
      if (a.severityLevel !== 'critical' && b.severityLevel === 'critical') return 1;
      return b.drugCount - a.drugCount;
    });
  }, [organEffects]);

  useEffect(() => {
    if (selectedDrugs.length > 0) {
      const firstOrgan = Object.keys(organEffects)[0];
      setHoveredOrgan(firstOrgan || null);
      // Set first drug for personalized analysis
      setSelectedDrugForAnalysis(selectedDrugs[0]);
    } else {
      setHoveredOrgan(null);
      setSelectedDrugForAnalysis(null);
    }
  }, [selectedDrugs, organEffects]);

  const safetyConfig = {
    safe: { bg: '#D1FAE5', border: '#10B981', text: '#065F46', label: 'An toàn' },
    caution: { bg: '#FEF08A', border: '#EAAB00', text: '#713F12', label: 'Thận trọng' },
    danger: { bg: '#FEE2E2', border: '#DC2626', text: '#7F1D1D', label: 'Nguy hiểm' },
  };

  const getOrganColor = (organId: string) => {
    const effect = organEffects[organId];
    if (!effect) return { bg: '#F3F4F6', border: '#D1D5DB', text: '#6B7280', label: '-' };
    
    // Nếu có overload, ưu tiên màu cảnh báo
    const overload = organOverloads.find(o => o.organ === organId);
    if (overload) {
      return overload.severityLevel === 'critical' 
        ? { bg: '#FEE2E2', border: '#DC2626', text: '#7F1D1D', label: 'Quá tải' }
        : { bg: '#FEF08A', border: '#EAAB00', text: '#713F12', label: 'Cảnh báo' };
    }
    
    return safetyConfig[effect.safetyLevel];
  };

  const hoveredEffect = hoveredOrgan ? organEffects[hoveredOrgan] : null;

  // Drug management
  const addDrug = (drug: Drug) => {
    setSelectedDrugs([...selectedDrugs, drug]);
    setSearchTerm('');
    setIsSearchOpen(false);
  };

  const removeDrug = (drugId: string) => {
    setSelectedDrugs(selectedDrugs.filter(d => d.id !== drugId));
  };

  const getInteraction = (drug1: Drug, drug2: Drug): Interaction | null => {
    for (const tag of drug1.interactionTags) {
      if (INTERACTION_DATABASE[tag]?.[drug2.name.toLowerCase()]) {
        return INTERACTION_DATABASE[tag][drug2.name.toLowerCase()];
      }
    }
    for (const tag of drug2.interactionTags) {
      if (INTERACTION_DATABASE[tag]?.[drug1.name.toLowerCase()]) {
        return INTERACTION_DATABASE[tag][drug1.name.toLowerCase()];
      }
    }
    return null;
  };

  const interactions = useMemo(() => {
    const result: Interaction[] = [];
    for (let i = 0; i < selectedDrugs.length; i++) {
      for (let j = i + 1; j < selectedDrugs.length; j++) {
        const interaction = getInteraction(selectedDrugs[i], selectedDrugs[j]);
        if (interaction) {
          result.push(interaction);
        }
      }
    }
    return result;
  }, [selectedDrugs]);

  const hasDangerInteraction = interactions.some(i => i.severity === 'danger');
  const hasCautionInteraction = interactions.some(i => i.severity === 'caution');
  const hasCriticalOverload = organOverloads.some(o => o.severityLevel === 'critical');
  const hasWarningOverload = organOverloads.some(o => o.severityLevel === 'warning');

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-lg font-medium">Đang tải dữ liệu...</p>
        <p className="text-slate-500 text-sm mt-2">Vui lòng đợi trong giây lát</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-600 font-semibold mb-2">Lỗi tải dữ liệu</p>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-white gap-4 lg:gap-6 p-4 lg:p-6" style={{ borderRadius: '20px' }}>
      {/* Left Sidebar */}
      <div className="w-full lg:w-72 flex flex-col bg-slate-50 rounded-2xl overflow-hidden border border-slate-200 max-h-[500px] lg:max-h-none">
        {/* Search */}
        <div className="p-3 lg:p-4 border-b border-slate-200" ref={searchContainerRef}>
          <div className="relative">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm và thêm thuốc..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Dropdown */}
          {isSearchOpen && searchTerm && filteredDrugs.length > 0 && (
            <div className="absolute mt-2 bg-white border border-slate-200 rounded-lg shadow-lg z-50 max-h-50 overflow-y-auto w-[400px]">
              {filteredDrugs.slice(0, 8).map(drug => (
                <button
                  key={drug.id}
                  onClick={() => addDrug(drug)}
                  className="w-full text-left px-3 py-2 hover:bg-emerald-50 transition-colors border-b border-slate-100 last:border-b-0"
                >
                  <div className="font-medium text-slate-900 text-sm">{drug.name}</div>
                  <div className="text-xs text-slate-500">{drug.sort}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected Drugs */}
        <div className="flex-1 overflow-y-auto p-3">
          <p className="text-xs font-semibold text-slate-600 mb-3 px-1">
            Thuốc đã chọn ({selectedDrugs.length})
          </p>
          {selectedDrugs.length === 0 ? (
            <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 lg:p-6 text-center">
              <p className="text-slate-500 text-xs">Thêm thuốc để xem tác dụng và tương tác</p>
            </div>
          ) : (
            <div className="space-y-2">
              {selectedDrugs.map((drug, idx) => (
                <div
                  key={drug.id}
                  className={`flex items-center justify-between p-3 bg-white border rounded-lg hover:border-emerald-300 transition-colors cursor-pointer ${
                    selectedDrugForAnalysis?.id === drug.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200'
                  }`}
                  onClick={() => setSelectedDrugForAnalysis(drug)}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate">
                      {drug.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{drug.sort}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeDrug(drug.id);
                    }}
                    className="ml-2 p-1.5 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                  >
                    <X className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary */}
        {selectedDrugs.length >= 1 && (
          <div className="p-3 lg:p-4 border-t border-slate-200 bg-white space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="text-sm">
                <p className="text-slate-500 text-xs mb-1">Tổng số thuốc</p>
                <p className="text-slate-900 font-medium">{selectedDrugs.length} loại</p>
              </div>
              <div className="text-sm">
                <p className="text-slate-500 text-xs mb-1">Cơ quan ảnh hưởng</p>
                <p className="text-slate-900 font-medium">{Object.keys(organEffects).length} cơ quan</p>
              </div>
            </div>
            
            {/* Organ Overload Warning */}
            {organOverloads.length > 0 && (
              <div className={`rounded-lg p-3 text-white text-sm ${
                hasCriticalOverload ? 'bg-red-600' : 'bg-amber-600'
              }`}>
                <div className="flex items-center gap-2 mb-1">
                  <TrendingDown className="w-4 h-4" />
                  <span className="font-bold">
                    {hasCriticalOverload ? 'Quá tải nghiêm trọng' : 'Cảnh báo gánh nặng'}
                  </span>
                </div>
                <p className="text-xs opacity-90">
                  {organOverloads.length} cơ quan bị ảnh hưởng
                </p>
              </div>
            )}
            
            {selectedDrugs.length >= 2 && (
              <div className={`rounded-lg p-3 text-white text-sm ${
                hasDangerInteraction 
                  ? 'bg-red-600' 
                  : hasCautionInteraction 
                  ? 'bg-amber-600' 
                  : 'bg-green-600'
              }`}>
                <div className="flex items-center gap-2 mb-1">
                  {hasDangerInteraction ? (
                    <AlertCircle className="w-4 h-4" />
                  ) : hasCautionInteraction ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  <span className="font-bold">
                    {hasDangerInteraction ? 'Nguy hiểm' : hasCautionInteraction ? 'Thận trọng' : 'An toàn'}
                  </span>
                </div>
                <p className="text-xs opacity-90">
                  {interactions.length} tương tác phát hiện
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Center Content */}
      <div className="flex-1 flex flex-col order-last lg:order-none">
        <div className="flex flex-col items-center justify-center flex-1 py-6 lg:py-0">
          <div className="w-full max-w-2xl px-4 lg:px-0">
            {/* Title */}
            <div className="text-center mb-6 lg:mb-8">
              <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 mb-1">
                {selectedDrugs.length > 0 
                  ? `${selectedDrugs.length} Thuốc được phân tích`
                  : 'PK MedLab'
                }
              </h1>
              <p className="text-slate-500 text-sm lg:text-[15px]">
                {selectedDrugs.length > 0
                  ? `Ảnh hưởng tổng hợp lên ${Object.keys(organEffects).length} cơ quan`
                  : 'Thêm thuốc để xem tác dụng'
                }
              </p>
            </div>

            {/* Body SVG */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
              <svg viewBox="0 0 300 600" className="w-full h-[500px] sm:h-[600px] lg:h-[700px]">
                <g transform="translate(100, 150)" style={{ scale: '1.5' }}>
                  {/* Head */}
                  <circle cx="0" cy="-60" r="40" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="2" />

                  {/* Brain */}
                  <circle
                    cx="0"
                    cy="-68"
                    r="20"
                    fill={getOrganColor('brain').bg}
                    stroke={getOrganColor('brain').border}
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredOrgan('brain')}
                    onClick={() => setHoveredOrgan('brain')}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <text x="0" y="-35" fontSize="16" fontWeight="600" fill={getOrganColor('brain').text} textAnchor="middle" className="pointer-events-none">
                    Não
                  </text>

                  {/* Body */}
                  <rect x="-36" y="-18" width="72" height="175" rx="36" fill="#F9FAFB" stroke="#D1D5DB" strokeWidth="2" />

                  {/* Heart */}
                  <circle
                    cx="-14"
                    cy="18"
                    r="18"
                    fill={getOrganColor('heart').bg}
                    stroke={getOrganColor('heart').border}
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredOrgan('heart')}
                    onClick={() => setHoveredOrgan('heart')}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <text x="-60" y="25" fontSize="16" fontWeight="600" fill={getOrganColor('heart').text} className="pointer-events-none">
                    Tim
                  </text>

                  {/* Lungs */}
                  <ellipse
                    cx="-20"
                    cy="55"
                    rx="16"
                    ry="28"
                    fill={getOrganColor('lungs').bg}
                    stroke={getOrganColor('lungs').border}
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredOrgan('lungs')}
                    onClick={() => setHoveredOrgan('lungs')}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <ellipse
                    cx="20"
                    cy="55"
                    rx="16"
                    ry="28"
                    fill={getOrganColor('lungs').bg}
                    stroke={getOrganColor('lungs').border}
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredOrgan('lungs')}
                    onClick={() => setHoveredOrgan('lungs')}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <text x="48" y="62" fontSize="16" fontWeight="600" fill={getOrganColor('lungs').text} className="pointer-events-none">
                    Phổi
                  </text>

                  {/* Liver */}
                  <ellipse
                    cx="26"
                    cy="90"
                    rx="26"
                    ry="20"
                    fill={getOrganColor('liver').bg}
                    stroke={getOrganColor('liver').border}
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredOrgan('liver')}
                    onClick={() => setHoveredOrgan('liver')}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <text x="66" y="97" fontSize="16" fontWeight="600" fill={getOrganColor('liver').text} className="pointer-events-none">
                    Gan
                  </text>

                  {/* Stomach */}
                  <ellipse
                    cx="-14"
                    cy="105"
                    rx="18"
                    ry="24"
                    fill={getOrganColor('stomach').bg}
                    stroke={getOrganColor('stomach').border}
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredOrgan('stomach')}
                    onClick={() => setHoveredOrgan('stomach')}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <text x="-66" y="113" fontSize="16" fontWeight="600" fill={getOrganColor('stomach').text} className="pointer-events-none">
                    Dạ dày
                  </text>

                  {/* Kidneys */}
                  <ellipse
                    cx="-26"
                    cy="155"
                    rx="14"
                    ry="26"
                    fill={getOrganColor('kidneys').bg}
                    stroke={getOrganColor('kidneys').border}
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredOrgan('kidneys')}
                    onClick={() => setHoveredOrgan('kidneys')}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <ellipse
                    cx="26"
                    cy="155"
                    rx="14"
                    ry="26"
                    fill={getOrganColor('kidneys').bg}
                    stroke={getOrganColor('kidneys').border}
                    strokeWidth="2.5"
                    onMouseEnter={() => setHoveredOrgan('kidneys')}
                    onClick={() => setHoveredOrgan('kidneys')}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                  <text x="52" y="165" fontSize="16" fontWeight="600" fill={getOrganColor('kidneys').text} className="pointer-events-none">
                    Thận
                  </text>
                </g>
              </svg>

              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-4 lg:gap-6 mb-4 pt-3 px-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: safetyConfig.safe.bg, border: `2px solid ${safetyConfig.safe.border}` }} />
                  <span className="text-xs font-medium text-slate-700">An toàn</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: safetyConfig.caution.bg, border: `2px solid ${safetyConfig.caution.border}` }} />
                  <span className="text-xs font-medium text-slate-700">Thận trọng</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: safetyConfig.danger.bg, border: `2px solid ${safetyConfig.danger.border}` }} />
                  <span className="text-xs font-medium text-slate-700">Nguy hiểm</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Personalized Warnings */}
      <div className="w-full lg:w-1/3 flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm max-h-[600px] lg:max-h-none">
        <div className="flex-1 overflow-y-auto">
          {/* User Profile Info */}
          {profile && selectedDrugForAnalysis && (
            <div className="px-4 lg:px-6 py-3 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200">
              <div className="flex items-center gap-2 mb-2">
                <User className="w-4 h-4 text-emerald-700" />
                <p className="text-xs font-bold text-emerald-900">Phân tích cá nhân hóa</p>
              </div>
              <p className="text-xs text-emerald-700">
                Dựa trên hồ sơ của <span className="font-semibold">{profile.displayName || 'bạn'}</span>
              </p>
            </div>
          )}

          {/* CẢNH BÁO GÁNH NẶNG THUỐC - HIỂN THỊ TRƯỚC */}
          {organOverloads.length > 0 && (
            <div className="px-4 lg:px-6 py-4 lg:py-5 border-b border-slate-200">
              <h5 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-red-600" />
                Cảnh báo gánh nặng thuốc
              </h5>
              <div className="space-y-3">
                {organOverloads.map((overload, idx) => (
                  <div
                    key={idx}
                    className={`p-3 lg:p-4 rounded-lg border-l-4 ${
                      overload.severityLevel === 'critical'
                        ? 'bg-red-50 border-red-500'
                        : 'bg-amber-50 border-amber-500'
                    }`}
                  >
                    <div className="flex items-start gap-2 mb-2">
                      <TrendingDown className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                        overload.severityLevel === 'critical' ? 'text-red-600' : 'text-amber-600'
                      }`} />
                      <div className="flex-1">
                        <p className={`text-sm font-bold mb-1 ${
                          overload.severityLevel === 'critical' ? 'text-red-900' : 'text-amber-900'
                        }`}>
                          {overload.organName} ({overload.drugCount} thuốc)
                        </p>
                        <p className={`text-xs mb-2 ${
                          overload.severityLevel === 'critical' ? 'text-red-800' : 'text-amber-800'
                        }`}>
                          {overload.recommendation}
                        </p>
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-slate-700">Các thuốc:</p>
                          <div className="flex flex-wrap gap-1">
                            {overload.drugs.map((drugName, drugIdx) => (
                              <span
                                key={drugIdx}
                                className={`inline-block px-2 py-0.5 rounded text-xs ${
                                  overload.severityLevel === 'critical'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {drugName}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Organ Effects Section */}
          {hoveredEffect ? (
            <>
              <div className="px-4 lg:px-6 py-4 lg:py-6 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl lg:text-2xl font-bold text-slate-900">Chi tiết tác dụng</h2>
                  <button 
                    onClick={() => setHoveredOrgan(null)}
                    className="lg:hidden p-2 hover:bg-slate-100 rounded-lg"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>
              </div>
              
              <div className="px-4 lg:px-6 py-4 lg:py-5 bg-slate-50 border-b border-slate-200">
                <h3 className="text-base font-bold text-slate-900 mb-3">{hoveredEffect.name}</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{hoveredEffect.description}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <span 
                        className="inline-block px-3 py-1 rounded-full text-xs font-medium"
                        style={{ 
                          backgroundColor: safetyConfig[hoveredEffect.safetyLevel].bg,
                          color: safetyConfig[hoveredEffect.safetyLevel].text 
                        }}
                      >
                        {safetyConfig[hoveredEffect.safetyLevel].label}
                      </span>
                      {hoveredEffect.drugs && (
                        <span className="text-xs text-slate-500">
                          ({hoveredEffect.drugs.length} thuốc)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* PERSONALIZED ANALYSIS SECTION */}
              {analysisLoading ? (
                <div className="px-4 lg:px-6 py-8 text-center">
                  <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                  <p className="text-xs text-slate-500">Đang phân tích hồ sơ...</p>
                </div>
              ) : analysis ? (
                <div className="px-4 lg:px-6 py-4 lg:py-5 border-b border-slate-200">
                  {/* Overall Safety */}
                  <div className={`rounded-lg p-3 lg:p-4 mb-4 ${
                    analysis.safetyOverview.overallRiskLevel === 'critical' ? 'bg-red-50 border-2 border-red-300' :
                    analysis.safetyOverview.overallRiskLevel === 'danger' ? 'bg-orange-50 border-2 border-orange-300' :
                    analysis.safetyOverview.overallRiskLevel === 'caution' ? 'bg-yellow-50 border-2 border-yellow-300' :
                    'bg-green-50 border-2 border-green-300'
                  }`}>
                    <div className="flex items-start gap-3">
                      {analysis.safetyOverview.overallRiskLevel === 'critical' || analysis.safetyOverview.overallRiskLevel === 'danger' ? (
                        <AlertCircle className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                          analysis.safetyOverview.overallRiskLevel === 'critical' ? 'text-red-600' : 'text-orange-600'
                        }`} />
                      ) : analysis.safetyOverview.overallRiskLevel === 'caution' ? (
                        <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                      ) : (
                        <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      )}
                      <div className="flex-1">
                        <h4 className={`text-sm font-bold mb-1 ${
                          analysis.safetyOverview.overallRiskLevel === 'critical' ? 'text-red-900' :
                          analysis.safetyOverview.overallRiskLevel === 'danger' ? 'text-orange-900' :
                          analysis.safetyOverview.overallRiskLevel === 'caution' ? 'text-yellow-900' :
                          'text-green-900'
                        }`}>
                          {analysis.safetyOverview.canUse ? 'Có thể sử dụng' : 'Không nên sử dụng'}
                        </h4>
                        <p className={`text-xs leading-relaxed ${
                          analysis.safetyOverview.overallRiskLevel === 'critical' ? 'text-red-800' :
                          analysis.safetyOverview.overallRiskLevel === 'danger' ? 'text-orange-800' :
                          analysis.safetyOverview.overallRiskLevel === 'caution' ? 'text-yellow-800' :
                          'text-green-800'
                        }`}>
                          {analysis.safetyOverview.generalRecommendation}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Warning Counts */}
                  {hasWarnings && (
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="text-center p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <p className="text-lg font-bold text-red-600">{analysis.safetyOverview.warningCount.allergies}</p>
                        <p className="text-[10px] text-slate-600">Dị ứng</p>
                      </div>
                      <div className="text-center p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <p className="text-lg font-bold text-orange-600">{analysis.safetyOverview.warningCount.interactions}</p>
                        <p className="text-[10px] text-slate-600">Tương tác</p>
                      </div>
                      <div className="text-center p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <p className="text-lg font-bold text-amber-600">{analysis.safetyOverview.warningCount.contraindications}</p>
                        <p className="text-[10px] text-slate-600">Chống chỉ định</p>
                      </div>
                    </div>
                  )}

                  {/* Allergy Warnings */}
                  {analysis.allergyWarnings.length > 0 && (
                    <div className="mb-4">
                      <h5 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                        Cảnh báo dị ứng
                      </h5>
                      <div className="space-y-2">
                        {analysis.allergyWarnings.map((warning, idx) => (
                          <div key={idx} className="p-3 bg-red-50 border-l-4 border-red-500 rounded-r-lg">
                            <p className="text-xs font-bold text-red-900 mb-1">
                              ⚠️ Dị ứng với: {warning.allergen}
                            </p>
                            <p className="text-xs text-red-800 leading-relaxed">{warning.recommendation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Drug Interactions */}
                  {analysis.drugInteractions.length > 0 && (
                    <div className="mb-4">
                      <h5 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-orange-600" />
                        Tương tác với thuốc đang dùng
                      </h5>
                      <div className="space-y-2">
                        {analysis.drugInteractions.map((interaction, idx) => (
                          <div 
                            key={idx} 
                            className={`p-3 rounded-lg border-l-4 ${
                              interaction.severityLevel === 'severe' || interaction.severityLevel === 'major'
                                ? 'bg-red-50 border-red-500'
                                : 'bg-orange-50 border-orange-500'
                            }`}
                          >
                            <p className="text-xs font-bold text-slate-900 mb-1">
                              💊 {interaction.interactingDrugName}
                            </p>
                            <p className="text-xs text-slate-700 mb-2">{interaction.effect}</p>
                            <p className="text-xs text-slate-600 italic">{interaction.recommendation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Contraindications */}
                  {analysis.contraindicationWarnings.length > 0 && (
                    <div className="mb-4">
                      <h5 className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5 text-amber-600" />
                        Cảnh báo với tình trạng sức khỏe
                      </h5>
                      <div className="space-y-2">
                        {analysis.contraindicationWarnings.map((warning, idx) => (
                          <div 
                            key={idx} 
                            className={`p-3 rounded-lg border-l-4 ${
                              warning.severityLevel === 'absolute_contraindicated'
                                ? 'bg-red-50 border-red-500'
                                : warning.severityLevel === 'contraindicated'
                                ? 'bg-orange-50 border-orange-500'
                                : 'bg-yellow-50 border-yellow-500'
                            }`}
                          >
                            <p className="text-xs font-bold text-slate-900 mb-1">
                              🏥 {warning.condition}
                            </p>
                            <p className="text-xs text-slate-700 mb-2">{warning.reason}</p>
                            <p className="text-xs text-slate-600 italic">{warning.recommendation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : profile && selectedDrugForAnalysis ? (
                <div className="px-4 lg:px-6 py-4 lg:py-5 border-b border-slate-200">
                  <div className="flex items-start gap-3 p-3 lg:p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <CheckCircle className="w-4 lg:w-5 h-4 lg:h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="text-xs lg:text-sm font-bold text-emerald-900 mb-1">An toàn với hồ sơ của bạn</h4>
                      <p className="text-xs lg:text-sm text-emerald-800">Không phát hiện cảnh báo đặc biệt dựa trên hồ sơ sức khỏe của bạn.</p>
                    </div>
                  </div>
                </div>
              ) : null}
            </>
          ) : selectedDrugs.length > 0 ? (
            <>
              <div className="px-4 lg:px-6 py-4 lg:py-6 border-b border-slate-200">
                <h2 className="text-xl lg:text-2xl font-bold text-slate-900">Chi tiết phân tích</h2>
              </div>
              <div className="flex items-center justify-center py-12 lg:py-16">
                <p className="text-slate-400 text-sm text-center px-4">
                  <span className="hidden lg:inline">Di chuột qua</span>
                  <span className="lg:hidden">Chạm vào</span>
                  {' '}các cơ quan để xem chi tiết
                </p>
              </div>
            </>
          ) : null}

          {/* Interactions Section */}
          {selectedDrugs.length >= 2 && (
            <>
              <div className="px-4 lg:px-6 py-4 lg:py-5 bg-slate-50 border-y border-slate-200">
                <h3 className="text-base lg:text-lg font-bold text-slate-900 mb-3">Tương tác thuốc</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white rounded-lg p-3 text-center border border-slate-200">
                    <p className="text-xl lg:text-2xl font-bold text-slate-900">{selectedDrugs.length}</p>
                    <p className="text-xs text-slate-600 mt-1">Thuốc</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 text-center border border-slate-200">
                    <p className="text-xl lg:text-2xl font-bold text-slate-900">{interactions.length}</p>
                    <p className="text-xs text-slate-600 mt-1">Tương tác</p>
                  </div>
                </div>

                {interactions.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between p-2 bg-red-50 rounded-lg border border-red-200">
                      <span className="text-xs font-medium text-red-900">Nguy hiểm</span>
                      <span className="text-sm font-bold text-red-900">
                        {interactions.filter(i => i.severity === 'danger').length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-amber-50 rounded-lg border border-amber-200">
                      <span className="text-xs font-medium text-amber-900">Thận trọng</span>
                      <span className="text-sm font-bold text-amber-900">
                        {interactions.filter(i => i.severity === 'caution').length}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Interaction Details */}
              {interactions.length > 0 ? (
                <div className="px-4 lg:px-6 py-4 lg:py-5">
                  <h4 className="text-sm font-bold text-slate-900 mb-3">Chi tiết tương tác</h4>
                  <div className="space-y-3">
                    {interactions.map((interaction, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-lg border-l-4 ${
                          interaction.severity === 'danger'
                            ? 'bg-red-50 border-red-500'
                            : 'bg-amber-50 border-amber-500'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {interaction.severity === 'danger' ? (
                            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-900 mb-1">
                              {interaction.drug1} + {interaction.drug2}
                            </p>
                            <p className="text-xs text-slate-700 leading-relaxed">{interaction.description}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-xs text-blue-900 leading-relaxed">
                      <strong>Lưu ý:</strong> Luôn tham khảo ý kiến bác sĩ hoặc dược sĩ trước khi dùng kết hợp thuốc.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="px-4 lg:px-6 py-4 lg:py-5">
                  <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-green-900 mb-1">Không phát hiện tương tác</h4>
                      <p className="text-xs text-green-800">Các thuốc đã chọn không có tương tác nguy hiểm đã biết.</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Empty State */}
          {selectedDrugs.length === 0 && (
            <div className="flex items-center justify-center py-16 lg:py-20">
              <div className="text-center">
                <Activity className="w-10 lg:w-12 h-10 lg:h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">Thêm thuốc để bắt đầu phân tích</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}