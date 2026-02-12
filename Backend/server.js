// server.js
const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const morgan = require('morgan');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// ==================== SECURITY & MIDDLEWARE ====================

app.use(helmet());
app.use(compression());
app.use(morgan('combined'));
app.set('trust proxy', true);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100000,
  message: 'Quá nhiều yêu cầu từ IP này, vui lòng thử lại sau.'
});
app.use('/api/', limiter);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

app.use(cors({
  origin: "*",
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==================== FIREBASE INITIALIZATION ====================

let db, auth;

try {
  const serviceAccount = require('./serviceAccountKey.json');
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  db = admin.firestore();
  auth = admin.auth();
  console.log('✅ Firebase Admin initialized successfully');
} catch (error) {
  console.error('❌ Firebase initialization error:', error);
  process.exit(1);
}

// ==================== AUTHENTICATION MIDDLEWARE ====================

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Không tìm thấy token xác thực'
      });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      emailVerified: decodedToken.email_verified
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    
    if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({
        success: false,
        message: 'Token đã hết hạn',
        code: 'TOKEN_EXPIRED'
      });
    }
    
    return res.status(401).json({
      success: false,
      message: 'Xác thực thất bại'
    });
  }
};

// ==================== DRUG ANALYSIS HELPER FUNCTIONS ====================

// Phân tích tương tác thuốc
function analyzeDrugInteractions(drug, userMedications) {
  const warnings = [];
  
  if (!drug.interactions || !userMedications || userMedications.length === 0) {
    return warnings;
  }
  
  drug.interactions.forEach(interaction => {
    const isUsingDrug = userMedications.some(
      med => med.drugId === interaction.drugId || 
             med.name.toLowerCase() === interaction.drugName.toLowerCase()
    );
    
    if (isUsingDrug) {
      warnings.push({
        interactingDrugId: interaction.drugId,
        interactingDrugName: interaction.drugName,
        severityLevel: interaction.severityLevel,
        effect: interaction.effect,
        recommendation: interaction.recommendation,
        shouldAvoid: interaction.severityLevel === 'major' || interaction.severityLevel === 'severe'
      });
    }
  });
  
  return warnings.sort((a, b) => {
    const priority = { minor: 1, moderate: 2, major: 3, severe: 4 };
    return (priority[b.severityLevel] || 0) - (priority[a.severityLevel] || 0);
  });
}

// Phân tích dị ứng
function analyzeAllergies(drug, userAllergies) {
  const warnings = [];
  
  if (!userAllergies || userAllergies.length === 0) {
    return warnings;
  }
  
  // Kiểm tra allergens trong thuốc
  if (drug.allergens && drug.allergens.length > 0) {
    drug.allergens.forEach(allergen => {
      const userAllergy = userAllergies.find(
        allergy => allergy.toLowerCase().includes(allergen.toLowerCase()) ||
                   allergen.toLowerCase().includes(allergy.toLowerCase())
      );
      
      if (userAllergy) {
        warnings.push({
          allergen: allergen,
          userAllergyId: userAllergy,
          severityLevel: 'severe',
          symptoms: ['Phản ứng dị ứng', 'Có thể gây sốc phản vệ'],
          recommendation: `Tuyệt đối KHÔNG SỬ DỤNG thuốc này do bạn bị dị ứng với ${allergen}. Vui lòng tham khảo ý kiến bác sĩ để được kê đơn thuốc thay thế an toàn.`,
          shouldAvoid: true
        });
      }
    });
  }
  
  // Kiểm tra tên thuốc trực tiếp
  const isDrugAllergy = userAllergies.some(
    allergy => drug.name.toLowerCase().includes(allergy.toLowerCase()) ||
               allergy.toLowerCase().includes(drug.name.toLowerCase())
  );
  
  if (isDrugAllergy) {
    warnings.push({
      allergen: drug.name,
      userAllergyId: drug.name,
      severityLevel: 'severe',
      symptoms: ['Phản ứng dị ứng nghiêm trọng'],
      recommendation: `TUYỆT ĐỐI KHÔNG SỬ DỤNG ${drug.name} do bạn đã có tiền sử dị ứng với thuốc này. Vui lòng liên hệ bác sĩ ngay lập tức.`,
      shouldAvoid: true
    });
  }
  
  return warnings;
}

