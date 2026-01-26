import { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X, AlertCircle, CheckCircle, AlertTriangle } from 'lucide-react';
import { useRealtimeDrugs } from '../hooks/useRealtimeDrugs';

interface Drug {
  id: string;
  name: string;
  classification: string;
  sort: string;
  safetyLevel: "safe" | "caution" | "danger";
  interactionTags: string[];
}

interface Interaction {
  drug1: string;
  drug2: string;
  severity: 'safe' | 'caution' | 'danger';
  description: string;
}

const INTERACTION_DATABASE: Record<string, Record<string, Interaction>> = {
  'alcohol': {
    'aspirin': { drug1: 'Alcohol', drug2: 'Aspirin', severity: 'danger', description: 'Tăng nguy hiểm chảy máu dạ dày. Tránh dùng kết hợp.' },
    'ibuprofen': { drug1: 'Alcohol', drug2: 'Ibuprofen', severity: 'danger', description: 'Tăng nguy hiểm chảy máu và tổn thương dạ dày.' },
    'paracetamol': { drug1: 'Alcohol', drug2: 'Paracetamol', severity: 'caution', description: 'Tăng nguy hiểm hỏng gan. Hạn chế dùng kết hợp.' },
  },
  'liver_disease': {
    'paracetamol': { drug1: 'Liver Disease', drug2: 'Paracetamol', severity: 'danger', description: 'Nguy hiểm với bệnh gan. Cần tư vấn bác sĩ.' },
  },
  'warfarin': {
    'aspirin': { drug1: 'Warfarin', drug2: 'Aspirin', severity: 'danger', description: 'Tăng nguy hiểm chảy máu. Cần theo dõi sát sao.' },
  },
};

