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

// Security headers
app.use(helmet());

// Compression
app.use(compression());

// Logging
app.use(morgan('combined'));

// Rate limiting
app.set('trust proxy', true);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: 'Quá nhiều yêu cầu từ IP này, vui lòng thử lại sau.'
});
app.use('/api/', limiter);

// Socket.io với CORS
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

// CORS cho REST API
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

// ==================== SOCKET.IO REALTIME ====================

const listeners = new Map();

io.on('connection', (socket) => {
  console.log('✅ Client connected:', socket.id);

  // Subscribe all drugs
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
          const drugName = change.doc.data().name;
          if (change.type === 'added') { 
            socket.emit('drug:changed', { 
              type: 'added', 
              data: { id: change.doc.id, ...change.doc.data() } }); }
          if (change.type === 'modified') {
            console.log('✏️  Modified drug:', drugName);
            socket.emit('drug:changed', {
              type: 'modified',
              data: { id: change.doc.id, ...change.doc.data() }
            });
          }
          if (change.type === 'removed') {
            console.log('🗑️  Removed drug:', drugName);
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

  console.log(`📡 Client subscribed to drug ${drugId}:`, socket.id);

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

  // Subscribe user profile realtime
  socket.on('subscribe:user:profile', (userId) => {
    if (!userId) {
      socket.emit('user:profile:error', { error: 'User ID is required' });
      return;
    }

    console.log(`📡 Client subscribed to user profile ${userId}:`, socket.id);
    
    const unsubscribe = db.collection('users').doc(userId).onSnapshot(
      (doc) => {
        if (doc.exists) {
          const userData = { uid: doc.id, ...doc.data() };
          socket.emit('user:profile:update', { 
            success: true, 
            data: userData 
          });
        } else {
          socket.emit('user:profile:error', { error: 'User not found' });
        }
      },
      (error) => {
        console.error('❌ Error in user profile listener:', error);
        socket.emit('user:profile:error', { error: error.message });
      }
    );
    
    listeners.set(`${socket.id}:user:profile:${userId}`, unsubscribe);
  });

  // Subscribe daily check-ins realtime
  socket.on('subscribe:user:checkins', (userId) => {
    if (!userId) {
      socket.emit('user:checkins:error', { error: 'User ID is required' });
      return;
    }

    console.log(`📡 Client subscribed to check-ins ${userId}:`, socket.id);
    
    const unsubscribe = db.collection('users')
      .doc(userId)
      .collection('dailyCheckIns')
      .orderBy('date', 'desc')
      .limit(30)
      .onSnapshot(
        (snapshot) => {
          const checkIns = [];
          snapshot.forEach((doc) => {
            checkIns.push({ id: doc.id, ...doc.data() });
          });
          
          socket.emit('user:checkins:update', { 
            success: true, 
            data: checkIns 
          });
        },
        (error) => {
          console.error('❌ Error in check-ins listener:', error);
          socket.emit('user:checkins:error', { error: error.message });
        }
      );
    
    listeners.set(`${socket.id}:user:checkins:${userId}`, unsubscribe);
  });

  // Cleanup on disconnect
  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
    
    let cleanupCount = 0;
    listeners.forEach((unsubscribe, key) => {
      if (key.startsWith(socket.id)) {
        unsubscribe();
        listeners.delete(key);
        cleanupCount++;
      }
    });
    
    if (cleanupCount > 0) {
      console.log(`🧹 Cleaned up ${cleanupCount} listeners for ${socket.id}`);
    }
  });
});

// ==================== DRUGS API ====================

// Get all drugs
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

// Get one drug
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

