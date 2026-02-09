// SAMPLE DATA - Test Data for Personalized Drug Warning System
// Import vào Firestore để test hệ thống

export const SAMPLE_DRUGS = [
  {
    id: 'paracetamol_001',
    name: 'Paracetamol',
    sort: 'Giảm đau, hạ sốt',
    classification: 'Thuốc giảm đau không opioid',
    safetyLevel: 'safe',
    suitableFor: 'Người lớn, Trẻ em từ 1 tháng tuổi',
    instructions: 'Uống sau ăn, ngày 3-4 lần, cách 4-6 giờ',
    contraindications: 'Suy gan nặng, dị ứng paracetamol',
    warning: 'Không dùng quá liều, tránh uống rượu',
    ageGroups: ['children', 'adults', 'elderly'],
    organRisks: [
      {
        organ: 'liver',
        riskLevel: 'danger',
        reason: 'Paracetamol được chuyển hóa chủ yếu tại gan. Dùng quá liều có thể gây tổn thương gan nghiêm trọng, đặc biệt khi kết hợp với rượu.'
      },
      {
        organ: 'kidney',
        riskLevel: 'caution',
        reason: 'Sử dụng dài ngày liều cao có thể ảnh hưởng đến chức năng thận, đặc biệt ở người cao tuổi.'
      }
    ],
    interactionTags: ['alcohol', 'warfarin', 'liver_disease'],
    
    // Personalized fields
    activeIngredients: ['Paracetamol', 'Acetaminophen'],
    dosage: {
      adult: '500-1000mg mỗi 4-6 giờ, tối đa 4000mg/ngày',
      children: '10-15mg/kg mỗi 4-6 giờ, tối đa 60mg/kg/ngày',
      elderly: '500mg mỗi 6 giờ, tối đa 3000mg/ngày'
    },
    interactions: [
      {
        drugId: 'warfarin_001',
        drugName: 'Warfarin',
        severityLevel: 'moderate',
        effect: 'Paracetamol có thể làm tăng tác dụng chống đông máu của Warfarin, tăng nguy cơ chảy máu.',
        recommendation: 'Sử dụng thận trọng. Theo dõi chỉ số đông máu (INR) thường xuyên nếu dùng cả 2 thuốc. Liều paracetamol không quá 2g/ngày.'
      },
      {
        drugId: 'alcohol',
        drugName: 'Rượu/Cồn',
        severityLevel: 'major',
        effect: 'Sử dụng Paracetamol cùng rượu làm tăng nguy cơ tổn thương gan nghiêm trọng do cả hai đều được chuyển hóa qua gan.',
        recommendation: 'TRÁNH uống rượu khi đang dùng Paracetamol. Nếu có tiền sử nghiện rượu hoặc uống rượu thường xuyên, cần tham khảo bác sĩ trước khi dùng.'
      }
    ],
    contraindicationDetails: [
      {
        condition: 'Suy gan',
        severityLevel: 'absolute_contraindicated',
        reason: 'Paracetamol được chuyển hóa chủ yếu ở gan. Bệnh nhân suy gan có nguy cơ cao bị ngộ độc và tổn thương gan thêm do không thể chuyển hóa thuốc hiệu quả.',
        recommendation: 'TUYỆT ĐỐI KHÔNG SỬ DỤNG. Tham khảo bác sĩ để được kê đơn thuốc giảm đau an toàn khác không qua gan như morphine liều thấp.'
      },
      {
        condition: 'Viêm gan',
        severityLevel: 'contraindicated',
        reason: 'Chức năng gan bị suy giảm do viêm, tăng nguy cơ tích tụ độc tố từ Paracetamol và gây tổn thương gan thêm.',
        recommendation: 'KHÔNG NÊN sử dụng trừ khi có chỉ định của bác sĩ. Nếu bắt buộc phải dùng: giảm liều xuống 50%, không quá 2g/ngày, và theo dõi men gan thường xuyên.'
      },
      {
        condition: 'Nghiện rượu',
        severityLevel: 'contraindicated',
        reason: 'Gan đã bị tổn thương mãn tính do rượu, hệ thống enzyme chuyển hóa thuốc bị thay đổi, nguy cơ tổn thương gan từ Paracetamol tăng cao ngay cả với liều thấp.',
        recommendation: 'TRÁNH sử dụng. Nếu cần thiết, không vượt quá 2g/ngày và tuyệt đối không uống rượu trong thời gian dùng thuốc. Chọn thuốc giảm đau khác an toàn hơn.'
      }
    ],
    allergens: ['Paracetamol', 'Acetaminophen']
  },
  
  {
    id: 'ibuprofen_001',
    name: 'Ibuprofen',
    sort: 'Giảm đau, kháng viêm',
    classification: 'NSAID - Thuốc chống viêm không steroid',
    safetyLevel: 'caution',
    suitableFor: 'Người lớn, Trẻ em từ 6 tháng tuổi',
    instructions: 'Uống sau ăn, ngày 3-4 lần',
    contraindications: 'Loét dạ dày, hen suyễn, suy thận',
    warning: 'Tăng nguy cơ chảy máu dạ dày',
    ageGroups: ['children', 'adults', 'elderly'],
    organRisks: [
      {
        organ: 'stomach',
        riskLevel: 'danger',
        reason: 'NSAIDs ức chế COX-1, phá hủy lớp niêm dịch bảo vệ dạ dày, gây loét và chảy máu tiêu hóa.'
      },
      {
        organ: 'kidney',
        riskLevel: 'danger',
        reason: 'Giảm lưu lượng máu đến thận, có thể gây suy thận cấp đặc biệt ở người cao tuổi và bệnh thận mạn.'
      },
      {
        organ: 'heart',
        riskLevel: 'caution',
        reason: 'Tăng nguy cơ nhồi máu cơ tim và đột quỵ khi dùng dài ngày, đặc biệt liều cao.'
      }
    ],
    interactionTags: ['aspirin', 'warfarin', 'nsaid'],
    
    activeIngredients: ['Ibuprofen'],
    dosage: {
      adult: '200-400mg mỗi 4-6 giờ, tối đa 1200mg/ngày (không kê đơn) hoặc 3200mg/ngày (có kê đơn)',
      children: '5-10mg/kg mỗi 6-8 giờ, tối đa 40mg/kg/ngày',
      elderly: '200mg mỗi 6-8 giờ, tối đa 800mg/ngày'
    },
    interactions: [
      {
        drugId: 'aspirin_001',
        drugName: 'Aspirin',
        severityLevel: 'moderate',
        effect: 'Dùng cùng nhau làm tăng nguy cơ chảy máu dạ dày và loét dạ dày do cả hai đều thuộc nhóm NSAIDs.',
        recommendation: 'TRÁNH dùng đồng thời. Nếu cần thiết, cách xa nhau ít nhất 8 giờ và luôn dùng sau bữa ăn no. Xem xét dùng thuốc bảo vệ dạ dày.'
      },
      {
        drugId: 'warfarin_001',
        drugName: 'Warfarin',
        severityLevel: 'major',
        effect: 'Tăng nguy cơ chảy máu nghiêm trọng do Ibuprofen ảnh hưởng đến chức năng tiểu cầu và niêm mạc dạ dày.',
        recommendation: 'CHỐNG CHỈ ĐỊNH dùng chung. Nếu bắt buộc, cần theo dõi INR rất chặt chẽ. Ưu tiên chọn Paracetamol thay thế.'
      },
      {
        drugId: 'amlodipine_001',
        drugName: 'Amlodipine',
        severityLevel: 'moderate',
        effect: 'NSAIDs có thể làm giảm hiệu quả hạ huyết áp của Amlodipine, gây tăng huyết áp trở lại.',
        recommendation: 'Theo dõi huyết áp thường xuyên. Tránh dùng Ibuprofen dài ngày nếu đang điều trị cao huyết áp.'
      }
    ],
    contraindicationDetails: [
      {
        condition: 'Loét dạ dày',
        severityLevel: 'absolute_contraindicated',
        reason: 'Ibuprofen thuộc nhóm NSAIDs, ức chế COX-1 làm giảm lớp niêm dịch bảo vệ dạ dày. Gây loét mới hoặc làm loét cũ chảy máu và thủng.',
        recommendation: 'TUYỆT ĐỐI KHÔNG SỬ DỤNG. Chọn Paracetamol (1g x 3 lần/ngày) hoặc thuốc giảm đau họ opioid nếu cần.'
      },
      {
        condition: 'Viêm dạ dày',
        severityLevel: 'contraindicated',
        reason: 'Làm tăng viêm, phá hủy niêm mạc dạ dày, có thể tiến triển thành loét. Nguy cơ chảy máu tiêu hóa cao.',
        recommendation: 'KHÔNG NÊN sử dụng. Nếu đau cấp tính, có thể dùng ngắn ngày (<3 ngày) với liều thấp nhất (200mg) SAU ĂN NO, kèm thuốc bảo vệ dạ dày.'
      },
      {
        condition: 'Suy thận',
        severityLevel: 'contraindicated',
        reason: 'Ibuprofen giảm lưu lượng máu đến thận bằng cách ức chế prostaglandin. Gây suy thận cấp hoặc làm chức năng thận xấu đi.',
        recommendation: 'TRÁNH sử dụng. Nếu eGFR < 60, tuyệt đối không dùng. Nếu eGFR 60-90, chỉ dùng khi cần với liều thấp nhất.'
      },
      {
        condition: 'Hen suyễn',
        severityLevel: 'warning',
        reason: '10-20% người hen suyễn có thể bị dị ứng với Ibuprofen, gây co thắt phế quản cấp tính nguy hiểm.',
        recommendation: 'SỬ DỤNG THẬN TRỌNG. Nếu có tiền sử dị ứng với Aspirin hoặc NSAIDs khác, TUYỆT ĐỐI tránh. Lần đầu dùng cần giám sát y tế.'
      },
      {
        condition: 'Cao huyết áp',
        severityLevel: 'warning',
        reason: 'NSAIDs làm tăng huyết áp 5-10 mmHg do tác động lên cân bằng nước-natri và giảm hiệu quả thuốc hạ áp.',
        recommendation: 'Theo dõi huyết áp thường xuyên. Ưu tiên thuốc giảm đau khác. Nếu dùng, chọn liều thấp nhất thời gian ngắn nhất.'
      }
    ],
    allergens: ['Ibuprofen', 'NSAIDs']
  },
  
  {
    id: 'aspirin_001',
    name: 'Aspirin',
    sort: 'Giảm đau, chống đông máu',
    classification: 'NSAID - Thuốc chống viêm không steroid',
    safetyLevel: 'caution',
    suitableFor: 'Người lớn (KHÔNG dùng cho trẻ dưới 16 tuổi)',
    instructions: 'Uống sau ăn với nhiều nước',
    contraindications: 'Loét dạ dày, rối loạn đông máu, hen suyễn',
    warning: 'Nguy cơ hội chứng Reye ở trẻ em',
    ageGroups: ['adults', 'elderly'],
    organRisks: [
      {
        organ: 'stomach',
        riskLevel: 'danger',
        reason: 'Aspirin ức chế COX-1 mạnh, phá hủy lớp niêm dịch bảo vệ dạ dày, gây loét và chảy máu tiêu hóa.'
      },
      {
        organ: 'kidney',
        riskLevel: 'caution',
        reason: 'Giảm lưu lượng máu thận, có thể gây suy thận cấp đặc biệt ở người cao tuổi.'
      }
    ],
    interactionTags: ['warfarin', 'ibuprofen', 'nsaid'],
    
    activeIngredients: ['Acetylsalicylic acid', 'ASA'],
    dosage: {
      adult: 'Giảm đau: 300-600mg mỗi 4-6 giờ, tối đa 4000mg/ngày. Bảo vệ tim mạch: 75-100mg/ngày',
      children: 'KHÔNG DÙNG cho trẻ dưới 16 tuổi (nguy cơ hội chứng Reye)',
      elderly: '75-100mg/ngày (bảo vệ tim mạch), 300mg nếu giảm đau'
    },
    interactions: [
      {
        drugId: 'ibuprofen_001',
        drugName: 'Ibuprofen',
        severityLevel: 'moderate',
        effect: 'Ibuprofen cạnh tranh với Aspirin tại vị trí gắn trên COX-1, làm giảm tác dụng bảo vệ tim mạch của Aspirin.',
        recommendation: 'TRÁNH dùng đồng thời nếu Aspirin dùng để bảo vệ tim mạch. Nếu cần, uống Ibuprofen ít nhất 8 giờ TRƯỚC hoặc 30 phút SAU Aspirin.'
      },
      {
        drugId: 'warfarin_001',
        drugName: 'Warfarin',
        severityLevel: 'severe',
        effect: 'Tăng nguy cơ chảy máu nghiêm trọng đe dọa tính mạng do cả hai đều có tác dụng chống đông máu.',
        recommendation: 'CHỐNG CHỈ ĐỊNH tuyệt đối. Không dùng chung trừ trường hợp đặc biệt có chỉ định bác sĩ tim mạch và theo dõi INR rất chặt chẽ.'
      }
    ],
    contraindicationDetails: [
      {
        condition: 'Loét dạ dày',
        severityLevel: 'absolute_contraindicated',
        reason: 'Aspirin ức chế COX-1 mạnh, phá hủy lớp niêm dịch bảo vệ dạ dày, gây loét mới và làm loét cũ chảy máu đe dọa tính mạng.',
        recommendation: 'TUYỆT ĐỐI KHÔNG SỬ DỤNG. Nếu cần bảo vệ tim mạch, tham khảo bác sĩ tim mạch về thuốc thay thế (Clopidogrel).'
      },
      {
        condition: 'Hen suyễn',
        severityLevel: 'contraindicated',
        reason: 'Aspirin có thể gây cơn hen cấp nghiêm trọng (Aspirin-induced asthma) ở 10-20% bệnh nhân hen.',
        recommendation: 'TRÁNH sử dụng. Nếu có tiền sử dị ứng Aspirin, TUYỆT ĐỐI không dùng. Chọn Paracetamol thay thế.'
      },
      {
        condition: 'Hemophilia',
        severityLevel: 'absolute_contraindicated',
        reason: 'Aspirin ức chế không hồi phục chức năng tiểu cầu trong 7-10 ngày. Nguy cơ chảy máu không kiểm soát được cực kỳ cao.',
        recommendation: 'TUYỆT ĐỐI KHÔNG SỬ DỤNG. Chỉ dùng thuốc giảm đau được bác sĩ huyết học cho phép (thường là Paracetamol).'
      }
    ],
    allergens: ['Aspirin', 'Acetylsalicylic acid', 'Salicylates', 'NSAIDs']
  },
  
  {
    id: 'amlodipine_001',
    name: 'Amlodipine',
    sort: 'Hạ huyết áp',
    classification: 'Thuốc chẹn kênh canxi',
    safetyLevel: 'safe',
    suitableFor: 'Người lớn, Người cao tuổi',
    instructions: 'Uống 1 lần/ngày, cố định giờ',
    contraindications: 'Sốc tim, suy tim nặng',
    warning: 'Có thể gây phù chân',
    ageGroups: ['adults', 'elderly'],
    organRisks: [
      {
        organ: 'heart',
        riskLevel: 'safe',
        reason: 'Giãn mạch vành, giảm hậu tải tim, có lợi cho bệnh nhân cao huyết áp và đau thắt ngực.'
      },
      {
        organ: 'liver',
        riskLevel: 'caution',
        reason: 'Được chuyển hóa qua gan. Bệnh nhân suy gan cần giảm liều.'
      }
    ],
    interactionTags: ['grapefruit', 'simvastatin'],
    
    activeIngredients: ['Amlodipine besylate'],
    dosage: {
      adult: '5mg một lần/ngày, có thể tăng lên 10mg/ngày nếu cần',
      elderly: '2.5-5mg một lần/ngày, tăng liều thận trọng'
    },
    interactions: [
      {
        drugId: 'simvastatin_001',
        drugName: 'Simvastatin',
        severityLevel: 'moderate',
        effect: 'Amlodipine làm tăng nồng độ Simvastatin trong máu, tăng nguy cơ tác dụng phụ như đau cơ, tiêu cơ vân.',
        recommendation: 'Liều Simvastatin không quá 20mg/ngày khi dùng với Amlodipine. Theo dõi triệu chứng đau cơ.'
      },
      {
        drugId: 'ibuprofen_001',
        drugName: 'Ibuprofen',
        severityLevel: 'moderate',
        effect: 'NSAIDs có thể làm giảm hiệu quả hạ huyết áp của Amlodipine.',
        recommendation: 'Theo dõi huyết áp khi dùng kết hợp. Tránh dùng NSAIDs dài ngày.'
      }
    ],
    contraindicationDetails: [
      {
        condition: 'Suy tim nặng',
        severityLevel: 'contraindicated',
        reason: 'Amlodipine có thể làm giảm co bóp cơ tim, làm xấu đi tình trạng suy tim.',
        recommendation: 'Chỉ dùng khi suy tim đã ổn định và có chỉ định của bác sĩ tim mạch.'
      },
      {
        condition: 'Huyết áp thấp',
        severityLevel: 'contraindicated',
        reason: 'Amlodipine hạ huyết áp, có thể gây choáng, ngất ở người huyết áp thấp.',
        recommendation: 'KHÔNG SỬ DỤNG nếu huyết áp < 90/60 mmHg.'
      }
    ],
    allergens: ['Amlodipine']
  },
  
  {
    id: 'omeprazole_001',
    name: 'Omeprazole',
    sort: 'Ức chế bơm proton, bảo vệ dạ dày',
    classification: 'PPI - Proton Pump Inhibitor',
    safetyLevel: 'safe',
    suitableFor: 'Người lớn, Trẻ em từ 1 tuổi',
    instructions: 'Uống trước ăn sáng 30 phút',
    contraindications: 'Dị ứng omeprazole',
    warning: 'Không nên dùng dài ngày quá 8 tuần',
    ageGroups: ['children', 'adults', 'elderly'],
    organRisks: [
      {
        organ: 'stomach',
        riskLevel: 'safe',
        reason: 'Bảo vệ niêm mạc dạ dày bằng cách giảm tiết acid, có lợi cho loét dạ dày và viêm dạ dày.'
      },
      {
        organ: 'kidney',
        riskLevel: 'caution',
        reason: 'Dùng dài ngày có thể tăng nguy cơ viêm thận kẽ mãn tính.'
      }
    ],
    interactionTags: ['clopidogrel', 'iron'],
    
    activeIngredients: ['Omeprazole'],
    dosage: {
      adult: '20mg một lần/ngày trước bữa sáng, tối đa 40mg/ngày',
      children: '10mg một lần/ngày (từ 10-20kg), 20mg (>20kg)',
      elderly: '20mg một lần/ngày'
    },
    interactions: [
      {
        drugId: 'clopidogrel_001',
        drugName: 'Clopidogrel',
        severityLevel: 'major',
        effect: 'Omeprazole giảm hiệu quả chống đông máu của Clopidogrel, tăng nguy cơ biến cố tim mạch.',
        recommendation: 'TRÁNH dùng kết hợp. Nếu cần bảo vệ dạ dày, chọn PPI khác (Pantoprazole, Rabeprazole) hoặc dùng cách xa nhau 12 giờ.'
      }
    ],
    contraindicationDetails: [
      {
        condition: 'Thiếu máu thiếu sắt',
        severityLevel: 'warning',
        reason: 'Omeprazole giảm hấp thu sắt do giảm acid dạ dày, có thể làm nặng thêm tình trạng thiếu máu.',
        recommendation: 'Dùng thận trọng. Nếu cần, uống viên sắt cách xa Omeprazole ít nhất 2 giờ.'
      }
    ],
    allergens: ['Omeprazole']
  },
  
  {
    id: 'warfarin_001',
    name: 'Warfarin',
    sort: 'Chống đông máu',
    classification: 'Thuốc chống đông máu đường uống',
    safetyLevel: 'danger',
    suitableFor: 'Người lớn (cần theo dõi INR)',
    instructions: 'Uống cùng giờ mỗi ngày, kiểm tra INR định kỳ',
    contraindications: 'Chảy máu đang diễn ra, mang thai',
    warning: 'Tương tác với nhiều thuốc và thực phẩm',
    ageGroups: ['adults', 'elderly'],
    organRisks: [
      {
        organ: 'liver',
        riskLevel: 'caution',
        reason: 'Warfarin được chuyển hóa tại gan. Suy gan ảnh hưởng đến liều dùng và nguy cơ chảy máu.'
      },
      {
        organ: 'brain',
        riskLevel: 'danger',
        reason: 'Nguy cơ chảy máu não nếu INR quá cao (>4). Rất nguy hiểm, có thể tử vong.'
      }
    ],
    interactionTags: ['aspirin', 'ibuprofen', 'paracetamol', 'vitamin_k'],
    
    activeIngredients: ['Warfarin sodium'],
    dosage: {
      adult: 'Liều khởi đầu 2-5mg/ngày, điều chỉnh theo INR (mục tiêu 2-3)',
      elderly: 'Liều thấp hơn, thường 1-3mg/ngày, điều chỉnh cẩn thận theo INR'
    },
    interactions: [
      {
        drugId: 'aspirin_001',
        drugName: 'Aspirin',
        severityLevel: 'severe',
        effect: 'Tăng nguy cơ chảy máu nghiêm trọng đe dọa tính mạng do cả hai đều có tác dụng chống đông máu qua cơ chế khác nhau.',
        recommendation: 'CHỐNG CHỈ ĐỊNH tuyệt đối. Không dùng chung trừ trường hợp đặc biệt có chỉ định bác sĩ tim mạch và theo dõi INR rất chặt chẽ (2-3 lần/tuần).'
      },
      {
        drugId: 'ibuprofen_001',
        drugName: 'Ibuprofen',
        severityLevel: 'major',
        effect: 'Tăng nguy cơ chảy máu nghiêm trọng do Ibuprofen ảnh hưởng đến chức năng tiểu cầu và niêm mạc dạ dày.',
        recommendation: 'CHỐNG CHỈ ĐỊNH dùng chung. Nếu bắt buộc, cần theo dõi INR rất chặt chẽ và giảm liều. Ưu tiên chọn Paracetamol thay thế.'
      },
      {
        drugId: 'paracetamol_001',
        drugName: 'Paracetamol',
        severityLevel: 'moderate',
        effect: 'Paracetamol có thể làm tăng tác dụng chống đông máu của Warfarin, tăng nguy cơ chảy máu.',
        recommendation: 'Sử dụng thận trọng. Theo dõi chỉ số đông máu (INR) thường xuyên nếu dùng cả 2 thuốc. Liều paracetamol không quá 2g/ngày.'
      }
    ],
    contraindicationDetails: [
      {
        condition: 'Loét dạ dày',
        severityLevel: 'absolute_contraindicated',
        reason: 'Nguy cơ chảy máu dạ dày cực kỳ cao và nguy hiểm đe dọa tính mạng.',
        recommendation: 'TUYỆT ĐỐI KHÔNG SỬ DỤNG. Cần điều trị loét dạ dày trước, sau đó mới cân nhắc dùng Warfarin nếu thật cần thiết.'
      },
      {
        condition: 'Hemophilia',
        severityLevel: 'absolute_contraindicated',
        reason: 'Bệnh nhân đã có rối loạn đông máu sẵn, Warfarin làm tăng nguy cơ chảy máu không kiểm soát được.',
        recommendation: 'TUYỆT ĐỐI KHÔNG SỬ DỤNG.'
      },
      {
        condition: 'Cao huyết áp không kiểm soát',
        severityLevel: 'contraindicated',
        reason: 'Nguy cơ chảy máu não rất cao khi huyết áp cao kết hợp với Warfarin.',
        recommendation: 'Kiểm soát huyết áp < 140/90 mmHg trước khi dùng Warfarin.'
      }
    ],
    allergens: ['Warfarin']
  }
];

