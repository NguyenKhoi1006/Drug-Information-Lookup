// useHealthWarnings.ts - React hook for health warnings management

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import type { HealthScore, HealthWarning } from '../utils/Healthscoreutils';

const API_URL = 'https://pkmedlab.nguyendinhkhoi.id.vn';

interface UseHealthWarningsReturn {
  warnings: HealthWarning[];
  healthScore: HealthScore | null;
  unreadCount: number;
  loading: boolean;
  error: string | null;
  refreshWarnings: () => Promise<void>;
  markAsRead: (warningId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export function useHealthWarnings(): UseHealthWarningsReturn {
  const { currentUser } = useAuth();
  const [warnings, setWarnings] = useState<HealthWarning[]>([]);
  const [healthScore, setHealthScore] = useState<HealthScore | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getAuthToken = async (): Promise<string | null> => {
    if (!currentUser) return null;
    try {
      return await currentUser.getIdToken();
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  const refreshWarnings = useCallback(async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const token = await getAuthToken();
      if (!token) {
        throw new Error('Không thể lấy token xác thực');
      }

      const response = await fetch(
        `${API_URL}/api/users/${currentUser.uid}/health-warnings`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Không thể tải cảnh báo sức khỏe');
      }

      const data = await response.json();
      
      if (data.success) {
        setWarnings(data.data.warnings || []);
        setHealthScore(data.data.healthScore || null);
        setUnreadCount(data.data.unreadCount || 0);
      } else {
        throw new Error(data.message || 'Lỗi không xác định');
      }
    } catch (err) {
      console.error('Error fetching health warnings:', err);
      setError(err instanceof Error ? err.message : 'Lỗi khi tải cảnh báo');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  const markAsRead = useCallback(async (warningId: string) => {
    if (!currentUser) return;

    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(
        `${API_URL}/api/users/${currentUser.uid}/health-warnings/${warningId}/read`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        // Cập nhật local state
        setWarnings(prev => 
          prev.map(w => w.id === warningId ? { ...w, read: true } : w)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Error marking warning as read:', err);
    }
  }, [currentUser]);

  const markAllAsRead = useCallback(async () => {
    if (!currentUser) return;

    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(
        `${API_URL}/api/users/${currentUser.uid}/health-warnings/read-all`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        setWarnings(prev => prev.map(w => ({ ...w, read: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Error marking all warnings as read:', err);
    }
  }, [currentUser]);

  // Load warnings on mount and when user changes
  useEffect(() => {
    refreshWarnings();
  }, [refreshWarnings]);

  // Refresh warnings every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      refreshWarnings();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [refreshWarnings]);

  return {
    warnings,
    healthScore,
    unreadCount,
    loading,
    error,
    refreshWarnings,
    markAsRead,
    markAllAsRead
  };
}