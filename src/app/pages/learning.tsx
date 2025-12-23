interface LearningModule {
  id: string;
  title: string;
  icon: string;
  description: string;
  duration: string;
  level: 'beginner' | 'intermediate' | 'advanced';
}

interface LearningPageProps {
  onModuleSelect: (moduleId: string) => void;
}

export function Learning({ onModuleSelect }: LearningPageProps) {
  const modules: LearningModule[] = [
    {
      id: 'label',
      title: 'Cách đọc nhãn thuốc',
      icon: '📘',
      description: 'Hiểu rõ các thông tin trên nhãn thuốc và cách sử dụng đúng cách',
      duration: '15 phút',
      level: 'beginner',
    },
    {
      id: 'prescription',
      title: 'Thuốc kê đơn & OTC',
      icon: '💊',
      description: 'Phân biệt thuốc kê đơn và thuốc không kê đơn (OTC)',
      duration: '20 phút',
      level: 'beginner',
    },
    {
      id: 'children',
      title: 'Thuốc cho trẻ em',
      icon: '👶',
      description: 'Hướng dẫn sử dụng thuốc an toàn cho trẻ em',
      duration: '25 phút',
      level: 'intermediate',
    },
    {
      id: 'mistakes',
      title: 'Sai lầm thường gặp',
      icon: '❌',
      description: 'Những sai lầm phổ biến khi sử dụng thuốc và cách tránh',
      duration: '18 phút',
      level: 'intermediate',
    },
    {
      id: 'interactions',
      title: 'Tương tác thuốc',
      icon: '⚡',
      description: 'Hiểu về tương tác giữa các loại thuốc với nhau',
      duration: '30 phút',
      level: 'advanced',
    },
    {
      id: 'storage',
      title: 'Bảo quản thuốc đúng cách',
      icon: '🧊',
      description: 'Cách bảo quản thuốc để đảm bảo chất lượng và hiệu quả',
      duration: '12 phút',
      level: 'beginner',
    },
  ];

  const levelColors = {
    beginner: { bg: 'bg-green-100', text: 'text-green-700' },
    intermediate: { bg: 'bg-blue-100', text: 'text-blue-700' },
    advanced: { bg: 'bg-purple-100', text: 'text-purple-700' },
  };

  const levelLabels = {
    beginner: 'Cơ bản',
    intermediate: 'Trung cấp',
    advanced: 'Nâng cao',
  };

  return (
    <div>
        <div className="grid grid-cols-2 gap-6">
            <div className="mb-6 p-6 bg-teal-50 w-3xl rounded-2xl border border-teal-200">
                <h3 className="font-semibold text-teal-900 mb-2">
                    📚 Chào mừng đến với Trung tâm Học tập
                </h3>
                <p className="text-[14px] text-teal-800">
                    Khám phá các khóa học và tài liệu để nâng cao kiến thức về sử dụng thuốc an toàn.
                </p>
            </div>

            <div className="mb-6 p-6 bg-teal-50 w-xl rounded-2xl border border-teal-200">
                <h3 className="font-semibold text-slate-900 mb-4">
                    📊 Tiến độ học tập của bạn
                </h3>
                <div className="flex items-center gap-4">
                    <div className="flex-1 bg-gray-200 rounded-full h-3">
                        <div className="bg-teal-500 h-3 rounded-full" style={{ width: '35%' }}></div>
                    </div>
                    <span className="text-[14px] text-slate-700 font-medium">
                        2/6 khóa học
                    </span>
                </div>
            </div>
        </div>
      

      <div className="grid grid-cols-3 gap-10 mt-10">
        {modules.map((module) => {
          const levelColor = levelColors[module.level];
          return (
            <button
              key={module.id}
              onClick={() => onModuleSelect(module.id)}
              className="h-[160px] bg-cyan-50 rounded-2xl p-6 flex flex-col items-start hover:bg-cyan-100 hover:shadow-md transition-all text-left group"
            >
              <div className="flex items-start justify-between w-full mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-[28px]">{module.icon}</span>
                  <h3 className="font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">
                    {module.title}
                  </h3>
                </div>
                <span className={`px-2 py-1 rounded-lg text-[11px] font-medium ${levelColor.bg} ${levelColor.text}`}>
                  {levelLabels[module.level]}
                </span>
              </div>
              <p className="text-[13px] text-slate-600 mb-auto">
                {module.description}
              </p>
              <div className="flex items-center gap-4 mt-4">
                <span className="text-[12px] text-teal-600 font-medium">
                  ⏱️ {module.duration}
                </span>
                <span className="text-[12px] text-teal-600">
                  Xem ngay →
                </span>
              </div>
            </button>
          );
        })}
      </div>

      
      
    </div>
  );
}