// export const SAMPLE_USER_PROFILES = [
//   {
//     uid: 'i7B7Y1JTfUhWHfJzOwus2n72UZ23',
//     displayName: 'Nguyễn Văn A',
//     email: 'test1@example.com',
//     phone: '0901234567',
//     location: 'Hồ Chí Minh',
//     bio: 'Đang điều trị cao huyết áp và viêm dạ dày',
    
//     dateOfBirth: '1980-03-20',
//     gender: 'Nam',
//     bloodType: 'O',
//     height: '175',
//     weight: '70',
    
//     healthConditions: [
//       {
//         id: 'hc_001',
//         name: 'Cao huyết áp',
//         diagnosedDate: '2020-05-15',
//         severity: 'moderate',
//         notes: 'Đang kiểm soát bằng thuốc Amlodipine'
//       },
//       {
//         id: 'hc_002',
//         name: 'Viêm dạ dày',
//         diagnosedDate: '2022-08-10',
//         severity: 'mild',
//         notes: 'Đã điều trị bằng Omeprazole, cần kiêng khem ăn uống'
//       }
//     ],
    
//     currentMedications: [
//       {
//         id: 'med_001',
//         drugId: 'amlodipine_001',
//         drugName: 'Amlodipine',
//         dosage: '5mg',
//         frequency: '1 lần/ngày',
//         time: '08:00',
//         startDate: '2020-06-01',
//         prescribedBy: 'BS. Trần Thị B'
//       },
//       {
//         id: 'med_002',
//         drugId: 'omeprazole_001',
//         drugName: 'Omeprazole',
//         dosage: '20mg',
//         frequency: '1 lần/ngày',
//         time: '07:00',
//         startDate: '2022-08-15',
//         prescribedBy: 'BS. Lê Văn C'
//       }
//     ],
    