// Create drug (protected)
app.post('/api/drugs', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    const docRef = await db.collection('drugs').add({
      ...data,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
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

// Update drug (protected)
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

// Delete drug (protected)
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

// Get user profile
app.get('/api/users/:uid/profile', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    // Kiểm tra quyền
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const userDoc = await db.collection('users').doc(uid).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin người dùng'
      });
    }
    
    const userData = userDoc.data();
    
    res.json({
      success: true,
      data: {
        uid,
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

// Update user profile
app.put('/api/users/:uid/profile', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (req.user.uid !== uid) {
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
    
    await db.collection('users').doc(uid).set(updateData, { merge: true });
    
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

// Add medication
app.post('/api/users/:uid/medications', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const { drugId, name, time } = req.body;
    
    const medication = {
      drugId,
      name,
      time,
      dateAdded: new Date().toISOString()
    };
    
    await db.collection('users').doc(uid).update({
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

// Remove medication
app.delete('/api/users/:uid/medications/:index', authenticateToken, async (req, res) => {
  try {
    const { uid, index } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    const medications = userData.currentMedications || [];
    
    medications.splice(parseInt(index), 1);
    
    await db.collection('users').doc(uid).update({
      currentMedications: medications,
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

// Add health condition
app.post('/api/users/:uid/health-conditions', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const { condition } = req.body;
    
    await db.collection('users').doc(uid).update({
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

// Remove health condition
app.delete('/api/users/:uid/health-conditions/:index', authenticateToken, async (req, res) => {
  try {
    const { uid, index } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    const conditions = userData.healthConditions || [];
    
    conditions.splice(parseInt(index), 1);
    
    await db.collection('users').doc(uid).update({
      healthConditions: conditions,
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

// Add allergy
app.post('/api/users/:uid/allergies', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const { allergy } = req.body;
    
    await db.collection('users').doc(uid).update({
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

// Remove allergy
app.delete('/api/users/:uid/allergies/:index', authenticateToken, async (req, res) => {
  try {
    const { uid, index } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    const allergies = userData.allergies || [];
    
    allergies.splice(parseInt(index), 1);
    
    await db.collection('users').doc(uid).update({
      allergies: allergies,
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

// Update notifications
app.put('/api/users/:uid/notifications', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const notifications = req.body;
    
    await db.collection('users').doc(uid).update({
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

// ==================== DAILY CHECK-IN API ====================

// Create daily check-in
app.post('/api/users/:uid/check-ins', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const { date, metrics, nutrition, medications } = req.body;
    
    const checkInData = {
      date,
      metrics,
      nutrition,
      medications: medications || [],
      timestamp: new Date().toISOString()
    };
    
    await db.collection('users')
      .doc(uid)
      .collection('dailyCheckIns')
      .doc(date)
      .set(checkInData);
    
    res.json({
      success: true,
      message: 'Lưu khảo sát hàng ngày thành công',
      data: checkInData
    });
  } catch (error) {
    console.error('Create check-in error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lưu khảo sát'
    });
  }
});

// Get today's check-in
app.get('/api/users/:uid/check-ins/today', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const today = new Date().toISOString().split('T')[0];
    const checkInDoc = await db.collection('users')
      .doc(uid)
      .collection('dailyCheckIns')
      .doc(today)
      .get();
    
    if (!checkInDoc.exists) {
      return res.json({
        success: true,
        data: null
      });
    }
    
    res.json({
      success: true,
      data: { id: checkInDoc.id, ...checkInDoc.data() }
    });
  } catch (error) {
    console.error('Get today check-in error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy thông tin khảo sát'
    });
  }
});

// Get check-in history
app.get('/api/users/:uid/check-ins', authenticateToken, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (req.user.uid !== uid) {
      return res.status(403).json({
        success: false,
        message: 'Không có quyền truy cập'
      });
    }
    
    const limit = parseInt(req.query.limit) || 30;
    
    const snapshot = await db.collection('users')
      .doc(uid)
      .collection('dailyCheckIns')
      .orderBy('date', 'desc')
      .limit(limit)
      .get();
    
    const checkIns = [];
    snapshot.forEach(doc => {
      checkIns.push({ id: doc.id, ...doc.data() });
    });
    
    res.json({
      success: true,
      data: checkIns,
      count: checkIns.length
    });
  } catch (error) {
    console.error('Get check-ins error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy lịch sử khảo sát'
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

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔════════════════════════════════════════╗
║  🚀 Server running on port ${PORT}       ║
║  📡 Socket.io realtime enabled        ║
║  🔥 Firestore connected               ║
║  🌐 Accessible from network           ║
║  👤 User API enabled                  ║
║  ❤️  Health API enabled                ║
╚════════════════════════════════════════╝
  `);
});