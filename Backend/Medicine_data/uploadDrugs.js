const admin = require('firebase-admin');
const readline = require('readline');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const serviceAccount = require('../serviceAccountKey.json');

// Khởi tạo Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Interface để nhập liệu
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// ==================== TYPESCRIPT TO JAVASCRIPT CONVERTER ====================

/**
 * Convert TypeScript file sang JavaScript
 * Sử dụng regex để transform cơ bản (không cần TypeScript compiler)
 */
function convertTStoJS(tsFilePath) {
  try {
    console.log('🔄 Đang convert TypeScript sang JavaScript...\n');
    
    // Đọc file TypeScript
    let tsContent = fs.readFileSync(tsFilePath, 'utf8');
    
    // Remove type annotations cơ bản
    let jsContent = tsContent
      // Remove interface definitions
      .replace(/export interface \w+\s*\{[^}]*\}/g, '')
      .replace(/interface \w+\s*\{[^}]*\}/g, '')
      
      // Remove type annotations from variables
      .replace(/:\s*\w+(\[\])?(?=\s*[=,;)])/g, '')
      
      // Remove generic types
      .replace(/<[^>]+>/g, '')
      
      // Remove 'as' type assertions
      .replace(/\s+as\s+\w+/g, '')
      
      // Remove 'readonly' keyword
      .replace(/readonly\s+/g, '')
      
      // Convert export default to module.exports
      .replace(/export default /g, 'module.exports = ')
      
      // Convert named exports to module.exports
      .replace(/export const (\w+)/g, 'const $1')
      .replace(/export \{([^}]+)\}/g, (match, exports) => {
        const items = exports.split(',').map(s => s.trim());
        return items.map(item => `module.exports.${item} = ${item};`).join('\n');
      })
      
      // Remove import type statements
      .replace(/import type [^;]+;/g, '')
      
      // Remove triple-slash directives
      .replace(/\/\/\/ <reference.*\/>/g, '');
    
    // Add module.exports if not exists
    if (!jsContent.includes('module.exports')) {
      // Tìm exported variable
      const exportMatch = jsContent.match(/const\s+(\w+)\s*[:=]/);
      if (exportMatch) {
        const varName = exportMatch[1];
        jsContent += `\n\nmodule.exports = { ${varName} };\n`;
      }
    }
    
    // Tạo file JS tạm thời
    const jsFilePath = tsFilePath.replace('.ts', '.temp.js');
    fs.writeFileSync(jsFilePath, jsContent);
    
    console.log('✅ Convert thành công!\n');
    return jsFilePath;
    
  } catch (error) {
    console.error('❌ Lỗi khi convert TypeScript:', error.message);
    return null;
  }
}

/**
 * Convert TypeScript sử dụng esbuild (nếu có cài)
 */
function convertTStoJSWithEsbuild(tsFilePath) {
  try {
    console.log('🔄 Đang convert TypeScript bằng esbuild...\n');
    
    const jsFilePath = tsFilePath.replace('.ts', '.temp.js');
    
    // Check if esbuild is installed
    try {
      execSync('npx esbuild --version', { stdio: 'ignore' });
    } catch {
      console.log('⚠️  esbuild chưa cài. Sử dụng regex converter...\n');
      return convertTStoJS(tsFilePath);
    }
    
    // Convert using esbuild
    execSync(
      `npx esbuild ${tsFilePath} --outfile=${jsFilePath} --format=cjs --platform=node`,
      { stdio: 'inherit' }
    );
    
    console.log('✅ Convert thành công với esbuild!\n');
    return jsFilePath;
    
  } catch (error) {
    console.log('⚠️  Esbuild failed, sử dụng regex converter...\n');
    return convertTStoJS(tsFilePath);
  }
}

// ==================== IMPORT DỮ LIỆU TỪ FILE ====================

/**
 * Import dữ liệu từ file TypeScript/JavaScript
 * Tự động convert .ts sang .js nếu cần
 */