//     allergies: [
//       {
//         id: 'allergy_001',
//         allergen: 'Penicillin',
//         reactionType: 'severe',
//         symptoms: ['Phát ban đỏ toàn thân', 'Khó thở', 'Sưng môi'],
//         diagnosedDate: '2015-03-10',
//         notes: 'Phản ứng nghiêm trọng khi dùng Penicillin lần đầu'
//       }
//     ],
    
//     notifications: {
//       medicationReminders: true,
//       drugInteractionAlerts: true,
//       healthTips: true,
//       newsletter: false
//     }
//   },
  
//   {
//     uid: 'test_user_002',
//     displayName: 'Trần Thị B',
//     email: 'test2@example.com',
//     phone: '0912345678',
//     location: 'Hà Nội',
//     bio: 'Bị suy gan mạn, cần cẩn thận với thuốc',
    
//     dateOfBirth: '1975-11-08',
//     gender: 'Nữ',
//     bloodType: 'A',
//     height: '160',
//     weight: '55',
    
//     healthConditions: [
//       {
//         id: 'hc_003',
//         name: 'Suy gan',
//         diagnosedDate: '2019-02-20',
//         severity: 'severe',
//         notes: 'Xơ gan Child-Pugh B, cần hạn chế thuốc qua gan'
//       },
//       {
//         id: 'hc_004',
//         name: 'Suy thận',
//         diagnosedDate: '2021-06-12',
//         severity: 'moderate',
//         notes: 'eGFR = 45 ml/min, giai đoạn 3a'
//       }
//     ],
    