export default function DrugInteractionPage() {
  const { drugs, loading } = useRealtimeDrugs();
  const [selectedDrugs, setSelectedDrugs] = useState<Drug[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const filteredDrugs = useMemo(() => {
    return drugs.filter(drug =>
      drug.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !selectedDrugs.some(selected => selected.id === drug.id)
    );
  }, [drugs, searchTerm, selectedDrugs]);

  const addDrug = (drug: Drug) => {
    setSelectedDrugs([...selectedDrugs, drug]);
    setSearchTerm('');
    setIsSearchOpen(false);
  };

  const removeDrug = (drugId: string) => {
    setSelectedDrugs(selectedDrugs.filter(d => d.id !== drugId));
  };

  const getInteraction = (drug1: Drug, drug2: Drug): Interaction | null => {
    // Kiểm tra tương tác từ tag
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-3 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-slate-600 font-medium">Đang tải...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left - Drug Selection */}
        <div className="lg:col-span-2">
          {/* Search Input */}
          <div className="mb-6 relative" ref={searchContainerRef}>
            <div className="flex border-2 border-teal-500 rounded-[15px] bg-white">
              <Search className="mt-3 ml-5" style={{scale: '1.05'}} />
              <input
                type="text"
                placeholder="Nhập từ khóa cần tìm kiếm..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setIsSearchOpen(true);
                }}
                onFocus={() => setIsSearchOpen(true)}
                className="w-[500px] h-[50px] px-2 bg-none text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 transition-colors"
              />
            </div>

            {/* Dropdown Results */}
            {isSearchOpen && searchTerm && filteredDrugs.length > 0 && (
              <div className="absolute top-full mt-2 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-80 overflow-y-auto">
                {filteredDrugs.slice(0, 10).map(drug => (
                  <button
                    key={drug.id}
                    onClick={() => addDrug(drug)}
                    className="w-full text-left px-4 py-3 hover:bg-teal-50 transition-colors border-b border-gray-100 last:border-b-0"
                  >
                    <div className="font-medium text-slate-900">{drug.name}</div>
                    <div className="text-xs text-slate-500">{drug.sort}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Selected Drugs */}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-slate-700">
              Thuốc đã chọn ({selectedDrugs.length})
            </p>
            {selectedDrugs.length === 0 ? (
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
                <p className="text-gray-500 text-sm">Chọn ít nhất 2 thuốc để kiểm tra tương tác</p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDrugs.map(drug => (
                  <div
                    key={drug.id}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-lg"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{drug.name}</p>
                      <p className="text-xs text-slate-500">{drug.sort}, {drug.classification}</p>
                    </div>
                    <button
                      onClick={() => removeDrug(drug.id)}
                      className="p-2 hover:bg-red-100 transition-colors"
                      style={{borderRadius: '15px'}}  
                    >
                      <X className="w-5 h-5 text-red-600 " />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right - Summary */}
        <div className="lg:col-span-1">
          {/* Status Card */}
          <div className={`rounded-xl p-6 text-white mb-6 ${
            hasDangerInteraction 
              ? 'bg-red-600' 
              : hasCautionInteraction 
              ? 'bg-amber-600' 
              : selectedDrugs.length >= 2
              ? 'bg-green-600'
              : 'bg-slate-600'
          }`}>
            <div className="flex items-start gap-3 mb-4">
              {hasDangerInteraction ? (
                <AlertCircle className="w-6 h-6 flex-shrink-0" />
              ) : hasCautionInteraction ? (
                <AlertTriangle className="w-6 h-6 flex-shrink-0" />
              ) : (
                <CheckCircle className="w-6 h-6 flex-shrink-0" />
              )}
              <div>
                <h3 className="font-bold text-lg">
                  {hasDangerInteraction 
                    ? 'Cảnh báo Nguy hiểm'
                    : hasCautionInteraction
                    ? 'Cần Thận trọng'
                    : selectedDrugs.length >= 2
                    ? 'An toàn'
                    : 'Chưa kiểm tra'
                  }
                </h3>
                <p className="text-sm opacity-90 mt-1">
                  {hasDangerInteraction
                    ? `${interactions.length} tương tác nguy hiểm được tìm thấy`
                    : hasCautionInteraction
                    ? `${interactions.length} tương tác cần chú ý`
                    : selectedDrugs.length >= 2
                    ? 'Không tìm thấy tương tác nguy hiểm'
                    : 'Chọn thuốc để bắt đầu'
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 rounded-lg p-4 text-center border border-slate-200">
              <p className="text-2xl font-bold text-slate-900">{selectedDrugs.length}</p>
              <p className="text-xs text-slate-600 mt-1">Thuốc đã chọn</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-4 text-center border border-slate-200">
              <p className="text-2xl font-bold text-slate-900">{interactions.length}</p>
              <p className="text-xs text-slate-600 mt-1">Tương tác</p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactions List */}
      {interactions.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Chi tiết Tương tác</h2>
          <div className="space-y-3">
            {interactions.map((interaction, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-lg border-l-4 ${
                  interaction.severity === 'danger'
                    ? 'bg-red-50 border-red-500'
                    : 'bg-amber-50 border-amber-500'
                }`}
              >
                <div className="flex items-start gap-3">
                  {interaction.severity === 'danger' ? (
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-slate-900">
                        {interaction.drug1} + {interaction.drug2}
                      </p>
                      <span className={`text-xs font-bold px-2 py-1 rounded ${
                        interaction.severity === 'danger'
                          ? 'bg-red-200 text-red-800'
                          : 'bg-amber-200 text-amber-800'
                      }`}>
                        {interaction.severity === 'danger' ? '⚠️ Nguy hiểm' : '⚠️ Cần thận trọng'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{interaction.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="mt-8 p-6 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-[15px] text-blue-900">
          <strong>Lưu ý:</strong> Thông tin này chỉ mang tính chất tham khảo. Luôn tham khảo ý kiến bác sĩ hoặc dược sĩ trước khi dùng kết hợp nhiều loại thuốc.
        </p>
      </div>
    </div>
  );
}