// Phân tích chống chỉ định
function analyzeContraindications(drug, userHealthConditions) {
  const warnings = [];
  
  if (!userHealthConditions || userHealthConditions.length === 0) {
    return warnings;
  }
  
  // Kiểm tra contraindications trực tiếp
  if (drug.contraindications && drug.contraindications.length > 0) {
    drug.contraindications.forEach(contraindication => {
      const hasCondition = userHealthConditions.some(
        condition => condition.toLowerCase().includes(contraindication.condition.toLowerCase()) ||
                    contraindication.condition.toLowerCase().includes(condition.toLowerCase())
      );
      
      if (hasCondition) {
        warnings.push({
          condition: contraindication.condition,
          userConditionId: contraindication.condition,
          severityLevel: contraindication.severityLevel,
          reason: contraindication.reason,
          recommendation: contraindication.recommendation,
          shouldAvoid: contraindication.severityLevel === 'absolute_contraindicated' ||
                      contraindication.severityLevel === 'contraindicated'
        });
      }
    });
  }
  
  // Phân tích dựa trên organ risks
  if (drug.organRisks && drug.organRisks.length > 0) {
    const organConditionMap = {
      liver: ['suy gan', 'viêm gan', 'xơ gan', 'gan nhiễm mỡ', 'men gan cao'],
      kidney: ['suy thận', 'viêm thận', 'sỏi thận', 'thận mãn', 'lọc máu'],
      heart: ['suy tim', 'nhồi máu cơ tim', 'rối loạn nhịp tim', 'tim mạch', 'cao huyết áp', 'huyết áp thấp'],
      stomach: ['viêm dạ dày', 'loét dạ dày', 'trào ngược', 'đau dạ dày'],
      lungs: ['hen suyễn', 'bpoc', 'copd', 'lao phổi', 'viêm phổi', 'khó thở'],
      brain: ['động kinh', 'parkinson', 'alzheimer', 'đột quỵ', 'sa sút trí tuệ']
    };
    
    drug.organRisks.forEach(risk => {
      const relatedConditions = organConditionMap[risk.organ.toLowerCase()] || [];
      
      relatedConditions.forEach(conditionKeyword => {
        const hasRelatedCondition = userHealthConditions.some(
          condition => condition.toLowerCase().includes(conditionKeyword)
        );
        
        if (hasRelatedCondition && risk.riskLevel !== 'safe') {
          const severityMap = {
            'caution': 'warning',
            'danger': 'contraindicated'
          };
          
          warnings.push({
            condition: conditionKeyword,
            userConditionId: conditionKeyword,
            severityLevel: severityMap[risk.riskLevel] || 'warning',
            reason: `${drug.name} có nguy cơ ${risk.riskLevel === 'danger' ? 'cao' : 'trung bình'} đối với ${risk.organ}. ${risk.reason}`,
            recommendation: risk.riskLevel === 'danger' 
              ? `Cần tham khảo ý kiến bác sĩ trước khi sử dụng do bạn có tiền sử bệnh ${conditionKeyword}.`
              : `Sử dụng thận trọng và theo dõi chặt chẽ. Tham khảo bác sĩ nếu có triệu chứng bất thường.`,
            shouldAvoid: risk.riskLevel === 'danger'
          });
        }
      });
    });
  }
  
  // Loại bỏ duplicates
  const uniqueWarnings = warnings.filter((warning, index, self) =>
    index === self.findIndex(w => w.condition === warning.condition)
  );
  
  return uniqueWarnings.sort((a, b) => {
    const priority = { warning: 1, contraindicated: 3, absolute_contraindicated: 4 };
    return (priority[b.severityLevel] || 0) - (priority[a.severityLevel] || 0);
  });
}