//     currentMedications: [
//       {
//         id: 'med_003',
//         drugId: 'lactulose_001',
//         drugName: 'Lactulose',
//         dosage: '15ml',
//         frequency: '3 lần/ngày',
//         time: '08:00, 13:00, 20:00',
//         startDate: '2019-03-01',
//         prescribedBy: 'BS. Phạm Văn D'
//       }
//     ],
    
//     allergies: [
//       {
//         id: 'allergy_002',
//         allergen: 'Aspirin',
//         reactionType: 'moderate',
//         symptoms: ['Ngứa', 'Nổi mề đay', 'Khó thở nhẹ'],
//         diagnosedDate: '2018-09-15',
//         notes: 'Dị ứng với tất cả NSAIDs'
//       },
//       {
//         id: 'allergy_003',
//         allergen: 'Paracetamol',
//         reactionType: 'severe',
//         symptoms: ['Phát ban', 'Sưng lưỡi', 'Khó thở nặng'],
//         diagnosedDate: '2020-01-20',
//         notes: 'Phản ứng dị ứng nghiêm trọng, cần tránh hoàn toàn'
//       }
//     ],
    
//     notifications: {
//       medicationReminders: true,
//       drugInteractionAlerts: true,
//       healthTips: true,
//       newsletter: true
//     }
//   },
  
