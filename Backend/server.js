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
const { v4: uuidv4 } = require('uuid'); // ID tự generate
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
  cors: { origin: "*", methods: ["GET", "POST", "PUT", "DELETE"], credentials: true }
});

app.use(cors({ origin: "*", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==================== FIREBASE INITIALIZATION ====================

let db, auth;

try {
  const serviceAccount = require('./serviceAccountKey.json');
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  db = admin.firestore();
  auth = admin.auth();
  console.log(' Firebase Admin initialized successfully');
} catch (error) {
  console.error(' Firebase initialization error:', error);
  process.exit(1);
}

// ==================== AUTHENTICATION MIDDLEWARE ====================

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Không tìm thấy token xác thực' });
    }
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    req.user = { uid: decodedToken.uid, email: decodedToken.email, emailVerified: decodedToken.email_verified };
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({ success: false, message: 'Token đã hết hạn', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, message: 'Xác thực thất bại' });
  }
};

// ==================== DRUG ANALYSIS HELPER FUNCTIONS ====================

function analyzeDrugInteractions(drug, userMedications) {
  const warnings = [];
  if (!drug.interactions || !userMedications || userMedications.length === 0) return warnings;
  drug.interactions.forEach(interaction => {
    const isUsingDrug = userMedications.some(
      med => med.drugId === interaction.drugId || med.name.toLowerCase() === interaction.drugName.toLowerCase()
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

function analyzeAllergies(drug, userAllergies) {
  const warnings = [];
  if (!userAllergies || userAllergies.length === 0) return warnings;
  if (drug.allergens && drug.allergens.length > 0) {
    drug.allergens.forEach(allergen => {
      const userAllergy = userAllergies.find(
        allergy => allergy.toLowerCase().includes(allergen.toLowerCase()) || allergen.toLowerCase().includes(allergy.toLowerCase())
      );
      if (userAllergy) {
        warnings.push({
          allergen,
          userAllergyId: userAllergy,
          severityLevel: 'severe',
          symptoms: ['Phản ứng dị ứng', 'Có thể gây sốc phản vệ'],
          recommendation: `Tuyệt đối KHÔNG SỬ DỤNG thuốc này do bạn bị dị ứng với ${allergen}. Vui lòng tham khảo ý kiến bác sĩ để được kê đơn thuốc thay thế an toàn.`,
          shouldAvoid: true
        });
      }
    });
  }
  const isDrugAllergy = userAllergies.some(
    allergy => drug.name.toLowerCase().includes(allergy.toLowerCase()) || allergy.toLowerCase().includes(drug.name.toLowerCase())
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

function analyzeContraindications(drug, userHealthConditions) {
  const warnings = [];
  if (!userHealthConditions || userHealthConditions.length === 0) return warnings;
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
          shouldAvoid: contraindication.severityLevel === 'absolute_contraindicated' || contraindication.severityLevel === 'contraindicated'
        });
      }
    });
  }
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
          const severityMap = { 'caution': 'warning', 'danger': 'contraindicated' };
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
  const uniqueWarnings = warnings.filter((warning, index, self) =>
    index === self.findIndex(w => w.condition === warning.condition)
  );
  return uniqueWarnings.sort((a, b) => {
    const priority = { warning: 1, contraindicated: 3, absolute_contraindicated: 4 };
    return (priority[b.severityLevel] || 0) - (priority[a.severityLevel] || 0);
  });
}