// Tạo safety overview
function createSafetyOverview(interactions, allergies, contraindications) {
  const warningCount = {
    interactions: interactions.length,
    allergies: allergies.length,
    contraindications: contraindications.length
  };
  
  const hasCriticalAllergy = allergies.some(a => a.shouldAvoid);
  const hasCriticalInteraction = interactions.some(i => i.shouldAvoid);
  const hasCriticalContraindication = contraindications.some(c => c.shouldAvoid);
  
  let overallRiskLevel = 'safe';
  let canUse = true;
  let mainConcerns = [];
  let generalRecommendation = '';
  
  if (hasCriticalAllergy) {
    overallRiskLevel = 'critical';
    canUse = false;
    mainConcerns.push('Nguy cơ dị ứng nghiêm trọng');
    generalRecommendation = '🚫 TUYỆT ĐỐI KHÔNG SỬ DỤNG thuốc này do nguy cơ phản ứng dị ứng nghiêm trọng. Vui lòng tham khảo bác sĩ để được kê đơn thuốc thay thế an toàn.';
  } else if (hasCriticalContraindication) {
    overallRiskLevel = 'critical';
    canUse = false;
    mainConcerns.push('Chống chỉ định tuyệt đối');
    generalRecommendation = '🚫 KHÔNG NÊN SỬ DỤNG thuốc này do tình trạng sức khỏe hiện tại của bạn. Vui lòng tham khảo ý kiến bác sĩ trước khi sử dụng.';
  } else if (hasCriticalInteraction) {
    overallRiskLevel = 'danger';
    canUse = false;
    mainConcerns.push('Tương tác thuốc nghiêm trọng');
    generalRecommendation = '⚠️ Cần thận trọng cao độ do có tương tác nghiêm trọng với thuốc bạn đang sử dụng. Tham khảo bác sĩ hoặc dược sĩ trước khi dùng.';
  } else if (contraindications.length > 0) {
    overallRiskLevel = 'caution';
    canUse = true;
    mainConcerns.push('Cần theo dõi chặt chẽ');
    generalRecommendation = '⚠️ Có thể sử dụng nhưng cần thận trọng và theo dõi sát sao. Nên tham khảo ý kiến bác sĩ để đảm bảo an toàn.';
  } else if (interactions.length > 0) {
    overallRiskLevel = 'caution';
    canUse = true;
    mainConcerns.push('Tương tác thuốc nhẹ');
    generalRecommendation = 'ℹ️ Có tương tác nhẹ với thuốc đang dùng. Nên tham khảo dược sĩ về cách sử dụng phù hợp.';
  } else {
    overallRiskLevel = 'safe';
    canUse = true;
    generalRecommendation = '✅ Thuốc này an toàn với hồ sơ sức khỏe hiện tại của bạn. Hãy sử dụng theo đúng hướng dẫn.';
  }
  
  return {
    overallRiskLevel,
    canUse,
    mainConcerns,
    generalRecommendation,
    warningCount
  };
}

// ==================== SOCKET.IO REALTIME ====================

const listeners = new Map();

io.on('connection', (socket) => {
  console.log('✅ Client connected:', socket.id);

  socket.on('subscribe:drugs', () => {
    console.log('📡 Client subscribed to drugs:', socket.id);
    
    const unsubscribe = db.collection('drugs').onSnapshot(
      (snapshot) => {
        const drugs = [];
        snapshot.forEach((doc) => {
          drugs.push({ id: doc.id, ...doc.data() });
        });
        
        socket.emit('drugs:update', { success: true, data: drugs });
        
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') { 
            socket.emit('drug:changed', { 
              type: 'added', 
              data: { id: change.doc.id, ...change.doc.data() } 
            }); 
          }
          if (change.type === 'modified') {
            socket.emit('drug:changed', {
              type: 'modified',
              data: { id: change.doc.id, ...change.doc.data() }
            });
          }
          if (change.type === 'removed') {
            socket.emit('drug:changed', {
              type: 'removed',
              data: { id: change.doc.id }
            });
          }
        });
      },
      (error) => {
        console.error('❌ Error in drugs listener:', error);
        socket.emit('drugs:error', { error: error.message });
      }
    );
    
    listeners.set(`${socket.id}:drugs`, unsubscribe);
  });

  socket.on('subscribe:drug', (drugId) => {
    if (!drugId) {
      socket.emit('drug:error', { error: 'Drug ID is required' });
      return;
    }

    const unsubscribe = db.collection('drugs').doc(drugId).onSnapshot(
      (doc) => {
        if (doc.exists) {
          socket.emit('drug:update', {
            success: true,
            data: { id: doc.id, ...doc.data() }
          });
        } else {
          socket.emit('drug:error', { error: 'Drug not found' });
        }
      },
      (error) => {
        socket.emit('drug:error', { error: error.message });
      }
    );

    listeners.set(`${socket.id}:drug:${drugId}`, unsubscribe);
  });

  socket.on('subscribe:user:profile', (userId) => {
    if (!userId) {
      socket.emit('user:profile:error', { error: 'User ID is required' });
      return;
    }
    
    const unsubscribe = db.collection('users').doc(userId).onSnapshot(
      (doc) => {
        if (doc.exists) {
          socket.emit('user:profile:update', { 
            success: true, 
            data: { uid: doc.id, ...doc.data() }
          });
        } else {
          socket.emit('user:profile:error', { error: 'User not found' });
        }
      },
      (error) => {
        socket.emit('user:profile:error', { error: error.message });
      }
    );
    
    listeners.set(`${socket.id}:user:profile:${userId}`, unsubscribe);
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
    
    listeners.forEach((unsubscribe, key) => {
      if (key.startsWith(socket.id)) {
        unsubscribe();
        listeners.delete(key);
      }
    });
  });
});