//   {
//     uid: 'test_user_003',
//     displayName: 'Lê Văn C',
//     email: 'test3@example.com',
//     phone: '0923456789',
//     location: 'Đà Nẵng',
//     bio: 'Đang điều trị rung nhĩ bằng Warfarin',
    
//     dateOfBirth: '1968-07-25',
//     gender: 'Nam',
//     bloodType: 'B',
//     height: '170',
//     weight: '68',
    
//     healthConditions: [
//       {
//         id: 'hc_005',
//         name: 'Rung nhĩ',
//         diagnosedDate: '2021-03-10',
//         severity: 'moderate',
//         notes: 'Đang dùng Warfarin để phòng ngừa đột quỵ'
//       },
//       {
//         id: 'hc_006',
//         name: 'Loét dạ dày',
//         diagnosedDate: '2023-01-15',
//         severity: 'moderate',
//         notes: 'Đã điều trị, hiện đang uống Omeprazole bảo vệ'
//       }
//     ],
    
//     currentMedications: [
//       {
//         id: 'med_004',
//         drugId: 'warfarin_001',
//         drugName: 'Warfarin',
//         dosage: '3mg',
//         frequency: '1 lần/ngày',
//         time: '18:00',
//         startDate: '2021-03-20',
//         prescribedBy: 'BS. Hoàng Thị E',
//         notes: 'INR mục tiêu 2-3, kiểm tra hàng tuần'
//       },
//       {
//         id: 'med_005',
//         drugId: 'omeprazole_001',
//         drugName: 'Omeprazole',
//         dosage: '20mg',
//         frequency: '1 lần/ngày',
//         time: '07:00',
//         startDate: '2023-01-20',
//         prescribedBy: 'BS. Võ Văn F'
//       }
//     ],
    