function createSafetyOverview(interactions, allergies, contraindications) {
  const warningCount = { interactions: interactions.length, allergies: allergies.length, contraindications: contraindications.length };
  const hasCriticalAllergy = allergies.some(a => a.shouldAvoid);
  const hasCriticalInteraction = interactions.some(i => i.shouldAvoid);
  const hasCriticalContraindication = contraindications.some(c => c.shouldAvoid);
  let overallRiskLevel = 'safe', canUse = true, mainConcerns = [], generalRecommendation = '';

  if (hasCriticalAllergy) {
    overallRiskLevel = 'critical'; canUse = false;
    mainConcerns.push('Nguy cơ dị ứng nghiêm trọng');
    generalRecommendation = ' TUYỆT ĐỐI KHÔNG SỬ DỤNG thuốc này do nguy cơ phản ứng dị ứng nghiêm trọng. Vui lòng tham khảo bác sĩ để được kê đơn thuốc thay thế an toàn.';
  } else if (hasCriticalContraindication) {
    overallRiskLevel = 'critical'; canUse = false;
    mainConcerns.push('Chống chỉ định tuyệt đối');
    generalRecommendation = ' KHÔNG NÊN SỬ DỤNG thuốc này do tình trạng sức khỏe hiện tại của bạn. Vui lòng tham khảo ý kiến bác sĩ trước khi sử dụng.';
  } else if (hasCriticalInteraction) {
    overallRiskLevel = 'danger'; canUse = false;
    mainConcerns.push('Tương tác thuốc nghiêm trọng');
    generalRecommendation = ' Cần thận trọng cao độ do có tương tác nghiêm trọng với thuốc bạn đang sử dụng. Tham khảo bác sĩ hoặc dược sĩ trước khi dùng.';
  } else if (contraindications.length > 0) {
    overallRiskLevel = 'caution'; canUse = true;
    mainConcerns.push('Cần theo dõi chặt chẽ');
    generalRecommendation = ' Có thể sử dụng nhưng cần thận trọng và theo dõi sát sao. Nên tham khảo ý kiến bác sĩ để đảm bảo an toàn.';
  } else if (interactions.length > 0) {
    overallRiskLevel = 'caution'; canUse = true;
    mainConcerns.push('Tương tác thuốc nhẹ');
    generalRecommendation = ' Có tương tác nhẹ với thuốc đang dùng. Nên tham khảo dược sĩ về cách sử dụng phù hợp.';
  } else {
    overallRiskLevel = 'safe'; canUse = true;
    generalRecommendation = ' Thuốc này an toàn với hồ sơ sức khỏe hiện tại của bạn. Hãy sử dụng theo đúng hướng dẫn.';
  }
  return { overallRiskLevel, canUse, mainConcerns, generalRecommendation, warningCount };
}

// ==================== SOCKET.IO REALTIME ====================

const listeners = new Map();

io.on('connection', (socket) => {
  console.log(' Client connected:', socket.id);

  socket.on('subscribe:drugs', () => {
    const unsubscribe = db.collection('drugs').onSnapshot(
      (snapshot) => {
        const drugs = [];
        snapshot.forEach((doc) => drugs.push({ id: doc.id, ...doc.data() }));
        socket.emit('drugs:update', { success: true, data: drugs });
        snapshot.docChanges().forEach((change) => {
          socket.emit('drug:changed', { type: change.type, data: change.type === 'removed' ? { id: change.doc.id } : { id: change.doc.id, ...change.doc.data() } });
        });
      },
      (error) => socket.emit('drugs:error', { error: error.message })
    );
    listeners.set(`${socket.id}:drugs`, unsubscribe);
  });

  socket.on('subscribe:drug', (drugId) => {
    if (!drugId) { socket.emit('drug:error', { error: 'Drug ID is required' }); return; }
    const unsubscribe = db.collection('drugs').doc(drugId).onSnapshot(
      (doc) => {
        if (doc.exists) socket.emit('drug:update', { success: true, data: { id: doc.id, ...doc.data() } });
        else socket.emit('drug:error', { error: 'Drug not found' });
      },
      (error) => socket.emit('drug:error', { error: error.message })
    );
    listeners.set(`${socket.id}:drug:${drugId}`, unsubscribe);
  });

  socket.on('subscribe:user:profile', (userId) => {
    if (!userId) { socket.emit('user:profile:error', { error: 'User ID is required' }); return; }
    const unsubscribe = db.collection('users').doc(userId).onSnapshot(
      (doc) => {
        if (doc.exists) socket.emit('user:profile:update', { success: true, data: { uid: doc.id, ...doc.data() } });
        else socket.emit('user:profile:error', { error: 'User not found' });
      },
      (error) => socket.emit('user:profile:error', { error: error.message })
    );
    listeners.set(`${socket.id}:user:profile:${userId}`, unsubscribe);
  });

  socket.on('disconnect', () => {
    console.log(' Client disconnected:', socket.id);
    listeners.forEach((unsubscribe, key) => {
      if (key.startsWith(socket.id)) { unsubscribe(); listeners.delete(key); }
    });
  });
});

