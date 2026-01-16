const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');

// Khởi tạo Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Dữ liệu thuốc
const mockDrugs = [
  {
    id: '1',
    name: 'Paracetamol',
    safetyLevel: 'safe',
    classification: 'Giảm đau – Hạ sốt',
    suitableFor: 'Trẻ ≥ 6 tuổi, Người lớn, Người cao tuổi',
    instructions: 'Uống sau ăn, cách 6–8 giờ',
    manufacturer: 'DHG Pharma',
    contraindications: 'Bệnh gan nặng',
    warning: 'Không vượt quá 4g/ngày',
    ageGroups: ['children', 'adults', 'elderly'],
  },
  {
    id: '2',
    name: 'Ibuprofen',
    safetyLevel: 'caution',
    classification: 'NSAID',
    suitableFor: 'Người lớn',
    instructions: 'Uống sau ăn, không quá 3 lần/ngày',
    manufacturer: 'Abbott',
    contraindications: 'Loét dạ dày, suy thận',
    warning: 'Nguy cơ xuất huyết tiêu hóa',
    ageGroups: ['adults'],
  },
  {
    id: '3',
    name: 'Amoxicillin',
    safetyLevel: 'safe',
    classification: 'Kháng sinh Penicillin',
    suitableFor: 'Trẻ em, Người lớn, Người cao tuổi',
    instructions: 'Uống trước hoặc sau ăn, 3 lần/ngày',
    manufacturer: 'Teva Pharmaceutical',
    contraindications: 'Dị ứng với Penicillin',
    warning: 'Cần hoàn thành liệu trình điều trị',
    ageGroups: ['children', 'adults', 'elderly'],
  },
  {
    id: '4',
    name: 'Cetirizine',
    safetyLevel: 'safe',
    classification: 'Kháng histamin',
    suitableFor: 'Trẻ ≥ 2 tuổi, Người lớn',
    instructions: 'Uống 1 lần/ngày, tối trước khi ngủ',
    manufacturer: 'UCB Pharma',
    contraindications: 'Suy thận nặng',
    warning: 'Có thể gây buồn ngủ, tránh lái xe',
    ageGroups: ['children', 'adults'],
  },
  {
    id: '5',
    name: 'Metformin',
    safetyLevel: 'caution',
    classification: 'Thuốc điều trị tiểu đường',
    suitableFor: 'Người lớn, Người cao tuổi',
    instructions: 'Uống cùng hoặc sau bữa ăn',
    manufacturer: 'Merck',
    contraindications: 'Suy thận, suy gan, suy tim',
    warning: 'Theo dõi chức năng thận định kỳ',
    ageGroups: ['adults', 'elderly'],
  },
  {
    id: '6',
    name: 'Omeprazole',
    safetyLevel: 'safe',
    classification: 'Ức chế bơm proton',
    suitableFor: 'Người lớn, Người cao tuổi',
    instructions: 'Uống trước bữa ăn sáng 30 phút',
    manufacturer: 'AstraZeneca',
    contraindications: 'Dị ứng với thành phần thuốc',
    warning: 'Không dùng quá 8 tuần liên tục',
    ageGroups: ['adults', 'elderly'],
  },
];

// Hàm upload dữ liệu
async function uploadDrugs() {
  try {
    console.log('Bắt đầu upload dữ liệu...');
    
    const batch = db.batch();
    
    mockDrugs.forEach((drug) => {
      // Sử dụng id từ data làm document ID
      const docRef = db.collection('drugs').doc(drug.id);
      
      // Thêm timestamp
      const drugData = {
        ...drug,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      
      batch.set(docRef, drugData);
      console.log(`Đã thêm: ${drug.name} (ID: ${drug.id})`);
    });
    
    // Commit batch
    await batch.commit();
    
    console.log('\n✅ Upload thành công tất cả dữ liệu!');
    console.log(`Tổng số thuốc đã upload: ${mockDrugs.length}`);
    
  } catch (error) {
    console.error('❌ Lỗi khi upload:', error);
  } finally {
    // Đóng kết nối
    process.exit();
  }
}

// Hàm xóa tất cả dữ liệu cũ (tùy chọn)
async function clearOldData() {
  try {
    console.log('Đang xóa dữ liệu cũ...');
    const snapshot = await db.collection('drugs').get();
    
    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    console.log('✅ Đã xóa dữ liệu cũ\n');
  } catch (error) {
    console.error('❌ Lỗi khi xóa dữ liệu cũ:', error);
  }
}

// Chạy upload
async function main() {
  // Uncomment dòng dưới nếu muốn xóa dữ liệu cũ trước khi upload
  // await clearOldData();
  
  await uploadDrugs();
}

main();