//     allergies: [],
    
//     notifications: {
//       medicationReminders: true,
//       drugInteractionAlerts: true,
//       healthTips: false,
//       newsletter: false
//     }
//   }
// ];

// Test scenarios để demo
export const TEST_SCENARIOS = [
  {
    name: 'Scenario 1: Người dùng bình thường tra Paracetamol',
    user: 'test_user_001', // Nguyễn Văn A - Cao huyết áp, viêm dạ dày
    drug: 'paracetamol_001',
    expectedWarnings: {
      allergies: 0,
      interactions: 0,
      contraindications: 0,
      overallRisk: 'safe'
    },
    description: 'User không có vấn đề với Paracetamol, nên an toàn'
  },
  
  {
    name: 'Scenario 2: Người suy gan tra Paracetamol',
    user: 'test_user_002', // Trần Thị B - Suy gan, suy thận
    drug: 'paracetamol_001',
    expectedWarnings: {
      allergies: 1, // Có dị ứng với Paracetamol
      interactions: 0,
      contraindications: 1, // Suy gan - chống chỉ định tuyệt đối
      overallRisk: 'critical'
    },
    description: 'CRITICAL - Cả dị ứng VÀ chống chỉ định tuyệt đối'
  },
  
  {
    name: 'Scenario 3: Người dùng Warfarin tra Ibuprofen',
    user: 'test_user_003', // Lê Văn C - Rung nhĩ, đang dùng Warfarin
    drug: 'ibuprofen_001',
    expectedWarnings: {
      allergies: 0,
      interactions: 1, // Tương tác nghiêm trọng với Warfarin
      contraindications: 1, // Loét dạ dày - chống chỉ định tuyệt đối
      overallRisk: 'critical'
    },
    description: 'CRITICAL - Cả tương tác nguy hiểm VÀ chống chỉ định'
  },
  
  {
    name: 'Scenario 4: Người viêm dạ dày tra Ibuprofen',
    user: 'test_user_001', // Nguyễn Văn A - Viêm dạ dày
    drug: 'ibuprofen_001',
    expectedWarnings: {
      allergies: 0,
      interactions: 1, // Tương tác với Amlodipine
      contraindications: 1, // Viêm dạ dày - chống chỉ định
      overallRisk: 'danger'
    },
    description: 'DANGER - Không nên dùng do viêm dạ dày'
  },
  
  {
    name: 'Scenario 5: Người dùng Amlodipine tra Omeprazole',
    user: 'test_user_001', // Nguyễn Văn A
    drug: 'omeprazole_001',
    expectedWarnings: {
      allergies: 0,
      interactions: 0,
      contraindications: 0,
      overallRisk: 'safe'
    },
    description: 'SAFE - Omeprazole an toàn, thậm chí có lợi cho viêm dạ dày'
  }
];