// ==================== DRUGS API ====================

app.get('/api/drugs', async (req, res) => {
  try {
    const snapshot = await db.collection('drugs').get();
    const data = [];
    snapshot.forEach(doc => {
      data.push({ id: doc.id, ...doc.data() });
    });
    res.json({ success: true, data, count: data.length });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/drugs/:id', async (req, res) => {
  try {
    const doc = await db.collection('drugs').doc(req.params.id).get();
    if (!doc.exists) {
      return res.status(404).json({ success: false, message: 'Drug not found' });
    }
    res.json({ success: true, data: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/drugs', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    const drugData = {
      ...data,
      interactions: data.interactions || [],
      allergens: data.allergens || [],
      contraindications: data.contraindications || [],
      organRisks: data.organRisks || [],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };
    
    const docRef = await db.collection('drugs').add(drugData);
    
    res.json({ 
      success: true, 
      message: 'Drug created successfully',
      id: docRef.id 
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/drugs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    
    await db.collection('drugs').doc(id).update({
      ...data,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({ 
      success: true, 
      message: 'Drug updated successfully'
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/drugs/:id', authenticateToken, async (req, res) => {
  try {
    await db.collection('drugs').doc(req.params.id).delete();
    res.json({ 
      success: true, 
      message: 'Drug deleted successfully'
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== USER PROFILE API ====================

app.get('/api/users/:userId/profile', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      const defaultProfile = {
        displayName: '',
        email: req.user.email,
        phone: '',
        location: '',
        bio: '',
        dateOfBirth: '',
        gender: '',
        bloodType: '',
        height: '',
        weight: '',
        healthConditions: [],
        currentMedications: [],
        allergies: [],
        notifications: {
          medicationReminders: true,
          drugInteractionAlerts: true,
          healthTips: true,
          newsletter: false
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      
      await db.collection('users').doc(userId).set(defaultProfile);
      
      return res.json({
        success: true,
        data: { uid: userId, ...defaultProfile }
      });
    }
    
    const userData = userDoc.data();
    
    res.json({
      success: true,
      data: {
        uid: userId,
        displayName: userData.displayName || '',
        email: userData.email || req.user.email,
        phone: userData.phone || '',
        location: userData.location || '',
        bio: userData.bio || '',
        dateOfBirth: userData.dateOfBirth || '',
        gender: userData.gender || '',
        bloodType: userData.bloodType || '',
        height: userData.height || '',
        weight: userData.weight || '',
        healthConditions: userData.healthConditions || [],
        currentMedications: userData.currentMedications || [],
        allergies: userData.allergies || [],
        notifications: userData.notifications || {
          medicationReminders: true,
          drugInteractionAlerts: true,
          healthTips: true,
          newsletter: false
        },
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy thông tin người dùng'
    });
  }
});

app.put('/api/users/:userId/profile', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const updateData = {};
    const allowedFields = [
      'displayName', 'phone', 'location', 'bio',
      'dateOfBirth', 'gender', 'bloodType', 'height', 'weight'
    ];
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    
    updateData.updatedAt = admin.firestore.FieldValue.serverTimestamp();
    
    await db.collection('users').doc(userId).set(updateData, { merge: true });
    
    res.json({
      success: true,
      message: 'Cập nhật thông tin thành công',
      data: updateData
    });
  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật thông tin'
    });
  }
});

app.post('/api/users/:userId/medications', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const { drugId, name, frequency, startDate, notes, time } = req.body;
    
    if (!drugId || !name) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin thuốc'
      });
    }
    
    const medication = {
      drugId,
      name,
      time: time || '',
      frequency: frequency || '',
      startDate: startDate || new Date().toISOString(),
      notes: notes || '',
      dateAdded: new Date().toISOString()
    };
    
    await db.collection('users').doc(userId).update({
      currentMedications: admin.firestore.FieldValue.arrayUnion(medication),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({
      success: true,
      message: 'Thêm thuốc thành công',
      data: medication
    });
  } catch (error) {
    console.error('Add medication error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi thêm thuốc'
    });
  }
});

app.delete('/api/users/:userId/medications/:drugId', authenticateToken, async (req, res) => {
  try {
    const { userId, drugId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const medications = userData.currentMedications || [];
    
    const updatedMedications = medications.filter(med => med.drugId !== drugId);
    
    await db.collection('users').doc(userId).update({
      currentMedications: updatedMedications,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({
      success: true,
      message: 'Xóa thuốc thành công'
    });
  } catch (error) {
    console.error('Remove medication error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa thuốc'
    });
  }
});

app.post('/api/users/:userId/health-conditions', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const { condition } = req.body;
    
    if (!condition) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin tình trạng sức khỏe'
      });
    }
    
    await db.collection('users').doc(userId).update({
      healthConditions: admin.firestore.FieldValue.arrayUnion(condition),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({
      success: true,
      message: 'Thêm tình trạng sức khỏe thành công'
    });
  } catch (error) {
    console.error('Add health condition error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi thêm tình trạng sức khỏe'
    });
  }
});

app.delete('/api/users/:userId/health-conditions/:condition', authenticateToken, async (req, res) => {
  try {
    const { userId, condition } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const conditions = userData.healthConditions || [];
    
    const updatedConditions = conditions.filter(c => c !== decodeURIComponent(condition));
    
    await db.collection('users').doc(userId).update({
      healthConditions: updatedConditions,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({
      success: true,
      message: 'Xóa tình trạng sức khỏe thành công'
    });
  } catch (error) {
    console.error('Remove health condition error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa tình trạng sức khỏe'
    });
  }
});

app.post('/api/users/:userId/allergies', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const { allergy } = req.body;
    
    if (!allergy) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin dị ứng'
      });
    }
    
    await db.collection('users').doc(userId).update({
      allergies: admin.firestore.FieldValue.arrayUnion(allergy),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({
      success: true,
      message: 'Thêm dị ứng thành công'
    });
  } catch (error) {
    console.error('Add allergy error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi thêm dị ứng'
    });
  }
});

app.delete('/api/users/:userId/allergies/:allergy', authenticateToken, async (req, res) => {
  try {
    const { userId, allergy } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const allergies = userData.allergies || [];
    
    const updatedAllergies = allergies.filter(a => a !== decodeURIComponent(allergy));
    
    await db.collection('users').doc(userId).update({
      allergies: updatedAllergies,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({
      success: true,
      message: 'Xóa dị ứng thành công'
    });
  } catch (error) {
    console.error('Remove allergy error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi xóa dị ứng'
    });
  }
});

app.put('/api/users/:userId/notifications', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const notifications = req.body;
    
    await db.collection('users').doc(userId).update({
      notifications,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({
      success: true,
      message: 'Cập nhật cài đặt thông báo thành công'
    });
  } catch (error) {
    console.error('Update notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật thông báo'
    });
  }
});

// ==================== DRUG ANALYSIS API (CÁ NHÂN HÓA) ====================

app.post('/api/users/:userId/analyze-drug/:drugId', authenticateToken, async (req, res) => {
  try {
    const { userId, drugId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    // Lấy thông tin thuốc
    const drugDoc = await db.collection('drugs').doc(drugId).get();
    if (!drugDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thuốc'
      });
    }
    
    // Lấy thông tin người dùng
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin người dùng'
      });
    }
    
    const drug = { id: drugDoc.id, ...drugDoc.data() };
    const userData = userDoc.data();
    
    // Phân tích
    const drugInteractions = analyzeDrugInteractions(drug, userData.currentMedications || []);
    const allergyWarnings = analyzeAllergies(drug, userData.allergies || []);
    const contraindicationWarnings = analyzeContraindications(drug, userData.healthConditions || []);
    const safetyOverview = createSafetyOverview(drugInteractions, allergyWarnings, contraindicationWarnings);
    
    const analysis = {
      drugInteractions,
      allergyWarnings,
      contraindicationWarnings,
      safetyOverview
    };
    
    res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    console.error('Analyze drug error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi phân tích thuốc'
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Server running',
    timestamp: new Date().toISOString(),
    activeConnections: io.engine.clientsCount,
    activeListeners: listeners.size
  });
});

