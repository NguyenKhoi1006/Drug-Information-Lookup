// hooks/useRealtimeDrugs.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

export interface DrugInteraction {
  drugId: string;
  drugName: string;
  severityLevel: 'minor' | 'moderate' | 'major' | 'severe';
  effect: string;
  recommendation: string;
}


export interface Drug {
  id: string;             // ID duy nhất của thuốc
  name: string;           // Tên thuốc
  sort: string;           // Nhóm tác dụng hoặc loại thuốc
  classification: string; // Phân loại dược lý
  safetyLevel: "safe" | "caution" | "danger"; // Mức độ an toàn
  suitableFor: string;    // Đối tượng sử dụng (ví dụ: Người lớn, Trẻ em)
  instructions: string;   // Hướng dẫn sử dụng
  warning: string;        // Cảnh báo đặc biệt
  ageGroups: ("children" | "adults" | "elderly")[]; // Nhóm tuổi phù hợp
  organRisks: OrganRisk[]; // Rủi ro theo cơ quan
  interactionTags: string[]; // Các thẻ tương tác thuốc
    interactions?: DrugInteraction[];
  allergens?: string[];
  contraindications?: {
    condition: string;
    severityLevel: 'warning' | 'contraindicated' | 'absolute_contraindicated';
    reason: string;
    recommendation: string;
  }[];
}

export interface OrganRisk {
  organ: string;
  riskLevel: 'safe' | 'caution' | 'danger';
  reason: string;
}

// Lấy SOCKET_URL từ environment variable
const SOCKET_URL = 'https://pkmedlab.nguyendinhkhoi.id.vn';

// Singleton socket instance
let socketInstance: Socket | null = null;

// Get or create socket connection
const getSocket = (): Socket => {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('✅ Socket connected:', socketInstance?.id);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('🔴 Connection error:', error.message);
    });

    socketInstance.on('reconnect', (attemptNumber) => {
      console.log('🔄 Reconnected after', attemptNumber, 'attempts');
    });
  }

  return socketInstance;
};

// ==================== Hook: Lấy tất cả drugs với realtime ====================
export function useRealtimeDrugs() {
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setConnected(true);
      setError(null);
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleDrugsUpdate = (response: { success: boolean; data: Drug[] }) => {
      if (response.success) {
        setDrugs(response.data);
        setLoading(false);
        setError(null);
      }
    };

    const handleDrugsError = (response: { error: string }) => {
      setError(response.error);
      setLoading(false);
    };

    const handleDrugChanged = (response: { type: string; data: Drug }) => {
      if (response.type === 'modified') {
        setDrugs(prev => 
          prev.map(drug => drug.id === response.data.id ? response.data : drug)
        );
      } else if (response.type === 'removed') {
        setDrugs(prev => prev.filter(drug => drug.id !== response.data.id));
      }
    };

    // Register listeners
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('drugs:update', handleDrugsUpdate);
    socket.on('drugs:error', handleDrugsError);
    socket.on('drug:changed', handleDrugChanged);

    // Check if already connected
    if (socket.connected) {
      setConnected(true);
    }

    // Subscribe
    socket.emit('subscribe:drugs');

    // Cleanup
    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('drugs:update', handleDrugsUpdate);
      socket.off('drugs:error', handleDrugsError);
      socket.off('drug:changed', handleDrugChanged);
      socket.emit('unsubscribe:drugs');
    };
  }, []);

  const refetch = useCallback(() => {
    const socket = getSocket();
    socket.emit('subscribe:drugs');
  }, []);

  return { drugs, loading, error, connected, refetch };
}

// ==================== Hook: Lấy 1 drug với realtime ====================
export function useRealtimeDrug(drugId: string | null) {
  const [drug, setDrug] = useState<Drug | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previousDrugId = useRef<string | null>(null);

  useEffect(() => {
    if (!drugId) {
      setDrug(null);
      setLoading(false);
      return;
    }

    const socket = getSocket();
    setLoading(true);

    const handleDrugUpdate = (response: { success: boolean; data: Drug }) => {
      if (response.success) {
        setDrug(response.data);
        setLoading(false);
        setError(null);
      }
    };

    const handleDrugError = (response: { error: string }) => {
      setError(response.error);
      setDrug(null);
      setLoading(false);
    };

    socket.on('drug:update', handleDrugUpdate);
    socket.on('drug:error', handleDrugError);

    // Unsubscribe from previous drug if changed
    if (previousDrugId.current && previousDrugId.current !== drugId) {
      socket.emit('unsubscribe:drug', previousDrugId.current);
    }

    // Subscribe to new drug
    socket.emit('subscribe:drug', drugId);
    previousDrugId.current = drugId;

    return () => {
      socket.off('drug:update', handleDrugUpdate);
      socket.off('drug:error', handleDrugError);
      if (drugId) {
        socket.emit('unsubscribe:drug', drugId);
      }
    };
  }, [drugId]);

  return { drug, loading, error };
}

// ==================== Hook: Lọc theo age group với realtime ====================
export function useRealtimeDrugsByAge(ageGroup: 'children' | 'adults' | 'elderly' | null) {
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ageGroup) {
      setDrugs([]);
      setLoading(false);
      return;
    }

    const socket = getSocket();
    setLoading(true);

    const handleUpdate = (response: { success: boolean; data: Drug[]; ageGroup: string }) => {
      if (response.success && response.ageGroup === ageGroup) {
        setDrugs(response.data);
        setLoading(false);
        setError(null);
      }
    };

    const handleError = (response: { error: string }) => {
      setError(response.error);
      setLoading(false);
    };

    socket.on('drugs:age:update', handleUpdate);
    socket.on('drugs:age:error', handleError);

    socket.emit('subscribe:drugs:age', ageGroup);

    return () => {
      socket.off('drugs:age:update', handleUpdate);
      socket.off('drugs:age:error', handleError);
    };
  }, [ageGroup]);

  return { drugs, loading, error };
}

// ==================== Hook: API calls (CRUD operations) ====================
const API_URL = 'https://pkmedlab.nguyendinhkhoi.id.vn/api';

export function useDrugMutations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createDrug = async (drugData: Omit<Drug, 'id'>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/drugs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(drugData)
      });

      if (!response.ok) throw new Error('Failed to create drug');

      const result = await response.json();
      setLoading(false);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error creating drug';
      setError(message);
      setLoading(false);
      throw err;
    }
  };

  const updateDrug = async (drugId: string, drugData: Partial<Drug>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/drugs/${drugId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(drugData)
      });

      if (!response.ok) throw new Error('Failed to update drug');

      const result = await response.json();
      setLoading(false);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error updating drug';
      setError(message);
      setLoading(false);
      throw err;
    }
  };

  const deleteDrug = async (drugId: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/drugs/${drugId}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to delete drug');

      const result = await response.json();
      setLoading(false);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error deleting drug';
      setError(message);
      setLoading(false);
      throw err;
    }
  };

  return {
    createDrug,
    updateDrug,
    deleteDrug,
    loading,
    error
  };
}

// ==================== Utility: Disconnect socket ====================
export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    console.log('🔌 Socket disconnected manually');
  }
};