async function importFromTSFile(filePath) {
  try {
    const ext = path.extname(filePath).toLowerCase();
    let data = [];
    let tempFile = null;

    if (ext === '.json') {
      // Import từ JSON file
      const rawData = fs.readFileSync(filePath, 'utf8');
      data = JSON.parse(rawData);
      
    } else if (ext === '.ts') {
      // Convert TypeScript to JavaScript
      console.log('📘 Phát hiện file TypeScript\n');
      
      // Hỏi phương thức convert
      const useEsbuild = await new Promise((resolve) => {
        rl.question('Dùng esbuild để convert? (y/n, mặc định: y): ', (answer) => {
          resolve(answer.toLowerCase() !== 'n');
        });
      });
      
      tempFile = useEsbuild 
        ? convertTStoJSWithEsbuild(filePath)
        : convertTStoJS(filePath);
      
      if (!tempFile) {
        return null;
      }
      
      // Import converted JS file
      const absolutePath = path.resolve(tempFile);
      
      // Clear require cache
      delete require.cache[absolutePath];
      
      const imported = require(absolutePath);
      data = imported.default || imported.mockDrugs || imported.drugs || imported;
      
      // Xóa file tạm
      fs.unlinkSync(tempFile);
      console.log('🧹 Đã xóa file tạm\n');
      
    } else if (ext === '.js') {
      // Import từ JS file
      const absolutePath = path.resolve(filePath);
      
      // Clear require cache
      delete require.cache[absolutePath];
      
      const imported = require(absolutePath);
      data = imported.default || imported.mockDrugs || imported.drugs || imported;
      
    } else {
      console.log('❌ Chỉ hỗ trợ file .js, .json, hoặc .ts');
      return null;
    }

    // Validate data
    if (!Array.isArray(data)) {
      console.log('❌ Dữ liệu phải là một mảng (array)');
      console.log('💡 Đảm bảo file export một array, ví dụ: export const mockDrugs = [...]');
      return null;
    }

    return data;
    
  } catch (error) {
    console.error('❌ Lỗi khi đọc file:', error.message);
    if (error.stack) {
      console.error('Stack trace:', error.stack);
    }
    return null;
  }
}

// Dữ liệu mẫu mặc định (nếu không import từ file)
let sampleDrugs = [
  {
    id: '1',
    name: 'Tên thuốc 1',
    safetyLevel: 'safe',
    classification: 'Phân loại thuốc',
    suitableFor: 'Độ tuổi phù hợp',
    instructions: 'Hướng dẫn sử dụng',
    manufacturer: 'Nhà sản xuất',
    contraindications: 'Chống chỉ định',
    warning: 'Cảnh báo khi sử dụng',
    ageGroups: ['children', 'adults', 'elderly'],
  },
];

// Tự động tìm và load file dữ liệu
const possibleDataFiles = [
  './drugs.ts',         // TypeScript file
  './drugs.js',
  './data/drugs.ts',    // TypeScript trong thư mục data
  './data/drugs.js',
  '../data/drugs.ts',
  '../data/drugs.js',
  './drugs.json',
  './data/drugs.json',
];

async function autoLoadData() {
  for (const file of possibleDataFiles) {
    if (fs.existsSync(file)) {
      console.log(`✨ Tìm thấy file dữ liệu: ${file}`);
      const data = await importFromTSFile(file);
      if (data && data.length > 0) {
        sampleDrugs = data;
        console.log(`✅ Đã load ${sampleDrugs.length} thuốc từ file\n`);
        return true;
      }
    }
  }
  console.log('⚠️  Không tìm thấy file dữ liệu. Sử dụng dữ liệu mẫu mặc định.\n');
  return false;
}


// ==================== FUNCTIONS ====================