// server-health-api.js - Thêm vào server.js hiện tại

// ==================== HEALTH SCORE & WARNINGS API ====================

// Helper functions for health score calculation
function calculateSleepPenalty(sleepPercentage) {
  if (sleepPercentage < 30) return 30;
  if (sleepPercentage >= 30 && sleepPercentage < 50) return 20;
  if (sleepPercentage >= 50 && sleepPercentage < 70) return 10;
  return 0;
}

function calculateStressPenalty(stressPercentage) {
  if (stressPercentage >= 70) return 30;
  if (stressPercentage >= 50 && stressPercentage < 70) return 20;
  if (stressPercentage > 30 && stressPercentage < 50) return 10;
  return 0;
}

function calculateActivityPenalty(activityPercentage) {
  if (activityPercentage < 30) return 30;
  if (activityPercentage >= 30 && activityPercentage < 50) return 20;
  if (activityPercentage >= 50 && activityPercentage < 70) return 10;
  return 0;
}

function calculateHealthScore(checkIns) {
  const recentCheckIns = checkIns
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  if (recentCheckIns.length === 0) {
    return {
      totalScore: 100,
      sleepPenalty: 0,
      stressPenalty: 0,
      activityPenalty: 0,
      trend: 'stable',
      daysAnalyzed: 0
    };
  }

  let totalSleepPenalty = 0;
  let totalStressPenalty = 0;
  let totalActivityPenalty = 0;

  recentCheckIns.forEach(checkIn => {
    totalSleepPenalty += calculateSleepPenalty(checkIn.metrics.sleep);
    totalStressPenalty += calculateStressPenalty(checkIn.metrics.stress);
    totalActivityPenalty += calculateActivityPenalty(checkIn.metrics.activity);
  });

  const avgSleepPenalty = totalSleepPenalty / recentCheckIns.length;
  const avgStressPenalty = totalStressPenalty / recentCheckIns.length;
  const avgActivityPenalty = totalActivityPenalty / recentCheckIns.length;

  const totalPenalty = avgSleepPenalty + avgStressPenalty + avgActivityPenalty;
  const totalScore = Math.max(0, Math.min(100, 100 - totalPenalty));

  let trend = 'stable';
  if (recentCheckIns.length >= 6) {
    const recent5 = recentCheckIns.slice(0, 5);
    const previous5 = recentCheckIns.slice(5, 10);

    const recent5Penalty = recent5.reduce((sum, ci) => 
      sum + calculateSleepPenalty(ci.metrics.sleep) + 
      calculateStressPenalty(ci.metrics.stress) + 
      calculateActivityPenalty(ci.metrics.activity), 0) / recent5.length;

    const previous5Penalty = previous5.reduce((sum, ci) => 
      sum + calculateSleepPenalty(ci.metrics.sleep) + 
      calculateStressPenalty(ci.metrics.stress) + 
      calculateActivityPenalty(ci.metrics.activity), 0) / previous5.length;

    if (recent5Penalty < previous5Penalty - 5) {
      trend = 'improving';
    } else if (recent5Penalty > previous5Penalty + 5) {
      trend = 'declining';
    }
  }

  return {
    totalScore: Math.round(totalScore),
    sleepPenalty: Math.round(avgSleepPenalty),
    stressPenalty: Math.round(avgStressPenalty),
    activityPenalty: Math.round(avgActivityPenalty),
    trend,
    daysAnalyzed: recentCheckIns.length
  };
}

