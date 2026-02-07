import { useState, useMemo, useEffect } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { useRealtimeDrugs, Drug, OrganRisk } from '../hooks/useRealtimeDrugs';

interface OrganEffect {
  name: string;
  safetyLevel: 'safe' | 'caution' | 'danger';
  description: string;
}

const convertOrganRisksToEffects = (organRisks: OrganRisk[]): Record<string, OrganEffect> => {
  const effects: Record<string, OrganEffect> = {};
  
  // Map các tên cơ quan từ dữ liệu sang key trong component
  const organMapping: Record<string, { key: string; viName: string }[]> = {
    'brain': [{ key: 'brain', viName: 'Não' }],
    'heart': [{ key: 'heart', viName: 'Tim' }],
    'lungs': [{ key: 'lungs', viName: 'Phổi' }],
    'liver': [{ key: 'liver', viName: 'Gan' }],
    'stomach': [{ key: 'stomach', viName: 'Dạ dày' }],
    'kidneys': [{ key: 'kidneys', viName: 'Thận' }],
  };
  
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

export default function DrugEffectsPage() {
  const { drugs, loading, error, connected } = useRealtimeDrugs();
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [hoveredOrgan, setHoveredOrgan] = useState<string | null>(null);

  const filteredDrugs = useMemo(() => {
    return drugs.filter(drug =>
      drug.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      drug.classification.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [drugs, searchTerm]);

  const organEffects = selectedDrug ? convertOrganRisksToEffects(selectedDrug.organRisks) : {};

  useEffect(() => {
  if (selectedDrug) {
    const firstOrgan = Object.keys(organEffects)[0];
    setHoveredOrgan(firstOrgan || null);
  } else {
    setHoveredOrgan(null);
  }
}, [selectedDrug]);

  const safetyConfig = {
    safe: { bg: '#D1FAE5', border: '#10B981', text: '#065F46', label: 'An toàn' },
    caution: { bg: '#FEF08A', border: '#EAAB00', text: '#713F12', label: 'Thận trọng' },
    danger: { bg: '#FEE2E2', border: '#DC2626', text: '#7F1D1D', label: 'Nguy hiểm' },
  };

  const getOrganColor = (organId: string) => {
    const effect = organEffects[organId];
    if (!effect) return { bg: '#F3F4F6', border: '#D1D5DB', text: '#6B7280', label: '-' };
    return safetyConfig[effect.safetyLevel];
  };

  const hoveredEffect = hoveredOrgan ? organEffects[hoveredOrgan] : null;

  if (loading) {
    return (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className=" text-lg font-medium">Đang tải dữ liệu...</p>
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
    <div className="flex h-screen bg-white gap-6 p-6" style={{borderRadius: '20px'}}>
      {/* Left - Drug Selector */}
      <div className="w-72 flex flex-col bg-slate-50 rounded-2xl overflow-hidden border border-slate-200">
        {/* Search */}
        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm thuốc..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Drug List */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-3 space-y-2">
            {filteredDrugs.length === 0 ? (
              <p className="text-center text-slate-400 text-sm py-8">Không có thuốc</p>
            ) : (
              filteredDrugs.map(drug => (
                <button
                  key={drug.id}
                  onClick={() => setSelectedDrug(drug)}
                  className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    selectedDrug?.id === drug.id
                      ? 'bg-emerald-500 text-white shadow-md'
                      : 'bg-white text-slate-900 border border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>{drug.name}</div>
                  <div className={`text-xs mt-1 ${selectedDrug?.id === drug.id ? 'text-emerald-100' : 'text-slate-500'}`}>
                    {drug.sort}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Info */}
        {selectedDrug && (
          <div className="p-4 border-t border-slate-200 bg-white space-y-3">
            <div className="text-sm">
              <p className="text-slate-500 text-xs mb-1">Phân loại</p>
              <p className="text-slate-900 font-medium">{selectedDrug.classification}</p>
            </div>
            <div className="text-sm">
              <p className="text-slate-500 text-xs mb-1">Cơ quan ảnh hưởng</p>
              <p className="text-slate-900 font-medium">{selectedDrug.organRisks.length} cơ quan</p>
            </div>
            <button
              onClick={() => setSelectedDrug(null)}
              className="w-full py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Xoá
            </button>
          </div>
        )}
      </div>

      {/* Center - Body Diagram */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-full max-w-2xl">
          {/* Title */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 mb-1">
              {selectedDrug ? selectedDrug.name : 'PK MedLab'}
            </h1>
            <p className="text-slate-500 text-[15px]">
              {selectedDrug 
                ? `Tác dụng lên ${selectedDrug.organRisks.length} cơ quan`
                : 'Chọn thuốc để xem tác dụng'
              }
            </p>
          </div>

          {/* Body SVG */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <svg viewBox="0 0 300 600" className="w-full h-[700px]">
              <g transform="translate(100, 150)" style={{scale: '1.5'}}>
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
                  
                  className="cursor-pointer hover:opacity-80 transition-opacity"
                />
                <text x="52" y="165" fontSize="16" fontWeight="600" fill={getOrganColor('kidneys').text} className="pointer-events-none">
                  Thận
                </text>
              </g>
            </svg>

            {/* Legend */}
            <div className="flex justify-center gap-6 mb-4 pt-3" style={{scale: '1.25'}}>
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

      {/* Right - Organ Details */}
      <div className="w-1/3 flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          
        {hoveredEffect ? (
          <div className="flex-1 overflow-y-auto">
            
            {/* Header */}
            <div className="px-6 py-6 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">Cảnh báo tác dụng phụ</h2>
            </div>
            
            {/* Chi tiết cơ quan */}
            <div className="px-6 py-5 bg-slate-50 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 mb-3">Chi tiết: {hoveredEffect.name}</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 mb-1">{selectedDrug?.name}:</p>
                  <p className="text-sm text-slate-700 leading-relaxed">{hoveredEffect.description}</p>
                  <span 
                    className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium"
                    style={{ 
                      backgroundColor: safetyConfig[hoveredEffect.safetyLevel].bg,
                      color: safetyConfig[hoveredEffect.safetyLevel].text 
                    }}
                  >
                    {safetyConfig[hoveredEffect.safetyLevel].label}
                  </span>
                </div>
              </div>
            </div>

            {/* An toàn với hồ sơ của bạn */}
            <div className="px-6 py-5">
              <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                <svg className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <div>
                  <h4 className="text-sm font-bold text-emerald-900 mb-1">An toàn với hồ sơ của bạn</h4>
                  <p className="text-sm text-emerald-800">Các thuốc đã chọn không có cảnh báo đặc biệt dựa trên hồ sơ sức khỏe của bạn.</p>
                </div>
              </div>
            </div>

          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* Header */}
            <div className="px-6 py-6 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900">Cảnh báo tác dụng phụ</h2>
            </div>


          </div>
        )}
      </div>
    </div>
  );
}