// Hiển thị menu
function showMenu() {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║     🏥 DRUG UPLOAD MANAGEMENT TOOL    ║');
  console.log('╚════════════════════════════════════════╝\n');
  console.log(`📦 Dữ liệu mẫu hiện có: ${sampleDrugs.length} thuốc\n`);
  console.log('1. 📊 Xem dữ liệu hiện tại trong Firestore');
  console.log(`2. ➕ Upload dữ liệu mẫu (${sampleDrugs.length} thuốc)`);
  console.log('3. 🆕 Thêm thuốc mới (nhập thủ công)');
  console.log('4. ✏️  Cập nhật thuốc (theo ID)');
  console.log('5. 🗑️  Xóa thuốc (theo ID)');
  console.log('6. 🧹 Xóa TẤT CẢ dữ liệu');
  console.log('7. 📥 Import từ file (.ts/.js/.json)');
  console.log('8. 📤 Export ra file JSON');
  console.log('9. 🔄 Reload dữ liệu từ file');
  console.log('0. 🚪 Thoát\n');
  console.log('💡 Hỗ trợ TypeScript - Auto convert .ts → .js');
}

// 1. Xem dữ liệu hiện tại
async function viewCurrentData() {
  try {
    const snapshot = await db.collection('drugs').get();
    
    if (snapshot.empty) {
      console.log('\n📭 Không có dữ liệu trong Firestore\n');
      return;
    }

    console.log(`\n📋 Tìm thấy ${snapshot.size} thuốc:\n`);
    console.log('─'.repeat(80));
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      console.log(`ID: ${doc.id}`);
      console.log(`Tên: ${data.name}`);
      console.log(`Mức độ an toàn: ${data.safetyLevel}`);
      console.log(`Phân loại: ${data.classification}`);
      console.log(`Phù hợp cho: ${data.suitableFor}`);
      console.log(`Hướng dẫn: ${data.instructions}`);
      console.log(`Nhà SX: ${data.manufacturer}`);
      console.log(`Chú ý khi sử dụng: ${data.contraindications}`);
      console.log(`Cảnh báo: ${data.warning}`);
      console.log(`Nhóm tuổi: ${Array.isArray(data.ageGroups) ? data.ageGroups.join(', ') : 'N/A'}`);
      console.log('─'.repeat(80));
    });
  } catch (error) {
    console.error('❌ Lỗi:', error.message);
  }
}

// 2. Upload dữ liệu mẫu
async function uploadSampleData() {
  return new Promise((resolve) => {
    console.log(`\n📋 Bạn có ${sampleDrugs.length} thuốc trong danh sách mẫu\n`);
    
    // Hiển thị preview
    console.log('Preview 3 thuốc đầu tiên:');
    console.log('─'.repeat(60));
    sampleDrugs.slice(0, 3).forEach(drug => {
      console.log(`  • ${drug.name} (${drug.classification})`);
    });
    console.log('─'.repeat(60));
    
    rl.question(`\n⚠️  Upload ${sampleDrugs.length} thuốc vào Firestore? (y/n): `, async (answer) => {
      if (answer.toLowerCase() !== 'y') {
        console.log('❌ Đã hủy');
        resolve();
        return;
      }

      try {
        console.log('\n🚀 Đang upload...\n');
        const batch = db.batch();
        
        sampleDrugs.forEach((drug) => {
          const docRef = db.collection('drugs').doc(drug.id);
          batch.set(docRef, {
            ...drug,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
          });
          console.log(`  ✓ ${drug.name}`);
        });
        
        await batch.commit();
        console.log(`\n✅ Upload thành công ${sampleDrugs.length} thuốc!\n`);
      } catch (error) {
        console.error('❌ Lỗi:', error.message);
      }
      resolve();
    });
  });
}