function generateHealthWarnings(healthScore, checkIns) {
  const warnings = [];
  const timestamp = new Date().toISOString();
  const today = new Date().toISOString().split('T')[0];

  if (healthScore.totalScore < 50) {
    warnings.push({
      id: `overall-critical-${today}`,
      level: 'danger',
      title: '⚠️ Tình trạng sức khỏe đáng lo ngại',
      message: `Điểm sức khỏe: ${healthScore.totalScore}/100 - Mức nguy hiểm`,
      details: `Trong ${healthScore.daysAnalyzed} ngày qua, các chỉ số sức khỏe đang ở mức báo động. Điều này ảnh hưởng nghiêm trọng đến hiệu quả điều trị và tăng nguy cơ tác dụng phụ của thuốc.`,
      affectsMedication: true,
      recommendations: [
        'Tham khảo bác sĩ về tình trạng sức khỏe',
        'Xem xét điều chỉnh liều lượng thuốc',
        'Cải thiện giấc ngủ và giảm căng thẳng',
        'Tăng cường hoạt động thể chất'
      ],
      timestamp,
      read: false,
      category: 'overall'
    });
  } else if (healthScore.totalScore < 70) {
    warnings.push({
      id: `overall-caution-${today}`,
      level: 'caution',
      title: '⚠️ Cần cải thiện sức khỏe',
      message: `Điểm sức khỏe: ${healthScore.totalScore}/100 - Cần lưu ý`,
      details: `Các chỉ số sức khỏe ở mức trung bình, có thể ảnh hưởng đến hiệu quả hấp thu và tác dụng của thuốc.`,
      affectsMedication: true,
      recommendations: [
        'Duy trì uống thuốc đúng giờ',
        'Cải thiện thói quen sinh hoạt',
        'Tăng cường giấc ngủ chất lượng',
        'Quản lý căng thẳng hiệu quả hơn'
      ],
      timestamp,
      read: false,
      category: 'overall'
    });
  }

  if (healthScore.sleepPenalty >= 20) {
    warnings.push({
      id: `sleep-${healthScore.sleepPenalty >= 25 ? 'danger' : 'caution'}-${today}`,
      level: healthScore.sleepPenalty >= 25 ? 'danger' : 'caution',
      title: healthScore.sleepPenalty >= 25 ? '😴 Giấc ngủ kém nghiêm trọng' : '😴 Giấc ngủ chưa đủ',
      message: 'Chất lượng giấc ngủ đang ảnh hưởng sức khỏe',
      details: 'Thiếu ngủ giảm khả năng hấp thu thuốc, tăng nguy cơ tác dụng phụ. Một số thuốc có thể gây buồn ngủ hoặc mất ngủ.',
      affectsMedication: true,
      recommendations: [
        'Ngủ đủ 7-8 giờ mỗi đêm',
        'Tránh điện thoại trước khi ngủ',
        'Kiểm tra thuốc có ảnh hưởng giấc ngủ',
        'Gặp bác sĩ nếu mất ngủ kéo dài'
      ],
      timestamp,
      read: false,
      category: 'sleep'
    });
  }

  if (healthScore.stressPenalty >= 20) {
    warnings.push({
      id: `stress-${healthScore.stressPenalty >= 25 ? 'danger' : 'caution'}-${today}`,
      level: healthScore.stressPenalty >= 25 ? 'danger' : 'caution',
      title: healthScore.stressPenalty >= 25 ? '⚡ Căng thẳng mức độ cao' : '⚡ Căng thẳng đáng chú ý',
      message: 'Mức độ căng thẳng đang cao',
      details: 'Căng thẳng kéo dài tăng huyết áp, giảm miễn dịch, tương tác với thuốc tim mạch, an thần và giảm hiệu quả điều trị.',
      affectsMedication: true,
      recommendations: [
        'Thực hành thư giãn, thiền định',
        'Tập thể dục giảm căng thẳng',
        'Tránh caffeine và rượu bia',
        'Tìm kiếm hỗ trợ tâm lý nếu cần'
      ],
      timestamp,
      read: false,
      category: 'stress'
    });
  }

  if (healthScore.activityPenalty >= 20) {
    warnings.push({
      id: `activity-${healthScore.activityPenalty >= 25 ? 'danger' : 'caution'}-${today}`,
      level: healthScore.activityPenalty >= 25 ? 'danger' : 'caution',
      title: healthScore.activityPenalty >= 25 ? '🏃 Thiếu vận động nghiêm trọng' : '🏃 Cần tăng vận động',
      message: 'Mức độ hoạt động thể chất quá thấp',
      details: 'Ít vận động giảm lưu thông máu, ảnh hưởng hấp thu và chuyển hóa thuốc, đặc biệt với thuốc tim mạch, tiểu đường.',
      affectsMedication: true,
      recommendations: [
        'Tập nhẹ nhàng 30 phút/ngày',
        'Đi bộ sau bữa ăn',
        'Tránh ngồi quá lâu',
        'Tham khảo bác sĩ về tập luyện'
      ],
      timestamp,
      read: false,
      category: 'activity'
    });
  }

  if (healthScore.trend === 'declining' && healthScore.daysAnalyzed >= 6) {
    warnings.push({
      id: `trend-declining-${today}`,
      level: 'caution',
      title: '📉 Sức khỏe đang suy giảm',
      message: 'Xu hướng sức khỏe đang đi xuống',
      details: 'Các chỉ số sức khỏe có xu hướng xấu đi. Cần can thiệp kịp thời tránh ảnh hưởng điều trị.',
      affectsMedication: true,
      recommendations: [
        'Xem lại và điều chỉnh lối sống',
        'Đảm bảo uống thuốc đúng giờ',
        'Theo dõi triệu chứng bất thường',
        'Liên hệ bác sĩ nếu không cải thiện'
      ],
      timestamp,
      read: false,
      category: 'overall'
    });
  }

  return warnings;
}

