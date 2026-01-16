// server.js
const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Cấu hình Socket.io với CORS - Cho phép tất cả origins
const io = new Server(server, {
  cors: {
    origin: "*", // Cho phép mọi origin
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

// Middleware - Cho phép tất cả origins
app.use(cors({
  origin: "*", // Cho phép mọi origin
  credentials: true
}));
app.use(express.json());

// Khởi tạo Firebase Admin
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// ==================== SOCKET.IO REALTIME ====================

// Lưu trữ các listeners để cleanup
const listeners = new Map();

io.on('connection', (socket) => {
  console.log('✅ Client connected:', socket.id);

  // ===== Subscribe tất cả drugs =====
  socket.on('subscribe:drugs', () => {
    console.log('📡 Client subscribed to drugs:', socket.id);
    
    const unsubscribe = db.collection('drugs').onSnapshot(
      (snapshot) => {
        const drugs = [];
        snapshot.forEach((doc) => {
          drugs.push({ id: doc.id, ...doc.data() });
        });
        
        // Gửi toàn bộ danh sách về client
        socket.emit('drugs:update', { success: true, data: drugs });
        
        // Log changes để debug
        snapshot.docChanges().forEach((change) => {
          const drugName = change.doc.data().name;
          if (change.type === 'added') {
            console.log('➕ New drug:', drugName);
          }
          if (change.type === 'modified') {
            console.log('✏️  Modified drug:', drugName);
            // Gửi thông báo về drug cụ thể đã thay đổi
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

  // ===== Subscribe 1 drug cụ thể =====
  socket.on('subscribe:drug', (drugId) => {
    if (!drugId) {
      socket.emit('drug:error', { error: 'Drug ID is required' });
      return;
    }

    console.log(`📡 Client subscribed to drug ${drugId}:`, socket.id);
    
    const unsubscribe = db.collection('drugs').doc(drugId).onSnapshot(
      (doc) => {
        if (doc.exists) {
          const drugData = { id: doc.id, ...doc.data() };
          socket.emit('drug:update', { 
            success: true, 
            data: drugData 
          });
          console.log(`📤 Sent update for drug ${drugId} to ${socket.id}`);
        } else {
          socket.emit('drug:error', { error: 'Drug not found' });
        }
      },
      (error) => {
        console.error('❌ Error in drug listener:', error);
        socket.emit('drug:error', { error: error.message });
      }
    );
    
    listeners.set(`${socket.id}:drug:${drugId}`, unsubscribe);
  });

  // ===== Unsubscribe drugs =====
  socket.on('unsubscribe:drugs', () => {
    const key = `${socket.id}:drugs`;
    const unsubscribe = listeners.get(key);
    if (unsubscribe) {
      unsubscribe();
      listeners.delete(key);
      console.log('🔌 Client unsubscribed from drugs:', socket.id);
    }
  });

  // ===== Unsubscribe drug cụ thể =====
  socket.on('unsubscribe:drug', (drugId) => {
    const key = `${socket.id}:drug:${drugId}`;
    const unsubscribe = listeners.get(key);
    if (unsubscribe) {
      unsubscribe();
      listeners.delete(key);
      console.log(`🔌 Client unsubscribed from drug ${drugId}`);
    }
  });

  // ===== Subscribe theo age group =====
  socket.on('subscribe:drugs:age', (ageGroup) => {
    console.log(`📡 Client subscribed to drugs by age ${ageGroup}:`, socket.id);
    
    const unsubscribe = db.collection('drugs')
      .where('ageGroups', 'array-contains', ageGroup)
      .onSnapshot(
        (snapshot) => {
          const drugs = [];
          snapshot.forEach((doc) => {
            drugs.push({ id: doc.id, ...doc.data() });
          });
          
          socket.emit('drugs:age:update', { 
            success: true, 
            data: drugs,
            ageGroup 
          });
        },
        (error) => {
          console.error('❌ Error in age filter listener:', error);
          socket.emit('drugs:age:error', { error: error.message });
        }
      );
    
    listeners.set(`${socket.id}:drugs:age:${ageGroup}`, unsubscribe);
  });

  // ===== Cleanup khi disconnect =====
  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
    
    // Cleanup tất cả listeners của client này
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

// ==================== REST API (Fallback) ====================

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

// Create drug
app.post('/api/drugs', async (req, res) => {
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

// Update drug
app.put('/api/drugs/:id', async (req, res) => {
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

// Delete drug
app.delete('/api/drugs/:id', async (req, res) => {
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

// Start server - Listen trên tất cả network interfaces
const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔════════════════════════════════════════╗
║  🚀 Server running on port ${PORT}       ║
║  📡 Socket.io realtime enabled        ║
║  🔥 Firestore connected               ║
║  🌐 Accessible from network           ║
╚════════════════════════════════════════╝
  `);
});