// 3. Thêm thuốc mới
async function addNewDrug() {
  console.log('\n📝 Nhập thông tin thuốc mới:\n');
  
  const drug = {};
  
  return new Promise((resolve) => {
    const questions = [
      { key: 'id', prompt: 'ID (vd: 7): ' },
      { key: 'name', prompt: 'Tên thuốc: ' },
      { key: 'safetyLevel', prompt: 'Mức độ an toàn (safe/caution/warning): ' },
      { key: 'classification', prompt: 'Phân loại: ' },
      { key: 'suitableFor', prompt: 'Phù hợp cho: ' },
      { key: 'instructions', prompt: 'Hướng dẫn sử dụng: ' },
      { key: 'manufacturer', prompt: 'Nhà sản xuất: ' },
      { key: 'contraindications', prompt: 'Chống chỉ định: ' },
      { key: 'warning', prompt: 'Cảnh báo: ' },
      { key: 'ageGroups', prompt: 'Nhóm tuổi (children,adults,elderly): ' },
    ];

    let index = 0;
    
    const askQuestion = () => {
      if (index < questions.length) {
        rl.question(questions[index].prompt, (answer) => {
          if (questions[index].key === 'ageGroups') {
            drug[questions[index].key] = answer.split(',').map(s => s.trim());
          } else {
            drug[questions[index].key] = answer;
          }
          index++;
          askQuestion();
        });
      } else {
        // Hoàn thành nhập liệu
        saveDrug(drug).then(resolve);
      }
    };
    
    askQuestion();
  });
}