// Export instructions
export const IMPORT_INSTRUCTIONS = `
# Hướng dẫn import sample data vào Firestore

## 1. Import Drugs Collection

\`\`\`javascript
// File: importDrugs.js
const admin = require('firebase-admin');
const { SAMPLE_DRUGS } = require('./sampleData');

async function importDrugs(db) {
  const batch = db.batch();
  
  SAMPLE_DRUGS.forEach(drug => {
    const docRef = db.collection('drugs').doc(drug.id);
    batch.set(docRef, {
      ...drug,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });
  
  await batch.commit();
  console.log(\`✅ Imported \${SAMPLE_DRUGS.length} drugs\`);
}
\`\`\`

## 2. Import User Profiles

\`\`\`javascript
// File: importUsers.js
const admin = require('firebase-admin');
const { SAMPLE_USER_PROFILES } = require('./sampleData');

async function importUsers(db) {
  const batch = db.batch();
  
  SAMPLE_USER_PROFILES.forEach(profile => {
    const docRef = db.collection('users').doc(profile.uid);
    batch.set(docRef, {
      ...profile,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });
  
  await batch.commit();
  console.log(\`✅ Imported \${SAMPLE_USER_PROFILES.length} user profiles\`);
}
\`\`\`

## 3. Test Scenarios

Login as different test users and try the scenarios:

1. **test_user_001** (Nguyễn Văn A)
   - Email: test1@example.com
   - Search for: Paracetamol → Should be SAFE
   - Search for: Ibuprofen → Should show WARNING (viêm dạ dày)

2. **test_user_002** (Trần Thị B)  
   - Email: test2@example.com
   - Search for: Paracetamol → Should be CRITICAL (suy gan + dị ứng)
   - Search for: Ibuprofen → Should be CRITICAL (suy gan + suy thận)

3. **test_user_003** (Lê Văn C)
   - Email: test3@example.com  
   - Search for: Aspirin → Should be CRITICAL (Warfarin interaction)
   - Search for: Ibuprofen → Should be CRITICAL (Warfarin + loét dạ dày)
`;