// ==================== DRUGS API ====================

app.get('/api/drugs', async (req, res) => {
  try {
    const snapshot = await db.collection('drugs').get();
    const data = [];
    snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
    res.json({ success: true, data, count: data.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/drugs/:id', async (req, res) => {
  try {
    const doc = await db.collection('drugs').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Drug not found' });
    res.json({ success: true, data: { id: doc.id, ...doc.data() } });
  } catch (error) {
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
    res.json({ success: true, message: 'Drug created successfully', id: docRef.id });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/drugs/:id', authenticateToken, async (req, res) => {
  try {
    await db.collection('drugs').doc(req.params.id).update({ ...req.body, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    res.json({ success: true, message: 'Drug updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/drugs/:id', authenticateToken, async (req, res) => {
  try {
    await db.collection('drugs').doc(req.params.id).delete();
    res.json({ success: true, message: 'Drug deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== USER PROFILE API ====================

app.get('/api/users/:userId/profile', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });

    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      const defaultProfile = {
        displayName: '', email: req.user.email, phone: '', location: '', bio: '',
        dateOfBirth: '', gender: '', bloodType: '', height: '', weight: '',
        healthConditions: [],
        currentMedications: [],
        medicationHistory: [],
        allergies: [],
        notifications: { medicationReminders: true, drugInteractionAlerts: true, healthTips: true, newsletter: false },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      await db.collection('users').doc(userId).set(defaultProfile);
      return res.json({ success: true, data: { uid: userId, ...defaultProfile } });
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
        medicationHistory: userData.medicationHistory || [],
        allergies: userData.allergies || [],
        notifications: userData.notifications || { medicationReminders: true, drugInteractionAlerts: true, healthTips: true, newsletter: false },
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi lấy thông tin người dùng' });
  }
});

app.put('/api/users/:userId/profile', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });

    const updateData = {};
    const allowedFields = ['displayName', 'phone', 'location', 'bio', 'dateOfBirth', 'gender', 'bloodType', 'height', 'weight'];
    allowedFields.forEach(field => { if (req.body[field] !== undefined) updateData[field] = req.body[field]; });
    updateData.updatedAt = admin.firestore.FieldValue.serverTimestamp();

    await db.collection('users').doc(userId).set(updateData, { merge: true });
    res.json({ success: true, message: 'Cập nhật thông tin thành công', data: updateData });
  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi cập nhật thông tin' });
  }
});

// POST /medications
// - Thêm vào currentMedications
// - medicationHistory: CHỈ APPEND hoặc khôi phục status, KHÔNG BAO GIỜ XÓA
// - Mỗi entry history có id riêng biệt (uuid)
app.post('/api/users/:userId/medications', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });

    const { drugId, name, frequency, startDate, notes, time } = req.body;
    if (!drugId || !name) return res.status(400).json({ success: false, message: 'Thiếu thông tin thuốc' });

    const now = new Date().toISOString();

    const medication = {
      drugId, name,
      time: time || '',
      frequency: frequency || '',
      startDate: startDate || now,
      notes: notes || '',
      dateAdded: now
    };

    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data() || {};
    // History chỉ append -- không bao giờ filter/xóa
    const existingHistory = userData.medicationHistory || [];

    // Tìm entry cùng tên (so sánh case-insensitive)
    const existingIdx = existingHistory.findIndex(
      entry => entry.name.toLowerCase().trim() === name.toLowerCase().trim()
    );

    let updatedHistory;

    if (existingIdx === -1) {
      // -- Chưa có: tạo entry MỚI với id riêng --
      const newEntry = {
        id: uuidv4(), // ID duy nhất
        drugId,
        name,
        time: time || '',
        dateAdded: now,
        dateRemoved: null,
        status: 'active'
      };
      updatedHistory = [...existingHistory, newEntry];

    } else {
      const existing = existingHistory[existingIdx];

      if (existing.status === 'stopped') {
        // -- Đã stopped trước đó: tạo entry MỚI thay vì ghi đè --
        // Giữ nguyên entry cũ (lịch sử không xóa), thêm entry mới active
        const newEntry = {
          id: uuidv4(), // ID mới cho đợt dùng mới
          drugId,
          name,
          time: time || existing.time || '',
          dateAdded: now, // ngày bắt đầu dùng lại
          dateRemoved: null,
          status: 'active'
        };
        updatedHistory = [...existingHistory, newEntry];

      } else {
        // -- Đã active: cập nhật time nếu thay đổi, giữ nguyên dateAdded gốc --
        updatedHistory = existingHistory.map((entry, idx) =>
          idx === existingIdx
            ? { ...entry, drugId, time: time || entry.time }
            : entry
        );
      }
    }

    await db.collection('users').doc(userId).update({
      currentMedications: admin.firestore.FieldValue.arrayUnion(medication),
      medicationHistory: updatedHistory, // Chỉ append, không xóa
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ success: true, message: 'Thêm thuốc thành công', data: medication });
  } catch (error) {
    console.error('Add medication error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi thêm thuốc' });
  }
});

// DELETE /medications/:drugId
// - Xóa khỏi currentMedications (danh sách đang dùng)
// - medicationHistory: CHỈ mark status -> stopped + ghi dateRemoved, KHÔNG XÓA entry
app.delete('/api/users/:userId/medications/:drugId', authenticateToken, async (req, res) => {
  try {
    const { userId, drugId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });

    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const medications = userData.currentMedications || [];
    const history = userData.medicationHistory || [];

    // Xóa khỏi danh sách đang dùng
    const updatedMedications = medications.filter(med => med.drugId !== drugId);

    const now = new Date().toISOString();

    // KHÔNG xóa entry history -- chỉ mark active -> stopped trên entry có drugId khớp và đang active
    const updatedHistory = history.map(entry =>
      entry.drugId === drugId && entry.status === 'active'
        ? { ...entry, status: 'stopped', dateRemoved: now }
        : entry
      // Các entry khác (stopped, drugId khác) giữ nguyên hoàn toàn
    );

    await db.collection('users').doc(userId).update({
      currentMedications: updatedMedications,
      medicationHistory: updatedHistory, // Giữ nguyên toàn bộ lịch sử
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ success: true, message: 'Xóa thuốc thành công' });
  } catch (error) {
    console.error('Remove medication error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi xóa thuốc' });
  }
});

app.post('/api/users/:userId/health-conditions', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    const { condition } = req.body;
    if (!condition) return res.status(400).json({ success: false, message: 'Thiếu thông tin tình trạng sức khỏe' });
    await db.collection('users').doc(userId).update({
      healthConditions: admin.firestore.FieldValue.arrayUnion(condition),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.json({ success: true, message: 'Thêm tình trạng sức khỏe thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi thêm tình trạng sức khỏe' });
  }
});

app.delete('/api/users/:userId/health-conditions/:condition', authenticateToken, async (req, res) => {
  try {
    const { userId, condition } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const updatedConditions = (userData.healthConditions || []).filter(c => c !== decodeURIComponent(condition));
    await db.collection('users').doc(userId).update({ healthConditions: updatedConditions, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    res.json({ success: true, message: 'Xóa tình trạng sức khỏe thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi xóa tình trạng sức khỏe' });
  }
});

app.post('/api/users/:userId/allergies', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    const { allergy } = req.body;
    if (!allergy) return res.status(400).json({ success: false, message: 'Thiếu thông tin dị ứng' });
    await db.collection('users').doc(userId).update({
      allergies: admin.firestore.FieldValue.arrayUnion(allergy),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.json({ success: true, message: 'Thêm dị ứng thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi thêm dị ứng' });
  }
});

app.delete('/api/users/:userId/allergies/:allergy', authenticateToken, async (req, res) => {
  try {
    const { userId, allergy } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const updatedAllergies = (userData.allergies || []).filter(a => a !== decodeURIComponent(allergy));
    await db.collection('users').doc(userId).update({ allergies: updatedAllergies, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    res.json({ success: true, message: 'Xóa dị ứng thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi xóa dị ứng' });
  }
});

app.put('/api/users/:userId/notifications', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    await db.collection('users').doc(userId).update({ notifications: req.body, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    res.json({ success: true, message: 'Cập nhật cài đặt thông báo thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi cập nhật thông báo' });
  }
});

// ==================== DRUG ANALYSIS API ====================

app.post('/api/users/:userId/analyze-drug/:drugId', authenticateToken, async (req, res) => {
  try {
    const { userId, drugId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });

    const drugDoc = await db.collection('drugs').doc(drugId).get();
    if (!drugDoc.exists) return res.status(404).json({ success: false, message: 'Không tìm thấy thuốc' });

    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) return res.status(404).json({ success: false, message: 'Không tìm thấy thông tin người dùng' });

    const drug = { id: drugDoc.id, ...drugDoc.data() };
    const userData = userDoc.data();

    const drugInteractions = analyzeDrugInteractions(drug, userData.currentMedications || []);
    const allergyWarnings = analyzeAllergies(drug, userData.allergies || []);
    const contraindicationWarnings = analyzeContraindications(drug, userData.healthConditions || []);
    const safetyOverview = createSafetyOverview(drugInteractions, allergyWarnings, contraindicationWarnings);

    res.json({ success: true, data: { drugInteractions, allergyWarnings, contraindicationWarnings, safetyOverview } });
  } catch (error) {
    console.error('Analyze drug error:', error);
    res.status(500).json({ success: false, message: 'Lỗi khi phân tích thuốc' });
  }
});

// ==================== HEALTH SCORE & WARNINGS API ====================

function calculateSleepPenalty(v) { if (v < 30) return 30; if (v < 50) return 20; if (v < 70) return 10; return 0; }
function calculateStressPenalty(v) { if (v >= 70) return 30; if (v >= 50) return 20; if (v > 30) return 10; return 0; }
function calculateActivityPenalty(v) { if (v < 30) return 30; if (v < 50) return 20; if (v < 70) return 10; return 0; }

function calculateHealthScore(checkIns) {
  const recent = checkIns.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10);
  if (recent.length === 0) return { totalScore: 100, sleepPenalty: 0, stressPenalty: 0, activityPenalty: 0, trend: 'stable', daysAnalyzed: 0 };

  let tS = 0, tStr = 0, tA = 0;
  recent.forEach(ci => { tS += calculateSleepPenalty(ci.metrics.sleep); tStr += calculateStressPenalty(ci.metrics.stress); tA += calculateActivityPenalty(ci.metrics.activity); });
  const avgS = tS / recent.length, avgStr = tStr / recent.length, avgA = tA / recent.length;
  const totalScore = Math.max(0, Math.min(100, 100 - avgS - avgStr - avgA));

  let trend = 'stable';
  if (recent.length >= 6) {
    const penaltyFn = ci => calculateSleepPenalty(ci.metrics.sleep) + calculateStressPenalty(ci.metrics.stress) + calculateActivityPenalty(ci.metrics.activity);
    const r5 = recent.slice(0, 5).reduce((s, ci) => s + penaltyFn(ci), 0) / 5;
    const p5 = recent.slice(5, 10).reduce((s, ci) => s + penaltyFn(ci), 0) / Math.min(recent.length - 5, 5);
    if (r5 < p5 - 5) trend = 'improving';
    else if (r5 > p5 + 5) trend = 'declining';
  }

  return { totalScore: Math.round(totalScore), sleepPenalty: Math.round(avgS), stressPenalty: Math.round(avgStr), activityPenalty: Math.round(avgA), trend, daysAnalyzed: recent.length };
}

function generateHealthWarnings(healthScore, checkIns) {
  const warnings = [];
  const timestamp = new Date().toISOString();
  const today = new Date().toISOString().split('T')[0];

  if (healthScore.totalScore < 50) {
    warnings.push({ id: `overall-critical-${today}`, level: 'danger', title: ' Tình trạng sức khỏe đáng lo ngại', message: `Điểm sức khỏe: ${healthScore.totalScore}/100 - Mức nguy hiểm`, details: `Trong ${healthScore.daysAnalyzed} ngày qua, các chỉ số sức khỏe đang ở mức báo động.`, affectsMedication: true, recommendations: ['Tham khảo bác sĩ về tình trạng sức khỏe', 'Xem xét điều chỉnh liều lượng thuốc', 'Cải thiện giấc ngủ và giảm căng thẳng', 'Tăng cường hoạt động thể chất'], timestamp, read: false, category: 'overall' });
  } else if (healthScore.totalScore < 70) {
    warnings.push({ id: `overall-caution-${today}`, level: 'caution', title: ' Cần cải thiện sức khỏe', message: `Điểm sức khỏe: ${healthScore.totalScore}/100 - Cần lưu ý`, details: 'Các chỉ số sức khỏe ở mức trung bình, có thể ảnh hưởng đến hiệu quả hấp thu thuốc.', affectsMedication: true, recommendations: ['Duy trì uống thuốc đúng giờ', 'Cải thiện thói quen sinh hoạt', 'Tăng cường giấc ngủ chất lượng', 'Quản lý căng thẳng hiệu quả hơn'], timestamp, read: false, category: 'overall' });
  }
  if (healthScore.sleepPenalty >= 20) {
    warnings.push({ id: `sleep-${healthScore.sleepPenalty >= 25 ? 'danger' : 'caution'}-${today}`, level: healthScore.sleepPenalty >= 25 ? 'danger' : 'caution', title: healthScore.sleepPenalty >= 25 ? ' Giấc ngủ kém nghiêm trọng' : ' Giấc ngủ chưa đủ', message: 'Chất lượng giấc ngủ đang ảnh hưởng sức khỏe', details: 'Thiếu ngủ giảm khả năng hấp thu thuốc, tăng nguy cơ tác dụng phụ.', affectsMedication: true, recommendations: ['Ngủ đủ 7-8 giờ mỗi đêm', 'Tránh điện thoại trước khi ngủ', 'Kiểm tra thuốc có ảnh hưởng giấc ngủ', 'Gặp bác sĩ nếu mất ngủ kéo dài'], timestamp, read: false, category: 'sleep' });
  }
  if (healthScore.stressPenalty >= 20) {
    warnings.push({ id: `stress-${healthScore.stressPenalty >= 25 ? 'danger' : 'caution'}-${today}`, level: healthScore.stressPenalty >= 25 ? 'danger' : 'caution', title: healthScore.stressPenalty >= 25 ? ' Căng thẳng mức độ cao' : ' Căng thẳng đáng chú ý', message: 'Mức độ căng thẳng đang cao', details: 'Căng thẳng kéo dài tăng huyết áp, giảm miễn dịch, tương tác với thuốc tim mạch.', affectsMedication: true, recommendations: ['Thực hành thư giãn, thiền định', 'Tập thể dục giảm căng thẳng', 'Tránh caffeine và rượu bia', 'Tìm kiếm hỗ trợ tâm lý nếu cần'], timestamp, read: false, category: 'stress' });
  }
  if (healthScore.activityPenalty >= 20) {
    warnings.push({ id: `activity-${healthScore.activityPenalty >= 25 ? 'danger' : 'caution'}-${today}`, level: healthScore.activityPenalty >= 25 ? 'danger' : 'caution', title: healthScore.activityPenalty >= 25 ? ' Thiếu vận động nghiêm trọng' : ' Cần tăng vận động', message: 'Mức độ hoạt động thể chất quá thấp', details: 'Ít vận động giảm lưu thông máu, ảnh hưởng hấp thu và chuyển hóa thuốc.', affectsMedication: true, recommendations: ['Tập nhẹ nhàng 30 phút/ngày', 'Đi bộ sau bữa ăn', 'Tránh ngồi quá lâu', 'Tham khảo bác sĩ về tập luyện'], timestamp, read: false, category: 'activity' });
  }
  if (healthScore.trend === 'declining' && healthScore.daysAnalyzed >= 6) {
    warnings.push({ id: `trend-declining-${today}`, level: 'caution', title: ' Sức khỏe đang suy giảm', message: 'Xu hướng sức khỏe đang đi xuống', details: 'Các chỉ số sức khỏe có xu hướng xấu đi. Cần can thiệp kịp thời.', affectsMedication: true, recommendations: ['Xem lại và điều chỉnh lối sống', 'Đảm bảo uống thuốc đúng giờ', 'Theo dõi triệu chứng bất thường', 'Liên hệ bác sĩ nếu không cải thiện'], timestamp, read: false, category: 'overall' });
  }
  return warnings;
}

app.get('/api/users/:userId/health-score', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    const snapshot = await db.collection('users').doc(userId).collection('dailyCheckIns').orderBy('date', 'desc').limit(10).get();
    const checkIns = [];
    snapshot.forEach(doc => checkIns.push(doc.data()));
    const healthScore = calculateHealthScore(checkIns);
    const warnings = generateHealthWarnings(healthScore, checkIns);
    res.json({ success: true, data: { healthScore, warnings, lastUpdated: new Date().toISOString() } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi tính điểm sức khỏe' });
  }
});

app.get('/api/users/:userId/health-warnings', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    const snapshot = await db.collection('users').doc(userId).collection('dailyCheckIns').orderBy('date', 'desc').limit(10).get();
    const checkIns = [];
    snapshot.forEach(doc => checkIns.push(doc.data()));
    const healthScore = calculateHealthScore(checkIns);
    const newWarnings = generateHealthWarnings(healthScore, checkIns);
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const savedWarningsMap = new Map((userData?.healthWarnings || []).map(w => [w.id, w]));
    const mergedWarnings = newWarnings.map(newW => {
      const savedW = savedWarningsMap.get(newW.id);
      return savedW ? { ...newW, read: savedW.read } : { ...newW, read: false };
    });
    await db.collection('users').doc(userId).update({ healthWarnings: mergedWarnings, lastWarningsUpdate: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    res.json({ success: true, data: { warnings: mergedWarnings, unreadCount: mergedWarnings.filter(w => !w.read).length, healthScore } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi lấy cảnh báo sức khỏe' });
  }
});

app.put('/api/users/:userId/health-warnings/:warningId/read', authenticateToken, async (req, res) => {
  try {
    const { userId, warningId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const updatedWarnings = (userData.healthWarnings || []).map(w => w.id === warningId ? { ...w, read: true } : w);
    await db.collection('users').doc(userId).update({ healthWarnings: updatedWarnings, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    res.json({ success: true, message: 'Đã đánh dấu đã đọc' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi cập nhật trạng thái' });
  }
});

app.put('/api/users/:userId/health-warnings/read-all', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    if (req.user.uid !== userId) return res.status(403).json({ success: false, message: 'Không có quyền truy cập' });
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const updatedWarnings = (userData.healthWarnings || []).map(w => ({ ...w, read: true }));
    await db.collection('users').doc(userId).update({ healthWarnings: updatedWarnings, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    res.json({ success: true, message: 'Đã đánh dấu tất cả đã đọc' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi cập nhật trạng thái' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server running', timestamp: new Date().toISOString(), activeConnections: io.engine.clientsCount, activeListeners: listeners.size });
});

// ==================== SERVER START ====================

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`
+========================================+
| Server running on port ${PORT} |
| Socket.io realtime enabled |
| Firestore connected |
| Accessible from network |
| User API enabled |
| Drug Analysis enabled |
| Health API enabled |
| Medication History enabled |
+========================================+
  `);
});