async function saveDrug(drug) {
  try {
    await db.collection('drugs').doc(drug.id).set({
      ...drug,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log(`\n✅ Đã thêm thuốc: ${drug.name}\n`);
  } catch (error) {
    console.error('❌ Lỗi:', error.message);
  }
}

// 4. Cập nhật thuốc
async function updateDrug() {
  return new Promise((resolve) => {
    rl.question('Nhập ID thuốc cần cập nhật: ', async (id) => {
      try {
        const doc = await db.collection('drugs').doc(id).get();
        
        if (!doc.exists) {
          console.log(`\n❌ Không tìm thấy thuốc với ID: ${id}\n`);
          resolve();
          return;
        }

        console.log('\n📄 Dữ liệu hiện tại:');
        console.log(JSON.stringify(doc.data(), null, 2));
        
        rl.question('\nNhập tên field cần update (vd: warning): ', (field) => {
          rl.question('Nhập giá trị mới: ', async (value) => {
            try {
              await db.collection('drugs').doc(id).update({
                [field]: value,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
              });
              console.log(`\n✅ Đã cập nhật ${field} cho thuốc ID: ${id}\n`);
            } catch (error) {
              console.error('❌ Lỗi:', error.message);
            }
            resolve();
          });
        });
      } catch (error) {
        console.error('❌ Lỗi:', error.message);
        resolve();
      }
    });
  });
}

// 5. Xóa thuốc
async function deleteDrug() {
  return new Promise((resolve) => {
    rl.question('Nhập ID thuốc cần xóa: ', (id) => {
      rl.question(`⚠️  Xác nhận xóa thuốc ID ${id}? (y/n): `, async (confirm) => {
        if (confirm.toLowerCase() === 'y') {
          try {
            await db.collection('drugs').doc(id).delete();
            console.log(`\n✅ Đã xóa thuốc ID: ${id}\n`);
          } catch (error) {
            console.error('❌ Lỗi:', error.message);
          }
        } else {
          console.log('❌ Đã hủy');
        }
        resolve();
      });
    });
  });
}

// 6. Xóa tất cả
async function clearAllData() {
  return new Promise((resolve) => {
    rl.question('⚠️⚠️⚠️  XÓA TẤT CẢ DỮ LIỆU? Không thể hoàn tác! (yes/no): ', async (answer) => {
      if (answer.toLowerCase() !== 'yes') {
        console.log('❌ Đã hủy');
        resolve();
        return;
      }

      try {
        console.log('\n🗑️  Đang xóa...');
        const snapshot = await db.collection('drugs').get();
        const batch = db.batch();
        
        snapshot.docs.forEach((doc) => {
          batch.delete(doc.ref);
        });
        
        await batch.commit();
        console.log(`\n✅ Đã xóa ${snapshot.size} thuốc\n`);
      } catch (error) {
        console.error('❌ Lỗi:', error.message);
      }
      resolve();
    });
  });
}

// 7. Import JS/JSON/TS
async function importFromJSON() {
  return new Promise((resolve) => {
    rl.question('Nhập đường dẫn file (.ts/.js/.json): ', async (filepath) => {
      const data = await importFromTSFile(filepath);
      
      if (!data) {
        resolve();
        return;
      }

      try {
        console.log(`\n📥 Tìm thấy ${data.length} thuốc trong file`);
        
        // Preview
        console.log('\nPreview 3 thuốc đầu tiên:');
        console.log('─'.repeat(60));
        data.slice(0, 3).forEach(drug => {
          console.log(`  • ${drug.name || 'N/A'} (${drug.classification || 'N/A'})`);
        });
        console.log('─'.repeat(60));
        
        rl.question('\nUpload vào Firestore? (y/n): ', async (confirm) => {
          if (confirm.toLowerCase() === 'y') {
            const batch = db.batch();
            
            data.forEach((drug) => {
              const docRef = db.collection('drugs').doc(drug.id);
              batch.set(docRef, {
                ...drug,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
              });
            });
            
            await batch.commit();
            console.log(`\n✅ Upload thành công ${data.length} thuốc\n`);
          }
          resolve();
        });
      } catch (error) {
        console.error('❌ Lỗi:', error.message);
        resolve();
      }
    });
  });
}

// 9. Reload dữ liệu từ file
async function reloadDataFromFile() {
  return new Promise(async (resolve) => {
    console.log('\n🔄 Đang tìm file dữ liệu...\n');
    const loaded = await autoLoadData();
    
    if (loaded) {
      console.log('✅ Đã reload dữ liệu thành công!');
    } else {
      rl.question('Nhập đường dẫn file để load: ', async (filepath) => {
        const data = await importFromTSFile(filepath);
        if (data && data.length > 0) {
          sampleDrugs = data;
          console.log(`\n✅ Đã load ${sampleDrugs.length} thuốc từ ${filepath}\n`);
        }
        resolve();
      });
      return;
    }
    resolve();
  });
}

// 8. Export JSON
async function exportToJSON() {
  return new Promise((resolve) => {
    rl.question('Nhập tên file output (vd: drugs.json): ', async (filename) => {
      try {
        const snapshot = await db.collection('drugs').get();
        const drugs = [];
        
        snapshot.forEach((doc) => {
          drugs.push({ id: doc.id, ...doc.data() });
        });
        
        const fs = require('fs');
        fs.writeFileSync(filename, JSON.stringify(drugs, null, 2));
        
        console.log(`\n✅ Đã export ${drugs.length} thuốc vào ${filename}\n`);
      } catch (error) {
        console.error('❌ Lỗi:', error.message);
      }
      resolve();
    });
  });
}

// ==================== MAIN ====================

async function main() {
  // Auto-load data từ file nếu có
  await autoLoadData();
  
  let running = true;

  while (running) {
    showMenu();
    
    const choice = await new Promise((resolve) => {
      rl.question('Chọn chức năng (0-9): ', resolve);
    });

    switch (choice) {
      case '1':
        await viewCurrentData();
        break;
      case '2':
        await uploadSampleData();
        break;
      case '3':
        await addNewDrug();
        break;
      case '4':
        await updateDrug();
        break;
      case '5':
        await deleteDrug();
        break;
      case '6':
        await clearAllData();
        break;
      case '7':
        await importFromJSON();
        break;
      case '8':
        await exportToJSON();
        break;
      case '9':
        await reloadDataFromFile();
        break;
      case '0':
        console.log('\n👋 Tạm biệt!\n');
        running = false;
        break;
      default:
        console.log('\n❌ Lựa chọn không hợp lệ\n');
    }
  }

  rl.close();
  process.exit(0);
}

main();