// API: Lấy điểm sức khỏe và cảnh báo
app.get('/api/users/:userId/health-score', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }

    // Lấy tất cả check-ins của user
    const checkInsSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('dailyCheckIns')
      .orderBy('date', 'desc')
      .limit(10)
      .get();

    const checkIns = [];
    checkInsSnapshot.forEach(doc => {
      checkIns.push(doc.data());
    });

    // Tính điểm sức khỏe
    const healthScore = calculateHealthScore(checkIns);

    // Tạo cảnh báo
    const warnings = generateHealthWarnings(healthScore, checkIns);

    res.json({
      success: true,
      data: {
        healthScore,
        warnings,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Get health score error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi tính điểm sức khỏe'
    });
  }
});

// API: Lấy danh sách cảnh báo
app.get('/api/users/:userId/health-warnings', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }

    // Lấy check-ins để tính cảnh báo mới
    const checkInsSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('dailyCheckIns')
      .orderBy('date', 'desc')
      .limit(10)
      .get();

    const checkIns = [];
    checkInsSnapshot.forEach(doc => {
      checkIns.push(doc.data());
    });

    const healthScore = calculateHealthScore(checkIns);
    const newWarnings = generateHealthWarnings(healthScore, checkIns);

    // Lấy warnings đã lưu từ Firestore
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const savedWarnings = userData?.healthWarnings || [];

    // Tạo map của warnings cũ theo ID để tra cứu nhanh
    const savedWarningsMap = new Map();
    savedWarnings.forEach(w => {
      savedWarningsMap.set(w.id, w);
    });

    // Merge warnings: giữ trạng thái read từ warnings cũ
    const mergedWarnings = newWarnings.map(newW => {
      const savedW = savedWarningsMap.get(newW.id);
      if (savedW) {
        // Warning đã tồn tại, giữ trạng thái read
        return { ...newW, read: savedW.read };
      }
      // Warning mới, chưa đọc
      return { ...newW, read: false };
    });

    // Lưu lại warnings đã merge
    await db.collection('users').doc(userId).update({
      healthWarnings: mergedWarnings,
      lastWarningsUpdate: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Đếm số lượng chưa đọc
    const unreadCount = mergedWarnings.filter(w => !w.read).length;

    res.json({
      success: true,
      data: {
        warnings: mergedWarnings,
        unreadCount,
        healthScore
      }
    });
  } catch (error) {
    console.error('Get health warnings error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy cảnh báo sức khỏe'
    });
  }
});

// API: Đánh dấu cảnh báo đã đọc
app.put('/api/users/:userId/health-warnings/:warningId/read', authenticateToken, async (req, res) => {
  try {
    const { userId, warningId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }

    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const warnings = userData.healthWarnings || [];

    const updatedWarnings = warnings.map(w => 
      w.id === warningId ? { ...w, read: true } : w
    );

    await db.collection('users').doc(userId).update({
      healthWarnings: updatedWarnings,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({
      success: true,
      message: 'Đã đánh dấu đã đọc'
    });
  } catch (error) {
    console.error('Mark warning as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật trạng thái'
    });
  }
});

// API: Đánh dấu tất cả cảnh báo đã đọc
app.put('/api/users/:userId/health-warnings/read-all', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (req.user.uid !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }

    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const warnings = userData.healthWarnings || [];

    const updatedWarnings = warnings.map(w => ({ ...w, read: true }));

    await db.collection('users').doc(userId).update({
      healthWarnings: updatedWarnings,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({
      success: true,
      message: 'Đã đánh dấu tất cả đã đọc'
    });
  } catch (error) {
    console.error('Mark all warnings as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật trạng thái'
    });
  }
});

// Thêm vào cuối file server.js
console.log('✅ Health Score & Warnings API enabled');
// ==================== SERVER START ====================

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔════════════════════════════════════════╗
║  🚀 Server running on port ${PORT}       ║
║  📡 Socket.io realtime enabled        ║
║  🔥 Firestore connected               ║
║  🌐 Accessible from network           ║
║  👤 User API enabled                  ║
║  💊 Drug Analysis enabled             ║
║  ❤️  Health API enabled                ║
╚════════════════════════════════════════╝
  `);
});